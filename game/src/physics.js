// Fuwa Mofu Pinball — ball physics: gravity, and collisions against line
// segments and circles, resolved by pushing the ball out along the contact
// normal and reflecting its velocity with the surface's bounce. Bumper
// circles add their own kick. Everything runs in fixed substeps so a fast
// ball cannot tunnel through a thin wall.

import { BALL } from './config.js';

export function makeBall() {
  return { x: 0, y: 0, vx: 0, vy: 0, r: BALL.radius, active: false, ramp: null, rampT: 0 };
}

function clampSpeed(ball) {
  const s = Math.hypot(ball.vx, ball.vy);
  if (s > BALL.maxSpeed) {
    ball.vx = (ball.vx / s) * BALL.maxSpeed;
    ball.vy = (ball.vy / s) * BALL.maxSpeed;
  }
}

/** One collision with a segment; returns the segment when contact happened. */
export function collideSegment(ball, s) {
  const dx = s.x2 - s.x1;
  const dy = s.y2 - s.y1;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((ball.x - s.x1) * dx + (ball.y - s.y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const px = s.x1 + dx * t;
  const py = s.y1 + dy * t;
  let nx = ball.x - px;
  let ny = ball.y - py;
  const dist = Math.hypot(nx, ny);
  if (dist >= ball.r || dist === 0) return null;
  nx /= dist;
  ny /= dist;
  ball.x = px + nx * ball.r;
  ball.y = py + ny * ball.r;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    const bounce = s.bounce ?? BALL.restitution;
    ball.vx -= (1 + bounce) * vn * nx;
    ball.vy -= (1 + bounce) * vn * ny;
  }
  return s;
}

/** One collision with a circle; kick > 0 makes it a bumper that pops. */
export function collideCircle(ball, c, kick) {
  let nx = ball.x - c.x;
  let ny = ball.y - c.y;
  const dist = Math.hypot(nx, ny);
  const min = ball.r + c.r;
  if (dist >= min || dist === 0) return false;
  nx /= dist;
  ny /= dist;
  ball.x = c.x + nx * min;
  ball.y = c.y + ny * min;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + 0.45) * vn * nx;
    ball.vy -= (1 + 0.45) * vn * ny;
  }
  if (kick > 0) {
    ball.vx += nx * kick;
    ball.vy += ny * kick;
  }
  return true;
}

/**
 * Advance the ball one substep against the table. `hooks` receives the
 * events worth scoring or sounding: onBumper(circle), onTarget(seg),
 * onSling(seg), onPost(circle). Ramp riding is the caller's job: while
 * ball.ramp is set this function is not called for the ball.
 */
export function stepBall(ball, dt, table, segments, hooks) {
  ball.vy += BALL.gravity * dt;
  clampSpeed(ball);
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  for (const c of table.bumpers) {
    if (collideCircle(ball, c, 330)) {
      c.flash = 1;
      hooks.onBumper(c);
    }
  }
  for (const c of table.posts) collideCircle(ball, c, 0);
  for (const s of segments) {
    if (collideSegment(ball, s)) {
      if (s.target && hooks.onTarget) hooks.onTarget(s);
      if (s.sling && s.face && hooks.onSling) hooks.onSling(s);
    }
  }
  // One-way flaps: collide only for a ball on the normal side moving
  // against the normal; from behind, the ball passes straight through.
  for (const g of table.oneWays ?? []) {
    const dx = g.x2 - g.x1;
    const dy = g.y2 - g.y1;
    const len2 = dx * dx + dy * dy;
    let t = len2 === 0 ? 0 : ((ball.x - g.x1) * dx + (ball.y - g.y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const px = g.x1 + dx * t;
    const py = g.y1 + dy * t;
    const ox = ball.x - px;
    const oy = ball.y - py;
    const side = ox * g.nx + oy * g.ny;
    const dist = Math.hypot(ox, oy);
    if (side > 0 && dist < ball.r) {
      ball.x = px + g.nx * ball.r;
      ball.y = py + g.ny * ball.r;
      const vn = ball.vx * g.nx + ball.vy * g.ny;
      if (vn < 0) {
        ball.vx -= (1 + g.bounce) * vn * g.nx;
        ball.vy -= (1 + g.bounce) * vn * g.ny;
      }
    }
  }
  clampSpeed(ball);
}

/** Position along a ramp polyline at t in [0,1], by arc length. */
export function rampPoint(path, t) {
  let total = 0;
  const lens = [];
  for (let i = 1; i < path.length; i += 1) {
    const l = Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
    lens.push(l);
    total += l;
  }
  let want = t * total;
  for (let i = 0; i < lens.length; i += 1) {
    if (want <= lens[i]) {
      const k = lens[i] === 0 ? 0 : want / lens[i];
      return {
        x: path[i].x + (path[i + 1].x - path[i].x) * k,
        y: path[i].y + (path[i + 1].y - path[i].y) * k,
      };
    }
    want -= lens[i];
  }
  const last = path[path.length - 1];
  return { x: last.x, y: last.y };
}
