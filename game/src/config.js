// Fuwa Mofu Pinball — every tuning number for the table in one place.
// Playfield units are pixels on a 600 x 900 canvas; the page scales it to fit.

export const FIELD = { width: 600, height: 900 };

export const BALL = {
  radius: 11,
  gravity: 1400,          // px / s^2, downward
  maxSpeed: 1950,         // hard cap so collisions stay stable
  restitution: 0.32,      // default wall bounce
  substeps: 5,            // physics substeps per 60 fps frame
};

export const FLIPPER = {
  length: 80,
  radius: 13,
  restDeg: 32,            // pointing down toward the drain at rest
  upDeg: -30,             // swung up
  swingSpeed: 26,         // rad / s going up: the snap
  returnSpeed: 11,        // rad / s falling back
  leftPivot: { x: 208, y: 812 },
  rightPivot: { x: 392, y: 812 },
};

export const PLUNGER = {
  x: 564,                 // centre of the launch lane
  restY: 862,             // where the ball sits on the plunger
  minPower: 850,
  maxPower: 1920,
  chargeSeconds: 0.9,     // hold this long for a full-power launch
};

export const SCORE = {
  bumper: 100,
  slingshot: 50,
  spinnerTick: 25,
  lane: 250,
  laneSetBonus: 2500,     // completing M O F U
  target: 500,
  targetSetBonus: 5000,   // completing F U W A and the heart
  rainbowRamp: 10000,
  dreamJackpot: 50000,
  feverSeconds: 20,
  fluffPerBumper: 1,
  fluffPerTargetSet: 3,
  fluffMax: 10,
  feverMultiplier: 5,
  maxBonusMultiplier: 5,
  comboWindowSeconds: 4,
  comboMax: 8,
  ballSaveSeconds: 8,
  ballsPerGame: 3,
};

// The Yume-Mofu Pastel Print palette: cream paper, candy pink, mint, lavender.
export const INK = '#4a3550';
export const PAPER = '#fdf3e3';
export const PINK = '#ff9fb8';
export const PINK_DEEP = '#f2668b';
export const MINT = '#9fe3c0';
export const LAVENDER = '#c3b2f2';
export const BUTTER = '#ffd98a';
export const SKY = '#a5d8f0';
export const WHITE = '#fffaf2';
