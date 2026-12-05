# Catwalk-muziek v2 voor Coco Sintel & Haute Pieture (zelf gesynthetiseerd, rechtenvrij;
# 'Sinterklaas kapoentje' is traditioneel/publiek domein).
#
# 120 bpm, 32 maten = 64 s, loopt naadloos rond (alle staarten, galm en delay lopen om de lus heen).
# Variant A "runway": strakke minimal beat, kapoentje als zachte, gefilterde pluk-tegenmelodie
#                     (dezelfde noten, maar over mineur-akkoorden: Am7 / Dm9 / Fmaj7 / G6).
# Variant B "mineur": zelfde beat, kapoentje echt in A-mineur (harmonisch), donkerder en theatraler.
#
# Vorm per lus:  0-7 groove (teaser 'Sinterklaas kapoentje' in maat 6-7)  |  8-15 kapoentje heel
#               16-19 break (geen kick, akkoorden open, flitsende camera's) | 20-27 drop + kapoentje
#               28-31 groove, fill terug naar het begin.
#
#   pip install numpy scipy pedalboard soundfile pyloudnorm
#   python3 catwalk2.py A     (of B, of 'alles')
import sys, os, subprocess
import numpy as np, scipy.signal as ss, soundfile as sf, pedalboard as pb, pyloudnorm as pyln

SR = 44100; BPM = 120; BEAT = 60 / BPM; BAR = 4 * BEAT; S16 = BEAT / 4
BARS = 32; N = int(round(SR * BAR * BARS))
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)          # escaperoom/geluid/
SWING = 0.014                        # s, oneven 16en iets later: menselijker loopje

def T(d): return np.arange(int(SR * d)) / SR
def midi(n): return 440.0 * 2 ** ((n - 69) / 12)
def bw(kind, f, order=2): return ss.butter(order, f, btype=kind, fs=SR, output='sos')
def filt(x, kind, f, order=2): return ss.sosfilt(bw(kind, f, order), x, axis=0)
def fade_out(x, ms=8):
    n = min(len(x), int(SR * ms / 1000)); x[-n:] *= np.linspace(1, 0, n) ** 2; return x
def db(x): return 10 ** (x / 20)

# ------------------------------------------------------------------ instrumenten
def kick(rng):
    t = T(.55)
    f = 44 + 120 * np.exp(-t * 38) + 260 * np.exp(-t * 420)            # snelle pitch-val, diepe staart
    ph = 2 * np.pi * np.cumsum(f) / SR
    env = np.where(t < .025, 1.0, np.exp(-(t - .025) / .17))
    body = np.tanh(1.8 * np.sin(ph) * env) / np.tanh(1.8)               # warme verzadiging = boventonen
    click = filt(rng.standard_normal(len(t)), 'bandpass', [1800, 7000]) * np.exp(-t / .0035) * .35
    x = body + click * np.minimum(1, t / .0005)
    return fade_out(filt(x, 'highpass', 28), 25)

def clap(rng):
    t = T(.45); n = rng.standard_normal(len(t))
    env = np.zeros(len(t))
    for d, g in ((0, .75), (.009, .6), (.018, .85), (.029, 1.0)):      # vier handjes net na elkaar
        env += g * np.where(t >= d, np.exp(-(t - d) / .0055), 0)
    env += .55 * np.where(t >= .029, np.exp(-(t - .029) / .085), 0)
    body = filt(n, 'bandpass', [850, 3200], 2) * env
    snap = filt(rng.standard_normal(len(t)), 'bandpass', [5000, 12000]) * np.exp(-t / .012) * .25
    return fade_out((body + snap) * np.minimum(1, t / .0008), 30)

HAT_F = np.array([205.3, 304.4, 369.6, 522.7, 540.0, 800.0]) * 1.42    # 808-achtige metaalklank
def hat(rng, decay=.04):
    t = T(max(.08, decay * 6))
    metal = sum(np.sign(np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28))) for f in HAT_F) / 6
    x = .65 * filt(metal, 'bandpass', [7200, 13500], 2) + .5 * filt(rng.standard_normal(len(t)), 'highpass', 8500)
    env = np.exp(-t / decay) * np.minimum(1, t * 3000)
    return fade_out(x * env, 6)

