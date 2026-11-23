#!/usr/bin/env python3
"""
Co-opkaart: haalt per initiatief een kleine afbeelding op van de eigen website
(de deelafbeelding die sites zelf aanwijzen voor links: og:image / twitter:image).
Resultaat: img/<id>.jpg (480x300) en data/afbeeldingen.json.
Initiatieven zonder bruikbare afbeelding krijgen op de kaart automatisch het themavlak.

    python3 scripts/haal_afbeeldingen.py
"""
import json, re, io, sys, hashlib, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "img"; IMG.mkdir(exist_ok=True)
UA = {"User-Agent": "Mozilla/5.0 (compatible; Co-opkaart/0.1; +MeentCoop)"}
SKIP = ("google.", "facebook.com", "instagram.com", "maps.amsterdam.nl", "linkedin.", "wooncooperatiesamsterdam.org")


def get(url, n=1_500_000, timeout=10):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read(n), r.geturl(), r.headers.get("Content-Type", "")


def zoek_beeld(site):
    html, final, ct = get(site, 600_000)
    if "html" not in ct:
        return None
    h = html.decode("utf-8", "ignore")
    for pat in [r'<meta[^>]+property=["\']og:image(?::secure_url)?["\'][^>]+content=["\']([^"\']+)',
                r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image',
                r'<meta[^>]+name=["\']twitter:image["\'][^>]+content=["\']([^"\']+)',
                r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+name=["\']twitter:image']:
        m = re.search(pat, h, re.I)
        if m:
            return urllib.parse.urljoin(final, m.group(1).replace("&amp;", "&"))
    return None


def maak_thumb(data):
    im = Image.open(io.BytesIO(data))
    if im.width < 200 or im.height < 120:
        return None
    im = im.convert("RGB")
    W, H = 480, 300
    r = max(W / im.width, H / im.height)
    im = im.resize((max(W, int(im.width * r)), max(H, int(im.height * r))), Image.LANCZOS)
    l, t = (im.width - W) // 2, (im.height - H) // 2
    im = im.crop((l, t, l + W, t + H))
    # bijna egale plaatjes (alleen logo op wit) overslaan
    if len(set(im.resize((16, 10)).getdata())) < 6:
        return None
    out = io.BytesIO(); im.save(out, "JPEG", quality=68, optimize=True, progressive=True)
    return out.getvalue()


def verwerk(site):
    try:
        b = zoek_beeld(site)
        if not b:
            return site, None
        data, _, ct = get(b, 8_000_000, 15)
        th = maak_thumb(data)
        if not th:
            return site, None
        naam = hashlib.sha1(site.encode()).hexdigest()[:12] + ".jpg"
        (IMG / naam).write_bytes(th)
        return site, {"bestand": "img/" + naam, "bron": b}
    except Exception as e:
        return site, None


def norm(u):
    u = (u or "").strip()
    if not u:
        return ""
    if not re.match(r"https?://", u):
        u = "https://" + u
    return u


def main():
    d = json.loads((ROOT / "data" / "initiatieven.json").read_text())
    cache_f = ROOT / "data" / "afbeeldingen.json"
    cache = json.loads(cache_f.read_text()) if cache_f.exists() else {}
    sites = sorted({norm(i.get("website")) for i in d["initiatieven"]} - {""})
    sites = [s for s in sites if not any(k in s for k in SKIP) and s not in cache]
    print(len(sites), "websites te bekijken")
    with ThreadPoolExecutor(24) as ex:
        for n, (site, res) in enumerate(ex.map(verwerk, sites)):
            cache[site] = res
            if n % 50 == 0:
                print(n, file=sys.stderr)
    cache_f.write_text(json.dumps(cache, ensure_ascii=False, indent=0))
    print("met afbeelding:", sum(1 for v in cache.values() if v))


if __name__ == "__main__":
    main()
