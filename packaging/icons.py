#!/usr/bin/env python3
"""Makes the Linux hicolor icon set from assets/dreamcraft_icon.png (512 px), with one .attribution
file per size. Run after changing the icon:  python3 packaging/icons.py   (needs Pillow)"""
import os, datetime
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAME = 'dreamcraft.png'
src = Image.open(os.path.join(ROOT, 'assets/dreamcraft_icon.png')).convert('RGBA')
for s in (16, 24, 32, 48, 64, 128, 256, 512):
    d = os.path.join(ROOT, f'assets/app-icon/hicolor/{s}x{s}/apps')
    os.makedirs(d, exist_ok=True)
    src.resize((s, s), Image.LANCZOS).save(os.path.join(d, NAME), optimize=True)
    with open(os.path.join(d, NAME + '.attribution'), 'w') as f:
        f.write(f"""asset:        {NAME}
title:        DreamCraft app icon, Linux hicolor {s}x{s}
author:       Anavrin and the DreamCraft contributors
source:       original work (assets/dreamcraft.vectorcraft)
license:      MIT OR Apache-2.0
license-file: LICENSE-MIT, LICENSE-APACHE
added:        {datetime.date.today().isoformat()} by Anavrin and the DreamCraft contributors (icon sizes)
notes:        Resized from assets/dreamcraft_icon.png by packaging/icons.py.
""")
