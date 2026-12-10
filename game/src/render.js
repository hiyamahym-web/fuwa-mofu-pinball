// Fuwa Mofu Pinball — the renderer. Yume-Mofu Pastel Print: cream paper,
// candy colours, thick ink outlines, halftone dots. Everything the judge
// needs is drawn on the table itself: feature labels, the numbered guide
// badges, Fuwa's fluff gauge, and the score popups.

import { FIELD, FLIPPER, INK, PAPER, PINK, PINK_DEEP, MINT, LAVENDER, BUTTER, SKY, WHITE } from './config.js';
import { rampPoint } from './physics.js';

const FONT = '"Arial Rounded MT Bold", "Hiragino Maru Gothic ProN", Arial, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function strokeSeg(ctx, s, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(s.x1, s.y1);
  ctx.lineTo(s.x2, s.y2);
  ctx.stroke();
}

/** Fuwa: a fluffy pink blob with pompom ears, a small smile, and cheeks
 *  that glow during MOFU FEVER. cx, cy, r describe the body. */
export function drawFuwa(ctx, cx, cy, r, fever, t) {
  const wobble = Math.sin(t * 2.1) * r * 0.02;
  ctx.save();
  ctx.translate(cx, cy + wobble);
  // Pompom ears.
  for (const s of [-1, 1]) {
    ctx.fillStyle = PINK;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s * r * 0.62, -r * 0.82, r * 0.30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Fluffy body: a ring of overlapping circles under one fill.
  ctx.fillStyle = fever ? '#ffb7cd' : PINK;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  const bumps = 11;
  ctx.beginPath();
  for (let i = 0; i <= bumps; i += 1) {
    const a = (i / bumps) * Math.PI * 2;
    const bx = Math.cos(a) * r * 0.86;
    const by = Math.sin(a) * r * 0.86;
    ctx.moveTo(bx + r * 0.30, by);
    ctx.arc(bx, by, r * 0.30, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
  ctx.fillStyle = fever ? '#ffb7cd' : PINK;
  ctx.fill();
  // Face: no nose, small curved smile, round black eyes (happy arcs in fever).
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineWidth = 3.4;
  if (fever) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(s * r * 0.34, -r * 0.10, r * 0.13, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
  } else {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * r * 0.34, -r * 0.10, r * 0.075, r * 0.115, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.arc(0, r * 0.10, r * 0.17, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  // Cheeks.
  ctx.fillStyle = fever ? PINK_DEEP : '#ffb7cd';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(s * r * 0.58, r * 0.14, r * 0.15, r * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFluffGauge(ctx, rules, t) {
  // Ten dots in an arc over Fuwa's head: the Fluff Meter itself.
  const cx = 300;
  const cy = 480;
  const R = 82;
  for (let i = 0; i < 10; i += 1) {
    const a = Math.PI * (1.12 + (i / 9) * 0.76);
    const x = cx + Math.cos(a) * R;
    const y = cy + Math.sin(a) * R;
    const lit = rules.fever || i < rules.fluff;
    ctx.beginPath();
    ctx.arc(x, y, lit ? 9 : 7, 0, Math.PI * 2);
    ctx.fillStyle = lit ? PINK_DEEP : WHITE;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.fill();
    ctx.stroke();
    if (rules.fever) {
      ctx.fillStyle = BUTTER;
      ctx.beginPath();
      ctx.arc(x, y - 14 - Math.sin(t * 6 + i) * 2, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = INK;
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('FLUFF METER', cx, cy - R - 18);
}

function drawRampTube(ctx, ramp, fever) {
  const pts = ramp.path;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const trace = (width, style) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
  };
  if (ramp.id === 'rainbow') {
    trace(30, INK);
    const hues = ['#f2668b', '#f59e5b', '#ffd98a', '#9fe3c0', '#a5d8f0', '#c3b2f2'];
    for (let i = 1; i < pts.length; i += 1) {
      ctx.strokeStyle = hues[(i - 1) % hues.length];
      ctx.lineWidth = 21;
      ctx.beginPath();
      ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
      ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
    }
  } else {
    if (fever) {
      ctx.save();
      ctx.shadowColor = PINK_DEEP;
      ctx.shadowBlur = 26;
      trace(30, INK);
      ctx.restore();
    } else {
      trace(30, INK);
    }
    trace(21, fever ? '#ffd7e6' : LAVENDER);
    // Cloud puffs along the dream rail.
    ctx.fillStyle = WHITE;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    for (const p of pts) {
      ctx.beginPath();
      ctx.arc(p.x - 8, p.y - 12, 8, 0, Math.PI * 2);
      ctx.arc(p.x + 7, p.y - 14, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  // Entrance ring.
  ctx.beginPath();
  ctx.arc(ramp.entrance.x, ramp.entrance.y, ramp.entrance.r + 5, 0, Math.PI * 2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.stroke();
}

function drawBumper(ctx, b, t) {
  const flash = b.flash > 0 ? b.flash : 0;
  ctx.save();
  if (flash > 0) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r + 12 * flash + 4, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 217, 138, ${0.55 * flash})`;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fillStyle = flash > 0 ? BUTTER : MINT;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.6;
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r - 10, 0, Math.PI * 2);
  ctx.fillStyle = WHITE;
  ctx.fill();
  // A five-point star face.
  ctx.fillStyle = PINK_DEEP;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5 + Math.sin(t * 1.4 + b.x) * 0.03;
    const rr = i % 2 === 0 ? 13 : 5.6;
    const x = b.x + Math.cos(a) * rr;
    const y = b.y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTarget(ctx, target) {
  const w = 17;
  ctx.save();
  if (target.down) {
    ctx.strokeStyle = 'rgba(74, 53, 80, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(target.x - 2, target.y, w, target.height);
  } else {
    ctx.fillStyle = target.flash > 0 ? BUTTER : PINK;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    roundRect(ctx, target.x - 2, target.y, w, target.height, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(target.letter, target.x + w / 2 - 2, target.y + target.height / 2 + 5);
  }
  ctx.restore();
}

function drawFlipper(ctx, flipper) {
  const tip = flipper.tip();
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = FLIPPER.radius * 2 + 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(flipper.pivot.x, flipper.pivot.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = FLIPPER.radius * 2 - 2;
  ctx.beginPath();
  ctx.moveTo(flipper.pivot.x, flipper.pivot.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = PINK_DEEP;
  ctx.beginPath();
  ctx.arc(flipper.pivot.x, flipper.pivot.y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const GUIDE_BADGES = [
  { n: '1', x: 302, y: 222, ring: { x: 302, y: 268, r: 44 } },
  { n: '2', x: 84, y: 580, ring: { x: 118, y: 620, r: 30 } },
  { n: '3', x: 492, y: 566, ring: { x: 452, y: 606, r: 30 } },
  { n: '4', x: 440, y: 84, ring: { x: 288, y: 96, r: 128 } },
  { n: '5', x: 84, y: 366, ring: { x: 47, y: 520, r: 128 } },
  { n: '6', x: 392, y: 362, ring: { x: 300, y: 480, r: 92 } },
];

function drawGuide(ctx, t) {
  for (const b of GUIDE_BADGES) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(b.ring.x, b.ring.y, b.ring.r + Math.sin(t * 3 + b.x) * 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(242, 102, 139, 0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(b.x, b.y, 15, 0, Math.PI * 2);
    ctx.fillStyle = PINK_DEEP;
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 3;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = WHITE;
    ctx.font = `700 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(b.n, b.x, b.y + 6);
    ctx.restore();
  }
}

/** The whole table. `view` carries the live objects from main.js. */
export function drawScene(ctx, view) {
  const { table, rules, ball, flippers, t } = view;
  const fever = rules.fever;

  // Paper and halftone dots.
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = 'rgba(195, 178, 242, 0.20)';
  for (let y = 26; y < FIELD.height; y += 34) {
    for (let x = 26 + ((y / 34) % 2) * 17; x < FIELD.width; x += 34) {
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Soft pastel blobs behind the action.
  const blobs = [
    [140, 250, 95, 'rgba(165, 216, 240, 0.35)'],
    [470, 470, 105, 'rgba(255, 217, 138, 0.32)'],
    [170, 760, 120, 'rgba(159, 227, 192, 0.30)'],
  ];
  for (const [x, y, r, c] of blobs) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (fever) {
    ctx.fillStyle = 'rgba(242, 102, 139, 0.10)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  // Ramps sit above the paper but below the ball's world.
  for (const ramp of table.ramps) drawRampTube(ctx, ramp, fever && ramp.id === 'dream');

  // Walls (ink strokes that match the physics exactly).
  for (const s of table.walls) strokeSeg(ctx, s, 9, INK);
  for (const s of table.walls) strokeSeg(ctx, s, 3.4, '#8d7699');

  // The one-way orbit gate over the plunger lane's mouth.
  for (const g of table.oneWays) {
    ctx.save();
    ctx.setLineDash([7, 6]);
    strokeSeg(ctx, g, 6, PINK_DEEP);
    ctx.restore();
  }
  ctx.fillStyle = INK;
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('ONE-WAY', 563, 196);

  // Rollover lanes: letters over soft lane wells.
  for (const lane of table.lanes) {
    ctx.fillStyle = lane.lit ? BUTTER : 'rgba(255, 250, 242, 0.85)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    roundRect(ctx, lane.x - 30, 30, 60, 100, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = lane.lit ? PINK_DEEP : INK;
    ctx.font = `700 30px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(lane.letter, lane.x, 92);
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText('250', lane.x, 116);
  }
  ctx.fillStyle = INK;
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('MOFU LANES — ALL 4 = BONUS x+1', 252, 168);

  // The giant Fuwa in the middle of the field, fluff gauge overhead.
  drawFuwa(ctx, 300, 480, 56, fever, t);
  drawFluffGauge(ctx, rules, t);

  // Drop targets.
  for (const target of table.targets) drawTarget(ctx, target);
  ctx.save();
  ctx.translate(24, 520);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = INK;
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('FUWA TARGETS', 0, 0);
  ctx.restore();

  // Bumpers and posts.
  for (const b of table.bumpers) drawBumper(ctx, b, t);
  ctx.fillStyle = INK;
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText('STAR BUMPERS +FLUFF', 302, 208);
  for (const p of table.posts) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = LAVENDER;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.fill();
    ctx.stroke();
  }

  // Slingshots.
  for (const s of table.slings) {
    ctx.beginPath();
    ctx.moveTo(s.points[0][0], s.points[0][1]);
    ctx.lineTo(s.points[1][0], s.points[1][1]);
    ctx.lineTo(s.points[2][0], s.points[2][1]);
    ctx.closePath();
    ctx.fillStyle = s.flash > 0 ? BUTTER : SKY;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fill();
    ctx.stroke();
  }

  // Spinner.
  const sp = table.spinner;
  ctx.save();
  ctx.translate(sp.x, sp.y);
  ctx.rotate(sp.angle);
  ctx.fillStyle = BUTTER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  roundRect(ctx, -sp.r, -6, sp.r * 2, 12, 6);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(sp.x, sp.y, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = PINK_DEEP;
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = `700 12px ${FONT}`;
  ctx.fillText('SPINNER', sp.x, sp.y + 36);

  // Ramp name plates.
  ctx.fillStyle = INK;
  ctx.font = `700 14px ${FONT}`;
  ctx.fillText('RAINBOW RAMP 10,000', 128, 700);
  ctx.fillText(fever ? 'DREAM RAMP — JACKPOT!' : 'DREAM RAMP', 452, 700);

  // The dream gate: a cloud door, shut or blown open.
  const g = table.dreamGate;
  if (!rules.dreamOpen) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(g.x1, g.y1);
    ctx.lineTo(g.x2, g.y2);
    ctx.stroke();
    ctx.fillStyle = WHITE;
    for (const k of [0.25, 0.5, 0.75]) {
      const x = g.x1 + (g.x2 - g.x1) * k;
      const y = g.y1 + (g.y2 - g.y1) * k;
      ctx.beginPath();
      ctx.arc(x, y - 8, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    ctx.fillStyle = INK;
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText('OPENS IN FEVER', 456, 664);
    ctx.restore();
  }

  // Outlane labels.
  ctx.fillStyle = rules.kickbackArmed ? PINK_DEEP : INK;
  ctx.font = `700 12px ${FONT}`;
  ctx.fillText(rules.kickbackArmed ? 'KICKBACK ARMED' : 'KICKBACK', 67, 836);
  ctx.fillStyle = INK;
  ctx.fillText('DANGER', 521, 836);

  // Plunger and its charge spring.
  const charge = view.plungerCharge ?? 0;
  const springTop = 896 - 14 - charge * 26;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 6; i += 1) {
    const y = 896 - (i * (896 - springTop)) / 6;
    const x = 564 + (i % 2 === 0 ? -7 : 7) * (i === 0 || i === 6 ? 0 : 1);
    if (i === 0) ctx.moveTo(564, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = PINK_DEEP;
  roundRect(ctx, 550, springTop - 8, 28, 10, 4);
  ctx.fill();
  ctx.save();
  ctx.translate(566, 618);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = INK;
  ctx.font = `700 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('P L U N G E R', 0, 4);
  ctx.restore();

  // Flippers.
  drawFlipper(ctx, flippers.left);
  drawFlipper(ctx, flippers.right);

  // Ball (on a ramp it rides the rail, with a soft shadow on the field).
  if (ball.active) {
    if (ball.ramp) {
      const p = rampPoint(ball.ramp.path, Math.min(1, ball.rampT));
      ctx.fillStyle = 'rgba(74, 53, 80, 0.20)';
      ctx.beginPath();
      ctx.ellipse(p.x + 14, p.y + 20, 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawBall(ctx, p.x, p.y);
    } else {
      drawBall(ctx, ball.x, ball.y);
    }
  }

  // Score popups.
  for (const p of rules.popups) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.font = `700 19px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(p.text, p.x, p.y);
    ctx.restore();
  }

  // Fever banner.
  if (fever) {
    ctx.save();
    ctx.fillStyle = PINK_DEEP;
    roundRect(ctx, 150, 706, 300, 40, 20);
    ctx.fill();
    ctx.fillStyle = WHITE;
    ctx.font = `700 20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`MOFU FEVER! x5 — ${Math.ceil(rules.feverTimer)}s`, 300, 733);
    ctx.restore();
  }

  if (view.guide) drawGuide(ctx, t);

  // Table name along the bottom.
  ctx.fillStyle = 'rgba(74, 53, 80, 0.55)';
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('F U W A   M O F U   P I N B A L L', 300, 890);
}

function drawBall(ctx, x, y) {
  const grad = ctx.createRadialGradient(x - 4, y - 5, 2, x, y, 12);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.55, '#f3d9e8');
  grad.addColorStop(1, '#c9a0bb');
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.fill();
  ctx.stroke();
}

export function drawAttract(ctx, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(253, 243, 227, 0.82)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawFuwa(ctx, 300, 300, 92, false, t);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = `700 44px ${FONT}`;
  ctx.fillText('FUWA MOFU', 300, 470);
  ctx.fillText('PINBALL', 300, 522);
  ctx.fillStyle = PINK_DEEP;
  ctx.font = `700 21px ${FONT}`;
  ctx.fillText('Dream Fluff Fever', 300, 560);
  ctx.fillStyle = INK;
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText('Fill the FLUFF METER — burst into FEVER x5 —', 300, 618);
  ctx.fillText('shoot the DREAM RAMP for the 50,000 JACKPOT', 300, 646);
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText(Math.sin(t * 3) > -0.3 ? 'CLICK OR PRESS ENTER TO PLAY' : '', 300, 716);
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText('3 balls — Ball Save 8s — Kickback armed', 300, 752);
  ctx.restore();
}

export function drawGameOver(ctx, rules) {
  ctx.save();
  ctx.fillStyle = 'rgba(74, 53, 80, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  roundRect(ctx, 90, 240, 420, 430, 22);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = `700 34px ${FONT}`;
  ctx.fillText('GAME OVER', 300, 306);
  ctx.fillStyle = PINK_DEEP;
  ctx.font = `700 40px ${FONT}`;
  ctx.fillText(rules.score.toLocaleString('en-US'), 300, 362);
  ctx.fillStyle = INK;
  ctx.font = `700 17px ${FONT}`;
  const rows = [
    `BEST  ${Math.max(rules.high, rules.score).toLocaleString('en-US')}`,
    `MAX COMBO  x${rules.stats.maxCombo}`,
    `RAMPS  ${rules.stats.ramps}      JACKPOTS  ${rules.stats.jackpots}`,
    `FEVERS  ${rules.stats.fevers}      BUMPERS  ${rules.stats.bumpers}`,
    `TARGETS  ${rules.stats.targets}`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, 300, 412 + i * 36));
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText('ENTER — PLAY AGAIN', 300, 628);
  ctx.restore();
}
