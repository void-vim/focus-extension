"""Generate solid-color extension icons using only the Python stdlib."""

import os
import struct
import zlib

OUT_DIR = os.path.join(os.path.dirname(__file__), '..', 'icons')
COLOR = (43, 108, 255)  # #2B6CFF


def chunk(tag, data):
    body = tag + data
    return struct.pack('>I', len(data)) + body + struct.pack('>I', zlib.crc32(body) & 0xFFFFFFFF)


def write_png(path, size, rgb):
    sig = b'\x89PNG\r\n\x1a\n'
    ihdr = struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)
    row = b'\x00' + bytes(rgb) * size
    idat = zlib.compress(row * size, 9)
    with open(path, 'wb') as f:
        f.write(sig + chunk(b'IHDR', ihdr) + chunk(b'IDAT', idat) + chunk(b'IEND', b''))


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    for size in (16, 48, 128):
        path = os.path.join(OUT_DIR, f'icon{size}.png')
        write_png(path, size, COLOR)
        print(f'[INFO] Wrote {path}')


if __name__ == '__main__':
    main()
