/*
 * pixel-scene.js
 * Cozy 32-bit Japanese Pixel-Art Forest Cabin Stage (320x200 logical pixels).
 * Features:
 * - Warm timber cabin with crisp blue-and-white home accents
 * - Large forest window whose sky & wildlife react to focus / shortBreak / longBreak
 * - Animated cozy stove/fireplace glow, steaming blue-white mug, swaying curtains, ticking wall clock
 * - Plaid blanket cushion (nod to the owner's cat photos) & little dried-fish bowl
 * - Central blue-and-white braided rug (interactive focus spot!)
 * - Wooden cabin door that opens when the blue cat walks in and leaves for break
 */
(() => {
  'use strict';

  const W = 320;
  const H = 200;
  const CAT_SCALE = 2; // Exact integer 2x upscale -> razor crisp pixels
  const CAT_CENTER_X = 160;
  const CAT_CENTER_Y = 171;
  const CAT_DOOR_X = 276;
  const CAT_OFFSCREEN_X = 338;

  const PET_LINES = [
    '呼噜呼噜～最喜欢你啦喵',
    '摸摸蓝猫头，专注力 +1 喵！',
    '琥珀眼一直陪着你呢喵～',
    '稳稳推进这一小步，很棒喵',
    '再专注一会儿就去晒太阳喵',
  ];

  // Environment palettes keyed by Pomodoro mode
  const ENV_THEMES = {
    focus: {
      skyTop: '#63B8FF',
      skyMid: '#9FD6FF',
      skyBot: '#D9F1FF',
      cloud: '#FFFFFF',
      cloudShade: '#D2E9FF',
      farHill: '#5A9EC9',
      midHill: '#3B7E8C',
      treeDark: '#1F5C4A',
      treeMid: '#2D7D5B',
      treeLit: '#4EA46F',
      trunk: '#5E4130',
      ground: '#6BB25B',
      lightRay: 'rgba(255, 250, 224, 0.14)',
      lampGlow: 'rgba(255, 220, 140, 0.12)',
    },
    shortBreak: {
      skyTop: '#4DA6F5',
      skyMid: '#9BE0FA',
      skyBot: '#FFF0C2',
      cloud: '#FFFDF7',
      cloudShade: '#FFE2B3',
      farHill: '#6DA2B8',
      midHill: '#4A8E7E',
      treeDark: '#236345',
      treeMid: '#3B8F56',
      treeLit: '#6EC26B',
      trunk: '#694732',
      ground: '#85C965',
      lightRay: 'rgba(255, 232, 160, 0.19)',
      lampGlow: 'rgba(255, 210, 120, 0.18)',
    },
    longBreak: {
      skyTop: '#244B8A',
      skyMid: '#3B6FB6',
      skyBot: '#8CB8E8',
      cloud: '#CFE3FA',
      cloudShade: '#7FA5D6',
      farHill: '#254C75',
      midHill: '#1D4457',
      treeDark: '#112E34',
      treeMid: '#1C4746',
      treeLit: '#2E695B',
      trunk: '#3D2B24',
      ground: '#2A594C',
      lightRay: 'rgba(170, 212, 255, 0.10)',
      lampGlow: 'rgba(255, 200, 110, 0.28)',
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

  // Scene state
  let mode = 'focus';
  let catState = 'absent'; // absent | walk_in | focus_idle | loaf_nap | happy | alert_meow | walk_out | away
  let catX = CAT_OFFSCREEN_X;
  let catFlipX = true; // true = facing left (walking in from right door)
  let doorOpen = 0; // 0 = closed, 1 = open
  let doorTarget = 0;
  let happyUntil = 0;
  let meowUntil = 0;
  let isPaused = false;
  let bubbleTimer = null;
  let particles = [];
  let steamTimer = 0;
  let zzzTimer = 0;
  let fireflies = Array.from({ length: 7 }, (_, i) => ({
    x: 96 + i * 15,
    y: 44 + (i % 3) * 14,
    phase: i * 1.1,
    speed: 0.7 + (i % 3) * 0.25,
  }));
  let ambientLeaves = Array.from({ length: 4 }, (_, i) => ({
    x: 94 + i * 28,
    y: 34 + i * 11,
    vx: 6 + (i % 2) * 3,
    vy: 9 + (i % 3) * 2,
    col: i % 2 === 0 ? '#8BE07B' : '#CBE87D',
  }));

  function px(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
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
      hintEl.textContent = mode === 'focus'
        ? '点击木屋中央，叫猫猫回来继续专注'
        : '猫猫去森林散步啦 · 安心休息一下';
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
      vx: Math.random() * 5 - 1,
      vy: -12 - Math.random() * 4,
      life: 1.0,
      maxLife: 1.0,
    });
  }

  function drawSkyAndForest(t, env) {
    const wx = 86;
    const wy = 28;
    const ww = 122;
    const wh = 68;

    // Clip inside window glass
    ctx.save();
    ctx.beginPath();
    ctx.rect(wx, wy, ww, wh);
    ctx.clip();

    // Stepped 32-bit sky bands
    px(wx, wy, ww, 24, env.skyTop);
    px(wx, wy + 24, ww, 22, env.skyMid);
    px(wx, wy + 46, ww, 22, env.skyBot);

    // Subtle sun / moon in upper-right corner of window
    if (mode === 'longBreak') {
      // Soft crescent moon + twinkling pixel stars
      px(wx + 94, wy + 10, 10, 10, '#FFF5C4');
      px(wx + 97, wy + 9, 8, 8, env.skyTop);
      const stars = [[12, 8], [30, 14], [52, 7], [70, 16], [82, 10], [108, 22]];
      stars.forEach(([sx, sy], i) => {
        const blink = Math.sin(t * 2.2 + i * 1.4) > 0.1;
        px(wx + sx, wy + sy, 2, 2, blink ? '#FFFFFF' : '#B8D4FA');
      });
    } else {
      // Soft warm sun disc
      px(wx + 88, wy + 8, 14, 14, mode === 'shortBreak' ? '#FFE9A3' : '#FFFBE0');
      px(wx + 90, wy + 6, 10, 18, mode === 'shortBreak' ? '#FFE9A3' : '#FFFBE0');
      px(wx + 90, wy + 10, 10, 10, '#FFFFFF');
    }

    // Slowly drifting pixel clouds
    const c1x = wx + ((t * 4) % (ww + 36)) - 22;
    const c2x = wx + ((t * 2.6 + 68) % (ww + 42)) - 24;
    drawCloud(c1x, wy + 15, env.cloud, env.cloudShade);
    drawCloud(c2x, wy + 24, env.cloud, env.cloudShade);

    // Far rolling mountain silhouettes
    for (let i = 0; i < ww; i += 2) {
      const h1 = 22 + Math.round(Math.sin((i + 14) * 0.06) * 6 + Math.cos(i * 0.1) * 3);
      px(wx + i, wy + wh - h1 - 12, 2, h1 + 12, env.farHill);
    }

    // Mid green forest hills
    for (let i = 0; i < ww; i += 2) {
      const h2 = 15 + Math.round(Math.sin((i + 35) * 0.08) * 4);
      px(wx + i, wy + wh - h2 - 4, 2, h2 + 4, env.midHill);
    }

    // Background pine trees (2 crisp layered rows)
    const backTrees = [92, 108, 128, 148, 168, 186, 200];
    backTrees.forEach((tx, idx) => {
      drawPineTree(tx, wy + wh - 6, 26 + (idx % 3) * 4, env.treeDark, env.treeMid, env.trunk);
    });
    const frontTrees = [100, 120, 162, 194];
    frontTrees.forEach((tx, idx) => {
      drawPineTree(tx, wy + wh + 2, 30 + (idx % 2) * 5, env.treeMid, env.treeLit, env.trunk);
    });

    // Window forest floor strip
    px(wx, wy + wh - 5, ww, 5, env.ground);

    // Floating leaves in focus mode, butterflies in shortBreak, fireflies in longBreak
    const sprites = window.PixelSprites.getSprites();
    if (mode === 'shortBreak') {
      const bfFrame = Math.floor(t * 7) % 2;
      const bfImg = sprites.fx[bfFrame === 0 ? 'butterfly0' : 'butterfly1'];
      const bx1 = wx + 22 + Math.sin(t * 1.1) * 14 + ((t * 9) % 72);
      const by1 = wy + 34 + Math.cos(t * 2.4) * 8;
      ctx.drawImage(bfImg, Math.round(bx1), Math.round(by1));
      const bx2 = wx + 90 - ((t * 7) % 68);
      const by2 = wy + 44 + Math.sin(t * 2.1 + 1.5) * 6;
      ctx.drawImage(bfImg, Math.round(bx2), Math.round(by2));
    } else if (mode === 'longBreak') {
      fireflies.forEach((ff) => {
        const glow = (Math.sin(t * 2.6 + ff.phase) + 1) * 0.5;
        const fx = ff.x + Math.sin(t * ff.speed + ff.phase) * 5;
        const fy = ff.y + Math.cos(t * ff.speed * 1.2 + ff.phase) * 4;
        if (glow > 0.35) {
          px(fx - 1, fy - 1, 4, 4, 'rgba(255, 232, 128, 0.25)');
          px(fx, fy, 2, 2, glow > 0.72 ? '#FFF7B8' : '#FFD45E');
        }
      });
    } else {
      ambientLeaves.forEach((lv) => {
        const lx = wx + ((lv.x - wx + t * lv.vx) % ww);
        const ly = wy + ((lv.y - wy + t * lv.vy) % (wh - 8));
        px(lx, ly, 2, 1, lv.col);
        px(lx + 1, ly + 1, 1, 1, lv.col);
      });
    }

    ctx.restore();

    // Window timber frame & cross mullions
    px(wx - 4, wy - 4, ww + 8, 5, '#6B4630');
    px(wx - 4, wy + wh, ww + 8, 6, '#7C543A');
    px(wx - 4, wy + wh + 5, ww + 8, 2, '#543523');
    px(wx - 4, wy, 4, wh, '#6B4630');
    px(wx + ww, wy, 4, wh, '#6B4630');
    // Subtle inner highlight bevel
    px(wx, wy, ww, 1, '#9E7352');
    // Mullions
    px(wx + ww / 2 - 2, wy, 4, wh, '#7C543A');
    px(wx, wy + 34, ww, 3, '#7C543A');

    // Crisp blue-and-white checkered curtains swaying gently on both sides
    const sway = Math.round(Math.sin(t * 1.2) * 1);
    drawCurtainSide(wx - 2, wy, 18 + sway, wh + 4, true);
    drawCurtainSide(wx + ww - 16 - sway, wy, 18 + sway, wh + 4, false);
    // Curtain rod
    px(wx - 10, wy - 6, ww + 20, 3, '#4F3424');
    px(wx - 12, wy - 7, 4, 5, '#DCE9F8');
    px(wx + ww + 8, wy - 7, 4, 5, '#DCE9F8');
  }

  function drawCloud(x, y, col, shade) {
    px(x + 4, y, 12, 4, col);
    px(x, y + 3, 20, 4, col);
    px(x + 2, y + 6, 16, 2, shade);
  }

  function drawPineTree(cx, baseY, height, dark, mid, trunk) {
    px(cx - 2, baseY - 6, 4, 7, trunk);
    const layers = 3;
    for (let i = 0; i < layers; i++) {
      const ly = baseY - 8 - i * 7;
      const half = 9 - i * 2;
      for (let row = 0; row < 8; row++) {
        const w = Math.max(1, Math.round(half * (1 - row / 8.5)));
        px(cx - w, ly - row, w * 2, 1, row > 3 || w < 3 ? mid : dark);
        // Subtle sunlit left edge
        px(cx - w, ly - row, Math.max(1, Math.floor(w * 0.45)), 1, mid);
      }
    }
  }

  function drawCurtainSide(x, y, w, h, isLeft) {
    for (let cy = 0; cy < h; cy += 4) {
      const wave = cy > 16 ? (isLeft ? Math.floor((cy - 16) / 18) : -Math.floor((cy - 16) / 18)) : 0;
      const rx = isLeft ? x : x + wave;
      const rw = Math.max(8, w - Math.abs(wave));
      for (let cx = 0; cx < rw; cx += 4) {
        const alt = ((cx / 4) + (cy / 4)) % 2 === 0;
        px(rx + cx, y + cy, Math.min(4, rw - cx), Math.min(4, h - cy), alt ? '#F4F8FF' : '#80BAFF');
      }
    }
    // Crisp blue tieback bow
    const tieY = y + Math.floor(h * 0.56);
    px(isLeft ? x : x + 2, tieY, w - 2, 3, '#2579F5');
  }

  function drawCabinRoom(t, env) {
    // Upper warm timber wall planks
    for (let y = 0; y < 126; y += 12) {
      const base = y % 24 === 0 ? '#E3C39D' : '#D9B68D';
      px(0, y, W, 12, base);
      px(0, y, W, 1, '#EDD3B2'); // top warm bevel highlight
      px(0, y + 11, W, 1, '#BC936B'); // horizontal plank seam
    }

    // Wainscoting lower wall panel (crisp coastal-forest blue-white trim!)
    px(0, 102, W, 4, '#FFFFFF');
    px(0, 106, W, 2, '#99C2F2');
    for (let x = 0; x < W; x += 16) {
      px(x, 108, 16, 18, x % 32 === 0 ? '#EAF2FC' : '#DFEBFB');
      px(x, 108, 1, 18, '#C8DCF2');
    }
    px(0, 124, W, 4, '#7D5438'); // wooden baseboard

    // Subtle soft window sunbeam washing diagonally across the cabin floor
    ctx.save();
    ctx.fillStyle = env.lightRay;
    ctx.beginPath();
    ctx.moveTo(86, 96);
    ctx.lineTo(208, 96);
    ctx.lineTo(234, 198);
    ctx.lineTo(66, 198);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Wooden floorboards with subtle perspective seams
    for (let y = 128; y < H; y += 12) {
      const tone = y % 24 === 0 ? '#C9986B' : '#BF8D60';
      px(0, y, W, 12, tone);
      px(0, y, W, 1, '#D8AB7F');
      px(0, y + 11, W, 1, '#9E6E47');
      // Staggered vertical plank joints
      const offset = (Math.floor(y / 12) % 2) * 28;
      for (let x = offset; x < W; x += 56) {
        px(x, y + 1, 1, 10, '#A5754C');
      }
    }

    // Ceiling dark timber beam & cozy garland bunting
    px(0, 0, W, 8, '#6B4630');
    px(0, 8, W, 2, '#4A2F1F');
    // Subtle blue-white pennant string on upper corners
    const flags = [
      [14, 12, '#4DA6FF'], [26, 14, '#FFFFFF'], [38, 15, '#7FC2FF'],
      [256, 15, '#FFFFFF'], [268, 14, '#4DA6FF'], [280, 12, '#7FC2FF'],
    ];
    flags.forEach(([fx, fy, col]) => {
      px(fx, fy, 7, 2, col);
      px(fx + 1, fy + 2, 5, 2, col);
      px(fx + 2, fy + 4, 3, 2, col);
      px(fx + 3, fy + 6, 1, 1, col);
    });

    // --- Left area: Cozy Bookshelf + Potted Leafy Plant ---
    // Shelf frame
    px(14, 24, 52, 82, '#6A442E');
    px(18, 28, 44, 74, '#4F3222');
    // 3 shelves
    [48, 72, 96].forEach((sy) => px(17, sy, 46, 4, '#8A5D40'));
    // Books in harmonious blue/white/cream/sage palette
    const bookRow1 = [
      [20, 6, 16, '#2D7FF9'], [27, 5, 14, '#F5F9FF'], [33, 6, 17, '#64B2FF'],
      [40, 5, 15, '#E2A65C'], [46, 6, 16, '#58A889'],
    ];
    bookRow1.forEach(([bx, bw, bh, col]) => {
      px(bx, 48 - bh, bw, bh, col);
      px(bx + 1, 48 - bh + 3, bw - 2, 2, 'rgba(255,255,255,0.45)');
    });
    const bookRow2 = [
      [20, 7, 15, '#8EC5FF'], [28, 5, 13, '#FFFFFF'], [35, 10, 6, '#3B82F6'], // stacked + small cat figurine
      [48, 9, 12, '#66B87A'],
    ];
    bookRow2.forEach(([bx, bw, bh, col]) => {
      px(bx, 72 - bh, bw, bh, col);
    });
    // Tiny ceramic white cat figurine on shelf 2
    px(37, 60, 6, 6, '#F8FBFF');
    px(37, 58, 2, 2, '#F8FBFF');
    px(41, 58, 2, 2, '#F8FBFF');
    px(38, 62, 1, 1, '#222836');
    px(41, 62, 1, 1, '#222836');
    // Lower shelf: ceramic blue-white jar + coiled towel
    px(22, 82, 14, 14, '#EDF4FF');
    px(24, 80, 10, 3, '#3B95FF');
    px(25, 86, 8, 2, '#3B95FF');
    px(42, 86, 16, 10, '#C9E1FF');
    px(42, 89, 16, 2, '#FFFFFF');

    // Potted green plant near the left corner
    px(16, 126, 22, 16, '#E8F2FF');
    px(14, 124, 26, 4, '#2E86FF');
    px(18, 128, 18, 2, '#B6D5FF');
    // Soil + lush pixel leaves swaying slightly
    const leafSway = Math.round(Math.sin(t * 1.4));
    px(18, 122, 18, 3, '#5C3B2A');
    px(25, 108, 4, 15, '#2E8050');
    px(16 + leafSway, 110, 10, 6, '#4EA868');
    px(18 + leafSway, 108, 6, 3, '#72C980');
    px(27 - leafSway, 112, 10, 6, '#3D915A');
    px(29 - leafSway, 104, 8, 6, '#62BA73');
    px(21 + leafSway, 101, 7, 7, '#4EA868');

    // --- Center-wall: Ticking blue-white pixel wall clock (right of window) ---
    drawWallClock(228, 46, t);

    // --- Cozy warm lantern pendant above the window ---
    const lampSway = Math.sin(t * 1.0) * 1;
    px(147 + lampSway, 8, 2, 12, '#4A2F1F');
    px(141 + lampSway, 18, 14, 5, '#4A9BFF');
    px(143 + lampSway, 22, 10, 3, '#FFF6C8');
    ctx.fillStyle = env.lampGlow;
    ctx.beginPath();
    ctx.arc(148 + lampSway, 24, 20, 0, Math.PI * 2);
    ctx.fill();

    // --- Desk under the window: Open notebook + steaming blue-white mug ---
    // Desk shadow on floor
    px(88, 134, 96, 5, 'rgba(66, 38, 18, 0.22)');
    // Desk legs
    px(92, 114, 6, 22, '#6A442E');
    px(174, 114, 6, 22, '#6A442E');
    // Tabletop
    px(86, 108, 100, 7, '#9C6C47');
    px(86, 108, 100, 2, '#BE8D64');
    px(86, 114, 100, 3, '#734B30');
    // Open cream notebook & tiny blue pen
    px(102, 103, 30, 6, '#FFFFFF');
    px(116, 103, 2, 6, '#87BFFF');
    px(105, 105, 9, 1, '#B3C5DB');
    px(105, 107, 7, 1, '#B3C5DB');
    px(120, 105, 9, 1, '#B3C5DB');
    px(134, 106, 10, 2, '#1B76FF'); // pen
    // Blue-white ceramic mug (clickable!)
    px(154, 100, 10, 9, '#FFFFFF');
    px(154, 103, 10, 2, '#2B85FF');
    px(164, 102, 3, 5, '#FFFFFF');
    px(164, 103, 2, 3, '#9C6C47');
    px(155, 100, 8, 2, '#7D4E30'); // warm coffee/tea inside

    // --- Plaid cat cushion (cozy nod to the user's plaid blanket photos!) ---
    px(44, 152, 52, 22, '#A5835B');
    px(46, 150, 48, 22, '#D7BF9E');
    // Crisp gingham plaid pattern
    for (let py = 152; py < 170; py += 6) {
      px(46, py, 48, 2, '#BE9B71');
    }
    for (let qx = 50; qx < 92; qx += 8) {
      px(qx, 150, 3, 22, '#BE9B71');
    }
    px(48, 151, 44, 2, '#F2E5CF');
    // Tiny dried-fish ceramic bowl beside cushion (clickable!)
    px(96, 166, 20, 9, '#FFFFFF');
    px(95, 165, 22, 3, '#5CA9FF');
    px(97, 168, 18, 2, '#2B85FF');
    const fishSprite = window.PixelSprites.getSprites().fx.fish;
    ctx.drawImage(fishSprite, 100, 162);

    // --- Central blue-and-white braided rug (core click hotspot!) ---
    drawCentralRug(t);

    // --- Right side: Cozy Cabin Door (opens when cat walks in/out) ---
    drawCabinDoor(t);
  }

  function drawWallClock(cx, cy, t) {
    // Blue rim circle (pixel stepped)
    px(cx - 10, cy - 12, 20, 24, '#2B85FF');
    px(cx - 12, cy - 10, 24, 20, '#2B85FF');
    px(cx - 8, cy - 10, 16, 20, '#FFFFFF');
    px(cx - 10, cy - 8, 20, 16, '#FFFFFF');
    // Tick dots
    px(cx - 1, cy - 8, 2, 2, '#78AEEF');
    px(cx - 1, cy + 6, 2, 2, '#78AEEF');
    px(cx - 8, cy - 1, 2, 2, '#78AEEF');
    px(cx + 6, cy - 1, 2, 2, '#78AEEF');
    // Clock hands
    const angle = mode === 'focus' ? t * 0.45 : t * 0.15;
    const mx = Math.round(cx + Math.sin(angle) * 6);
    const my = Math.round(cy - Math.cos(angle) * 6);
    ctx.strokeStyle = '#1E3557';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(mx, my);
    ctx.stroke();
    px(cx - 1, cy - 1, 2, 2, '#2B85FF');
  }

  function drawCentralRug(t) {
    const rx = CAT_CENTER_X;
    const ry = 171;
    // Soft floor contact shadow
    ctx.fillStyle = 'rgba(72, 42, 20, 0.18)';
    ctx.beginPath();
    ctx.ellipse(rx, ry + 3, 52, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer deep blue trim
    ctx.fillStyle = '#2579F5';
    ctx.beginPath();
    ctx.ellipse(rx, ry, 49, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp pure white ring
    ctx.fillStyle = '#F6FAFF';
    ctx.beginPath();
    ctx.ellipse(rx, ry, 43, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft sky-blue inner woven oval
    ctx.fillStyle = '#CFE4FF';
    ctx.beginPath();
    ctx.ellipse(rx, ry, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Center white diamond stitch
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(rx, ry, 18, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Interactive pulsing pixel ring when waiting for user to tap center to summon cat
    if (catState === 'absent' || (catState === 'away' && mode === 'focus')) {
      const pulse = (Math.sin(t * 4) + 1) * 0.5;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.45 + pulse * 0.5})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.ellipse(rx, ry, 30 + pulse * 6, 8 + pulse * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Tiny bobbing pixel sparkle above the center rug
      const spY = 148 + Math.round(Math.sin(t * 3.8) * 3);
      const spImg = window.PixelSprites.getSprites().fx.sparkle;
      ctx.drawImage(spImg, rx - 3, spY);
    }
  }

  function drawCabinDoor(t) {
    const dx = 250;
    const dy = 56;
    const dw = 48;
    const dh = 98;

    // Door frame
    px(dx - 5, dy - 5, dw + 10, dh + 5, '#5E3B26');
    px(dx - 3, dy - 3, dw + 6, dh + 3, '#7C5136');

    // Interior forest sky seen when door opens!
    const env = ENV_THEMES[mode] || ENV_THEMES.focus;
    px(dx, dy, dw, 46, env.skyMid);
    px(dx, dy + 46, dw, 32, env.treeMid);
    px(dx, dy + 78, dw, 20, env.ground);
    // Wooden outdoor step
    px(dx, dy + dh - 4, dw, 6, '#9C704D');

    // Swinging door leaf (shrinks leftwards as doorOpen goes 0 -> 1)
    const closedWidth = Math.max(8, Math.round(dw * (1 - doorOpen * 0.82)));
    px(dx, dy, closedWidth, dh, '#A8744B');
    px(dx + 2, dy + 2, Math.max(0, closedWidth - 4), 2, '#C79268');

    // Round porthole window on closed door
    if (closedWidth > 26) {
      px(dx + 14, dy + 16, 20, 20, '#FFFFFF');
      px(dx + 16, dy + 18, 16, 16, env.skyMid);
      px(dx + 18, dy + 22, 6, 3, '#FFFFFF');
      // Subtle wood inset panel
      px(dx + 8, dy + 48, 32, 36, '#94623B');
      px(dx + 10, dy + 50, 28, 32, '#B27C52');
      // Golden brass doorknob
      px(dx + 8, dy + 62, 5, 5, '#FFD166');
      px(dx + 9, dy + 63, 2, 2, '#FFF6C8');
    }

    // Little welcome mat at door threshold
    px(dx + 2, dy + dh + 1, dw - 4, 8, '#3B8CFF');
    px(dx + 6, dy + dh + 3, dw - 12, 4, '#EAF4FF');

    // Tiny friendly sign next to door
    if (mode !== 'focus' && catState === 'away') {
      const bob = Math.round(Math.sin(t * 2) * 1);
      px(dx - 2, dy - 16 + bob, 10, 8, '#FFFFFF');
      px(dx, dy - 14 + bob, 6, 4, '#72C980');
    }
  }

  function drawCat(t) {
    if (catState === 'absent' || catState === 'away') return;
    const sprites = window.PixelSprites.getSprites();

    // Soft elliptical shadow anchored cleanly beneath cat paws
    ctx.fillStyle = 'rgba(28, 46, 78, 0.24)';
    ctx.beginPath();
    ctx.ellipse(Math.round(catX), CAT_CENTER_Y + 2, catState === 'loaf_nap' ? 28 : 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (catState === 'walk_in' || catState === 'walk_out') {
      const f = Math.floor(t * 9) % 4;
      window.PixelSprites.drawClipFrame(ctx, sprites.cat.walk, f, catX, CAT_CENTER_Y, {
        scale: CAT_SCALE,
        flipX: catFlipX,
      });
    } else if (catState === 'happy') {
      const f = Math.floor(t * 5) % 2;
      window.PixelSprites.drawClipFrame(ctx, sprites.cat.happy, f, catX, CAT_CENTER_Y, { scale: CAT_SCALE });
    } else if (catState === 'alert_meow') {
      const f = Math.floor(t * 4.5) % 2;
      window.PixelSprites.drawClipFrame(ctx, sprites.cat.meow, f, catX, CAT_CENTER_Y, { scale: CAT_SCALE });
    } else if (catState === 'loaf_nap') {
      const f = Math.floor(t * 1.4) % 2;
      window.PixelSprites.drawClipFrame(ctx, sprites.cat.loaf_nap, f, catX, CAT_CENTER_Y + 1, { scale: CAT_SCALE });
    } else {
      const f = Math.floor(t * 1.35) % sprites.cat.idle_sit.frames.length;
      window.PixelSprites.drawClipFrame(ctx, sprites.cat.idle_sit, f, catX, CAT_CENTER_Y, { scale: CAT_SCALE });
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

    // Smooth door easing
    doorOpen += (doorTarget - doorOpen) * Math.min(1, dt * 8);

    // Ambient mug steam
    steamTimer -= dt;
    if (steamTimer <= 0) {
      steamTimer = 0.85;
      spawnSteam(158, 97);
    }

    // Floating Zzz when paused & loafing
    if (catState === 'loaf_nap') {
      zzzTimer -= dt;
      if (zzzTimer <= 0) {
        zzzTimer = 1.6;
        spawnParticle('zzz', catX + 14, CAT_CENTER_Y - 34, 6, -12, 1.5);
      }
    }

    // Cat movement state machine
    if (catState === 'walk_in') {
      doorTarget = catX > 235 ? 1 : 0;
      catFlipX = true; // face left toward rug center
      catX -= 84 * dt;
      if (catX <= CAT_CENTER_X) {
        catX = CAT_CENTER_X;
        doorTarget = 0;
        catState = isPaused ? 'loaf_nap' : 'focus_idle';
        spawnParticle('heartBlue', catX, CAT_CENTER_Y - 56, 0, -16, 1.1);
        showBubble('来陪你专注啦喵～', 2800);
        updateHint();
      }
    } else if (catState === 'walk_out') {
      doorTarget = 1;
      catFlipX = false; // face right toward door
      catX += 84 * dt;
      if (catX >= CAT_OFFSCREEN_X) {
        catX = CAT_OFFSCREEN_X;
        doorTarget = 0;
        catState = 'away';
        showBubble(
          mode === 'longBreak'
            ? '猫猫去森林散步啦，享受 20 分钟大休息喵～'
            : '猫猫去森林散步啦，好好休息 5 分钟喵～',
          3600
        );
        updateHint();
      }
    } else if (catState === 'happy' && clockSec >= happyUntil) {
      catState = isPaused ? 'loaf_nap' : 'focus_idle';
    } else if (catState === 'alert_meow' && clockSec >= meowUntil) {
      catState = isPaused ? 'loaf_nap' : 'focus_idle';
    }

    // Update particles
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
    const env = ENV_THEMES[mode] || ENV_THEMES.focus;
    drawCabinRoom(clockSec, env);
    drawSkyAndForest(clockSec, env);
    // Redraw front-facing desk/plant/door overlap order: keep cat in front of central rug!
    drawCat(clockSec);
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

  function handleCanvasClick(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * W;
    const y = ((event.clientY - rect.top) / rect.height) * H;

    // 1. Clicking the steaming blue-white mug on the desk
    if (x >= 148 && x <= 172 && y >= 92 && y <= 116) {
      for (let i = 0; i < 4; i++) spawnSteam(158, 96);
      showBubble('喝口温水，继续加油喵～', 2200);
      return;
    }

    // 2. Clicking the little dried-fish bowl
    if (x >= 92 && x <= 122 && y >= 156 && y <= 182) {
      spawnParticle('fish', 106, 156, 0, -20, 1.0);
      if (catState === 'focus_idle' || catState === 'loaf_nap' || catState === 'happy') {
        spawnParticle('heart', catX, CAT_CENTER_Y - 58, 0, -20, 1.2);
        catState = 'happy';
        happyUntil = clockSec + 1.5;
        showBubble('喵！有小鱼干吗？开心！', 2500);
      } else {
        showBubble('放好了小鱼干，等你叫猫猫回来吃喵～', 2400);
      }
      return;
    }

    // 3. Clicking the forest window
    if (x >= 84 && x <= 210 && y >= 26 && y <= 96) {
      const msg = mode === 'longBreak'
        ? '森林里萤火虫出来啦，眼睛也休息一下吧～'
        : mode === 'shortBreak'
          ? '窗外有小蝴蝶在飞，伸个懒腰吧～'
          : '森林今天风很轻，安心专注这一会～';
      showBubble(msg, 2600);
      return;
    }

    // 4. Clicking the cat (when in the cabin)
    if (
      (catState === 'focus_idle' || catState === 'loaf_nap' || catState === 'happy' || catState === 'alert_meow') &&
      x >= catX - 38 && x <= catX + 38 &&
      y >= CAT_CENTER_Y - 62 && y <= CAT_CENTER_Y + 14
    ) {
      catState = 'happy';
      happyUntil = clockSec + 1.4;
      spawnParticle('heart', catX - 10, CAT_CENTER_Y - 58, -6, -18, 1.15);
      spawnParticle('note', catX + 12, CAT_CENTER_Y - 52, 8, -22, 1.15);
      const line = PET_LINES[Math.floor(Math.random() * PET_LINES.length)];
      showBubble(line, 2400);
      if (callbacks.onPetCat) callbacks.onPetCat();
      return;
    }

    // 5. Clicking center of the cabin (rug & central floor area) -> Summon cat & start focus!
    const inCenterHotspot = x >= 88 && x <= 232 && y >= 112 && y <= 198;
    if (inCenterHotspot) {
      if (catState === 'absent' || (catState === 'away' && mode === 'focus')) {
        if (callbacks.onRequestStartFocus) {
          callbacks.onRequestStartFocus();
        } else {
          callCatIn();
        }
      } else if (catState === 'away') {
        showBubble('猫猫去森林散步啦，休息结束再叫它回来喵～', 2600);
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
    if (catState === 'focus_idle' || catState === 'happy' || catState === 'walk_in') return;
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
      showBubble('先揣手歇一会儿，等你继续喵…', 2400);
    } else if (catState === 'loaf_nap' && !isPaused) {
      catState = 'focus_idle';
      showBubble('继续加油喵～', 1800);
    }
  }

  function setEnvironment(nextMode) {
    mode = ENV_THEMES[nextMode] ? nextMode : 'focus';
    updateHint();
  }

  function triggerMeowAlert(text) {
    if (catState === 'absent' || catState === 'away') {
      showBubble(text || '喵～时间到啦！', 4000);
      return;
    }
    catState = 'alert_meow';
    meowUntil = clockSec + 2.8;
    spawnParticle('note', catX - 14, CAT_CENTER_Y - 58, -10, -22, 1.3);
    spawnParticle('heart', catX + 14, CAT_CENTER_Y - 58, 10, -20, 1.3);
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
    triggerMeowAlert,
    showBubble,
    getState: () => catState,
  };
})();
