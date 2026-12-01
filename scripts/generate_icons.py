import os
from PIL import Image, ImageDraw

OUT_DIR = os.path.join("e:\\code\\english_learning", "public", "icons")
os.makedirs(OUT_DIR, exist_ok=True)


def draw_icon(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Rounded warm golden-sky background
    pad = int(size * 0.04)
    radius = int(size * 0.22)
    draw.rounded_rectangle(
        [pad, pad, size - pad, size - pad],
        radius=radius,
        fill=(37, 99, 235, 255),  # #2563EB royal sky blue
    )

    # Soft inner sunlit arch / badge
    inner_pad = int(size * 0.11)
    draw.rounded_rectangle(
        [inner_pad, inner_pad, size - inner_pad, size - inner_pad],
        radius=int(size * 0.16),
        fill=(255, 253, 247, 255),  # #FFFDF7 warm cream
    )

    cx = size // 2

    # Open book base in lower half
    book_top = int(size * 0.50)
    book_bottom = int(size * 0.78)
    book_left = int(size * 0.22)
    book_right = int(size * 0.78)

    # Book cover shadow (emerald/blue accent)
    draw.rounded_rectangle(
        [book_left - int(size * 0.02), book_top + int(size * 0.02), book_right + int(size * 0.02), book_bottom + int(size * 0.03)],
        radius=int(size * 0.04),
        fill=(59, 130, 246, 255),
    )
    # Left & right pages
    mid_gap = int(size * 0.015)
    draw.rounded_rectangle(
        [book_left, book_top, cx - mid_gap, book_bottom],
        radius=int(size * 0.03),
        fill=(255, 255, 255, 255),
        outline=(191, 219, 254, 255),
        width=max(2, size // 128),
    )
    draw.rounded_rectangle(
        [cx + mid_gap, book_top, book_right, book_bottom],
        radius=int(size * 0.03),
        fill=(255, 255, 255, 255),
        outline=(191, 219, 254, 255),
        width=max(2, size // 128),
    )

    # Decorative text lines on pages
    line_w = max(2, size // 64)
    for i in range(3):
        y = book_top + int(size * (0.065 + i * 0.06))
        draw.line(
            [book_left + int(size * 0.04), y, cx - int(size * 0.045), y],
            fill=(147, 197, 253, 255),
            width=line_w,
        )
        draw.line(
            [cx + int(size * 0.045), y, book_right - int(size * 0.04), y],
            fill=(147, 197, 253, 255),
            width=line_w,
        )

    # Golden Crown above the book
    crown_bottom = int(size * 0.45)
    crown_top = int(size * 0.22)
    crown_left = int(size * 0.26)
    crown_right = int(size * 0.74)
    mid_peak_y = int(size * 0.18)
    valley_y = int(size * 0.34)

    crown_pts = [
        (crown_left + int(size * 0.03), crown_bottom),
        (crown_left, crown_top + int(size * 0.03)),
        (int(size * 0.38), valley_y),
        (cx, mid_peak_y),
        (int(size * 0.62), valley_y),
        (crown_right, crown_top + int(size * 0.03)),
        (crown_right - int(size * 0.03), crown_bottom),
    ]
    draw.polygon(crown_pts, fill=(245, 158, 11, 255), outline=(217, 119, 6, 255))

    # Crown base band
    band_h = max(4, int(size * 0.04))
    draw.rounded_rectangle(
        [crown_left + int(size * 0.03), crown_bottom - band_h, crown_right - int(size * 0.03), crown_bottom + int(size * 0.01)],
        radius=band_h // 2,
        fill=(217, 119, 6, 255),
    )

    # Jewels on crown peaks
    r = max(3, int(size * 0.025))
    for px, py, col in [
        (crown_left, crown_top + int(size * 0.03), (244, 63, 94, 255)),
        (cx, mid_peak_y, (16, 185, 129, 255)),
        (crown_right, crown_top + int(size * 0.03), (244, 63, 94, 255)),
    ]:
        draw.ellipse([px - r, py - r, px + r, py + r], fill=col, outline=(255, 255, 255, 255), width=max(1, size // 128))

    return img


def main():
    icon_512 = draw_icon(512)
    icon_512.save(os.path.join(OUT_DIR, "icon-512.png"), "PNG")

    icon_192 = icon_512.resize((192, 192), Image.Resampling.LANCZOS)
    icon_192.save(os.path.join(OUT_DIR, "icon-192.png"), "PNG")

    apple_180 = icon_512.resize((180, 180), Image.Resampling.LANCZOS)
    apple_180.save(os.path.join(OUT_DIR, "apple-touch-icon.png"), "PNG")

    favicon_64 = icon_512.resize((64, 64), Image.Resampling.LANCZOS)
    favicon_64.save(os.path.join("e:\\code\\english_learning", "public", "favicon.png"), "PNG")
    print("Generated PWA icons successfully.")


if __name__ == "__main__":
    main()
