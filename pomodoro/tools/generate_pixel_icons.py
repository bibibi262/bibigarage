#!/usr/bin/env python3
"""
Generate 32-bit Japanese pixel-art British Shorthair blue cat head icons
inspired by agent-sprite-forge (codeart2d / PixelSpec v1) design principles.
Pure Python standard library (zero external dependencies).
"""

import os
import struct
import zlib

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_DIR = os.path.join(REPO_ROOT, "assets")

# 32-bit Blue Cat Palette (matched to reference photos: plush blue-grey fur, amber-copper eyes)
PALETTE = {
    ".": None,
    # Fur ramp (hue-shifted deep indigo outline -> cool blue-grey highlights)
    "k": (0x22, 0x28, 0x36, 0xFF),  # deep indigo-charcoal outline
    "s": (0x3D, 0x46, 0x59, 0xFF),  # deep shadow fur
    "m": (0x56, 0x62, 0x78, 0xFF),  # mid shadow fur
    "b": (0x72, 0x80, 0x99, 0xFF),  # main blue-grey fur
    "l": (0x92, 0xA0, 0xB8, 0xFF),  # lit cheek/forehead fur
    "h": (0xB3, 0xC0, 0xD4, 0xFF),  # soft muzzle/chin plush highlight
    # Subtle soft muted rosy-grey inner ear
    "e": (0x8F, 0x83, 0x91, 0xFF),
    "p": (0xAD, 0x9E, 0xAD, 0xFF),
    # Amber-copper eyes (iconic feature from reference photos)
    "g": (0xB8, 0x6B, 0x14, 0xFF),  # outer dark copper-amber
    "y": (0xE8, 0xA3, 0x28, 0xFF),  # bright amber iris
    "u": (0xFF, 0xD2, 0x66, 0xFF),  # golden lower rim reflection
    "q": (0x19, 0x1A, 0x22, 0xFF),  # big round pupil
    "w": (0xFF, 0xFF, 0xFF, 0xFF),  # crisp 1px eye sparkle
    # Nose & whiskers
    "n": (0x2E, 0x33, 0x40, 0xFF),  # dark charcoal nose
    "f": (0xE8, 0xF1, 0xFC, 0xFF),  # delicate pale whiskers
    "c": (0xA4, 0x98, 0xAE, 0xFF),  # super subtle plush cheek warmth
}


