#!/usr/bin/env python3
"""Eigen disco-house loopje voor de naaigame ('Atelier-disco'). Zelf gecomponeerd, geen bestaand nummer.
python3 disco.py -> muziek_disco.mp3 (naadloze loop, ~49 s)"""
import numpy as np, subprocess, os
SR = 44100; BPM = 118; BEAT = 60 / BPM; BARS = 24
L = int(SR * BEAT * 4 * BARS)
rng = np.random.default_rng(7)
mix = np.zeros((L, 2))
def midi(n): return 440 * 2 ** ((n - 69) / 12)
def smooth(x, n):
    if n < 2: return x
    k = np.ones(n) / n; return np.convolve(x, k, mode='same')
def add(sig, start, pan=0., vol=1.):
    i = int(start * SR); n = min(len(sig), L - i)
    if n <= 0: return
    mix[i:i + n, 0] += sig[:n] * vol * (1 - max(0, pan))
    mix[i:i + n, 1] += sig[:n] * vol * (1 + min(0, pan))
def T(d): return np.arange(int(SR * d)) / SR
def kick():
    t = T(.35); f = 50 + 110 * np.exp(-t / .03); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t / .16) * 1.1
def hat(open_=False):
    t = T(.25 if open_ else .05); x = rng.uniform(-1, 1, len(t)); x = x - smooth(x, 3)
    return x * np.exp(-t / (.08 if open_ else .012)) * .5
def clap():
    t = T(.2); x = rng.uniform(-1, 1, len(t)); x = smooth(x, 2) - smooth(x, 12)
    e = np.exp(-t / .06) * (1 + .6 * (np.sin(2 * np.pi * 90 * t) > .6)); return x * e * .9
def bass(n, d):
    t = T(d); f = midi(n); ph = (f * t) % 1
    x = (2 * ph - 1) * .6 + np.sin(2 * np.pi * f * t)
    x = smooth(x, 9); e = np.minimum(1, t / .004) * np.exp(-t / .22); r = int(.01 * SR); e[-r:] *= np.linspace(1, 0, r)
    return x * e * .5
def pad(notes, d):
    t = T(d); x = np.zeros_like(t)
    for n in notes:
        for det in (-.12, .12):
            f = midi(n + det / 10); x += 2 * ((f * t) % 1) - 1
    x = smooth(x, 40) / len(notes); e = np.minimum(1, t / .25) * np.minimum(1, (d - t) / .3); return x * e * .35
def stab(notes, d=.18):
    t = T(d); x = sum(np.sign(np.sin(2 * np.pi * midi(n) * t)) for n in notes) / len(notes)
    return smooth(x, 14) * np.exp(-t / .07) * .45
def lead(n, d):
    t = T(d + .08); f = midi(n) * (1 + .006 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / .25))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + .45 * np.sin(2 * ph) + .25 * np.sign(np.sin(ph)) * .5
    e = np.minimum(1, t / .015) * np.where(t < d, 1, np.exp(-(t - d) / .03)) * (.85 + .15 * np.exp(-t / .2))
    return smooth(x, 4) * e * .32
# akkoorden per maat: Fmaj7 | Em7 | Dm7 | G
CH = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [55, 59, 62, 65]]
ROOT = [41, 40, 38, 43]
MEL_A = [(0, .5, 76), (1, .5, 79), (1.5, 1, 81), (3, .5, 79), (3.5, .5, 76),
         (4, 1, 74), (5, .5, 76), (5.5, 1.5, 79), (7.5, .5, 76),
         (8, .5, 77), (8.5, .5, 76), (9, 1, 74), (10, .5, 72), (10.5, .5, 74), (11, 1, 76),
         (12, 2, 74), (14.5, .5, 71), (15, .5, 72), (15.5, .5, 74)]
MEL_B = MEL_A[:9] + [(8, .5, 77), (8.5, .5, 81), (9, 1, 84), (10, .5, 83), (10.5, .5, 81), (11, 1, 79),
                     (12, .5, 81), (12.5, .5, 79), (13, 1, 76), (14, .5, 74), (14.5, 1.5, 72)]
for bar in range(BARS):
    b0 = bar * 4 * BEAT; c = bar % 4
    breakdown = bar >= 20
    for k in range(4):
        if not breakdown or k == 0: add(kick(), b0 + k * BEAT, 0, .9)
        add(hat(), b0 + (k + .5) * BEAT, .3, .5)
        if bar >= 2: add(hat(), b0 + (k + .75) * BEAT, -.3, .18)
        if k in (1, 3) and not breakdown: add(clap(), b0 + k * BEAT, 0, .45)
    if bar % 2 == 1: add(hat(True), b0 + 3.5 * BEAT, .2, .35)
    # octaaf-bas (disco)
    if not breakdown:
        for e in range(8): add(bass(ROOT[c] + (12 if e % 2 else 0), BEAT * .45), b0 + e * BEAT / 2, 0, .8)
    add(pad(CH[c], 4 * BEAT), b0, 0, .5 if not breakdown else .8)
    if bar >= 2 and not breakdown:
        for p in (.5, 1.5, 2.75, 3.5): add(stab([n + 12 for n in CH[c]]), b0 + p * BEAT, -.35 if p < 2 else .35, .5)
# melodie: maten 4-11 (A dan B), 12-19 (A dan B, met octaaf erbij), breakdown: alleen staartje
def melody(start_bar, mel, octave=False, vol=1.):
    for (b, d, n) in mel:
        add(lead(n, d * BEAT * .92), start_bar * 4 * BEAT + b * BEAT, .1, vol)
        if octave: add(lead(n - 12, d * BEAT * .92), start_bar * 4 * BEAT + b * BEAT, -.15, vol * .5)
melody(4, MEL_A); melody(8, MEL_B); melody(12, MEL_A, True); melody(16, MEL_B, True)
melody(20, MEL_A[:9], False, .6)
# naadloze loop: staartjes van het einde terug naar het begin vouwen is hier niet nodig (alles stopt in de maat)
mix /= np.max(np.abs(mix)) * 1.12
mix = np.tanh(mix * 1.3) / np.tanh(1.3)
pcm = (mix * 32767).astype('<i2').tobytes()
d = os.path.dirname(os.path.abspath(__file__))
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '160k', os.path.join(d, 'muziek_disco.mp3')], input=pcm, check=True)
print('klaar', L / SR, 's')
