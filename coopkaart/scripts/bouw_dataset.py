#!/usr/bin/env python3
"""
Co-opkaart: bouwt data/initiatieven.json opnieuw op uit de bronnen.

Draai dit één keer per maand:
    python3 scripts/bouw_dataset.py            # alles ophalen en opnieuw bouwen
    python3 scripts/bouw_dataset.py --offline  # alleen met bestanden in data/bronnen

Werkwijze (zelfde bronnen als de Monitor Gemeenschapseconomie van AmsterDOEN/O&S, 2025):
  1. Ophalen per bron (open data gemeente, websites, Google My Maps).
  2. Alles in hetzelfde formaat zetten.
  3. Adressen zonder coördinaten opzoeken via PDOK Locatieserver (gratis, van de overheid).
  4. Stadsdeel bepalen met de stadsdeelgrenzen van de gemeente.
  5. Dubbele punten samenvoegen.
  6. Handmatige toevoegingen (data/handmatig.json) en correcties eroverheen leggen.

Wijzigingen die in de beheerpagina worden gedaan, staan los hiervan opgeslagen
en blijven dus bestaan na een maandelijkse update.
"""
import json, re, sys, time, unicodedata, urllib.parse, urllib.request, datetime, hashlib, os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BRON = ROOT / "data" / "bronnen"
OFFLINE = "--offline" in sys.argv
UA = {"User-Agent": "Co-opkaart/0.1 (MeentCoop; maandelijkse update)"}
GEO_CACHE_F = BRON / "geocode_cache.json"
GEO_CACHE = json.loads(GEO_CACHE_F.read_text()) if GEO_CACHE_F.exists() else {}
VANDAAG = datetime.date.today().isoformat()

MAPS = "https://maps.amsterdam.nl/open_geodata/geojson_lnglat.php?KAARTLAAG={}&THEMA={}"
LAGEN = {
    "VOEDSELINITIATIEVEN": "voedselinitiatieven",
    "STADSLANDBOUW_PUNT": "voedselinitiatieven",
    "BUURTCOMPOST": "buurtcompost",
    "INDELING_STADSDEEL_EXWATER": "gebiedsindeling",
}
KML = {
    "buurtplatformen": "https://www.google.com/maps/d/kml?mid=1ziGFVUOD-X9OXVBdVUFjji5rTJEaO5Y&forcekml=1",
    "stadsdorpen": "https://www.google.com/maps/d/kml?mid=1zN2jCWMo2a97S_OPF5WOtvrpN12yG4w&forcekml=1",
}


def get(url, timeout=40):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "ignore")


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def schoon(s):
    return re.sub(r"\s+", " ", (s or "").replace("\xa0", " ")).strip(" ,")


# ---------- geocoding via PDOK ----------
def geocode(q):
    q = schoon(q)
    if not q:
        return None
    if q in GEO_CACHE:
        return GEO_CACHE[q]
    if OFFLINE:
        return None
    url = ("https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?rows=1&fq=gemeentenaam:(Amsterdam)&q="
           + urllib.parse.quote(q))
    try:
        d = json.loads(get(url, 20))
        docs = d["response"]["docs"]
        res = None
        if docs:
            m = re.match(r"POINT\(([\d.]+) ([\d.]+)\)", docs[0]["centroide_ll"])
            res = {"lng": float(m.group(1)), "lat": float(m.group(2)),
                   "type": docs[0].get("type"), "label": docs[0].get("weergavenaam")}
    except Exception as e:
        print("  geocode fout", q, e)
        res = None
    GEO_CACHE[q] = res
    time.sleep(0.05)
    return res


# ---------- stadsdeel bepalen ----------
STADSDELEN = []


def laad_stadsdelen():
    f = BRON / "INDELING_STADSDEEL_EXWATER.geojson"
    d = json.loads(f.read_text())
    for ft in d["features"]:
        g = ft["geometry"]
        polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        STADSDELEN.append((ft["properties"]["Stadsdeel"], polys))


def in_ring(x, y, ring):
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / (yj - yi + 1e-15) + xi):
            inside = not inside
        j = i
    return inside


