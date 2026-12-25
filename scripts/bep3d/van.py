"""Ảnh vân cho bếp mẫu: thu nhỏ ảnh ván ACC thật và ghép sàn gỗ. Chạy: python scripts/bep3d/van.py <thư mục mau-van/acc> <thư mục ra>"""
import sys, os, random
import numpy as np
from PIL import Image, ImageFilter
vao, ra = sys.argv[1:3]; os.makedirs(ra, exist_ok=True); random.seed(7)
os.makedirs(f'{ra}/nho', exist_ok=True)
for m in '411 2605 388 332 2615 407 2619 5007 5001 2620 5009'.split():
    im = Image.open(f'{vao}/{m}.webp').convert('RGB').resize((1280, 640), Image.LANCZOS); im.save(f'{ra}/{m}.webp', quality=80, method=6)
    im.crop((256, 96, 656, 496)).resize((112, 112), Image.LANCZOS).save(f'{ra}/nho/{m}.webp', quality=78, method=6) # ô chọn màu
# sàn: 8 hàng ván rộng 152 mm, dài 1,22 m, so le; ghép lặp khít hai chiều
W, H, R = 2048, 1024, 8; h = H // R
g = Image.open(f'{vao}/2605.webp').convert('RGB'); g = g.resize((2600, 1300), Image.LANCZOS); a = np.asarray(g).astype(float)
a = a / a.reshape(-1, 3).mean(0) # chỉ giữ vân
san = np.zeros((H, W, 3)); mau = np.array([178, 143, 108.])
le = [0, 700, 330, 1010, 180, 860, 480, 1240]
for r in range(R):
    for k in range(2):
        x0 = le[r] + k * 1024; y = random.randrange(0, 1300 - h); x = random.randrange(0, 2600 - 1024); o = a[y:y + h, x:x + 1024]
        if random.random() < .5: o = o[:, ::-1]
        if random.random() < .5: o = o[::-1]
        t = o ** .85 * mau * random.uniform(.92, 1.07) * np.array([1, random.uniform(.985, 1.012), random.uniform(.96, 1.03)])
        t[:1] *= .62; t[-1:] *= .62; t[1:2] *= .85; t[-2:-1] *= .85; t[:, :1] *= .6; t[:, -1:] *= .6
        san[r * h:(r + 1) * h, [(x0 + i) % W for i in range(1024)]] = t
Image.fromarray(np.clip(san, 0, 255).astype('uint8')).save(f'{ra}/san.webp', quality=80, method=6)
print({f: os.path.getsize(f'{ra}/{f}') // 1024 for f in sorted(os.listdir(ra)) if f != 'nho'})
