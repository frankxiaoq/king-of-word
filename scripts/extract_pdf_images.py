import io
import os
from pypdf import PdfReader
from PIL import Image

ROOT = r"e:\code\english_learning"
PDF_PATH = os.path.join(ROOT, "4-6年级词王争霸赛_图解词汇合并版（20页全册）.pdf")
OUT_DIR = os.path.join(ROOT, "public", "assets", "scenes")
MAX_WIDTH = 1200


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    reader = PdfReader(PDF_PATH)
    total = 0
    for page_idx, page in enumerate(reader.pages, start=1):
        for img_idx, img_obj in enumerate(page.images, start=1):
            with Image.open(io.BytesIO(img_obj.data)) as im:
                im = im.convert("RGB")
                if im.width > MAX_WIDTH:
                    new_h = int(im.height * (MAX_WIDTH / im.width))
                    im = im.resize((MAX_WIDTH, new_h), Image.Resampling.LANCZOS)
                out_name = f"p{page_idx:02d}_{img_idx:02d}.webp"
                out_path = os.path.join(OUT_DIR, out_name)
                im.save(out_path, "WEBP", quality=84, method=4)
                total += 1
                print(f"Saved {out_name}: {im.width}x{im.height}")
    print(f"Done. Extracted {total} scene images to {OUT_DIR}")


if __name__ == "__main__":
    main()
