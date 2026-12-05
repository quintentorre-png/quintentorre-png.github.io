# Nieuwe versie-stempel: zet window.BUILD en ?v=... achter alle eigen scripts/css in index.html,
# zodat browsers (en GitHub Pages) nooit een oude versie uit de cache laten zien. Draai: python3 js/bump.py
import os, re, time
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
v = time.strftime('%Y%m%d%H%M%S'); s = open('index.html').read()
s = re.sub(r"window\.BUILD = '[^']*';", f"window.BUILD = '{v}';", s)
s = re.sub(r'((?:src|href)="(?!https?:)[^"?]+\.(?:js|css))(\?v=[^"]*)?"', lambda m: f'{m.group(1)}?v={v}"', s)
open('index.html', 'w').write(s); print('BUILD', v)
