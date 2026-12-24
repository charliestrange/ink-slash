#!/usr/bin/env python3
"""
Generate anti-aliased INK SLASH launcher icons (square hanko seal & round wax seal)
using pure Python stdlib (zlib + struct) — zero external dependencies.
"""
import math
import os
import struct
import zlib

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
RES_DIR = os.path.join(BASE_DIR, "res")

SIZES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}

# Palette (matching INK SLASH)
CREAM = (244, 239, 230, 255)    # #F4EFE6
INK = (26, 26, 29, 255)         # #1A1A1D
WAX_RED = (201, 42, 53, 255)    # #C92A35
RED_SLASH = (230, 57, 70, 255)  # #E63946
INDIGO = (29, 53, 87, 255)      # #1D3557
GOLD = (212, 155, 39, 255)      # #D49B27
TRANSPARENT = (0, 0, 0, 0)


def write_png(path, width, height, rgba_bytes):
    def chunk(tag, data):
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack("!I", len(data)) + tag + data + struct.pack("!I", crc)

    raw = bytearray()
    stride = width * 4
    for y in range(height):
        raw.append(0)
        raw.extend(rgba_bytes[y * stride : (y + 1) * stride])

    ihdr = struct.pack("!IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", ihdr)
    png += chunk(b"IDAT", zlib.compress(bytes(raw), 9))
    png += chunk(b"IEND", b"")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(png)


def dist_to_segment(px, py, ax, ay, bx, by):
    vx, vy = bx - ax, by - ay
    wx, wy = px - ax, py - ay
    c1 = vx * wx + vy * wy
    if c1 <= 0:
        return math.hypot(px - ax, py - ay)
    c2 = vx * vx + vy * vy
    if c2 <= c1:
        return math.hypot(px - bx, py - by)
    t = c1 / c2
    return math.hypot(px - (ax + t * vx), py - (ay + t * vy))


def sdf_rounded_rect(px, py, half, radius):
    qx = abs(px) - (half - radius)
    qy = abs(py) - (half - radius)
    return math.hypot(max(qx, 0.0), max(qy, 0.0)) + min(max(qx, qy), 0.0) - radius


def blend(dst, src, alpha):
    a = max(0.0, min(1.0, alpha))
    if a <= 0.0:
        return dst
    inv = 1.0 - a
    sr, sg, sb, sa = src
    dr, dg, db, da = dst
    out_a = a * (sa / 255.0) + (da / 255.0) * inv
    if out_a <= 1e-6:
        return TRANSPARENT
    r = (sr * a * (sa / 255.0) + dr * (da / 255.0) * inv) / out_a
    g = (sg * a * (sa / 255.0) + dg * (da / 255.0) * inv) / out_a
    b = (sb * a * (sa / 255.0) + db * (da / 255.0) * inv) / out_a
    return (int(round(r)), int(round(g)), int(round(b)), int(round(out_a * 255.0)))


def render_icon(size, is_round=False):
    buf = bytearray(size * size * 4)
    cx = (size - 1) / 2.0
    cy = (size - 1) / 2.0
    s = size / 100.0
    aa = 1.15

    def smooth(d):
        return max(0.0, min(1.0, 0.5 - d / aa))

    for y in range(size):
        for x in range(size):
            px = x - cx
            py = y - cy

            col = TRANSPARENT

            # Outer hanko seal shape
            if is_round:
                d_outer = math.hypot(px, py) - 46.0 * s
                d_inner = math.hypot(px, py) - 39.5 * s
            else:
                d_outer = sdf_rounded_rect(px, py, 44.5 * s, 14.0 * s)
                d_inner = sdf_rounded_rect(px, py, 38.0 * s, 9.5 * s)

            # Dark charcoal ink border
            col = blend(col, INK, smooth(d_outer))
            # Warm vermilion wax seal fill
            col = blend(col, WAX_RED, smooth(d_inner))

            # Subtle gold ring highlight inside wax seal
            if is_round:
                d_ring = abs(math.hypot(px, py) - 33.0 * s) - 1.3 * s
            else:
                d_ring = abs(sdf_rounded_rect(px, py, 32.5 * s, 6.0 * s)) - 1.25 * s
            col = blend(col, GOLD, smooth(d_ring) * 0.72)

            # Small cobalt sumi-e circle hint in bottom-right
            d_o = abs(math.hypot(px - 18.0 * s, py - 18.0 * s) - 11.5 * s) - 3.0 * s
            col = blend(col, INDIGO, smooth(d_o) * 0.35)

            # Bold crisp cream twin katana X slashes
            d1 = dist_to_segment(px, py, -21.0 * s, -21.0 * s, 21.0 * s, 21.0 * s) - 6.8 * s
            d2 = dist_to_segment(px, py, 21.0 * s, -21.0 * s, -21.0 * s, 21.0 * s) - 6.4 * s
            d_x_shadow = min(
                dist_to_segment(px - 1.8 * s, py - 2.2 * s, -21.0 * s, -21.0 * s, 21.0 * s, 21.0 * s) - 7.3 * s,
                dist_to_segment(px - 1.8 * s, py - 2.2 * s, 21.0 * s, -21.0 * s, -21.0 * s, 21.0 * s) - 6.9 * s,
            )
            col = blend(col, INK, smooth(d_x_shadow) * 0.65)
            col = blend(col, CREAM, smooth(min(d1, d2)))

            # Tiny ink splatter accent dots
            for dx, dy, rad in [(-24, 6, 2.3), (24, -7, 2.0), (5, -26, 1.9), (-8, 26, 2.2)]:
                dd = math.hypot(px - dx * s, py - dy * s) - rad * s
                col = blend(col, CREAM, smooth(dd) * 0.85)

            idx = (y * size + x) * 4
            buf[idx : idx + 4] = bytes(col)

    return bytes(buf)


def main():
    for folder, size in SIZES.items():
        sq = render_icon(size, is_round=False)
        rd = render_icon(size, is_round=True)
        write_png(os.path.join(RES_DIR, folder, "ic_launcher.png"), size, size, sq)
        write_png(os.path.join(RES_DIR, folder, "ic_launcher_round.png"), size, size, rd)
        print(f"Generated {folder} ({size}x{size})")


if __name__ == "__main__":
    main()
