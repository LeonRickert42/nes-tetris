"""Erzeugt die App-Icons (PNG) ohne externe Abhängigkeiten. Aufruf: python3 tools/make_icons.py"""
import os
import struct
import zlib

ROOT = os.path.join(os.path.dirname(__file__), '..', 'icons')

BG = (22, 22, 22)
WHITE = (252, 252, 252)
C1 = (0, 88, 248)    # Level-0 Farbe 1
C2 = (60, 188, 252)  # Level-0 Farbe 2

# 8x8 Raster: w = weißer Block (T/O/I), d = Farbe 1 (J/S), l = Farbe 2 (Z/L)
GRID = [
    "..wwww..",
    "........",
    "...w....",
    "..www...",
    "........",
    "d.....ll",
    "ddd.wwll",
    "lldd.www",
]


def hexs(c):
    return c


def render(size, margin):
    px = [[BG for _ in range(size)] for _ in range(size)]
    inner = size - 2 * margin
    cell = inner // 8
    off = (size - cell * 8) // 2
    for gy, row in enumerate(GRID):
        for gx, ch in enumerate(row):
            if ch == '.':
                continue
            x0, y0 = off + gx * cell, off + gy * cell
            s = cell - max(1, cell // 8)  # Lücke wie beim NES
            b = max(1, cell // 8)         # NES-"Pixel"
            for y in range(s):
                for x in range(s):
                    if ch == 'w':
                        inside = b <= x < s - b and b <= y < s - b
                        col = WHITE if inside or (x < b and y < b) else C1
                    else:
                        col = C1 if ch == 'd' else C2
                        if (x < b and y < b) or (b <= x < 3 * b and b <= y < 2 * b) or (b <= x < 2 * b and 2 * b <= y < 3 * b):
                            col = WHITE
                    px[y0 + y][x0 + x] = col
    return px


def write_png(path, px):
    h, w = len(px), len(px[0])
    raw = b''.join(b'\x00' + bytes(v for p in row for v in p) for row in px)

    def chunk(tag, data):
        c = struct.pack('>I', len(data)) + tag + data
        return c + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)

    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0))
    png += chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(png)


os.makedirs(ROOT, exist_ok=True)
write_png(os.path.join(ROOT, 'apple-touch-icon.png'), render(180, 14))
write_png(os.path.join(ROOT, 'icon-192.png'), render(192, 16))
write_png(os.path.join(ROOT, 'icon-512.png'), render(512, 40))
write_png(os.path.join(ROOT, 'icon-maskable-512.png'), render(512, 96))
print('Icons erzeugt in', os.path.abspath(ROOT))
