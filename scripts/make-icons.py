"""페니 영어 앱 아이콘 생성 — 초록 그라데이션 + 크림색 말풍선 + 잎사귀."""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public" / "icons"
OUT.mkdir(parents=True, exist_ok=True)

TOP = (47, 107, 79)      # #2f6b4f
BOTTOM = (86, 158, 118)  # #569e76
CREAM = (247, 246, 240)  # #f7f6f0
LEAF = (47, 107, 79)


def gradient(size: int) -> Image.Image:
    img = Image.new("RGB", (size, size), TOP)
    draw = ImageDraw.Draw(img)
    for y in range(size):
        t = y / max(size - 1, 1)
        color = tuple(int(TOP[i] + (BOTTOM[i] - TOP[i]) * t) for i in range(3))
        draw.line([(0, y), (size, y)], fill=color)
    # 은은한 빛무리
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse(
        [size * 0.52, -size * 0.18, size * 1.16, size * 0.48],
        fill=(255, 255, 255, 26),
    )
    return Image.alpha_composite(img.convert("RGBA"), glow)


def leaf_layer(width: int, height: int) -> Image.Image:
    layer = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    x0, x1 = width * 0.08, width * 0.92
    ymid = height / 2
    amp = height * 0.36

    upper = []
    lower = []
    steps = 60
    for i in range(steps + 1):
        t = i / steps
        x = x0 + (x1 - x0) * t
        bump = amp * math.sin(math.pi * t) ** 0.85
        upper.append((x, ymid - bump))
        lower.append((x, ymid + bump))
    draw.polygon(upper + list(reversed(lower)), fill=LEAF)

    # 잎맥
    draw.line([(x0 + width * 0.06, ymid), (x1 - width * 0.06, ymid)], fill=(123, 191, 150, 255), width=max(2, int(height * 0.03)))
    for i in range(1, 4):
        t = i / 4
        x = x0 + (x1 - x0) * t
        span = amp * math.sin(math.pi * t) ** 0.85 * 0.72
        draw.line([(x, ymid), (x + width * 0.07, ymid - span)], fill=(123, 191, 150, 255), width=max(2, int(height * 0.02)))
        draw.line([(x, ymid), (x + width * 0.07, ymid + span)], fill=(123, 191, 150, 255), width=max(2, int(height * 0.02)))
    return layer


def bubble_canvas(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    box = [size * 0.15, size * 0.20, size * 0.85, size * 0.70]
    draw.rounded_rectangle(box, radius=size * 0.14, fill=CREAM)
    # 말풍선 꼬리
    tail = [
        (size * 0.30, size * 0.66),
        (size * 0.28, size * 0.82),
        (size * 0.44, size * 0.68),
    ]
    draw.polygon(tail, fill=CREAM)
    return img


def make_icon(size: int, *, maskable: bool) -> Image.Image:
    base = gradient(size)
    bub = bubble_canvas(size)
    leaf = leaf_layer(int(size * 0.36), int(size * 0.24)).rotate(-18, expand=True, resample=Image.BICUBIC)
    lx = int(size * 0.5 - leaf.width / 2)
    ly = int(size * 0.47 - leaf.height / 2)
    bub.alpha_composite(leaf, (lx, ly))

    if maskable:
        art = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        scale = 0.78
        small = bub.resize((int(size * scale), int(size * scale)), Image.LANCZOS)
        art.alpha_composite(small, (int((size - small.width) / 2), int((size - small.height) / 2)))
        bub = art

    return Image.alpha_composite(base, bub)


def rounded(img: Image.Image, radius_ratio: float = 0.22) -> Image.Image:
    size = img.size[0]
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * radius_ratio), fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


def main() -> None:
    for size in (192, 512):
        icon = make_icon(size, maskable=False)
        rounded(icon).save(OUT / f"icon-{size}.png")
    make_icon(512, maskable=True).save(OUT / "icon-maskable-512.png")
    apple = make_icon(180, maskable=False)
    rounded(apple, 0.0).save(OUT / "apple-touch-icon.png")
    favicon = make_icon(64, maskable=False)
    rounded(favicon).save(OUT.parent / "favicon.png")
    print("icons written:", sorted(p.name for p in OUT.iterdir()))


if __name__ == "__main__":
    main()
