# Catwalk-muziek v5 = v4, maar akkoordstoten cool en spaarzaam: alleen ritmisch, steeds dezelfde ligging, kort en zacht.
# (puzzelstuk blijft v4) precies de opbouw van de eerste testjes (geluid/catwalk.py en catwalk_sint.py),
# maar netjes uitgevoerd: echte envelopes, gefilterde klanken, galm, schone mix en mastering.
#   3) muziek_puzzel_v4.mp3        160 s rustige halftime-lus voor onder de puzzel
#   1) muziek_catwalk_v4.mp3          32 s minimal catwalk-beat, 16 maten, loopt naadloos rond
#   2) muziek_catwalk_v4_sint.mp3     8 maten catwalk, 2 maten overgang, 'Sinterklaas kapoentje' 2x, slot
# Klanken komen uit catwalk2.py (zelfde map).   python3 catwalk4.py
import os, sys, subprocess
import numpy as np, soundfile as sf, pedalboard as pb, pyloudnorm as pyln
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import catwalk2 as c
from catwalk2 import SR, BEAT, BAR, S16, T, midi, filt, fade_out, db, kick, clap, hat, pluck, bell, riser, make_ir, conv, pingpong

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.dirname(HERE)
SW = .010                                   # klein beetje swing op de oneven 16en

def tok(rng):
    # het lens-tikje uit de eerste versie: doffe tok + klikje, maar schoon
    t = T(.12); f = 120 + 170 * np.exp(-t * 60)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .028) * np.minimum(1, t / .0006)
    x += filt(rng.standard_normal(len(t)), 'bandpass', [2200, 6500]) * np.exp(-t / .003) * .35
    return fade_out(x, 10)

def sub(f, d):
    # pulserende sub-bas: zuivere sinus + beetje 2e harmonische, zacht in en uit (geen klik)
    t = T(d + .06)
    env = np.minimum(1, t / .008) * np.where(t < d, np.exp(-t * 2.5), np.exp(-d * 2.5) * np.exp(-(t - d) / .02))
    x = np.sin(2 * np.pi * f * t) + .22 * np.sin(4 * np.pi * f * t)
    return fade_out(np.tanh(1.2 * x) * env, 5)

def stab(notes, rng, d=.6, bright=2200, dec=.18):
    # koele akkoord-stoot: ontstemde zagen, filter dat dichtgaat
    t = T(d); x = np.zeros(len(t))
    for n in notes:
        for det in (-.006, 0, .006):
            x += 2 * ((midi(n) * (1 + det) * t + rng.uniform()) % 1) - 1
    cut = 300 + bright * np.exp(-t / .06)
    x = c.tv_lowpass(x / (3 * len(notes)), cut); x = c.tv_lowpass(x, cut)
    return fade_out(filt(x, 'highpass', 150) * np.minimum(1, t / .004) * np.exp(-t / dec), 40)

# Het deuntje van de akkoordstoten: vast 2-maats ritme, akkoorden met stemvoering zodat de bovenste
# noot een melodietje vormt (Am: E E A | E A C A, F: F F A | F A C A, G: D D G | D G B G).
VOICE = {'Am': [(57, 60, 64), (60, 64, 69), (64, 69, 72)], 'F': [(57, 60, 65), (60, 65, 69), (65, 69, 72)],
         'G': [(55, 59, 62), (59, 62, 67), (62, 67, 71)], 'C': [(55, 60, 64), (60, 64, 67), (64, 67, 72)],
         'Dm': [(57, 62, 65), (62, 65, 69), (65, 69, 74)]}
RIFF = [[(3, 0), (6, 0), (10, 1)], [(2, 0), (6, 1), (11, 2), (14, 1)]]
RIFF_COOL = [[(6, 0)], [(3, 0), (10, 0)]]                          # v5: 1 stoot, dan 2; geen melodie      # (16e, stemming) maat a / maat b
def riff(B, rng, b0, chord, part, gain=1., bright=1300, dec=.11, bus='stab', pat=None):
    for k, v in (pat or RIFF_COOL)[part]:
        B.put(bus, stab(VOICE[chord][v], rng, .6 if dec < .3 else 1.2, bright, dec), b0 + k * S16 + (SW if k % 2 else 0),
              gain * (1 if v == 0 else .9) * rng.uniform(.93, 1), .12)

