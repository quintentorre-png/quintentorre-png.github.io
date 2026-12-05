# TESTVERSIE: catwalk-beat die overloopt in 'Sinterklaas kapoentje' en daarop doorgaat (niet in de show).
# 120 bpm, 16 maten, naadloos te loopen. Diepe kick, droge klap, tikkende hihats, het "tok"-tikje van de lens,
# een sub-bas die pulseert en af en toe een koele synth-stoot. Uitvoer: geluid/muziek_catwalk.mp3
#   python3 geluid/catwalk.py
import numpy as np, subprocess, os, wave
SR = 44100; BPM = 120; BEAT = 60 / BPM; BARS = 26; N = int(SR * BEAT * 4 * BARS)
rng = np.random.default_rng(3)
L = np.zeros(N); Rr = np.zeros(N)
def t_(d): return np.arange(int(SR * d)) / SR
def put(sig, pos, pan=0., vol=1.):
    i = int(pos * SR) % N; s = sig * vol; n = len(s)
    for buf, g in ((L, 1 - max(0, pan)), (Rr, 1 + min(0, pan))):
        end = min(N, i + n); buf[i:end] += s[:end - i] * g
        pass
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
def pluck(f, d=.5):  # heldere klokjes-pluk voor de melodie
    t = t_(d); x = np.sin(2*np.pi*f*t) + .5*np.sin(4*np.pi*f*t)*np.exp(-t*8) + .25*np.sin(6.01*np.pi*f*t)*np.exp(-t*14)
    return x * np.minimum(1, t*400) * np.exp(-t*4.2) * .32
def riser(d):
    t = t_(d); n = rng.standard_normal(len(t)); x = np.diff(np.concatenate([[0], n])) * (t/d)**2 * .35
    return x
def midi(n): return 440*2**((n-69)/12)
# deel 1: 8 maten catwalk (A-mineur-puls)
def catbar(b0, f, clapOn=True, hats=True, stab_=False, kick_=True):
    for q in range(4):
        if kick_: put(kick(), b0 + q*BEAT, vol=.95)
    if clapOn:
        for q in (1, 3): put(clap(), b0 + q*BEAT, vol=.9)
    if hats:
        for k in range(16): put(hat(open_=(k % 8 == 6)), b0 + k*s16, pan=.25, vol=.8 if k % 4 == 2 else .45)
    for k in (3, 6, 11, 14): put(tok(), b0 + k*s16, pan=-.3, vol=.55)
    for q in range(4): put(sub(f, BEAT*.45), b0 + q*BEAT + BEAT/2, vol=1)
    if stab_: put(stab([f*4, f*4*1.189, f*4*1.498]), b0 + 2.75*BEAT, pan=.15, vol=.8)
root = [55.0, 55.0, 43.65, 49.0]
for bar in range(8):
    catbar(bar*4*BEAT, root[(bar//2) % 4], clapOn=bar >= 1, hats=True, stab_=bar % 2 == 1 and bar >= 2)
# deel 2: 2 maten overgang: hihat-rol, ruis-riser, laatste tel stil, en een 'ting'
b0 = 8*4*BEAT
catbar(b0, 49.0, stab_=True)
for k in range(32): put(hat(), b0 + 4*BEAT + k*(BEAT/8), pan=.2, vol=.25 + k/40)
put(riser(8*BEAT), b0, vol=1)
put(pluck(midi(84), 1.2), b0 + 7.5*BEAT, vol=1.2)
# deel 3: Sinterklaas kapoentje op de beat (2x), C-groot
mel = [  # (noot, tellen) — Sinterklaas kapoentje, gooi wat in mijn schoentje...
 [(67,1),(67,1),(69,1),(69,1),(67,1),(64,3)],
 [(67,1),(67,1),(67,1),(69,1),(69,1),(67,1),(64,2)],
 [(65,1),(65,1),(65,1),(62,1),(65,1),(65,3)],
 [(69,1),(67,1),(65,1),(64,1),(62,1),(60,3)]]
bas = [65.41, 65.41, 43.65, 49.0]   # C2 C2 F1 G1 per regel (2 maten)
start = 10*4*BEAT
for rep in range(2):
    for li, line in enumerate(mel):
        lb = start + (rep*4 + li)*8*BEAT
        for m in range(2): catbar(lb + m*4*BEAT, bas[li] if not (li == 3 and m == 1) else 65.41, stab_=(rep == 1 and m == 1))
        tpos = lb
        for n, d in line:
            put(pluck(midi(n+12), min(1.4, d*BEAT*1.1)), tpos, pan=-.1, vol=1.15)
            if rep == 1: put(pluck(midi(n+24), .3), tpos, pan=.3, vol=.35)   # 2e keer: glinster-octaaf erboven
            tpos += d*BEAT
mix = np.stack([L, Rr], 1); mix /= np.abs(mix).max() * 1.05
mix = np.tanh(mix * 1.3) / np.tanh(1.3)
here = os.path.dirname(os.path.abspath(__file__)); wav = '/tmp/catwalk_sint.wav'
with wave.open(wav, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32000).astype(np.int16).tobytes())
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-b:a', '160k', os.path.join(here, 'test_catwalk_naar_sint.mp3')], check=True)
print('ok', round(N / SR, 1), 's')