def build_cat_grid():
    """
    Build a symmetrical 32x32 British Shorthair blue cat head pixel grid.
    Features:
    - Plump round cheeks & gentle forehead dome
    - Slightly outward-angled pointed ears with soft muted dusty-pink inner ears
    - Wide-set round amber-copper eyes with dark pupils & top-left 1px white sparkle
    - Cute dark charcoal inverted-triangle nose + sweet ω mouth
    - Delicate pale whiskers with breathing room inside the 32x32 frame
    """
    # Left half (16 cols) — mirrored to 32 cols for perfect symmetry
    left_half = [
        "................",  # 0
        "................",  # 1
        "................",  # 2
        "................",  # 3
        ".....kk.........",  # 4  ear tip
        "....kblk........",  # 5
        "....kbebk.......",  # 6
        "....kbpebk......",  # 7
        "....kbpebbk..kkk",  # 8  head crown rises gently
        "....kmppebkkklll",  # 9
        "....kmbpebblllll",  # 10
        "....kmbbbbblllbb",  # 11
        "....ksmbbbllllll",  # 12
        "....ksbbbbllllll",  # 13
        "...ksbbbbblbllll",  # 14  cheek widens smoothly
        "...kmbbbbbllllbb",  # 15
        "...kmbbbllkggkkb",  # 16  eye top rim
        "..ksmbbbllgqqykb",  # 17  eye mid (adjusted post-mirror)
        "..kbmbblllgqqykb",  # 18
        "..kllbblllgyuukb",  # 19  eye bottom golden rim
        "..kllbbllllkgglb",  # 20  subtle rosy cheek + muzzle start
        "..kllbbbllhhhlhn",  # 21  nose top (polished post-mirror)
        "...kmmbbblhhhhlh",  # 22  cheek rounds inward
        "...ksmbbbbhhhhhh",  # 23
        "....ksmbbbbhhhhl",  # 24
        ".....ksmbbbbbbhh",  # 25
        "......kssmmbbbbl",  # 26
        "........kkkssmmm",  # 27
        "...........kkkkk",  # 28
        "................",  # 29
        "................",  # 30
        "................",  # 31
    ]

    rows = []
    for y, left in enumerate(left_half):
        assert len(left) == 16, f"Row {y} len {len(left)}"
        rows.append(list(left + left[::-1]))

    def set_sym(y, x, ch):
        rows[y][x] = ch
        rows[y][31 - x] = ch

    # Soften crown & ear join for rounder cute British Shorthair head
    set_sym(4, 5, "k")
    set_sym(4, 6, "k")
    set_sym(5, 4, "k")
    set_sym(5, 5, "l")
    set_sym(5, 6, "b")
    set_sym(5, 7, "k")
    set_sym(6, 4, "k")
    set_sym(6, 5, "b")
    set_sym(6, 6, "e")
    set_sym(6, 7, "b")
    set_sym(6, 8, "k")
    set_sym(7, 4, "k")
    set_sym(7, 5, "b")
    set_sym(7, 6, "p")
    set_sym(7, 7, "e")
    set_sym(7, 8, "b")
    set_sym(7, 9, "k")
    set_sym(8, 4, "k")
    set_sym(8, 5, "b")
    set_sym(8, 6, "p")
    set_sym(8, 7, "p")
    set_sym(8, 8, "e")
    set_sym(8, 9, "b")
    set_sym(8, 10, "k")
    set_sym(8, 11, ".")
    set_sym(8, 12, ".")
    set_sym(8, 13, "k")
    set_sym(8, 14, "k")
    set_sym(8, 15, "k")
    set_sym(9, 10, "b")
    set_sym(9, 11, "k")
    set_sym(9, 12, "k")
    set_sym(9, 13, "l")
    set_sym(9, 14, "l")
    set_sym(9, 15, "l")

    # Smooth forehead plush blue-grey highlight & soft classic cat markings
    set_sym(10, 11, "b")
    set_sym(10, 12, "l")
    set_sym(10, 13, "l")
    set_sym(10, 14, "l")
    set_sym(10, 15, "l")
    set_sym(11, 13, "b")  # gentle subtle forehead tabby ghost mark
    set_sym(11, 14, "l")
    set_sym(11, 15, "l")
    set_sym(12, 13, "l")
    set_sym(12, 14, "b")
    set_sym(12, 15, "l")

    # Fill eye area cleanly first, then paint crisp round amber-copper eyes
    for y in range(14, 21):
        for x in range(8, 24):
            rows[y][x] = "l" if y < 19 else "b"
    # Soft pale bridge between the eyes
    for y in range(14, 21):
        set_sym(y, 14, "l")
        set_sym(y, 15, "l")
    for y in range(19, 21):
        set_sym(y, 14, "h")
        set_sym(y, 15, "h")

    # Left eye: cols 8..13, rows 15..19 (rounded outline, warm amber iris, dark pupil)
    # Right eye: cols 18..23, rows 15..19 (gap of 4 px between eyes!)
    def draw_eye(x0):
        # Row 15: top rounded lid
        rows[15][x0 + 1] = "k"
        rows[15][x0 + 2] = "k"
        rows[15][x0 + 3] = "k"
        rows[15][x0 + 4] = "k"
        # Row 16: upper iris + big pupil + bright top-left sparkle
        rows[16][x0 + 0] = "k"
        rows[16][x0 + 1] = "g"
        rows[16][x0 + 2] = "w"
        rows[16][x0 + 3] = "q"
        rows[16][x0 + 4] = "g"
        rows[16][x0 + 5] = "k"
        # Row 17: center iris + big pupil
        rows[17][x0 + 0] = "k"
        rows[17][x0 + 1] = "y"
        rows[17][x0 + 2] = "q"
        rows[17][x0 + 3] = "q"
        rows[17][x0 + 4] = "y"
        rows[17][x0 + 5] = "k"
        # Row 18: lower golden reflection rim
        rows[18][x0 + 0] = "k"
        rows[18][x0 + 1] = "y"
        rows[18][x0 + 2] = "u"
        rows[18][x0 + 3] = "u"
        rows[18][x0 + 4] = "y"
        rows[18][x0 + 5] = "k"
        # Row 19: bottom subtle amber edge
        rows[19][x0 + 1] = "k"
        rows[19][x0 + 2] = "g"
        rows[19][x0 + 3] = "g"
        rows[19][x0 + 4] = "k"

    draw_eye(8)
    draw_eye(18)

    # Clear plush muzzle pad (soft silver-grey like reference photos)
    muzzle_coords = [
        (20, 12), (20, 13), (20, 14), (20, 15),
        (21, 11), (21, 12), (21, 13), (21, 14), (21, 15),
        (22, 10), (22, 11), (22, 12), (22, 13), (22, 14), (22, 15),
        (23, 11), (23, 12), (23, 13), (23, 14), (23, 15),
        (24, 12), (24, 13), (24, 14), (24, 15),
        (25, 13), (25, 14), (25, 15),
    ]
    for y, x in muzzle_coords:
        set_sym(y, x, "h")

    # Cute subtle rosy cheeks right under outer eyes
    set_sym(20, 8, "c")
    set_sym(20, 9, "c")

    # Inverted triangle charcoal nose (4px wide on top, 2px tip below)
    set_sym(20, 14, "n")
    set_sym(20, 15, "n")
    set_sym(21, 15, "n")

    # Cute sweet ω mouth connected cleanly under the nose
    set_sym(22, 15, "k")
    set_sym(22, 14, "h")
    set_sym(22, 13, "h")
    set_sym(22, 12, "h")
    set_sym(23, 14, "k")
    set_sym(23, 13, "k")
    set_sym(23, 12, "h")
    set_sym(23, 15, "h")

    # Remove tiny stray 1px dark cheek spikes at row 17 col 2 / 29
    set_sym(17, 2, ".")
    set_sym(17, 3, "k")

    # Soften cheeks & jaw bottom cleanly
    set_sym(25, 11, "b")
    set_sym(25, 12, "l")
    set_sym(26, 13, "b")
    set_sym(26, 14, "b")
    set_sym(26, 15, "l")
    set_sym(27, 13, "m")
    set_sym(27, 14, "m")
    set_sym(27, 15, "m")

    # Keep outer whiskers crisp, thin, and inside frame
    for y in range(18, 25):
        for x in [0, 1, 30, 31]:
            rows[y][x] = "."
    # Upper whisker pair
    set_sym(20, 1, "f")
    set_sym(20, 2, "f")
    set_sym(20, 3, "f")
    # Lower whisker pair
    set_sym(22, 1, "f")
    set_sym(22, 2, "f")
    set_sym(22, 3, "k")
    # Ensure left/right whisker lines don't smash into dark side outline awkwardly
    set_sym(20, 3, "f")
    set_sym(21, 2, "f")  # tiny bridge? No, two crisp separated whiskers look cleaner
    set_sym(21, 2, ".")
    set_sym(21, 3, "k")
    set_sym(22, 3, "f")
    set_sym(22, 4, "k")
    # Align rows 22 outer cheek nicely
    set_sym(22, 3, "f")
    set_sym(22, 2, "f")
    set_sym(22, 1, "f")
    set_sym(20, 3, "f")
    set_sym(20, 2, "f")
    set_sym(20, 1, ".")
    set_sym(19, 1, "f")
    set_sym(19, 2, ".")

    # Actually reset outer cheek pixels (x=0..3) neatly so whiskers are razor-clean
    for y in range(18, 25):
        for x in [0, 1, 2]:
            set_sym(y, x, ".")
    # Two symmetrical delicate whiskers protruding from plump cheeks
    # Upper whisker angled gently up
    set_sym(19, 0, "f")
    set_sym(19, 1, "f")
    set_sym(20, 2, "f")
    # Lower whisker horizontal
    set_sym(22, 1, "f")
    set_sym(22, 2, "f")

    return rows


