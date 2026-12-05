# Maakt js/crops.js: de randen rond elke figuur (nodig als de show via file:// draait). Draai: python3 js/maakcrops.py
# Strips (breedte = n x hoogte) krijgen de rand van alle frames samen, binnen één frame.
import glob, json, os
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
out = {}
try:
    FJ = json.load(open('art/film/film.json'))
except Exception:
    FJ = {}
for f in sorted(glob.glob('art/cast/*.png') + glob.glob('art/film/*.png')):
    im = Image.open(f).convert('RGBA'); A = im.getchannel('A').point(lambda a: 255 if a > 20 else 0)
    n = round(im.width / im.height)
    meta = FJ.get(f[4:], {}) if isinstance(FJ, dict) else {}
    if meta.get('frames', 1) > 1: n = meta['frames']
    if n >= 2 and im.width % n == 0 and ('art/cast/' in f or meta.get('frames', 1) > 1):
        fw = im.width // n; boxes = [A.crop((i * fw, 0, (i + 1) * fw, im.height)).getbbox() for i in range(n)]
        boxes = [b for b in boxes if b]
        if not boxes: continue
        bb = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
        out[f] = [bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1], n]
        continue
    bb = A.getbbox()
    if bb and (bb[2]-bb[0] < im.width or bb[3]-bb[1] < im.height): out[f] = [bb[0], bb[1], bb[2]-bb[0], bb[3]-bb[1]]
open('js/crops.js', 'w').write('window.CROPS = ' + json.dumps(out) + ';\n')
print(len(out), 'crops')
