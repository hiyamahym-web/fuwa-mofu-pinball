// Fuwa Mofu Pinball — the staged scenes behind ?shot=fever|table|ramp|over.
// Each scene sets a real game state (the same objects live play uses) and
// freezes the physics, so the frame is the game's own render of a moment
// that real play reaches: fever with the Dream Ramp open, a fresh ball on
// the plunger with the guide up, a combo run halfway up the Rainbow Ramp,
// and the game-over card after a finished game.

export function stageShot(name, game) {
  const { rules, table, ball } = game;
  game.guide = false;
  game.frozen = true;

  if (name === 'table') {
    game.state = 'serve';
    game.guide = true;
    rules.ballNumber = 2;
    rules.score = 34200;
    rules.high = 186300;
    rules.fluff = 6;
    rules.bonusMultiplier = 2;
    table.lanes[0].lit = true;
    ball.active = true;
    ball.x = table.plunger.x;
    ball.y = table.plunger.restY;
    return;
  }

  if (name === 'ramp') {
    game.state = 'play';
    rules.score = 58750;
    rules.high = 186300;
    rules.fluff = 7;
    rules.combo = 4;
    rules.comboTimer = 3;
    rules.bonusMultiplier = 2;
    table.lanes[0].lit = true;
    table.lanes[1].lit = true;
    table.lanes[2].lit = true;
    table.targets[0].down = true;
    table.targets[1].down = true;
    table.targets[2].down = true;
    ball.active = true;
    ball.ramp = table.ramps[0];
    ball.rampT = 0.52;
    rules.popup(300, 210, 'COMBO x4', '#8a6fd6');
    return;
  }

  if (name === 'over') {
    game.state = 'over';
    rules.ballNumber = 3;
    rules.score = 186300;
    rules.high = 186300;
    rules.stats = { bumpers: 47, ramps: 5, jackpots: 1, fevers: 2, maxCombo: 6, targets: 13 };
    ball.active = false;
    return;
  }

  // 'fever' — the cover: MOFU FEVER at full roar, the ball halfway up the
  // Dream Ramp toward the jackpot, guide badges on so the sheet explains
  // the whole chain at a glance.
  game.state = 'play';
  game.guide = true;
  rules.score = 128450;
  rules.high = 186300;
  rules.feverTimer = 14;
  rules.combo = 4;
  rules.comboTimer = 3;
  rules.bonusMultiplier = 3;
  table.lanes[0].lit = true;
  table.lanes[1].lit = true;
  table.targets[0].down = true;
  table.targets[1].down = true;
  for (const b of table.bumpers) b.flash = 0.8;
  ball.active = true;
  ball.ramp = table.ramps[1];
  ball.rampT = 0.45;
  rules.popup(300, 578, 'JACKPOT 50,000', '#f2668b');
}