def stadsdeel(lat, lng):
    for naam, polys in STADSDELEN:
        for p in polys:
            if in_ring(lng, lat, p[0]) and not any(in_ring(lng, lat, h) for h in p[1:]):
                return naam
    # punt net in het water (kade, boot): neem dichtstbijzijnde stadsdeel
    best, bd = None, 9
    for naam, polys in STADSDELEN:
        for p in polys:
            for x, y in p[0][::5]:
                d = (x - lng) ** 2 + (y - lat) ** 2
                if d < bd:
                    best, bd = naam, d
    return best if bd < 0.0004 else None


# ---------- bronnen ----------
def item(naam, categorie, soort, adres="", lat=None, lng=None, website="", bron="", bron_url="",
         omschrijving="", precisie="adres"):
    return {"naam": schoon(naam), "categorie": categorie, "soort": soort, "omschrijving": schoon(omschrijving),
            "adres": schoon(adres), "lat": lat, "lng": lng, "website": schoon(website), "bron": bron,
            "bron_url": bron_url, "precisie": precisie}


def laag(naam):
    f = BRON / f"{naam}.geojson"
    if not OFFLINE:
        try:
            txt = get(MAPS.format(naam, LAGEN[naam]), 60)
            json.loads(txt)
            f.write_text(txt)
        except Exception as e:
            print("  kon laag niet verversen, gebruik oude versie:", naam, e)
    return json.loads(f.read_text())["features"]


def bron_voedsel():
    out = []
    for ft in laag("VOEDSELINITIATIEVEN"):
        p = ft["properties"]; lng, lat = ft["geometry"]["coordinates"][:2]
        oms = {"Sociaal restaurant": "Sociaal restaurant: samen eten voor weinig geld.",
               "Voedseluitgifte": "Uitgiftepunt voor voedselpakketten.",
               "Maaltijduitgifte": "Hier worden gratis maaltijden uitgedeeld.",
               "Voedselhub": "Verzamelt geredde voedseloverschotten en verdeelt ze.",
               "Voedselverbindingsplek": "Plek die voedselinitiatieven met elkaar verbindt."}.get(p["Soort"], "")
        out.append(item(p["Naam"], "voedsel", p["Soort"], p.get("Adres"), lat, lng, p.get("Meer_informatie"),
                        "Gemeente Amsterdam, kaart Voedselinitiatieven", "https://maps.amsterdam.nl/voedselinitiatieven/", oms))
    return out


def bron_stadslandbouw():
    out = []
    for ft in laag("STADSLANDBOUW_PUNT"):
        p = ft["properties"]; lng, lat = ft["geometry"]["coordinates"][:2]
        cat = "ontmoeten" if p["Soort"] == "Kinderboerderij" else "voedsel"
        oms = f"{p['Soort']}" + (f", opgezet door {schoon(p['Initiatiefnemer'])}." if schoon(p.get("Initiatiefnemer")) else ".")
        out.append(item(p["Naam"] or p["Soort"], cat, p["Soort"], p.get("Adres"), lat, lng, p.get("Meer_informatie"),
                        "Gemeente Amsterdam, kaart Stadslandbouw", "https://maps.amsterdam.nl/stadslandbouw/", oms))
    return out


def bron_compost():
    out = []
    for ft in laag("BUURTCOMPOST"):
        p = ft["properties"]; lng, lat = ft["geometry"]["coordinates"][:2]
        oms = {"Wormenhotel": "Wormenhotel: lever hier je groente- en fruitafval in voor buurtcompost.",
               "Draaicontainer": "Compostcontainer voor de buurt."}.get(p["Soort"], "Buurtcompost.")
        out.append(item(p["Naam"] or f"{p['Soort']} {p['Adres']}", "hergebruik", "Buurtcompost (" + p["Soort"].lower() + ")",
                        p.get("Adres"), lat, lng, p.get("Meer_informatie"),
                        "Gemeente Amsterdam, kaart Buurtcompost", "https://maps.amsterdam.nl/buurtcompost/", oms))
    return out


