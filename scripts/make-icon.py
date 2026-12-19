#!/usr/bin/env python3
"""Draw the ClearError marketplace icon (media/icon.png).

Run from the repository root: python3 scripts/make-icon.py
Requires Pillow.
"""

from pathlib import Path

from PIL import Image, ImageDraw

SCALE = 4
SIZE = 128 * SCALE
BG_TOP = (30, 41, 59)
BG_BOTTOM = (12, 17, 26)
BUBBLE = (244, 247, 251)
ACCENT = (245, 158, 66)


def rounded_gradient(size: int) -> Image.Image:
    image = Image.new("RGB", (size, size))
    pixels = image.load()
    for y in range(size):
        t = y / (size - 1)
        color = tuple(round(a + (b - a) * t) for a, b in zip(BG_TOP, BG_BOTTOM))
        for x in range(size):
            pixels[x, y] = color
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=size // 4, fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(image, (0, 0), mask)
    return out


def main() -> None:
    image = rounded_gradient(SIZE)
    draw = ImageDraw.Draw(image)

    # Speech bubble
    left, top, right, bottom = 26 * SCALE, 26 * SCALE, 102 * SCALE, 86 * SCALE
    radius = 16 * SCALE
    draw.rounded_rectangle([left, top, right, bottom], radius=radius, fill=BUBBLE)
    tail = [
        (40 * SCALE, bottom - 2 * SCALE),
        (38 * SCALE, 104 * SCALE),
        (62 * SCALE, bottom - 2 * SCALE),
    ]
    draw.polygon(tail, fill=BUBBLE)

    # Exclamation mark
    bar = [58 * SCALE, 40 * SCALE, 70 * SCALE, 64 * SCALE]
    draw.rounded_rectangle(bar, radius=6 * SCALE, fill=ACCENT)
    dot_r = 7 * SCALE
    cx, cy = 64 * SCALE, 75 * SCALE
    draw.ellipse([cx - dot_r, cy - dot_r, cx + dot_r, cy + dot_r], fill=ACCENT)

    # A small "fix" underline inside the bubble
    draw.rounded_rectangle(
        [46 * SCALE, 71 * SCALE, 54 * SCALE, 75 * SCALE], radius=2 * SCALE, fill=(203, 213, 225)
    )

    out = Path(__file__).resolve().parent.parent / "media" / "icon.png"
    image.resize((128, 128), Image.LANCZOS).save(out)
    print(f"wrote {out}")


if __name__ == "__main__":
    main()
