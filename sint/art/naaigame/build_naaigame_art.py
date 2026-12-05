#!/usr/bin/env python3
"""Bouwt art/naaigame_art.js (window.NAAI_ART met data-URI's) uit de stijl-A-art in art/game/.
Data-URI's omdat WebGL plaatjes via file:// anders weigert. Draai opnieuw als de art-thread iets ververst:
    python3 art/naaigame/build_naaigame_art.py
"""
import base64, json, os
ART = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # .../escaperoom/art
G = os.path.join(ART, 'game')
# sleutel in de game -> (bestand, extra opties). scale = vooraf pixel-scherp vergroten; fw/fh = spritesheet
LIJST = {
    'kamer_hd':       ('woonkamer_bakboord.png', {}),
    'jopie_naai_hd':  ('jopie_naait.png', {'fw': 128, 'fh': 128}),
    'jopie_stil_hd':  ('jopie_naait_stil.png', {}),
    'vera_idle_hd':   ('vera_idle.png', {}),
    'vera_juich_hd':  ('vera_juich.png', {'fw': 128, 'fh': 128}),
    'vera_schrik_hd': ('vera_schrik.png', {'fw': 128, 'fh': 128}),
    'paspop_hd':      ('paspop.png', {}),
    'catwalk_hd':     ('catwalk.png', {}),
    'jopie_loop_hd':  ('jopie_catwalk.png', {'fw': 128, 'fh': 128}),
    'coco_zwaai_hd':  ('../cast/coco_zwaai_anim.png', {'fw': 128, 'fh': 128}),
    'pieture_juich_hd': ('../cast/pieture_juich.png', {}),
    'kleding_0':      ('../naaigame/kleding/rok.png', {}),
    'kleding_1':      ('../naaigame/kleding/blouse.png', {}),
    'kleding_2':      ('../naaigame/kleding/jas.png', {}),
    'handen':         ('objecten/handen.png', {'scale': 3}),
    'speld':          ('objecten/speld.png', {'scale': 2.5}),
    'knoop':          ('objecten/knoop_rood.png', {'scale': 1}),
    'lover':          ('objecten/lovertje.png', {'scale': 1.25}),
    'voet':           ('objecten/naaivoet.png', {'scale': 1.5}),
}
out = {}
for k, (f, opt) in LIJST.items():
    p = os.path.join(G, f)
    if not os.path.exists(p):
        print('ontbreekt (reserve-art blijft):', f); continue
    out[k] = dict(opt, src='data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode())
js = 'window.NAAI_ART = ' + json.dumps(out) + ';\n'
open(os.path.join(ART, 'naaigame_art.js'), 'w').write(js)
print('naaigame_art.js:', len(out), 'plaatjes,', len(js) // 1024, 'KB')
