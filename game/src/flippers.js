// Fuwa Mofu Pinball — the two flippers. Each is a capsule swinging around
// its pivot: at rest it points down toward the drain; held, it snaps up at
// FLIPPER.swingSpeed. Collision treats the flipper as a moving segment and
// adds the surface velocity at the contact point, which is what makes a
// flip feel like a hit rather than a bounce.

import { FLIPPER } from './config.js';

export class Flipper {
  constructor(pivot, side) {
    this.pivot = pivot;
    this.side = side; // 'left' points right at rest, 'right' points left
    this.held = false;
    this.angle = this.restAngle();
    this.omega = 0;
  }

  restAngle() {
    const rest = (FLIPPER.restDeg * Math.PI) / 180;
    return this.side === 'left' ? rest : Math.PI - rest;
  }

  upAngle() {
    const up = (FLIPPER.upDeg * Math.PI) / 180;
    return this.side === 'left' ? up : Math.PI - up;
  }

  tip() {
    return {
      x: this.pivot.x + Math.cos(this.angle) * FLIPPER.length,
      y: this.pivot.y + Math.sin(this.angle) * FLIPPER.length,
    };
  }

  update(dt) {
    const target = this.held ? this.upAngle() : this.restAngle();
    const speed = this.held ? FLIPPER.swingSpeed : FLIPPER.returnSpeed;
    const before = this.angle;
    if (this.angle < target) this.angle = Math.min(target, this.angle + speed * dt);
    else if (this.angle > target) this.angle = Math.max(target, this.angle - speed * dt);
    this.omega = dt > 0 ? (this.angle - before) / dt : 0;
  }

  /** Collide the ball with this flipper's capsule; true on contact. */
  collide(ball) {
    const tip = this.tip();
    const dx = tip.x - this.pivot.x;
    const dy = tip.y - this.pivot.y;
    const len2 = dx * dx + dy * dy;
    let t = ((ball.x - this.pivot.x) * dx + (ball.y - this.pivot.y) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const px = this.pivot.x + dx * t;
    const py = this.pivot.y + dy * t;
    let nx = ball.x - px;
    let ny = ball.y - py;
    const dist = Math.hypot(nx, ny);
    const min = ball.r + FLIPPER.radius;
    if (dist >= min || dist === 0) return false;
    nx /= dist;
    ny /= dist;
    ball.x = px + nx * min;
    ball.y = py + ny * min;
    // Surface velocity at the contact point from the swing: v = omega x r.
    const rx = px - this.pivot.x;
    const ry = py - this.pivot.y;
    const svx = -this.omega * ry;
    const svy = this.omega * rx;
    const rvx = ball.vx - svx;
    const rvy = ball.vy - svy;
    const vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      ball.vx -= (1 + 0.25) * vn * nx;
      ball.vy -= (1 + 0.25) * vn * ny;
    }
    // While the flipper is swinging up, feed its motion into the ball so a
    // caught ball leaves with real pace.
    if (this.omega !== 0) {
      ball.vx += svx * 0.55;
      ball.vy += svy * 0.55;
    }
    return true;
  }
}