def shaker(rng):
    t = T(.09); env = np.minimum(1, t / .012) * np.exp(-t / .025)
    return fade_out(filt(rng.standard_normal(len(t)), 'bandpass', [4500, 11000]) * env * .6)

def shutter(rng, g2=.6):
    # camera-sluiter: harde 'klak' (spiegel omhoog) + zachtere 'klik' 40 ms later (spiegel terug)
    t = T(.12); x = np.zeros(len(t))
    for d, g, c in ((0, 1, 3200), (.042, g2, 2400)):
        tt = np.clip(t - d, 0, None); on = t >= d
        burst = filt(rng.standard_normal(len(t)), 'bandpass', [c * .6, c * 1.8]) * np.exp(-tt / .0045) * on
        thunk = np.sin(2 * np.pi * 190 * tt) * np.exp(-tt / .006) * on * .35
        x += g * (burst + thunk)
    return fade_out(x * .8, 10)

def rim(rng):
    t = T(.08)
    x = np.sin(2 * np.pi * 1650 * t) * np.exp(-t / .012) + .6 * np.sin(2 * np.pi * 520 * t) * np.exp(-t / .02)
    x += filt(rng.standard_normal(len(t)), 'highpass', 3000) * np.exp(-t / .002) * .4
    return fade_out(x * .5)

def bass(f, d=.2):
    t = T(d + .08)
    gate = np.where(t < d, 1.0, np.exp(-(t - d) / .02)) * np.minimum(1, t / .004)
    sub = np.sin(2 * np.pi * f * t)
    saw = sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 12)) * .5
    cut = 180 + 900 * np.exp(-t / .045)                                  # pluk-filter op de 'saw'
    saw = tv_lowpass(saw, cut)
    x = np.tanh(1.4 * (sub + .45 * saw))
    return fade_out(x * gate, 5)

def tv_lowpass(x, cut):
    # tijdsvariërend 1-pool laagdoorlaat (in blokjes, staat loopt door)
    y = np.empty_like(x); prev = 0.0; B = 64
    for i in range(0, len(x), B):
        a = 1 - np.exp(-2 * np.pi * float(cut[min(i, len(cut) - 1)]) / SR)
        yy = ss.lfilter([a], [1, -(1 - a)], x[i:i + B], zi=[(1 - a) * prev])[0]
        y[i:i + B] = yy; prev = yy[-1]
    return y

def pad(notes, d, cutoff, rng):
    # brede zaag-pad, 5 stemmen per noot iets ontstemd, zacht in en uit
    t = T(d); x = np.zeros((len(t), 2))
    for n in notes:
        f = midi(n)
        for k, det in enumerate((-.011, -.005, 0, .005, .011)):
            ph = rng.uniform(0, 1); w = 2 * (((f * (1 + det)) * t + ph) % 1) - 1
            pan = (k - 2) / 2.5
            x[:, 0] += w * (1 - pan) * .5; x[:, 1] += w * (1 + pan) * .5
    x = filt(x, 'lowpass', cutoff, 2); x = filt(x, 'highpass', 160, 2)
    env = np.minimum(1, t / .35) * np.clip((d - t) / .5, 0, 1)
    return x * env[:, None] / len(notes) * .5

def pluck(f, d, bright=1.0):
    # zachte FM-pluk (marimba/kalimba-achtig): rond, niet piepend
    t = T(d)
    idx = 2.2 * bright * np.exp(-t * 16)
    x = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * t))
    x += .18 * np.sin(2 * np.pi * 4.0 * f * t) * np.exp(-t * 30)          # klein 'tik'-boventoontje
    env = np.minimum(1, t / .003) * np.exp(-t / .32)
    return fade_out(x * env, 30)

