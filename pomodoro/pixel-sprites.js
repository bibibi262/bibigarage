/*
 * pixel-sprites.js
 * 32-bit Tamagotchi / Japanese Pixel-Art Sprite Library inspired by agent-sprite-forge
 * (codeart2d / PixelSpec v1: palette + rows + shared anchor + crisp nearest scaling).
 * Code-drawn, no image model used.
 *
 * Design matched to owner's preference:
 * - Cute Tamagotchi 2-head-tall chibi proportions (34x34 canvas): big round head + slim compact body
 * - Iconic bright amber-yellow button eyes (豆豆眼) with 1px white sparkle catchlights
 * - Strictly ONE unified pure grey fur family (zero white chest/paws)
 * - Auto-generated directional rim-light masks (rimLeft / rimRight) for live scene lighting
 */
(() => {
  'use strict';

  const CAT_PALETTE = {
    '.': null,
    // Unified pure cool-grey fur family
    k: '#232833', // crisp deep slate outline
    s: '#464E5C', // deep shadow / far legs (>=2 shades darker)
    m: '#5B6473', // mid shadow fur
    b: '#707A8A', // unified main pure grey fur
    l: '#8590A2', // soft top-lit sheen (pure grey)
    e: '#545C6B', // subtle dark grey inner ear
    // Cute Tamagotchi yellow button eyes (no heavy black rim!)
    g: '#C97E16', // warm amber lower rim
    y: '#FFBE2E', // bright yellow-amber button eye
    u: '#FFDF6B', // sunny upper eye highlight
    w: '#FFFFFF', // crisp 1px sparkle catchlight
    // Nose, rosy purr blush / meow mouth, subtle whiskers
    n: '#2C313B',
    r: '#E58A9B',
    f: '#9BA5B5',
  };

  const FUR_LIT_CHARS = new Set(['b', 'l', 'm']);

  const FX_PALETTE = {
    '.': null,
    k: '#232833',
    p: '#FF6B8A',
    r: '#E0486B',
    w: '#FFFFFF',
    b: '#4DA6FF',
    d: '#1B76FF',
    c: '#E8F4FF',
    y: '#FFD24D',
    o: '#E89B22',
    s: '#8E99AB',
    t: '#5B6473',
  };

  function normalizeGrid(rows, width, height) {
    const out = [];
    for (let y = 0; y < height; y++) {
      out.push((rows[y] || '').padEnd(width, '.').slice(0, width));
    }
    return out;
  }

  function applyOutline(grid, H, W) {
    const copy = grid.map((r) => r.slice());
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (copy[y][x] !== '.') continue;
        const n4 = [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]];
        if (n4.some(([ny, nx]) => ny >= 0 && ny < H && nx >= 0 && nx < W && copy[ny][nx] !== '.')) {
          grid[y][x] = 'k';
        }
      }
    }
  }

  // Tamagotchi 2-head-tall chibi pure-grey cat sitting (34x34, anchor [17, 33])
  function makeSitFrame({ blink = false, breath = 0, tailShift = 0, purr = false, meow = false } = {}) {
    const W = 34;
    const H = 34;
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const set = (y, x, ch) => {
      if (y >= 0 && y < H && x >= 0 && x < W) g[y][x] = ch;
    };
    const sym = (y, x, ch) => {
      set(y, x, ch);
      set(y, W - 1 - x, ch);
    };

    const by = breath;

    // --- Cute slender curving tail on the right ---
    const tx = 23 + tailShift;
    const tailPts = [
      [30, tx - 1, 'm'], [30, tx, 'b'],
      [29, tx, 'm'],     [29, tx + 1, 'b'],
      [28, tx + 1, 'b'], [28, tx + 2, 'l'],
      [27, tx + 2, 'b'], [27, tx + 3, 'l'],
      [26, tx + 2, 'l'], [26, tx + 3, 'b'],
      [25, tx + 2, 'b'],
      [24, tx + 2, 'l'],
    ];
    tailPts.forEach(([y, x, ch]) => set(y, x, ch));

    // --- Compact, slim 2-head-tall chibi body (rows 21..31, narrower than head!) ---
    const bodyHalf = {
      21: 4,
      22: 5,
      23: 5,
      24: 5,
      25: 6,
      26: 6,
      27: 6,
      28: 6,
      29: 5,
      30: 5,
      31: 5,
    };
    for (let ry = 21; ry <= 31; ry++) {
      const y = ry + (ry <= 24 ? by : 0);
      const half = bodyHalf[ry] || 5;
      for (let dx = 0; dx < half; dx++) {
        let ch = 'b';
        if (dx === half - 1) ch = 'm';
        if (ry >= 30) ch = 's';
        sym(y, 16 - dx, ch);
      }
      if (ry >= 22 && ry <= 28) set(y, 16 - (half - 1), 'l');
    }

    // Little dainty chibi front paws
    for (let y = 26; y <= 30; y++) {
      set(y, 16, 'm');
      set(y, 17, 'm');
    }
    sym(31, 14, 'b'); sym(31, 15, 'b'); sym(31, 16, 'm');
    set(31, 13, 'm'); set(31, 20, 's');
    set(31, 15, 's'); set(31, 18, 's');

    // --- Big round Tamagotchi chibi head (rows 5+by..21+by, width up to 22px!) ---
    const earTop = 2 + by;
    // Cute wide-set triangular ears
    sym(earTop, 8, 'b'); sym(earTop, 9, 'b');
    sym(earTop + 1, 7, 'b'); sym(earTop + 1, 8, 'b'); sym(earTop + 1, 9, 'e'); sym(earTop + 1, 10, 'b');
    sym(earTop + 2, 7, 'b'); sym(earTop + 2, 8, 'e'); sym(earTop + 2, 9, 'e'); sym(earTop + 2, 10, 'b'); sym(earTop + 2, 11, 'b');
    sym(earTop + 3, 7, 'b'); sym(earTop + 3, 8, 'e'); sym(earTop + 3, 9, 'e'); sym(earTop + 3, 10, 'b'); sym(earTop + 3, 11, 'b');

    const headHalf = {
      6: 5,
      7: 7,
      8: 9,
      9: 10,
      10: 10,
      11: 11,
      12: 11,
      13: 11,
      14: 11,
      15: 11,
      16: 11,
      17: 11,
      18: 10,
      19: 9,
      20: 7,
      21: 5,
    };
    Object.entries(headHalf).forEach(([ryStr, half]) => {
      const ry = Number(ryStr);
      const y = ry + by;
      for (let dx = 0; dx < half; dx++) {
        let ch = 'b';
        if (ry <= 9 && dx <= 4 && !(ry === 6 && dx === 4)) ch = 'l';
        if (ry >= 19) ch = 'm';
        sym(y, 16 - dx, ch);
      }
      if (ry >= 9 && ry <= 16) set(y, 16 - (half - 1), 'l');
      if (ry >= 10 && ry <= 18) set(y, 17 + (half - 1), 'm');
    });

    // --- Iconic Yellow Button Eyes (豆豆眼) / Purr ^ ^ / Blink - - ---
    if (purr) {
      // Adorable curved ^ ^ smiling eyes
      sym(14 + by, 10, 'k');
      sym(13 + by, 11, 'k');
      sym(13 + by, 12, 'k');
      sym(14 + by, 13, 'k');
      // Soft rosy purr blush
      sym(16 + by, 9, 'r');
      sym(16 + by, 10, 'r');
    } else if (blink) {
      sym(14 + by, 10, 'k');
      sym(14 + by, 11, 'k');
      sym(14 + by, 12, 'k');
      sym(14 + by, 13, 'k');
    } else {
      // Cute 3x3 / 3x4 rounded yellow button eyes matching the app icon!
      const drawButtonEye = (x0) => {
        set(13 + by, x0 + 1, 'u');
        set(13 + by, x0 + 2, 'y');

        set(14 + by, x0 + 0, 'y');
        set(14 + by, x0 + 1, 'w');
        set(14 + by, x0 + 2, 'y');
        set(14 + by, x0 + 3, 'y');

        set(15 + by, x0 + 0, 'y');
        set(15 + by, x0 + 1, 'y');
        set(15 + by, x0 + 2, 'y');
        set(15 + by, x0 + 3, 'g');

        set(16 + by, x0 + 1, 'g');
        set(16 + by, x0 + 2, 'g');
      };
      drawButtonEye(9);
      drawButtonEye(21);
    }

    // Tiny nose & sweet ω mouth placed low for maximum chibi cuteness
    set(16 + by, 16, 'n');
    set(16 + by, 17, 'n');

    if (meow) {
      set(17 + by, 16, 'k'); set(17 + by, 17, 'k');
      set(18 + by, 16, 'r'); set(18 + by, 17, 'r');
      set(19 + by, 16, 'k'); set(19 + by, 17, 'k');
    } else {
      set(17 + by, 16, 'k'); set(17 + by, 17, 'k');
      sym(18 + by, 15, 'k');
      sym(18 + by, 14, 'k');
      sym(17 + by, 13, 'k');
    }

    applyOutline(g, H, W);

    // Subtle delicate grey whiskers
    sym(15 + by, 3, 'f'); sym(15 + by, 4, 'f');
    sym(17 + by, 3, 'f'); sym(17 + by, 4, 'f');

    return g.map((r) => r.join(''));
  }

  // Cute Tamagotchi 2-head-tall sleeping loaf (32x22, anchor [16, 21])
  function makeLoafFrame({ breath = 0 } = {}) {
    const W = 32;
    const H = 22;
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const set = (y, x, ch) => {
      if (y >= 0 && y < H && x >= 0 && x < W) g[y][x] = ch;
    };

    const by = breath;

    // Compact rounded body behind big head
    for (let y = 12; y <= 19; y++) {
      const lx = y === 12 ? 12 : y >= 19 ? 8 : 6;
      const rx = y === 12 ? 25 : y >= 19 ? 26 : 27;
      for (let x = lx; x <= rx; x++) {
        let ch = 'b';
        if (y <= 13 + by && x >= 14 && x <= 23) ch = 'l';
        if (y >= 18) ch = 's';
        if (x >= 25) ch = 'm';
        set(y, x, ch);
      }
    }

    // Curled tail
    for (let x = 22; x <= 27; x++) set(18, x, 'm');
    set(17, 27, 'b'); set(16, 27, 'b'); set(15, 26, 'l');

    // Big round Tamagotchi head resting forward-left
    set(3 + by, 6, 'b'); set(3 + by, 15, 'b');
    set(4 + by, 5, 'b'); set(4 + by, 6, 'e'); set(4 + by, 7, 'b');
    set(4 + by, 14, 'b'); set(4 + by, 15, 'e'); set(4 + by, 16, 'b');
    for (let y = 5 + by; y <= 16 + by; y++) {
      const lx = y <= 6 + by || y >= 16 + by ? 5 : y === 7 + by || y === 15 + by ? 4 : 3;
      const rx = y <= 6 + by || y >= 16 + by ? 16 : y === 7 + by || y === 15 + by ? 17 : 18;
      for (let x = lx; x <= rx; x++) {
        let ch = 'b';
        if (y <= 7 + by && x >= 7 && x <= 14) ch = 'l';
        if (y >= 15 + by) ch = 'm';
        set(y, x, ch);
      }
    }

    // Peaceful closed sleeping eyes
    set(11 + by, 6, 'k'); set(11 + by, 7, 'k'); set(11 + by, 8, 'k');
    set(11 + by, 13, 'k'); set(11 + by, 14, 'k'); set(11 + by, 15, 'k');
    set(12 + by, 10, 'n'); set(12 + by, 11, 'n');
    set(13 + by, 9, 'k'); set(13 + by, 10, 'k'); set(13 + by, 11, 'k');

    applyOutline(g, H, W);
    set(12 + by, 1, 'f'); set(12 + by, 2, 'f');
    set(14 + by, 1, 'f'); set(14 + by, 2, 'f');

    return g.map((r) => r.join(''));
  }

  // Tamagotchi 2-head-tall chibi walking cycle facing RIGHT (34x28, anchor [17, 27])
  function makeWalkFrame(phase) {
    const W = 34;
    const H = 28;
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const set = (y, x, ch) => {
      if (y >= 0 && y < H && x >= 0 && x < W) g[y][x] = ch;
    };
    const fillRect = (x0, y0, x1, y1, ch) => {
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) set(y, x, ch);
      }
    };

    const bob = phase === 1 || phase === 3 ? -1 : 0;
    const tailWag = [0, -1, 0, 1][phase];

    const strides = [
      { fn: 19, bn: 11, ff: 16, bf: 13, fnLift: 0, bnLift: 0, ffLift: 1, bfLift: 1 },
      { fn: 17, bn: 12, ff: 18, bf: 11, fnLift: 0, bnLift: 1, ffLift: 0, bfLift: 0 },
      { fn: 15, bn: 13, ff: 19, bf: 10, fnLift: 1, bnLift: 0, ffLift: 0, bfLift: 0 },
      { fn: 18, bn: 11, ff: 16, bf: 13, fnLift: 0, bnLift: 0, ffLift: 1, bfLift: 0 },
    ][phase];

    // Far chibi legs (darker grey 's')
    fillRect(strides.bf, 20 + bob, strides.bf + 1, 25 - strides.bfLift, 's');
    fillRect(strides.ff, 20 + bob, strides.ff + 1, 25 - strides.ffLift, 's');

    // Cute raised chibi tail
    const tailPts = [
      [17 + bob, 9, 'b'], [16 + bob, 8, 'b'], [15 + bob, 7, 'l'],
      [14 + bob + tailWag, 6, 'b'], [13 + bob + tailWag, 5, 'l'],
      [12 + bob + tailWag, 5, 'b'], [11 + bob + tailWag, 6, 'l'],
      [17 + bob, 8, 'm'], [16 + bob, 7, 'm'], [15 + bob, 6, 'm'],
    ];
    tailPts.forEach(([y, x, ch]) => set(y, x, ch));

    // Compact slim chibi body
    for (let y = 16 + bob; y <= 20 + bob; y++) {
      const lx = y === 16 + bob || y === 20 + bob ? 11 : 9;
      const rx = y === 16 + bob || y === 20 + bob ? 20 : 21;
      for (let x = lx; x <= rx; x++) {
        let ch = 'b';
        if (y <= 17 + bob && x >= 11 && x <= 19) ch = 'l';
        if (y === 20 + bob) ch = 'm';
        set(y, x, ch);
      }
    }

    // Near chibi legs (pure grey 'b')
    fillRect(strides.bn, 20 + bob, strides.bn + 1, 25 - strides.bnLift, 'b');
    set(25 - strides.bnLift, strides.bn + 2, 'b');
    fillRect(strides.fn, 20 + bob, strides.fn + 1, 25 - strides.fnLift, 'b');
    set(25 - strides.fnLift, strides.fn + 2, 'b');

    // Big round chibi head facing RIGHT (rows 4+bob..16+bob, cols 15..29)
    set(2 + bob, 24, 'm');
    set(3 + bob, 23, 'm'); set(3 + bob, 24, 'e'); set(3 + bob, 25, 'm');
    set(2 + bob, 19, 'b');
    set(3 + bob, 18, 'b'); set(3 + bob, 19, 'e'); set(3 + bob, 20, 'b');
    set(4 + bob, 18, 'b'); set(4 + bob, 19, 'e'); set(4 + bob, 20, 'b');

    for (let y = 5 + bob; y <= 16 + bob; y++) {
      const lx = y <= 6 + bob || y >= 15 + bob ? 17 : 15;
      const rx = y <= 6 + bob || y >= 15 + bob ? 27 : 29;
      for (let x = lx; x <= rx; x++) {
        let ch = 'b';
        if (y <= 7 + bob && x >= 18 && x <= 25) ch = 'l';
        if (y >= 15 + bob) ch = 'm';
        set(y, x, ch);
      }
    }

    // Cute yellow button eye in profile (3x3 bright yellow bean!)
    set(10 + bob, 25, 'u'); set(10 + bob, 26, 'y');
    set(11 + bob, 24, 'y'); set(11 + bob, 25, 'w'); set(11 + bob, 26, 'y'); set(11 + bob, 27, 'y');
    set(12 + bob, 24, 'y'); set(12 + bob, 25, 'y'); set(12 + bob, 26, 'g');
    set(13 + bob, 25, 'g');

    // Tiny nose & smile
    set(13 + bob, 29, 'n');
    set(14 + bob, 28, 'k');

    applyOutline(g, H, W);

    set(13 + bob, 31, 'f'); set(13 + bob, 32, 'f');
    set(15 + bob, 31, 'f'); set(15 + bob, 32, 'f');

    return g.map((r) => r.join(''));
  }

  const FX_SPECS = {
    heart: {
      w: 9, h: 8, palette: FX_PALETTE,
      rows: [
        '.kk...kk.',
        'kppk.kppk',
        'kwwpppppk',
        'kppppprrk',
        '.kppprrk.',
        '..kprrk..',
        '...krk...',
        '....k....',
      ]
    },
    heartBlue: {
      w: 9, h: 8, palette: FX_PALETTE,
      rows: [
        '.kk...kk.',
        'kbbk.kbbk',
        'kccbbbbbk',
        'kbbbbbddk',
        '.kbbbddk.',
        '..kbddk..',
        '...kdk...',
        '....k....',
      ]
    },
    note: {
      w: 7, h: 8, palette: FX_PALETTE,
      rows: [
        '..kkkkk',
        '..kbbbk',
        '..kb.bk',
        '.kkbkkb',
        'kbbkbbk',
        'kddkddk',
        '.kk.kk.',
        '.......',
      ]
    },
    sparkle: {
      w: 7, h: 7, palette: FX_PALETTE,
      rows: [
        '...w...',
        '...y...',
        '..ywy..',
        'wywwwyw',
        '..ywy..',
        '...y...',
        '...w...',
      ]
    },
    fish: {
      w: 11, h: 6, palette: FX_PALETTE,
      rows: [
        '...ssss..t.',
        '.sskwssssst',
        'sssssssssst',
        '.ssssssssst',
        '...ttttt.t.',
        '...........',
      ]
    },
    butterfly0: {
      w: 9, h: 6, palette: FX_PALETTE,
      rows: [
        '.ww...ww.',
        'wbbw.wbbw',
        '.ydwkwdy.',
        '..w.k.w..',
        '.bw...wb.',
        '.........',
      ]
    },
    butterfly1: {
      w: 9, h: 6, palette: FX_PALETTE,
      rows: [
        '.........',
        '..ww.ww..',
        '.wbbkbbw.',
        '..ywkwy..',
        '...b.b...',
        '.........',
      ]
    },
    zzz: {
      w: 7, h: 7, palette: FX_PALETTE,
      rows: [
        'bbbbb..',
        '...b...',
        '..b....',
        '.b.....',
        'bbbbb..',
        '.......',
        '.......',
      ]
    }
  };

  function bakeCanvas(rows, palette) {
    const h = rows.length;
    const w = rows[0].length;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const col = palette[row[x]];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }

  function bakeRimMasks(rows) {
    const h = rows.length;
    const w = rows[0].length;

    const leftCanvas = document.createElement('canvas');
    leftCanvas.width = w;
    leftCanvas.height = h;
    const lCtx = leftCanvas.getContext('2d');

    const rightCanvas = document.createElement('canvas');
    rightCanvas.width = w;
    rightCanvas.height = h;
    const rCtx = rightCanvas.getContext('2d');

    lCtx.fillStyle = '#FFFFFF';
    rCtx.fillStyle = '#FFFFFF';

    const isSolid = (y, x) => y >= 0 && y < h && x >= 0 && x < w && rows[y][x] !== '.' && rows[y][x] !== 'k';

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = rows[y][x];
        if (!FUR_LIT_CHARS.has(ch)) continue;

        const openLeft = !isSolid(y, x - 1) || !isSolid(y, x - 2);
        const openTop = !isSolid(y - 1, x);
        if (openLeft || openTop) {
          lCtx.globalAlpha = (openTop && openLeft) ? 1.0 : openTop ? 0.82 : 0.7;
          lCtx.fillRect(x, y, 1, 1);
        }

        const openRight = !isSolid(y, x + 1);
        if (openRight && x > w * 0.48) {
          rCtx.globalAlpha = 0.82;
          rCtx.fillRect(x, y, 1, 1);
        }
      }
    }

    return { rimLeft: leftCanvas, rimRight: rightCanvas };
  }

  function tintMask(maskCanvas, color) {
    const t = document.createElement('canvas');
    t.width = maskCanvas.width;
    t.height = maskCanvas.height;
    const ctx = t.getContext('2d');
    ctx.drawImage(maskCanvas, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, t.width, t.height);
    return t;
  }

  function bakeClip(frames, palette, anchor, withLighting = false) {
    return {
      anchor,
      w: frames[0][0].length,
      h: frames[0].length,
      frames: frames.map((rows) => bakeCanvas(rows, palette)),
      masks: withLighting ? frames.map((rows) => bakeRimMasks(rows)) : null,
      tintCache: withLighting ? new Map() : null,
    };
  }

  let cache = null;

  function getSprites() {
    if (cache) return cache;
    const sit0 = normalizeGrid(makeSitFrame({ breath: 0, tailShift: 0 }), 34, 34);
    const sit1 = normalizeGrid(makeSitFrame({ breath: 1, tailShift: 0 }), 34, 34);
    const sitBlink = normalizeGrid(makeSitFrame({ breath: 0, blink: true, tailShift: 1 }), 34, 34);
    const sitWag = normalizeGrid(makeSitFrame({ breath: 0, tailShift: 1 }), 34, 34);

    const purr0 = normalizeGrid(makeSitFrame({ breath: 0, purr: true, tailShift: 0 }), 34, 34);
    const purr1 = normalizeGrid(makeSitFrame({ breath: 1, purr: true, tailShift: 1 }), 34, 34);

    const meow0 = normalizeGrid(makeSitFrame({ breath: 0, meow: true, tailShift: 1 }), 34, 34);
    const meow1 = normalizeGrid(makeSitFrame({ breath: 0, tailShift: 0 }), 34, 34);

    const loaf0 = normalizeGrid(makeLoafFrame({ breath: 0 }), 32, 22);
    const loaf1 = normalizeGrid(makeLoafFrame({ breath: 1 }), 32, 22);

    const walkFrames = [0, 1, 2, 3].map((p) => normalizeGrid(makeWalkFrame(p), 34, 28));

    const fx = {};
    Object.entries(FX_SPECS).forEach(([key, spec]) => {
      fx[key] = bakeCanvas(normalizeGrid(spec.rows, spec.w, spec.h), spec.palette);
    });

    cache = {
      cat: {
        idle_sit: bakeClip([sit0, sit0, sit1, sitWag, sitBlink, sit0], CAT_PALETTE, [17, 33], true),
        purr: bakeClip([purr0, purr1], CAT_PALETTE, [17, 33], true),
        meow: bakeClip([meow0, meow1], CAT_PALETTE, [17, 33], true),
        loaf_nap: bakeClip([loaf0, loaf1], CAT_PALETTE, [16, 21], true),
        walk: bakeClip(walkFrames, CAT_PALETTE, [17, 27], true),
      },
      fx,
      palette: CAT_PALETTE,
    };
    return cache;
  }

  function getTintedMask(clip, frameIdx, side, color) {
    const key = `${frameIdx}:${side}:${color}`;
    let cached = clip.tintCache.get(key);
    if (!cached) {
      cached = tintMask(clip.masks[frameIdx][side], color);
      clip.tintCache.set(key, cached);
    }
    return cached;
  }

  function drawClipFrame(ctx, clip, frameIdx, anchorX, anchorY, { scale = 1, flipX = false } = {}) {
    const idx = frameIdx % clip.frames.length;
    const img = clip.frames[idx];
    const dw = Math.round(clip.w * scale);
    const dh = Math.round(clip.h * scale);
    const ox = Math.round(clip.anchor[0] * scale);
    const oy = Math.round(clip.anchor[1] * scale);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (flipX) {
      ctx.translate(Math.round(anchorX), Math.round(anchorY - oy));
      ctx.scale(-1, 1);
      ctx.drawImage(img, -ox, 0, dw, dh);
    } else {
      ctx.drawImage(img, Math.round(anchorX - ox), Math.round(anchorY - oy), dw, dh);
    }
    ctx.restore();
  }

  function drawLitClipFrame(ctx, clip, frameIdx, anchorX, anchorY, opts = {}) {
    const {
      scale = 1,
      flipX = false,
      sunColor = '#FFF5CC',
      sunAlpha = 0,
      warmColor = '#FFD18A',
      warmAlpha = 0,
    } = opts;

    const idx = frameIdx % clip.frames.length;
    const dw = Math.round(clip.w * scale);
    const dh = Math.round(clip.h * scale);
    const ox = Math.round(clip.anchor[0] * scale);
    const oy = Math.round(clip.anchor[1] * scale);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (flipX) {
      ctx.translate(Math.round(anchorX), Math.round(anchorY - oy));
      ctx.scale(-1, 1);
      ctx.drawImage(clip.frames[idx], -ox, 0, dw, dh);
      if (clip.masks && sunAlpha > 0.02) {
        ctx.globalAlpha = Math.min(0.72, sunAlpha);
        ctx.drawImage(getTintedMask(clip, idx, 'rimRight', sunColor), -ox, 0, dw, dh);
      }
      if (clip.masks && warmAlpha > 0.02) {
        ctx.globalAlpha = Math.min(0.55, warmAlpha);
        ctx.drawImage(getTintedMask(clip, idx, 'rimLeft', warmColor), -ox, 0, dw, dh);
      }
    } else {
      const dx = Math.round(anchorX - ox);
      const dy = Math.round(anchorY - oy);
      ctx.drawImage(clip.frames[idx], dx, dy, dw, dh);
      if (clip.masks && sunAlpha > 0.02) {
        ctx.globalAlpha = Math.min(0.72, sunAlpha);
        ctx.drawImage(getTintedMask(clip, idx, 'rimLeft', sunColor), dx, dy, dw, dh);
      }
      if (clip.masks && warmAlpha > 0.02) {
        ctx.globalAlpha = Math.min(0.55, warmAlpha);
        ctx.drawImage(getTintedMask(clip, idx, 'rimRight', warmColor), dx, dy, dw, dh);
      }
    }
    ctx.restore();
  }

  window.PixelSprites = {
    getSprites,
    drawClipFrame,
    drawLitClipFrame,
    CAT_PALETTE,
  };
})();
