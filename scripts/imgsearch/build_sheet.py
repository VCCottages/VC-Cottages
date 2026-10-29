#!/usr/bin/env python3
"""Download candidate images + build labeled contact sheets for visual verification."""
import json, os, urllib.request

BASE = "/home/z/my-project/scripts/imgsearch"
CANDS = {
    "villa": ["01b5ca73eca9.jpg", "650fcdf77650.jpeg", "afc14fb76dd4.jpg", "e5d4b9a27a46.jpg",
              "634ed6c9b0b2.jpeg", "3a80774707cd.jpeg", "c1971fc78688.jpg"],
    "tea":   ["b467309a418c.jpeg", "56949b750b89.jpg", "81e6da8b2a9a.jpg", "d7849655a427.jpeg"],
    "mist":  ["f1003a33bfdb.jpg", "0f840c4b9c34.png", "feedbe2cfb4f.jpg", "562ff0bfcf5d.jpg"],
    "living":["5681d82fc8bd.jpg", "c806d94ddffb.jpg", "2a114105badd.jpeg", "357dca0d23cf.jpg"],
    "bed":   ["5825f7654d29.jpeg", "fc91b8486684.jpeg", "ef656fd952e9.jpeg", "3f9de6f1608b.jpeg",
              "6fcc521c8e4a.jpeg", "e6feab310259.jpg", "7b395fb15d89.jpg"],
    "dining":["29aa0d07a420.jpeg", "ceb38647aba3.jpeg", "393e40c8f23e.jpg"],
    "porch": ["7af71cb70c60.jpg", "d02cb99cb7ae.jpg", "cc3b899a927b.jpg", "ae659a751b22.png"],
    "train": ["330ed2df1c1b.jpg", "cecaed4d2f15.jpg", "df96e3166487.jpg", "a54501dbbe5b.jpg"],
    "garden":["84b63c325c5e.jpg", "744910676b2d.jpg", "255817a27572.jpg", "7da72bc44912.jpg"],
}

os.makedirs(f"{BASE}/dl", exist_ok=True)
ok, fail = [], []
for cat, files in CANDS.items():
    for f in files:
        url = f"https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/{f}"
        dest = f"{BASE}/dl/{cat}_{f}"
        if os.path.exists(dest):
            ok.append(dest); continue
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=30) as r, open(dest, "wb") as w:
                w.write(r.read())
            ok.append(dest)
        except Exception as e:
            fail.append((dest, str(e)))
print(f"downloaded {len(ok)}, failed {len(fail)}")
for f, e in fail: print("FAIL", f, e)

from PIL import Image, ImageDraw
TH_W, TH_H, LABEL_H = 320, 200, 26
def sheet(items, out):
    cols = 4
    rows = (len(items) + cols - 1) // cols
    W, H = cols * TH_W, rows * (TH_H + LABEL_H)
    im = Image.new("RGB", (W, H), "#ffffff")
    d = ImageDraw.Draw(im)
    for i, p in enumerate(items):
        try:
            t = Image.open(p).convert("RGB")
        except Exception:
            continue
        t.thumbnail((TH_W, TH_H))
        x = (i % cols) * TH_W
        y = (i // cols) * (TH_H + LABEL_H)
        im.paste(t, (x + (TH_W - t.width)//2, y + (TH_H - t.height)//2))
        name = os.path.basename(p).replace("dl/", "")
        d.text((x + 6, y + TH_H + 5), name[:46], fill="#000000")
    im.save(out, quality=82)
    print("sheet:", out, im.size)

all_items = []
for cat, files in CANDS.items():
    for f in files:
        p = f"{BASE}/dl/{cat}_{f}"
        if os.path.exists(p): all_items.append(p)
# two sheets to keep resolution readable
sheet(all_items[:18], f"{BASE}/sheet1.jpg")
sheet(all_items[18:], f"{BASE}/sheet2.jpg")