def lerp_color(c1, c2, t):
    return tuple(int(round(c1[i] + (c2[i] - c1[i]) * t)) for i in range(3)) + (255,)


def background_pixel(x, y, size=32):
    """Crisp 32-bit sky blue gradient with subtle diagonal light band and clean sparkles."""
    t = (x * 0.32 + y * 0.68) / (size - 1)
    t_q = round(t * 7) / 7.0
    c_top = (0x57, 0xB2, 0xFF)
    c_mid = (0x1B, 0x7A, 0xF8)
    c_bot = (0x0B, 0x54, 0xC6)
    if t_q < 0.5:
        col = lerp_color(c_top, c_mid, t_q * 2)
    else:
        col = lerp_color(c_mid, c_bot, (t_q - 0.5) * 2)

    # Subtle diagonal sheen band
    if 11 <= (x + y) <= 13:
        col = lerp_color(col[:3], (0xFF, 0xFF, 0xFF), 0.14)
    elif 20 <= (x + y) <= 21:
        col = lerp_color(col[:3], (0xFF, 0xFF, 0xFF), 0.08)

    # Place pixel sparkles cleanly AWAY from the cat head & ears
    plus_stars = [(28, 3), (4, 27)]
    for sx, sy in plus_stars:
        if x == sx and y == sy:
            return (0xFF, 0xFF, 0xFF, 0xFF)
        if abs(x - sx) + abs(y - sy) == 1:
            return (0xCF, 0xEA, 0xFF, 0xFF)

    tiny_dots = [(15, 3), (2, 11), (29, 13), (28, 27)]
    if (x, y) in tiny_dots:
        return (0xE8, 0xF4, 0xFF, 0xFF)

    return col


