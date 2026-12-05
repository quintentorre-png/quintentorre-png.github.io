# Catwalk-muziek v3: precies de opbouw van de eerste testjes (geluid/catwalk.py en catwalk_sint.py),
# maar netjes uitgevoerd: echte envelopes, gefilterde klanken, galm, schone mix en mastering.
#   1) muziek_catwalk_v3.mp3          32 s minimal catwalk-beat, 16 maten, loopt naadloos rond
#   2) muziek_catwalk_v3_sint.mp3     8 maten catwalk, 2 maten overgang, 'Sinterklaas kapoentje' 2x, slot
# Klanken komen uit catwalk2.py (zelfde map).   python3 catwalk3.py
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

def stab(notes, rng, d=.6):
    # koele akkoord-stoot: ontstemde zagen, filter dat dichtgaat
    t = T(d); x = np.zeros(len(t))
    for n in notes:
        for det in (-.006, 0, .006):
            x += 2 * ((midi(n) * (1 + det) * t + rng.uniform()) % 1) - 1
    cut = 300 + 2200 * np.exp(-t / .06)
    x = c.tv_lowpass(x / (3 * len(notes)), cut); x = c.tv_lowpass(x, cut)
    return fade_out(filt(x, 'highpass', 150) * np.minimum(1, t / .004) * np.exp(-t / .18), 40)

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

def catbar(B, rng, b0, root, clap_on=True, hats=True, sub_on=True, stab_notes=None, kick_on=True):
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
    if stab_notes: B.put('stab', stab(stab_notes, rng), b0 + 2.75 * BEAT, 1, .12)

def finish(B, n, wrap, target, name, rng, tail_fade=0.0):
    rv_room = make_ir(.8, .006, 3800, rng); rv_hall = make_ir(2.8, .025, 2800, rng, 1.2)
    x = dict(B.b)
    x['kick'] = filt(x['kick'], 'highpass', 30)
    x['clap'] = x['clap'] + fx(filt(x['clap'], 'highpass', 500), lambda s: conv(s, rv_room), wrap) * .5
    x['hat'] = filt(x['hat'], 'highpass', 6500)
    x['tok'] = x['tok'] + fx(x['tok'], lambda s: conv(s, rv_room), wrap) * .2
    x['sub'] = filt(filt(x['sub'], 'highpass', 30), 'lowpass', 900)
    for k in ('stab', 'mel', 'glint', 'trans'):
        if k not in x: continue
        s = x[k]
        if k == 'mel': s = filt(filt(s, 'lowpass', 2600), 'highpass', 200)
        if k in ('stab', 'mel'): s = s + fx(s, lambda q: pingpong(q, 3 * S16, .32, lp=3000), wrap) * .22
        x[k] = s + fx(s, lambda q: conv(q, rv_hall), wrap) * (.5 if k != 'trans' else .3)
    M = pyln.Meter(SR); ref = M.integrated_loudness(x['kick'])
    mix = np.zeros((n, 2))
    for k, v in x.items():
        L = M.integrated_loudness(v); mix += v * db(target[k] - (L - ref))
    def master(s):
        s = (s / (np.abs(s).max() + 1e-9) * .5).astype(np.float32)
        return pb.Pedalboard([pb.HighpassFilter(25), pb.Compressor(threshold_db=-14, ratio=1.8, attack_ms=15, release_ms=150)])(s.T, SR).T
    out = fx(mix, master, wrap)
    out = out * db(-12 - M.integrated_loudness(out))
    out = fx(out, lambda s: pb.Pedalboard([pb.Limiter(threshold_db=-1.5, release_ms=90)])(s.astype(np.float32).T, SR).T, wrap) * db(-1.5)
    if tail_fade: k = int(SR * tail_fade); out[-k:] *= np.linspace(1, 0, k)[:, None] ** 2
    over = (np.abs(out) > db(-1)).mean(); out = np.clip(out, -db(-1), db(-1))
    wav = os.path.join(HERE, name + '.wav'); sf.write(wav, out, SR, subtype='PCM_16')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-b:a', '192k', os.path.join(OUT, name + '.mp3')], check=True)
    print(name, f'{n / SR:.1f}s LUFS {M.integrated_loudness(out):.1f} piek {20 * np.log10(np.abs(out).max()):.2f} geknipt {over:.4%}')

# 1) catwalk-beat, 16 maten, naadloos
def beat():
    rng = np.random.default_rng(3); n = int(round(16 * BAR * SR)); B = Buses(n, True)
    root = [33, 33, 29, 31]                                  # A1 A1 F1 G1 per 4 maten (zoals versie 1)
    for bar in range(16):
        r = root[bar // 4]
        catbar(B, rng, bar * BAR, r, clap_on=bar >= 2, hats=bar >= 1, sub_on=bar >= 2,
               stab_notes=[r + 24, r + 27, r + 31] if bar >= 4 and bar % 2 else None)
    finish(B, n, True, {'kick': 0, 'clap': -6, 'hat': -15, 'tok': -15, 'sub': -7, 'stab': -15}, 'muziek_catwalk_v3', rng)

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
        catbar(B, rng, bar * BAR, r, clap_on=bar >= 1, stab_notes=[r + 24, r + 27, r + 31] if bar % 2 and bar >= 2 else None)
    b0 = 8 * BAR                                             # deel 2: overgang
    catbar(B, rng, b0, 31, stab_notes=[55, 59, 62])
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
                maj = [r + 24, r + 28, r + 31]
                catbar(B, rng, lb + m * BAR, r, stab_notes=maj if (rep == 1 and m == 1 and li % 2 == 1) else None)
            p = lb
            for nn, d in line:
                B.put('mel', pluck(midi(nn), min(1.5, d * BEAT + .45), .8), p, (.85 if rep == 0 else 1) * rng.uniform(.9, 1), -.1)
                if rep == 1 and d >= 2: B.put('glint', bell(midi(nn + 12), 1.6), p, .45, .3)
                p += d * BEAT
    end = 26 * BAR                                           # slot: één kick, C-akkoord, belletje, uitklinken
    B.put('kick', kick(rng), end); B.put('stab', stab([60, 64, 67, 72], rng, 1.2), end, 1.1)
    B.put('glint', bell(midi(84), 3.0), end, .8, .2)
    B.put('sub', sub(midi(36), 1.2), end, 1)
    finish(B, n, False, {'kick': 0, 'clap': -6, 'hat': -15, 'tok': -15, 'sub': -7, 'stab': -16,
                         'mel': -12, 'glint': -21, 'trans': -14}, 'muziek_catwalk_v3_sint', rng, tail_fade=1.5)

if __name__ == '__main__':
    beat(); sint()
