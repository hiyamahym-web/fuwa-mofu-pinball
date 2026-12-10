// Fuwa Mofu Pinball — the table itself: every wall, bumper, lane, ramp and
// target as plain geometry the physics step and the renderer both read.
// Segments are {x1,y1,x2,y2}; circles are {x,y,r}. Ramps are polylines the
// ball rides once it is captured at the entrance circle.

import { FIELD, FLIPPER, PLUNGER } from './config.js';

function seg(x1, y1, x2, y2, bounce) {
  return { x1, y1, x2, y2, bounce: bounce ?? 0.32 };
}

function arcSegments(cx, cy, r, fromDeg, toDeg, steps, bounce) {
  const out = [];
  for (let i = 0; i < steps; i += 1) {
    const a1 = ((fromDeg + ((toDeg - fromDeg) * i) / steps) * Math.PI) / 180;
    const a2 = ((fromDeg + ((toDeg - fromDeg) * (i + 1)) / steps) * Math.PI) / 180;
    out.push(seg(cx + r * Math.cos(a1), cy + r * Math.sin(a1), cx + r * Math.cos(a2), cy + r * Math.sin(a2), bounce));
  }
  return out;
}

export function buildTable() {
  const W = FIELD.width;
  const walls = [];

  // Outer shell: left wall, two rounded top corners, top edge, right wall.
  walls.push(seg(16, 150, 16, 905, 0.3));
  walls.push(...arcSegments(120, 120, 104, 180, 270, 6, 0.3));
  walls.push(seg(120, 16, 476, 16, 0.3));
  walls.push(...arcSegments(476, 120, 104, 270, 360, 6, 0.3));
  walls.push(seg(580, 120, 580, 905, 0.3));

  // Plunger lane: divider from under the orbit to the floor, and the lane
  // floor the ball rests on. The divider simply ends (with a round post):
  // a launched ball keeps rising past it, follows the top corner arc
  // across the top of the table and drops into the field — and a ball that
  // finds its way back into the lane mouth just returns to the plunger.
  walls.push(seg(544, 262, 544, 896, 0.25));
  walls.push(seg(544, 896, 580, 896, 0.1));

  // MOFU rollover lanes: five short dividers under the top edge make four
  // lanes; the sensor in each lane lights its letter when the ball passes.
  const laneDividers = [108, 180, 252, 324, 396];
  for (const x of laneDividers) walls.push(seg(x, 22, x, 138, 0.3));
  const lanePosts = laneDividers.map((x) => ({ x, y: 146, r: 7, kind: 'post' }));
  const lanes = [
    { letter: 'M', x: 144, lit: false },
    { letter: 'O', x: 216, lit: false },
    { letter: 'F', x: 288, lit: false },
    { letter: 'U', x: 360, lit: false },
  ];

  // Three Mofu Star Bumpers in a triangle under the lanes.
  const bumpers = [
    { x: 178, y: 330, r: 36, kind: 'bumper', flash: 0, label: '100' },
    { x: 302, y: 268, r: 36, kind: 'bumper', flash: 0, label: '100' },
    { x: 424, y: 336, r: 36, kind: 'bumper', flash: 0, label: '100' },
  ];

  // Guide posts that keep the upper field lively.
  const posts = [
    ...lanePosts,
    { x: 96, y: 226, r: 8, kind: 'post' },
    { x: 500, y: 232, r: 8, kind: 'post' },
    { x: 118, y: 486, r: 8, kind: 'post' },
    { x: 486, y: 492, r: 8, kind: 'post' },
    { x: 544, y: 262, r: 7, kind: 'post' },
  ];

  // FUWA drop targets: five tabs standing off the left wall. A hit drops
  // the tab (its segment leaves the wall list) and lights its letter.
  const targets = ['F', 'U', 'W', 'A', '♥'].map((letter, i) => ({
    letter,
    x: 47,
    y: 402 + i * 46,
    height: 32,
    down: false,
    flash: 0,
  }));
  const targetWallX = 47;

  // Slingshots: triangles above the flippers; the long face kicks.
  const slings = [
    { points: [[118, 682], [118, 742], [206, 754]], face: 2, flash: 0, side: 'left' },
    { points: [[482, 682], [482, 742], [394, 754]], face: 2, flash: 0, side: 'right' },
  ];

  // Inlane guides: from each slingshot's foot down toward its flipper.
  walls.push(seg(118, 742, 192, 806, 0.25));
  walls.push(seg(482, 742, 408, 806, 0.25));

  // Outlanes: a divider each side. The left one hides the Kickback; the
  // right one is just hungry.
  walls.push(seg(102, 688, 102, 806, 0.25));
  walls.push(seg(498, 688, 498, 806, 0.25));
  walls.push(seg(16, 700, 96, 780, 0.25));   // left outlane funnel; the right outlane (x 498..544) falls straight to the drain

  // The Cloud Spinner: a bar in the right orbit that the ball spins.
  const spinner = { x: 508, y: 372, r: 17, angle: 0, spin: 0, ticks: 0 };

  // Ramps. entrance: capture circle. path: the rail the ball rides.
  // exit: where it drops back to the field, and the velocity it leaves with.
  const ramps = [
    {
      id: 'rainbow',
      name: 'Rainbow Ramp',
      entrance: { x: 118, y: 620, r: 21 },
      minSpeed: 260,
      path: [
        { x: 118, y: 620 }, { x: 82, y: 500 }, { x: 82, y: 330 },
        { x: 112, y: 205 }, { x: 205, y: 148 }, { x: 300, y: 138 },
      ],
      exit: { x: 300, y: 138, vx: 40, vy: 30 },
      rideSeconds: 1.15,
    },
    {
      id: 'dream',
      name: 'Dream Ramp',
      entrance: { x: 452, y: 606, r: 21 },
      minSpeed: 260,
      path: [
        { x: 452, y: 606 }, { x: 514, y: 470 }, { x: 514, y: 300 },
        { x: 478, y: 192 }, { x: 392, y: 150 },
      ],
      exit: { x: 392, y: 150, vx: -30, vy: 30 },
      rideSeconds: 1.15,
    },
  ];

  // The Dream Ramp's cloud gate: a wall across its mouth while the gate is
  // shut. MOFU FEVER blows it open.
  const dreamGate = seg(424, 640, 488, 578, 0.4);

  // The orbit gate: a one-way flap across the plunger lane's mouth. It
  // only collides from the field side (its normal side), so a launched
  // ball passes up through it freely while a ball in play that drifts
  // toward the lane mouth is turned back into the field.
  const oneWays = [
    { x1: 544, y1: 262, x2: 580, y2: 214, nx: -0.8, ny: -0.6, bounce: 0.35 },
  ];

  // Guides that feed each ramp mouth so shots can actually be aimed.
  walls.push(seg(64, 668, 104, 640, 0.3));   // rainbow mouth, lower guide
  walls.push(seg(150, 560, 132, 596, 0.3));  // rainbow mouth, upper guide
  walls.push(seg(492, 556, 470, 584, 0.3));  // dream mouth, upper guide

  return {
    width: W,
    walls,
    bumpers,
    posts,
    lanes,
    targets,
    targetWallX,
    slings,
    spinner,
    ramps,
    dreamGate,
    oneWays,
    flippers: {
      left: { pivot: FLIPPER.leftPivot, side: 'left' },
      right: { pivot: FLIPPER.rightPivot, side: 'right' },
    },
    plunger: { x: PLUNGER.x, restY: PLUNGER.restY, laneTop: 250, laneLeft: 544 },
    drainY: 908,
  };
}

/** Wall segments active right now: the dream gate only while it is shut,
 *  and a drop target's tab only while the target stands. */
export function activeSegments(table, dreamOpen) {
  const segs = [...table.walls];
  if (!dreamOpen) segs.push(table.dreamGate);
  for (const t of table.targets) {
    if (!t.down) segs.push({ x1: t.x, y1: t.y, x2: t.x, y2: t.y + t.height, bounce: 0.35, target: t });
  }
  for (const s of table.slings) {
    const p = s.points;
    segs.push({ x1: p[0][0], y1: p[0][1], x2: p[1][0], y2: p[1][1], bounce: 0.3 });
    segs.push({ x1: p[1][0], y1: p[1][1], x2: p[2][0], y2: p[2][1], bounce: 0.3, sling: s, face: true });
    segs.push({ x1: p[2][0], y1: p[2][1], x2: p[0][0], y2: p[0][1], bounce: 0.3, sling: s, face: true });
  }
  return segs;
}