def bell(f, d=2.0):
    t = T(d)
    x = np.sin(2 * np.pi * f * t + 1.3 * np.exp(-t * 3) * np.sin(2 * np.pi * f * 3.5 * t))
    return fade_out(x * np.minimum(1, t / .002) * np.exp(-t / .6), 60)

def kpizz(f, d, rng):
    # Karplus-Strong 'pizzicato' (variant B): echte snaar, gedempt
    n = int(SR * d); p = int(round(SR / f)); buf = filt(rng.standard_normal(p), 'lowpass', 3000)
    out = np.zeros(n); b = buf.copy(); i = 0
    while i < n:
        k = min(p, n - i); out[i:i + k] = b[:k]
        b = .5 * (b + np.roll(b, -1)) * .994; i += k
    out *= np.minimum(1, np.arange(n) / 30)
    return fade_out(filt(out, 'lowpass', 2600), 40)

def riser(d, rng):
    t = T(d); n = rng.standard_normal(len(t)); y = np.zeros(len(t)); B = 2048
    for i in range(0, len(t), B):
        fc = 400 * (40 ** (i / len(t)))
        y[i:i + B] = filt(n[i:i + B + 512], 'bandpass', [fc * .7, min(fc * 1.6, 19000)])[:len(y[i:i + B])]
    return fade_out(y * (t / d) ** 2.2 * .5, 20)

def rev_cym(d, rng):
    t = T(d); x = filt(rng.standard_normal(len(t)), 'highpass', 5000) * np.exp(-t / (d / 3))
    return fade_out(x[::-1].copy() * .5, 5)

def impact(rng):
    t = T(2.2); f = 34 + 40 * np.exp(-t * 6)
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .6)
    air = filt(rng.standard_normal(len(t)), 'lowpass', 1800) * np.exp(-t / .25) * .25
    return fade_out(boom + air, 80)

# ------------------------------------------------------------------ mixbus met omloop
class Bus:
    def __init__(s): s.x = np.zeros((N, 2))
    def put(s, sig, pos, gain=1.0, pan=0.0):
        sig = np.asarray(sig, float)
        if sig.ndim == 1:                                    # constant-power pan
            a = (pan + 1) * np.pi / 4; sig = np.stack([sig * np.cos(a), sig * np.sin(a)], 1) * np.sqrt(2)
        i = int(round(pos * SR)) % N; n = len(sig); sig = sig * gain
        e = min(N, i + n); s.x[i:e] += sig[:e - i]
        if i + n > N: s.x[:i + n - N] += sig[e - i:]

def cyc(fn, x, *a, **k):
    # effect op 3x de lus achter elkaar, middelste stuk terug = naadloos (galm/delay lopen om)
    y = fn(np.concatenate([x, x, x]), *a, **k); return y[N:2 * N]

def make_ir(dur, predelay, damp, rng, width=1.0):
    n = int(SR * dur); t = np.arange(n) / SR
    ir = np.zeros((n + int(SR * predelay), 2))
    for c in range(2):
        nz = rng.standard_normal(n)
        lo = filt(nz, 'lowpass', damp); hi = nz - lo
        tail = lo * np.exp(-t / (dur / 6.5)) + hi * np.exp(-t / (dur / 14))   # hoog sterft sneller (lucht)
        ir[int(SR * predelay):, c] = tail
    m = ir.mean(1, keepdims=True); ir = m + (ir - m) * width
    return ir / np.sqrt((ir ** 2).sum() / 2)

def conv(x, ir):
    return np.stack([ss.fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in range(2)], 1)

def pingpong(x, dt, fb, n=7, lp=3500):
    y = np.zeros_like(x); d = int(SR * dt); src = filt(x.mean(1), 'lowpass', lp)
    for k in range(1, n + 1):
        sh = np.zeros(len(x)); sh[d * k:] = src[:len(x) - d * k]
        y[:, (k + 1) % 2] += sh * fb ** (k - 1)
    return y

