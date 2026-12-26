"""gon-phong.py: làm nhẹ phông chữ mà không đổi nét chữ.

1) Cormorant Garamond: tách đúng độ đậm web đang dùng.

File gốc của Google (cormorant-<kiểu>-<nhóm>.woff2) là variable font, mang theo mọi độ đậm 300 đến 700.
Web chỉ dùng 500 (thường + nghiêng) ở mọi trang và 600 (thường) ở vài bảng giá, nên cắt ra từng file tĩnh.
Nét chữ giữ nguyên như bản gốc ở đúng độ đậm đó. Bỏ thêm tính năng phân số (frac, numr, dnom), web không dùng.
File gốc vẫn giữ trong public/fonts/ cho độ đậm 300 và 400 (fonts.css trỏ về).

2) Be Vietnam Pro: bản -dt cho điện thoại (fonts-bvp.css, @media (pointer: coarse)). Bỏ hinting, tức phần chỉnh nét
cho màn hình Windows độ phân giải thấp, chiếm nửa dung lượng mà điện thoại không dùng. Máy tính vẫn tải file gốc.

Chạy từ thư mục site/:  python scripts/gon-phong.py     (cần: pip install fonttools brotli)
Đổi nội dung file phông thì ĐẶT TÊN MỚI: /fonts/ được trình duyệt giữ rất lâu.
"""
import os
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

THU_MUC = 'public/fonts/'
CAN = [('normal', 500), ('normal', 600), ('italic', 500)]
BO = {'frac', 'numr', 'dnom'}


def cat(phong, ra, hinting=True):
    co = {r.FeatureTag for k in ('GSUB', 'GPOS') if k in phong for r in phong[k].table.FeatureList.FeatureRecord}
    o = Options()
    o.flavor = 'woff2'
    o.hinting = hinting
    o.layout_features = sorted(co - BO)
    o.notdef_outline = True
    s = Subsetter(o)
    s.populate(unicodes=phong.getBestCmap().keys())
    s.subset(phong)
    phong.flavor = 'woff2'
    phong.save(ra)


def bao(goc, moi):
    print(f'{moi}: {os.path.getsize(goc):,} -> {os.path.getsize(moi):,} byte')


for kieu, dam in CAN:
    for nhom in ('vn', 'latin-ext', 'latin'):
        goc = f'{THU_MUC}cormorant-{kieu}-{nhom}.woff2'
        moi = f'{THU_MUC}cormorant-{kieu}-{dam}-{nhom}.woff2'
        phong = instantiateVariableFont(TTFont(goc), {'wght': dam})
        cat(phong, moi)
        bao(goc, moi)

for dam in (400, 500, 600):
    for nhom in ('vn', 'latin'):
        goc = f'{THU_MUC}bevietnam-{dam}-{nhom}.woff2'
        moi = f'{THU_MUC}bevietnam-{dam}-{nhom}-dt.woff2'
        cat(TTFont(goc), moi, hinting=False)
        bao(goc, moi)