def bron_repaircafes():
    f = BRON / "repaircafes.json"
    if not OFFLINE:
        try:
            home = get("https://repaircafe.amsterdam/")
            slugs = sorted(set(re.findall(r'href="/cafe/([^"]+)"', home)))
            rc = []
            for s in slugs:
                h = get("https://repaircafe.amsterdam/cafe/" + s).replace('\\"', '"')
                naam = re.search(r'"@type":"[^"]*","name":"([^"]+)"', h) or re.search(r"<title>([^<|]+)", h)
                adr = re.search(r'"streetAddress":"([^"]+)"', h)
                wijk = re.search(r'"addressLocality":"([^"]+)"', h)
                rc.append({"slug": s, "naam": naam.group(1) if naam else s, "adres": adr.group(1) if adr else "",
                           "stadsdeel": wijk.group(1) if wijk else ""})
                time.sleep(0.2)
            f.write_text(json.dumps(rc, ensure_ascii=False, indent=1))
        except Exception as e:
            print("  repaircafés niet ververst:", e)
    out = []
    for r in json.loads(f.read_text()) if f.exists() else []:
        naam = r["naam"] if "repair" in r["naam"].lower() else f"Repair Café {r['naam']}"
        out.append(item(naam, "hergebruik", "Repair Café", r["adres"], website="https://repaircafe.amsterdam/cafe/" + r["slug"],
                        bron="Repair Cafés Amsterdam", bron_url="https://repaircafe.amsterdam/",
                        omschrijving="Vrijwilligers helpen je kapotte spullen te repareren."))
    return out


def bron_kml(naam, categorie, soort, oms):
    f = BRON / f"{naam}.kml"
    if not OFFLINE:
        try:
            f.write_text(get(KML[naam]))
        except Exception as e:
            print("  kml niet ververst:", naam, e)
    s = f.read_text(encoding="utf-8")
    out = []
    for pm in re.findall(r"<Placemark>(.*?)</Placemark>", s, re.S):
        n = re.search(r"<name>(.*?)</name>", pm, re.S)
        c = re.search(r"<coordinates>\s*([\d.\-]+),([\d.\-]+)", pm)
        a = re.search(r"<address>(.*?)</address>", pm, re.S)
        lat = lng = None
        if c:
            lng, lat = float(c.group(1)), float(c.group(2))
        out.append(item(re.sub(r"<!\[CDATA\[|\]\]>", "", n.group(1)) if n else soort, categorie, soort,
                        a.group(1) if a else "", lat, lng, bron=f"Google My Maps ({naam})",
                        bron_url=KML[naam].replace("kml?", "viewer?").replace("&forcekml=1", ""),
                        omschrijving=oms, precisie="straat"))
    return out


def bron_energie():
    """Lokale Energie Monitor 2023 (HIER). Alleen actieve Amsterdamse coöperaties.
    Locatie op postcodegebied (4 cijfers), zodat er nooit een privé-adres op de kaart komt."""
    f = BRON / "energiecooperaties_LEM2023.xlsx"
    if not f.exists():
        return []
    import openpyxl
    wb = openpyxl.load_workbook(f, read_only=True)
    out = []
    for blad, kolnaam, kolpc, kolstatus in [("LOKALE ENERGIECOÖPERATIES", 5, 6, 9), ("PRODUCTIECOÖPERATIES", 5, 6, 8)]:
        for r in wb[blad].iter_rows(values_only=True):
            if len(r) <= kolstatus or r[3] != "Amsterdam" or str(r[kolstatus]).strip() != "actief":
                continue
            naam = schoon(str(r[kolnaam]))
            if "windcentrale" in naam.lower():
                continue
            pc = re.match(r"(\d{4})", str(r[kolpc] or ""))
            if not pc:
                continue
            naam = re.sub(r"\s*(U\.?A\.?|Coöperatief|Coöperatieve Vereniging|cooperatie|Coöperatie)\s*\.?$", "", naam, flags=re.I).strip(" ,.")
            soort = "Energiecoöperatie" if blad.startswith("LOKALE") else "Zon-coöperatie"
            out.append(item(naam, "energie", soort, f"postcodegebied {pc.group(1)}",
                            bron="Lokale Energie Monitor 2023 (HIER)",
                            bron_url="https://www.hier.nu/lokale-energie-monitor-2023/burgercollectieven",
                            omschrijving=("Energiecoöperatie: buurtbewoners wekken samen duurzame energie op."
                                          if soort == "Energiecoöperatie" else "Coöperatie die samen zonnepanelen exploiteert."),
                            precisie="wijk") | {"_geo": pc.group(1) + " Amsterdam"})
    return out


