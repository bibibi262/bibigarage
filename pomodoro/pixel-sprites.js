/*
 * pixel-sprites.js
 * 32-bit Japanese Pixel-Art Sprite Library inspired by agent-sprite-forge
 * (codeart2d / PixelSpec v1: palette + rows + shared bottom-center anchor + crisp nearest scaling).
 * Code-drawn, no image model used.
 *
 * Cat design matches the owner's British Shorthair blue cat:
 * - plush blue-grey fur ramp (#3D4659 -> #566278 -> #728099 -> #92A0B8 -> #B3C0D4)
 * - round plump cheeks, pointed outward-set ears with soft rosy-grey inner ears
 * - big round amber-copper eyes with dark pupils and crisp 1px white sparkle
 * - dark charcoal nose & delicate pale whiskers
 */
(() => {
  'use strict';

  const CAT_PALETTE = {
    '.': null,
    // Hue-shifted deep indigo outline & plush British Shorthair blue-grey fur ramp
    k: '#222836', // outline (deep indigo-charcoal, never harsh pure black)
    s: '#3D4659', // deep shadow fur (also used for far legs >=2 shades darker)
    m: '#566278', // mid shadow fur
    b: '#728099', // main blue-grey fur
    l: '#92A0B8', // lit top/cheek fur
    h: '#B3C0D4', // plush muzzle / chin / chest fluff highlight
    // Inner ears
    e: '#8F8391',
    p: '#AD9EAD',
    // Amber-copper eyes
    g: '#B86B14', // dark amber outer rim
    y: '#E8A328', // bright amber iris
    u: '#FFD266', // lower golden highlight
    q: '#191A22', // deep round pupil
    w: '#FFFFFF', // 1px sparkle catchlight
    // Nose, mouth, blush, whiskers
    n: '#2E3340', // dark charcoal nose
    r: '#E58FA0', // gentle happy cheek blush / tiny tongue
    f: '#E8F1FC', // crisp pale whiskers
  };

  const FX_PALETTE = {
    '.': null,
    k: '#222836',
    p: '#FF6B8A',
    r: '#E0486B',
    w: '#FFFFFF',
    b: '#4DA6FF',
    d: '#1B76FF',
    y: '#FFD24D',
    o: '#E89B22',
    s: '#B8C4D9',
    t: '#6E7F9C',
    c: '#E8F4FF',
  };

  // Validate rows width helper & auto-pad to target width
  function normalizeGrid(rows, width, height) {
    const out = [];
    for (let y = 0; y < height; y++) {
      const r = rows[y] || '';
      out.push(r.padEnd(width, '.').slice(0, width));
    }
    return out;
  }

  // Symmetrical front-view British Shorthair blue cat sitting (30x28)
  function makeSitFrame({ blink = false, breath = 0, tailShift = 0, happy = false, meow = false } = {}) {
    const W = 30;
    const H = 28;
    const g = Array.from({ length: H }, () => Array(W).fill('.'));

    const set = (y, x, ch) => {
      if (y >= 0 && y < H && x >= 0 && x < W) g[y][x] = ch;
    };
    const sym = (y, x, ch) => {
      set(y, x, ch);
      set(y, W - 1 - x, ch);
    };
    const rectSym = (x0, y0, x1, y1, ch) => {
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) sym(y, x, ch);
      }
    };

    const by = breath; // 0 or 1px subtle breathing shift on head/shoulders

    // --- Plush fluffy tail curling gently behind on the right ---
    const tx = 22 + tailShift;
    const tailPts = [
      [23, tx - 1, 'm'], [23, tx, 'b'], [23, tx + 1, 'b'],
      [22, tx, 'm'],     [22, tx + 1, 'b'], [22, tx + 2, 'l'],
      [21, tx + 1, 'b'], [21, tx + 2, 'l'], [21, tx + 3, 'b'],
      [20, tx + 2, 'b'], [20, tx + 3, 'l'],
      [19, tx + 2, 'l'], [19, tx + 3, 'b'],
      [18, tx + 2, 'b'],
    ];
    tailPts.forEach(([y, x, ch]) => set(y, x, ch));

    // --- Sitting plump body (rows 15+by..25) ---
    for (let y = 15 + by; y <= 25; y++) {
      const halfSpan = y <= 17 + by ? 6 : y <= 22 ? 7 : 6;
      for (let dx = 0; dx <= halfSpan; dx++) {
        let ch = 'b';
        if (dx === halfSpan) ch = 'm';
        if (y >= 24) ch = 's';
        if (y >= 22 && dx >= 5) ch = 's';
        if (y <= 19 + by && dx <= 2) ch = 'h'; // soft plush chest bib
        if (y === 20 + by && dx <= 1) ch = 'h';
        if (y <= 18 + by && dx === 3) ch = 'l';
        sym(y, 14 - dx, ch);
      }
    }

    // Little front paws seated neatly (rows 23..25)
    sym(23, 12, 'l'); sym(23, 13, 'h'); sym(23, 14, 'm');
    sym(24, 11, 'b'); sym(24, 12, 'h'); sym(24, 13, 'h'); sym(24, 14, 's');
    sym(25, 11, 'm'); sym(25, 12, 'l'); sym(25, 13, 'l'); sym(25, 14, 's');

    // --- Round plush British Shorthair head (rows 3+by..16+by) ---
    // Ears
    const earTop = 2 + by;
    // Left/Right pointed ears with soft rosy-grey inside
    sym(earTop, 8, 'l');
    sym(earTop + 1, 7, 'b'); sym(earTop + 1, 8, 'e'); sym(earTop + 1, 9, 'b');
    sym(earTop + 2, 7, 'b'); sym(earTop + 2, 8, 'p'); sym(earTop + 2, 9, 'e'); sym(earTop + 2, 10, 'b');
    sym(earTop + 3, 7, 'm'); sym(earTop + 3, 8, 'p'); sym(earTop + 3, 9, 'p'); sym(earTop + 3, 10, 'b'); sym(earTop + 3, 11, 'l');

    // Crown & plump cheeks
    const headRows = [
      [5, 8], [6, 9], [7, 9], [8, 10], [9, 10], [10, 11],
      [11, 11], [12, 11], [13, 10], [14, 9], [15, 7]
    ];
    headRows.forEach(([ry, half]) => {
      const y = ry + by;
      for (let x = 14 - (half - 1); x <= 14; x++) {
        let ch = 'b';
        if (ry <= 9 && x >= 11) ch = 'l';
        if (ry >= 10 && ry <= 12 && x <= 7) ch = 'l'; // plump cheek highlight
        if (ry >= 13 && x <= 8) ch = 'm';
        if (ry === 15) ch = 'm';
        sym(y, x, ch);
      }
    });

    // Subtle classic British blue forehead lighting
    sym(6 + by, 13, 'b');
    sym(7 + by, 12, 'l');
    sym(7 + by, 14, 'l');

    // Soft silver-grey plush muzzle
    rectSym(12, 12 + by, 14, 14 + by, 'h');
    sym(13 + by, 11, 'h');
    sym(14 + by, 13, 'h');

    // Eyes (rows 9+by..11+by)
    if (happy) {
      // Adorable ^ ^ smiling eyes
      sym(10 + by, 9, 'k');
      sym(9 + by, 10, 'k');
      sym(9 + by, 11, 'k');
      sym(10 + by, 12, 'k');
      // Soft pink cheek blush
      sym(12 + by, 8, 'r');
      sym(12 + by, 9, 'r');
    } else if (blink) {
      // Calm gentle blinking horizontal lines
      sym(10 + by, 9, 'k');
      sym(10 + by, 10, 'k');
      sym(10 + by, 11, 'k');
      sym(10 + by, 12, 'k');
    } else {
      // Big round iconic amber-copper eyes with dark pupil & top-left 1px white sparkle!
      const drawEye = (x0) => {
        set(9 + by, x0 + 0, 'g');
        set(9 + by, x0 + 1, 'w');
        set(9 + by, x0 + 2, 'q');
        set(9 + by, x0 + 3, 'g');

        set(10 + by, x0 + 0, 'y');
        set(10 + by, x0 + 1, 'q');
        set(10 + by, x0 + 2, 'q');
        set(10 + by, x0 + 3, 'y');

        set(11 + by, x0 + 0, 'g');
        set(11 + by, x0 + 1, 'u');
        set(11 + by, x0 + 2, 'u');
        set(11 + by, x0 + 3, 'g');
      };
      drawEye(9);
      drawEye(17);
    }

    // Charcoal inverted-triangle nose
    sym(12 + by, 14, 'n');
    set(12 + by, 13, 'n');
    set(12 + by, 16, 'n');

    // Mouth
    if (meow) {
      // Cute open "meow!" mouth with tiny rosy tongue
      set(13 + by, 14, 'k'); set(13 + by, 15, 'k');
      set(14 + by, 14, 'r'); set(14 + by, 15, 'r');
      set(15 + by, 14, 'k'); set(15 + by, 15, 'k');
      sym(12 + by, 8, 'r'); // excited rosy cheeks
    } else {
      sym(13 + by, 14, 'k');
      sym(14 + by, 13, 'k');
    }

    // Crisp outer 4-connected outline (added BEFORE whiskers so whiskers float cleanly)
    const copy = g.map((r) => r.slice());
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (copy[y][x] !== '.') continue;
        const n4 = [
          [y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1],
        ];
        if (n4.some(([ny, nx]) => ny >= 0 && ny < H && nx >= 0 && nx < W && copy[ny][nx] !== '.')) {
          g[y][x] = 'k';
        }
      }
    }

    // Delicate pale whiskers extending slightly outward
    sym(11 + by, 2, 'f'); sym(11 + by, 3, 'f');
    sym(13 + by, 2, 'f'); sym(13 + by, 3, 'f');

    return g.map((r) => r.join(''));
  }

  // Cozy loaf / nap pose (32x20) inspired by the photo of the cat loafing on the plaid blanket
  function makeLoafFrame({ breath = 0 } = {}) {
    const W = 32;
    const H = 20;
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const set = (y, x, ch) => {
      if (y >= 0 && y < H && x >= 0 && x < W) g[y][x] = ch;
    };

    const by = breath;

    // Rounded fluffy loaf body (rows 8..17)
    for (let y = 9; y <= 17; y++) {
      const startX = y <= 10 ? 7 : y >= 16 ? 5 : 4;
      const endX = y <= 10 ? 25 : y >= 16 ? 27 : 28;
      for (let x = startX; x <= endX; x++) {
        let ch = 'b';
        if (y <= 11 + by && x >= 11 && x <= 23) ch = 'l';
        if (y >= 16) ch = 's';
        if (x >= 26) ch = 'm';
        if (y === 14 && x >= 19 && x <= 24) ch = 'm';
        set(y, x, ch);
      }
    }
    // Slight back breath lift
    if (breath === 0) {
      for (let x = 13; x <= 23; x++) set(8, x, x >= 15 && x <= 21 ? 'l' : 'b');
    }

    // Curled tail hugging the right flank
    for (let x = 23; x <= 28; x++) set(15, x, 'm');
    for (let x = 20; x <= 27; x++) set(16, x, 's');
    set(14, 27, 'b'); set(14, 28, 'm'); set(13, 27, 'l');

    // Cozy tucked front paws under chest
    set(16, 6, 'h'); set(16, 7, 'h'); set(16, 8, 'l');
    set(16, 11, 'h'); set(16, 12, 'h'); set(16, 13, 'l');
    set(17, 6, 'l'); set(17, 7, 'l'); set(17, 8, 'm');
    set(17, 11, 'l'); set(17, 12, 'l'); set(17, 13, 'm');

    // Head resting forward-left (rows 4+by..14+by, cols 4..16)
    // Ears
    set(3 + by, 5, 'b'); set(3 + by, 13, 'b');
    set(4 + by, 4, 'b'); set(4 + by, 5, 'e'); set(4 + by, 6, 'b');
    set(4 + by, 12, 'b'); set(4 + by, 13, 'e'); set(4 + by, 14, 'b');
    set(5 + by, 4, 'm'); set(5 + by, 5, 'p'); set(5 + by, 6, 'b');
    set(5 + by, 12, 'b'); set(5 + by, 13, 'p'); set(5 + by, 14, 'm');

    // Plump cheek & face
    for (let y = 6 + by; y <= 14 + by; y++) {
      const lx = y <= 7 + by || y >= 13 + by ? 4 : 3;
      const rx = y <= 7 + by || y >= 13 + by ? 15 : 16;
      for (let x = lx; x <= rx; x++) {
        let ch = 'b';
        if (y <= 8 + by && x >= 6 && x <= 13) ch = 'l';
        if (y >= 11 + by && x >= 6 && x <= 12) ch = 'h';
        if (y >= 13 + by) ch = 'm';
        set(y, x, ch);
      }
    }

    // Peaceful closed sleeping eyes
    set(10 + by, 5, 'k'); set(10 + by, 6, 'k'); set(10 + by, 7, 'k');
    set(10 + by, 11, 'k'); set(10 + by, 12, 'k'); set(10 + by, 13, 'k');

    // Nose & tiny serene smile
    set(11 + by, 9, 'n');
    set(12 + by, 8, 'k'); set(12 + by, 9, 'k'); set(12 + by, 10, 'k');

    // Outline pass
    const copy = g.map((r) => r.slice());
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (copy[y][x] !== '.') continue;
        const n4 = [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]];
        if (n4.some(([ny, nx]) => ny >= 0 && ny < H && nx >= 0 && nx < W && copy[ny][nx] !== '.')) {
          g[y][x] = 'k';
        }
      }
    }

    // Delicate whiskers
    set(11 + by, 1, 'f'); set(11 + by, 2, 'f');
    set(12 + by, 1, 'f'); set(12 + by, 2, 'f');

    return g.map((r) => r.join(''));
  }

  // Side-view walking cycle facing RIGHT (34x26), 4 frames
  // Far legs are 2 shades darker (s/m) vs near legs (b/l/h) for crisp stride readability!
  function makeWalkFrame(phase) {
    const W = 34;
    const H = 26;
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

    // Leg offsets [frontNearX, backNearX, frontFarX, backFarX, liftMask]
    const strides = [
      { fn: 20, bn: 10, ff: 17, bf: 13, fnLift: 0, bnLift: 0, ffLift: 1, bfLift: 1 },
      { fn: 18, bn: 12, ff: 19, bf: 11, fnLift: 0, bnLift: 1, ffLift: 0, bfLift: 0 },
      { fn: 16, bn: 14, ff: 21, bf: 9,  fnLift: 1, bnLift: 0, ffLift: 0, bfLift: 0 },
      { fn: 19, bn: 11, ff: 17, bf: 13, fnLift: 0, bnLift: 0, ffLift: 1, bfLift: 0 },
    ][phase];

    // --- Far legs (drawn behind body, strictly darker shades s/m) ---
    fillRect(strides.bf, 17 + bob, strides.bf + 2, 23 - strides.bfLift, 's');
    set(23 - strides.bfLift, strides.bf + 2, 'm');
    fillRect(strides.ff, 17 + bob, strides.ff + 2, 23 - strides.ffLift, 's');
    set(23 - strides.ffLift, strides.ff + 2, 'm');

    // --- Expressive raised fluffy tail ---
    const tailPts = [
      [13 + bob, 8, 'b'], [12 + bob, 7, 'b'], [11 + bob, 6, 'l'],
      [10 + bob + tailWag, 5, 'b'], [9 + bob + tailWag, 4, 'l'],
      [8 + bob + tailWag, 4, 'b'], [7 + bob + tailWag, 5, 'l'],
      [6 + bob + tailWag, 5, 'b'],
      [13 + bob, 7, 'm'], [12 + bob, 6, 'm'], [11 + bob, 5, 'm'],
      [10 + bob + tailWag, 4, 'm'], [9 + bob + tailWag, 3, 'm'],
    ];
    tailPts.forEach(([y, x, ch]) => set(y, x, ch));

    // --- Plump torso (rows 11+bob..18+bob, cols 8..22) ---
    for (let y = 11 + bob; y <= 18 + bob; y++) {
      const lx = y === 11 + bob || y === 18 + bob ? 10 : 8;
      const rx = y === 11 + bob || y === 18 + bob ? 21 : 22;
      for (let x = lx; x <= rx; x++) {
        let ch = 'b';
        if (y <= 13 + bob && x >= 11 && x <= 20) ch = 'l';
        if (y >= 17 + bob) ch = 'm';
        if (x >= 19 && y >= 13 + bob && y <= 16 + bob) ch = 'h'; // plush chest
        set(y, x, ch);
      }
    }

    // --- Near legs (brighter fur b/l + tiny pale paw tip h) ---
    fillRect(strides.bn, 17 + bob, strides.bn + 2, 22 - strides.bnLift, 'b');
    set(23 - strides.bnLift, strides.bn, 'b');
    set(23 - strides.bnLift, strides.bn + 1, 'l');
    set(23 - strides.bnLift, strides.bn + 2, 'h');

    fillRect(strides.fn, 17 + bob, strides.fn + 2, 22 - strides.fnLift, 'b');
    set(23 - strides.fnLift, strides.fn, 'b');
    set(23 - strides.fnLift, strides.fn + 1, 'l');
    set(23 - strides.fnLift, strides.fn + 2, 'h');

    // --- Head facing RIGHT (cols 18..29, rows 3+bob..13+bob) ---
    // Far ear (slightly darker)
    set(2 + bob, 25, 'm');
    set(3 + bob, 24, 'm'); set(3 + bob, 25, 'e'); set(3 + bob, 26, 'm');
    set(4 + bob, 24, 'm'); set(4 + bob, 25, 'e');

    // Near ear
    set(2 + bob, 20, 'b');
    set(3 + bob, 19, 'b'); set(3 + bob, 20, 'p'); set(3 + bob, 21, 'b');
    set(4 + bob, 19, 'b'); set(4 + bob, 20, 'p'); set(4 + bob, 21, 'l');

    // Round plump side-facing head
    for (let y = 5 + bob; y <= 13 + bob; y++) {
      const lx = y === 5 + bob || y === 13 + bob ? 20 : 18;
      const rx = y === 5 + bob || y === 13 + bob ? 28 : 29;
      for (let x = lx; x <= rx; x++) {
        let ch = 'b';
        if (y <= 7 + bob && x >= 21 && x <= 26) ch = 'l';
        if (y >= 10 + bob && x >= 25) ch = 'h'; // side muzzle pad
        if (y === 13 + bob) ch = 'm';
        set(y, x, ch);
      }
    }

    // Iconic round amber eye in side profile (cols 24..27, rows 8+bob..10+bob)
    set(8 + bob, 25, 'w'); set(8 + bob, 26, 'q'); set(8 + bob, 27, 'g');
    set(9 + bob, 25, 'y'); set(9 + bob, 26, 'q'); set(9 + bob, 27, 'y');
    set(10 + bob, 25, 'g'); set(10 + bob, 26, 'u'); set(10 + bob, 27, 'g');

    // Charcoal nose tip & cute tiny smile
    set(10 + bob, 29, 'n');
    set(11 + bob, 29, 'k');
    set(12 + bob, 28, 'k');

    // Outline pass
    const copy = g.map((r) => r.slice());
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (copy[y][x] !== '.') continue;
        const n4 = [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]];
        if (n4.some(([ny, nx]) => ny >= 0 && ny < H && nx >= 0 && nx < W && copy[ny][nx] !== '.')) {
          g[y][x] = 'k';
        }
      }
    }

    // Delicate forward whiskers
    set(10 + bob, 31, 'f'); set(10 + bob, 32, 'f');
    set(12 + bob, 31, 'f'); set(12 + bob, 32, 'f');

    return g.map((r) => r.join(''));
  }

  // Small crisp FX / Prop pixel specs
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

  function bakeClip(frames, palette, anchor) {
    return {
      anchor,
      w: frames[0][0].length,
      h: frames[0].length,
      frames: frames.map((rows) => bakeCanvas(rows, palette)),
    };
  }

  let cache = null;

  function getSprites() {
    if (cache) return cache;
    const sit0 = normalizeGrid(makeSitFrame({ breath: 0, tailShift: 0 }), 30, 28);
    const sit1 = normalizeGrid(makeSitFrame({ breath: 1, tailShift: 0 }), 30, 28);
    const sitBlink = normalizeGrid(makeSitFrame({ breath: 0, blink: true, tailShift: 1 }), 30, 28);
    const sitWag = normalizeGrid(makeSitFrame({ breath: 0, tailShift: 1 }), 30, 28);

    const happy0 = normalizeGrid(makeSitFrame({ breath: 0, happy: true, tailShift: 0 }), 30, 28);
    const happy1 = normalizeGrid(makeSitFrame({ breath: 1, happy: true, tailShift: 1 }), 30, 28);

    const meow0 = normalizeGrid(makeSitFrame({ breath: 0, meow: true, tailShift: 1 }), 30, 28);
    const meow1 = normalizeGrid(makeSitFrame({ breath: 0, tailShift: 0 }), 30, 28);

    const loaf0 = normalizeGrid(makeLoafFrame({ breath: 0 }), 32, 20);
    const loaf1 = normalizeGrid(makeLoafFrame({ breath: 1 }), 32, 20);

    const walkFrames = [0, 1, 2, 3].map((p) => normalizeGrid(makeWalkFrame(p), 34, 26));

    const fx = {};
    Object.entries(FX_SPECS).forEach(([key, spec]) => {
      fx[key] = bakeCanvas(normalizeGrid(spec.rows, spec.w, spec.h), spec.palette);
    });

    cache = {
      cat: {
        idle_sit: bakeClip([sit0, sit0, sit1, sitWag, sitBlink, sit0], CAT_PALETTE, [15, 27]),
        happy: bakeClip([happy0, happy1], CAT_PALETTE, [15, 27]),
        meow: bakeClip([meow0, meow1], CAT_PALETTE, [15, 27]),
        loaf_nap: bakeClip([loaf0, loaf1], CAT_PALETTE, [16, 19]),
        walk: bakeClip(walkFrames, CAT_PALETTE, [17, 25]),
      },
      fx,
      palette: CAT_PALETTE,
    };
    return cache;
  }

  function drawClipFrame(ctx, clip, frameIdx, anchorX, anchorY, { scale = 1, flipX = false } = {}) {
    const img = clip.frames[frameIdx % clip.frames.length];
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

  window.PixelSprites = {
    getSprites,
    drawClipFrame,
    CAT_PALETTE,
  };
})();
