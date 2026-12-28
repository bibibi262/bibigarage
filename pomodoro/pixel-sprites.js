/*
 * pixel-sprites.js
 * 32-bit Japanese Pixel-Art Sprite Library inspired by agent-sprite-forge
 * (codeart2d / PixelSpec v1: palette + rows + shared anchor + crisp nearest scaling).
 * Code-drawn, no image model used.
 *
 * Redesign highlights:
 * - Slimmer, graceful British Shorthair silhouette (narrower cheeks, slender waist & paws)
 * - Strictly ONE unified grey fur color family (no white chest, no white paws, no pink ears)
 * - Auto-generated directional rim-light masks (rimLeft / rimRight) so live window sunlight
 *   and warm cabin lamp light dynamically illuminate the cat's body pixel-by-pixel!
 */
(() => {
  'use strict';

  const CAT_PALETTE = {
    '.': null,
    // Single unified cool grey fur family (only subtle volumetric shading steps)
    k: '#232833', // crisp deep slate outline
    s: '#464E5C', // deep shadow / far legs (>=2 shades darker for gait clarity)
    m: '#5B6473', // mid shadow fur
    b: '#707A8A', // unified main grey fur (whole body)
    l: '#818C9E', // restrained top-lit sheen (still purely grey, never white)
    e: '#545C6B', // subtle dark grey inner ear
    // Iconic amber-copper eyes
    g: '#B86B14', // dark amber outer rim
    y: '#E8A328', // bright amber iris
    u: '#FFD266', // lower golden rim highlight
    q: '#191A22', // deep round pupil
    w: '#FFFFFF', // crisp 1px eye sparkle
    // Nose, subtle purr warmth / meow tongue, fine grey whiskers
    n: '#2C313B',
    r: '#D88292',
    f: '#9BA5B5',
  };

  // Characters eligible to receive dynamic rim/top scene lighting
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

  // Slim, graceful front-view pure grey cat sitting (28x28, anchor [14, 27])
  function makeSitFrame({ blink = false, breath = 0, tailShift = 0, purr = false, meow = false, purrTremble = 0 } = {}) {
    const W = 28;
    const H = 28;
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const set = (y, x, ch) => {
      if (y >= 0 && y < H && x >= 0 && x < W) g[y][x] = ch;
    };
    const sym = (y, x, ch) => {
      set(y, x, ch);
      set(y, W - 1 - x, ch);
    };

    const by = breath;

    // --- Slender curving grey tail on the right ---
    const tx = 19 + tailShift;
    const tailPts = [
      [24, tx - 1, 'm'], [24, tx, 'b'],
      [23, tx, 'm'],     [23, tx + 1, 'b'],
      [22, tx + 1, 'b'], [22, tx + 2, 'l'],
      [21, tx + 2, 'b'], [21, tx + 3, 'l'],
      [20, tx + 3, 'b'],
      [19, tx + 2, 'l'], [19, tx + 3, 'b'],
      [18, tx + 2, 'b'],
      [17, tx + 2, 'l'],
    ];
    tailPts.forEach(([y, x, ch]) => set(y, x, ch));

    // --- Slimmer sitting body (narrow waist tapering neatly up to neck) ---
    // Rows 15+by..25
    const bodyHalfByRow = {
      15: 4,
      16: 4,
      17: 5,
      18: 5,
      19: 5,
      20: 5,
      21: 6,
      22: 6,
      23: 5,
      24: 5,
      25: 5,
    };
    for (let ry = 15; ry <= 25; ry++) {
      const y = ry + (ry <= 18 ? by : 0);
      const half = bodyHalfByRow[ry] || 5;
      for (let dx = 0; dx < half; dx++) {
        let ch = 'b';
        if (dx === half - 1) ch = 'm';
        if (ry >= 24) ch = 's';
        // Subtle front/left sheen (pure grey, zero white chest!)
        if (ry >= 16 && ry <= 21 && dx <= 1) ch = 'b';
        sym(y, 13 - dx, ch);
      }
      // Left-side subtle directional lighting toward window
      if (ry >= 16 && ry <= 22) set(y, 13 - (half - 1), 'l');
    }

    // Slender front legs seam & dainty grey paws (rows 20..25)
    for (let y = 20; y <= 24; y++) {
      set(y, 13, 'm');
      set(y, 14, 'm');
    }
    sym(25, 11, 'b'); sym(25, 12, 'b'); sym(25, 13, 'm');
    set(25, 10, 'm'); set(25, 17, 's');
    // Tiny toe separation tick
    set(25, 12, 's'); set(25, 15, 's');

    // --- Slim elegant head (narrower cheeks, neat pointed ears) ---
    const headXShift = purrTremble;
    const earTop = 2 + by;
    const hSet = (y, x, ch) => set(y, x + headXShift, ch);
    const hSym = (y, x, ch) => {
      hSet(y, x, ch);
      hSet(y, W - 1 - x, ch);
    };

    // Pointed ears with subtle dark grey inner ear
    hSym(earTop, 8, 'b');
    hSym(earTop + 1, 7, 'b'); hSym(earTop + 1, 8, 'e'); hSym(earTop + 1, 9, 'b');
    hSym(earTop + 2, 7, 'b'); hSym(earTop + 2, 8, 'e'); hSym(earTop + 2, 9, 'e'); hSym(earTop + 2, 10, 'b');
    hSym(earTop + 3, 7, 'm'); hSym(earTop + 3, 8, 'e'); hSym(earTop + 3, 9, 'b'); hSym(earTop + 3, 10, 'b');

    // Head rows (narrower & more refined than before!)
    const headHalf = [
      [5, 6],
      [6, 7],
      [7, 7],
      [8, 8],
      [9, 8],
      [10, 8],
      [11, 8],
      [12, 7],
      [13, 6],
      [14, 5],
    ];
    headHalf.forEach(([ry, half]) => {
      const y = ry + by;
      for (let dx = 0; dx < half; dx++) {
        let ch = 'b';
        // Subtle top-left window lighting purely inside grey family
        if (ry <= 7 && dx <= 3) ch = 'l';
        if (ry >= 13 && dx >= 3) ch = 'm';
        hSym(y, 13 - dx, ch);
      }
      // Faint left-side light edge
      if (ry >= 7 && ry <= 11) hSet(y, 13 - (half - 1), 'l');
      // Soft right-side core shadow
      if (ry >= 8 && ry <= 13) hSet(y, 14 + (half - 1), 'm');
    });

    // Eyes (rows 9+by..11+by)
    if (purr) {
      // Cozy smiling squinted eyes ^ ^
      hSym(10 + by, 8, 'k');
      hSym(9 + by, 9, 'k');
      hSym(9 + by, 10, 'k');
      hSym(10 + by, 11, 'k');
      // Tiny soft rosy blush on cheeks
      hSym(11 + by, 8, 'r');
    } else if (blink) {
      hSym(10 + by, 8, 'k');
      hSym(10 + by, 9, 'k');
      hSym(10 + by, 10, 'k');
      hSym(10 + by, 11, 'k');
    } else {
      const drawEye = (x0) => {
        hSet(9 + by, x0, 'g');
        hSet(9 + by, x0 + 1, 'w');
        hSet(9 + by, x0 + 2, 'q');
        hSet(9 + by, x0 + 3, 'g');

        hSet(10 + by, x0, 'y');
        hSet(10 + by, x0 + 1, 'q');
        hSet(10 + by, x0 + 2, 'q');
        hSet(10 + by, x0 + 3, 'y');

        hSet(11 + by, x0, 'g');
        hSet(11 + by, x0 + 1, 'u');
        hSet(11 + by, x0 + 2, 'u');
        hSet(11 + by, x0 + 3, 'g');
      };
      drawEye(8);
      drawEye(16);
    }

    // Small charcoal nose
    hSet(12 + by, 13, 'n');
    hSet(12 + by, 14, 'n');

    // Mouth
    if (meow) {
      hSet(13 + by, 13, 'r');
      hSet(13 + by, 14, 'r');
      hSet(14 + by, 13, 'k');
      hSet(14 + by, 14, 'k');
    } else {
      hSym(13 + by, 13, 'k');
      hSym(13 + by, 12, 'm');
    }

    applyOutline(g, H, W);

    // Fine single-grey whiskers (subtle & graceful)
    hSym(11 + by, 3, 'f'); hSym(11 + by, 4, 'f');
    hSym(13 + by, 3, 'f'); hSym(13 + by, 4, 'f');

    return g.map((r) => r.join(''));
  }

  // Slimmer, peaceful monochrome grey loaf/nap pose (28x18, anchor [14, 17])
  function makeLoafFrame({ breath = 0 } = {}) {
    const W = 28;
    const H = 18;
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const set = (y, x, ch) => {
      if (y >= 0 && y < H && x >= 0 && x < W) g[y][x] = ch;
    };

    const by = breath;

    // Slender tucked body
    for (let y = 9; y <= 15; y++) {
      const lx = y === 9 ? 7 : y >= 15 ? 5 : 4;
      const rx = y === 9 ? 22 : y >= 15 ? 23 : 24;
      for (let x = lx; x <= rx; x++) {
        let ch = 'b';
        if (y <= 10 + by && x >= 11 && x <= 21) ch = 'l';
        if (y >= 14) ch = 's';
        if (x >= 22) ch = 'm';
        set(y, x, ch);
      }
    }
    if (breath === 0) {
      for (let x = 13; x <= 21; x++) set(8, x, x <= 19 ? 'l' : 'b');
    }

    // Slender wrapped tail
    for (let x = 19; x <= 24; x++) set(14, x, 'm');
    set(13, 24, 'b'); set(12, 24, 'b'); set(11, 23, 'l');

    // Neat grey tucked paws (no white!)
    set(15, 6, 'b'); set(15, 7, 'b'); set(15, 8, 'm');
    set(15, 11, 'b'); set(15, 12, 'b'); set(15, 13, 'm');

    // Slim head resting forward-left
    set(3 + by, 5, 'b'); set(3 + by, 11, 'b');
    set(4 + by, 4, 'b'); set(4 + by, 5, 'e'); set(4 + by, 6, 'b');
    set(4 + by, 10, 'b'); set(4 + by, 11, 'e'); set(4 + by, 12, 'b');
    for (let y = 5 + by; y <= 12 + by; y++) {
      const lx = y <= 6 + by || y >= 12 + by ? 4 : 3;
      const rx = y <= 6 + by || y >= 12 + by ? 12 : 13;
      for (let x = lx; x <= rx; x++) {
        let ch = 'b';
        if (y <= 7 + by && x >= 5 && x <= 10) ch = 'l';
        if (y >= 11 + by) ch = 'm';
        set(y, x, ch);
      }
    }

    // Sleeping closed eyes
    set(9 + by, 5, 'k'); set(9 + by, 6, 'k');
    set(9 + by, 10, 'k'); set(9 + by, 11, 'k');
    set(10 + by, 8, 'n');
    set(11 + by, 7, 'k'); set(11 + by, 8, 'k');

    applyOutline(g, H, W);

    set(10 + by, 1, 'f'); set(10 + by, 2, 'f');
    set(11 + by, 1, 'f'); set(11 + by, 2, 'f');

    return g.map((r) => r.join(''));
  }

  // Slender side-view walking cat facing RIGHT (32x24, anchor [16, 23])
  // Strictly monochrome grey; far legs are 2 shades darker ('s') for crisp stride readability
  function makeWalkFrame(phase) {
    const W = 32;
    const H = 24;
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
      { fn: 19, bn: 10, ff: 16, bf: 13, fnLift: 0, bnLift: 0, ffLift: 1, bfLift: 1 },
      { fn: 17, bn: 12, ff: 18, bf: 11, fnLift: 0, bnLift: 1, ffLift: 0, bfLift: 0 },
      { fn: 15, bn: 13, ff: 20, bf: 9,  fnLift: 1, bnLift: 0, ffLift: 0, bfLift: 0 },
      { fn: 18, bn: 11, ff: 16, bf: 12, fnLift: 0, bnLift: 0, ffLift: 1, bfLift: 0 },
    ][phase];

    // --- Far legs (slender, dark grey shadow 's') ---
    fillRect(strides.bf, 15 + bob, strides.bf + 1, 21 - strides.bfLift, 's');
    set(21 - strides.bfLift, strides.bf + 2, 's');
    fillRect(strides.ff, 15 + bob, strides.ff + 1, 21 - strides.ffLift, 's');
    set(21 - strides.ffLift, strides.ff + 2, 's');

    // --- Slender raised tail ---
    const tailPts = [
      [12 + bob, 8, 'b'], [11 + bob, 7, 'b'], [10 + bob, 6, 'l'],
      [9 + bob + tailWag, 5, 'b'], [8 + bob + tailWag, 4, 'l'],
      [7 + bob + tailWag, 4, 'b'], [6 + bob + tailWag, 5, 'l'],
      [12 + bob, 7, 'm'], [11 + bob, 6, 'm'], [10 + bob, 5, 'm'],
    ];
    tailPts.forEach(([y, x, ch]) => set(y, x, ch));

    // --- Lean graceful torso (narrower vertically: rows 11+bob..15+bob) ---
    for (let y = 11 + bob; y <= 15 + bob; y++) {
      const lx = y === 11 + bob || y === 15 + bob ? 10 : 8;
      const rx = y === 11 + bob || y === 15 + bob ? 20 : 21;
      for (let x = lx; x <= rx; x++) {
        let ch = 'b';
        if (y <= 12 + bob && x >= 11 && x <= 19) ch = 'l';
        if (y === 15 + bob) ch = 'm';
        set(y, x, ch);
      }
    }

    // --- Near legs (slender, main grey 'b' — NO white paws!) ---
    fillRect(strides.bn, 15 + bob, strides.bn + 1, 21 - strides.bnLift, 'b');
    set(21 - strides.bnLift, strides.bn + 2, 'b');
    set(15 + bob, strides.bn, 'l');

    fillRect(strides.fn, 15 + bob, strides.fn + 1, 21 - strides.fnLift, 'b');
    set(21 - strides.fnLift, strides.fn + 2, 'b');
    set(15 + bob, strides.fn, 'l');

    // --- Slim profile head facing RIGHT ---
    set(2 + bob, 24, 'm');
    set(3 + bob, 23, 'm'); set(3 + bob, 24, 'e');
    set(2 + bob, 20, 'b');
    set(3 + bob, 19, 'b'); set(3 + bob, 20, 'e'); set(3 + bob, 21, 'b');
    set(4 + bob, 19, 'b'); set(4 + bob, 20, 'e'); set(4 + bob, 21, 'l');

    for (let y = 5 + bob; y <= 11 + bob; y++) {
      const lx = y === 5 + bob || y === 11 + bob ? 20 : 18;
      const rx = y === 5 + bob || y === 11 + bob ? 26 : 27;
      for (let x = lx; x <= rx; x++) {
        let ch = 'b';
        if (y <= 6 + bob && x >= 20 && x <= 25) ch = 'l';
        if (y === 11 + bob) ch = 'm';
        set(y, x, ch);
      }
    }

    // Amber-copper eye in side profile
    set(7 + bob, 23, 'w'); set(7 + bob, 24, 'q'); set(7 + bob, 25, 'g');
    set(8 + bob, 23, 'y'); set(8 + bob, 24, 'q'); set(8 + bob, 25, 'y');
    set(9 + bob, 23, 'g'); set(9 + bob, 24, 'u'); set(9 + bob, 25, 'g');

    // Nose & tiny mouth
    set(9 + bob, 27, 'n');
    set(10 + bob, 26, 'k');

    applyOutline(g, H, W);

    // Subtle grey whiskers
    set(9 + bob, 29, 'f'); set(9 + bob, 30, 'f');
    set(11 + bob, 29, 'f'); set(11 + bob, 30, 'f');

    return g.map((r) => r.join(''));
  }

  // FX / Props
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

  /**
   * Build pixel-exact directional rim/key light masks for a sprite frame.
   * Only fur pixels (b/l/m) are eligible so eyes, nose, outline remain razor-clean!
   */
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

        // Top / Left window sunlight rim (plus forehead/crown wash for dramatic 32-bit bounce)
        const openLeft = !isSolid(y, x - 1) || !isSolid(y, x - 2);
        const openTop = !isSolid(y - 1, x);
        if (openLeft || openTop) {
          lCtx.globalAlpha = (openTop && openLeft) ? 1.0 : openTop ? 0.85 : 0.72;
          lCtx.fillRect(x, y, 1, 1);
        }

        // Right-side warm interior lamp bounce rim
        const openRight = !isSolid(y, x + 1);
        if (openRight && x > w * 0.48) {
          rCtx.globalAlpha = 0.85;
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
    const sit0 = normalizeGrid(makeSitFrame({ breath: 0, tailShift: 0 }), 28, 28);
    const sit1 = normalizeGrid(makeSitFrame({ breath: 1, tailShift: 0 }), 28, 28);
    const sitBlink = normalizeGrid(makeSitFrame({ breath: 0, blink: true, tailShift: 1 }), 28, 28);
    const sitWag = normalizeGrid(makeSitFrame({ breath: 0, tailShift: 1 }), 28, 28);

    const purr0 = normalizeGrid(makeSitFrame({ breath: 0, purr: true, tailShift: 0, purrTremble: 0 }), 28, 28);
    const purr1 = normalizeGrid(makeSitFrame({ breath: 1, purr: true, tailShift: 1, purrTremble: 0 }), 28, 28);

    const meow0 = normalizeGrid(makeSitFrame({ breath: 0, meow: true, tailShift: 1 }), 28, 28);
    const meow1 = normalizeGrid(makeSitFrame({ breath: 0, tailShift: 0 }), 28, 28);

    const loaf0 = normalizeGrid(makeLoafFrame({ breath: 0 }), 28, 18);
    const loaf1 = normalizeGrid(makeLoafFrame({ breath: 1 }), 28, 18);

    const walkFrames = [0, 1, 2, 3].map((p) => normalizeGrid(makeWalkFrame(p), 32, 24));

    const fx = {};
    Object.entries(FX_SPECS).forEach(([key, spec]) => {
      fx[key] = bakeCanvas(normalizeGrid(spec.rows, spec.w, spec.h), spec.palette);
    });

    cache = {
      cat: {
        idle_sit: bakeClip([sit0, sit0, sit1, sitWag, sitBlink, sit0], CAT_PALETTE, [14, 27], true),
        purr: bakeClip([purr0, purr1], CAT_PALETTE, [14, 27], true),
        meow: bakeClip([meow0, meow1], CAT_PALETTE, [14, 27], true),
        loaf_nap: bakeClip([loaf0, loaf1], CAT_PALETTE, [14, 17], true),
        walk: bakeClip(walkFrames, CAT_PALETTE, [16, 23], true),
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

  /**
   * Draw sprite frame PLUS live directional window sunlight and warm cabin lamp rim highlights.
   * Rim sides stay world-space accurate even when flipX is true!
   */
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
        // World-left sunlight maps to sprite-right rim when flipped horizontally
        ctx.globalAlpha = Math.min(0.75, sunAlpha);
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
        ctx.globalAlpha = Math.min(0.75, sunAlpha);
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