class Buses:
    def __init__(s, n, wrap): s.n = n; s.wrap = wrap; s.b = {}
    def put(s, bus, sig, pos, gain=1., pan=0.):
        x = s.b.setdefault(bus, np.zeros((s.n, 2)))
        a = (pan + 1) * np.pi / 4; st = np.stack([sig * np.cos(a), sig * np.sin(a)], 1) * np.sqrt(2) * gain
        i = int(round(pos * SR));
        if s.wrap: i %= s.n
        e = min(s.n, i + len(st)); x[i:e] += st[:e - i]
        if s.wrap and i + len(st) > s.n: x[:i + len(st) - s.n] += st[e - i:]

def fx(sig, fn, wrap):
    if not wrap: return fn(sig)
    n = len(sig); return fn(np.concatenate([sig, sig, sig]))[n:2 * n]

def catbar(B, rng, b0, root, clap_on=True, hats=True, sub_on=True, chord=None, part=0, kick_on=True):
    for q in range(4):
        if kick_on: B.put('kick', kick(rng), b0 + q * BEAT)
    if clap_on:
        for q in (1, 3): B.put('clap', clap(rng), b0 + q * BEAT, rng.uniform(.94, 1))
    if hats:
        for k in range(16):
            op = k % 8 == 6
            B.put('hat', hat(rng, .15 if op else .032), b0 + k * S16 + (SW if k % 2 else 0),
                  (.55 if op else (.8 if k % 4 == 2 else .42)) * rng.uniform(.88, 1.06), .22)
    for k in (3, 6, 11, 14): B.put('tok', tok(rng), b0 + k * S16 + (SW if k % 2 else 0), .9 * rng.uniform(.9, 1), -.28)
    if sub_on:
        for q in range(4): B.put('sub', sub(midi(root), BEAT * .42), b0 + q * BEAT + BEAT / 2)
    if chord: riff(B, rng, b0, chord, part)

def finish(B, n, wrap, target, name, rng, tail_fade=0.0, lufs=-12):
    rv_room = make_ir(.35, .004, 4000, rng, .7); rv_hall = make_ir(1.6, .02, 2800, rng, 1.0)
    x = dict(B.b)
    x['kick'] = filt(x['kick'], 'highpass', 30)
    if 'clap' in x: x['clap'] = x['clap'] + fx(filt(x['clap'], 'highpass', 500), lambda s: conv(s, rv_room), wrap) * .16
    x['hat'] = filt(x['hat'], 'highpass', 6500)
    if 'hatdark' in x: x['hat'] = filt(x['hat'], 'lowpass', 9000)
    if 'tok' in x: x['tok'] = x['tok'] + fx(x['tok'], lambda s: conv(s, rv_room), wrap) * .08
    if 'sub' in x: x['sub'] = filt(filt(x['sub'], 'highpass', 30), 'lowpass', 900)
    for k in ('stab', 'mel', 'glint', 'trans'):
        if k not in x: continue
        s = x[k]
        if k == 'mel': s = filt(filt(s, 'lowpass', 2600), 'highpass', 200)
        if k in ('stab', 'mel'): s = s + fx(s, lambda q: pingpong(q, 3 * S16, .3, lp=3000), wrap) * (.1 if k == 'stab' else .2)
        x[k] = s + fx(s, lambda q: conv(q, rv_hall), wrap) * ({'stab': .18, 'mel': .3, 'glint': .4}.get(k, .25))
    M = pyln.Meter(SR); ref = M.integrated_loudness(x['kick'])
    mix = np.zeros((n, 2))
    x.pop('hatdark', None)
    for k, v in x.items():
        L = M.integrated_loudness(v)
        if not np.isfinite(L): continue
        mix += v * db(target[k] - (L - ref))
    def master(s):
        s = (s / (np.abs(s).max() + 1e-9) * .5).astype(np.float32)
        return pb.Pedalboard([pb.HighpassFilter(25), pb.Compressor(threshold_db=-14, ratio=1.8, attack_ms=15, release_ms=150)])(s.T, SR).T
    out = fx(mix, master, wrap)
    out = out * db(lufs - M.integrated_loudness(out))
    out = fx(out, lambda s: pb.Pedalboard([pb.Limiter(threshold_db=-1.5, release_ms=90)])(s.astype(np.float32).T, SR).T, wrap) * db(-1.5)
    L2 = M.integrated_loudness(out)
    if L2 > lufs: out = out * db(lufs - L2)                     # alleen zachter, nooit harder na de limiter
    if tail_fade: k = int(SR * tail_fade); out[-k:] *= np.linspace(1, 0, k)[:, None] ** 2
    over = (np.abs(out) > db(-1)).mean(); out = np.clip(out, -db(-1), db(-1))
    wav = os.path.join(HERE, name + '.wav'); sf.write(wav, out, SR, subtype='PCM_16')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-b:a', '192k', os.path.join(OUT, name + '.mp3')], check=True)
    print(name, f'{n / SR:.1f}s LUFS {M.integrated_loudness(out):.1f} piek {20 * np.log10(np.abs(out).max()):.2f} geknipt {over:.4%}')

