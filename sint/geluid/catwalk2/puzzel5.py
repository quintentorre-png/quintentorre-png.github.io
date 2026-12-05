# Puzzelmuziek v5, twee varianten. Lowkey maar met groove en beweging; akkoorden ver op de achtergrond.
#   P1 "deep":  118 bpm, zachte four-on-the-floor, rollende warme bas, shaker + gedempte hats, filter dat langzaam ademt
#   P2 "lofi":  88 bpm, swingende boom-bap, ronde bas, zachte snap, gedempte e-piano-akkoorden heel ver weg
# Beide 64 maten, naadloze lus, gemasterd op -17 LUFS (zachter dan de catwalk).   python3 puzzel5.py [p1 p2]
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import catwalk2 as c2, catwalk5 as c5
from catwalk2 import SR, T, midi, filt, fade_out, db, kick, clap, hat, shaker, bass, tv_lowpass
from catwalk5 import Buses, finish, tok, stab, VOICE

def tvlp_st(x, cut):
    return np.stack([tv_lowpass(x[:, 0], cut), tv_lowpass(x[:, 1], cut)], 1)

def epiano(notes, d, rng):
    # zachte FM-e-piano (Rhodes-achtig), donker
    t = T(d); x = np.zeros(len(t))
    for n in notes:
        f = midi(n) * (1 + rng.uniform(-.002, .002))
        x += np.sin(2 * np.pi * f * t + 1.1 * np.exp(-t * 5) * np.sin(2 * np.pi * f * t)) * np.exp(-t / 1.4)
    x *= np.minimum(1, t / .004) * np.clip((d - t) / .15, 0, 1) * (1 + .12 * np.sin(2 * np.pi * 4.5 * t))  # tremolo
    return fade_out(filt(x / len(notes), 'lowpass', 1600), 30)

def air(d, rng):
    t = T(d); x = filt(rng.standard_normal(len(t)), 'bandpass', [600, 3500])
    return fade_out(x * np.sin(np.pi * t / d) ** 2 * .3, 30)

ROOT = {'Am': 33, 'F': 29, 'G': 31, 'Dm': 38, 'C': 36, 'Em': 40}

