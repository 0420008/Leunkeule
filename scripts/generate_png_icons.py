import zlib
import struct
import math

def create_png(width, height, is_maskable=False):
    # Colors
    # BG: Emerald #059669 -> (5, 150, 105)
    # Text: White (255, 255, 255)
    # Accent: Gold #FBBF24 -> (251, 191, 36)
    
    pixels = bytearray(width * height * 4)
    cx, cy = width / 2.0, height / 2.0
    radius = width * (0.48 if is_maskable else 0.42)
    corner_r = width * 0.22 if not is_maskable else 0

    for y in range(height):
        for x in range(width):
            idx = (y * width + x) * 4
            
            # Check rounded box or full
            in_shape = True
            if not is_maskable:
                # Check rounded rect
                dx = max(abs(x - cx) - (cx - corner_r), 0)
                dy = max(abs(y - cy) - (cy - corner_r), 0)
                if dx * dx + dy * dy > corner_r * corner_r:
                    in_shape = False
            
            if not in_shape:
                pixels[idx] = 0
                pixels[idx+1] = 0
                pixels[idx+2] = 0
                pixels[idx+3] = 0
                continue
            
            # Gradient factor
            grad = (x + y) / float(width + height)
            r = int(16 * (1 - grad) + 4 * grad)
            g = int(185 * (1 - grad) + 120 * grad)
            b = int(129 * (1 - grad) + 87 * grad)

            # Draw "L" shape
            # Vertical stem: x in [0.32, 0.44], y in [0.24, 0.74]
            # Horizontal bar: x in [0.32, 0.68], y in [0.62, 0.74]
            nx = x / float(width)
            ny = y / float(height)

            is_letter = False
            if 0.32 <= nx <= 0.44 and 0.24 <= ny <= 0.74:
                is_letter = True
            elif 0.32 <= nx <= 0.68 and 0.62 <= ny <= 0.74:
                is_letter = True
            
            # Gold accent dot at (0.70, 0.30)
            dot_dist = math.sqrt((nx - 0.66)**2 + (ny - 0.32)**2)
            if dot_dist <= 0.055:
                # Gold circle
                pixels[idx] = 251
                pixels[idx+1] = 191
                pixels[idx+2] = 36
                pixels[idx+3] = 255
            elif is_letter:
                pixels[idx] = 255
                pixels[idx+1] = 255
                pixels[idx+2] = 255
                pixels[idx+3] = 255
            else:
                pixels[idx] = r
                pixels[idx+1] = g
                pixels[idx+2] = b
                pixels[idx+3] = 255

    # Encode to PNG
    raw_data = bytearray()
    for y in range(height):
        raw_data.append(0) # filter type 0
        raw_data.extend(pixels[y * width * 4 : (y + 1) * width * 4])

    compressed = zlib.compress(bytes(raw_data), level=9)

    def chunk(chunk_type, data):
        c = chunk_type + data
        crc = struct.pack('>I', zlib.crc32(c) & 0xffffffff)
        return struct.pack('>I', len(data)) + c + crc

    png_bytes = bytearray(b'\x89PNG\r\n\x1a\n')
    ihdr = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    png_bytes.extend(chunk(b'IHDR', ihdr))
    png_bytes.extend(chunk(b'IDAT', compressed))
    png_bytes.extend(chunk(b'IEND', b''))
    return bytes(png_bytes)

with open('public/icon-192.png', 'wb') as f:
    f.write(create_png(192, 192, is_maskable=False))

with open('public/icon-512.png', 'wb') as f:
    f.write(create_png(512, 512, is_maskable=False))

with open('public/icon-maskable-512.png', 'wb') as f:
    f.write(create_png(512, 512, is_maskable=True))

with open('public/apple-touch-icon.png', 'wb') as f:
    f.write(create_png(180, 180, is_maskable=False))

with open('public/favicon.png', 'wb') as f:
    f.write(create_png(32, 32, is_maskable=False))

print("All PNG icons generated successfully!")
