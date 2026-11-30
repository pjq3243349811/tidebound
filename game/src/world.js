// World simulation: navigation, wind, islands, enemy ships,
// cannonballs, cargo and progression.

import {
  WORLD,
  SHIP,
  CANNON
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_SUNK = 2;
export const EVENT_LOOT = 4;
export const EVENT_OVER = 8;

const clamp = (v, a, b) =>
  Math.max(a, Math.min(b, v));

const distance = (a, b) =>
  Math.hypot(a.x - b.x, a.y - b.y);

const angleTo = (a, b) =>
  Math.atan2(b.y - a.y, b.x - a.x);

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function createWorld(random) {

  const state = {
    time: 0,
    screen: 'title',

    ship: {
      x: WORLD.width / 2,
      y: WORLD.height / 2,
      angle: -Math.PI / 2,
      speed: 0,

      hull: 100,
      crew: 18,
      cargo: 14,

      gold: 85,
      food: 100,
      ammo: 48,

      score: 0,

      portSide: 0,
      starboard: 0
    },

    wind: {
      angle: 0.5,
      strength: 0.68,
      change: 0
    },

    islands: [],
    enemies: [],
    shots: [],
    loot: [],
    wake: [],

    log: ['航海日志：扬帆出港。'],

    camera: {
      x: 0,
      y: 0
    },

    chart: {
      revealed: []
    },

    day: 1,
    rep: 0,
    selected: null,
    gameOver: false
  };

  function note(message) {
    state.log.unshift(message);
    state.log.length = Math.min(state.log.length, 5);
  }

  function reset() {

    Object.assign(state, {
      time: 0,
      screen: 'title',

      wind: {
        angle: 0.55,
        strength: 0.7,
        change: 0
      },

      enemies: [],
      shots: [],
      loot: [],
      wake: [],

      day: 1,
      rep: 0,
      selected: null,
      gameOver: false
    });

    Object.assign(state.ship, {
      x: WORLD.width / 2,
      y: WORLD.height / 2,
      angle: -Math.PI / 2,
      speed: 0,

      hull: 100,
      crew: SHIP.crew,
      cargo: 14,

      gold: 85,
      food: 100,
      ammo: 48,

      score: 0
    });

    state.islands = [];
    state.chart = { revealed: [] };

    state.camera.x = state.ship.x;
    state.camera.y = state.ship.y;

    // Generate islands.
    for (
      let i = 0;
      i < WORLD.islandCount;
      i++
    ) {
      let x =
        280 + random() * (WORLD.width - 560);

      let y =
        280 + random() * (WORLD.height - 560);

      if (
        Math.hypot(
          x - state.ship.x,
          y - state.ship.y
        ) < 560
      ) {
        x = 280 + random() * (WORLD.width - 560);
        y = 280 + random() * (WORLD.height - 560);
      }

      state.islands.push({
        x,
        y,
        r: 75 + random() * 105,
        seed: random(),
        name: [
          '雾铃岛',
          '碎帆礁',
          '红鹭湾',
          '沉钟岛',
          '月牙群岛',
          '盐风岬'
        ][i % 6],
        discovered: false
      });
    }

    // Enemy fleet.
    for (let i = 0; i < 7; i++) {
      spawnEnemy(550 + random() * 1450);
    }

    // Floating salvage.
    for (let i = 0; i < 13; i++) {
      state.loot.push({
        x: 250 + random() * (WORLD.width - 500),
        y: 250 + random() * (WORLD.height - 500),

        kind: i % 3 === 0 ? 'food' : 'cargo',

        amount: 4 + Math.floor(random() * 8),
        active: true
      });
    }

    note('航海日志：风从西南吹来。海图尚未完全绘制。');
  }

  function spawnEnemy(radius = 1100) {

    const a = random() * Math.PI * 2;

    state.enemies.push({
      x: state.ship.x + Math.cos(a) * radius,
      y: state.ship.y + Math.sin(a) * radius,

      angle: a + Math.PI,

      speed: 35 + random() * 25,

      hull: 58 + random() * 25,
      maxHull: 85,

      fire: 2 + random() * 3,

      kind: random() < 0.35 ? 'brig' : 'sloop',

      active: true,
      phase: random() * 6
    });
  }

  function fire(from, angle, owner) {

    state.shots.push({
      x: from.x + Math.cos(angle) * 25,
      y: from.y + Math.sin(angle) * 25,

      vx: Math.cos(angle) * CANNON.speed,
      vy: Math.sin(angle) * CANNON.speed,

      life: 1.45,

      owner,

      damage:
        owner === 'player'
          ? CANNON.damage
          : 13
    });
  }

  function nearestEnemy() {

    let best = null;
    let d = Infinity;

    for (const enemy of state.enemies) {

      if (!enemy.active) continue;

      const n = distance(enemy, state.ship);

      if (n < d) {
        d = n;
        best = enemy;
      }
    }

    return best;
  }

  function update(dt, input) {

    if (state.screen !== 'play') {
      return EVENT_NONE;
    }

    state.time += dt;

    let events = 0;

    const s = state.ship;

    // Wind changes periodically.
    if (state.time > state.wind.change) {

      state.wind.angle +=
        (random() - 0.5) * 1.3;

      state.wind.strength =
        0.42 + random() * 0.55;

      state.wind.change =
        state.time + 17 + random() * 15;

      note(
        '风向转变：' +
        (Math.cos(state.wind.angle) > 0 ? '东' : '西') +
        (Math.sin(state.wind.angle) > 0 ? '南' : '北') +
        '风。'
      );
    }

    // Steering.
    const turn = input.axis('KeyA', 'KeyD');

    s.angle +=
      turn *
      SHIP.turnRate *
      dt *
      (0.68 + s.crew / 60);

    // Sail control.
    const sail = input.axis('KeyS', 'KeyW');

    const windDiff =
      wrapAngle(state.wind.angle - s.angle);

    const windFactor =
      0.35 + 0.65 * Math.max(0, Math.cos(windDiff));

    // Heavy cargo slows the ship.
    const cargoFactor =
      1 - Math.max(0, s.cargo - 8) * 0.0048;

    // Crew affects propulsion efficiency.
    const crewFactor =
      0.78 + Math.min(s.crew, 28) * 0.012;

    // Target speed: wind, cargo and crew all matter.
    // Crew factor applies to forward and reverse target speed.
    const target = (
      sail > 0
        ? SHIP.maxSpeed *
          windFactor *
          state.wind.strength *
          cargoFactor
        : sail < 0
          ? -SHIP.reverse
          : 0
    ) * crewFactor;

    s.speed +=
      (target - s.speed) *
      Math.min(1, dt * (sail === 0 ? 1.2 : 2.8));

    s.speed *= Math.pow(SHIP.drag, dt * 60);

    s.x = clamp(
      s.x + Math.cos(s.angle) * s.speed * dt,
      90,
      WORLD.width - 90
    );

    s.y = clamp(
      s.y + Math.sin(s.angle) * s.speed * dt,
      90,
      WORLD.height - 90
    );

    // Smooth camera follow.
    state.camera.x +=
      (s.x - state.camera.x) * Math.min(1, dt * 5);

    state.camera.y +=
      (s.y - state.camera.y) * Math.min(1, dt * 5);

    // Wake trail lifetime.
    for (
      let i = state.wake.length - 1;
      i >= 0;
      i--
    ) {
      state.wake[i].life -= dt;

      if (state.wake[i].life <= 0) {
        state.wake.splice(i, 1);
      }
    }

    state.wake.push({
      x: s.x,
      y: s.y,
      life: 0.8
    });

    if (state.wake.length > 90) {
      state.wake.shift();
    }

    // Crew consumes food.
    s.food -= dt * (0.035 + s.crew * 0.0018);

    if (s.food < 0) {
      s.food = 0;
      s.hull -= dt * 0.42;
    }

    // Broadside cannons.
    if (
      input.held('Space') ||
      input.pointer.down
    ) {

      const enemy = nearestEnemy();

      if (
        enemy &&
        distance(enemy, s) < CANNON.range + 70 &&
        s.ammo > 0
      ) {

        if (s.portSide <= 0 && s.ammo > 0) {

          fire(
            s,
            s.angle - Math.PI / 2,
            'player'
          );

          s.portSide = CANNON.cooldown;
          s.ammo--;
        }

        if (
          s.starboard <= 0 &&
          s.ammo > 0
        ) {

          fire(
            s,
            s.angle + Math.PI / 2,
            'player'
          );

          s.starboard = CANNON.cooldown;
          s.ammo--;
        }
      }
    }

    s.portSide = Math.max(0, s.portSide - dt);
    s.starboard = Math.max(0, s.starboard - dt);

    // Island discovery and collision.
    for (const island of state.islands) {

      const d = distance(island, s);

      if (d < island.r + 65) {
        s.speed *= 0.965;

        if (d < island.r + 25) {
          s.hull -= dt * 1.5;
        }
      }

      if (d < 440 && !island.discovered) {

        island.discovered = true;

        s.gold += 18;
        state.rep++;

        note('发现 ' + island.name + '，海图已更新。');
      }
    }

    // Salvage collection.
    for (const item of state.loot) {

      if (
        item.active &&
        distance(item, s) < 52
      ) {

        item.active = false;

        if (item.kind === 'food') {

          s.food = Math.min(
            100,
            s.food + item.amount * 4
          );

        } else {

          s.cargo = Math.min(
            SHIP.hold,
            s.cargo + item.amount
          );
        }

        s.gold +=
          item.kind === 'cargo'
            ? item.amount * 2
            : 0;

        s.score += 12;

        events |= EVENT_LOOT;

        note(
          '打捞到' +
          (item.kind === 'food' ? '补给' : '漂流货物') +
          '。'
        );
      }
    }

    // Enemy AI.
    for (const e of state.enemies) {

      if (!e.active) continue;

      const d = distance(e, s);

      const wanted = angleTo(e, s);

      e.angle += clamp(
        wrapAngle(wanted - e.angle),
        -1.1 * dt,
        1.1 * dt
      );

      e.x += Math.cos(e.angle) * e.speed * dt;
      e.y += Math.sin(e.angle) * e.speed * dt;

      e.phase += dt;

      if (d < 720) {

        e.fire -= dt;

        if (e.fire <= 0) {

          const aim = angleTo(e, s);

          fire(e, aim, 'enemy');

          e.fire = 3.2 + random() * 2.4;
        }
      }

      if (d < 48) {

        s.hull -= dt * 5;

        e.x -= Math.cos(e.angle) * dt * 22;
        e.y -= Math.sin(e.angle) * dt * 22;
      }
    }

    // Cannonball movement and collision.
    for (
      let i = state.shots.length - 1;
      i >= 0;
      i--
    ) {

      const b = state.shots[i];

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      b.life -= dt;

      if (b.life <= 0) {
        state.shots.splice(i, 1);
        continue;
      }

      if (b.owner === 'player') {

        for (const e of state.enemies) {

          if (
            e.active &&
            Math.hypot(e.x - b.x, e.y - b.y) < 34
          ) {

            e.hull -= b.damage;

            state.shots.splice(i, 1);

            events |= EVENT_HIT;

            if (e.hull <= 0) {

              e.active = false;

              s.gold += 42;
              s.score += 120;

              s.cargo = Math.min(
                SHIP.hold,
                s.cargo + 5
              );

              state.loot.push({
                x: e.x,
                y: e.y,
                kind: 'cargo',
                amount: 5,
                active: true
              });

              events |= EVENT_SUNK;

              note('敌船沉没！获得战利品。');
            }

            break;
          }
        }

      } else if (
        Math.hypot(s.x - b.x, s.y - b.y) < 34
      ) {

        s.hull -= b.damage;

        state.shots.splice(i, 1);

        events |= EVENT_HIT;

        note('敌方炮弹命中船体！');
      }
    }

    // Game over.
    if (s.hull <= 0) {

      s.hull = 0;

      state.screen = 'over';
      state.gameOver = true;

      events |= EVENT_OVER;

      note('船只沉没。航海结束。');
    }

    // Day counter.
    if (
      state.time > 0 &&
      Math.floor(state.time / 95) + 1 > state.day
    ) {

      state.day++;

      note(
        '第 ' + state.day +
        ' 天：潮汐与风向正在变化。'
      );
    }

    return events;
  }

  reset();

  return {
    state,
    reset,
    update,
    fire,
    nearestEnemy,
    note
  };
}