CHN = {33: 'Am', 29: 'F', 31: 'G', 36: 'C', 38: 'Dm'}

# 1) catwalk-beat, 16 maten, naadloos
def beat():
    rng = np.random.default_rng(3); n = int(round(16 * BAR * SR)); B = Buses(n, True)
    root = [33, 33, 29, 31]                                  # A1 A1 F1 G1 per 4 maten (zoals versie 1)
    for bar in range(16):
        r = root[bar // 4]
        catbar(B, rng, bar * BAR, r, clap_on=bar >= 2, hats=bar >= 1, sub_on=bar >= 2,
               chord=CHN[r] if bar >= 4 else None, part=bar % 2)
    finish(B, n, True, {'kick': 0, 'clap': -6, 'hat': -15, 'tok': -15, 'sub': -7, 'stab': -19}, 'muziek_catwalk_v5', rng)

# 1b) zelfde beat zonder intro-opbouw: elke maat vol, zodat hij eindeloos rond kan zonder dipje om de 32 s
def beat_lus():
    rng = np.random.default_rng(3); n = int(round(16 * BAR * SR)); B = Buses(n, True)
    root = [33, 33, 29, 31]
    for bar in range(16):
        r = root[bar // 4]; catbar(B, rng, bar * BAR, r, chord=CHN[r], part=bar % 2)
    finish(B, n, True, {'kick': 0, 'clap': -6, 'hat': -15, 'tok': -15, 'sub': -7, 'stab': -19}, 'muziek_catwalk_v5_lus', rng)

# 2) catwalk -> Sinterklaas kapoentje
KAP = [[(67, 1), (67, 1), (69, 1), (69, 1), (67, 2), (64, 2)],
       [(67, .5), (67, .5), (67, 1), (69, 1), (69, 1), (67, 2), (64, 2)],
       [(65, 1), (65, 1), (65, 1), (62, 1), (65, 2), (65, 2)],
       [(69, 1), (67, 1), (65, 1), (64, 1), (62, 2), (60, 2)]]
def sint():
    rng = np.random.default_rng(4); n = int(round((26 * BAR + 4.0) * SR)); B = Buses(n, False)
    root = [33, 33, 29, 31]
    for bar in range(8):                                     # deel 1: catwalk, zoals versie 1
        r = root[(bar // 2) % 4]
        catbar(B, rng, bar * BAR, r, clap_on=bar >= 1, chord=CHN[r] if bar >= 2 else None, part=bar % 2)
    b0 = 8 * BAR                                             # deel 2: overgang
    catbar(B, rng, b0, 31, chord='G', part=0)
    for k in range(16):                                      # maat 10: alleen hihat-rol die aanzwelt
        B.put('hat', hat(rng, .03), b0 + BAR + k * S16, .25 + .05 * k, .15)
    for k in range(8):
        B.put('hat', hat(rng, .025), b0 + BAR + 3 * BEAT + k * BEAT / 8, .7, -.1 + .03 * k)
    B.put('trans', riser(2 * BAR, rng), b0, .9)
    B.put('glint', bell(midi(84), 2.5), b0 + BAR + 3.5 * BEAT, .8, .2)
    bas = [36, 36, 29, 31]                                   # deel 3: C C F G (laatste maat C), zoals versie 1
    start = 10 * BAR
    for rep in range(2):
        for li, line in enumerate(KAP):
            lb = start + (rep * 4 + li) * 2 * BAR
            for m in range(2):
                r = 36 if (li == 3 and m == 1) else bas[li]
                catbar(B, rng, lb + m * BAR, r)
                if rep == 1 and m == 1: riff(B, rng, lb + m * BAR, CHN[r], 0, .7)   # 2e keer: deuntje zacht terug
            p = lb
            for nn, d in line:
                B.put('mel', pluck(midi(nn), min(1.5, d * BEAT + .45), .8), p, (.85 if rep == 0 else 1) * rng.uniform(.9, 1), -.1)
                if rep == 1 and d >= 2: B.put('glint', bell(midi(nn + 12), 1.6), p, .45, .3)
                p += d * BEAT
    end = 26 * BAR                                           # slot: één kick, C-akkoord, belletje, uitklinken
    B.put('kick', kick(rng), end); B.put('stab', stab([60, 64, 67, 72], rng, 1.2), end, 1.1)
    B.put('glint', bell(midi(84), 3.0), end, .8, .2)
    B.put('sub', sub(midi(36), 1.2), end, 1)
    finish(B, n, False, {'kick': 0, 'clap': -6, 'hat': -15, 'tok': -15, 'sub': -7, 'stab': -20,
                         'mel': -12, 'glint': -21, 'trans': -14}, 'muziek_catwalk_v5_sint', rng, tail_fade=1.5)

# 2b) alleen het kapoentje-deel (2x), naadloos rond: voor de film, na de intro van muziek_catwalk_v5_sint (die op maat 26 overgaat)
def sint_lus():
    rng = np.random.default_rng(4); n = int(round(16 * BAR * SR)); B = Buses(n, True)
    bas = [36, 36, 29, 31]
    for rep in range(2):
        for li, line in enumerate(KAP):
            lb = (rep * 4 + li) * 2 * BAR
            for m in range(2):
                r = 36 if (li == 3 and m == 1) else bas[li]
                catbar(B, rng, lb + m * BAR, r)
                if rep == 1 and m == 1: riff(B, rng, lb + m * BAR, CHN[r], 0, .7)
            p = lb
            for nn, d in line:
                B.put('mel', pluck(midi(nn), min(1.5, d * BEAT + .45), .8), p, (.85 if rep == 0 else 1) * rng.uniform(.9, 1), -.1)
                if rep == 1 and d >= 2: B.put('glint', bell(midi(nn + 12), 1.6), p, .45, .3)
                p += d * BEAT
    finish(B, n, True, {'kick': 0, 'clap': -6, 'hat': -15, 'tok': -15, 'sub': -7, 'stab': -20,
                        'mel': -12, 'glint': -21}, 'muziek_catwalk_v5_sint_lus', rng)

# 3) puzzelstuk: zelfde klanken en deuntje, maar halftime, zacht, donker, geen klap, weinig tikken.
#    80 maten = 160 s, naadloos; vijf delen van 16 maten zodat het niet zeurt.
def puzzel():
    rng = np.random.default_rng(9); n = int(round(80 * BAR * SR)); B = Buses(n, True)
    B.b['hatdark'] = np.zeros((n, 2))
    prog = {0: ['Am', 'Am', 'F', 'G'], 1: ['Am', 'Am', 'F', 'G'], 2: ['Dm', 'Am', 'F', 'G'], 3: ['Am', 'Am', 'F', 'G'], 4: ['Am', 'Am', 'F', 'G']}
    ROOT = {'Am': 33, 'F': 29, 'G': 31, 'Dm': 38}
    for bar in range(80):
        sec = bar // 16; ch = prog[sec][(bar % 16) // 4]; b0 = bar * BAR; r = ROOT[ch]
        kick_on = sec != 2
        if kick_on:
            for q in (0, 2): B.put('kick', filt(kick(rng), 'lowpass', 2500), b0 + q * BEAT, .9)
        if sec in (1, 3):                                      # zachte donkere achtsten
            for k in range(0, 16, 2): B.put('hat', hat(rng, .03), b0 + k * S16, (.5 if k % 4 == 2 else .25) * rng.uniform(.85, 1.05), .2)
        if sec == 2 or (sec == 3 and bar % 2):                 # houtje als enige tik in het middendeel
            B.put('tok', tok(rng), b0 + 3 * BEAT + 2 * S16, .7, -.25)
        if sec in (0, 4): B.put('tok', tok(rng), b0 + 14 * S16, .5, -.25)
        if bar % 4 == 0:                                       # lange sub per akkoord (4 maten), zacht ademend
            B.put('sub', longsub(midi(r), 4 * BAR), b0, 1)
        if sec in (0, 4) and bar % 4 == 0:                     # begin/eind: alleen een verre echo van het deuntje
            riff(B, rng, b0, ch, 0, .5, bright=450, dec=.5)
        if sec in (2, 3) or (sec == 1 and bar % 2 == 0):    # deel 1 alleen de eerste helft van het deuntje
            riff(B, rng, b0, ch, bar % 2, .8 if sec != 2 else 1., bright=800 if sec != 3 else 1200, dec=.45)
    finish(B, n, True, {'kick': 0, 'hat': -20, 'tok': -14, 'sub': -5, 'stab': -9, 'hatdark': -99}, 'muziek_puzzel_v4', rng,
           lufs=-17)

def longsub(f, d):
    t = T(d); env = np.minimum(1, t / .3) * np.clip((d - t) / .4, 0, 1) * (.8 + .2 * np.cos(2 * np.pi * t / (2 * BEAT)))
    return np.sin(2 * np.pi * f * t) * env * .8

if __name__ == '__main__':
    which = sys.argv[1:] or ['beat', 'sint']
    for w in which: globals()[w]()