def build_base_canvas(cat_rows):
    size = 32
    pixels = []
    for y in range(size):
        row = []
        for x in range(size):
            ch = cat_rows[y][x]
            col = PALETTE.get(ch)
            row.append(col if col is not None else background_pixel(x, y, size))
        pixels.append(row)
    return pixels


def scale_nearest(grid, target_size, pad_bg=None):
    src_h = len(grid)
    src_w = len(grid[0])
    factor = target_size // src_w
    scaled_w = src_w * factor
    scaled_h = src_h * factor

    pad_x = (target_size - scaled_w) // 2
    pad_y = (target_size - scaled_h) // 2

    out = []
    for y in range(target_size):
        row = []
        for x in range(target_size):
            sx = x - pad_x
            sy = y - pad_y
            if 0 <= sx < scaled_w and 0 <= sy < scaled_h:
                row.append(grid[sy // factor][sx // factor])
            else:
                row.append(pad_bg(x, y, target_size) if pad_bg else (0x1B, 0x7A, 0xF8, 0xFF))
        out.append(row)
    return out


def pad_background_for_180(x, y, size=180):
    t = (x * 0.32 + y * 0.68) / (size - 1)
    t_q = round(t * 7) / 7.0
    c_top = (0x57, 0xB2, 0xFF)
    c_mid = (0x1B, 0x7A, 0xF8)
    c_bot = (0x0B, 0x54, 0xC6)
    if t_q < 0.5:
        return lerp_color(c_top, c_mid, t_q * 2)
    return lerp_color(c_mid, c_bot, (t_q - 0.5) * 2)


def write_png(path, grid):
    height = len(grid)
    width = len(grid[0])

    raw_data = bytearray()
    for row in grid:
        raw_data.append(0)
        for r, g, b, a in row:
            raw_data.extend((r, g, b, a))

    def chunk(tag, data):
        length = struct.pack(">I", len(data))
        crc = struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        return length + tag + data + crc

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw_data), level=9)

    png_bytes = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", idat)
        + chunk(b"IEND", b"")
    )

    with open(path, "wb") as f:
        f.write(png_bytes)


def main():
    os.makedirs(ASSETS_DIR, exist_ok=True)
    cat_rows = build_cat_grid()
    base_32 = build_base_canvas(cat_rows)

    outputs = [
        ("favicon-32.png", 32, scale_nearest(base_32, 32)),
        ("icon-180.png", 180, scale_nearest(base_32, 180, pad_bg=pad_background_for_180)),
        ("icon-192.png", 192, scale_nearest(base_32, 192)),
        ("icon-512.png", 512, scale_nearest(base_32, 512)),
    ]

    for filename, sz, pixels in outputs:
        out_path = os.path.join(ASSETS_DIR, filename)
        write_png(out_path, pixels)
        print(f"Generated {out_path} ({sz}x{sz}, {os.path.getsize(out_path)} bytes)")


if __name__ == "__main__":
    main()
