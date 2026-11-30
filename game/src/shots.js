// Deterministic, real-simulation staging
// for the three required browser screenshots.

import {
  SCREEN_TITLE,
  SCREEN_PLAY,
  SCREEN_OVER
} from './render.js';

export function stageShot(name, world) {

  world.reset();

  const s = world.state;

  s.ship.gold = 180;
  s.ship.crew = 23;
  s.ship.cargo = 22;
  s.ship.ammo = 72;
  s.ship.food = 92;

  if (name === 'play' || name === 'end') {

    s.screen = 'play';

    s.time = 36;

    s.ship.x += 180;
    s.ship.y -= 90;

    s.ship.angle = -0.55;
    s.ship.speed = 112;

    s.camera.x = s.ship.x;
    s.camera.y = s.ship.y;

    const enemy = s.enemies.find(v => v.active);

    if (enemy) {
      enemy.x = s.ship.x + 330;
      enemy.y = s.ship.y - 180;
      enemy.hull = 48;
    }

    for (let i = 0; i < 4; i++) {

      const input = {
        axis: () => 0,
        held: () => false,
        pointer: { down: false }
      };

      world.update(1 / 60, input);
    }

    if (name === 'end') {

      s.ship.hull = 0;
      s.ship.score = 360;

      s.screen = 'over';
    }

    return {
      screen:
        name === 'end'
          ? SCREEN_OVER
          : SCREEN_PLAY
    };
  }

  return {
    screen: SCREEN_TITLE
  };
}
