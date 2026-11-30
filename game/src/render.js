// Canvas renderer: layered ocean, chart overlays,
// ship silhouettes, cannon range and compact HUD.

import {
  VIEW,
  WORLD,
  PALETTE,
  CANNON
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TAU = Math.PI * 2;

function rounded(
  ctx, x, y, w, h, r, fill, stroke
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);

  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }

  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function text(
  ctx,
  str,
  x,
  y,
  size = 14,
  color = PALETTE.white,
  align = 'left',
  font = '700'
) {
  ctx.font = `${font} ${size}px Georgia, serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

function line(
  ctx, x1, y1, x2, y2, color, width = 1
) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);

  ctx.strokeStyle = color;
  ctx.lineWidth = width;

  ctx.stroke();
}

// Ship silhouettes.
function shipShape(
  ctx,
  x,
  y,
  angle,
  scale,
  color,
  kind = 'player'
) {

  ctx.save();

  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,.28)';

  ctx.beginPath();

  ctx.ellipse(
    4, 8, 30, 13, 0, 0, TAU
  );

  ctx.fill();

  // Hull.
  ctx.fillStyle = color;
  ctx.strokeStyle = '#352b20';
  ctx.lineWidth = 2;

  ctx.beginPath();

  ctx.moveTo(0, -34);
  ctx.quadraticCurveTo(20, -22, 24, 9);
  ctx.lineTo(13, 29);
  ctx.quadraticCurveTo(0, 38, -13, 29);
  ctx.lineTo(-24, 9);
  ctx.quadraticCurveTo(-20, -22, 0, -34);

  ctx.closePath();

  ctx.fill();
  ctx.stroke();

  // Main sail.
  ctx.fillStyle = '#d6c49b';

  ctx.beginPath();
  ctx.moveTo(0, -25);
  ctx.lineTo(0, 14);
  ctx.lineTo(17, 9);
  ctx.closePath();
  ctx.fill();

  // Secondary sail.
  ctx.beginPath();
  ctx.moveTo(-3, -19);
  ctx.lineTo(-3, 8);
  ctx.lineTo(-17, 5);
  ctx.closePath();
  ctx.fill();

  // Mast.
  line(ctx, 0, -38, 0, 22, '#473a2b', 2);
  line(ctx, -15, -2, 15, -2, '#473a2b', 1.4);

  // Brig has a red distinguishing sail.
  if (kind === 'brig') {

    ctx.fillStyle = '#b94e42';

    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(0, 10);
    ctx.lineTo(20, 3);
    ctx.closePath();

    ctx.fill();

  } else if (kind === 'enemy') {

    ctx.fillStyle = '#2c3034';

    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(0, 10);
    ctx.lineTo(16, 4);
    ctx.closePath();

    ctx.fill();
  }

  ctx.restore();
}

export function createRenderer(canvas) {

  const ctx = canvas.getContext('2d');

  let dpr = 1;
  let scale = 1;
  let ox = 0;
  let oy = 0;

  function resize() {

    dpr = Math.min(
      2,
      window.devicePixelRatio || 1
    );

    canvas.width = Math.round(
      innerWidth * dpr
    );

    canvas.height = Math.round(
      innerHeight * dpr
    );

    scale = Math.min(
      canvas.width / VIEW.width,
      canvas.height / VIEW.height
    );

    ox = (
      canvas.width - VIEW.width * scale
    ) / 2;

    oy = (
      canvas.height - VIEW.height * scale
    ) / 2;
  }

  function worldPoint(x, y, s) {

    return {
      x: VIEW.width / 2 + (x - s.camera.x),
      y: VIEW.height / 2 + (y - s.camera.y)
    };
  }

  // Ocean base and nautical grid.
  function drawSea(s) {

    const g = ctx.createLinearGradient(
      0, 0, VIEW.width, VIEW.height
    );

    g.addColorStop(0, '#0a3b49');
    g.addColorStop(.52, '#0c5963');
    g.addColorStop(1, '#073340');

    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    const left = s.camera.x - VIEW.width / 2;
    const top = s.camera.y - VIEW.height / 2;

    // Moving wave marks.
    ctx.save();

    ctx.globalAlpha = .18;
    ctx.strokeStyle = '#8dc5b5';
    ctx.lineWidth = 1;

    for (
      let y = Math.floor(top / 90) * 90;
      y < top + VIEW.height + 90;
      y += 90
    ) {

      for (
        let x = Math.floor(left / 120) * 120;
        x < left + VIEW.width + 120;
        x += 120
      ) {

        const p = worldPoint(x, y, s);

        ctx.beginPath();

        ctx.moveTo(
          p.x - 19,
          p.y + Math.sin(
            x * .013 + y * .008 + s.time
          ) * 4
        );

        ctx.quadraticCurveTo(
          p.x,
          p.y - 5,
          p.x + 25,
          p.y + Math.cos(
            x * .009 + s.time
          ) * 4
        );

        ctx.stroke();
      }
    }

    ctx.restore();

    // Nautical chart grid.
    ctx.save();

    ctx.strokeStyle = 'rgba(218,198,151,.13)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 9]);

    for (
      let x = Math.floor(left / 400) * 400;
      x < left + VIEW.width;
      x += 400
    ) {

      const p = worldPoint(x, 0, s);

      line(
        ctx,
        p.x, 0,
        p.x, VIEW.height,
        'rgba(218,198,151,.13)'
      );
    }

    for (
      let y = Math.floor(top / 400) * 400;
      y < top + VIEW.height;
      y += 400
    ) {

      const p = worldPoint(0, y, s);

      line(
        ctx,
        0, p.y,
        VIEW.width, p.y,
        'rgba(218,198,151,.13)'
      );
    }

    ctx.restore();
  }

  // Islands and coastlines.
  function drawIslands(s) {

    for (const island of s.islands) {

      const p = worldPoint(
        island.x,
        island.y,
        s
      );

      const r = island.r;

      if (
        p.x < -r - 40 ||
        p.x > VIEW.width + r + 40 ||
        p.y < -r - 40 ||
        p.y > VIEW.height + r + 40
      ) {
        continue;
      }

      ctx.save();

      ctx.translate(p.x, p.y);

      // Island shadow.
      ctx.fillStyle = '#143f3d';

      ctx.beginPath();

      ctx.ellipse(
        8, 12,
        r * 1.18,
        r * .72,
        -.2,
        0, TAU
      );

      ctx.fill();

      // Sand coast.
      ctx.fillStyle = '#bba36f';

      ctx.beginPath();

      ctx.ellipse(
        0, 0,
        r, r * .64,
        -.2,
        0, TAU
      );

      ctx.fill();

      // Vegetation.
      ctx.fillStyle = island.discovered
        ? '#65865c'
        : '#476c55';

      ctx.beginPath();

      ctx.ellipse(
        -4, -7,
        r * .84,
        r * .5,
        -.2,
        0, TAU
      );

      ctx.fill();

      for (let i = 0; i < 5; i++) {

        const a = i * 1.7 + island.seed * 8;

        const rr =
          r * (.15 + (i % 3) * .17);

        ctx.fillStyle = '#244c43';

        ctx.beginPath();

        ctx.arc(
          Math.cos(a) * rr,
          Math.sin(a) * rr * .55,
          8 + i % 2 * 4,
          0, TAU
        );

        ctx.fill();
      }

      if (island.discovered) {

        text(
          ctx,
          island.name,
          0,
          r * .9,
          12,
          '#e6d6aa',
          'center',
          '600'
        );
      }

      ctx.restore();
    }
  }

  // Water-based cannon range visualization.
  function drawCannonArc(s) {

    const sx = VIEW.width / 2;
    const sy = VIEW.height / 2;

    ctx.save();

    ctx.strokeStyle = 'rgba(239,190,94,.72)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 7]);

    ctx.beginPath();

    ctx.arc(
      sx, sy,
      CANNON.range,
      0, TAU
    );

    ctx.stroke();

    ctx.setLineDash([]);

    // Left and right broadside firing fans.
    for (const side of [-1, 1]) {

      const a =
        s.ship.angle + side * Math.PI / 2;

      ctx.beginPath();

      ctx.moveTo(sx, sy);

      ctx.arc(
        sx, sy,
        CANNON.range,
        a - .48,
        a + .48
      );

      ctx.closePath();

      ctx.fillStyle = 'rgba(233,184,93,.10)';
      ctx.fill();

      ctx.strokeStyle = 'rgba(245,204,125,.8)';
      ctx.stroke();
    }

    const enemy = s.enemies.find(e => e.active);

    if (enemy) {

      const ep = worldPoint(
        enemy.x,
        enemy.y,
        s
      );

      ctx.strokeStyle = 'rgba(255,214,130,.45)';
      ctx.setLineDash([3, 6]);

      line(
        ctx,
        sx, sy,
        ep.x, ep.y,
        'rgba(255,214,130,.35)',
        1.5
      );

      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  // Ships, projectiles, loot and wake.
  function drawEntities(s) {

    for (const w of s.wake) {

      const p = worldPoint(w.x, w.y, s);

      ctx.globalAlpha =
        Math.max(0, w.life) * .28;

      ctx.strokeStyle = '#b8ded0';

      ctx.beginPath();

      ctx.ellipse(
        p.x, p.y,
        12, 4,
        0, 0, TAU
      );

      ctx.stroke();
    }

    ctx.globalAlpha = 1;

    // Floating salvage.
    for (const item of s.loot) {

      if (!item.active) continue;

      const p = worldPoint(
        item.x,
        item.y,
        s
      );

      if (
        p.x < 0 ||
        p.x > VIEW.width ||
        p.y < 0 ||
        p.y > VIEW.height
      ) {
        continue;
      }

      ctx.fillStyle =
        item.kind === 'food'
          ? '#d9b75c'
          : '#d8c7a2';

      ctx.fillRect(
        p.x - 6,
        p.y - 6,
        12, 12
      );

      ctx.strokeStyle = '#4b3b28';

      ctx.strokeRect(
        p.x - 6,
        p.y - 6,
        12, 12
      );
    }

    // Enemy fleet.
    for (const e of s.enemies) {

      if (!e.active) continue;

      const p = worldPoint(e.x, e.y, s);

      if (
        p.x < -70 ||
        p.x > VIEW.width + 70 ||
        p.y < -70 ||
        p.y > VIEW.height + 70
      ) {
        continue;
      }

      shipShape(
        ctx,
        p.x,
        p.y,
        e.angle,
        e.kind === 'brig' ? 1.12 : .9,
        '#4b3c34',
        e.kind === 'brig' ? 'brig' : 'enemy'
      );

      ctx.fillStyle = '#2a2220';

      ctx.fillRect(
        p.x - 24,
        p.y - 48,
        48, 4
      );

      ctx.fillStyle = '#c65a47';

      ctx.fillRect(
        p.x - 24,
        p.y - 48,
        48 * Math.max(0, e.hull / e.maxHull),
        4
      );
    }

    // Cannonballs.
    for (const b of s.shots) {

      const p = worldPoint(b.x, b.y, s);

      ctx.fillStyle =
        b.owner === 'player'
          ? '#ffd58a'
          : '#f07c5e';

      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, TAU);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,220,160,.22)';

      ctx.beginPath();
      ctx.arc(p.x, p.y, 10, 0, TAU);
      ctx.fill();
    }

    // Player ship.
    shipShape(
      ctx,
      VIEW.width / 2,
      VIEW.height / 2,
      s.ship.angle,
      1.22,
      '#76533a',
      'player'
    );
  }

  // Compass and wind.
  function drawCompass(s) {

    const x = 1160;
    const y = 122;

    ctx.save();

    ctx.translate(x, y);

    ctx.fillStyle = 'rgba(4,24,30,.55)';

    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = 'rgba(232,210,165,.5)';
    ctx.stroke();

    for (let i = 0; i < 8; i++) {

      const a = i * Math.PI / 4 - Math.PI / 2;

      line(
        ctx,
        Math.cos(a) * 30,
        Math.sin(a) * 30,
        Math.cos(a) * 37,
        Math.sin(a) * 37,
        '#d9c99e',
        1.5
      );
    }

    ctx.fillStyle = PALETTE.gold;

    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(-7, 9);
    ctx.lineTo(0, 3);
    ctx.lineTo(7, 9);
    ctx.closePath();
    ctx.fill();

    text(
      ctx,
      'N',
      0, -48,
      12,
      PALETTE.paper,
      'center'
    );

    ctx.restore();

    text(
      ctx,
      `风力 ${(s.wind.strength * 10).toFixed(1)} · ${
        Math.round(
          (s.wind.angle * 180 / Math.PI + 360) % 360
        )
      }°`,
      1158, 180,
      12,
      '#e7d6b0',
      'center',
      '600'
    );
  }

  // Miniature strategic map.
  function drawMiniMap(s) {

    const x = 1010;
    const y = 500;
    const w = 240;
    const h = 170;

    rounded(
      ctx,
      x, y, w, h,
      8,
      'rgba(4,27,34,.86)',
      'rgba(228,202,147,.55)'
    );

    text(
      ctx,
      '航 海 图',
      x + 14,
      y + 22,
      13,
      PALETTE.paper
    );

    ctx.save();

    ctx.beginPath();

    ctx.rect(
      x + 8,
      y + 30,
      w - 16,
      h - 38
    );

    ctx.clip();

    ctx.fillStyle = 'rgba(19,91,94,.55)';

    ctx.fillRect(
      x + 8,
      y + 30,
      w - 16,
      h - 38
    );

    // Islands.
    for (const i of s.islands) {

      const px =
        x + 8 + i.x / WORLD.width * (w - 16);

      const py =
        y + 30 + i.y / WORLD.height * (h - 38);

      ctx.fillStyle =
        i.discovered
          ? '#b9a574'
          : '#59796a';

      ctx.beginPath();

      ctx.arc(
        px,
        py,
        Math.max(
          2,
          i.r / WORLD.width * (w - 16) * 1.8
        ),
        0, TAU
      );

      ctx.fill();
    }

    // Enemy locations.
    for (const e of s.enemies) {

      if (!e.active) continue;

      ctx.fillStyle = '#e47762';

      ctx.fillRect(
        x + 8 + e.x / WORLD.width * (w - 16) - 2,
        y + 30 + e.y / WORLD.height * (h - 38) - 2,
        4, 4
      );
    }

    // Player position.
    ctx.fillStyle = PALETTE.gold;

    ctx.beginPath();

    ctx.arc(
      x + 8 + s.ship.x / WORLD.width * (w - 16),
      y + 30 + s.ship.y / WORLD.height * (h - 38),
      4,
      0, TAU
    );

    ctx.fill();

    ctx.restore();
  }

  // Crew, cargo, supplies and ship status.
  function drawPanels(s) {

    rounded(
      ctx,
      22, 22,
      270, 178,
      10,
      PALETTE.panel,
      'rgba(228,202,147,.55)'
    );

    text(
      ctx,
      '船员 · 货舱',
      40, 48,
      17,
      PALETTE.gold
    );

    text(
      ctx,
      `船员  ${s.ship.crew} / 32`,
      40, 78, 15
    );

    text(
      ctx,
      `货物  ${s.ship.cargo} / 42`,
      40, 105, 15
    );

    text(
      ctx,
      `补给  ${Math.round(s.ship.food)}%`,
      40, 132, 15
    );

    text(
      ctx,
      `金币  ${s.ship.gold}  ·  声望 ${s.rep}`,
      40, 159, 14,
      '#e9c77f'
    );

    text(
      ctx,
      `弹药  ${s.ship.ammo}`,
      40, 184, 13,
      PALETTE.muted
    );

    // Hull integrity.
    rounded(
      ctx,
      22, 610,
      420, 88,
      9,
      'rgba(4,25,32,.84)',
      'rgba(228,202,147,.38)'
    );

    text(
      ctx,
      '船体',
      40, 636, 13,
      PALETTE.paper
    );

    rounded(
      ctx,
      96, 622,
      220, 12,
      5,
      '#233d3d'
    );

    rounded(
      ctx,
      96, 622,
      220 * Math.max(0, s.ship.hull / 100),
      12,
      5,
      s.ship.hull > 45
        ? '#8fb47a'
        : '#d46b53'
    );

    text(
      ctx,
      `${Math.ceil(s.ship.hull)}%`,
      327, 635, 13
    );

    text(
      ctx,
      `航速 ${Math.round(Math.abs(s.ship.speed))} kn`,
      40, 674, 14
    );

    text(
      ctx,
      `风帆效率 ${Math.round(
        (
          .35 +
          .65 *
          Math.max(
            0,
            Math.cos(
              (
                (
                  s.wind.angle -
                  s.ship.angle +
                  Math.PI * 3
                ) %
                (Math.PI * 2)
              ) - Math.PI
            )
          )
        ) * 100
      )}%`,
      170, 674, 13,
      PALETTE.muted
    );

    // Command strip.
    rounded(
      ctx,
      460, 626,
      520, 72,
      9,
      'rgba(4,25,32,.82)',
      'rgba(228,202,147,.35)'
    );

    text(
      ctx,
      'W 加帆  ·  S 收帆/倒车  ·  A/D 操舵  ·  鼠标左键或空格：双舷齐射',
      480, 654, 13,
      PALETTE.paper
    );

    text(
      ctx,
      'Q 招募船员  ·  E 卸载货物  ·  R 修船  ·  P 暂停',
      480, 679, 13,
      PALETTE.muted
    );

    drawMiniMap(s);
    drawCompass(s);
  }

  // Horizon enemy sail.
  function drawHorizon(s) {

    const y = 245;

    const grad = ctx.createLinearGradient(
      0, y - 90,
      0, y + 65
    );

    grad.addColorStop(
      0,
      'rgba(235,193,125,.2)'
    );

    grad.addColorStop(
      1,
      'rgba(235,193,125,0)'
    );

    ctx.fillStyle = grad;

    ctx.fillRect(
      0,
      y - 90,
      VIEW.width,
      155
    );

    line(
      ctx,
      0, y,
      VIEW.width, y,
      'rgba(237,205,150,.24)',
      1
    );

    const enemy = s.enemies.find(e => e.active);

    if (enemy) {

      const d = Math.max(
        1,
        Math.hypot(
          enemy.x - s.ship.x,
          enemy.y - s.ship.y
        )
      );

      const x =
        VIEW.width / 2 +
        clamp(
          (enemy.x - s.ship.x) / d * 390,
          -390,
          390
        );

      ctx.save();

      ctx.translate(x, y - 12);

      // Hull silhouette.
      ctx.fillStyle = '#282c2b';

      ctx.beginPath();

      ctx.moveTo(-20, 4);
      ctx.lineTo(20, 4);
      ctx.lineTo(13, 15);
      ctx.lineTo(-15, 15);

      ctx.fill();

      // Pale main sail.
      ctx.fillStyle = '#d5c8a6';

      ctx.beginPath();

      ctx.moveTo(0, -52);
      ctx.lineTo(0, 3);
      ctx.lineTo(18, 0);

      ctx.closePath();
      ctx.fill();

      // Red identifying sail.
      ctx.fillStyle = '#b94e42';

      ctx.beginPath();

      ctx.moveTo(-2, -45);
      ctx.lineTo(-2, 1);
      ctx.lineTo(-19, -2);

      ctx.closePath();
      ctx.fill();

      ctx.restore();

      text(
        ctx,
        '地平线 · 敌帆',
        x, y + 30,
        12,
        '#f0d6a4',
        'center'
      );
    }
  }

  // Voyage log.
  function drawLog(s) {

    rounded(
      ctx,
      990, 218,
      260, 112,
      8,
      'rgba(4,24,30,.72)',
      'rgba(228,202,147,.25)'
    );

    text(
      ctx,
      '航海日志',
      1006, 241,
      13,
      PALETTE.gold
    );

    s.log.slice(0, 3).forEach((l, i) => {

      text(
        ctx,
        l,
        1006,
        263 + i * 19,
        11,
        '#d8d0b6'
      );
    });
  }

  // Menu and status overlays.
  function overlay(title, lines, prompt) {

    ctx.fillStyle = 'rgba(2,15,21,.68)';

    ctx.fillRect(
      0, 0,
      VIEW.width,
      VIEW.height
    );

    rounded(
      ctx,
      290, 150,
      700, 420,
      18,
      'rgba(7,34,41,.96)',
      'rgba(233,184,93,.8)'
    );

    text(
      ctx,
      'T I D E B O U N D',
      640, 210,
      17,
      PALETTE.gold,
      'center'
    );

    text(
      ctx,
      title,
      640, 276,
      43,
      PALETTE.paper,
      'center'
    );

    lines.forEach((l, i) => {

      text(
        ctx,
        l,
        640,
        332 + i * 32,
        17,
        '#b8c7b7',
        'center',
        '500'
      );
    });

    text(
      ctx,
      prompt,
      640, 520,
      18,
      PALETTE.gold,
      'center'
    );
  }

  function draw(s, screen) {

    ctx.setTransform(1, 0, 0, 1, 0, 0);

    ctx.fillStyle = PALETTE.deep;

    ctx.fillRect(
      0, 0,
      canvas.width,
      canvas.height
    );

    ctx.setTransform(
      scale, 0, 0, scale,
      ox, oy
    );

    drawSea(s);
    drawIslands(s);
    drawCannonArc(s);
    drawEntities(s);
    drawHorizon(s);
    drawPanels(s);
    drawLog(s);

    text(
      ctx,
      `第 ${s.day} 天`,
      640, 34,
      14,
      PALETTE.paper,
      'center'
    );

    text(
      ctx,
      `潮汐 ${Math.floor((s.time % 60) / 10) + 1} / 6`,
      640, 55,
      12,
      PALETTE.muted,
      'center'
    );

    if (screen === SCREEN_TITLE) {

      overlay(
        '潮汐与黑帆',
        [
          '驶向未知海域，发现群岛，打捞漂流货物。',
          '利用风向加速，以双舷火炮击沉追猎你的敌舰。',
          '船员越多操舵越灵活；货物越重航速越慢。'
        ],
        '按 ENTER 或点击海面启航'
      );

    } else if (screen === SCREEN_PAUSED) {

      overlay(
        '航海暂停',
        ['海风暂歇，船员等待你的命令。'],
        '按 P 继续航行'
      );

    } else if (screen === SCREEN_OVER) {

      overlay(
        '船只沉没',
        [
          '航海得分：' + s.ship.score +
          '   ·   声望：' + s.rep,

          '金币：' + s.ship.gold +
          '   ·   探索岛屿：' +
          s.islands.filter(i => i.discovered).length
        ],
        '按 ENTER 或点击重新出航'
      );
    }
  }

  resize();

  window.addEventListener('resize', resize);

  return { draw };
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
