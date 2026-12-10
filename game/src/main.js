// Fuwa Mofu Pinball — the game itself: state machine (attract, serve,
// play, over), the fixed-step physics loop, ramp rides, the drain,
// Kickback and Ball Save, and the HUD in the side panel.
//
// The chain, in one sentence: Star Bumpers pump Fuwa's Fluff Meter; a full
// meter bursts into MOFU FEVER (x5 scoring) and blows the Dream Ramp's
// cloud gate open; clear the Dream Ramp during Fever for the 50,000
// Fluff Jackpot.

import { BALL, PLUNGER, SCORE } from './config.js';
import { buildTable, activeSegments } from './table.js';
import { makeBall, stepBall } from './physics.js';
import { Flipper } from './flippers.js';
import { Rules } from './scoring.js';
import { SoundBank } from './sound.js';
import { Input } from './input.js';
import { drawScene, drawAttract, drawGameOver } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 120;

export class Game {
  constructor(canvas, hud) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.hud = hud;
    this.table = buildTable();
    this.rules = new Rules(this.table);
    this.ball = makeBall();
    this.flippers = {
      left: new Flipper(this.table.flippers.left.pivot, 'left'),
      right: new Flipper(this.table.flippers.right.pivot, 'right'),
    };
    this.sound = new SoundBank();
    this.input = new Input(canvas, () => this.sound.unlock());
    this.state = 'attract';
    this.guide = true;
    this.frozen = false;
    this.saveUsed = false; // the Ball Save is granted once per ball
    this.plungerCharge = 0;
    this.wasPlungerHeld = false;
    this.wasLeft = false;
    this.wasRight = false;
    this.laneCooldowns = [0, 0, 0, 0];
    this.spinnerCooldown = 0;
    this.accumulator = 0;
    this.lastTime = performance.now();
    this.hudCache = {};
  }

  newGame() {
    this.rules.resetGame();
    this.serveBall(true);
  }

  serveBall(freshBall) {
    if (freshBall) this.saveUsed = false;
    const b = this.ball;
    b.active = true;
    b.ramp = null;
    b.rampT = 0;
    b.x = this.table.plunger.x;
    b.y = this.table.plunger.restY;
    b.vx = 0;
    b.vy = 0;
    this.plungerCharge = 0;
    this.state = 'serve';
  }

  launch() {
    const power = PLUNGER.minPower + (PLUNGER.maxPower - PLUNGER.minPower) * this.plungerCharge;
    this.ball.vy = -power;
    this.ball.vx = 0;
    this.state = 'play';
    this.rules.ballSaveTimer = this.saveUsed ? 0 : SCORE.ballSaveSeconds;
    this.sound.launch();
    if (this.rules.ballNumber === 1 && this.rules.score === 0) this.guide = false;
  }

  drain() {
    this.sound.drain();
    if (this.rules.ballSaveTimer > 0) {
      this.rules.ballSaveTimer = 0;
      this.saveUsed = true;
      this.rules.popup(300, 700, 'BALL SAVED', '#8a6fd6');
      this.serveBall(false);
      return;
    }
    this.rules.ballNumber += 1;
    this.rules.combo = 0;
    if (this.rules.ballNumber > SCORE.ballsPerGame) {
      this.rules.high = Math.max(this.rules.high, this.rules.score);
      this.state = 'over';
      this.ball.active = false;
    } else {
      this.serveBall(true);
    }
  }

  tryKickback() {
    const b = this.ball;
    if (!this.rules.kickbackArmed || b.ramp) return false;
    if (b.x < 100 && b.y > 782 && b.vy > 0) {
      b.x = 62;
      b.y = 776;
      b.vx = 250;
      b.vy = -840;
      this.rules.kickbackArmed = false;
      this.rules.popup(90, 730, 'KICKBACK!', '#f2668b');
      this.sound.kickback();
      return true;
    }
    return false;
  }

  checkLaneSensors() {
    const b = this.ball;
    this.table.lanes.forEach((lane, i) => {
      if (this.laneCooldowns[i] > 0) return;
      const d = Math.hypot(b.x - lane.x, b.y - 84);
      if (d < 24) {
        this.laneCooldowns[i] = 0.9;
        if (this.rules.onLane(lane, b)) this.sound.lane();
      }
    });
  }

  checkSpinner(dt) {
    const sp = this.table.spinner;
    const b = this.ball;
    const dx = b.x - sp.x;
    const dy = b.y - sp.y;
    const dist = Math.hypot(dx, dy);
    const min = b.r + 13;
    if (dist > 0 && dist < min) {
      const nx = dx / dist;
      const ny = dy / dist;
      b.x = sp.x + nx * min;
      b.y = sp.y + ny * min;
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) {
        b.vx -= 1.5 * vn * nx;
        b.vy -= 1.5 * vn * ny;
      }
      sp.spin = Math.min(40, sp.spin + Math.hypot(b.vx, b.vy) / 60);
      if (this.spinnerCooldown <= 0) {
        this.spinnerCooldown = 0.25;
        this.rules.onSpinner(b);
        this.sound.spinner();
      }
    }
    sp.angle += sp.spin * dt;
    sp.spin = Math.max(0, sp.spin - sp.spin * 2.4 * dt);
    if (this.spinnerCooldown > 0) this.spinnerCooldown -= dt;
  }

  checkRampCapture() {
    const b = this.ball;
    if (b.ramp) return;
    for (const ramp of this.table.ramps) {
      if (ramp.id === 'dream' && !this.rules.dreamOpen) continue;
      const d = Math.hypot(b.x - ramp.entrance.x, b.y - ramp.entrance.y);
      const speed = Math.hypot(b.vx, b.vy);
      if (d < ramp.entrance.r + 4 && speed > ramp.minSpeed) {
        b.ramp = ramp;
        b.rampT = 0;
        this.sound.ramp();
        return;
      }
    }
  }

  stepPhysics(dt) {
    const { rules, table, ball } = this;
    const wasFever = rules.fever;

    this.flippers.left.held = this.input.leftHeld;
    this.flippers.right.held = this.input.rightHeld;
    this.flippers.left.update(dt);
    this.flippers.right.update(dt);

    if (ball.ramp) {
      ball.rampT += dt / ball.ramp.rideSeconds;
      if (ball.rampT >= 1) {
        const ramp = ball.ramp;
        ball.ramp = null;
        ball.x = ramp.exit.x;
        ball.y = ramp.exit.y;
        ball.vx = ramp.exit.vx;
        ball.vy = ramp.exit.vy;
        const event = rules.onRamp(ramp, ball);
        if (event === 'jackpot') this.sound.jackpot();
      }
    } else if (ball.active) {
      const segments = activeSegments(table, rules.dreamOpen);
      const hooks = {
        onBumper: () => { rules.onBumper(ball); this.sound.bumper(); },
        onTarget: (seg) => { if (rules.onTarget(seg.target, ball)) this.sound.target(); },
        onSling: (seg) => {
          rules.onSlingshot(ball);
          seg.sling.flash = 1;
          const cx = (seg.sling.points[0][0] + seg.sling.points[1][0] + seg.sling.points[2][0]) / 3;
          const cy = (seg.sling.points[0][1] + seg.sling.points[1][1] + seg.sling.points[2][1]) / 3;
          let nx = -(seg.y2 - seg.y1);
          let ny = seg.x2 - seg.x1;
          const len = Math.hypot(nx, ny) || 1;
          nx /= len;
          ny /= len;
          if ((ball.x - cx) * nx + (ball.y - cy) * ny < 0) { nx = -nx; ny = -ny; }
          ball.vx += nx * 300;
          ball.vy += ny * 300;
          this.sound.sling();
        },
      };
      const sub = Math.max(1, BALL.substeps);
      const sdt = dt / sub;
      for (let i = 0; i < sub; i += 1) {
        stepBall(ball, sdt, table, segments, hooks);
        this.flippers.left.collide(ball);
        this.flippers.right.collide(ball);
      }
      this.checkLaneSensors();
      this.checkSpinner(dt);
      this.checkRampCapture();
      if (!this.tryKickback() && ball.y > table.drainY) this.drain();
      // A ball that settles back into the plunger lane is served again.
      if (this.state === 'play' && ball.x > table.plunger.laneLeft && ball.y > 820
        && Math.hypot(ball.vx, ball.vy) < 45) {
        this.serveBall(false);
      }
    }

    for (let i = 0; i < this.laneCooldowns.length; i += 1) {
      if (this.laneCooldowns[i] > 0) this.laneCooldowns[i] -= dt;
    }
    for (const b of table.bumpers) if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 3.2);
    for (const s of table.slings) if (s.flash > 0) s.flash = Math.max(0, s.flash - dt * 3.2);
    for (const target of table.targets) if (target.flash > 0) target.flash = Math.max(0, target.flash - dt * 3.2);
    rules.update(dt);
    if (!wasFever && rules.fever) this.sound.fever();
  }

  frame(now) {
    const dtReal = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.input.takeStart()) {
      this.sound.unlock();
      if (this.state === 'attract' || this.state === 'over') this.newGame();
    }
    if (this.input.takeGuide()) this.guide = !this.guide;
    if (this.input.takeMute()) this.sound.muted = !this.sound.muted;

    // Flipper click on the press edge.
    if (this.input.leftHeld && !this.wasLeft) this.sound.flipper();
    if (this.input.rightHeld && !this.wasRight) this.sound.flipper();
    this.wasLeft = this.input.leftHeld;
    this.wasRight = this.input.rightHeld;

    if (!this.frozen) {
      if (this.state === 'serve') {
        if (this.input.plungerHeld) {
          this.plungerCharge = Math.min(1, this.plungerCharge + dtReal / PLUNGER.chargeSeconds);
        } else if (this.wasPlungerHeld) {
          this.launch();
        }
        // Flippers still answer while serving.
        this.flippers.left.held = this.input.leftHeld;
        this.flippers.right.held = this.input.rightHeld;
        this.flippers.left.update(dtReal);
        this.flippers.right.update(dtReal);
        this.rules.update(dtReal);
      } else if (this.state === 'play') {
        this.accumulator += dtReal;
        while (this.accumulator >= STEP) {
          this.stepPhysics(STEP);
          this.accumulator -= STEP;
          if (this.state !== 'play') { this.accumulator = 0; break; }
        }
      } else {
        this.rules.update(dtReal);
      }
    }
    this.wasPlungerHeld = this.input.plungerHeld;

    const t = now / 1000;
    drawScene(this.ctx, {
      table: this.table,
      rules: this.rules,
      ball: this.ball,
      flippers: this.flippers,
      plungerCharge: this.plungerCharge,
      guide: this.guide && this.state !== 'attract',
      t,
    });
    if (this.state === 'attract') drawAttract(this.ctx, t);
    if (this.state === 'over') drawGameOver(this.ctx, this.rules);
    this.syncHud();
    requestAnimationFrame((n) => this.frame(n));
  }

  setHud(key, value) {
    if (this.hudCache[key] !== value) {
      this.hudCache[key] = value;
      this.hud[key].textContent = value;
    }
  }

  syncHud() {
    const r = this.rules;
    this.setHud('score', r.score.toLocaleString('en-US'));
    this.setHud('high', Math.max(r.high, r.score).toLocaleString('en-US'));
    this.setHud('ball', `${Math.min(r.ballNumber, SCORE.ballsPerGame)} / ${SCORE.ballsPerGame}`);
    this.setHud('mult', `x${r.bonusMultiplier}`);
    this.setHud('combo', r.combo >= 2 ? `x${r.combo}` : '—');
    this.setHud('fever', r.fever ? `FEVER ${Math.ceil(r.feverTimer)}s — ALL x5` : (r.ballSaveTimer > 0 ? 'BALL SAVE' : ''));
    const fluffText = r.fever ? '♥'.repeat(10) : '♥'.repeat(r.fluff) + '♡'.repeat(SCORE.fluffMax - r.fluff);
    this.setHud('fluff', fluffText);
    this.setHud('status', `Score ${r.score}. Ball ${r.ballNumber}. ${r.fever ? 'Mofu fever!' : `Fluff ${r.fluff} of 10.`}`);
  }

  start() {
    requestAnimationFrame((n) => this.frame(n));
  }
}

const canvas = document.getElementById('game');
const hud = {};
for (const id of ['score', 'high', 'ball', 'mult', 'combo', 'fever', 'fluff', 'status']) {
  hud[id] = document.getElementById(id);
}
const game = new Game(canvas, hud);
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) stageShot(shot, game);
game.start();
window.__game = game;