def duck(depth, rel=.13):
    # sidechain: dip direct op elke kick, herstelt in ~rel s (de 'pomp' van de catwalk)
    g = np.ones(N); t = T(.6)
    shape = 1 - depth * np.where(t < .004, t / .004, np.exp(-(t - .004) / rel))
    for p in KICKS:
        i = int(round(p * SR)) % N; n = len(shape); e = min(N, i + n)
        g[i:e] = np.minimum(g[i:e], shape[:e - i])
        if i + n > N: g[:i + n - N] = np.minimum(g[:i + n - N], shape[e - i:])
    return g[:, None]

def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)

# ------------------------------------------------------------------ muziek
# Kapoentje, halve snelheid (1 regel = 2 maten), (noot, tellen). Bron melodie: GGAAGE GGGAAGE FFFDFF AGFEDC.
KAP_MAJ = [[(67, 1), (67, 1), (69, 1), (69, 1), (67, 2), (64, 2)],
           [(67, .5), (67, .5), (67, 1), (69, 1), (69, 1), (67, 2), (64, 2)],
           [(65, 1), (65, 1), (65, 1), (62, 1), (65, 2), (65, 2)],
           [(69, 1), (67, 1), (65, 1), (64, 1), (62, 2), (60, 2)]]
MAJ2MIN = {67: 64, 69: 65, 64: 60, 65: 62, 62: 59, 60: 57}                  # C-groot -> A-mineur (graad voor graad)
KAP_MIN = [[(MAJ2MIN[n], d) for n, d in line] for line in KAP_MAJ]

CH = {  # akkoord: (grondtoon bas, pad-noten)
    'Am9': (33, [57, 60, 64, 67, 71]), 'Am7': (33, [57, 60, 64, 67]), 'Dm9': (38, [53, 57, 60, 64]),
    'Fmaj7': (29, [53, 57, 60, 64]), 'G6': (31, [55, 59, 62, 64]), 'E7': (28, [56, 59, 62, 64]),
    'Dm6': (38, [53, 57, 59, 62]), 'Fmaj9': (29, [57, 60, 64, 67]), 'Esus': (28, [57, 59, 64, 69]),
}
PROG = {'A': ['Am9', 'Am9', 'Am7', 'Am7', 'Dm9', 'Dm9', 'Fmaj7', 'G6'],
        'B': ['Am9', 'Am9', 'Am7', 'Am7', 'Dm6', 'Dm6', 'Fmaj7', 'E7']}
BREAK = {'A': ['Fmaj9', 'Fmaj9', 'G6', 'G6'], 'B': ['Fmaj9', 'Fmaj9', 'Esus', 'E7']}

KICKS = []

