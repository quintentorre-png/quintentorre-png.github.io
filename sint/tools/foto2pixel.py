# Echte foto -> nachtplaat met sneeuw in pixel-stijl ("day for night"), zodat plekken herkenbaar blijven.
#   python3 tools/foto2pixel.py foto.png uit.png [--crop x0,y0,x1,y1] [--horizon 0.55] [--w 480] [--kleuren 56] [--sneeuw 1]
import sys, numpy as np
from PIL import Image, ImageFilter
src, dst = sys.argv[1], sys.argv[2]; A = sys.argv[3:]
def opt(n, d, f=float): return f(A[A.index(n) + 1]) if n in A else d
crop = tuple(int(v) for v in A[A.index('--crop') + 1].split(',')) if '--crop' in A else None
hor = opt('--horizon', .55); W = opt('--w', 480, int); H = W * 9 // 16; K = opt('--kleuren', 56, int); SN = opt('--sneeuw', 1.0)
rng = np.random.default_rng(7)
im = Image.open(src).convert('RGB')
if crop: im = im.crop(crop)
w, h = im.size; tw = min(w, int(h * 16 / 9)); th = int(tw * 9 / 16)
im = im.crop(((w - tw) // 2, (h - th) // 2, (w - tw) // 2 + tw, (h - th) // 2 + th))
im = im.resize((W * 2, H * 2), Image.LANCZOS).filter(ImageFilter.MedianFilter(3)).resize((W, H), Image.LANCZOS)
a = np.asarray(im).astype(float) / 255
r, g, b = a[..., 0], a[..., 1], a[..., 2]
lum = .3 * r + .59 * g + .11 * b
mx, mn = a.max(2), a.min(2); sat = (mx - mn) / (mx + 1e-4)
Y = np.arange(H)[:, None] * np.ones((1, W)) / H
# lucht: van boven af naar beneden, alles wat licht/grijs/blauw is tot de eerste 'echte' pixel
skyish = (((lum > .36) & (sat < .32)) | ((b > r + .03) & (lum > .32))) & (Y < hor + .03)
sky = np.zeros((H, W), bool)
for x in range(W):
    y = 0
    while y < H and skyish[y, x]: sky[y, x] = True; y += 1
sky = np.asarray(Image.fromarray((sky * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))) > 127
# day for night: donkerder, kouder, minder verzadigd, contrast iets op
L = np.clip(lum, 0, 1) ** 1.25
grey = L[..., None]
base = a * .45 + grey * .55
out = base ** 1.35 * np.array([.50, .58, .88]) + np.array([.01, .02, .06])
greenish = (g > r * 1.04) & (g > b * .98) & ~sky
grass = greenish & (Y >= hor)
trees = greenish & (Y < hor)
out[trees] = (out[trees] * np.array([.75, .95, .95]))
# baksteen en warme kleuren iets warmer houden (lantaarnlicht)
warm = (r > g * 1.12) & (r > b * 1.12) & ~sky
out[warm] = out[warm] * .4 + (a[warm] ** 1.3 * np.array([.62, .38, .34])) * .6
# sneeuw op gras / grond dichtbij
if SN > 0:
    tex = (.9 + .1 * rng.random((H, W)))[..., None]
    snow = np.array([.74, .79, .92]) * tex * (.8 + .25 * L[..., None])
    out[grass] = snow[grass]
# lucht: nachtverloop + sterren + zachte wolken van het origineel
skyc = np.stack([.025 + Y * .17, .04 + Y * .15, .14 + Y * .25], -1) + (lum[..., None] - .5) * np.array([.05, .05, .08])
st = rng.random((H, W)) > .995; skyc[st] = [.86, .9, 1]
out[sky] = skyc[sky]
# sneeuwkapjes
if SN > 0:
    cap = np.zeros((H, W), bool)
    for x in range(W):
        for y in range(1, H):
            if sky[y - 1, x] and not sky[y, x]: cap[y:y + 2, x] = True
    out[cap] = out[cap] * .3 + np.array([.8, .85, .96]) * .7
out = np.clip(out, 0, 1)
img = Image.fromarray((out * 255).astype(np.uint8))
img = img.quantize(colors=K, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
img.save(dst); print('ok', dst, img.size)