def bron_minibiebs():
    """Minibiebs.nl: alle minibiebs in gemeente Amsterdam, met coördinaten van de detailpagina."""
    f = BRON / "minibiebs.json"
    if not OFFLINE:
        try:
            from concurrent.futures import ThreadPoolExecutor
            lijst = get("https://minibiebs.nl/gemeente/amsterdam/minibiebs-in-amsterdam.html")
            links = sorted(set(re.findall(r'href="((?:https://minibiebs\.nl)?/minibieb/[^"]+)"', lijst)))
            links = [l if l.startswith("http") else "https://minibiebs.nl" + l for l in links]

            def een(u):
                try:
                    h = get(u, 20)
                    la = re.search(r'latitude"?\s*:\s*"?([\d.]+)', h); lo = re.search(r'longitude"?\s*:\s*"?([\d.]+)', h)
                    t = re.search(r"<h1[^>]*>(.*?)</h1>", h, re.S) or re.search(r"<title>([^<|]+)", h)
                    return {"url": u, "naam": re.sub("<[^>]+>", "", t.group(1)).strip() if t else "Minibieb",
                            "lat": float(la.group(1)) if la else None, "lng": float(lo.group(1)) if lo else None}
                except Exception:
                    return None
            with ThreadPoolExecutor(12) as ex:
                rs = [r for r in ex.map(een, links) if r]
            f.write_text(json.dumps(rs, ensure_ascii=False, indent=0))
        except Exception as e:
            print("  minibiebs niet ververst:", e)
    out = []
    for r in json.loads(f.read_text()) if f.exists() else []:
        if r.get("lat"):
            out.append(item(r["naam"], "hergebruik", "Minibieb", "", r["lat"], r["lng"], r["url"],
                            "Minibiebs.nl", "https://minibiebs.nl/gemeente/amsterdam/minibiebs-in-amsterdam.html",
                            "Minibieb: neem een boek, breng een boek.", "straat"))
    return out


def bron_kringloop():
    f = BRON / "kringloop.html"
    if not OFFLINE:
        try:
            f.write_text(get("https://allekringloopwinkels.nl/noord-holland/amsterdam"))
        except Exception as e:
            print("  kringloop niet ververst:", e)
    if not f.exists():
        return []
    from bs4 import BeautifulSoup
    s = BeautifulSoup(f.read_text(), "html.parser")
    out = []
    for adr in s.select("[itemprop=streetAddress]"):
        blok = adr.find_parent(attrs={"itemscope": True}) or adr.parent.parent
        n = blok.select_one("[itemprop=name]") if blok else None
        if not n or not n.get_text(strip=True):
            continue
        out.append(item(n.get_text(strip=True), "hergebruik", "Kringloopwinkel", adr.get_text(" ", strip=True),
                        bron="Allekringloopwinkels.nl", bron_url="https://allekringloopwinkels.nl/noord-holland/amsterdam",
                        omschrijving="Kringloop- of tweedehandswinkel: spullen een tweede leven geven."))
    return out


def handmatig():
    f = ROOT / "data" / "handmatig.json"
    return json.loads(f.read_text()) if f.exists() else []


# ---------- samenvoegen ----------
def norm(n):
    n = slug(n)
    for w in ["stichting-", "vereniging-", "-amsterdam", "buurtplatform-", "platform-", "stadsdorp-"]:
        n = n.replace(w, "")
    return n


PC4 = {}