def render(var):
    global KICKS
    rng = np.random.default_rng(12 if var == 'A' else 21)
    B = {k: Bus() for k in ('kick', 'clap', 'hat', 'perc', 'bass', 'pad', 'mel', 'fx', 'glint')}
    chord_of = lambda bar: BREAK[var][bar - 16] if 16 <= bar < 20 else PROG[var][bar % 8]
    KICKS = []
    for bar in range(BARS):
        b0 = bar * BAR; brk = 16 <= bar < 20; fill = bar in (15, 31); ch = chord_of(bar)
        # kick
        if not brk:
            for q in range(4):
                if bar == 31 and q == 3: continue                     # tel 4 van de laatste maat open: adem voor de lus
                KICKS.append(b0 + q * BEAT); B['kick'].put(kick(rng), b0 + q * BEAT, 1.0)
        # clap op 2 en 4 (in de break alleen op 4, zacht)
        for q in (1, 3):
            if brk and q == 1: continue
            if brk and bar < 18: continue
            B['clap'].put(clap(rng), b0 + q * BEAT, .35 if brk else 1.0 * rng.uniform(.93, 1.0))
        # hats: 16en zacht, open hat op de 'en'
        for k in range(16):
            pos = b0 + k * S16 + (SWING if k % 2 else 0)
            vel = (.32, .14, .55, .18)[k % 4] * rng.uniform(.85, 1.1)
            if brk and bar < 18: vel *= .5
            if k % 4 == 2 and not brk: B['hat'].put(hat(rng, .16), pos, .55 * rng.uniform(.9, 1.05), .18)
            else: B['hat'].put(hat(rng, .035), pos, vel, .22)
            if not brk and k % 2: B['perc'].put(shaker(rng), pos, .18 * rng.uniform(.7, 1.1), -.35)
        # lens: camera-sluiter op vaste, syncopische plekken + houtje
        if not brk:
            for k in (7, 13): B['perc'].put(shutter(rng), b0 + k * S16 + (SWING if k % 2 else 0), .42, -.25)
            if bar % 2: B['perc'].put(rim(rng), b0 + 10 * S16, .35, .3)
        # bas: offbeat-achtsten + oppikkertje
        root, notes = CH[ch]
        if not brk:
            for k in (2, 6, 10, 14):
                B['bass'].put(bass(midi(root)), b0 + k * S16, 1.0)
            if bar % 2 == 1: B['bass'].put(bass(midi(root + 12), .09), b0 + 15 * S16 + SWING, .55)
        elif bar >= 18:
            B['bass'].put(bass(midi(root), BAR * 2 - .1), b0, .5) if bar == 18 else None
        # pad (lange akkoorden, per 2 maten), in de break opener
        if bar % 2 == 0:
            cut = 2600 if brk else (900 if bar < 8 or bar >= 28 else 1300)
            B['pad'].put(pad(notes, BAR * 2 + .4, cut, rng), b0, 1.0)
        # dub-stab: akkoordje op de 'en' van 3, om de maat, alleen in de drukke delen
        if (8 <= bar < 16 or 20 <= bar < 28) and bar % 2 == 1 and var == 'A':
            st = sum(pluck(midi(n), .35, .5) for n in notes[1:]) / 3
            B['fx'].put(filt(st, 'bandpass', [400, 2500]), b0 + 2.5 * BEAT, .5, .2)
    # kapoentje
    kap = KAP_MAJ if var == 'A' else KAP_MIN
    def play_line(line, start, gain, glint=False, oct=0, pan=-.12):
        p = start
        for n, d in line:
            f = midi(n + oct)
            if var == 'A': B['mel'].put(pluck(f, min(1.6, d * BEAT + .45), .9), p, gain * rng.uniform(.9, 1.0), pan)
            else:
                B['mel'].put(kpizz(f, min(1.8, d * BEAT + .6), rng), p, gain * 1.3, pan)
                B['mel'].put(pluck(f / 2, min(1.6, d * BEAT + .4), .5), p, gain * .35, -pan)   # schaduw een octaaf lager
            if glint and d >= 2: B['glint'].put(bell(f * 2), p, gain * .25, .35)
            p += d * BEAT
    play_line(kap[0], 6 * BAR, .55)                                   # teaser: alleen 'Sinterklaas kapoentje'
    for i, line in enumerate(kap): play_line(line, (8 + 2 * i) * BAR, .8)
    play_line(kap[0], 16 * BAR, .6, glint=True, oct=12)               # break: hoog en ver weg
    play_line(kap[1], 18 * BAR, .6, glint=True, oct=12)
    for i, line in enumerate(kap): play_line(line, (20 + 2 * i) * BAR, .85, glint=True)
    # overgangen
    B['fx'].put(riser(2 * BAR, rng), 18 * BAR, .55)
    B['fx'].put(rev_cym(BAR, rng), 19 * BAR, .5)
    B['fx'].put(rev_cym(BAR, rng), 31 * BAR, .45)
    B['fx'].put(impact(rng), 20 * BAR, .9); B['fx'].put(impact(rng), 0, .7)
    for bar in (15, 19, 31):                                          # paparazzi-flitsen in de fills
        for j in range(7):
            B['perc'].put(shutter(rng, .4), bar * BAR + 2 * BEAT + j * S16 * rng.uniform(.8, 1.25), .3 + .05 * j, rng.uniform(-.7, .7))

    # ---------------- bewerking per bus
    rv_room = make_ir(.9, .008, 3500, rng, 1.0)
    rv_hall = make_ir(3.4, .03, 2600, rng, 1.2)
    x = {k: b.x for k, b in B.items()}
    x['kick'] = cyc(lambda s: filt(s, 'highpass', 30), x['kick'])
    x['clap'] = x['clap'] + cyc(conv, filt(x['clap'], 'highpass', 400), rv_room) * .55
    x['hat'] = filt(x['hat'], 'highpass', 6000)
    x['bass'] = filt(x['bass'], 'highpass', 32) * duck(.75)
    x['pad'] = (x['pad'] + cyc(conv, x['pad'], rv_hall) * .6) * duck(.7, .18)
    mlp = 2400 if var == 'A' else 3000
    m = filt(x['mel'], 'lowpass', mlp); m = filt(m, 'highpass', 220)
    m = m + cyc(pingpong, m, 3 * S16, .38) * .32
    m = m + cyc(conv, m, rv_hall) * .45
    x['mel'] = m * duck(.35, .15)
    x['glint'] = x['glint'] + cyc(conv, x['glint'], rv_hall) * .7
    x['fx'] = x['fx'] + cyc(conv, x['fx'], rv_hall) * .35
    x['perc'] = x['perc'] + cyc(conv, x['perc'], rv_room) * .25

    # ---------------- mix (doel-niveaus t.o.v. kick, in dB RMS)
    target = {'kick': 0, 'clap': -12, 'hat': -21, 'perc': -19.5, 'bass': -7, 'pad': -16,
              'mel': -15.5 if var == 'A' else -13.5, 'glint': -27, 'fx': -18}
    ref = rms_db(x['kick'])
    mix = np.zeros((N, 2)); gains = {}
    for k, v in x.items():
        g = db(target[k] - (rms_db(v) - ref)); gains[k] = g; mix += v * g

    # ---------------- master: EQ, lijm-compressie, limiter, luidheid
    def master(s):
        s = s.astype(np.float32)
        s = s / (np.abs(s).max() + 1e-9) * .5
        board = pb.Pedalboard([pb.HighpassFilter(25), pb.LowShelfFilter(80, 1.5, .7), pb.HighShelfFilter(9000, 1.5, .7),
                               pb.Compressor(threshold_db=-16, ratio=2.2, attack_ms=12, release_ms=140)])
        return board(s.T, SR).T
    out = cyc(master, mix)
    meter = pyln.Meter(SR); lufs = meter.integrated_loudness(out)
    out = out * db(-12.5 - lufs)
    lim = pb.Pedalboard([pb.Limiter(threshold_db=-1.6, release_ms=80)])
    out = cyc(lambda s: lim(s.astype(np.float32).T, SR).T, out) * db(-1.6)   # JUCE-limiter tilt naar 0 dB, terugzetten
    over = (np.abs(out) > db(-1.0)).mean()
    out = np.clip(out, -db(-1.0), db(-1.0))                            # vangnet: nooit boven -1 dBFS
    lufs2 = meter.integrated_loudness(out)
    name = f'muziek_catwalk_v2_{var}'
    wav = os.path.join(HERE, name + '.wav'); sf.write(wav, out, SR, subtype='PCM_16')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-b:a', '192k', os.path.join(OUT, name + '.mp3')], check=True)
    print(name, f'{N / SR:.1f}s', f'LUFS {lufs2:.1f}', f'piek {20 * np.log10(np.abs(out).max()):.2f} dBFS', f'geknipt {over*100:.3f}%',
          {k: round(20 * np.log10(g), 1) for k, g in gains.items()})
    return out, x, gains

if __name__ == '__main__':
    which = sys.argv[1] if len(sys.argv) > 1 else 'alles'
    for v in (['A', 'B'] if which == 'alles' else [which]): render(v)
