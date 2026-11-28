// shots.js — deterministic screenshot scenes for Gobble Dash.
//
// The game reads ?shot=<name>&seed=<n> from the URL. Each scene sets up a
// fixed state, simulates a few frames so poses look alive, and then freezes:
// the screenshot is a real render of the game's own code, just staged.

import { GROUND_Y, TURKEY_X } from './turkey.js';
import { ESCAPE_DISTANCE } from './stages.js';

function simulate(game, steps, script) {
  for (let i = 0; i < steps; i++) {
    if (script) script(game, i);
    game.step(1 / 60);
    if (game.state !== 'play') break;
  }
}

export function applyShot(game, name, seed) {
  const s = seed || 7;
  if (name === 'title') {
    game.state = 'title';
    game.camX = 300;
    return;
  }

  if (name === 'play') {
    game.startRun(s);
    // Run a while: jump once, dash once, so the turkey is mid-air and the
    // farmer is close behind.
    simulate(game, 170, (g, i) => {
      if (i === 60) g.input.jumpPressed = true;
      if (i === 120) g.input.dashPressed = true;
    });
    game.lead = 30;
    // A carving knife mid-fall just ahead of the turkey, corn arc nearby.
    game.world.knives.push({
      x: game.camX + TURKEY_X + 190, y: 150, vy: 500, angle: 0.4, spin: 1.5, stuck: false,
    });
    game.world.corns.push(
      { x: game.camX + TURKEY_X + 120, y: GROUND_Y - 110, taken: false },
      { x: game.camX + TURKEY_X + 160, y: GROUND_Y - 150, taken: false },
    );
    return;
  }

  if (name === 'kitchen') {
    game.startRun(s);
    // Jump the run into the kitchen stage.
    game.camX = 610 * 40;
    game.world.nextSpawnX = game.camX + 500;
    simulate(game, 130, (g, i) => {
      if (i === 40) g.input.jumpPressed = true;
      if (i === 90) g.input.dashPressed = true;
    });
    game.lead = 18; // corner mode: the farmer is right behind
    // An oven just ahead and a knife falling on the turkey.
    game.world.obstacles.push(
      { kind: 'oven', x: game.camX + TURKEY_X + 260, w: 74, h: 74, passed: false, hit: false },
    );
    game.world.knives.push({
      x: game.camX + TURKEY_X + 60, y: 120, vy: 520, angle: -0.3, spin: -2, stuck: false,
    });
    return;
  }

  if (name === 'end') {
    game.startRun(s);
    simulate(game, 90);
    game.score = 1840;
    game.cornCount = 14;
    game.nearMissCount = 6;
    game.distance = 742;
    game.endRun('caught');
    return;
  }

  if (name === 'escaped') {
    game.startRun(s);
    simulate(game, 60);
    game.score = 13250;
    game.cornCount = 31;
    game.nearMissCount = 18;
    game.distance = ESCAPE_DISTANCE;
    game.endRun('escaped');
    return;
  }
}