def main():
    laad_stadsdelen()
    f = BRON / "pc4_centra.json"
    if f.exists():
        PC4.update(json.loads(f.read_text()))
    alle = []
    for naam, fn in [("voedsel", bron_voedsel), ("stadslandbouw", bron_stadslandbouw), ("compost", bron_compost),
                     ("repaircafés", bron_repaircafes),
                     ("buurtplatformen", lambda: bron_kml("buurtplatformen", "ontmoeten", "Buurtplatform",
                                                          "Buurtplatform: bewoners die samen werken aan hun buurt.")),
                     ("stadsdorpen", lambda: bron_kml("stadsdorpen", "ontmoeten", "Stadsdorp",
                                                      "Stadsdorp: buren die naar elkaar omkijken, vooral voor ouderen.")),
                     ("energie", bron_energie), ("minibiebs", bron_minibiebs), ("kringloop", bron_kringloop), ("handmatig", handmatig)]:
        try:
            r = fn()
        except Exception as e:
            print("FOUT in bron", naam, e); r = []
        print(f"{naam:16} {len(r)}")
        alle += r

    # geocoderen
    niet = []
    for it in alle:
        if it.get("lat") is None:
            pc4 = it.pop("_geo", None)
            if pc4:
                c = PC4.get(pc4.split()[0])
                if c:
                    it["lat"], it["lng"] = c
                    continue
            q = it["adres"]
            if not q:
                niet.append(it); continue
            if "amsterdam" not in q.lower():
                q += ", Amsterdam"
            g = geocode(q)
            if g:
                it["lat"], it["lng"] = round(g["lat"], 6), round(g["lng"], 6)
                if it.get("precisie") == "wijk":
                    pass
                elif g.get("type") in ("weg", "woonplaats", "wijk", "buurt", "postcode"):
                    it["precisie"] = "straat" if g["type"] == "weg" else "wijk"
            else:
                niet.append(it)
    GEO_CACHE_F.write_text(json.dumps(GEO_CACHE, ensure_ascii=False, indent=0))
    alle = [i for i in alle if i.get("lat") is not None]

    # alleen binnen Amsterdam (stadsdelen) of handmatig
    for it in alle:
        it["lat"], it["lng"] = round(it["lat"], 6), round(it["lng"], 6)
        it["stadsdeel"] = it.get("stadsdeel") or stadsdeel(it["lat"], it["lng"]) or ""
    buiten = [i for i in alle if not i["stadsdeel"]]
    alle = [i for i in alle if i["stadsdeel"]]

    # ontdubbelen: zelfde genormaliseerde naam en dichtbij elkaar
    uniek = []
    for it in alle:
        dubbel = None
        for u in uniek:
            if norm(u["naam"]) == norm(it["naam"]) and abs(u["lat"] - it["lat"]) < 0.002 and abs(u["lng"] - it["lng"]) < 0.003:
                dubbel = u; break
        if dubbel:
            if it["soort"] not in dubbel["soort"]:
                dubbel["soort"] += ", " + it["soort"]
            for k in ("website", "omschrijving", "adres"):
                if not dubbel.get(k) and it.get(k):
                    dubbel[k] = it[k]
        else:
            uniek.append(it)

    # stabiele id's
    gezien = set()
    for it in uniek:
        base = slug(it["naam"])[:50] or "initiatief"
        i, n = base, 2
        while i in gezien:
            i = f"{base}-{n}"; n += 1
        gezien.add(i)
        it["id"] = i
        it.setdefault("afbeelding", "")
        it["bijgewerkt"] = VANDAAG

    # afbeeldingen van de eigen website (scripts/haal_afbeeldingen.py)
    af = ROOT / "data" / "afbeeldingen.json"
    beelden = json.loads(af.read_text()) if af.exists() else {}
    for it in uniek:
        w = it.get("website", "")
        w = w if not w or w.startswith("http") else "https://" + w
        b = beelden.get(w)
        if b and not it.get("afbeelding"):
            it["afbeelding"] = b["bestand"]
            it["afbeelding_bron"] = w

    uniek.sort(key=lambda x: (x["categorie"], x["naam"].lower()))
    uit = {"versie": VANDAAG, "aantal": len(uniek),
           "bronnen": sorted(set(i["bron"] for i in uniek)), "initiatieven": uniek}
    (ROOT / "data" / "initiatieven.json").write_text(json.dumps(uit, ensure_ascii=False, indent=1))
    with open(ROOT / "data" / "nog_te_plaatsen.csv", "w") as f:
        f.write("naam;categorie;soort;adres;reden\n")
        for it in niet:
            f.write(f"{it['naam']};{it['categorie']};{it['soort']};{it['adres']};geen locatie gevonden\n")
        for it in buiten:
            f.write(f"{it['naam']};{it['categorie']};{it['soort']};{it['adres']};buiten gemeente Amsterdam\n")
    from collections import Counter
    print("\nTotaal:", len(uniek), Counter(i["categorie"] for i in uniek))
    print("Niet geplaatst:", len(niet), " buiten Amsterdam:", len(buiten))


if __name__ == "__main__":
    main()
