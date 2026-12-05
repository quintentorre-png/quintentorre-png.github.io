import numpy as np, wave, subprocess, os, sys
SR=44100
OUT='/mnt/project-files/escaperoom/geluid/voorstellen'
os.makedirs(OUT,exist_ok=True)
rng=np.random.default_rng(5)
def t_(d): return np.arange(int(SR*d))/SR
def midi(n): return 440*2**((n-69)/12)
N={'C':60,'D':62,'E':64,'F':65,'G':67,'A':69,'B':71}
def env_ad(n,a=.005,d=.5):
    t=np.arange(n)/SR; e=np.exp(-t/d); ai=int(a*SR)
    if ai>0: e[:ai]*=np.linspace(0,1,ai)
    return e
def musicbox(f,d=1.6):
    t=t_(d); e=env_ad(len(t),.002,.55)
    return e*(np.sin(2*np.pi*f*t)+.35*np.sin(2*np.pi*f*2*t)*np.exp(-t/.15)+.12*np.sin(2*np.pi*f*5.4*t)*np.exp(-t/.05))
def celesta(f,d=2.2):
    t=t_(d); e=env_ad(len(t),.003,.9)
    return e*(np.sin(2*np.pi*f*t)+.25*np.sin(2*np.pi*f*4*t)*np.exp(-t/.2))
def piano(f,d=2.5):
    t=t_(d); e=env_ad(len(t),.004,.7)
    x=sum((1/k**1.4)*np.sin(2*np.pi*f*k*t*(1+.0004*k*k))*np.exp(-t*k*.6) for k in range(1,7))
    return e*x
def bass(f,d=.6):
    t=t_(d); e=env_ad(len(t),.006,.3)
    return e*(np.sin(2*np.pi*f*t)+.3*np.sin(2*np.pi*2*f*t))
def square(f,d,duty=.5,vol=1):
    t=t_(d); ph=(f*t)%1; x=np.where(ph<duty,1.,-1.)
    e=np.ones_like(t); r=min(len(t),int(.02*SR)); e[-r:]=np.linspace(1,0,r); e*=np.exp(-t/0.9)
    return .5*vol*x*e
def tri(f,d):
    t=t_(d); ph=(f*t)%1; x=4*np.abs(ph-.5)-1
    e=np.ones_like(t); r=min(len(t),int(.02*SR)); e[-r:]=np.linspace(1,0,r); return .7*x*e
def noise(d,dec=.03):
    return rng.uniform(-1,1,int(SR*d))*env_ad(int(SR*d),.001,dec)
def lp(x,k):  # simple one-pole lowpass k in (0,1)
    y=np.empty_like(x); a=0.
    # vectorized-ish via scipy-less loop in chunks
    for i in range(len(x)): a+=k*(x[i]-a); y[i]=a
    return y
def lp_fast(x,n):
    c=np.cumsum(np.insert(x,0,0)); y=(c[n:]-c[:-n])/n; return np.concatenate([y,np.zeros(n-1)])
def pad(freqs,d):
    t=t_(d); x=np.zeros_like(t)
    for f in freqs:
        for det in (-.004,0,.004):
            x+=((f*(1+det)*t)%1*2-1)
    x=lp_fast(x,40); x=lp_fast(x,25)
    e=np.minimum(1,t/.4)*np.minimum(1,(d-t)/.4).clip(0)
    return .08*x*e
def jingle(d=.25,vol=1):
    t=t_(d); x=np.zeros_like(t)
    for _ in range(9):
        f=rng.uniform(4500,9500); st=rng.uniform(0,.06)
        tt=np.clip(t-st,0,None); x+=np.sin(2*np.pi*f*tt)*np.exp(-tt/.05)*(t>st)
    return vol*.12*x
def reverb(x,dur=1.6,wet=.25):
    n=int(dur*SR); ir=rng.normal(0,1,n)*np.exp(-np.arange(n)/SR/(dur/5)); ir=lp_fast(ir,6); ir/=np.sqrt((ir**2).sum())
    L=len(x)+n; F=1<<int(np.ceil(np.log2(L)))
    y=np.fft.irfft(np.fft.rfft(x,F)*np.fft.rfft(ir,F),F)[:L]
    out=np.concatenate([x,np.zeros(n)])*(1-wet)+y*wet*.6
    return out
def mix_at(buf,x,pos,vol=1.):
    i=max(0,int(pos*SR)); j=min(len(buf),i+len(x)); buf[i:j]+=vol*x[:j-i]
