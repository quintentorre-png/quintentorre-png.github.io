# Minimal catwalk-beat voor Coco Sintel & Haute Pieture (zelf gesynthetiseerd, dus rechtenvrij).
# 120 bpm, 16 maten, naadloos te loopen. Diepe kick, droge klap, tikkende hihats, het "tok"-tikje van de lens,
# een sub-bas die pulseert en af en toe een koele synth-stoot. Uitvoer: geluid/muziek_catwalk.mp3
#   python3 geluid/catwalk.py
import numpy as np, subprocess, os, wave
SR = 44100; BPM = 120; BEAT = 60 / BPM; BARS = 16; N = int(SR * BEAT * 4 * BARS)
rng = np.random.default_rng(3)
L = np.zeros(N); Rr = np.zeros(N)
def t_(d): return np.arange(int(SR * d)) / SR
def put(sig, pos, pan=0., vol=1.):
    i = int(pos * SR) % N; s = sig * vol; n = len(s)
    for buf, g in ((L, 1 - max(0, pan)), (Rr, 1 + min(0, pan))):
        end = min(N, i + n); buf[i:end] += s[:end - i] * g
        if i + n > N: buf[:i + n - N] += s[end - i:] * g   # om de lus heen (naadloos)
def kick():
    t = t_(.42); f = 45 + 95 * np.exp(-t * 28); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 7.5) * 1.0 + np.sin(ph * 2) * np.exp(-t * 40) * .15
def clap():
    t = t_(.25); n = rng.standard_normal(len(t)); env = np.zeros(len(t))
    for d in (0, .011, .022): env += np.where(t >= d, np.exp(-(t - d) * 90), 0)
    env += np.exp(-t * 18) * .35
    x = n * env; x = np.diff(np.concatenate([[0], x])) * 1.4   # hoog doorlaten
    return x * .5
def hat(open_=False):
    t = t_(.18 if open_ else .045); n = rng.standard_normal(len(t))
    x = np.diff(np.diff(np.concatenate([[0, 0], n]))) * .25
    return x * np.exp(-t * (22 if open_ else 110))
def tok():  # het lens-tikje: doffe toon + klikje
    t = t_(.14); f = 70 + 150 * np.exp(-t * 30); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * np.exp(-t * 32); c = rng.standard_normal(int(SR * .012)) * np.linspace(1, 0, int(SR * .012)) * .25
    x[:len(c)] += np.diff(np.concatenate([[0], c])); return x * .8
def sub(f, d):
    t = t_(d); x = np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t)
    return x * np.minimum(1, t * 80) * np.exp(-t * 4.5) * .55
def stab(fs, d=.32):
    t = t_(d); x = sum(2 * ((f * t) % 1) - 1 for f in fs) / len(fs)
    # simpel laagdoorlaat met zakkende cutoff
    out = np.zeros_like(x); y = 0; cut = 2400 * np.exp(-t * 9) + 300
    a = 1 - np.exp(-2 * np.pi * cut / SR)
    for i in range(len(x)): y += a[i] * (x[i] - y); out[i] = y
    return out * np.exp(-t * 6) * .35
s16 = BEAT / 4
root = [55.0, 55.0, 43.65, 49.0]   # A1 A1 F1 G1, per 4 maten
for bar in range(BARS):
    b0 = bar * 4 * BEAT
    for q in range(4): put(kick(), b0 + q * BEAT, vol=.95)
    for q in (1, 3): put(clap(), b0 + q * BEAT, vol=.9 if bar >= 2 else .0)
    for k in range(16):
        acc = .8 if k % 4 == 2 else .45
        if bar >= 1: put(hat(open_=(k % 8 == 6)), b0 + k * s16, pan=.25, vol=acc)
    for k in (3, 6, 11, 14): put(tok(), b0 + k * s16, pan=-.3, vol=.55)
    f = root[(bar // 4) % 4]
    if bar >= 2:
        for q in range(4): put(sub(f, BEAT * .45), b0 + q * BEAT + BEAT / 2, vol=1)
    if bar >= 4 and bar % 2 == 1:
        put(stab([f * 4, f * 4 * 1.189, f * 4 * 1.498]), b0 + 2.75 * BEAT, pan=.15, vol=.8)
mix = np.stack([L, Rr], 1); mix /= np.abs(mix).max() * 1.05
mix = np.tanh(mix * 1.3) / np.tanh(1.3)
here = os.path.dirname(os.path.abspath(__file__)); wav = '/tmp/catwalk.wav'
with wave.open(wav, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32000).astype(np.int16).tobytes())
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-b:a', '160k', os.path.join(here, 'muziek_catwalk.mp3')], check=True)
print('ok', os.path.join(here, 'muziek_catwalk.mp3'), round(N / SR, 1), 's')
