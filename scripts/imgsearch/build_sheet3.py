#!/usr/bin/env python3
import os
from PIL import Image, ImageDraw

BASE = "/home/z/my-project/scripts/imgsearch"
CANDS = {
    "train2": ["b092ac706142.jpg", "e291546c585f.jpg", "d2f12b32df25.jpg",
               "3b3de018c4a0.jpg", "e231347f4b79.jpg", "54f28b6510f3.jpg"],
    "bed2":   ["337ca1ed5a36.jpg", "3dd605f77114.jpg", "b19eeec8188d.jpg",
               "5eccef490b9e.jpg", "e75d44f1aec4.jpg", "75a3561e5f87.jpg"],
}
import urllib.request
for cat, files in CANDS.items():
    for f in files:
        dest = f"{BASE}/dl/{cat}_{f}"
        if os.path.exists(dest): continue
        url = f"https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/{f}"
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=30) as r, open(dest, "wb") as w:
                w.write(r.read())
        except Exception as e:
            print("FAIL", dest, e)

TH_W, TH_H, LABEL_H = 320, 200, 26
items = [f"{BASE}/dl/{c}_{f}" for c, fs in CANDS.items() for f in fs if os.path.exists(f"{BASE}/dl/{c}_{f}")]
cols = 4
rows = (len(items) + cols - 1) // cols
im = Image.new("RGB", (cols * TH_W, rows * (TH_H + LABEL_H)), "#ffffff")
d = ImageDraw.Draw(im)
for i, p in enumerate(items):
    try:
        t = Image.open(p).convert("RGB"); t.thumbnail((TH_W, TH_H))
    except Exception: continue
    x, y = (i % cols) * TH_W, (i // cols) * (TH_H + LABEL_H)
    im.paste(t, (x + (TH_W - t.width)//2, y + (TH_H - t.height)//2))
    d.text((x + 6, y + TH_H + 5), os.path.basename(p)[:46], fill="#000000")
im.save(f"{BASE}/sheet3.jpg", quality=82)
print("sheet3 done", im.size)