def save(name,x,norm=.85,mp3=True):
    x=x/ (np.abs(x).max()+1e-9)*norm
    # fade tail
    p=os.path.join('/home/claude/snd',name+'.wav')
    w=wave.open(p,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',p,'-b:a','96k',os.path.join(OUT,name+'.mp3')],check=True)
    print(name, round(len(x)/SR,1),'s')

# ---- melodie Sinterklaas kapoentje (traditioneel), C groot, tellen
MEL=[('G',.5),('G',.5),('A',.5),('A',.5),('G',1),('E',1),
     ('G',.25),('G',.25),('G',.5),('A',.5),('A',.5),('G',1),('E',1),
     ('F',.5),('F',.5),('F',.5),('D',.5),('F',1),('F',1),
     ('A',.5),('G',.5),('F',.5),('E',.5),('D',1),('C',1)]
CH={'C':[48,52,55],'F':[53,57,48],'G':[43,53,59],'Dm':[50,53,57],'Am':[45,48,52]}
CHORDS=['C','F','C','C','C','F','C','C','G','G','G','G','F','G','C','C']
def notes(oct=0,start=0):
    out=[];b=start
    for n,d in MEL: out.append((N[n]+12*oct,b,d)); b+=d
    return out

def song_speeldoos():
    bpm=96; spb=60/bpm; phrases=3; total=(2+16*phrases)*spb+3
    buf=np.zeros(int(total*SR))
    # intro: twee tellen belletjes
    for i in range(4): mix_at(buf,jingle(.3),i*spb/2,.8)
    for p in range(phrases):
        off=2+16*p
        for m,b,d in notes(1 if p!=1 else 1):
            mix_at(buf,musicbox(midi(m)),(off+b)*spb,.5)
            if p==2: mix_at(buf,celesta(midi(m+12)),(off+b)*spb,.18)
        for i,c in enumerate(CHORDS):
            root=CH[c][0]
            mix_at(buf,bass(midi(root-12),spb*.9),(off+i)*spb,.55)
            if p>=1: mix_at(buf,pad([midi(x) for x in CH[c]],spb*1.05),(off+i)*spb,.9)
            if p>=1 and i%1==0: mix_at(buf,jingle(.2),(off+i)*spb,.45); mix_at(buf,jingle(.15),(off+i+.5)*spb,.25)
    save('muziek_A_speeldoos',reverb(buf,1.8,.3))

def song_8bit():
    bpm=138; spb=60/bpm; total=(16*3+1)*spb+1
    buf=np.zeros(int(total*SR))
    for p in range(3):
        off=16*p
        for m,b,d in notes(1):
            mix_at(buf,square(midi(m),d*spb*.92,.25 if p<2 else .125),(off+b)*spb,.5)
            if p==2: mix_at(buf,square(midi(m+7),d*spb*.9,.5),(off+b)*spb+.0,.18)
        for i,c in enumerate(CHORDS):
            r=CH[c][0]-12
            mix_at(buf,tri(midi(r),spb*.45),(off+i)*spb,.6); mix_at(buf,tri(midi(r+7),spb*.45),(off+i+.5)*spb,.5)
            mix_at(buf,noise(.04,.012),(off+i+.5)*spb,.25)
            if p>=1:
                for k,x in enumerate(CH[c]): mix_at(buf,square(midi(x+12),spb*.12,.5),(off+i+.25*k)*spb,.12)
    mix_at(buf,square(midi(72),spb*1.5,.5),48*spb,.5)
    save('muziek_B_8bit',buf)

def song_puzzel():
    # langzaam, rustig, loopbaar: voor onder de 15 minuten puzzelen
    bpm=64; spb=60/bpm; total=32*spb
    buf=np.zeros(int(total*SR)+int(3*SR))
    seq=notes(0)
    for p in range(2):
        off=16*p
        for m,b,d in seq:
            if p==1 and b%1: continue   # tweede keer kaler
            mix_at(buf,piano(midi(m+12)),(off+b)*spb,.32)
        for i,c in enumerate(CHORDS):
            if i%2==0:
                mix_at(buf,pad([midi(x) for x in CH[c]],spb*2.05),(off+i)*spb,1.1)
                mix_at(buf,piano(midi(CH[c][0]-12)),(off+i)*spb,.3)
            mix_at(buf,celesta(midi(CH[c][2]+24),.6),(off+i+.5)*spb,.05)
    y=reverb(buf,2.5,.4); L=int(total*SR); tail=y[L:L+int(2.5*SR)]
    y=y[:L].copy(); y[:len(tail)]+=tail[:L]  # staart naar begin = naadloze loop
    save('muziek_C_puzzel_loop',y,.6)

# ---- Ozosnel
def clop(pitch=1.,roof=False):
    d=.12; t=t_(d)
    x=(np.sin(2*np.pi*520*pitch*t)*np.exp(-t/.018)+.7*np.sin(2*np.pi*930*pitch*t)*np.exp(-t/.012)
       +.5*noise(d,.006)+ (.4*np.sin(2*np.pi*180*pitch*t)*np.exp(-t/.03) if roof else 0))
    return x
def hoeven(name,dur,stap=.42,roof=False,fade_in=False):
    buf=np.zeros(int((dur+1)*SR)); tt=0.
    while tt<dur:
        for k,o in enumerate((0,.11,.2)):   # galop: ta-ta-dam
            p=rng.uniform(.9,1.1)*(1.15 if k==2 else 1)
            mix_at(buf,clop(p,roof),tt+o+rng.uniform(-.006,.006),.8 if k==2 else .6)
        tt+=stap
    if fade_in: buf*=np.clip(np.arange(len(buf))/SR/dur*1.2,0,1)**1.5
    buf=reverb(buf,1.2 if not roof else .5,.22 if not roof else .15)
    save(name,buf)
def snuif():
    d=.9; t=t_(d); x=noise(d,.4)
    x=lp_fast(x,7)-lp_fast(x,60)
    e=np.sin(np.pi*np.clip(t/.85,0,1))**2
    save('ozosnel_snuiven',reverb(x*e,.8,.2))

# ---- tekstgeluid
TXT_C='Ach, waar heb ik dat cadeau nou gelaten?'
TXT_P='Coco, u heeft hem gewoon op uw hoofd!'
def blip_tick():
    d=.018; t=t_(d); return np.sin(2*np.pi*1900*t)*np.exp(-t/.006)+.3*noise(d,.003)
def blip_tone(f,d=.045,duty=.5):
    t=t_(d); x=np.sin(2*np.pi*f*t)+.35*np.sign(np.sin(2*np.pi*f*t)); e=env_ad(len(t),.003,d/2.5); return x*e
def typewriter():
    d=.04; t=t_(d); return noise(d,.006)*.9+np.sin(2*np.pi*2400*t)*np.exp(-t/.004)*.5
def ding():
    t=t_(1.2); return (np.sin(2*np.pi*2093*t)+.4*np.sin(2*np.pi*4186*t))*np.exp(-t/.4)
def textline(txt,kind,base=200,cps=28):
    buf=np.zeros(int((len(txt)/cps+1.6)*SR)); tt=.2; i=0
    vowels='aeiouAEIOU'
    for ch in txt:
        if ch==' ': tt+=1/cps; i+=1; continue
        if ch in ',.?!': tt+=.18 if ch==',' else .3; continue
        if kind=='tick' and i%2==0: mix_at(buf,blip_tick(),tt,.6)
        if kind=='brabbel' and i%2==0:
            f=base*(1.25 if ch in vowels else 1)*rng.uniform(.95,1.08)
            mix_at(buf,blip_tone(f,.05 if base<300 else .035),tt,.5)
        if kind=='type': mix_at(buf,typewriter(),tt+rng.uniform(0,.01),.5)
        tt+=1/cps; i+=1
    if kind=='type': mix_at(buf,ding(),tt+.05,.25)
    return buf
def gap(s): return np.zeros(int(s*SR))

# ---- effecten
def goed():
    buf=np.zeros(int(2.5*SR))
    for k,m in enumerate([72,76,79,84]): mix_at(buf,celesta(midi(m),1.6),k*.09,.6)
    mix_at(buf,jingle(.6),0,1.2); mix_at(buf,jingle(.5),.25,1)
    save('fx_code_goed',reverb(buf,1.5,.3))
def fout():
    t=t_(.5); f=220*np.exp(-t*1.2); x=np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*np.exp(-t/.25)
    x=lp_fast(x,12)
    t2=t_(.45); f2=180*np.exp(-t2*1.4); x2=np.sign(np.sin(2*np.pi*np.cumsum(f2)/SR))*np.exp(-t2/.25); x2=lp_fast(x2,12)
    save('fx_code_fout',np.concatenate([x*.6,gap(.03),x2*.6,gap(.3)]))
def tik(): 
    buf=np.zeros(int(4*SR))
    for k in range(4): mix_at(buf,clop(2.6)*.5,k,.6 if k%2==0 else .4)
    save('fx_klok_tik',buf)
def whoosh():
    d=1.1; t=t_(d); x=noise(d,10)
    a=lp_fast(x,30); b=lp_fast(x,4); sweep=np.clip(t/d,0,1)
    y=(a*(1-sweep)+(b-a)*sweep)*np.sin(np.pi*sweep)**2
    buf=y.copy(); mix_at(buf,jingle(.5),.45,1.5)
    save('fx_overgang_whoosh',reverb(buf,1,.2))
def klop():
    buf=np.zeros(int(1.6*SR))
    for k,o in enumerate((0,.22,.44)):
        t=t_(.15); x=np.sin(2*np.pi*140*t)*np.exp(-t/.03)+.5*lp_fast(noise(.15,.01),5)
        mix_at(buf,x,o+.1,1)
    save('fx_klop_klop',reverb(buf,.6,.2))

which=sys.argv[1:] or ['all']
if 'all' in which or 'muziek' in which:
    song_speeldoos(); song_8bit(); song_puzzel()
if 'all' in which or 'ozo' in which:
    hoeven('ozosnel_hoeven_straat',5,.45,False,True); hoeven('ozosnel_hoeven_dak',3.5,.5,True); snuif()
if 'all' in which or 'tekst' in which:
    save('tekst_1_tikje',np.concatenate([textline(TXT_C,'tick'),gap(.3),textline(TXT_P,'tick')]))
    save('tekst_2_brabbel',np.concatenate([textline(TXT_C,'brabbel',150,24),gap(.3),textline(TXT_P,'brabbel',560,34)]))
    save('tekst_3_typemachine',np.concatenate([textline(TXT_C,'type'),gap(.3),textline(TXT_P,'type')]))
if 'all' in which or 'fx' in which:
    goed(); fout(); tik(); whoosh(); klop()
