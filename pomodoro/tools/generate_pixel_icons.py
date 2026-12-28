#!/usr/bin/env python3
"""
Generate 32-bit Tamagotchi-cute pure grey cat head icons with iconic yellow button eyes,
matching the in-cabin pixel cat sprite style (code-drawn, no image model).
"""

import os
import struct
import zlib

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_DIR = os.path.join(REPO_ROOT, "assets")

# Unified pure-grey fur + bright amber-yellow button eyes
PALETTE = {
    ".": None,
    "k": (0x23, 0x28, 0x33, 0xFF),  # crisp slate outline
    "s": (0x46, 0x4E, 0x5C, 0xFF),  # deep grey shadow
    "m": (0x5B, 0x64, 0x73, 0xFF),  # mid grey shadow
    "b": (0x70, 0x7A, 0x8A, 0xFF),  # unified main pure grey fur
    "l": (0x85, 0x90, 0xA2, 0xFF),  # soft top-lit grey sheen
    "e": (0x54, 0x5C, 0x6B, 0xFF),  # subtle dark grey inner ear
    # Cute bright amber-yellow button eyes (Tamagotchi style!)
    "g": (0xC9, 0x7E, 0x16, 0xFF),  # warm amber lower rim
    "y": (0xFF, 0xBE, 0x2E, 0xFF),  # bright yellow-amber button eye
    "u": (0xFF, 0xDF, 0x6B, 0xFF),  # sunny yellow highlight
    "w": (0xFF, 0xFF, 0xFF, 0xFF),  # crisp 1px sparkle catchlight
    # Tiny charcoal nose & soft grey whiskers
    "n": (0x2C, 0x31, 0x3B, 0xFF),
    "f": (0xC9, 0xD6, 0xE8, 0xFF),
}


def build_cat_grid():
    """Symmetrical 32x32 cute Tamagotchi-style pure-grey cat head with yellow button eyes."""
    rows = [["." for _ in range(32)] for _ in range(32)]

    def set_sym(y, x, ch):
        if 0 <= y < 32 and 0 <= x < 32:
            rows[y][x] = ch
            rows[y][31 - x] = ch

    # Plump round Tamagotchi head silhouette (rows 9..27)
    head_half = {
        9: 5,
        10: 8,
        11: 10,
        12: 11,
        13: 11,
        14: 12,
        15: 12,
        16: 12,
        17: 12,
        18: 12,
        19: 12,
        20: 12,
        21: 12,
        22: 11,
        23: 11,
        24: 10,
        25: 8,
        26: 6,
    }
    for y, half in head_half.items():
        for dx in range(half):
            x = 15 - dx
            ch = "b"
            if y <= 13 and dx <= 4 and not (y == 10 and dx == 4):
                ch = "l"
            if y >= 24:
                ch = "m"
            set_sym(y, x, ch)

    # Cute wide-set triangular ears (rows 4..11)
    ear_rows = {
        4: [5, 6],
        5: [4, 5, 6, 7],
        6: [4, 5, 6, 7, 8],
        7: [4, 5, 6, 7, 8, 9],
        8: [4, 5, 6, 7, 8, 9, 10],
        9: [4, 5, 6, 7, 8, 9, 10],
        10: [4, 5, 6, 7],
    }
    for y, xs in ear_rows.items():
        for x in xs:
            ch = "b"
            if y >= 6 and 6 <= x <= 7 and y <= 9:
                ch = "e"
            if y == 8 and x == 8:
                ch = "e"
            set_sym(y, x, ch)

    # Crisp 4-connected outline BEFORE whiskers & eyes
    copy = [r[:] for r in rows]
    for y in range(32):
        for x in range(32):
            if copy[y][x] != ".":
                continue
            for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= ny < 32 and 0 <= nx < 32 and copy[ny][nx] != ".":
                    rows[y][x] = "k"
                    break

    # Cute round yellow button eyes (4x4 rounded bean shape, wide-set & super adorable!)
    def draw_button_eye(x0):
        # Row 16: top rounded edge
        rows[16][x0 + 1] = "u"
        rows[16][x0 + 2] = "y"
        # Row 17: sparkle + bright yellow
        rows[17][x0 + 0] = "y"
        rows[17][x0 + 1] = "w"
        rows[17][x0 + 2] = "y"
        rows[17][x0 + 3] = "y"
        # Row 18: rich amber-yellow body
        rows[18][x0 + 0] = "y"
        rows[18][x0 + 1] = "y"
        rows[18][x0 + 2] = "y"
        rows[18][x0 + 3] = "g"
        # Row 19: soft amber bottom
        rows[19][x0 + 1] = "g"
        rows[19][x0 + 2] = "g"

    draw_button_eye(7)
    draw_button_eye(21)

    # Tiny cute nose & sweet ω mouth centered low (classic kawaii proportion!)
    set_sym(20, 15, "n")
    set_sym(20, 14, "n")
    set_sym(21, 15, "n")

    set_sym(22, 15, "k")
    set_sym(23, 14, "k")
    set_sym(23, 13, "k")
    set_sym(22, 12, "k")

    # Delicate pale-grey whiskers
    set_sym(19, 1, "f")
    set_sym(19, 2, "f")
    set_sym(21, 1, "f")
    set_sym(21, 2, "f")

    return rows


def lerp_color(c1, c2, t):
    return tuple(int(round(c1[i] + (c2[i] - c1[i]) * t)) for i in range(3)) + (255,)


def background_pixel(x, y, size=32):
    t = (x * 0.32 + y * 0.68) / (size - 1)
    t_q = round(t * 7) / 7.0
    c_top = (0x57, 0xB2, 0xFF)
    c_mid = (0x1B, 0x7A, 0xF8)
    c_bot = (0x0B, 0x54, 0xC6)
    if t_q < 0.5:
        col = lerp_color(c_top, c_mid, t_q * 2)
    else:
        col = lerp_color(c_mid, c_bot, (t_q - 0.5) * 2)

    if 11 <= (x + y) <= 13:
        col = lerp_color(col[:3], (0xFF, 0xFF, 0xFF), 0.14)
    elif 20 <= (x + y) <= 21:
        col = lerp_color(col[:3], (0xFF, 0xFF, 0xFF), 0.08)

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
    return [
        [
            PALETTE[cat_rows[y][x]] if PALETTE.get(cat_rows[y][x]) is not None else background_pixel(x, y, size)
            for x in range(size)
        ]
        for y in range(size)
    ]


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
    png_bytes = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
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
