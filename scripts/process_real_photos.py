#!/usr/bin/env python3
"""Copy the 10 real Ooty Royal Mist Retreat photos from upload/ to public/images/,
resize to max 1920px wide and re-encode for fast web delivery."""
import os
from PIL import Image

SRC = "/home/z/my-project/upload"
DST = "/home/z/my-project/public/images"
os.makedirs(DST, exist_ok=True)

# upload filename -> clean web filename
MAPPING = {
    "Bedroom 1.jpeg": "bedroom-1.jpeg",
    "Bedroom 1 balcony.jpeg": "bedroom-1-balcony.jpeg",
    "Bedroom 2.jpeg": "bedroom-2.jpeg",
    "Bedroom 3.jpeg": "bedroom-3.jpeg",
    "Bedroom 3 2.jpeg": "bedroom-3-alt.jpeg",        # second angle of bedroom 3
    "Bedroom 3 -2.jpeg": "bedroom-3-sitting.jpeg",   # in-room sitting corner
    "Bedroom 3 Balcony.jpeg": "bedroom-3-balcony.jpeg",
    "Bedroom 3 bathroom.jpeg": "bathroom-1.jpeg",    # attached bathroom
    "1st floor Passage.jpeg": "passage.jpeg",
    "Bonfire Place.jpeg": "bonfire.jpeg",
}

MAX_W = 1920
QUALITY = 82

for src_name, dst_name in MAPPING.items():
    src_path = os.path.join(SRC, src_name)
    dst_path = os.path.join(DST, dst_name)
    im = Image.open(src_path).convert("RGB")
    if im.width > MAX_W:
        ratio = MAX_W / im.width
        im = im.resize((MAX_W, round(im.height * ratio)), Image.LANCZOS)
    im.save(dst_path, "JPEG", quality=QUALITY, optimize=True, progressive=True)
    kb = os.path.getsize(dst_path) // 1024
    print(f"{src_name:32s} -> {dst_name:28s} {im.size} {kb} KB")

print("\nDone.")
