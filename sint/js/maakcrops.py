# Maakt js/crops.js: de randen rond elke figuur (nodig als de show via file:// draait). Draai: python3 js/maakcrops.py
import glob, json, os
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
out = {}
for f in sorted(glob.glob('art/cast/*.png') + glob.glob('art/film/*.png')):
    im = Image.open(f).convert('RGBA'); bb = im.getchannel('A').point(lambda a: 255 if a > 20 else 0).getbbox()
    if bb and (bb[2]-bb[0] < im.width or bb[3]-bb[1] < im.height): out[f] = [bb[0], bb[1], bb[2]-bb[0], bb[3]-bb[1]]
open('js/crops.js', 'w').write('window.CROPS = ' + json.dumps(out) + ';\n')
print(len(out), 'crops')