def p1():
    BPM = 118; BEAT = 60 / BPM; BAR = 4 * BEAT; S16 = BEAT / 4; SW = .012
    c5.S16, c5.SW = S16, SW
    rng = np.random.default_rng(31); n = int(round(64 * BAR * SR)); B = Buses(n, True)
    sw = lambda k: k * S16 + (SW if k % 2 else 0)
    # bas: 2-maats rollend patroon (16e, interval t.o.v. grondtoon, lengte in 16en)
    BASP = [[(0, 0, 2), (3, 0, 1), (6, 12, 1), (8, 0, 2), (11, 7, 1), (14, 0, 1)],
            [(0, 0, 2), (3, 0, 1), (6, 10, 1), (10, 7, 2), (13, 3, 1), (15, 0, 1)]]
    prog = ['Am', 'Am', 'F', 'G']; progC = ['Dm', 'Am', 'F', 'G']
    for bar in range(64):
        sec = bar // 16; b0 = bar * BAR
        ch = (progC if sec == 2 else prog)[(bar % 16) // 4]; r = ROOT[ch]
        breath = sec == 2 and bar % 16 < 4                       # 4 maten zonder kick: even ademhalen
        if not breath:
            for q in range(4): B.put('kick', filt(kick(rng), 'lowpass', 3000), b0 + q * BEAT, .9 * rng.uniform(.95, 1))
        for k, iv, ln in BASP[bar % 2]:
            if breath and k == 0: continue
            B.put('bass', bass(midi(r + iv), ln * S16 * .8), b0 + sw(k), (1 if k in (0, 8) else .8) * rng.uniform(.9, 1))
        for k in range(16):                                    # shaker 16en, altijd: de motor
            B.put('shk', shaker(rng), b0 + sw(k), (.5 if k % 4 == 2 else .28) * rng.uniform(.8, 1.1), -.3)
        if sec in (1, 3) or (sec == 2 and not breath):         # open hat op de 'en', zacht
            for q in range(4): B.put('hat', hat(rng, .09), b0 + q * BEAT + 2 * S16, .45 * rng.uniform(.85, 1.05), .25)
        for q in (1, 3):                                       # tok op 2 en 4 = zachte 'snare'
            B.put('tok', tok(rng), b0 + q * BEAT, .8 * rng.uniform(.9, 1), -.1)
        if bar % 2 and sec != 0: B.put('tok', tok(rng), b0 + sw(15), .35, .3)   # spookje
        if sec in (1, 2, 3) and bar % 2 == 0:                  # akkoord: één korte stoot per 2 maten, ver weg
            B.put('stab', stab(VOICE[ch][0], rng, .6, 900, .14), b0 + sw(6), 1, .2)
        if bar % 8 == 4: B.put('air', air(4 * BAR, rng), b0, 1, rng.uniform(-.4, .4))
    t = np.arange(n) / SR; L = 64 * BAR
    breathe = .5 - .5 * np.cos(2 * np.pi * t / (L / 2))       # filter gaat 2x per lus langzaam open en dicht
    B.b['shk'] = tvlp_st(B.b['shk'], 4000 + 7000 * breathe)
    B.b['bass'] = tvlp_st(filt(B.b['bass'], 'highpass', 30), 700 + 900 * breathe)
    finish(B, n, True, {'kick': 0, 'hat': -18, 'tok': -10, 'sub': -99, 'bass': -4, 'shk': -14, 'stab': -21, 'air': -24},
           'muziek_puzzel_v5_deep', rng, lufs=-17)

def p2():
    BPM = 88; BEAT = 60 / BPM; BAR = 4 * BEAT; S16 = BEAT / 4; SW = S16 * .28   # flinke swing
    c5.S16, c5.SW = S16, SW
    rng = np.random.default_rng(32); n = int(round(64 * BAR * SR)); B = Buses(n, True)
    sw = lambda k: k * S16 + (SW if k % 2 else 0)
    KICK = [[0, 7, 10], [0, 3, 10, 13]]                        # boom-bap, 2 maten
    BASP = [[(0, 0, 5), (7, 0, 2), (10, 7, 3), (14, 10, 2)], [(0, 0, 3), (3, 12, 2), (8, 7, 3), (12, 3, 2), (14, 5, 2)]]
    prog = ['Am', 'Dm', 'F', 'Em']
    VO = {'Am': (57, 60, 64, 67), 'Dm': (57, 60, 62, 65), 'F': (57, 60, 64, 65), 'Em': (55, 59, 62, 64)}
    for bar in range(64):
        sec = bar // 16; b0 = bar * BAR; ch = prog[(bar // 2) % 4]; r = ROOT[ch]
        breath = sec == 2 and bar % 16 < 2
        if not breath:
            for k in KICK[bar % 2]: B.put('kick', filt(kick(rng), 'lowpass', 2200), b0 + sw(k), (1 if k == 0 else .75) * rng.uniform(.9, 1))
            for q in (1, 3): B.put('clap', filt(clap(rng), 'lowpass', 5000), b0 + q * BEAT + .012, .8 * rng.uniform(.9, 1))
        for k, iv, ln in BASP[bar % 2]:
            B.put('bass', bass(midi(r + iv), ln * S16 * .85), b0 + sw(k), .9 * rng.uniform(.9, 1))
        for k in range(0, 16, 2 if sec == 0 else 1):           # hats: eerst 8en, later 16en met swing
            v = (.55 if k % 4 == 0 else .3) if k % 2 == 0 else .14
            B.put('hat', hat(rng, .03), b0 + sw(k), v * rng.uniform(.8, 1.1), .25)
        if sec in (1, 3): B.put('tok', tok(rng), b0 + sw(6), .5, -.3)
        if bar % 2 == 0 and sec != 0:                          # e-piano: één zacht akkoord per 2 maten, heel ver weg
            B.put('stab', epiano(VO[ch], 2 * BAR - .1, rng), b0 + .02, 1, 0)
        if bar % 8 == 0: B.put('air', air(6 * BAR, rng), b0, 1, rng.uniform(-.4, .4))
    t = np.arange(n) / SR; L = 64 * BAR; breathe = .5 - .5 * np.cos(2 * np.pi * t / (L / 2))
    B.b['hat'] = tvlp_st(B.b['hat'], 5000 + 6000 * breathe)
    B.b['bass'] = filt(filt(B.b['bass'], 'highpass', 30), 'lowpass', 900)
    finish(B, n, True, {'kick': 0, 'clap': -9, 'hat': -16, 'tok': -16, 'sub': -99, 'bass': -4, 'stab': -17, 'air': -24},
           'muziek_puzzel_v5_lofi', rng, lufs=-17)

if __name__ == '__main__':
    for w in (sys.argv[1:] or ['p1', 'p2']): globals()[w]()
