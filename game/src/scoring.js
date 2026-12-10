// Fuwa Mofu Pinball — the rules. Every score flows through here so the
// chain stays readable: bumpers pump the Fluff Meter, a full meter bursts
// into MOFU FEVER (x5 and the Dream Ramp opens), the MOFU lanes raise the
// bonus multiplier, the FUWA targets re-arm the Kickback, and ramps pay
// the combo. Popups are floating score texts the renderer draws.

import { SCORE } from './config.js';

export class Rules {
  constructor(table) {
    this.table = table;
    this.resetGame();
  }

  resetGame() {
    this.score = 0;
    this.high = Math.max(this.high ?? 0, this.score);
    this.ballNumber = 1;
    this.bonusMultiplier = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.fluff = 0;
    this.feverTimer = 0;
    this.kickbackArmed = true;
    this.ballSaveTimer = 0;
    this.popups = [];
    this.stats = { bumpers: 0, ramps: 0, jackpots: 0, fevers: 0, maxCombo: 0, targets: 0 };
    this.resetBallFeatures();
  }

  resetBallFeatures() {
    for (const t of this.table.targets) t.down = false;
    for (const l of this.table.lanes) l.lit = false;
    this.combo = 0;
    this.comboTimer = 0;
  }

  get fever() {
    return this.feverTimer > 0;
  }

  get dreamOpen() {
    return this.fever;
  }

  popup(x, y, text, color) {
    this.popups.push({ x, y, text, color: color ?? '#f2668b', life: 1 });
  }

  /** Award base points with the fever multiplier applied; returns the award. */
  award(base, x, y, label) {
    const points = base * (this.fever ? SCORE.feverMultiplier : 1);
    this.score += points;
    if (x !== undefined) this.popup(x, y, `${label ?? ''} +${points.toLocaleString('en-US')}`);
    return points;
  }

  bumpCombo(x, y) {
    this.combo = Math.min(SCORE.comboMax, this.combo + 1);
    this.comboTimer = SCORE.comboWindowSeconds;
    this.stats.maxCombo = Math.max(this.stats.maxCombo, this.combo);
    if (this.combo >= 2) this.popup(x, y - 26, `COMBO x${this.combo}`, '#8a6fd6');
  }

  addFluff(amount, x, y) {
    if (this.fever) return;
    this.fluff = Math.min(SCORE.fluffMax, this.fluff + amount);
    if (this.fluff >= SCORE.fluffMax) {
      this.feverTimer = SCORE.feverSeconds;
      this.stats.fevers += 1;
      this.fluff = 0;
      this.popup(x ?? 300, (y ?? 200) - 40, 'MOFU FEVER! x5 — DREAM RAMP OPEN', '#f2668b');
    }
  }

  onBumper(ball) {
    this.stats.bumpers += 1;
    this.award(SCORE.bumper, ball.x, ball.y - 30);
    this.addFluff(SCORE.fluffPerBumper, ball.x, ball.y);
    return 'bumper';
  }

  onSlingshot(ball) {
    this.award(SCORE.slingshot, ball.x, ball.y - 24);
    return 'sling';
  }

  onSpinner(ball) {
    this.award(SCORE.spinnerTick, ball.x, ball.y - 24);
    return 'spinner';
  }

  onLane(lane, ball) {
    if (lane.lit) {
      this.award(50, ball.x, ball.y);
      return null;
    }
    lane.lit = true;
    this.award(SCORE.lane * this.bonusMultiplier, ball.x, ball.y - 10, lane.letter);
    this.bumpCombo(ball.x, ball.y);
    if (this.table.lanes.every((l) => l.lit)) {
      this.bonusMultiplier = Math.min(SCORE.maxBonusMultiplier, this.bonusMultiplier + 1);
      for (const l of this.table.lanes) l.lit = false;
      this.popup(288, 190, `MOFU! BONUS x${this.bonusMultiplier}`, '#8a6fd6');
      this.score += SCORE.laneSetBonus;
      return 'lanesComplete';
    }
    return 'lane';
  }

  onTarget(target, ball) {
    if (target.down) return null;
    target.down = true;
    target.flash = 1;
    this.stats.targets += 1;
    this.award(SCORE.target * this.bonusMultiplier, ball.x + 40, ball.y, target.letter);
    this.bumpCombo(ball.x, ball.y);
    if (this.table.targets.every((t) => t.down)) {
      this.score += SCORE.targetSetBonus;
      this.popup(150, 380, `FUWA! +${SCORE.targetSetBonus.toLocaleString('en-US')} — KICKBACK ARMED`, '#f2668b');
      this.kickbackArmed = true;
      this.addFluff(SCORE.fluffPerTargetSet, 150, 380);
      for (const t of this.table.targets) t.down = false;
      return 'targetsComplete';
    }
    return 'target';
  }

  onRamp(ramp, ball) {
    this.stats.ramps += 1;
    this.bumpCombo(ramp.exit.x, ramp.exit.y + 30);
    if (ramp.id === 'dream') {
      this.stats.jackpots += 1;
      const points = SCORE.dreamJackpot; // already the fever prize; no extra x5
      this.score += points;
      this.popup(ramp.exit.x, ramp.exit.y + 44, `JACKPOT +${points.toLocaleString('en-US')}`, '#f2668b');
      return 'jackpot';
    }
    const base = SCORE.rainbowRamp * Math.max(1, this.combo);
    this.award(base, ramp.exit.x, ramp.exit.y + 30, 'RAINBOW');
    return 'ramp';
  }

  /** Per-frame timers; returns events ('feverEnd') for sound and banners. */
  update(dt) {
    const events = [];
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.ballSaveTimer > 0) this.ballSaveTimer -= dt;
    if (this.feverTimer > 0) {
      this.feverTimer -= dt;
      if (this.feverTimer <= 0) {
        this.feverTimer = 0;
        events.push('feverEnd');
      }
    }
    for (const p of this.popups) {
      p.life -= dt * 0.9;
      p.y -= dt * 34;
    }
    this.popups = this.popups.filter((p) => p.life > 0);
    return events;
  }
}
