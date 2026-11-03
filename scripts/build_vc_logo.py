#!/usr/bin/env python3
"""Build vc-logo.svg from vg-logo.svg: monogram G→C, script 'Cottage'→'Cottages'.

The C mirrors the G's own arc geometry (same bowl, same flared terminals,
no crossbar) so the letter style stays consistent with the V.
"""
import pathlib

src = pathlib.Path("public/images/vg-logo.svg").read_text()

# ── 1. Replace the letter-G group with a letter-C group ──────────────────
OLD_G = '''    <!-- ================= LETTER "G" ================= -->
    <g id="letter-g">
      <path d="M 672,225 L 685,328 L 670,330 C 648,268 595,238 532,238 C 438,238 382,310 382,410 C 382,512 445,572 538,572 C 595,572 638,545 654,488 L 658,442 L 615,436 L 615,420 L 732,420 L 732,436 L 698,442 L 676,555 C 635,584 585,598 530,598 C 408,598 330,520 330,410 C 330,295 415,210 535,210 C 585,210 628,225 656,240 L 664,225 Z" fill="url(#gold-main)" stroke="url(#gold-dark)" stroke-width="2.5" stroke-linejoin="round" />
      <!-- Inner Highlight Arc on G -->
      <path d="M 530,224 C 418,224 352,302 352,410 C 352,512 418,584 530,584" fill="none" stroke="#FFF6C2" stroke-width="2.5" opacity="0.6" />
    </g>'''

NEW_C = '''    <!-- ================= LETTER "C" ================= -->
    <g id="letter-c">
      <path d="M 672,595 L 685,492 L 670,490 C 648,552 595,582 532,582 C 438,582 382,510 382,410 C 382,308 445,248 538,248 C 595,240 648,268 670,330 L 685,328 L 672,225 L 664,225 L 656,240 C 628,225 585,210 535,210 C 415,210 330,295 330,410 C 330,520 408,598 530,598 C 585,598 635,584 676,555 L 664,595 Z" fill="url(#gold-main)" stroke="url(#gold-dark)" stroke-width="2.5" stroke-linejoin="round" />
      <!-- Inner Highlight Arc on C -->
      <path d="M 530,224 C 418,224 352,302 352,410 C 352,512 418,584 530,584" fill="none" stroke="#FFF6C2" stroke-width="2.5" opacity="0.6" />
    </g>'''

assert OLD_G in src, "letter-G block not found verbatim"
src = src.replace(OLD_G, NEW_C)

# ── 2. Emblem comment: INSIDE G → INSIDE C ────────────────────────────────
src = src.replace("MOUNTAINS &amp; TREES (INSIDE G)", "MOUNTAINS &amp; TREES (INSIDE C)")
src = src.replace("MOUNTAINS & TREES (INSIDE G)", "MOUNTAINS & TREES (INSIDE C)")

# ── 3. Script wordmark: Cottage → Cottages (slightly smaller to fit) ─────
src = src.replace('x="722" y="515"', 'x="700" y="522"', 1)
src = src.replace('font-size="145"', 'font-size="118"', 1)
src = src.replace(">Cottage</text>", ">Cottages</text>", 1)

out = pathlib.Path("public/images/vc-logo.svg")
out.write_text(src)
pathlib.Path("public/images/vg-logo.svg").unlink()
print("written", out, out.stat().st_size, "bytes")
