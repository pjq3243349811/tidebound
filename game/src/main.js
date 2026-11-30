// Application loop and screen transitions.
// The simulation runs at a fixed 60 Hz.

import {
  STEP,
  BEST_KEY
} from './config.js';

import {
  createRandom
} from './random.js';

import {
  createWorld
} from './world.js';

import {
  createInput
} from './input.js';

import {
  createRenderer,
  SCREEN_TITLE,
  SCREEN_PLAY,
  SCREEN_PAUSED,
  SCREEN_OVER
} from './render.js';

import {
  stageShot
} from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(
  location.search
);

const shot = params.get('shot');

const seed = Number.parseInt(
  params.get('seed') || '20261130',
  10
);

const canvas = document.getElementById('game');
const status = document.getElementById('status');

const world = createWorld(
  createRandom(
    Number.isFinite(seed) ? seed : 1
  )
);

const renderer = createRenderer(canvas);
const input = createInput(canvas);

function bestRead() {

  try {
    return Number(
      localStorage.getItem(BEST_KEY) || 0
    );
  } catch {
    return 0;
  }
}

function bestWrite(n) {

  try {
    localStorage.setItem(
      BEST_KEY,
      String(n)
    );
  } catch {
    // Storage may be disabled.
  }
}

let best = bestRead();

let screen = SCREEN_TITLE;
let acc = 0;
let last = performance.now();

function announce(message) {
  status.textContent = message;
}

function start() {

  world.reset();

  world.state.screen = 'play';

  screen = SCREEN_PLAY;
  acc = 0;

  announce('扬帆启航。');
}

function finish() {

  screen = SCREEN_OVER;

  world.state.screen = 'over';

  best = Math.max(
    best,
    world.state.ship.score
  );

  bestWrite(best);

  announce('船只沉没。航海结束。');
}

// One-shot gameplay commands.
function actions() {

  const s = world.state.ship;

  if (
    input.takePress('Enter') ||
    input.consumeClick()
  ) {

    if (
      screen === SCREEN_TITLE ||
      screen === SCREEN_OVER
    ) {

      start();
      return;
    }
  }

  // Pause / resume.
  if (input.takePress('KeyP')) {

    if (screen === SCREEN_PLAY) {

      screen = SCREEN_PAUSED;
      world.state.screen = 'paused';

    } else if (screen === SCREEN_PAUSED) {

      screen = SCREEN_PLAY;
      world.state.screen = 'play';
    }
  }

  if (screen === SCREEN_PLAY) {

    // Recruit crew.
    if (
      input.takePress('KeyQ') &&
      s.crew < 32 &&
      s.gold >= 25
    ) {

      s.gold -= 25;
      s.crew += 2;

      world.note(
        '新船员加入：操舵与战斗效率提高。'
      );
    }

    // Sell / unload cargo.
    if (
      input.takePress('KeyE') &&
      s.cargo > 0
    ) {

      const n = Math.min(6, s.cargo);

      s.cargo -= n;
      s.gold += n * 3;

      world.note(
        '卸载 ' + n + ' 箱货物，船身变轻。'
      );
    }

    // Repair hull.
    if (
      input.takePress('KeyR') &&
      s.hull < 100 &&
      s.gold >= 15
    ) {

      s.gold -= 15;

      s.hull = Math.min(
        100,
        s.hull + 25
      );

      world.note('船匠修补船体。');
    }
  }
}

// Screenshot scene mode.
function runShot() {

  const scene = stageShot(shot, world);

  screen = scene.screen;
  world.state.screen = screen;

  function paint(n) {

    renderer.draw(
      world.state,
      screen
    );

    if (n < 2) {

      requestAnimationFrame(
        () => paint(n + 1)
      );

    } else {

      window.__shotReady = true;
    }
  }

  requestAnimationFrame(
    () => paint(0)
  );
}

// Main fixed-step loop.
function frame(now) {

  requestAnimationFrame(frame);

  const dt = Math.min(
    (now - last) / 1000,
    MAX_FRAME
  );

  last = now;

  actions();

  if (screen === SCREEN_PLAY) {

    acc += dt;

    while (acc >= STEP) {

      world.update(STEP, input);

      acc -= STEP;

      if (world.state.screen === 'over') {

        finish();
        break;
      }
    }

  } else {

    acc = 0;
  }

  renderer.draw(
    world.state,
    screen
  );
}

if (shot) {

  runShot();

} else {

  announce(
    '潮汐与黑帆。按 Enter 启航。'
  );

  requestAnimationFrame(frame);
}

// Automatically pause when the browser tab becomes hidden.
document.addEventListener(
  'visibilitychange',
  () => {

    if (
      document.hidden &&
      screen === SCREEN_PLAY
    ) {

      screen = SCREEN_PAUSED;
      world.state.screen = 'paused';
    }
  }
);
