# Echte foto -> pixel-nachtplaat met sneeuw, zonder harde lucht-uitsnede (zachte maskers), zodat de plek herkenbaar blijft.
#   python3 tools/foto2nacht.py foto.png uit.png [--crop x0,y0,x1,y1] [--w 480] [--kleuren 64] [--al-nacht] [--horizon .7]
#   --al-nacht: foto is al een nachtfoto -> alleen pixelen, iets koeler, gras wordt sneeuw.
import sys, numpy as np
from PIL import Image, ImageFilter
src, dst = sys.argv[1], sys.argv[2]; A = sys.argv[3:]
def opt(n, d, f=float): return f(A[A.index(n) + 1]) if n in A else d
crop = tuple(int(v) for v in A[A.index('--crop') + 1].split(',')) if '--crop' in A else None
W = opt('--w', 480, int); H = round(W * 9 / 16); K = opt('--kleuren', 64, int); hor = opt('--horizon', .7)
nacht = '--al-nacht' in A; LICHT = opt('--licht', 1.0)  # >1: grond (niet de lucht) lichter
rng = np.random.default_rng(5)
im = Image.open(src).convert('RGB')
if crop: im = im.crop(crop)
w, h = im.size; tw = min(w, round(h * 16 / 9)); th = round(tw * 9 / 16)
im = im.crop(((w - tw) // 2, (h - th) // 2, (w - tw) // 2 + tw, (h - th) // 2 + th))
im = im.resize((W * 2, H * 2), Image.LANCZOS).filter(ImageFilter.MedianFilter(3)).resize((W, H), Image.LANCZOS)
a = np.asarray(im).astype(float) / 255
r, g, b = a[..., 0], a[..., 1], a[..., 2]
lum = .3 * r + .59 * g + .11 * b
mx, mn = a.max(2), a.min(2); sat = (mx - mn) / (mx + 1e-4)
Y = (np.arange(H)[:, None] * np.ones((1, W))) / H
def blur(m, rad): return np.asarray(Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(rad))).astype(float) / 255
grass = (g > r * 1.05) & (g > b * 1.0) & (Y > hor - .05) & (lum > (.04 if nacht else .12))
if nacht:
    out = a ** 1.05 * np.array([.92, .95, 1.08])
    sky = np.zeros((H, W))
else:
    # zachte luchtkans: licht, blauwig of grijs, bovenin; gaten (bomen, gebouwen) blijven donker
    p = ((lum > .5) & ((b > r) | (sat < .18))).astype(float) * np.clip((hor + .08 - Y) / .12, 0, 1)
    sky = np.clip(blur(p, 1.2) * 1.15, 0, 1)
    if '--geenlucht' in A:  # vakken (uitvoer-coördinaten) met strengere lucht-test, bv. een lichte torenspits: x0,y0,x1,y1[;...]
        for v in A[A.index('--geenlucht') + 1].split(';'):
            x0, y0, x1, y1 = (int(t) for t in v.split(',')); sky[y0:y1, x0:x1] = (lum[y0:y1, x0:x1] > .6) * 1.0  # daar alleen echt licht = lucht
    L = np.clip(lum, 0, 1)
    grey = L[..., None]
    ground = (a * .5 + grey * .5) ** 1.45 * np.array([.55, .62, .95]) + np.array([.01, .015, .05])
    warm = ((r > g * 1.12) & (r > b * 1.15)).astype(float)
    wb = blur(warm, .8)[..., None]
    ground = ground * (1 - wb * .6) + (a ** 1.35 * np.array([.66, .40, .36])) * wb * .6
    skyc = np.stack([.03 + Y * .16, .045 + Y * .14, .15 + Y * .24], -1) + (lum[..., None] - .65) * np.array([.06, .06, .1])
    ground = np.clip(ground * LICHT, 0, 1)
    out = ground * (1 - sky[..., None]) + skyc * sky[..., None]
    st = (rng.random((H, W)) > .996) & (sky > .95); out[st] = [.85, .9, 1]
# sneeuw op gras en dichtbij de grond
tex = (.9 + .1 * rng.random((H, W)))[..., None]
snow = np.array([.70, .76, .90]) * tex * (.75 + .3 * np.clip(lum, 0, 1)[..., None])
gm = blur(grass.astype(float), .7)[..., None] * (0 if '--geensneeuw' in A else 1)  # --geensneeuw: groen blijft groen (hagen)
out = out * (1 - gm) + snow * gm
# sneeuwkapjes op randen waar boven lucht/donker en onder 'ding' begint (alleen bij dagfoto's)
if not nacht:
    sk = sky > .5
    cap = np.zeros((H, W), bool); cap[1:] = sk[:-1] & ~sk[1:]
    cap = cap & np.roll(cap, 1, 1) & np.roll(cap, -1, 1)          # alleen vlakke randen (daken), geen takjes
    cap = cap & np.roll(cap, 2, 1) & np.roll(cap, -2, 1)
    out[cap] = out[cap] * .35 + np.array([.82, .86, .97]) * .65
out = np.clip(out, 0, 1)
img = Image.fromarray((out * 255).astype(np.uint8))
img = img.quantize(colors=K, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
img.save(dst); print('ok', dst, img.size)
