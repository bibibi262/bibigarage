/*
 * pixel-scene.js
 * Vivid 32-bit Japanese Pixel-Art Forest/Sky/Ocean/Snow Cabin Stage (320x200 logical pixels).
 * Features:
 * - Rich volumetric depth: timber beams, AO corner shading, thick window recess, subtle wood grain
 * - Unified directional cast shadows for all furniture + glowing warm desk lamp
 * - Real-time volumetric sunbeams + drifting dust motes + ocean caustics
 * - Dynamic directional lighting hitting the pure grey cat pixel-by-pixel (cold/warm rim bounce!)
 * - Switchable scenes: 'sky' (天空), 'ocean' (海洋), 'snow' (雪天)
 * - Random cat click interaction: real meow OR squinted purring animation + real purr audio
 */
(() => {
  'use strict';

  const W = 320;
  const H = 200;
  const CAT_SCALE = 2; // Exact integer 2x upscale -> razor crisp pixels
  const CAT_CENTER_X = 158;
  const CAT_CENTER_Y = 171;
  const CAT_DOOR_X = 276;
  const CAT_OFFSCREEN_X = 338;

  // Window bounds (thick recessed wooden frame, leaving clean wall space for digital clock)
  const WIN = { x: 84, y: 26, w: 120, h: 68 };

  // Digital wall clock bounds (between window right frame at 208 and door frame at 245)
  const CLOCK = { x: 211, y: 39, w: 32, h: 17 };

  // Crisp 4x7 pixel bitmap font for real-time digital clock HH:MM (zero anti-aliasing!)
  const DIGIT_4X7 = {
    '0': ['0110', '1001', '1001', '1001', '1001', '1001', '0110'],
    '1': ['0010', '0110', '0010', '0010', '0010', '0010', '0111'],
    '2': ['0110', '1001', '0001', '0010', '0100', '1000', '1111'],
    '3': ['1110', '0001', '0001', '0110', '0001', '0001', '1110'],
    '4': ['1001', '1001', '1001', '1111', '0001', '0001', '0001'],
    '5': ['1111', '1000', '1000', '1110', '0001', '0001', '1110'],
    '6': ['0110', '1000', '1000', '1110', '1001', '1001', '0110'],
    '7': ['1111', '0001', '0001', '0010', '0100', '0100', '0100'],
    '8': ['0110', '1001', '1001', '0110', '1001', '1001', '0110'],
    '9': ['0110', '1001', '1001', '0111', '0001', '0001', '0110'],
  };

  const MEOW_LINES = [
    '喵～陪你专注呢！',
    '喵呜！再坚持一会儿吧',
    '喵～抬头看看窗外歇歇眼',
    '喵～我一直都在哦',
  ];

  const PURR_LINES = [
    '呼噜呼噜…好舒服喵～',
    '眯起眼睛打呼噜，专注力满满',
    '咕噜咕噜～摸得刚刚好喵',
    '安心呼噜中…一起加油呀',
  ];

  // Scene lighting + color palette across 3 themes x 3 Pomodoro modes
  const SCENE_CONFIG = {
    sky: {
      focus: {
        skyTop: '#3E9BFF', skyMid: '#7DC4FF', skyBot: '#D6EEFF',
        cloud: '#FFFFFF', cloudShade: '#CBE4FF',
        mountainFar: '#6AA4CC', mountainNear: '#4784AD',
        rayColor: 'rgba(255, 250, 224, 0.16)',
        sunColor: '#FFF5CC', sunStrength: 0.62,
        warmColor: '#FFD08A', warmStrength: 0.24,
        wallTint: 'rgba(255, 248, 225, 0.04)',
        doorSky: '#7DC4FF', doorGround: '#5CA5CC',
        ambientAO: 0.18,
      },
      shortBreak: {
        skyTop: '#4A93E6', skyMid: '#9CCCF5', skyBot: '#FFE5B4',
        cloud: '#FFFDF7', cloudShade: '#FFD9A8',
        mountainFar: '#7E9FB8', mountainNear: '#587F9E',
        rayColor: 'rgba(255, 224, 152, 0.22)',
        sunColor: '#FFE09E', sunStrength: 0.72,
        warmColor: '#FFBD70', warmStrength: 0.28,
        wallTint: 'rgba(255, 214, 148, 0.07)',
        doorSky: '#9CCCF5', doorGround: '#7DA8BD',
        ambientAO: 0.20,
      },
      longBreak: {
        skyTop: '#1A3468', skyMid: '#3058A1', skyBot: '#7B9FD6',
        cloud: '#C5D8F5', cloudShade: '#7696C7',
        mountainFar: '#233F70', mountainNear: '#192F57',
        rayColor: 'rgba(155, 198, 255, 0.11)',
        sunColor: '#B5D4FF', sunStrength: 0.36,
        warmColor: '#FFBA61', warmStrength: 0.56,
        wallTint: 'rgba(22, 42, 86, 0.17)',
        doorSky: '#284C8C', doorGround: '#192F57',
        ambientAO: 0.30,
      },
    },
    ocean: {
      focus: {
        skyTop: '#2498E8', skyMid: '#68CCF5', skyBot: '#D6F5FF',
        seaFar: '#166BB5', seaMid: '#1C92D1', seaNear: '#3EC4DC',
        foam: '#F0FCFF', sand: '#F2DEBA',
        rayColor: 'rgba(182, 240, 255, 0.18)',
        sunColor: '#C9F2FF', sunStrength: 0.68,
        warmColor: '#FFD08A', warmStrength: 0.26,
        wallTint: 'rgba(145, 224, 255, 0.06)',
        doorSky: '#68CCF5', doorGround: '#1C92D1',
        ambientAO: 0.17,
      },
      shortBreak: {
        skyTop: '#3680CC', skyMid: '#86CBEB', skyBot: '#FFE4B8',
        seaFar: '#1E5B94', seaMid: '#2D8AB5', seaNear: '#69BFC9',
        foam: '#FFF5E0', sand: '#EBD0A4',
        rayColor: 'rgba(255, 226, 178, 0.22)',
        sunColor: '#FFE5B4', sunStrength: 0.72,
        warmColor: '#FFB86B', warmStrength: 0.30,
        wallTint: 'rgba(255, 210, 150, 0.07)',
        doorSky: '#86CBEB', doorGround: '#2D8AB5',
        ambientAO: 0.19,
      },
      longBreak: {
        skyTop: '#0E244F', skyMid: '#1D4980', skyBot: '#4D82B5',
        seaFar: '#0C2142', seaMid: '#133863', seaNear: '#215982',
        foam: '#9CD2F2', sand: '#5F6C80',
        rayColor: 'rgba(128, 206, 255, 0.12)',
        sunColor: '#99DBFF', sunStrength: 0.40,
        warmColor: '#FFBA61', warmStrength: 0.58,
        wallTint: 'rgba(14, 34, 72, 0.19)',
        doorSky: '#1D4980', doorGround: '#133863',
        ambientAO: 0.30,
      },
    },
    snow: {
      focus: {
        skyTop: '#6CA2D6', skyMid: '#A6C9E8', skyBot: '#E8F3FC',
        cloud: '#FFFFFF', cloudShade: '#D3E3F2',
        snowHill: '#F2F7FC', snowShade: '#C8DAEC',
        treeDark: '#2F4D5E', treeMid: '#436A7D', treeSnow: '#F5FAFF',
        rayColor: 'rgba(220, 238, 255, 0.17)',
        sunColor: '#DCEEFF', sunStrength: 0.65,
        warmColor: '#FFCC7A', warmStrength: 0.48,
        wallTint: 'rgba(190, 220, 250, 0.08)',
        doorSky: '#A6C9E8', doorGround: '#EEF5FC',
        ambientAO: 0.21,
      },
      shortBreak: {
        skyTop: '#789FD4', skyMid: '#C0D4EB', skyBot: '#FFF0DF',
        cloud: '#FFFDFB', cloudShade: '#E0D9E8',
        snowHill: '#FBF5F2', snowShade: '#D6D4E6',
        treeDark: '#364A5E', treeMid: '#516B82', treeSnow: '#FFF9F5',
        rayColor: 'rgba(245, 228, 222, 0.20)',
        sunColor: '#F7E9E6', sunStrength: 0.68,
        warmColor: '#FFC070', warmStrength: 0.52,
        wallTint: 'rgba(255, 220, 195, 0.07)',
        doorSky: '#C0D4EB', doorGround: '#FBF5F2',
        ambientAO: 0.22,
      },
      longBreak: {
        skyTop: '#16294F', skyMid: '#264475', skyBot: '#6182B0',
        cloud: '#B4C9E3', cloudShade: '#6985AB',
        snowHill: '#B7CCE3', snowShade: '#7A96B8',
        treeDark: '#16293B', treeMid: '#244057', treeSnow: '#CBE0F5',
        rayColor: 'rgba(170, 210, 255, 0.11)',
        sunColor: '#BFDFFF', sunStrength: 0.40,
        warmColor: '#FFBA5E', warmStrength: 0.64,
        wallTint: 'rgba(16, 30, 62, 0.22)',
        doorSky: '#264475', doorGround: '#A9C2DE',
        ambientAO: 0.32,
      },
    },
  };

  let canvas = null;
  let ctx = null;
  let bubbleEl = null;
  let hintEl = null;
  let callbacks = {};
  let rafId = null;
  let lastTs = 0;
  let clockSec = 0;

  let sceneTheme = 'sky'; // 'sky' | 'ocean' | 'snow'
  let mode = 'focus';     // 'focus' | 'shortBreak' | 'longBreak'
  let catState = 'absent'; // absent | walk_in | focus_idle | loaf_nap | purr | alert_meow | walk_out | away
  let catX = CAT_OFFSCREEN_X;
  let catFlipX = true;
  let doorOpen = 0;
  let doorTarget = 0;
  let purrUntil = 0;
  let meowUntil = 0;
  let isPaused = false;
  let bubbleTimer = null;

  let particles = [];
  let steamTimer = 0;
  let zzzTimer = 0;
  let purrHeartTimer = 0;

  // Ambient drifting dust motes inside the sunbeam
  const dustMotes = Array.from({ length: 14 }, (_, i) => ({
    x: 84 + ((i * 23) % 136),
    y: 42 + ((i * 31) % 136),
    vx: 3 + (i % 3) * 1.4,
    vy: -2.2 + (i % 4) * 1.0,
    phase: i * 0.9,
  }));

  // Snowflakes (two parallax layers: far small slow + near larger crisp)
  const snowflakes = Array.from({ length: 24 }, (_, i) => ({
    x: WIN.x + ((i * 19) % WIN.w),
    y: WIN.y + ((i * 27) % WIN.h),
    size: i % 3 === 0 ? 2 : 1,
    speed: i % 3 === 0 ? 18 : 10,
    drift: i % 2 === 0 ? 5 : -4,
    phase: i * 0.7,
  }));

  // Fireflies for longBreak dusk ambiance
  const fireflies = Array.from({ length: 7 }, (_, i) => ({
    x: WIN.x + 12 + i * 16,
    y: WIN.y + 18 + (i % 3) * 14,
    phase: i * 1.1,
    speed: 0.7 + (i % 3) * 0.25,
  }));

  function px(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // Integer scanline pixel ellipse (zero vector anti-aliasing!)
  function fillPixelEllipse(cx, cy, rx, ry, color) {
    ctx.fillStyle = color;
    const icx = Math.round(cx);
    const icy = Math.round(cy);
    const irx = Math.round(rx);
    const iry = Math.round(ry);
    for (let dy = -iry; dy <= iry; dy++) {
      const ratio = dy / (iry + 0.35);
      const halfW = Math.round(irx * Math.sqrt(Math.max(0, 1 - ratio * ratio)));
      if (halfW > 0) {
        ctx.fillRect(icx - halfW, icy + dy, halfW * 2, 1);
      }
    }
  }

  function getEnv() {
    const group = SCENE_CONFIG[sceneTheme] || SCENE_CONFIG.sky;
    return group[mode] || group.focus;
  }

  function showBubble(text, durationMs = 2600) {
    if (!bubbleEl) return;
    bubbleEl.textContent = text;
    bubbleEl.classList.add('visible');
    clearTimeout(bubbleTimer);
    if (durationMs > 0) {
      bubbleTimer = setTimeout(() => {
        bubbleEl.classList.remove('visible');
      }, durationMs);
    }
  }

  function hideBubble() {
    if (!bubbleEl) return;
    clearTimeout(bubbleTimer);
    bubbleEl.classList.remove('visible');
  }

  function updateHint() {
    if (!hintEl) return;
    if (catState === 'absent') {
      hintEl.textContent = '点击木屋中央，呼唤猫猫开始专注';
      hintEl.classList.add('visible');
    } else if (catState === 'away') {
      const awayMsg = {
        sky: '猫猫去云端散步啦 · 安心休息一下',
        ocean: '猫猫去海边吹风啦 · 安心休息一下',
        snow: '猫猫去雪地踩脚印啦 · 安心休息一下',
      }[sceneTheme];
      hintEl.textContent = mode === 'focus'
        ? '点击木屋中央，叫猫猫回来继续专注'
        : awayMsg;
      hintEl.classList.add('visible');
    } else {
      hintEl.classList.remove('visible');
    }
  }

  function spawnParticle(type, x, y, vx = 0, vy = -18, life = 1.1) {
    particles.push({ type, x, y, vx, vy, life, maxLife: life });
  }

  function spawnSteam(x, y) {
    particles.push({
      type: 'steam',
      x: x + (Math.random() * 4 - 2),
      y,
      vx: Math.random() * 4 - 1,
      vy: -11 - Math.random() * 3,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  // ---- Window exterior rendering per scene ----
  function drawCloud(x, y, w, col, shade) {
    px(x + 4, y, w - 8, 5, col);
    px(x, y + 3, w, 6, col);
    px(x + 2, y + 7, w - 4, 3, shade);
    px(x + 6, y - 2, Math.max(6, w - 16), 3, col);
  }

  function drawSkyExterior(t, env) {
    const { x: wx, y: wy, w: ww, h: wh } = WIN;
    px(wx, wy, ww, 24, env.skyTop);
    px(wx, wy + 24, ww, 22, env.skyMid);
    px(wx, wy + 46, ww, 22, env.skyBot);

    // Sun / moon
    if (mode === 'longBreak') {
      px(wx + 94, wy + 9, 10, 10, '#FFF5C4');
      px(wx + 97, wy + 8, 8, 8, env.skyTop);
      drawStars(t, wx, wy);
    } else {
      px(wx + 86, wy + 7, 16, 16, 'rgba(255, 251, 210, 0.3)');
      px(wx + 89, wy + 10, 10, 10, '#FFFDE6');
      px(wx + 91, wy + 9, 6, 12, '#FFFFFF');
    }

    // Layered drifting cumulus clouds (parallax!)
    const backCloudX = wx + ((t * 2.2) % (ww + 44)) - 26;
    const midCloudX = wx + ((t * 4.5 + 62) % (ww + 50)) - 30;
    const frontCloudX = wx + ((t * 6.8 + 18) % (ww + 56)) - 32;
    drawCloud(backCloudX, wy + 16, 26, env.cloud, env.cloudShade);
    drawCloud(midCloudX, wy + 27, 32, env.cloud, env.cloudShade);

    // Distant blue-slate mountain peaks peeking through cloud sea
    for (let i = 0; i < ww; i += 2) {
      const h1 = 18 + Math.round(Math.sin((i + 8) * 0.055) * 9 + Math.cos(i * 0.11) * 4);
      px(wx + i, wy + wh - h1 - 10, 2, h1 + 10, env.mountainFar);
      const h2 = 10 + Math.round(Math.sin((i + 42) * 0.08) * 5);
      px(wx + i, wy + wh - h2 - 5, 2, h2 + 5, env.mountainNear);
    }

    // Lower sea of fluffy clouds
    drawCloud(frontCloudX, wy + wh - 12, 36, env.cloud, env.cloudShade);
    drawCloud(wx + ((t * 3.4 + 80) % (ww + 40)) - 24, wy + wh - 10, 30, env.cloud, env.cloudShade);
    px(wx, wy + wh - 5, ww, 5, env.cloud);
    px(wx, wy + wh - 2, ww, 2, env.cloudShade);

    // Gentle distant gliding birds (or fireflies at night)
    if (mode === 'longBreak') {
      drawFireflies(t);
    } else {
      for (let b = 0; b < 2; b++) {
        const bx = wx + ((t * (10 + b * 4) + b * 58) % (ww + 16)) - 8;
        const by = wy + 18 + b * 12 + Math.round(Math.sin(t * 4 + b * 2) * 1.5);
        const flap = Math.sin(t * 8 + b * 1.5) > 0 ? -1 : 1;
        px(bx - 2, by + flap, 2, 1, '#FFFFFF');
        px(bx, by, 1, 1, '#DCEEFF');
        px(bx + 1, by + flap, 2, 1, '#FFFFFF');
      }
    }
  }

  function drawOceanExterior(t, env) {
    const { x: wx, y: wy, w: ww, h: wh } = WIN;
    // Sky above horizon (y = wy + 34)
    px(wx, wy, ww, 14, env.skyTop);
    px(wx, wy + 14, ww, 12, env.skyMid);
    px(wx, wy + 26, ww, 10, env.skyBot);

    if (mode === 'longBreak') {
      px(wx + 94, wy + 7, 10, 10, '#FFF5C4');
      px(wx + 97, wy + 6, 8, 8, env.skyTop);
      drawStars(t, wx, wy, 26);
    } else {
      px(wx + 88, wy + 8, 12, 12, '#FFFBE0');
      px(wx + 85, wy + 5, 18, 18, 'rgba(255, 250, 210, 0.25)');
      drawCloud(wx + ((t * 3.5 + 14) % (ww + 34)) - 20, wy + 11, 24, '#FFFFFF', '#D9EEFF');
    }

    // Layered deep -> turquoise ocean water
    px(wx, wy + 35, ww, 10, env.seaFar);
    px(wx, wy + 45, ww, 11, env.seaMid);
    px(wx, wy + 56, ww, 9, env.seaNear);

    // Sparkling pixel sun/moon glitter trail on water
    for (let row = 0; row < 26; row += 3) {
      const shimmerW = 14 + row * 0.7;
      const sx = wx + 92 - shimmerW / 2 + Math.sin(t * 2.2 + row) * 4;
      const sparkleCol = mode === 'longBreak' ? 'rgba(255, 245, 180, 0.55)' : 'rgba(255, 255, 255, 0.65)';
      if (Math.sin(t * 4.5 + row * 1.4) > -0.25) {
        px(sx, wy + 36 + row, Math.max(4, shimmerW * 0.35), 1, sparkleCol);
        px(sx + shimmerW * 0.55, wy + 36 + row, Math.max(3, shimmerW * 0.25), 1, sparkleCol);
      }
    }

    // Tiny white sailboat gliding calmly on the horizon
    const shipX = wx + ((t * 4.2 + 24) % (ww + 24)) - 12;
    const shipBob = Math.round(Math.sin(t * 2.6) * 1);
    px(shipX - 5, wy + 34 + shipBob, 11, 3, '#6B4630');
    px(shipX - 4, wy + 33 + shipBob, 9, 1, '#FFFFFF');
    px(shipX, wy + 25 + shipBob, 1, 9, '#5E3B26');
    // Sail
    px(shipX + 1, wy + 26 + shipBob, 4, 2, '#FFFFFF');
    px(shipX + 1, wy + 28 + shipBob, 5, 3, '#F2F8FF');
    px(shipX + 1, wy + 31 + shipBob, 6, 2, '#DCEEFF');

    // Rolling white shoreline waves & sandy edge
    for (let i = 0; i < ww; i += 6) {
      const wave = Math.round(Math.sin(t * 2.8 + i * 0.22) * 1.5);
      px(wx + i, wy + 61 + wave, 5, 2, env.foam);
    }
    px(wx, wy + 64, ww, 4, env.sand);

    // Distant seagulls
    if (mode !== 'longBreak') {
      for (let g = 0; g < 2; g++) {
        const gx = wx + 18 + g * 48 + Math.sin(t * 1.1 + g) * 12;
        const gy = wy + 16 + g * 7 + Math.round(Math.cos(t * 3 + g) * 2);
        px(gx - 2, gy - 1, 2, 1, '#FFFFFF');
        px(gx, gy, 1, 1, '#D2E8FF');
        px(gx + 1, gy - 1, 2, 1, '#FFFFFF');
      }
    }
  }

  function drawSnowExterior(t, env) {
    const { x: wx, y: wy, w: ww, h: wh } = WIN;
    px(wx, wy, ww, 24, env.skyTop);
    px(wx, wy + 24, ww, 22, env.skyMid);
    px(wx, wy + 46, ww, 22, env.skyBot);

    if (mode === 'longBreak') {
      px(wx + 94, wy + 9, 10, 10, '#FFF5C4');
      px(wx + 97, wy + 8, 8, 8, env.skyTop);
      drawStars(t, wx, wy, 30);
    } else {
      drawCloud(wx + ((t * 1.6 + 20) % (ww + 40)) - 22, wy + 10, 34, env.cloud, env.cloudShade);
    }

    // Soft snowy hills
    for (let i = 0; i < ww; i += 2) {
      const h1 = 18 + Math.round(Math.sin((i + 10) * 0.06) * 5);
      px(wx + i, wy + wh - h1 - 4, 2, h1 + 4, env.snowShade);
      px(wx + i, wy + wh - h1 - 4, 2, 3, env.snowHill);
    }

    // Snow-laden pine trees
    const pines = [96, 114, 134, 166, 186, 200];
    pines.forEach((tx, idx) => {
      drawSnowPine(tx, wy + wh - 5, 24 + (idx % 3) * 5, env.treeDark, env.treeMid, env.treeSnow);
    });

    // Snowy ground drift
    px(wx, wy + wh - 6, ww, 6, env.snowHill);
    px(wx, wy + wh - 2, ww, 2, env.snowShade);

    // Two-layer parallax falling snow
    snowflakes.forEach((sf) => {
      const sx = wx + ((sf.x - wx + t * sf.drift + Math.sin(t * 1.5 + sf.phase) * 4 + ww * 4) % ww);
      const sy = wy + ((sf.y - wy + t * sf.speed) % wh);
      px(sx, sy, sf.size, sf.size, sf.size === 2 ? '#FFFFFF' : '#E3F0FC');
    });

    // Frosty corner crystal accents on window glass
    px(wx, wy, 8, 2, 'rgba(255,255,255,0.6)');
    px(wx, wy, 2, 8, 'rgba(255,255,255,0.6)');
    px(wx + ww - 8, wy, 8, 2, 'rgba(255,255,255,0.6)');
    px(wx + ww - 2, wy, 2, 8, 'rgba(255,255,255,0.6)');
  }

  function drawSnowPine(cx, baseY, height, dark, mid, snow) {
    px(cx - 2, baseY - 5, 4, 6, '#4A362D');
    for (let i = 0; i < 3; i++) {
      const ly = baseY - 7 - i * 7;
      const half = 9 - i * 2;
      for (let row = 0; row < 8; row++) {
        const w = Math.max(1, Math.round(half * (1 - row / 8.5)));
        px(cx - w, ly - row, w * 2, 1, row > 4 ? snow : (row % 2 === 0 ? mid : dark));
      }
      // Crisp white snow cap tip
      px(cx - 2, ly - 6, 4, 2, snow);
    }
  }

  function drawStars(t, wx, wy, maxY = 34) {
    const pts = [[12, 8], [28, 14], [48, 7], [66, 17], [80, 10], [108, 21], [38, 24]];
    pts.forEach(([sx, sy], i) => {
      if (sy > maxY) return;
      const bright = Math.sin(t * 2.2 + i * 1.4) > 0;
      px(wx + sx, wy + sy, bright ? 2 : 1, bright ? 2 : 1, bright ? '#FFFFFF' : '#B8D4FA');
    });
  }

  function drawFireflies(t) {
    fireflies.forEach((ff) => {
      const glow = (Math.sin(t * 2.6 + ff.phase) + 1) * 0.5;
      const fx = ff.x + Math.sin(t * ff.speed + ff.phase) * 5;
      const fy = ff.y + Math.cos(t * ff.speed * 1.2 + ff.phase) * 4;
      if (glow > 0.35) {
        px(fx - 1, fy - 1, 4, 4, 'rgba(255, 232, 128, 0.28)');
        px(fx, fy, 2, 2, glow > 0.72 ? '#FFF7B8' : '#FFD45E');
      }
    });
  }

  function drawWindowFrameAndCurtains(t) {
    const { x: wx, y: wy, w: ww, h: wh } = WIN;
    // Recessed 3D inner bevel shadow
    px(wx - 4, wy - 4, ww + 8, 5, '#573826');
    px(wx - 4, wy, 4, wh, '#5E3C29');
    px(wx + ww, wy, 4, wh, '#704933');
    px(wx, wy, ww, 3, 'rgba(20, 32, 56, 0.26)'); // top recess AO shadow

    // Mullions with highlights
    px(wx + ww / 2 - 2, wy, 4, wh, '#7A5138');
    px(wx + ww / 2 - 2, wy, 1, wh, '#9E7150');
    px(wx, wy + 34, ww, 3, '#7A5138');
    px(wx, wy + 34, ww, 1, '#9E7150');

    // Diagonal glass specular sheen
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.moveTo(wx + 12, wy + wh);
    ctx.lineTo(wx + 32, wy + wh);
    ctx.lineTo(wx + 56, wy);
    ctx.lineTo(wx + 36, wy);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Thick projecting wooden windowsill + cast shadow underneath
    px(wx - 8, wy + wh, ww + 16, 6, '#8B5F42');
    px(wx - 8, wy + wh, ww + 16, 2, '#B38360');
    px(wx - 8, wy + wh + 6, ww + 16, 3, 'rgba(56, 32, 16, 0.28)');

    // Snow piled gently on exterior windowsill in snow mode!
    if (sceneTheme === 'snow') {
      px(wx + 2, wy + wh - 4, ww - 4, 4, '#F5FAFF');
      px(wx + 10, wy + wh - 6, 34, 3, '#FFFFFF');
      px(wx + 76, wy + wh - 6, 38, 3, '#FFFFFF');
      px(wx + 4, wy + wh, ww - 8, 2, '#CFE0F2');
    }

    // Checkered blue-white curtains swaying gently
    const sway = Math.round(Math.sin(t * 1.2) * 1);
    drawCurtainSide(wx - 2, wy, 18 + sway, wh + 4, true);
    drawCurtainSide(wx + ww - 16 - sway, wy, 18 + sway, wh + 4, false);
    px(wx - 10, wy - 7, ww + 20, 3, '#4A3020');
    px(wx - 10, wy - 6, ww + 20, 1, '#755038');
    px(wx - 13, wy - 8, 4, 5, '#E3EFFC');
    px(wx + ww + 9, wy - 8, 4, 5, '#E3EFFC');
  }

  function drawCurtainSide(x, y, w, h, isLeft) {
    for (let cy = 0; cy < h; cy += 4) {
      const wave = cy > 16 ? (isLeft ? Math.floor((cy - 16) / 18) : -Math.floor((cy - 16) / 18)) : 0;
      const rx = isLeft ? x : x + wave;
      const rw = Math.max(8, w - Math.abs(wave));
      for (let cx = 0; cx < rw; cx += 4) {
        const alt = ((cx / 4) + (cy / 4)) % 2 === 0;
        px(rx + cx, y + cy, Math.min(4, rw - cx), Math.min(4, h - cy), alt ? '#F4F8FF' : '#7CB6FF');
      }
      // Side fold shadow
      px(isLeft ? rx + rw - 2 : rx, y + cy, 2, Math.min(4, h - cy), 'rgba(30, 58, 108, 0.14)');
    }
    const tieY = y + Math.floor(h * 0.56);
    px(isLeft ? x : x + 2, tieY, w - 2, 3, '#2579F5');
  }

  // ---- Cabin Interior with 3D lighting, depth, shadows & desk lamp ----
  function drawCabinRoom(t, env) {
    // Upper warm timber wall planks with subtle vertical grain variation
    for (let y = 0; y < 126; y += 12) {
      const base = y % 24 === 0 ? '#DFBE96' : '#D5B187';
      px(0, y, W, 12, base);
      px(0, y, W, 1, '#ECD1AF');
      px(0, y + 11, W, 1, '#B38A62');
      // Subtle pixel wood grain ticks
      for (let gx = (y * 7) % 44; gx < W; gx += 44) {
        px(gx, y + 4, 8, 1, 'rgba(155, 112, 74, 0.25)');
        px(gx + 16, y + 8, 10, 1, 'rgba(155, 112, 74, 0.18)');
      }
    }

    // Crisp blue-white wainscoting lower panel
    px(0, 101, W, 4, '#FFFFFF');
    px(0, 105, W, 2, '#92BEF2');
    for (let x = 0; x < W; x += 16) {
      px(x, 107, 16, 18, x % 32 === 0 ? '#EAF2FC' : '#DDE9FA');
      px(x, 107, 1, 18, '#C1D8F2');
      px(x + 2, 109, 12, 14, 'rgba(255,255,255,0.28)');
    }
    px(0, 124, W, 5, '#764E34');
    px(0, 124, W, 1, '#9E704F');

    // Perspective wooden floorboards with warm-to-cool falloff away from window
    for (let y = 128; y < H; y += 12) {
      const depth = (y - 128) / (H - 128);
      const tone = y % 24 === 0 ? '#C79668' : '#BC8A5C';
      px(0, y, W, 12, tone);
      px(0, y, W, 1, '#D7AA7D');
      px(0, y + 11, W, 1, '#91633E');
      const offset = (Math.floor(y / 12) % 2) * 28;
      for (let x = offset; x < W; x += 56) {
        px(x, y + 1, 1, 10, '#9E6E47');
      }
      // Subtle floor depth vignette near foreground edge
      if (depth > 0.65) {
        px(0, y, W, 12, `rgba(42, 28, 22, ${(depth - 0.65) * 0.16})`);
      }
    }

    // Thick structural corner pillars & ceiling beam (instant 32-bit architectural depth!)
    px(0, 0, 10, H, '#5E3B26');
    px(8, 0, 2, H, '#875A3C');
    px(W - 10, 0, 10, H, '#5E3B26');
    px(W - 10, 0, 2, H, '#875A3C');
    px(0, 0, W, 9, '#5E3B26');
    px(0, 9, W, 2, '#3D2618');
    // Top & side Ambient Occlusion strips
    px(10, 11, W - 20, 6, `rgba(28, 24, 38, ${env.ambientAO * 0.55})`);
    px(10, 11, 10, H - 11, `rgba(28, 24, 38, ${env.ambientAO * 0.45})`);
    px(W - 20, 11, 10, H - 11, `rgba(28, 24, 38, ${env.ambientAO * 0.45})`);
    px(10, 129, W - 20, 5, 'rgba(34, 20, 14, 0.2)'); // baseboard floor AO

    // Wall bunting flags
    const flags = [
      [18, 13, '#4DA6FF'], [30, 15, '#FFFFFF'], [42, 16, '#7FC2FF'],
      [256, 16, '#FFFFFF'], [268, 15, '#4DA6FF'], [280, 13, '#7FC2FF'],
    ];
    flags.forEach(([fx, fy, col]) => {
      px(fx, fy, 7, 2, col);
      px(fx + 1, fy + 2, 5, 2, col);
      px(fx + 2, fy + 4, 3, 2, col);
      px(fx + 3, fy + 6, 1, 1, col);
    });

    // --- Left Bookshelf with unified right-downward cast shadow ---
    px(66, 30, 6, 78, 'rgba(34, 22, 18, 0.22)'); // wall cast shadow
    px(16, 25, 50, 82, '#6A442E');
    px(16, 25, 50, 2, '#916345');
    px(20, 29, 42, 74, '#462C1E');
    [49, 73, 97].forEach((sy) => {
      px(19, sy, 44, 4, '#8A5D40');
      px(19, sy, 44, 1, '#B38360');
    });
    const books = [
      [22, 6, 16, '#2D7FF9'], [29, 5, 14, '#F5F9FF'], [35, 6, 17, '#64B2FF'],
      [42, 5, 15, '#E2A65C'], [48, 6, 16, '#58A889'],
    ];
    books.forEach(([bx, bw, bh, col]) => {
      px(bx, 49 - bh, bw, bh, col);
      px(bx + 1, 49 - bh + 3, bw - 2, 2, 'rgba(255,255,255,0.45)');
    });
    px(22, 58, 7, 15, '#8EC5FF');
    px(30, 60, 5, 13, '#FFFFFF');
    // Tiny monochrome grey cat figurine on shelf 2
    px(38, 65, 6, 8, '#707A8A');
    px(38, 63, 2, 2, '#707A8A');
    px(42, 63, 2, 2, '#707A8A');
    px(39, 67, 1, 1, '#FFD266');
    px(42, 67, 1, 1, '#FFD266');
    px(48, 61, 10, 12, '#66B87A');
    // Bottom shelf ceramic jar
    px(24, 83, 14, 14, '#EDF4FF');
    px(26, 81, 10, 3, '#3B95FF');
    px(27, 87, 8, 2, '#3B95FF');
    px(43, 87, 15, 10, '#C9E1FF');
    px(43, 90, 15, 2, '#FFFFFF');

    // Potted green plant with directional floor shadow
    px(22, 141, 32, 6, 'rgba(42, 24, 14, 0.24)');
    px(18, 126, 22, 16, '#EDF4FF');
    px(18, 126, 6, 16, '#FFFFFF'); // lit side
    px(16, 124, 26, 4, '#2E86FF');
    px(20, 128, 18, 2, '#B6D5FF');
    const leafSway = Math.round(Math.sin(t * 1.4));
    px(20, 122, 18, 3, '#5C3B2A');
    px(27, 108, 4, 15, '#2E8050');
    px(18 + leafSway, 110, 10, 6, '#4EA868');
    px(20 + leafSway, 108, 6, 3, '#7BD18A');
    px(29 - leafSway, 112, 10, 6, '#3D915A');
    px(31 - leafSway, 104, 8, 6, '#62BA73');
    px(23 + leafSway, 101, 7, 7, '#58B572');

    // Digital wall clock right of window (real local time!)
    drawWallClock(t);

    // Desk under window with directional right-down cast shadow
    px(96, 134, 102, 7, 'rgba(44, 26, 14, 0.24)');
    px(90, 114, 6, 22, '#6A442E');
    px(176, 114, 6, 22, '#6A442E');
    px(84, 108, 106, 7, '#9C6C47');
    px(84, 108, 106, 2, '#C7966B');
    px(84, 114, 106, 3, '#6F472D');

    // Open notebook & pen
    px(100, 103, 30, 6, '#FFFFFF');
    px(114, 103, 2, 6, '#87BFFF');
    px(103, 105, 9, 1, '#B3C5DB');
    px(103, 107, 7, 1, '#B3C5DB');
    px(118, 105, 9, 1, '#B3C5DB');
    px(132, 106, 10, 2, '#1B76FF');

    // Steaming blue-white mug (clickable!)
    px(148, 100, 10, 9, '#FFFFFF');
    px(148, 103, 10, 2, '#2B85FF');
    px(158, 102, 3, 5, '#FFFFFF');
    px(149, 100, 8, 2, '#7D4E30');
    px(158, 106, 5, 3, 'rgba(44, 26, 14, 0.2)'); // tiny mug cast shadow

    // Cozy warm glowing Desk Lamp on right side of desk (casts warm bounce onto the cat!)
    const lampX = 175;
    const lampY = 108;
    const warmPower = env.warmStrength;
    // Soft radial warm glow halo behind lamp
    const grad = ctx.createRadialGradient(lampX, lampY - 12, 2, lampX, lampY - 8, 56);
    grad.addColorStop(0, `rgba(255, 224, 140, ${warmPower * 0.65})`);
    grad.addColorStop(0.45, `rgba(255, 198, 110, ${warmPower * 0.25})`);
    grad.addColorStop(1, 'rgba(255, 198, 110, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(lampX, lampY - 10, 56, 0, Math.PI * 2);
    ctx.fill();

    // Lamp body
    px(lampX - 5, lampY - 2, 10, 3, '#4A6FA5');
    px(lampX - 1, lampY - 11, 2, 9, '#D9A760');
    px(lampX - 7, lampY - 18, 14, 7, '#FFF4CE');
    px(lampX - 6, lampY - 19, 12, 2, '#FFD27A');
    px(lampX - 6, lampY - 11, 12, 2, '#FFD27A');

    // Plaid blanket cat cushion (nod to user's photos) + cast shadow
    px(48, 171, 52, 6, 'rgba(42, 24, 14, 0.24)');
    px(44, 152, 50, 20, '#A5835B');
    px(46, 150, 46, 20, '#D7BF9E');
    for (let py = 152; py < 168; py += 6) px(46, py, 46, 2, '#BE9B71');
    for (let qx = 50; qx < 90; qx += 8) px(qx, 150, 3, 20, '#BE9B71');
    px(48, 151, 42, 2, '#F5E9D6');

    // Little ceramic dried-fish bowl (clickable!)
    px(99, 172, 22, 4, 'rgba(42, 24, 14, 0.22)');
    px(96, 166, 20, 8, '#FFFFFF');
    px(95, 165, 22, 3, '#5CA9FF');
    px(97, 168, 18, 2, '#2B85FF');
    ctx.drawImage(window.PixelSprites.getSprites().fx.fish, 100, 162);

    // Central blue-and-white braided rug
    drawCentralRug(t);

    // Cabin wooden door (exterior matches active theme!)
    drawCabinDoor(t, env);
  }

  function drawPixelDigit(ch, ox, oy, mainColor, topColor) {
    const rows = DIGIT_4X7[ch];
    if (!rows) return;
    for (let r = 0; r < rows.length; r++) {
      const line = rows[r];
      for (let c = 0; c < line.length; c++) {
        if (line[c] === '1') {
          px(ox + c, oy + r, 1, 1, r === 0 ? topColor : mainColor);
        }
      }
    }
  }

  function drawWallClock(t) {
    const { x, y, w, h } = CLOCK;

    // Crisp pixel cast shadow (bottom-right, matching window light direction)
    px(x + 2, y + 2, w, h, 'rgba(38, 24, 16, 0.22)');

    // Rounded pixel frame outline (deep slate-navy)
    px(x + 1, y, w - 2, h, '#1E3557');
    px(x, y + 1, w, h - 2, '#1E3557');

    // Crisp white & ice-blue bevelled housing
    px(x + 1, y + 1, w - 2, h - 2, '#FFFFFF');
    px(x + 1, y + h - 3, w - 2, 2, '#C8DDF7');
    px(x + 2, y + 1, w - 4, 1, '#FFFFFF');

    // Recessed midnight-blue LED display (26x11 inside)
    const sx = x + 3;
    const sy = y + 3;
    const sw = w - 6; // 26
    const sh = h - 6; // 11
    px(sx, sy, sw, sh, '#102038');
    // Subtle dark inner bezel + faint glass reflection bar at top
    px(sx, sy, sw, 1, '#0B1728');
    px(sx, sy + 1, sw, 1, '#1A3152');
    px(sx + 1, sy + sh - 1, sw - 2, 1, '#172C4A');

    // Subtle screen glow underneath clock housing during night longBreak
    if (mode === 'longBreak') {
      px(x + 3, y + h, w - 6, 2, 'rgba(124, 232, 255, 0.18)');
    }

    // Real local time HH:MM (24-hour format, zero-padded)
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const colonOn = now.getSeconds() % 2 === 0;

    const digitMain = mode === 'longBreak' ? '#9BF2FF' : '#7CE8FF';
    const digitTop = '#E8FDFF';

    // Centered layout inside 26px display: 4+1+4 + 2 + 1 + 2 + 4+1+4 = 23px (margin 1px left, 2px right)
    const dy = sy + 2;
    drawPixelDigit(hh[0], sx + 1, dy, digitMain, digitTop);
    drawPixelDigit(hh[1], sx + 6, dy, digitMain, digitTop);

    // Blinking colon ':'
    if (colonOn) {
      px(sx + 12, dy + 2, 1, 1, digitTop);
      px(sx + 12, dy + 5, 1, 1, digitMain);
    }

    drawPixelDigit(mm[0], sx + 15, dy, digitMain, digitTop);
    drawPixelDigit(mm[1], sx + 20, dy, digitMain, digitTop);
  }

  function drawCentralRug(t) {
    const rx = CAT_CENTER_X;
    const ry = 171;

    // 1. Directional pixel contact shadow (offset down-right away from window light)
    fillPixelEllipse(rx + 2, ry + 3, 51, 16, 'rgba(46, 28, 16, 0.22)');

    // 2. Crisp 1px deep-blue pixel outline
    fillPixelEllipse(rx, ry, 50, 15, '#1E3F73');

    // 3. Main blue braided outer band
    fillPixelEllipse(rx, ry, 48, 14, '#2579F5');

    // Subtle crisp braided pixel stitch dots along outer blue band
    for (let dx = -44; dx <= 44; dx += 4) {
      const ratio = dx / 44;
      const edgeY = Math.round(12 * Math.sqrt(Math.max(0, 1 - ratio * ratio)));
      if (Math.abs(dx) % 8 === 0) {
        px(rx + dx, ry - edgeY, 2, 1, '#5FA8FF');
        px(rx + dx, ry + edgeY, 2, 1, '#1B5FC7');
      }
    }

    // 4. Crisp pure-white braided ring
    fillPixelEllipse(rx, ry, 42, 11, '#F7FBFF');

    // 5. Sky-blue inner oval
    fillPixelEllipse(rx, ry, 34, 8, '#C5E0FF');

    // Crisp woven diamond pixel texture inside sky-blue zone
    for (let x = rx - 28; x <= rx + 28; x += 6) {
      px(x, ry - 4, 2, 1, '#9CC7FA');
      px(x + 3, ry - 1, 2, 1, '#9CC7FA');
      px(x, ry + 3, 2, 1, '#9CC7FA');
    }

    // 6. Center pure-white diamond stitch medallion
    fillPixelEllipse(rx, ry, 18, 4, '#FFFFFF');
    px(rx - 4, ry, 8, 1, '#9CC7FA');
    px(rx - 1, ry - 1, 2, 3, '#9CC7FA');

    // 7. Crisp pixel corner brackets prompting user to tap rug center before cat enters
    if (catState === 'absent' || (catState === 'away' && mode === 'focus')) {
      const bob = Math.round(Math.sin(t * 4) * 1.5);
      const bx = 34 + bob;
      const by = 11 + Math.round(bob * 0.4);
      const c = '#FFFFFF';
      const s = '#1E3F73';
      // Top-left pixel bracket
      px(rx - bx - 1, ry - by - 1, 7, 3, s);
      px(rx - bx - 1, ry - by - 1, 3, 5, s);
      px(rx - bx, ry - by, 5, 1, c);
      px(rx - bx, ry - by, 1, 3, c);
      // Top-right pixel bracket
      px(rx + bx - 6, ry - by - 1, 7, 3, s);
      px(rx + bx - 2, ry - by - 1, 3, 5, s);
      px(rx + bx - 5, ry - by, 5, 1, c);
      px(rx + bx - 1, ry - by, 1, 3, c);
      // Bottom-left pixel bracket
      px(rx - bx - 1, ry + by - 1, 7, 3, s);
      px(rx - bx - 1, ry + by - 3, 3, 5, s);
      px(rx - bx, ry + by, 5, 1, c);
      px(rx - bx, ry + by - 2, 1, 3, c);
      // Bottom-right pixel bracket
      px(rx + bx - 6, ry + by - 1, 7, 3, s);
      px(rx + bx - 2, ry + by - 3, 3, 5, s);
      px(rx + bx - 5, ry + by, 5, 1, c);
      px(rx + bx - 1, ry + by - 2, 1, 3, c);

      const spY = 146 + Math.round(Math.sin(t * 3.8) * 3);
      ctx.drawImage(window.PixelSprites.getSprites().fx.sparkle, rx - 3, spY);
    }
  }

  function drawCabinDoor(t, env) {
    const dx = 250;
    const dy = 56;
    const dw = 48;
    const dh = 98;

    // Frame + shadow
    px(dx - 5, dy - 5, dw + 10, dh + 5, '#523422');
    px(dx - 3, dy - 3, dw + 6, dh + 3, '#7C5136');

    // Exterior revealed when door opens
    px(dx, dy, dw, 48, env.doorSky);
    px(dx, dy + 48, dw, 50, env.doorGround);
    px(dx, dy + dh - 4, dw, 6, '#9C704D');

    const closedWidth = Math.max(8, Math.round(dw * (1 - doorOpen * 0.82)));
    px(dx, dy, closedWidth, dh, '#A8744B');
    px(dx + 2, dy + 2, Math.max(0, closedWidth - 4), 2, '#C79268');

    if (closedWidth > 26) {
      px(dx + 14, dy + 16, 20, 20, '#FFFFFF');
      px(dx + 16, dy + 18, 16, 16, env.doorSky);
      px(dx + 18, dy + 22, 6, 3, '#FFFFFF');
      px(dx + 8, dy + 48, 32, 36, '#94623B');
      px(dx + 10, dy + 50, 28, 32, '#B27C52');
      px(dx + 8, dy + 62, 5, 5, '#FFD166');
      px(dx + 9, dy + 63, 2, 2, '#FFF6C8');
    }

    px(dx + 2, dy + dh + 1, dw - 4, 8, '#3B8CFF');
    px(dx + 6, dy + dh + 3, dw - 12, 4, '#EAF4FF');
  }

  // ---- Volumetric window sunlight shafts + dust motes + ocean caustics ----
  function drawVolumetricLight(t, env) {
    // Global gentle atmospheric color wash
    ctx.fillStyle = env.wallTint;
    ctx.fillRect(0, 0, W, H);

    // Split diagonal volumetric sunbeams coming through the left & right window panes!
    ctx.save();
    ctx.fillStyle = env.rayColor;
    // Left pane ray
    ctx.beginPath();
    ctx.moveTo(88, 94);
    ctx.lineTo(142, 94);
    ctx.lineTo(192, 198);
    ctx.lineTo(106, 198);
    ctx.closePath();
    ctx.fill();
    // Right pane ray
    ctx.beginPath();
    ctx.moveTo(152, 94);
    ctx.lineTo(206, 94);
    ctx.lineTo(252, 198);
    ctx.lineTo(198, 198);
    ctx.closePath();
    ctx.fill();

    // Soft bright window light patch on floor & central rug
    ctx.fillStyle = env.rayColor;
    ctx.beginPath();
    ctx.ellipse(164, 170, 56, 15, -0.06, 0, Math.PI * 2);
    ctx.fill();

    // Ocean scene: shimmering water caustic ribbons dancing softly across the floor!
    if (sceneTheme === 'ocean') {
      ctx.strokeStyle = 'rgba(210, 248, 255, 0.28)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const cy = 158 + i * 7;
        const cx = 132 + i * 10 + Math.sin(t * 2.2 + i * 1.4) * 8;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + 22 + Math.cos(t * 1.8 + i) * 6, cy);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Drifting glowing dust motes inside the room
    dustMotes.forEach((m) => {
      const mx = 80 + ((m.x - 80 + t * m.vx + 160) % 160);
      const my = 42 + ((m.y - 42 + t * m.vy + 150) % 150);
      const inBeam = mx > 96 && mx < 226 && my > 80;
      const alpha = (inBeam ? 0.58 : 0.16) * ((Math.sin(t * 2 + m.phase) + 1) * 0.5 + 0.2);
      px(mx, my, 1, 1, `rgba(255, 252, 232, ${alpha.toFixed(2)})`);
    });
  }

  // ---- Pure grey slim cat with live window light & directional cast shadow ----
  function drawCat(t, env) {
    if (catState === 'absent' || catState === 'away') return;
    const sprites = window.PixelSprites.getSprites();

    // Calculate live sunlight exposure based on catX vs the window light pool (center ~166)
    const distFromBeam = Math.abs(catX - 166);
    const beamFactor = Math.max(0.18, Math.min(1.0, 1 - Math.max(0, distFromBeam - 22) / 88));
    const sunAlpha = env.sunStrength * beamFactor;
    const warmAlpha = env.warmStrength * (catX > 130 ? 0.95 : 0.55);

    // 1. Crisp pixel directional cast shadow extending right-downward away from window light
    fillPixelEllipse(
      catX + 10,
      CAT_CENTER_Y + 3,
      catState === 'loaf_nap' ? 26 : 22,
      5,
      `rgba(26, 36, 56, ${(0.20 * beamFactor + 0.08).toFixed(2)})`
    );

    // 2. Crisp pixel dark contact shadow right under the paws
    fillPixelEllipse(
      catX,
      CAT_CENTER_Y + 1,
      catState === 'loaf_nap' ? 21 : 16,
      4,
      'rgba(20, 28, 44, 0.34)'
    );

    const lightOpts = {
      scale: CAT_SCALE,
      sunColor: env.sunColor,
      sunAlpha,
      warmColor: env.warmColor,
      warmAlpha,
    };

    if (catState === 'walk_in' || catState === 'walk_out') {
      const f = Math.floor(t * 9) % 4;
      window.PixelSprites.drawLitClipFrame(ctx, sprites.cat.walk, f, catX, CAT_CENTER_Y, {
        ...lightOpts,
        flipX: catFlipX,
      });
    } else if (catState === 'purr') {
      const f = Math.floor(t * 6.5) % 2;
      // Subtle gentle 1px purr vibration on the cat's body
      const vib = Math.round(Math.sin(t * 28) * 0.6);
      window.PixelSprites.drawLitClipFrame(ctx, sprites.cat.purr, f, catX + vib, CAT_CENTER_Y, lightOpts);
    } else if (catState === 'alert_meow') {
      const f = Math.floor(t * 4.5) % 2;
      window.PixelSprites.drawLitClipFrame(ctx, sprites.cat.meow, f, catX, CAT_CENTER_Y, lightOpts);
    } else if (catState === 'loaf_nap') {
      const f = Math.floor(t * 1.4) % 2;
      window.PixelSprites.drawLitClipFrame(ctx, sprites.cat.loaf_nap, f, catX, CAT_CENTER_Y + 1, lightOpts);
    } else {
      const f = Math.floor(t * 1.35) % sprites.cat.idle_sit.frames.length;
      window.PixelSprites.drawLitClipFrame(ctx, sprites.cat.idle_sit, f, catX, CAT_CENTER_Y, lightOpts);
    }
  }

  function drawParticles() {
    const sprites = window.PixelSprites.getSprites();
    particles.forEach((p) => {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.type === 'steam') {
        px(p.x, p.y, 3, 3, '#FFFFFF');
        px(p.x + 1, p.y - 2, 2, 2, '#E8F4FF');
      } else {
        const img = sprites.fx[p.type];
        if (img) {
          const s = (p.type === 'heart' || p.type === 'heartBlue' || p.type === 'note') ? 2 : 1;
          const dw = img.width * s;
          const dh = img.height * s;
          ctx.drawImage(img, Math.round(p.x - dw / 2), Math.round(p.y - dh / 2), dw, dh);
        }
      }
      ctx.restore();
    });
  }

  function step(dt) {
    clockSec += dt;
    doorOpen += (doorTarget - doorOpen) * Math.min(1, dt * 8);

    // Ambient mug steam
    steamTimer -= dt;
    if (steamTimer <= 0) {
      steamTimer = 0.85;
      spawnSteam(152, 97);
    }

    // Floating Zzz when paused & loafing
    if (catState === 'loaf_nap') {
      zzzTimer -= dt;
      if (zzzTimer <= 0) {
        zzzTimer = 1.6;
        spawnParticle('zzz', catX + 14, CAT_CENTER_Y - 34, 6, -12, 1.5);
      }
    }

    // Continuous soft floating hearts during purring!
    if (catState === 'purr') {
      purrHeartTimer -= dt;
      if (purrHeartTimer <= 0) {
        purrHeartTimer = 0.65;
        const side = Math.random() > 0.5 ? 1 : -1;
        spawnParticle('heart', catX + side * 12, CAT_CENTER_Y - 54, side * 5, -20, 1.2);
      }
    }

    if (catState === 'walk_in') {
      doorTarget = catX > 235 ? 1 : 0;
      catFlipX = true;
      catX -= 84 * dt;
      if (catX <= CAT_CENTER_X) {
        catX = CAT_CENTER_X;
        doorTarget = 0;
        catState = isPaused ? 'loaf_nap' : 'focus_idle';
        spawnParticle('heartBlue', catX, CAT_CENTER_Y - 56, 0, -16, 1.15);
        showBubble('来陪你专注啦喵～', 2800);
        updateHint();
      }
    } else if (catState === 'walk_out') {
      doorTarget = 1;
      catFlipX = false;
      catX += 84 * dt;
      if (catX >= CAT_OFFSCREEN_X) {
        catX = CAT_OFFSCREEN_X;
        doorTarget = 0;
        catState = 'away';
        const leaveText = {
          sky: '猫猫去云端散步啦，好好休息喵～',
          ocean: '猫猫去海边吹风啦，好好休息喵～',
          snow: '猫猫去雪地玩耍啦，好好休息喵～',
        }[sceneTheme];
        showBubble(
          mode === 'longBreak' ? `${leaveText}（20 分钟大休息）` : `${leaveText}（5 分钟）`,
          3600
        );
        updateHint();
      }
    } else if (catState === 'purr' && clockSec >= purrUntil) {
      catState = isPaused ? 'loaf_nap' : 'focus_idle';
    } else if (catState === 'alert_meow' && clockSec >= meowUntil) {
      catState = isPaused ? 'loaf_nap' : 'focus_idle';
    }

    particles.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    });
    particles = particles.filter((p) => p.life > 0);
  }

  function render() {
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    const env = getEnv();

    drawCabinRoom(clockSec, env);

    // Draw exterior strictly inside window recess
    ctx.save();
    ctx.beginPath();
    ctx.rect(WIN.x, WIN.y, WIN.w, WIN.h);
    ctx.clip();
    if (sceneTheme === 'ocean') {
      drawOceanExterior(clockSec, env);
    } else if (sceneTheme === 'snow') {
      drawSnowExterior(clockSec, env);
    } else {
      drawSkyExterior(clockSec, env);
    }
    ctx.restore();

    drawWindowFrameAndCurtains(clockSec);
    drawVolumetricLight(clockSec, env);
    drawCat(clockSec, env);
    drawParticles();
  }

  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    step(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  function triggerRandomCatInteraction() {
    const isMeow = Math.random() < 0.5;
    if (isMeow) {
      catState = 'alert_meow';
      meowUntil = clockSec + 1.25;
      spawnParticle('note', catX - 14, CAT_CENTER_Y - 56, -8, -22, 1.25);
      spawnParticle('note', catX + 14, CAT_CENTER_Y - 52, 8, -20, 1.2);
      const line = MEOW_LINES[Math.floor(Math.random() * MEOW_LINES.length)];
      showBubble(line, 2400);
      if (callbacks.onCatInteract) callbacks.onCatInteract('meow');
    } else {
      catState = 'purr';
      purrUntil = clockSec + 2.4;
      purrHeartTimer = 0.05;
      const line = PURR_LINES[Math.floor(Math.random() * PURR_LINES.length)];
      showBubble(line, 2600);
      if (callbacks.onCatInteract) callbacks.onCatInteract('purr');
    }
  }

  function handleCanvasClick(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * W;
    const y = ((event.clientY - rect.top) / rect.height) * H;

    // Digital wall clock (clickable easter egg showing exact local time!)
    if (x >= CLOCK.x - 2 && x <= CLOCK.x + CLOCK.w + 2 && y >= CLOCK.y - 2 && y <= CLOCK.y + CLOCK.h + 2) {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      showBubble(`现在是 ${hh}:${mm}，稳稳按自己的节奏来喵～`, 2400);
      return;
    }

    // Desk mug
    if (x >= 142 && x <= 165 && y >= 92 && y <= 116) {
      for (let i = 0; i < 4; i++) spawnSteam(152, 96);
      showBubble('喝口温水，继续加油喵～', 2200);
      return;
    }

    // Dried fish bowl
    if (x >= 92 && x <= 122 && y >= 156 && y <= 182) {
      spawnParticle('fish', 106, 156, 0, -20, 1.0);
      if (catState === 'focus_idle' || catState === 'loaf_nap' || catState === 'purr') {
        catState = 'purr';
        purrUntil = clockSec + 2.0;
        purrHeartTimer = 0.05;
        showBubble('有小鱼干！呼噜呼噜开心喵～', 2500);
        if (callbacks.onCatInteract) callbacks.onCatInteract('purr');
      } else {
        showBubble('放好了小鱼干，等你叫猫猫回来吃喵～', 2400);
      }
      return;
    }

    // Window
    if (x >= WIN.x && x <= WIN.x + WIN.w && y >= WIN.y && y <= WIN.y + WIN.h) {
      const msg = {
        sky: mode === 'longBreak' ? '今晚星空好美，眼睛也休息一下吧～' : '云朵在慢慢飘过，安心专注这一会～',
        ocean: mode === 'longBreak' ? '晚风与海浪真温柔，好好放松吧～' : '听着海浪声，把注意力轻轻放回眼前～',
        snow: mode === 'longBreak' ? '窗外静静飘雪，屋里暖灯陪着你～' : '外面在下雪呢，待在温暖的小木屋里专注吧～',
      }[sceneTheme];
      showBubble(msg, 2800);
      return;
    }

    // Clicking the cat -> 50% real meow / 50% squinted purring!
    if (
      (catState === 'focus_idle' || catState === 'loaf_nap' || catState === 'purr' || catState === 'alert_meow') &&
      x >= catX - 36 && x <= catX + 36 &&
      y >= CAT_CENTER_Y - 60 && y <= CAT_CENTER_Y + 14
    ) {
      triggerRandomCatInteraction();
      return;
    }

    // Central cabin rug hotspot -> call cat in & start focus
    const inCenterHotspot = x >= 88 && x <= 232 && y >= 114 && y <= 198;
    if (inCenterHotspot) {
      if (catState === 'absent' || (catState === 'away' && mode === 'focus')) {
        if (callbacks.onRequestStartFocus) {
          callbacks.onRequestStartFocus();
        } else {
          callCatIn();
        }
      } else if (catState === 'away') {
        showBubble('猫猫出门散步啦，休息结束再叫它回来喵～', 2600);
      }
    }
  }

  function callCatIn({ instant = false } = {}) {
    isPaused = false;
    if (instant) {
      catX = CAT_CENTER_X;
      doorTarget = 0;
      catState = 'focus_idle';
      updateHint();
      return;
    }
    if (catState === 'focus_idle' || catState === 'purr' || catState === 'walk_in') return;
    if (catState === 'loaf_nap') {
      catState = 'focus_idle';
      showBubble('继续陪你专注啦喵～', 2200);
      updateHint();
      return;
    }
    catX = Math.max(CAT_DOOR_X, catX);
    catFlipX = true;
    catState = 'walk_in';
    doorTarget = 1;
    hideBubble();
    updateHint();
  }

  function sendCatOut({ instant = false } = {}) {
    if (instant) {
      catX = CAT_OFFSCREEN_X;
      doorTarget = 0;
      catState = 'away';
      updateHint();
      return;
    }
    if (catState === 'absent' || catState === 'away' || catState === 'walk_out') {
      updateHint();
      return;
    }
    catFlipX = false;
    catState = 'walk_out';
    doorTarget = 1;
    showBubble('辛苦啦，我先出门散步去喵～', 2000);
    updateHint();
  }

  function setPaused(paused) {
    isPaused = Boolean(paused);
    if (catState === 'focus_idle' && isPaused) {
      catState = 'loaf_nap';
      showBubble('先蜷起来歇一会儿，等你继续喵…', 2400);
    } else if (catState === 'loaf_nap' && !isPaused) {
      catState = 'focus_idle';
      showBubble('继续加油喵～', 1800);
    }
  }

  function setEnvironment(nextMode) {
    mode = (nextMode === 'shortBreak' || nextMode === 'longBreak') ? nextMode : 'focus';
    updateHint();
  }

  function setSceneTheme(theme) {
    if (SCENE_CONFIG[theme]) {
      sceneTheme = theme;
      updateHint();
    }
  }

  function triggerMeowAlert(text) {
    if (catState === 'absent' || catState === 'away') {
      showBubble(text || '喵～时间到啦！', 4000);
      return;
    }
    catState = 'alert_meow';
    meowUntil = clockSec + 2.8;
    spawnParticle('note', catX - 14, CAT_CENTER_Y - 56, -10, -22, 1.3);
    spawnParticle('heart', catX + 14, CAT_CENTER_Y - 56, 10, -20, 1.3);
    showBubble(text || '喵～25 分钟到啦，快去休息一下吧！', 4500);
  }

  function init(canvasEl, bubbleNode, hintNode, opts = {}) {
    canvas = canvasEl;
    if (!canvas) return;
    canvas.width = W;
    canvas.height = H;
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    bubbleEl = bubbleNode;
    hintEl = hintNode;
    callbacks = opts;
    canvas.addEventListener('click', handleCanvasClick);
    updateHint();
    if (!rafId) {
      rafId = requestAnimationFrame(loop);
    }
  }

  window.CabinScene = {
    init,
    callCatIn,
    sendCatOut,
    setPaused,
    setEnvironment,
    setSceneTheme,
    triggerMeowAlert,
    showBubble,
    getState: () => catState,
    getSceneTheme: () => sceneTheme,
  };
})();
