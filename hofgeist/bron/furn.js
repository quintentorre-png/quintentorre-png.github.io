/* ---------- inrichting uit Q's foto's (SketchUp-meters: x, y, hoogte) ----------
   Plaatsing per kamer is deels gegokt; zie notities.md. Alles blokvormig. */
const FURN=[],FCOL=[];
function quad(a,b,c,d,col){FURN.push(...a,...b,...c,...a,...c,...d);FCOL.push(col,col)}
function box(x0,y0,z0,x1,y1,z1,col){const m=v=>Math.round(v*1000);
  const P=(x,y,z)=>[m(x),m(y),m(z)];
  const a=P(x0,y0,z0),b=P(x1,y0,z0),c=P(x1,y1,z0),d=P(x0,y1,z0),e=P(x0,y0,z1),f=P(x1,y0,z1),g=P(x1,y1,z1),h=P(x0,y1,z1);
  quad(a,b,c,d,col);quad(e,f,g,h,col);quad(a,b,f,e,col);quad(b,c,g,f,col);quad(c,d,h,g,col);quad(d,a,e,h,col)}
// rechtopstaande n-hoek (cilinder of kegel): r0 onder, r1 boven
function cyl(cx,cy,z0,z1,r0,r1,col,n=8){const m=v=>Math.round(v*1000);
  for(let i=0;i<n;i++){const a0=i/n*Math.PI*2,a1=(i+1)/n*Math.PI*2;
    const p=(a,r,z)=>[m(cx+Math.cos(a)*r),m(cy+Math.sin(a)*r),m(z)];
    quad(p(a0,r0,z0),p(a1,r0,z0),p(a1,r1,z1),p(a0,r1,z1),col);
    if(r1>0.001){FURN.push(m(cx),m(cy),m(z1),...p(a0,r1,z1),...p(a1,r1,z1));FCOL.push(col)}}}
// stoel: zitting, rug, 4 poten
function chair(x,y,face,col){const s=0.22;box(x-s,y-s,0.44,x+s,y+s,0.49,col);
  const r=[[0,1],[1,0],[0,-1],[-1,0]][face];const bx=x+r[0]*s*0.9,by=y+r[1]*s*0.9;
  box(Math.min(bx,x-r[1]*s)-0.02,Math.min(by,y-r[0]*s)-0.02,0.49,Math.max(bx,x+r[1]*s)+0.02,Math.max(by,y+r[0]*s)+0.02,0.9,col);
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b])=>box(x+a*s*.85-.02,y+b*s*.85-.02,0,x+a*s*.85+.02,y+b*s*.85+.02,0.44,0x1a1a1a))}

// balk langs een willekeurige lijn a->b (plattegrond), dikte t naar links van a->b, hoogte z0..z1
function wbox(ax,ay,bx,by,t,z0,z1,col){const m=v=>Math.round(v*1000);const L=Math.hypot(bx-ax,by-ay),nx=-(by-ay)/L*t,ny=(bx-ax)/L*t;
  const P=(x,y,z)=>[m(x),m(y),m(z)];
  const a=P(ax,ay,z0),b=P(bx,by,z0),c=P(bx+nx,by+ny,z0),d=P(ax+nx,ay+ny,z0),e=P(ax,ay,z1),f=P(bx,by,z1),g=P(bx+nx,by+ny,z1),h=P(ax+nx,ay+ny,z1);
  quad(a,b,c,d,col);quad(e,f,g,h,col);quad(a,b,f,e,col);quad(b,c,g,f,col);quad(c,d,h,g,col);quad(d,a,e,h,col)}

/* =====================================================================
   1.04 INLOOP — alleen uit Q's foto's in Drive-map 1.04 (25 foto's).
   Maten van muren en openingen komen uit SketchUp; hier staat alleen wat erin hoort.
   ===================================================================== */
/* ---- deuren die je open en dicht klikt: de driehoeken van een deurblad worden apart bewaard (game.js maakt er een draaiend deel van) ----
   hx,hy = scharnier; open = hoek (rad, tegen de klok in) waarmee hij opengaat; staat = hoe hij begint (0 dicht, 1 open). */
const ZACHT=[];let _z0=0;const zachtStart=()=>{_z0=FCOL.length},zachtEind=()=>ZACHT.push([_z0,FCOL.length]);   // bladeren e.d.: wel tekenen, niet botsen
const DEUREN=[];let _d0=0;const deurStart=()=>{_d0=FCOL.length};
const deurEind=(naam,hx,hy,open,staat=0,slot=false,schuif=null)=>DEUREN.push({naam,i0:_d0,i1:FCOL.length,hx,hy,open,staat,slot,schuif});
const LATER=[];const WIT=0xefeee8,KOZIJN=0x3b3e42,HOUT=0x5b2f1d,GLAS=0x8fa6b2,LICHTGLAS=0xd8c590,MUUR=0xdedbd2;

/* ---- gat maken in een SketchUp-muur (voor deuren/nissen die op de foto's ergens anders zitten dan in het model) ----
   ax=0: muren in een vlak x=constant (tussen a0..a1), gat over y u0..u1; ax=1: muren in een vlak y=constant, gat over x. */
function muurgat(ax,a0,a1,u0,u1,z0,z1){const A0=a0*1000,A1=a1*1000,U0=u0*1000,U1=u1*1000,Z0=z0*1000,Z1=z1*1000,out=[];
 const U=ax?0:1; // index van de 'langs'-coordinaat binnen een punt [x,y,z]
 const clip=(P,i,v,s)=>{const R=[];for(let k=0;k<P.length;k++){const p=P[k],q=P[(k+1)%P.length],dp=s*(p[i]-v),dq=s*(q[i]-v);
   if(dp>=0)R.push(p);if(dp*dq<0){const f=dp/(dp-dq);R.push(p.map((c,j)=>c+f*(q[j]-c)))}}return R};
 for(let i=0;i<HOUSE.length;i+=9){const P=[[HOUSE[i],HOUSE[i+1],HOUSE[i+2]],[HOUSE[i+3],HOUSE[i+4],HOUSE[i+5]],[HOUSE[i+6],HOUSE[i+7],HOUSE[i+8]]];
  const c=P.map(p=>p[ax]);
  if(Math.max(...c)-Math.min(...c)<3&&c[0]>=A0&&c[0]<=A1){
   const mid=clip(clip(P,U,U0,1),U,U1,-1);
   for(const Q of [clip(P,U,U0,-1),clip(P,U,U1,1),clip(mid,2,Z0,-1),clip(mid,2,Z1,1)])
    if(Q.length>=3)for(let k=1;k<Q.length-1;k++)for(const p of [Q[0],Q[k],Q[k+1]])out.push(Math.round(p[0]),Math.round(p[1]),Math.round(p[2]));
  }else for(let k=0;k<9;k++)out.push(HOUSE[i+k]);}
 HOUSE.length=0;for(let i=0;i<out.length;i++)HOUSE.push(out[i])}
// losse SketchUp-vlakken weghalen (bijv. de dagkant van een deuropening die er volgens de foto's niet zit)
function weg(f){const out=[];for(let i=0;i<HOUSE.length;i+=9){const t=HOUSE.slice(i,i+9);if(!f(t))out.push(...t)}HOUSE.length=0;for(const v of out)HOUSE.push(v)}

/* ---- de trap (foto 120856, 120913, 120916, 120938, 120941, 120949, 120956, 121036) ----
   Open witte treden, helemaal in de trapnis van het model (x 5.09-7.41, y 7.42-8.39).
   Onderaan bij de wc-muur 5 spillen die van noord naar west draaien om de hoge trappaal,
   dan 2 rechte treden west, dan bovenin 5 spillen van west naar zuid de overloop op. 13 optreden. */
{const H=2.80,n=13,r=H/n,TW=0xeeeee8,Y0=7.419,Y1=8.389,XW=5.088,XE=7.406,XA=6.44,XB=6.06,m=v=>Math.round(v*1000);
 const P=(p,z)=>[m(p[0]),m(p[1]),m(z)],TD=0.04; // treden 4 cm dik, open (geen stootborden)
 const fan=(px,py,a0,a1,x0,x1,y0,y1,first,cnt)=>{
  const edge=a=>{const c=Math.cos(a),s=Math.sin(a);const t=Math.min(c>1e-6?(x1-px)/c:c<-1e-6?(x0-px)/c:1e9,s>1e-6?(y1-py)/s:s<-1e-6?(y0-py)/s:1e9);return[px+c*t,py+s*t]};
  for(let w=0;w<cnt;w++){const h=(first+w)*r;const pts=[[px,py]];for(let q=0;q<=6;q++)pts.push(edge(a0+(w+q/6)*(a1-a0)/cnt));
   for(const z of [h,h-TD])for(let q=1;q<pts.length-1;q++){FURN.push(...P(pts[0],z),...P(pts[q],z),...P(pts[q+1],z));FCOL.push(TW)}
   for(let q=0;q<pts.length;q++){const a=pts[q],b=pts[(q+1)%pts.length];quad(P(a,h-TD),P(b,h-TD),P(b,h),P(a,h),TW)}}};
 fan(XA,Y0,0,Math.PI/2,XA,XE,Y0,Y1,1,5);                          // treden 1-5: noord -> west
 for(let k=0;k<2;k++)box(XA-(k+1)*0.19,Y0,(6+k)*r-TD,XA-k*0.19,Y1,(6+k)*r,TW);  // treden 6-7 west
 fan(XB,Y0,Math.PI/2,Math.PI,XW,XB,Y0,Y1,8,5);                    // treden 8-12: west -> zuid, de overloop op
 // hoge trappaal tot het plafond (foto 120856, 120913) met de korte trapboom van de onderste spillen ernaast
 box(XA-0.04,Y0-0.04,0,XA+0.04,Y0+0.04,2.6,TW);
 box(XA+0.04,Y0-0.03,0,XA+0.10,Y0+0.03,r+0.12,TW);
 // trapboom aan de binnenkant langs de rechte treden en de bovenste paal
 for(let k=0;k<2;k++)box(XA-(k+1)*0.19,Y0-0.03,(5+k)*r,XA-k*0.19,Y0+0.01,(7+k)*r+0.10,TW);
 box(XB-0.04,Y0-0.04,6*r,XB+0.04,Y0+0.04,H,TW);
 // trapbomen tegen de muren: witte plank die met de treden meeloopt
 for(let k=1;k<=5;k++){const a=(k-0.5)/5*Math.PI/2,ex=Math.min(XE,XA+Math.cos(a)*1.6),z=k*r;
   if(a<Math.PI/4)box(XE-0.025,Y0+(k-1)*0.19,z-0.2,XE,Y0+k*0.19+0.05,z+0.08,TW);else box(XA+(5-k)*0.19,Y1-0.025,z-0.2,XA+(6-k)*0.19+0.05,Y1,z+0.08,TW)}
 for(let k=6;k<=7;k++)box(XA-(k-5)*0.19,Y1-0.025,k*r-0.2,XA-(k-6)*0.19,Y1,k*r+0.08,TW);
 for(let k=8;k<=12;k++){const j=k-8;if(j<3)box(XB-(j+1)*0.32,Y1-0.025,k*r-0.2,XB-j*0.32,Y1,k*r+0.08,TW);else box(XW,Y1-(j-2)*0.45,k*r-0.2,XW+0.025,Y1-(j-3)*0.45,k*r+0.08,TW)}
 // houten leuning (donker) aan de muur: eerst op de oostmuur (wc), dan langs de noordmuur omhoog (foto 120916, 120938, 120956)
 const HR=0x4a2a1a;
 // ronde houten leuning op metalen steunen, één doorlopende lijn langs de oost- en noordmuur (Q: 'een normale trapleuning')
 LATER.push(()=>{const W=0.065,zA=0.8*r+0.9,zC=3.75*r+0.9,zE=11.4*r+0.9;
  const A=[XE-W,Y0+0.06,zA],C=[XE-W,Y1-W,zC],E=[5.40,Y1-W,zE];
  const bocht=[[XE-W,Y1-W-0.10,zC-0.10*(zC-zA)/(Y1-W-Y0-0.06)],[XE-W-0.025,Y1-W-0.025,zC],[XE-W-0.10,Y1-W,zC+0.10*(zE-zC)/(XE-W-5.40)]];
  kromtak([[XE-0.01,Y0+0.06,zA-0.06],[XE-W+0.02,Y0+0.06,zA-0.02],A,...bocht,E,[5.40-0.04,Y1-W+0.03,zE-0.02],[5.40-0.06,Y1-0.01,zE-0.06]],0.024,0.024,HR,8);
  const steun=(p,wx,wy)=>{tak([p[0],p[1],p[2]-0.03],[p[0]+wx*0.03,p[1]+wy*0.03,p[2]-0.07],0.007,0.007,0x8a8a86,5);tak([p[0]+wx*0.03,p[1]+wy*0.03,p[2]-0.07],[p[0]+wx*W,p[1]+wy*W,p[2]-0.07],0.007,0.007,0x8a8a86,5);
    tak([p[0]+wx*(W-0.004),p[1]+wy*(W-0.004),p[2]-0.07],[p[0]+wx*W,p[1]+wy*W,p[2]-0.07],0.025,0.025,0x8a8a86,8)};
  for(const t of [0.2,0.75]){const p=[0,1,2].map(i=>A[i]+(C[i]-A[i])*t);steun(p,1,0)}
  for(const t of [0.15,0.5,0.85]){const p=[0,1,2].map(i=>C[i]+(E[i]-C[i])*t);steun(p,0,1)}});
 // boven: borstwering langs de zuidrand van het gat, behalve waar je de overloop op stapt
 }
// de overloop boven (gedicht: hier zat eerder per ongeluk een trapgat)
box(5.06,6.33,2.6,7.42,7.38,2.8,0xd2cab6);


/* ---- voordeur + zijlicht in de schuine oostgevel (foto 110622, 110633, 110707, 010838) ----
   Opening in SketchUp: van (8.434,5.635) tot (8.788,6.937). Deur aan de zuidkant, smal glas aan de noordkant. */
{const ax=8.434,ay=5.635,bx=8.788,by=6.937,L=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/L,uy=(by-ay)/L,nx=-uy,ny=ux; // n wijst naar binnen (west)
 const at=(s,o)=>[ax+ux*s+nx*o,ay+uy*s+ny*o];
 const DW=0.66,FH=2.15;   // deur en zijlicht ongeveer even breed (foto 124513)
 // kozijn antraciet rondom
 const seg=(s0,s1,o0,o1,z0,z1,col)=>{const p=at(s0,o0),q=at(s1,o0);wbox(p[0],p[1],q[0],q[1],o1-o0,z0,z1,col)};
 seg(0,0.06,0.02,0.14,0,FH,KOZIJN);seg(L-0.06,L,0.02,0.14,0,FH,KOZIJN);seg(0,L,0.02,0.14,FH-0.07,FH,KOZIJN);
 seg(DW,DW+0.07,0.02,0.14,0,FH,KOZIJN);                        // stijl tussen deur en zijlicht
 // zijlicht: glas over de hele hoogte
 seg(DW+0.07,L-0.06,0.07,0.09,0,FH-0.07,GLAS);
 seg(0,L,-0.02,0.02,0,0.03,0x2a2a2c);                        // dorpel
 deurStart();
 // deurblad: hout met horizontale planken, brievenbus en kruk
 seg(0.06,DW,0.05,0.10,0.01,FH-0.07,HOUT);
 for(let i=1;i<11;i++)seg(0.16,DW-0.04,0.10,0.105,0.02+i*0.19,0.035+i*0.19,0x3a1d12);
 seg(0.35,0.62,0.10,0.115,0.78,0.84,0x111111);                // brievenbus
 seg(DW-0.13,DW-0.10,0.10,0.16,1.0,1.18,0xb8b8b0);seg(DW-0.25,DW-0.10,0.12,0.16,1.12,1.15,0xb8b8b0); // kruk
 // buitenkant van de deur (foto 124500, 124513): planken met schaduwvoegen, brede onderplank, brievenbus en kruk van rvs
 for(let i=0;i<13;i++){const z=0.20+i*0.145;seg(0.13,DW-0.07,0.035,0.05,z,z+0.012,0x3a1d12)}
 seg(0.10,DW-0.04,0.03,0.05,0.02,0.14,0x6a3420);
 seg(0.08,0.13,0.035,0.05,0.02,FH-0.09,0x4a2416);seg(DW-0.07,DW-0.02,0.035,0.05,0.02,FH-0.09,0x4a2416);   // stijlen van het deurblad
 seg(0.22,0.46,0.03,0.05,0.78,0.84,0xc8c8c0);                // brievenbus buiten
 seg(DW-0.11,DW-0.08,0.0,0.05,0.95,1.18,0xc8c8c0);seg(DW-0.20,DW-0.08,-0.02,0.0,1.08,1.11,0xc8c8c0);   // kruk buiten
 {const h=at(0.06,0.10);deurEind('voordeur',h[0],h[1],1.7)}
 {const p=at(0.08,-0.10),q=at(0.62,-0.10);wbox(p[0],p[1],q[0],q[1],-0.42,0,0.012,0x1e1e1e)}   // deurmat buiten (krulpatroon)
 // deurmat binnen voor de deur
 {const p=at(0.12,0.25),q=at(0.82,0.25);wbox(p[0],p[1],q[0],q[1],0.5,0,0.012,0x2c2c2c)}}

/* ---- wc-deur 1.05 (dicht), deur in de opening van het model, matglas bovenlicht (foto 120901, 120938, 120941) ---- */
deurStart();box(7.51,7.43,0,8.44,7.47,2.05,WIT);                           // deurblad
box(7.60,7.40,0.98,7.66,7.43,1.18,0xb0b0a8);box(7.60,7.36,1.06,7.76,7.40,1.10,0xb0b0a8); // kruk
box(7.60,7.47,0.98,7.66,7.50,1.18,0xb0b0a8);box(7.60,7.50,1.06,7.76,7.54,1.10,0xb0b0a8);deurEind('wc',8.44,7.43,1.13);
box(7.46,7.40,0,7.51,7.43,2.6,WIT);box(8.44,7.40,0,8.49,7.43,2.6,WIT);box(7.51,7.40,2.05,8.44,7.43,2.11,WIT); // kozijn
box(7.53,7.405,2.11,8.42,7.415,2.55,0xa9ada8);                  // matglas bovenlicht

/* ---- meterkast 1.03 (dicht), deur in de opening van het model, luik erboven (foto 121019, 121007) ---- */
deurStart();box(6.82,5.11,0,7.72,5.14,2.05,WIT);box(6.85,5.14,1.05,6.89,5.16,1.12,0x9a9a92);deurEind('meterkast',7.72,5.14,-1.5);
box(6.82,5.12,2.10,7.72,5.145,2.55,WIT);box(7.24,5.145,2.40,7.30,5.165,2.46,0x9a9a92);

/* ---- deur naar Barts kamer 1.02 (dicht) met glazen bovenlicht; daarachter een verlichte plank met knuffels (foto 120930, 121019, 121023) ---- */
deurStart();box(5.10,5.42,0,6.00,5.46,2.05,WIT);box(5.90,5.46,1.0,5.94,5.48,1.12,0x9a9a92);deurEind('Barts kamer',5.10,5.46,0,0,true);
muurgat(1,5.38,5.50,5.12,5.98,2.12,2.55);
box(5.09,5.40,2.05,6.01,5.483,2.12,WIT);box(5.09,5.40,2.55,6.01,5.483,2.60,WIT);   // kozijn boven en onder het bovenlicht
box(5.09,5.40,2.12,5.12,5.483,2.55,WIT);box(5.98,5.40,2.12,6.01,5.483,2.55,WIT);
box(5.10,5.18,2.12,6.00,5.40,2.14,0xefe2c8);box(5.10,5.16,2.12,6.00,5.18,2.60,0xe9d6b8); // plank + warme achterwand
[[5.30,0xeeeee6,0.11],[5.52,0xf2d0e0,0.08],[5.70,0x8a6ac0,0.08],[5.86,0xf0d060,0.12]].forEach(([x,c,s])=>LATER.push(()=>klont(x,5.30,2.14+s,s,s*0.9,s,c,0.12)));

/* ---- woonkamerdeur: volgens de foto's zit er links ervan ~0,6 m muur met twee lijstjes (foto 120908, 121019, 121023).
   In het model zat de opening in de hoek (y 5.48-6.42); die is dichtgezet en de opening zit nu op y 6.08-7.00. ---- */
weg(t=>t[1]===t[4]&&t[4]===t[7]&&Math.abs(t[1]-6422)<3&&Math.min(t[0],t[3],t[6])>=4980&&Math.max(t[0],t[3],t[6])<=5095&&Math.max(t[2],t[5],t[8])<=2055);
muurgat(0,4.95,5.12,6.08,7.00,-0.05,2.05);
box(4.987,5.483,-0.01,5.088,6.08,2.05,MUUR);
box(4.987,6.08,2.05,5.088,7.00,2.06,MUUR);
box(5.088,6.08,0,5.12,6.13,2.6,WIT);box(5.088,6.95,0,5.12,7.00,2.6,WIT);box(5.088,6.13,2.05,5.12,6.95,2.11,WIT);  // kozijn
box(4.957,6.08,0,4.987,6.13,2.6,WIT);box(4.957,6.95,0,4.987,7.00,2.6,WIT);box(4.957,6.13,2.05,4.987,6.95,2.11,WIT);
box(5.092,6.13,2.11,5.10,6.95,2.55,0xe8e2d8);                    // dicht bovenpaneel
{deurStart();const hx=5.00,hy=6.13,a=Math.PI*0.80;wbox(hx,hy,hx+Math.cos(a)*0.82,hy+Math.sin(a)*0.82,0.04,0,2.05,WIT);  // deur staat open, draait de woonkamer in
 const ex=hx+Math.cos(a)*0.74,ey=hy+Math.sin(a)*0.74;box(ex-0.03,ey-0.03,0.98,ex+0.03,ey+0.03,1.12,0xb0b0a8);deurEind('woonkamer',hx,hy,Math.PI*0.3,1)}

/* ---- kapstok: twee zwarte ladderkapstokken met jassen op de muur naast Barts deur, zwart schoenenrek eronder (foto 120930, 121019, 121023) ---- */
[[6.12,6.30],[6.48,6.66]].forEach(([a,b])=>{box(a-0.02,5.483,0.95,a+0.02,5.52,2.0,0x1a1a1a);box(b-0.02,5.483,0.95,b+0.02,5.52,2.0,0x1a1a1a);
  for(let k=0;k<4;k++){const z=1.15+k*0.24;wbox(a,5.50,b,5.50,0.03,z,z+0.03,0x1a1a1a)}});
[[6.05,0x1c1c20,0.50],[6.20,0x2a2c48,0.46],[6.36,0x2e3326,0.40],[6.50,0xb32424,0.42],[6.64,0x22221f,0.48],[6.78,0x77735a,0.44]].forEach(([x,c,l],i)=>LATER.push(()=>klont(x,5.63,1.86-l,0.10,0.11,l,c,0.10,8,6)));
LATER.push(()=>klont(6.03,5.62,1.30,0.06,0.09,0.12,0xe8e8e0,0.08));          // witte mouwen van het honkbaljack
{const B=0x161616;for(const z of [0.17,0.38])box(6.08,5.50,z,6.78,5.80,z+0.015,B);
 [[6.08,5.50],[6.76,5.50],[6.08,5.78],[6.76,5.78]].forEach(([x,y])=>box(x,y,0,x+0.02,y+0.02,0.42,B))}

/* ---- witte vakkenkast (1 breed, 4 hoog) in de hoek bij het zijlicht, vakken naar de hal (foto 120919, 120938, 121029) ---- */
{const x0=8.33,y0=6.70,s=0.39,h=1.47;box(x0,y0,0,x0+s,y0+s,h,WIT);
 const bins=[0x1c1c1c,0x8a8a88,0x2a2a2a,0x1c1c1c];for(let i=0;i<4;i++)box(x0-0.005,y0+0.03,0.03+i*0.36,x0+0.01,y0+s-0.03,0.36+i*0.36,bins[i]);}

/* ---- westmuur: lijstjes links van de woonkamerdeur, Desiderata rechts, laag wit ladekastje, radiatorombouw (foto 120908, 120910, 120949, 121023) ---- */
box(5.088,5.62,0.98,5.11,5.92,1.72,0x5a3a2a);box(5.11,5.65,1.01,5.115,5.89,1.69,0xeae6da);   // lange lijst met veer
box(5.088,5.66,1.74,5.11,5.88,1.90,0x1a1a1a);box(5.11,5.68,1.76,5.115,5.86,1.88,0xd8c8a0);   // klein lijstje erboven
box(5.088,7.16,1.30,5.11,7.58,1.86,0x6b3a2a);box(5.11,7.20,1.34,5.115,7.54,1.82,0xeae6da);   // Desiderata
box(5.09,7.02,0,5.57,7.42,0.56,WIT);box(5.57,7.03,0.27,5.575,7.41,0.285,0xd8d8d2);           // laag ladekastje, 2 laden
box(5.09,7.45,0,5.27,7.97,0.80,WIT);for(let i=0;i<7;i++)box(5.10,7.48+i*0.07,0.80,5.26,7.51+i*0.07,0.81,0xc8c8c2); // radiatorombouw met rooster

/* ---- spelletjeskast onder de trap: open eiken vakken, 3x2 onder met 2x2 erop (foto 120949, 121001, 120956) ---- */
{const C=0x9c8c74,L=0xb5a68c,x0=5.30,y0=7.46,y1=7.85,s=0.39;
 box(x0,y0,0,x0+3*s,y1,0.78,C);box(x0,y0,0.78,x0+2*s,y1,1.56,C);
 for(const z of [0.39,0.78])box(x0,y0-0.01,z-0.01,x0+3*s,y0,z+0.01,L);box(x0,y0-0.01,1.16,x0+2*s,y0,1.18,L);
 for(const k of [1,2])box(x0+k*s-0.01,y0-0.01,0,x0+k*s+0.01,y0,k===1?1.56:0.78,L);
 for(let i=0;i<3;i++)for(let j=0;j<4;j++)if(j<2||i<2)box(x0+i*s+0.03,y0-0.002,0.03+j*0.39,x0+(i+1)*s-0.03,y0+0.002,0.36+j*0.39,0x3a3430);}


/* ---- 2.02 (Yannicks kamer): deur zit op slot, geen foto's, speler kan er niet in (Q 07-12) ---- */
deurStart();box(3.70,6.68,2.80,3.80,7.64,4.85,WIT);box(3.81,6.78,3.82,3.84,6.86,3.86,0x9a9a92);deurEind('Yannicks kamer',3.75,6.68,0,0,true);

/* =====================================================================
   BUITEN — gevels en tuin 0.03, alleen uit Q's foto's in Drive-map 0.03 (12 foto's).
   ===================================================================== */
const ZWART=0x1d1d1f,KLIMOP=0x2c4a2a,PAAL=0x5a3a28,GRAS=0x5f7a3c,TEGEL=0x9c9a92,RIET=0x8a8070,KUSSEN=0x55555d;
const bol=(x,y,z,r,col)=>{cyl(x,y,z-r,z,0.02,r,col,8);cyl(x,y,z,z+r,r,0.02,col,8)};      // bolletje
const ovaal=(x,y,z,r,h,col)=>{cyl(x,y,z-h/2,z,0.04,r,col,8);cyl(x,y,z,z+h/2,r,0.04,col,8)}; // ovale lampion

/* ---- zwart metalen roosterdak boven de verdieping, steekt rondom ca. 60 cm uit (foto 162223, 162525) ---- */
ROOSTER.forEach(([x0,y,x1])=>box(x0,y-0.02,5.95,x1,y+0.02,6.0,ZWART));
for(let i=0;i<ROOSTERRAND.length-1;i++){const[a,b]=ROOSTERRAND[i],[c,d]=ROOSTERRAND[i+1];wbox(a,b,c,d,0.06,5.9,6.02,ZWART)}
[[0.05,3.1],[8.55,3.1]].forEach(([x,y])=>box(x,y,5.6,x+0.06,y+0.06,5.95,ZWART));
/* ---- twee zwarte banden in de donkere bovengevel aan de tuinkant (foto 162525, 162223) ---- */
[3.40,4.80].forEach(z=>{box(0.0,3.60,z,4.06,3.652,z+0.08,0x2a2426);box(5.04,3.60,z,8.17,3.652,z+0.08,0x2a2426)});
/* ---- ramen boven aan de tuinkant (2.02, Yannicks kamer; alleen glas en kozijn van buiten) ---- */
[[0.35,1.45],[1.85,3.25]].forEach(([a,b])=>{box(a,3.62,3.55,b,3.64,4.75,0x6c7a82);box(a-0.05,3.60,3.50,b+0.05,3.63,3.55,KOZIJN);box(a-0.05,3.60,4.75,b+0.05,3.63,4.80,KOZIJN);
  box(a-0.05,3.60,3.5,a,3.63,4.8,KOZIJN);box(b,3.60,3.5,b+0.05,3.63,4.8,KOZIJN);box((a+b)/2-0.03,3.60,3.55,(a+b)/2+0.03,3.63,4.75,KOZIJN)});

/* ---- overdekt terras onder de verdieping: zwarte kolom, houten schutting naar de buren, schuifpui (foto 162529, 162533, 162535, 162538) ---- */
box(0.05,3.66,0,0.25,3.86,2.80,ZWART);
box(0.0,3.86,0,0.05,5.20,1.85,0x9a7044);for(let y=3.95;y<5.2;y+=0.14)box(0.05,y,0,0.065,y+0.02,1.85,0x7a5634);
// pui: twee grote glazen schuifdelen met grijs aluminium kozijn in de gevel naar de woonkamer
// in de modelopening x0.142-2.282 z0-2.05: vast deel oost, schuifdeel west (binnenrail) dat over het vaste deel naar het oosten schuift
{const AL=0x8a8c8e,G=0x8fa6b2;
 box(0.142,5.21,0,0.20,5.36,2.05,AL);box(2.224,5.21,0,2.282,5.36,2.05,AL);box(0.142,5.21,1.99,2.282,5.36,2.05,AL);
 box(0.20,5.21,0,2.224,5.25,0.035,AL);box(0.20,5.30,0,2.224,5.34,0.035,AL);                       // rails (laag genoeg om overheen te stappen)
 // vast deel
 box(1.17,5.22,0.035,2.224,5.25,0.10,AL);box(1.17,5.22,1.92,2.224,5.25,1.99,AL);box(1.17,5.22,0.10,1.23,5.25,1.92,AL);box(1.23,5.225,0.10,2.224,5.245,1.92,G);
 // schuifdeel (klikbaar, schuift 0,95 m naar het oosten)
 deurStart();
 box(0.20,5.29,0.035,1.26,5.32,0.10,AL);box(0.20,5.29,1.92,1.26,5.32,1.99,AL);box(0.20,5.29,0.10,0.26,5.32,1.92,AL);box(1.20,5.29,0.10,1.26,5.32,1.92,AL);
 box(0.26,5.295,0.10,1.20,5.315,1.92,G);
 box(1.16,5.32,0.85,1.19,5.35,1.25,AL);box(1.16,5.26,0.85,1.19,5.29,1.25,AL);                     // greep binnen en buiten
 deurEind('schuifpui',0.73,5.305,0,0,false,[0.95,0])}
// terrastegels onder de overkapping en het tegelpad langs de schuur
box(0.0,3.62,0,3.06,5.20,0.02,TEGEL);box(2.32,0.0,0,3.06,3.62,0.02,TEGEL);box(2.27,0.0,0,2.32,3.62,0.05,0x8c8a84); // opsluitband
for(let y=0.3;y<3.6;y+=0.3)box(2.32,y,0.02,3.06,y+0.01,0.021,0x7c7a74);
// loungeset (rotan met grijze kussens) in de hoek tegen pui en schuurmuur, salontafel ervoor
box(1.25,4.45,0,3.02,5.12,0.30,RIET);box(1.25,4.45,0.30,3.02,5.12,0.42,KUSSEN);box(1.25,4.92,0.42,3.02,5.12,0.75,RIET);
[1.45,1.95,2.45].forEach(x=>box(x,4.78,0.42,x+0.45,4.92,0.72,0x5e5e66));
box(2.30,3.55,0,3.02,4.45,0.30,RIET);box(2.30,3.55,0.30,3.02,4.45,0.42,KUSSEN);box(2.86,3.55,0.42,3.02,4.45,0.65,RIET);
box(1.48,3.02,0,2.16,3.62,0.38,RIET);box(1.45,2.99,0.38,2.19,3.65,0.44,0x48484e);   // tafeltje staat vóór op de uitbouw, ruim van de bank
// naambordje op de schuurmuur
box(3.03,3.95,1.70,3.06,4.40,1.82,0x4a3624);

/* =====================================================================
   TUIN 0.03 + GANGPAD 0.02 (versie 2). De tuin loopt door tot de zuidgrens op y -1,79 (SketchUp 0.02);
   langs de zuidgevel van schuur en Barts kamer loopt een tegelpad naar een tweede hekje.
   Q 07-12: geen kale blokken waar het in het echt rond, takkig of begroeid is.
   ===================================================================== */
let SEED=11;const rnd=()=>(SEED=(SEED*16807)%2147483647)/2147483647;
const MM=v=>Math.round(v*1000);
// gladde normalen voor ronde vormen (anders tekent de lijnen-shader elk facet)
const FNRM=new Map();const nrm=v=>{const l=Math.hypot(...v)||1;return v.map(t=>t/l)};
function tri3(a,b,c,col,na,nb,nc){if(na)FNRM.set(FCOL.length,[...nrm(na),...nrm(nb),...nrm(nc)]);FURN.push(MM(a[0]),MM(a[1]),MM(a[2]),MM(b[0]),MM(b[1]),MM(b[2]),MM(c[0]),MM(c[1]),MM(c[2]));FCOL.push(col)}
// tak/buis tussen twee 3D-punten, r0 -> r1 (taps)
function tak(a,b,r0,r1,col,n=6){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d),w=d.map(t=>t/L);
  const h=Math.abs(w[2])<0.9?[0,0,1]:[1,0,0];let u=[w[1]*h[2]-w[2]*h[1],w[2]*h[0]-w[0]*h[2],w[0]*h[1]-w[1]*h[0]];const ul=Math.hypot(...u);u=u.map(t=>t/ul);
  const v=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]];
  const R=(p,r,t)=>[0,1,2].map(i=>p[i]+(u[i]*Math.cos(t)+v[i]*Math.sin(t))*r),Q=t=>[0,1,2].map(i=>u[i]*Math.cos(t)+v[i]*Math.sin(t));
  for(let k=0;k<n;k++){const t0=k/n*2*Math.PI,t1=(k+1)/n*2*Math.PI;
    tri3(R(a,r0,t0),R(a,r0,t1),R(b,r1,t1),col,Q(t0),Q(t1),Q(t1));tri3(R(a,r0,t0),R(b,r1,t1),R(b,r1,t0),col,Q(t0),Q(t1),Q(t0));
    tri3(b,R(b,r1,t0),R(b,r1,t1),col);tri3(a,R(a,r0,t1),R(a,r0,t0),col)}}
// kromme tak door een reeks punten
function kromtak(P,r0,r1,col,n=6){for(let i=0;i<P.length-1;i++)tak(P[i],P[i+1],r0+(r1-r0)*i/(P.length-1),r0+(r1-r0)*(i+1)/(P.length-1),col,n)}
// onregelmatige klont (klimopbos, kokosbal): bol met ruwe straal
function klont(cx,cy,cz,rx,ry,rz,col,j=0.22,nu=8,nv=5){const P=[];for(let i=0;i<=nv;i++){const row=[],t=i/nv*Math.PI;
  for(let k=0;k<nu;k++){const f=(i==0||i==nv)?1:1+j*(rnd()*2-1),p=k/nu*Math.PI*2+(i%2)*Math.PI/nu;row.push([cx+Math.sin(t)*Math.cos(p)*rx*f,cy+Math.sin(t)*Math.sin(p)*ry*f,cz-Math.cos(t)*rz*f])}P.push(row)}
  for(let i=0;i<nv;i++)for(let k=0;k<nu;k++){const a=P[i][k],b=P[i][(k+1)%nu],c=P[i+1][(k+1)%nu],d=P[i+1][k];const N=p=>[(p[0]-cx)/rx/rx,(p[1]-cy)/ry/ry,(p[2]-cz)/rz/rz];if(i>0)tri3(a,b,c,col,N(a),N(b),N(c));if(i<nv-1)tri3(a,c,d,col,N(a),N(c),N(d))}}
// draaivorm uit een profiel [[straal,hoogte],...]
function draai(cx,cy,pr,col,n=16){for(let i=0;i<pr.length-1;i++)for(let k=0;k<n;k++){const a0=k/n*2*Math.PI,a1=(k+1)/n*2*Math.PI;
  const p=(j,a)=>[cx+Math.cos(a)*pr[j][0],cy+Math.sin(a)*pr[j][0],pr[j][1]];const dz=pr[i+1][1]-pr[i][1],dr=pr[i+1][0]-pr[i][0],q=a=>[Math.cos(a)*dz,Math.sin(a)*dz,-dr];
  tri3(p(i,a0),p(i,a1),p(i+1,a1),col,q(a0),q(a1),q(a1));tri3(p(i,a0),p(i+1,a1),p(i+1,a0),col,q(a0),q(a1),q(a0))}}
// liggende plaat uit een (bolle) veelhoek
function plaat(pts,z0,z1,col){const n=pts.length,cx=pts.reduce((s,p)=>s+p[0],0)/n,cy=pts.reduce((s,p)=>s+p[1],0)/n;
  for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];tri3([cx,cy,z1],[a[0],a[1],z1],[b[0],b[1],z1],col);tri3([cx,cy,z0],[b[0],b[1],z0],[a[0],a[1],z0],col);
    tri3([a[0],a[1],z0],[b[0],b[1],z0],[b[0],b[1],z1],col);tri3([a[0],a[1],z0],[b[0],b[1],z1],[a[0],a[1],z1],col)}}
// staande plaat: 2D-vorm (s langs de lijn, z omhoog) vanaf punt (ax,ay) in richting ang, dikte t
function staand(ax,ay,ang,pts,t,col){const c=Math.cos(ang),s=Math.sin(ang),nx=-s*t/2,ny=c*t/2;
  plaatV(pts.map(([q,z])=>[ax+c*q,ay+s*q,z]),nx,ny,col)}
function plaatV(P,nx,ny,col){const n=P.length,C=[0,1,2].map(i=>P.reduce((s,p)=>s+p[i],0)/n);
  const F=p=>[p[0]+nx,p[1]+ny,p[2]],B=p=>[p[0]-nx,p[1]-ny,p[2]];
  for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];tri3(F(C),F(a),F(b),col);tri3(B(C),B(b),B(a),col);tri3(F(a),B(a),B(b),col);tri3(F(a),B(b),F(b),col)}}
const steen=(x,y,r,col)=>{const p=[];for(let i=0;i<7;i++){const a=i/7*2*Math.PI+rnd()*0.4,rr=r*(0.78+rnd()*0.35);p.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr*0.85])}plaat(p,0,0.035,col)};
// papieren lampion: bol of ovaal met ribbels, aan een draadje
const lampion=(x,y,z,r,h,col)=>{klont(x,y,z,r,r,h,col,0,10,6);tak([x,y,z+h],[x,y,z+h+0.06],0.008,0.008,0x777777,3)};

const ZWART2=0x1d1d1f,KL1=0x2c4a2a,KL2=0x3a5a32,AARDE=0x3a2e24,BAMBOE=0xb8a070,HEKHOUT=0xc8a878,PAAL2=0x5a3a28,DRAAD=0x9aa0a0;
let PULSLAMP=null;   // eerste lampion van het snoer langs het pad (oost van het tuinhekje): pulseert in game.js
const LKLEUR=[0xe8e4d8,0xd98c8c,0x4a68a8,0xd9773a,0xe8e4d8,0xc46a5a];let lk=0;

/* ---- buitenpad volgens SketchUp: zuidstrook (0.02) en de schuine strook langs de straatgevel (0.04) ----
   straatlijn van de kavel: (8.451,-1.807) -> (12.282,11.514); straatgevel: (7.20,0) -> (8.708,5.561), voordeur (8.434,5.635)-(8.788,6.937), dan (9.061,6.863) -> (10.322,11.514) */
const SA=Math.atan2(5.561,1.508),SC=Math.cos(SA),SS=Math.sin(SA),ON=[SS,-SC];     // richting van de straatgevel en de normaal naar buiten
const gevelP=(s)=>s<5.76?[7.2+SC*s,SS*s]:[9.061+SC*(s-7.14),6.863+SS*(s-7.14)];     // punt op de gevel, s langs de gevel vanaf de zuidoosthoek
const straatX=y=>8.451+(y+1.807)*0.28757;                                          // x van de straatlijn bij y

/* ---- grond: gras, aarde, tegels (tegelpad loopt nu helemaal om Barts kamer heen tot de zwarte poort) ---- */
box(0.06,-1.10,0,2.27,3.62,0.012,GRAS);                                   // gazon
box(0.06,-1.77,0,2.27,-1.10,0.008,AARDE);                                 // aarde met blad onder het frame
box(2.32,-1.79,0,2.80,3.62,0.02,TEGEL);                                   // tegelpad langs de schuur
box(2.80,-1.79,0,3.06,0.0,0.02,TEGEL);
box(2.27,-1.10,0,2.32,3.62,0.05,0x8c8a84);                                // opsluitband langs het gras
for(let y=-1.5;y<3.6;y+=0.3)box(2.32,y,0.02,2.80,y+0.01,0.021,0x7c7a74);
// perkje tegen de schuurmuur, met een rand van schuine steentjes (foto 162525, 162553)
box(2.80,0.02,0,3.06,2.27,0.05,AARDE);for(let y=0.06;y<2.25;y+=0.11)staand(2.80,y,Math.PI/2,[[0,0],[0.10,0],[0.10,0.07],[0,0.09]],0.05,0x9a4a34);
[[0.35,1.2],[0.75,0.7],[1.15,1.35],[1.55,0.9],[1.95,1.1]].forEach(([y,h])=>{tak([2.98,y,0],[3.03,y,h+0.3],0.006,0.005,BAMBOE,3);
  kromtak([[2.95,y,0.04],[2.97,y+0.05,h*0.5],[3.01,y-0.03,h]],0.008,0.004,0x4a5a32,3)});
// zuidstrook: tegels tot vlak voor het hek, smalle klimopstrook erlangs
box(3.06,-1.45,0,8.70,0.0,0.02,TEGEL);for(let x=3.36;x<8.6;x+=0.3)box(x,-1.45,0.02,x+0.01,0,0.021,0x7c7a74);box(3.06,-0.75,0.02,8.6,-0.74,0.021,0x7c7a74);
box(3.06,-1.80,0,8.40,-1.45,0.008,AARDE);
// schuine strook langs de straatgevel tot de zwarte poort
{const Y1=11.45,xf=y=>y<5.56?7.2+0.27117*y:9.061+(y-6.863)*0.27117;
 plaat([[7.2,0],[straatX(0)-0.32,0],[straatX(Y1)-0.32,Y1],[xf(Y1),Y1]],0,0.02,TEGEL);
 plaat([[straatX(-0.2)-0.32,-0.2],[straatX(-0.2),-0.2],[straatX(Y1),Y1],[straatX(Y1)-0.32,Y1]],0,0.008,AARDE);
 for(let y=0.3;y<Y1;y+=0.3)wbox(xf(y),y,straatX(y)-0.32,y-0.0,0.01,0.02,0.021,0x7c7a74)}

/* ---- gras: losse pollen van drie smalle sprietjes, zodat het gazon als gras leest (Q 07-12 15:21). Niet botsend. ---- */
{zachtStart();const m=v=>Math.round(v*1000),STENEN=[[0.55,3.32,0.25],[0.78,2.78,0.28],[1.30,2.20,0.30]];
 const spriet=(x,y,a,h,w,lean,col)=>{const c=Math.cos(a),s=Math.sin(a),tx=x+Math.cos(a+1.57)*lean,ty=y+Math.sin(a+1.57)*lean;
   FURN.push(m(x-c*w),m(y-s*w),12,m(x+c*w),m(y+s*w),12,m(tx),m(ty),m(0.012+h));FCOL.push(col)};
 for(let gx=0.12;gx<2.24;gx+=0.13)for(let gy=-1.04;gy<3.58;gy+=0.13){
   const x=gx+(rnd()-0.5)*0.11,y=gy+(rnd()-0.5)*0.11;
   if(STENEN.some(([sx,sy,r])=>Math.hypot(x-sx,y-sy)<r+0.03))continue;
   if(x>1.36&&y>2.91)continue;                                              // uitbouw met het tafeltje
   const a0=rnd()*3.14,col=rnd()<0.5?0x7f9c4c:0x6a8840;
   for(let k=0;k<3;k++)spriet(x+(rnd()-0.5)*0.04,y+(rnd()-0.5)*0.04,a0+k*1.05,0.035+rnd()*0.05,0.006,(rnd()-0.5)*0.04,col)}
 zachtEind()}

/* ---- stapstenen (onregelmatige flagstones) en de vuurschaal op drie pootjes (foto 162553) ---- */
// precies drie lichte stapstenen, schuin van de westheg bij het terras naar het midden van het gras (foto 35543)
[[0.55,3.32,0.25],[0.78,2.78,0.28],[1.30,2.20,0.30]].forEach(([x,y,r])=>steen(x,y,r,0xb8b6ae));
// terras: grijze vierkante tegels van 40 cm, rand van kleine betonklinkers langs het gras (foto 35542, 35543, 35544)
for(let x=0.4;x<3.06;x+=0.4)box(x,3.64,0.02,x+0.008,5.17,0.022,0x6e6c66);
for(let y=4.02;y<5.17;y+=0.4)box(0.02,y,0.02,3.06,y+0.008,0.022,0x6e6c66);
for(let x=0.06;x<1.30;x+=0.21)box(x,3.50,0,Math.min(x+0.20,1.28),3.62,0.06,0x8a8882);
// uitbouw van het terras waar het tafeltje op staat: twee rijen tegels naar voren, met klinkerrand (foto's Q 07-12 11:50)
box(1.40,2.95,0,2.27,3.62,0.02,TEGEL);box(1.40,3.29,0.02,2.27,3.298,0.022,0x6e6c66);box(1.83,2.95,0.02,1.838,3.62,0.022,0x6e6c66);
for(let y=2.83;y<3.62;y+=0.21)box(1.28,y,0,1.40,Math.min(y+0.20,3.62),0.06,0x8a8882);
for(let x=1.28;x<2.27;x+=0.21)box(x,2.83,0,Math.min(x+0.20,2.27),2.95,0.06,0x8a8882);
// kokosdeurmat voor de schuifdeur
box(0.55,4.78,0.02,1.15,5.12,0.035,0x7a5a3a);
draai(1.30,1.10,[[0.02,0.22],[0.12,0.235],[0.22,0.27],[0.30,0.33],[0.36,0.41],[0.37,0.42],[0.33,0.42],[0.26,0.36],[0.14,0.31],[0.02,0.30]],ZWART2,18);
[0,2.09,4.19].forEach(a=>tak([1.30+Math.cos(a)*0.14,1.10+Math.sin(a)*0.14,0.25],[1.30+Math.cos(a)*0.30,1.10+Math.sin(a)*0.30,0],0.012,0.012,ZWART2,4));

/* ---- klimop: dunne ranken met losse klimopbladeren plat tegen het gaas (rustig, op de achtergrond) ---- */
const BLAD=[[0,-0.08],[0.30,-0.14],[0.52,0.16],[0.30,0.34],[0.36,0.62],[0,0.95],[-0.36,0.62],[-0.30,0.34],[-0.52,0.16],[-0.30,-0.14]];
function blad(p,up,sd,n,s,col){const c=[0,1,2].map(i=>p[i]+up[i]*s*0.35);const P=BLAD.map(([a,b])=>[0,1,2].map(i=>p[i]+sd[i]*a*s+up[i]*b*s));
  for(let i=0;i<P.length;i++)tri3(c,P[i],P[(i+1)%P.length],col,n,n,n)}
function rank(x,y,ux,uy,z0,top,dicht){const nx=-uy,ny=ux;let px=x,py=y;const pts=[];
  for(let z=z0;z<top;z+=0.12){px=x+ux*Math.sin(z*7+x*3)*0.03;py=y+uy*Math.sin(z*7+x*3)*0.03;pts.push([px+nx*0.03,py+ny*0.03,z])}
  if(pts.length>1)kromtak(pts,0.005,0.004,0x3a3a28,3);
  pts.forEach((p,i)=>{if(rnd()>dicht)return;const sg=i%2?1:-1,a=sg*(0.5+rnd()*0.5),ca=Math.cos(a),sa=Math.sin(a),s=0.06+rnd()*0.035,o=sg*0.02;
    const up=[ux*sa,uy*sa,ca],sd=[ux*ca,uy*ca,-sa],q=[p[0]+ux*o*2+nx*(rnd()-0.5)*0.03,p[1]+uy*o*2+ny*(rnd()-0.5)*0.03,p[2]];
    blad(q,up,sd,[nx,ny,0],s,rnd()<0.6?KL1:KL2)})}

/* ---- gaashek met bamboestokken en klimop, lampionnen aan een snoer (foto 162553, 112100, 111922, 111841) ---- */
function gaasheg(ax,ay,bx,by,h,dicht,lamp=true,z0=0){const L=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/L,uy=(by-ay)/L,nx=-uy,ny=ux;
  const np=Math.max(1,Math.round(L/1.5));for(let i=0;i<=np;i++){const x=ax+(bx-ax)*i/np,y=ay+(by-ay)*i/np;box(x-0.04,y-0.04,z0,x+0.04,y+0.04,h+0.08,PAAL2)}
  for(let z=z0+0.45;z<h;z+=0.45)tak([ax,ay,z],[bx,by,z],0.004,0.004,DRAAD,3);
  for(let s=0.5;s<L;s+=0.5)tak([ax+ux*s,ay+uy*s,z0+0.05],[ax+ux*s,ay+uy*s,h],0.004,0.004,DRAAD,3);
  for(let s=0.15;s<L;s+=0.3){const x=ax+ux*s,y=ay+uy*s,top=z0+(h-z0)*(0.7+rnd()*0.3);
    tak([x+nx*0.05,y+ny*0.05,z0],[x+nx*0.05,y+ny*0.05,top],0.006,0.005,0x6a5a40,3);rank(x,y,ux,uy,z0+0.08,top,dicht)}
  if(lamp){const k=Math.max(1,Math.round(L/0.6));const pts=[];for(let i=0;i<=k;i++){const t=i/k;pts.push([ax+(bx-ax)*t,ay+(by-ay)*t,h+0.02-Math.sin(t*Math.PI)*0.06])}
    kromtak(pts,0.004,0.004,0x444444,3);
    for(let i=0;i<k;i++){const t=(i+0.5)/k,big=rnd()<0.25,lx=ax+(bx-ax)*t,ly=ay+(by-ay)*t,lz=h-0.12-(rnd()*0.08),lr=big?0.1:0.08;lampion(lx,ly,lz,lr,lr,LKLEUR[lk++%LKLEUR.length]);if(i==0&&ax==2.78&&ay==-1.77)PULSLAMP=[lx,ly,lz,lr]}}}
// zwarte kunststof roosterbakken onder het hek aan de straatkant (foto 111841, 111847)
function bakken(ax,ay,bx,by){wbox(ax,ay,bx,by,0.30,0,0.42,0x202022);const L=Math.hypot(bx-ax,by-ay);
  for(let z=0.08;z<0.42;z+=0.08)wbox(ax,ay,bx,by,-0.006,z,z+0.012,0x3a3a3e);for(let s=0;s<L;s+=0.6){const t=s/L;wbox(ax+(bx-ax)*t,ay+(by-ay)*t,ax+(bx-ax)*Math.min(1,t+0.02/L),ay+(by-ay)*Math.min(1,t+0.02/L),-0.01,0,0.42,0x3a3a3e)}}
gaasheg(0.02,3.62,0.02,-1.77,1.90,0.85);         // westkant, naar de buren
gaasheg(0.02,-1.77,2.00,-1.77,1.90,0.8);         // zuidkant tot het tuinhekje
gaasheg(2.78,-1.77,7.40,-1.77,1.90,0.6);         // zuidkant langs het pad
// gemetselde plantenbak op de hoek van de kavel, hek erop (foto 111851, 111922)
box(7.40,-1.807,0,8.451,-1.45,0.60,0xa85a3e);box(7.38,-1.83,0.60,8.47,-1.43,0.66,0x9a9a92);
wbox(8.451,-1.807,straatX(2.5),2.5,0.35,0,0.60,0xa85a3e);wbox(8.47,-1.83,straatX(2.5)+0.02,2.5,0.39,0.60,0.66,0x9a9a92);
gaasheg(7.40,-1.62,8.30,-1.62,1.90,0.7,true,0.66);
gaasheg(8.30,-1.62,straatX(2.5)-0.17,2.5,1.90,0.6,true,0.66);
// langs de straat op de zwarte bakken, open bij de voordeur
bakken(straatX(2.5),2.5,straatX(5.05),5.05);gaasheg(straatX(2.5)-0.15,2.5,straatX(5.05)-0.15,5.05,1.90,0.5,true,0.42);
bakken(straatX(6.55),6.55,straatX(11.45),11.45);gaasheg(straatX(6.55)-0.15,6.55,straatX(11.45)-0.15,11.45,1.90,0.5,true,0.42);
[5.05,6.55].forEach(y=>tak([straatX(y)-0.05,y,0],[straatX(y)-0.05,y,0.55],0.05,0.05,0x18181a,10));   // zwarte paaltjes bij de opening

/* ---- houten lattenhekjes met puntige latten en Z-schoor ---- */
function lattenhek(hx,hy,ang,w,h,col){const c=Math.cos(ang),s=Math.sin(ang),n=Math.round(w/0.105);
  for(let i=0;i<n;i++){const q=0.02+i*(w-0.06)/(n-1),lh=h-((i%2)?0.04:0);staand(hx+c*q,hy+s*q,ang,[[-0.035,0.06],[0.035,0.06],[0.035,lh-0.05],[0,lh],[-0.035,lh-0.05]],0.022,col)}
  const off=[-s*0.025,c*0.025];[0.22,0.80].forEach(z=>tak([hx+off[0],hy+off[1],z],[hx+c*w+off[0],hy+s*w+off[1],z],0.03,0.03,0xb89868,4));
  tak([hx+off[0]+c*0.05,hy+off[1]+s*0.05,0.24],[hx+off[0]+c*(w-0.05),hy+off[1]+s*(w-0.05),0.78],0.025,0.025,0xb89868,4)}
box(1.96,-1.82,0,2.05,-1.73,1.30,PAAL2);box(2.74,-1.82,0,2.83,-1.73,1.30,PAAL2);   // hekpalen tuinhekje
deurStart();lattenhek(2.74,-1.75,Math.PI,0.70,1.05,HEKHOUT);deurEind('tuinhekje',2.74,-1.75,1.5,0);   // tuinhekje: klikbaar, draait naar buiten (naar binnen zit het kattenkasteel in de weg)
// tweede hekje dwars over het pad, vlak voor de voordeur (foto 112121, 162201), dicht
{const g0=[8.70,5.50],nA=Math.atan2(ON[1],ON[0]),p=(t)=>[g0[0]+ON[0]*t,g0[1]+ON[1]*t];
 const a=p(0.04),b=p(1.10);box(a[0]-0.045,a[1]-0.045,0,a[0]+0.045,a[1]+0.045,1.25,PAAL2);box(b[0]-0.045,b[1]-0.045,0,b[0]+0.045,b[1]+0.045,1.25,PAAL2);
 deurStart();lattenhek(a[0]+ON[0]*0.06,a[1]+ON[1]*0.06,nA,0.98,1.02,HEKHOUT);deurEind('hekje',a[0]+ON[0]*0.06,a[1]+ON[1]*0.06,-1.55,0);
 const c=p(1.80);gaasheg(b[0],b[1],c[0],c[1],1.90,0.7,false,0)}
// zwarte roosterpoort precies waar de muur eindigt: ronde zwarte palen, paneel met dicht horizontaal rooster (foto 124518, 112121)
{const y=11.45,xa=9.061+(y-6.863)*0.27117+0.04,xb=straatX(y)-0.05;
 [xa,xb].forEach(x=>tak([x,y,0],[x,y,2.30],0.05,0.05,ZWART2,10));
 tak([xa+0.05,y,0.06],[xb-0.05,y,0.06],0.02,0.02,ZWART2,4);tak([xa+0.05,y,2.18],[xb-0.05,y,2.18],0.02,0.02,ZWART2,4);
 for(let z=0.14;z<2.16;z+=0.065)tak([xa+0.05,y,z],[xb-0.05,y,z],0.008,0.008,0x26262a,3);
 for(let x=xa+0.15;x<xb-0.08;x+=0.12)tak([x,y,0.06],[x,y,2.18],0.008,0.008,0x26262a,3)}


/* ---- zwart buizenframe met ovale lampionnen en een zwarte draadbol (foto 162600, 162704, 162525) ---- */
tak([0.75,-1.50,0],[0.75,-1.50,2.25],0.045,0.045,ZWART2,8);tak([2.15,-1.50,0],[2.15,-1.50,2.25],0.045,0.045,ZWART2,8);
tak([0.62,-1.50,2.17],[2.45,-1.50,2.17],0.032,0.032,ZWART2,8);
lampion(1.90,-1.50,1.80,0.12,0.21,0xd9773a);tak([1.90,-1.50,2.07],[1.90,-1.50,2.17],0.004,0.004,0x888888,3);
lampion(0.98,-1.50,1.80,0.12,0.21,0xa8b8c0);tak([0.98,-1.50,2.07],[0.98,-1.50,2.17],0.004,0.004,0x888888,3);
klont(2.36,-1.50,1.88,0.11,0.11,0.12,0x262626,0.08,9,6);tak([2.36,-1.50,2.0],[2.36,-1.50,2.17],0.004,0.004,0x888888,3);

/* ---- achter het kattenkasteel: stuk gaashek met klimop tussen de palen van het frame (Q 07-12) ---- */
gaasheg(0.85,-1.40,2.05,-1.40,1.90,0.7,false);

/* ---- kattenkasteel: zelfgebouwd van takken, plankjes met dakleer, huisje met blokhutwanden (foto 162600, 162553) ----
   voorkant naar het huis (noord); de trapjes aan de oostkant */
{const cx=1.55,cy=-0.72,HT=0x7a5a3c,TAKK=0x8a6a48,LEER=0x2c2c2e,KOKOS=0x9a8460;
 const plank=(x0,y0,x1,y1,z)=>{box(x0,y0,z-0.03,x1,y1,z,0x6a4a30);box(x0-0.01,y0-0.01,z,x1+0.01,y1+0.01,z+0.012,LEER)};
 // poten van ruwe stammetjes
 [[-0.33,-0.22],[0.33,-0.22],[-0.33,0.24],[0.33,0.24]].forEach(([dx,dy])=>tak([cx+dx,cy+dy,0],[cx+dx*0.95,cy+dy*0.95,0.52],0.032,0.028,TAKK,6));
 plank(cx-0.38,cy-0.26,cx+0.38,cy+0.28,0.52);                                  // grote vloer
 // blokhut: zijwanden van liggende rondhoutjes, achterwand plank
 for(let z=0.56;z<0.84;z+=0.045){tak([cx-0.27,cy-0.22,z],[cx-0.27,cy+0.08,z],0.022,0.022,HT,6);tak([cx+0.27,cy-0.22,z],[cx+0.27,cy+0.08,z],0.022,0.022,HT,6)}
 box(cx-0.27,cy-0.24,0.53,cx+0.27,cy-0.21,0.84,0x6a4a30);
 // gevel en zadeldak met dakleer (nok noord-zuid, puntgevel naar voren)
 staand(cx-0.27,cy+0.10,0,[[0,0],[0.54,0],[0.27,0.20]].map(([s,z])=>[s,z+0.84]),0.02,0x6a4a30);
 [[-1],[1]].forEach(([sg])=>{const P=[[cx,cy-0.32,1.06],[cx,cy+0.16,1.06],[cx+sg*0.36,cy+0.16,0.79],[cx+sg*0.36,cy-0.32,0.79]];plaatV(P,0,0,LEER);
   for(let k=1;k<4;k++){const t=k/4;tak([cx+sg*0.36*t,cy-0.32,1.06-0.27*t+0.005],[cx+sg*0.36*t,cy+0.16,1.06-0.27*t+0.005],0.006,0.006,0x1a1a1c,3)}});
 tak([cx,cy-0.33,1.07],[cx,cy+0.17,1.07],0.018,0.018,0x5a4028,6);              // nokbalk
 // laag hekje van blokjes voor de ingang
 [-0.2,-0.12,0.12,0.2].forEach((dx,i)=>box(cx+dx-0.03,cy+0.20,0.53,cx+dx+0.03,cy+0.25,0.62+(i%2)*0.05,HT));
 // trapjes naar beneden aan de oostkant
 plank(cx+0.38,cy-0.18,cx+0.66,cy+0.14,0.38);plank(cx+0.50,cy-0.14,cx+0.80,cy+0.18,0.22);plank(cx+0.66,cy-0.10,cx+0.96,cy+0.20,0.08);
 tak([cx+0.62,cy-0.05,0],[cx+0.62,cy-0.05,0.38],0.022,0.02,TAKK,5);tak([cx+0.78,cy,0],[cx+0.78,cy,0.22],0.02,0.02,TAKK,5);
 // grote schuine tak oost met kokosbal, zijtak met tweede bal lager
 kromtak([[cx+0.30,cy-0.12,0.52],[cx+0.40,cy-0.14,0.95],[cx+0.52,cy-0.16,1.40],[cx+0.62,cy-0.18,1.78]],0.04,0.028,TAKK,6);
 klont(cx+0.63,cy-0.18,1.86,0.11,0.11,0.09,KOKOS,0.25,8,5);
 kromtak([[cx+0.40,cy-0.14,0.95],[cx+0.62,cy-0.10,1.10],[cx+0.78,cy-0.06,1.28]],0.028,0.02,TAKK,5);
 klont(cx+0.80,cy-0.06,1.36,0.10,0.10,0.08,KOKOS,0.25,8,5);
 // twee gekruiste takken achter het huisje (V-vorm)
 kromtak([[cx+0.05,cy-0.20,0.52],[cx-0.02,cy-0.20,1.2],[cx-0.10,cy-0.19,1.95]],0.035,0.022,TAKK,6);
 kromtak([[cx-0.12,cy-0.18,0.52],[cx+0.06,cy-0.17,1.2],[cx+0.20,cy-0.16,1.78]],0.032,0.022,TAKK,6);
 // rechtopstaande paal west met kokosnestje erop
 tak([cx-0.30,cy-0.05,0.52],[cx-0.30,cy-0.05,1.55],0.035,0.03,TAKK,6);
 draai(cx-0.30,cy-0.05,[[0.03,1.55],[0.10,1.58],[0.14,1.66],[0.13,1.70],[0.08,1.66],[0.02,1.64]],KOKOS,10);
 // twee plankjes hoger in de takken
 plank(cx-0.32,cy-0.22,cx+0.32,cy+0.06,1.26);plank(cx-0.02,cy-0.22,cx+0.42,cy+0.04,1.55)}

/* ---- jong boompje met steunstok naast het kasteel (foto 162525, 162600) ---- */
kromtak([[2.08,-1.00,0],[2.07,-1.00,0.7],[2.10,-1.01,1.3],[2.06,-1.0,1.75]],0.022,0.008,0x6a5444,5);
[[1.0,0.3,0.35],[1.25,-0.25,0.3],[1.5,0.2,0.25]].forEach(([z,dx,l])=>tak([2.08,-1.0,z],[2.08+dx,-1.0+l*0.3,z+l],0.01,0.004,0x6a5444,4));
tak([2.13,-1.02,0],[2.13,-1.02,1.1],0.01,0.01,BAMBOE,4);
/* ---- bamboe-fakkel bij de westheg (foto 162553) ---- */
tak([0.22,3.55,0],[0.22,3.55,1.35],0.018,0.016,BAMBOE,5);draai(0.22,3.55,[[0.02,1.30],[0.05,1.33],[0.05,1.48],[0.02,1.50]],0x2a2a2a,8);

/* ---- regenpijpen, ramen en lamp in de straatgevel (foto 111841, 111847, 111851, 111926) ---- */
tak([3.02,-0.05,0],[3.02,-0.05,2.70],0.04,0.04,0xb0b4b4,8);tak([3.02,-0.05,2.70],[3.02,0.02,2.78],0.04,0.04,0xb0b4b4,8);
tak([7.17,-0.06,0],[7.17,-0.06,2.70],0.04,0.04,0xb0b4b4,8);tak([7.17,-0.06,2.70],[7.17,0.02,2.78],0.04,0.04,0xb0b4b4,8);
// raam in de straatgevel: Barts kamer links van de voordeur, het grote raam rechts ervan (plek en maat uit de SketchUp-openingen)
function gevelraam(s0,s1,z0,z1){const a=gevelP(s0),A=SA,o=[ON[0]*0.012,ON[1]*0.012],L=s1-s0;
  staand(a[0]+o[0],a[1]+o[1],A,[[0,z0],[L,z0],[L,z1],[0,z1]],0.01,0x8fa6b2);   // glas (deels doorzichtig)
  const fr=(q0,q1,y0,y1)=>staand(a[0]+o[0]*2,a[1]+o[1]*2,A,[[q0,y0],[q1,y0],[q1,y1],[q0,y1]],0.02,KOZIJN);
  fr(-0.07,0,z0-0.05,z1+0.07);fr(L,L+0.07,z0-0.05,z1+0.07);fr(0,L,z1,z1+0.07);fr(0,L,z0-0.05,z0);fr(L*0.42-0.04,L*0.42+0.04,z0,z1);
  const wt=(q0,q1,y0,y1)=>staand(a[0]+o[0]*2.6,a[1]+o[1]*2.6,A,[[q0,y0],[q1,y0],[q1,y1],[q0,y1]],0.015,0xdedad0);
  wt(0.02,0.06,z0+0.03,z1-0.03);wt(L*0.42-0.08,L*0.42-0.04,z0+0.03,z1-0.03);wt(0.02,L*0.42-0.04,z1-0.07,z1-0.03);wt(0.02,L*0.42-0.04,z0+0.03,z0+0.07);  // wit draaiend raam
  fr(L*0.42+0.04,L,z1-0.08,z1);                                                                                                // rolgordijnkast

  staand(a[0]+ON[0]*0.06,a[1]+ON[1]*0.06,A,[[-0.06,z0-0.09],[L+0.06,z0-0.09],[L+0.06,z0-0.05],[-0.06,z0-0.05]],0.12,0x3a3c40)}
gevelraam(1.455,3.313,0.80,2.05);gevelraam(9.466,11.322,0.80,2.05);   // openingen uit SketchUp
{const p=gevelP(5.35);staand(p[0]+ON[0]*0.04,p[1]+ON[1]*0.04,SA,[[0,2.30],[0.09,2.30],[0.09,2.55],[0,2.55]],0.07,0xd8d4c8);   // buitenlamp
 staand(p[0]+ON[0]*0.015,p[1]+ON[1]*0.015,SA,[[-0.02,2.02],[0.13,2.02],[0.13,2.12],[-0.02,2.12]],0.02,0xe8e8e0)}                   // huisnummer 25
/* ---- verkeersbord-tafeltje in het pad (foto 162509, 112108) ---- */
{const tx=3.75,ty=-1.10;draai(tx,ty,[[0,0.60],[0.31,0.60],[0.31,0.63],[0,0.63]],0xc8302a,20);
 draai(tx,ty,[[0,0.632],[0.25,0.632],[0.25,0.636],[0,0.636]],0xeeeeee,20);
 [0,2.09,4.19].forEach(a=>tak([tx+Math.cos(a)*0.12,ty+Math.sin(a)*0.12,0.60],[tx+Math.cos(a)*0.24,ty+Math.sin(a)*0.24,0],0.013,0.013,0xdddddd,5));
 draai(tx+0.08,ty,[[0.08,0.636],[0.12,0.80],[0.13,0.82],[0.0,0.82]],0xb0603a,12)}
/* =====================================================================
   1.05 WC (x 7.51-8.83, y 7.51-8.39) — uit Q's 10 foto's in map 1.05 (010954-011026).
   Zwarte vloertegels 20x20, witte wandtegels (liggend, halfsteens) tot 1,2 m, daarboven perzik-wit stucwerk.
   Staand toilet met opbouwreservoir tegen de oostmuur, fonteintje in de noordwesthoek, spiraal-wandlamp erboven.
   Weggelaten (los/rommel): stapel stripboeken + krukje, gele afvalbak, borstels, handdoek, flesjes.
   ===================================================================== */
{const X0=7.509,X1=8.829,Y0=7.509,Y1=8.389,TEG=0xf3f3ef,VOEG=0xc9c9c2,ZW=0x232326;
 box(X0,Y0,0,X1,Y1,0.012,ZW);
 for(let x=X0+0.2;x<X1;x+=0.2)box(x-0.003,Y0,0.012,x+0.003,Y1,0.013,0x6a6a66);
 for(let y=Y0+0.2;y<Y1;y+=0.2)box(X0,y-0.003,0.012,X1,y+0.003,0.013,0x6a6a66);
 // wandtegels: per muur een tegellaag van 1 cm met voegen (rijen 15 cm, tegels 30 cm, halfsteens)
 const wand=(ax,ay,bx,by,nx,ny)=>{const L=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/L,uy=(by-ay)/L,P=(s,o)=>[ax+ux*s+nx*o,ay+uy*s+ny*o];
   {const p=P(0,0),q=P(L,0);wbox(p[0],p[1],q[0],q[1],-0.01*(ux*ny-uy*nx),0,1.2,TEG)}
   for(let r=1;r<=8;r++){const z=r*0.15,p=P(0,0.011),q=P(L,0.011);wbox(p[0],p[1],q[0],q[1],-0.003*(ux*ny-uy*nx),z-0.004,z+0.002,VOEG)}
   for(let r=0;r<8;r++)for(let s=(r%2)*0.15+0.3;s<L-0.02;s+=0.3){const p=P(s,0.011),q=P(s+0.005,0.011);wbox(p[0],p[1],q[0],q[1],-0.003*(ux*ny-uy*nx),r*0.15,r*0.15+0.15,VOEG)}};
 wand(X0,Y1,X1,Y1,0,-1);wand(X1,Y1,X1,Y0,-1,0);wand(X0,Y0,X0,Y1,1,0);
 wand(X0,Y0,7.51,Y0,0,1);wand(8.44,Y0,X1,Y0,0,1);                  // stukjes zuidmuur naast de deur
 // toilet: reservoir op de oostmuur, pot met de bril, deksel omhoog tegen het reservoir
 box(8.63,7.83,0.74,8.82,8.29,1.08,0xf6f6f2);box(8.64,7.95,1.08,8.80,8.20,1.09,0xe8e8e2);     // reservoir + drukknop
 const draaiE=(cx,cy,pr,sx,sy,col,n=16)=>{for(let i=0;i<pr.length-1;i++)for(let k=0;k<n;k++){const a0=k/n*2*Math.PI,a1=(k+1)/n*2*Math.PI;
   const p=(j,a)=>[cx+Math.cos(a)*pr[j][0]*sx,cy+Math.sin(a)*pr[j][0]*sy,pr[j][1]];const dz=pr[i+1][1]-pr[i][1],dr=pr[i+1][0]-pr[i][0],q=a=>[Math.cos(a)*dz/sx,Math.sin(a)*dz/sy,-dr];
   tri3(p(i,a0),p(i,a1),p(i+1,a1),col,q(a0),q(a1),q(a1));tri3(p(i,a0),p(i+1,a1),p(i+1,a0),col,q(a0),q(a1),q(a0))}};
 draaiE(8.38,8.06,[[0.0,0.0],[0.12,0.0],[0.11,0.12],[0.12,0.25],[0.17,0.34],[0.19,0.39],[0.19,0.40],[0.0,0.40]],1.35,1.0,0xf6f6f2,18);   // pot (ovaal, naar het westen)
 draaiE(8.36,8.06,[[0.0,0.40],[0.20,0.40],[0.21,0.42],[0.13,0.43],[0.10,0.43]],1.35,1.02,0xfafaf6,18);                               // bril
 box(8.52,7.93,0.40,8.58,8.19,0.44,0xeeeee8);                                                                                       // scharnier
 staand(8.585,7.86,Math.PI/2,[[0,0.44],[0.05,0.62],[0.13,0.74],[0.20,0.77],[0.27,0.74],[0.35,0.62],[0.40,0.44]],0.025,0xf6f6f2);   // deksel omhoog
 // fonteintje in de noordwesthoek, kraan erboven, afvoerbuisje
 plaat([[7.53,8.37],[7.53,8.15],[7.60,8.08],[7.78,8.05],[7.92,8.10],[7.95,8.20],[7.95,8.37]],0.76,0.86,0xf6f6f2);
 plaat([[7.60,8.30],[7.60,8.16],[7.70,8.12],[7.84,8.14],[7.88,8.22],[7.88,8.30]],0.861,0.862,0xd8d8d2);
 tak([7.86,8.34,0.86],[7.86,8.34,1.04],0.012,0.012,0xc8c8c8,6);tak([7.86,8.34,1.04],[7.86,8.26,1.08],0.01,0.01,0xc8c8c8,6);tak([7.86,8.26,1.08],[7.84,8.20,1.00],0.008,0.008,0xc8c8c8,6);
 tak([7.80,8.36,0.76],[7.80,8.36,0.40],0.012,0.012,0xf0f0ea,6);
 // handdoekhaakje en wc-rolhouder op de noordmuur
 cyl(8.02,8.375,1.00,1.03,0.02,0.02,0xeeeeea,8);
 box(8.30,8.36,0.94,8.32,8.385,0.97,0xc8c8c8);tak([8.31,8.37,0.955],[8.31,8.26,0.955],0.005,0.005,0xc8c8c8,4);
 // spiraal-wandlamp boven het fonteintje (foto 011005, 011012): zwarte staaf met een gebogen lichtlint
 box(7.84,8.36,1.90,7.92,8.389,2.06,0x1a1a1a);tak([7.88,8.33,1.80],[7.88,8.33,2.28],0.008,0.008,0x1a1a1a,6);
 {const P=[];for(let i=0;i<=14;i++){const t=i/14,a=t*Math.PI*2.2;P.push([7.88+Math.cos(a)*0.05,8.31+Math.sin(a)*0.02,1.84+t*0.38])}kromtak(P,0.012,0.012,0xfff6dc,6)}}

/* =====================================================================
   1.03 METERKAST (x 6.80-8.27, y 4.60-5.05, deur x 6.82-7.72) — uit Q's 8 foto's in map 1.03 (110806-110829).
   Achterwand: groepenkast bovenin, slimme meter op zwart paneel, zwarte gaskast met trechter, grijze AquaHeat-unit
   (stadswarmte) met router en stekkerdozen erop, leidingen eronder. Rechts (west) een OSB-plaat met kastjes en een blauwe buis.
   Weggelaten (los/rommel): tassen, kleding, losse snoeren.
   ===================================================================== */
{const Y=4.602,ZWA=0x1c1c1c;
 box(7.15,Y,1.55,7.50,Y+0.07,2.30,ZWA);for(let i=0;i<6;i++)box(7.20+i*0.04,Y+0.07,2.02,7.235+i*0.04,Y+0.10,2.12,0xe8e8e2);   // groepenkast + automaten
 box(7.15,Y,0.95,7.50,Y+0.06,1.55,0x2a2522);box(7.22,Y+0.06,1.25,7.42,Y+0.15,1.52,0xe6e6de);box(7.26,Y+0.15,1.44,7.36,Y+0.152,1.48,0x9ab08a); // meterpaneel + slimme meter
 box(7.17,Y+0.06,0.98,7.47,Y+0.17,1.22,ZWA);plaat([[7.25,Y+0.07],[7.39,Y+0.07],[7.35,Y+0.15],[7.29,Y+0.15]],0.86,0.98,ZWA);          // gaskast + trechter
 box(7.02,Y,0.42,7.68,Y+0.26,0.88,0x4a4a4c);box(7.08,Y+0.26,0.70,7.20,Y+0.262,0.77,0xf2f2f2);                                  // AquaHeat
 box(7.42,Y+0.04,0.88,7.66,Y+0.12,1.06,0xf2f2ee);box(7.06,Y+0.05,0.88,7.22,Y+0.11,0.93,0xeeeeea);                              // router + stekkerdoos
 for(const x of [7.10,7.22,7.36,7.50])tak([x,Y+0.12,0.42],[x,Y+0.12,0.0],0.025,0.025,x===7.36?0x8a2a2a:0x3a3a3a,6);           // leidingen
 for(const x of [6.95,7.00,7.05])tak([x,Y+0.05,0],[x,Y+0.05,2.55],0.012,0.012,0xe8e2c8,5);                                       // witte buizen
 // OSB-plaat op de westwand met kastjes en blauwe waterleiding (foto 110824)
 box(6.804,Y+0.02,0.10,6.83,5.04,2.40,0xb08a5a);box(6.83,4.72,1.55,6.87,4.90,1.75,0xf0f0ee);box(6.83,4.75,1.10,6.86,4.88,1.28,0xf0f0ee);box(6.83,4.90,0.80,6.86,5.02,0.95,0xf0f0ee);
 tak([6.86,4.68,0.05],[6.86,4.68,1.55],0.018,0.018,0x2a6ac8,6);}

/* =====================================================================
   1.06 WOONKAMER + KEUKEN — uit Q's 105 foto's in map 1.06 (notities_106.md).
   Woon/eet x 0.14-4.99, y 5.48-11.24; strook x 5-6.5 achter 1.07; keuken x 6.48-9.6, y 8.49-11.24.
   Weggelaten (los/rommel): katten, laptops, fruitschaal, kaarsen, tassen, kussens en plaids, snuisterijen op kasten,
   alles op de vensterbanken, de schildpad op de kist, spullen op het aanrecht.
   ===================================================================== */
{const ZW=0x161616,EIK=0x8a5a30,WITK=0xf2f2ee,RVS=0xa8a8a6,GOUD=0xb89a50,S=(a,b)=>a+(b-a)*rnd();
 const gordijn=(x0,x1,y,z0,z1,col,dir=1)=>{const n=Math.max(2,Math.round((x1-x0)/0.11));
   for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n,ya=y+(i%2?0.045:0)*dir,yb=y+((i+1)%2?0.045:0)*dir;
     quad([MM(a),MM(ya),MM(z0)],[MM(b),MM(yb),MM(z0)],[MM(b),MM(yb),MM(z1)],[MM(a),MM(ya),MM(z1)],col)}};
 const lijst=(x,y0,y1,z0,z1,col,fr=0x3a2a1a,wx=1)=>{box(x,y0,z0,x+0.03*wx,y1,z1,fr);box(x+0.031*wx,y0+0.03,z0+0.03,x+0.032*wx,y1-0.03,z1-0.03,col)};
 const lijstY=(y,x0,x1,z0,z1,col,fr=0x3a2a1a,wy=1)=>{box(x0,y,z0,x1,y+0.03*wy,z1,fr);box(x0+0.03,y+0.031*wy,z0+0.03,x1-0.03,y+0.032*wy,z1-0.03,col)};
 const glasblokken=(x0,x1,z0,z1,nx,nz,y)=>{box(x0,y-0.01,z0,x1,y+0.01,z1,0xc8c8c0);
   for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){const a=x0+(x1-x0)*i/nx,b=x0+(x1-x0)*(i+1)/nx,c=z0+(z1-z0)*k/nz,d=z0+(z1-z0)*(k+1)/nz;box(a+0.012,y-0.04,c+0.012,b-0.012,y+0.04,d-0.012,0xe6eef0)}};

 /* ---- noordwand woonkamer: glasbouwsteen in de nis (in het model dichtgezet met één vlak; foto 111217, 003615) ---- */
 muurgat(1,11.23,11.25,1.712,3.572,0.80,2.04);   // binnenvlak liep in het model dicht over de nis
 glasblokken(1.712,3.572,0.80,2.04,10,8,11.38);
 box(1.64,11.08,0.76,3.64,11.36,0.80,WITK);                                   // brede witte vensterbank
 box(1.85,11.16,0.15,3.45,11.235,0.62,WITK);for(let x=1.88;x<3.45;x+=0.06)box(x,11.15,0.16,x+0.03,11.16,0.61,0xe4e4de);  // buisradiator
 box(1.15,11.13,2.52,4.15,11.20,2.56,WITK);                                   // gordijnrail tegen het plafond
 gordijn(1.18,1.78,11.10,0.02,2.52,0x1f3a38);gordijn(3.52,4.12,11.10,0.02,2.52,0x1f3a38);   // teal gordijnen tot de vloer

 /* ---- pui (zuid): rode brokaat gordijnen, rail, witte convector, binnenkant kozijn ---- */
 box(0.15,5.52,2.52,3.15,5.58,2.56,WITK);
 gordijn(0.16,0.40,5.56,0.02,2.52,0x8a2e22,1);gordijn(2.12,3.05,5.56,0.02,2.52,0x8a2e22,1);
 box(1.05,5.52,0.08,2.20,5.74,0.42,WITK);for(let x=1.09;x<2.18;x+=0.04)box(x,5.55,0.42,x+0.02,5.71,0.425,0xb8b8b2);
 [[0.7,1.0],[1.7,2.0]].forEach(([a])=>{box(a,5.56,0,a+0.03,5.70,0.08,0xd8d8d2)});

 /* ---- piano (Eisenberg, zwart) in de zuidoosthoek, toetsen naar het noorden; gitaren erboven (foto 111155, 111207, 111212) ---- */
 box(3.50,5.49,0.0,4.85,5.98,1.06,ZW);box(3.47,5.49,1.06,4.88,6.00,1.09,ZW);              // kast + deksel
 box(3.55,5.98,0.70,4.80,6.14,0.73,ZW);box(3.58,5.99,0.73,4.77,6.12,0.765,WITK);          // klavier
 for(let i=0;i<36;i++){const x=3.60+i*0.033;if([1,2,4,5,6].includes(i%7))box(x-0.006,6.00,0.765,x+0.006,6.08,0.79,ZW)}
 box(3.55,5.98,0.765,4.80,6.02,0.98,ZW);                                                 // klep achter de toetsen
 box(3.52,5.98,0,3.58,6.14,0.70,ZW);box(4.77,5.98,0,4.83,6.14,0.70,ZW);                 // wangen
 box(3.40,6.20,0.44,3.95,6.52,0.52,0x6a3a2a);[[3.42,6.22],[3.90,6.22],[3.42,6.47],[3.90,6.47]].forEach(([x,y])=>box(x,y,0,x+0.035,y+0.035,0.44,ZW));  // krukje
 /* gitaren (foto's Q 13:58): links zwarte Cort single-cut, rechts zwarte Stratocaster met lichte kop; hoog aan zwarte wandhaken, Strat iets lager */
 const gitaar=(cx,ztop,les)=>{const W=5.483,yc=W+0.06,yf=yc+0.025,ZW2=0x101014,CH=0xc8c8c8;
   const L=0.43,V0=ztop-(les?1.00:1.01);           // V0 = onderkant body
   const P=(u,v)=>[-u,V0+v];                           // foto-coördinaten (u naar rechts gezien vanuit de kamer) -> staand (s,z)
   const B=les?[[0,0],[0.09,0.02],[0.15,0.07],[0.165,0.14],[0.15,0.21],[0.125,0.27],[0.13,0.31],[0.15,0.35],[0.135,0.41],[0.115,0.44],[0.095,0.42],[0.07,0.36],[0.045,0.34],[0.03,0.37],[-0.04,0.44],[-0.09,0.43],[-0.13,0.38],[-0.135,0.32],[-0.125,0.27],[-0.15,0.21],[-0.165,0.14],[-0.15,0.07],[-0.09,0.02]]
              :[[0,0],[0.10,0.02],[0.16,0.08],[0.165,0.16],[0.135,0.23],[0.13,0.28],[0.155,0.33],[0.15,0.38],[0.12,0.39],[0.09,0.34],[0.05,0.32],[0.03,0.33],[-0.03,0.32],[-0.07,0.34],[-0.10,0.43],[-0.13,0.45],[-0.16,0.42],[-0.155,0.33],[-0.13,0.25],[-0.16,0.16],[-0.16,0.08],[-0.10,0.02]];
   staand(cx,yc,0,B.map(([u,v])=>P(u,v)),0.045,ZW2);
   const vlak=(pts,col,d=0.004,off=0)=>staand(cx,yf+off+d/2,0,pts.map(([u,v])=>P(u,v)),d,col);
   const rh=(u0,v0,w,h,col,off=0)=>vlak([[u0-w/2,v0-h/2],[u0+w/2,v0-h/2],[u0+w/2,v0+h/2],[u0-w/2,v0+h/2]],col,0.006,off);
   if(les){vlak([[0.03,0.21],[0.065,0.21],[0.105,0.29],[0.085,0.36],[0.035,0.36]],0xece8dc);
     rh(0,0.33,0.075,0.035,0x1a1a1a,0.004);rh(0,0.22,0.075,0.035,0x1a1a1a,0.004);rh(0,0.17,0.07,0.012,CH,0.004);rh(0,0.125,0.065,0.014,CH,0.004);
     for(const [u,v] of [[0.075,0.15],[0.095,0.10],[0.115,0.135],[0.085,0.055]])tak([cx-u,yf,V0+v],[cx-u,yf+0.022,V0+v],0.012,0.011,0xb08a30,8)}
   else{vlak([[-0.10,0.13],[0.02,0.06],[0.11,0.09],[0.135,0.20],[0.11,0.30],[0.05,0.325],[-0.03,0.325],[-0.09,0.30],[-0.11,0.22]],0xece8dc);
     for(const v of [0.29,0.235])rh(0,v,0.075,0.02,0xe8e2cc,0.004);vlak([[-0.04,0.165],[0.035,0.18],[0.035,0.2],[-0.04,0.185]],0xe8e2cc,0.006,0.004);
     rh(0,0.12,0.075,0.035,CH,0.004);
     for(const [u,v] of [[0.06,0.14],[0.085,0.10],[0.105,0.06]])tak([cx-u,yf,V0+v],[cx-u,yf+0.02,V0+v],0.011,0.01,0xe8e2cc,8);
     vlak([[0.07,0.03],[0.10,0.02],[0.11,0.045],[0.08,0.05]],CH,0.004)}
   // hals: toets (palissander) op een esdoorn/zwarte hals, frets als dunne lijnen
   const top=V0+0.40+L;box(cx-0.024,yc-0.012,V0+0.34,cx+0.024,yc+0.012,top,les?ZW2:0xc8a060);
   box(cx-0.026,yc+0.012,V0+0.34,cx+0.026,yc+0.02,top,0x3a2418);
   for(let k=1;k<14;k++){const z=top-0.02-k*0.03*(1-k*0.02);box(cx-0.026,yc+0.02,z,cx+0.026,yc+0.022,z+0.002,0x9a9a92)}
   // kop met stemmechanieken
   const K=les?[[-0.035,0],[0.035,0],[0.045,0.14],[0.02,0.18],[-0.03,0.17],[-0.045,0.14]]:[[-0.02,0],[0.03,0],[0.035,0.03],[0.02,0.12],[0.035,0.17],[0.0,0.20],[-0.03,0.18],[-0.045,0.06]];
   staand(cx,yc+0.005,0,K.map(([u,v])=>[-u,top+v]),0.018,les?ZW2:0xd0a868);
   for(let k=0;k<6;k++){if(les){const sd=k<3?1:-1,v=0.04+(k%3)*0.045;tak([cx-sd*0.04,yc+0.005,top+v],[cx-sd*0.065,yc+0.005,top+v],0.006,0.006,CH,5)}
     else{const v=0.035+k*0.027;tak([cx+0.035,yc+0.014,top+v],[cx+0.035,yc+0.035,top+v],0.007,0.007,CH,6)}}
   // zwarte wandhaak onder de kop
   box(cx-0.03,W,top-0.04,cx+0.03,W+0.02,top+0.04,0x151515);for(const s of [-1,1])tak([cx+s*0.035,W+0.02,top-0.005],[cx+s*0.035,yc+0.05,top+0.005],0.008,0.008,0x151515,6)};
 gitaar(4.55,2.47,1);gitaar(4.05,2.38,0);

 /* ---- eettafel (oude eiken uitschuiftafel, lange as oost-west), stoelen, vier draadlampen aan een rail ---- */
 {const X0=1.55,X1=3.35,Y0=6.25,Y1=7.20;box(X0,Y0,0.74,X1,Y1,0.79,EIK);box(X0+0.06,Y0+0.06,0.62,X1-0.06,Y1-0.06,0.74,0x7a4c28);
  [[X0+0.04,Y0+0.04],[X1-0.11,Y0+0.04],[X0+0.04,Y1-0.11],[X1-0.11,Y1-0.11]].forEach(([x,y])=>box(x,y,0,x+0.07,y+0.07,0.74,0x7a4c28));
  box(X1-0.07,6.55,0.64,X1-0.055,6.90,0.72,0x6a4020);box(X1-0.06,6.70,0.66,X1-0.03,6.74,0.70,ZW)}                  // laatje met zwart greepje
 // groene stoelen (foto's Q 13:58): één strakke groene hoes over zitting en dunne rugleuning, donkere taps toelopende poten, achterpoten schuin naar achteren; ver onder de tafel geschoven
 const stoelG=(x,y,fy)=>{const G=0x4e6e3a,PT=0x2a1c14,f=fy,R=(d)=>y-f*d;   // fy=+1: kijkt naar het noorden; d = afstand naar achteren vanaf de voorkant
   const yv=y,ya=R(0.46);box(x-0.22,Math.min(yv,ya),0.33,x+0.22,Math.max(yv,ya),0.47,G);
   const b0=R(0.46),b1=R(0.39);   // dunne rug, licht achterover
   {const P=[[x-0.22,b0,0.47],[x+0.22,b0,0.47],[x+0.22,b0-f*0.05,0.92],[x-0.22,b0-f*0.05,0.92]],Q=[[x-0.22,b1,0.47],[x+0.22,b1,0.47],[x+0.22,b1-f*0.05,0.92],[x-0.22,b1-f*0.05,0.92]];
    const q=(a,b,c,d)=>quad(a.map(MM),b.map(MM),c.map(MM),d.map(MM),G);q(P[0],P[1],P[2],P[3]);q(Q[0],Q[1],Q[2],Q[3]);q(P[3],P[2],Q[2],Q[3]);q(P[0],P[3],Q[3],Q[0]);q(P[1],P[2],Q[2],Q[1])}
   for(const sx of [-1,1]){tak([x+sx*0.18,R(0.04),0.33],[x+sx*0.18,R(0.02),0],0.022,0.016,PT,4);tak([x+sx*0.18,R(0.42),0.33],[x+sx*0.19,R(0.52),0],0.022,0.016,PT,4)}};
 stoelG(1.95,6.60,1);stoelG(2.85,6.60,1);stoelG(1.95,6.85,-1);stoelG(2.85,6.85,-1);
 // grijze stoel met sledepoten aan de oostkop
 {const x=3.52,y=6.72;box(x-0.23,y-0.23,0.44,x+0.22,y+0.23,0.50,0x55585c);box(x+0.16,y-0.23,0.50,x+0.24,y+0.23,0.95,0x55585c);
  for(const s of [-1,1]){tak([x-0.24,y+s*0.2,0.01],[x+0.22,y+s*0.2,0.01],0.008,0.008,0xc8c8c8,5);tak([x-0.24,y+s*0.2,0.01],[x-0.18,y+s*0.2,0.44],0.008,0.008,0xc8c8c8,5);tak([x+0.22,y+s*0.2,0.01],[x+0.16,y+s*0.2,0.44],0.008,0.008,0xc8c8c8,5)}}
 box(1.70,6.70,2.56,3.20,6.75,2.60,0xb8b8b8);                                  // aluminium rail
 [[1.85,6.62,1.95],[2.30,6.85,1.52],[2.75,6.60,1.62],[3.12,6.84,1.92]].forEach(([x,y,z])=>{
   tak([x,y,z+0.42],[x,6.725,2.56],0.004,0.004,0xe8e8e0,3);
   draai(x,y,[[0.03,z+0.42],[0.12,z+0.40],[0.14,z+0.20],[0.13,z+0.02],[0.11,z]],0xf2ead8,14);
   for(let k=0;k<5;k++){const a=rnd()*6.3,b=a+S(0.8,2.2);kromtak([[x+Math.cos(a)*0.145,y+Math.sin(a)*0.145,z+S(0.02,0.38)],[x+Math.cos((a+b)/2)*0.16,y+Math.sin((a+b)/2)*0.16,z+S(0.05,0.36)],[x+Math.cos(b)*0.145,y+Math.sin(b)*0.145,z+S(0.02,0.38)]],0.005,0.005,0xfaf2e0,3)}});

 /* ---- westwand: palm in okerpot, harp, figurenschilderij, pianobankje, grijze bank, dierenschilderij (foto 111202, 111212) ---- */
 draai(0.48,5.85,[[0.12,0],[0.17,0.04],[0.18,0.34],[0.0,0.34]],0xc8902a,14);
 zachtStart();for(let k=0;k<11;k++){const a=k/11*6.28+rnd()*0.4,L=S(0.55,0.85),up=S(0.9,1.5),bx=0.48,by=5.85;
   const P=[[bx,by,0.34],[bx+Math.cos(a)*L*0.35,by+Math.sin(a)*L*0.35*0.8,0.34+up*0.7],[bx+Math.cos(a)*L*0.8,by+Math.sin(a)*L*0.8*0.8,0.34+up*0.85],[bx+Math.cos(a)*L,by+Math.sin(a)*L*0.8,0.34+up*0.7]];
   const Q=P.map(p=>[Math.min(Math.max(p[0],0.18),1.3),Math.max(p[1],5.52),p[2]]);kromtak(Q,0.006,0.004,0x3a5a2a,4);
   for(let j=1;j<7;j++){const t=j/7,i=Math.min(2,Math.floor(t*3)),f=t*3-i,p=[0,1,2].map(c=>Q[i][c]+(Q[i+1][c]-Q[i][c])*f);
     for(const sd of [-1,1])tak(p,[p[0]-Math.sin(a)*0.16*sd,p[1]+Math.cos(a)*0.16*sd,p[2]-0.09],0.012,0.002,0x4a6a32,3)}}zachtEind();
 {const B=[0.42,6.86,0.06],T1=[0.24,6.22,1.34],T2=[0.46,6.98,1.20];                     // harp tegen de westmuur
  tak([0.40,6.80,0],[0.44,6.92,0],0.06,0.06,ZW,8);
  tak(B,T1,0.075,0.04,0xb89870,8);                                                         // klankkast
  tak([0.46,6.96,0.04],T2,0.03,0.03,ZW,8);                                                 // zuil
  kromtak([T1,[0.30,6.45,1.36],[0.36,6.66,1.24],[0.42,6.84,1.30],T2],0.03,0.03,ZW,8);     // hals
  for(let j=1;j<10;j++){const t=j/10,p=[0,1,2].map(c=>B[c]+(T1[c]-B[c])*t),q=[p[0]+0.06,p[1]+0.04+0.02*t,1.24+0.08*Math.sin(t*3)];tak(p,q,0.0025,0.0025,0xd8d0c0,3)}}
 lijst(0.142,6.02,6.50,1.52,2.08,0x2a4a9a,GOUD);                                        // figurenschilderij in goudlijst
 box(0.22,7.02,0.44,0.80,7.38,0.52,ZW);[[0.24,7.04],[0.75,7.04],[0.24,7.33],[0.75,7.33]].forEach(([x,y])=>box(x,y,0,x+0.03,y+0.03,0.44,ZW));  // pianobankje
 {const G=0x8a8a88,X0=0.145,X1=1.07,Y0=7.55,Y1=9.85;                                     // grijze 3-zits bank
  box(X0+0.05,Y0+0.05,0.0,X1-0.05,Y1-0.05,0.10,0x2a2a2a);box(X0,Y0+0.22,0.10,X1,Y1-0.22,0.30,G);
  for(let i=0;i<3;i++){const a=Y0+0.22+(Y1-Y0-0.44)*i/3,b=Y0+0.22+(Y1-Y0-0.44)*(i+1)/3;box(X0+0.22,a+0.005,0.30,X1-0.02,b-0.005,0.44,G);box(X0,a+0.005,0.30,X0+0.24,b-0.005,0.78,G)}
  box(X0,Y0,0.10,X1,Y0+0.22,0.64,G);box(X0,Y1-0.22,0.10,X1,Y1,0.64,G)}
 lijst(0.142,8.22,9.18,1.22,2.10,0x8a5a28,0x2a2620);                                    // dierenschilderij

 /* ---- noordwesthoek: kerstboom in rieten mand op een wit bankje, kattenboom, booglamp, oranje bank (foto 111217, 003615, 003621) ---- */
 box(0.25,10.28,0,1.05,11.08,0.32,WITK);
 draai(0.66,10.68,[[0.18,0.32],[0.24,0.36],[0.25,0.58],[0.0,0.58]],0xa8844a,14);
 // de boom zelf (foto 003841, 003852): echte, open spar met losse etages hangende takken, veel lichtjes, goudkleurig piekje. Niet botsend.
 {zachtStart();const TX=0.66,TY=10.68,ZB=0.58,ZT=2.22,GR=0x2e4a2a,LICHT=0xfff2b0;
  tak([TX,TY,ZB-0.03],[TX,TY,ZT],0.03,0.006,0x4a3020,6);
  const SPR=[];
  const spray=(P0,dx,dy,L,droop,w0)=>{                                   // platte, licht hangende naaldentak met kartelrand
    const px=-dy,py=dx,N=7,Lt=[],Rt=[];
    for(let i=0;i<=N;i++){const t=i/N,sx=P0[0]+dx*L*t,sy=P0[1]+dy*L*t,sz=P0[2]-droop*L*t*t+0.03*t*t*t,
      w=(w0*Math.sin(Math.PI*Math.min(1,t*1.15))+0.01)*(i%2?1.35:0.8),c=[sx,sy,sz];
      Lt.push([sx+px*w,sy+py*w,sz-w*0.35]);Rt.push([sx-px*w,sy-py*w,sz-w*0.35]);SPR.push([c,Lt[i],Rt[i]])}
    for(let i=0;i<N;i++){const c0=SPR[SPR.length-N-1+i][0],c1=SPR[SPR.length-N+i][0];
      tri3(c0,Lt[i],Lt[i+1],GR);tri3(c0,Lt[i+1],c1,GR);tri3(c0,c1,Rt[i+1],GR);tri3(c0,Rt[i+1],Rt[i],GR)}};
  for(let z=0.70,k=0;z<ZT-0.10;z+=0.10,k++){
    const f=Math.max(0,1-(z-0.65)/(ZT-0.55)),Lmax=0.52*Math.pow(f,0.8)+0.10,n=z>1.85?5:8,a0=rnd()*6.28;
    for(let j=0;j<n;j++){const a=a0+j/n*6.28+(rnd()-0.5)*0.5;let dx=Math.cos(a),dy=Math.sin(a),L=Lmax*(0.8+rnd()*0.35);
      // muren in de hoek (x 0.14, y 11.24): tak korter maken zodat hij er niet doorheen steekt
      if(dx<0)L=Math.min(L,(TX-0.20)/-dx);if(dy>0)L=Math.min(L,(11.17-TY)/dy);if(L<0.08)continue;
      const z0=z+(rnd()-0.5)*0.04;
      kromtak([[TX,TY,z0],[TX+dx*L*0.5,TY+dy*L*0.5,z0-0.06*L],[TX+dx*L,TY+dy*L,z0-0.10*L+0.02]],0.008,0.004,0x3a2a1a,4);
      spray([TX+dx*0.03,TY+dy*0.03,z0+0.01],dx,dy,L,0.14,0.08+L*0.14);
      const s2=0.45+rnd()*0.2,b=[TX+dx*L*s2,TY+dy*L*s2,z0-0.03*L];        // zijtakje schuin naar buiten
      for(const sg of [-1,1])if(rnd()<0.85){const aa=a+sg*(0.6+rnd()*0.3);spray(b,Math.cos(aa),Math.sin(aa),L*0.5,0.18,0.06)}}}
  // lichtsnoer: kleine lichte puntjes, verspreid over de takken
  for(let i=0;i<200;i++){const q=SPR[Math.floor(rnd()*SPR.length)],t=rnd()*0.8;
    const p=[0,1,2].map(c=>q[0][c]+(q[rnd()<0.5?1:2][c]-q[0][c])*t);klont(p[0],p[1],p[2]-0.014,0.015,0.015,0.017,LICHT,0,4,2)}
  // piek: klein goudkleurig ornament bovenin
  klont(TX,TY,ZT+0.04,0.05,0.035,0.05,0xc8a040,0.3,6,4);
  zachtEind()}
 {const kx=1.32,ky=10.12;kromtak([[kx,ky,0],[kx+0.03,ky+0.02,0.6],[kx-0.02,ky+0.05,1.2],[kx-0.08,ky+0.10,1.8],[kx-0.10,ky+0.14,2.40]],0.05,0.04,0xc8b898,7);
  for(const [a,b] of [[0.30,0.80],[1.10,1.30]])tak([kx+0.01,ky+0.02,a],[kx+0.0,ky+0.03,b],0.058,0.056,0xd8c890,8);         // sisal
  draai(kx,ky,[[0.15,0.42],[0.15,0.46],[0,0.46]],0xd8c890,14);                                                         // touwschijfje
  draai(kx-0.02,ky+0.05,[[0.17,1.12],[0.17,1.17],[0,1.17]],0xb89870,14);                                               // houtschijf
  plaat([[kx-0.32,ky-0.05],[kx-0.05,ky-0.22],[kx+0.18,ky-0.05],[kx+0.10,ky+0.28],[kx-0.25,ky+0.30]],1.72,1.80,0x9a9a92); // pluche plank
  draai(kx-0.10,ky+0.14,[[0.18,2.36],[0.18,2.41],[0,2.41]],0xb89870,14)}
 {const bx=1.48,by=10.92;draai(bx,by,[[0.16,0],[0.16,0.03],[0.03,0.05],[0,0.05]],0xb08040,16);
  [[2.32,2.05,10.86],[2.05,2.22,10.80],[1.90,1.88,10.82],[1.68,2.12,10.74],[1.50,1.95,10.88]].forEach(([z,x,y])=>{
    kromtak([[bx,by,0.05],[bx+0.01,by,z*0.55],[bx+(x-bx)*0.35,by+(y-by)*0.4,z+0.12],[x,y,z+0.12],[x,y,z+0.06]],0.009,0.007,0xb08040,5);
    draai(x,y,[[0.125,z-0.07],[0.12,z-0.02],[0.09,z+0.03],[0.05,z+0.05],[0.0,z+0.06]],0xd8d8d8,14)})}
 {const O=0xc8501e,X0=1.70,X1=3.82,Y0=10.25,Y1=11.12;                                  // oranje 2-zits bank met brede vierkante armen
  [[X0+0.06,Y0+0.06],[X1-0.08,Y0+0.06],[X0+0.06,Y1-0.08],[X1-0.08,Y1-0.08]].forEach(([x,y])=>box(x,y,0,x+0.02,y+0.02,0.12,0xb0b0b0));
  box(X0+0.22,Y0,0.12,X1-0.22,Y1,0.30,O);for(const [a,b] of [[X0+0.22,(X0+X1)/2],[(X0+X1)/2,X1-0.22]]){box(a+0.005,Y0,0.30,b-0.005,Y1-0.22,0.45,O);box(a+0.005,Y1-0.24,0.30,b-0.005,Y1,0.80,O)}
  box(X0,Y0,0.12,X0+0.22,Y1,0.64,O);box(X1-0.22,Y0,0.12,X1,Y1,0.64,O)}

 /* ---- midden: vintage kleed, gouden Lack-tafel, grote grijze poef, plafondlamp (schaal van gevlamd glas) ---- */
 box(1.35,8.30,0,3.65,10.05,0.012,0xd8d0c0);for(const [a,b,c,d] of [[1.40,8.35,3.60,8.40],[1.40,9.95,3.60,10.0],[1.40,8.35,1.45,10.0],[3.55,8.35,3.60,10.0]])box(a,b,0.012,c,d,0.014,0xa89880);
 box(2.40,9.45,0.40,2.95,10.00,0.45,GOUD);[[2.40,9.45],[2.90,9.45],[2.40,9.95],[2.90,9.95]].forEach(([x,y])=>box(x,y,0,x+0.05,y+0.05,0.40,GOUD));
 box(1.25,8.40,0.02,2.05,9.50,0.38,0x9a9a96);box(1.29,8.44,0.38,2.01,9.46,0.43,0x9a9a96);
 {const cx=2.60,cy=9.00;draai(cx,cy,[[0.0,2.20],[0.10,2.21],[0.19,2.26],[0.24,2.33],[0.26,2.38],[0.23,2.38],[0.18,2.30],[0.0,2.27]],0xe8a070,16);
  for(let k=0;k<6;k++){const a=k/6*6.28;kromtak([[cx+Math.cos(a)*0.25,cy+Math.sin(a)*0.25,2.37],[cx+Math.cos(a)*0.30,cy+Math.sin(a)*0.30,2.42],[cx+Math.cos(a+0.2)*0.30,cy+Math.sin(a+0.2)*0.30,2.38]],0.012,0.006,0xe8a070,4)}
  for(let k=0;k<3;k++){const a=k/3*6.28;tak([cx+Math.cos(a)*0.2,cy+Math.sin(a)*0.2,2.30],[cx,cy,2.58],0.003,0.003,0xb8a060,3)}box(cx-0.06,cy-0.06,2.58,cx+0.06,cy+0.06,2.60,0xd8d0b8)}

 /* ---- oostwand: Fjällbo-rek, monstera, tv-kast met Philips-tv, lijstjes, thermostaat (foto 111225, 003636) ---- */
 {const X1=4.987,X0=4.63,Y0=7.12,Y1=8.12;for(const [x,y] of [[X0,Y0],[X0,Y1-0.03],[X1-0.03,Y0],[X1-0.03,Y1-0.03]])box(x,y,0,x+0.03,y+0.03,0.95,ZW);
  box(X0,Y0,0.92,X1,Y1,0.95,0x7a5a3a);box(X0,Y0,0.54,X1,Y1,0.57,0x7a5a3a);box(X0,Y0,0.08,X1,Y1,0.10,ZW);
  box(X0,(Y0+Y1)/2-0.015,0.57,X1,(Y0+Y1)/2+0.015,0.92,ZW);
  box(X0-0.005,Y0+0.03,0.10,X0+0.01,(Y0+Y1)/2-0.005,0.54,0x2a2a2a);box(X0-0.005,(Y0+Y1)/2+0.005,0.10,X0+0.01,Y1-0.03,0.54,0x2a2a2a);
  lijst(4.957,7.40,7.62,1.40,1.68,0xe8e0d0,0x5a4a30,-1);box(4.94,7.78,1.50,4.987,7.86,1.58,WITK);lijst(4.957,7.98,8.12,1.45,1.60,0xe8e0d0,0x2a3a6a,-1)}
 draai(4.72,8.32,[[0.10,0],[0.14,0.05],[0.14,0.26],[0.0,0.26]],WITK,14);
 for(let k=0;k<7;k++){const a=k/7*6.28+0.3,h=S(0.55,1.1),L=S(0.2,0.45),p=[4.72+Math.cos(a)*L*0.6,8.32+Math.sin(a)*L,0.26+h];
   p[0]=Math.min(p[0],4.94);kromtak([[4.72,8.32,0.26],[4.72+Math.cos(a)*L*0.2,8.32+Math.sin(a)*L*0.3,0.26+h*0.7],p],0.007,0.005,0x3a5a2a,4);
   staand(p[0]-0.12*Math.cos(a),p[1]-0.12*Math.sin(a),a,[[0,0],[0.06,0.09],[0.17,0.11],[0.27,0.05],[0.30,0],[0.27,-0.06],[0.17,-0.11],[0.06,-0.09]].map(([s,z])=>[s,p[2]+z]),0.004,0x3a6a2a)}
 {const X1=4.987,X0=4.59,Y0=8.52,Y1=9.52;for(const [x,y] of [[X0,Y0],[X0,Y1-0.03],[X1-0.03,Y0],[X1-0.03,Y1-0.03]])box(x,y,0,x+0.03,y+0.03,0.55,ZW);
  box(X0,Y0,0.52,X1,Y1,0.55,0x6a4a30);box(X0,Y0,0.08,X1,Y1,0.10,ZW);
  box(X0-0.005,Y0+0.03,0.10,X0+0.01,(Y0+Y1)/2-0.005,0.50,0x2a2a2a);box(X0-0.005,(Y0+Y1)/2+0.005,0.10,X0+0.01,Y1-0.03,0.50,0x2a2a2a);
  plaat([[4.70,8.86],[4.92,8.86],[4.92,9.18],[4.70,9.18]],0.55,0.565,0xc8c8c8);box(4.80,8.98,0.565,4.84,9.06,0.66,0xc8c8c8);
  box(4.80,8.60,0.64,4.86,9.44,1.16,0xd0d0cc);box(4.795,8.64,0.72,4.80,9.40,1.12,0x101010);
  lijst(4.957,9.32,9.50,1.58,1.72,0xd8d0b0,0xb89a60,-1);lijst(4.957,9.32,9.50,1.33,1.47,0xa8c0a0,0xb89a60,-1);lijst(4.957,8.86,9.04,1.35,1.85,0xc86030,0x1a1a1a,-1)}

 /* ---- Chinese lakkist tegen de noordwand, oost van de oranje bank (foto 111217, 005053) ---- */
 box(4.02,10.76,0.06,4.86,11.22,0.46,0x5a2418);box(4.00,10.74,0.46,4.88,11.235,0.49,0x4a1a10);
 for(const x of [4.04,4.80])box(x,10.76,0,x+0.04,10.80,0.06,0x4a1a10);for(const x of [4.04,4.80])box(x,11.18,0,x+0.04,11.22,0.06,0x4a1a10);
 box(4.06,10.755,0.10,4.82,10.76,0.42,GOUD);box(4.09,10.75,0.13,4.79,10.755,0.39,0x7a3020);

 /* ---- strook achter 1.07: witte vriezer onder het giraffedoek (foto 005053, 003636) ---- */
 box(5.08,10.66,0,5.64,11.22,0.85,WITK);box(5.08,10.655,0.78,5.64,10.66,0.80,0xc8c8c4);
 box(4.95,11.205,0.95,5.75,11.235,2.15,0xc89a50);

 /* ---- deur van 1.07 (wit, knop + slot), draait de strook in (noord) ---- */
 box(5.44,9.62,2.05,6.38,9.735,2.10,WITK);box(5.44,9.62,0,5.48,9.735,2.05,WITK);box(6.34,9.62,0,6.38,9.735,2.05,WITK);
 {deurStart();wbox(6.34,9.70,5.48,9.70,0.04,0.01,2.04,WITK);box(5.56,9.70,0.98,5.60,9.74,1.03,0xb0b0a8);box(5.56,9.62,0.98,5.60,9.66,1.03,0xb0b0a8);
  deurEind('stellingkast',6.34,9.72,-1.45,0)}   // sluitplaten op de westelijke stijl (foto 111419), dus scharnier oost

 /* ---- KEUKEN: blok langs de zuidmuur (y 8.49), west -> oost (foto 004530-005037) ---- */
 {const Y0=8.493,YF=9.08,CR=0xdccca8;
  box(6.48,Y0,0,8.65,YF-0.06,0.10,0x2a2a2a);
  box(6.48,Y0,0.87,8.65,YF+0.02,0.91,0x1e1e1e);                                                 // zwart graniet-look blad
  box(6.50,8.56,0.91,7.06,9.04,0.915,0x0e0e0e);[[6.64,8.70],[6.92,8.70],[6.64,8.92],[6.92,8.92]].forEach(([x,y])=>draai(x,y,[[0.09,0.915],[0.09,0.917],[0,0.917]],0x2a2a2a,12)); // kookplaat
  box(6.50,Y0,0.10,7.07,YF,0.86,RVS);box(6.55,YF,0.30,7.02,YF+0.005,0.72,0x202020);box(6.55,YF,0.76,7.02,YF+0.03,0.78,0xd0d0d0); // oven
  box(7.08,Y0,0.10,7.67,YF,0.86,WITK);                                                            // vaatwasser
  box(7.68,Y0,0.10,7.97,YF,0.86,CR);box(7.98,Y0,0.10,8.27,YF,0.86,CR);
  for(const x of [7.92,8.03])box(x,YF,0.70,x+0.02,YF+0.025,0.80,RVS);
  box(7.78,8.62,0.88,8.18,9.00,0.912,0x8a8a88);box(7.80,8.64,0.86,8.16,8.98,0.88,0x5a5a58);       // spoelbak
  kromtak([[7.98,8.58,0.91],[7.98,8.58,1.18],[7.98,8.66,1.24],[7.98,8.76,1.16]],0.013,0.010,0xc8c8c8,6);
  for(let i=0;i<3;i++){const z0=0.10+i*0.255;box(8.28,Y0,z0+0.004,8.64,YF,z0+0.25,CR);kromtak([[8.38,YF,z0+0.18],[8.46,YF+0.03,z0+0.19],[8.54,YF,z0+0.18]],0.007,0.007,RVS,4)}
  // tegels: wit metro, bovenaan twee grijze rijen
  box(6.48,Y0,0.91,8.65,Y0+0.008,1.50,0xf0f0ee);box(6.48,Y0,1.35,8.65,Y0+0.009,1.50,0x9a9a98);
  for(let r=0;r<8;r++){const z=0.91+r*0.075;box(6.48,Y0+0.008,z-0.002,8.65,Y0+0.011,z+0.002,0xb8b8b2);
    for(let x=6.48+(r%2)*0.075+0.15;x<8.64;x+=0.15)box(x-0.002,Y0+0.008,z,x+0.002,Y0+0.011,z+0.075,0xb8b8b2)}
  // bovenkastjes (crème houtlook, 3 dubbele) + vlakke kap boven de kookplaat
  box(6.48,Y0,1.50,8.65,8.83,2.25,CR);for(let i=1;i<6;i++){const x=6.48+i*(8.65-6.48)/6;box(x-0.004,8.83,1.51,x+0.004,8.835,2.24,0x9a8a68)}
  for(let i=0;i<6;i++){const x=6.48+(i+0.5)*(8.65-6.48)/6+(i%2?-0.12:0.12);box(x-0.01,8.83,1.54,x+0.01,8.85,1.66,RVS)}
  box(6.50,Y0,1.42,7.06,8.98,1.50,RVS);
  // hoge witte vitrinekast bij de gevel: glas boven met plank, open nis, klep, twee deurtjes
  const X0=8.66,X1=9.22,YV=8.95;box(X0,Y0,0,X1,YV-0.02,2.10,WITK);
  box(X0+0.02,YV-0.02,0.10,(X0+X1)/2-0.004,YV,0.84,WITK);box((X0+X1)/2+0.004,YV-0.02,0.10,X1-0.02,YV,0.84,WITK);
  box(X0+0.02,YV-0.02,0.86,X1-0.02,YV,1.14,WITK);box(X0+0.03,YV-0.30,1.16,X1-0.03,YV-0.02,1.44,0xd8d8d2);
  box(X0+0.02,YV-0.02,1.46,X1-0.02,YV-0.005,2.08,0xe8e8e4);box(X0+0.06,YV-0.006,1.50,X1-0.06,YV,2.04,GLAS);box(X0+0.06,YV-0.30,1.76,X1-0.06,YV-0.02,1.77,GLAS)}

 /* ---- KEUKEN noordwand: glasbouwsteen met witte houten omlijsting, oranje kastjes, LG-koelkast met Kuifje-poster ---- */
 glasblokken(7.57,9.42,0.85,2.05,10,7,11.38);
 box(7.51,11.20,0.80,9.48,11.25,0.85,WITK);box(7.51,11.20,2.05,9.48,11.25,2.11,WITK);box(7.51,11.20,0.85,7.57,11.25,2.05,WITK);box(9.42,11.20,0.85,9.48,11.25,2.05,WITK);
 {const O=0xd0601e,Y0=10.74,Y1=11.20;
  for(const [a,b,n] of [[7.45,7.98,1],[7.99,8.84,2]]){box(a,Y0,0.12,b,Y1,0.85,O);if(n==2)box((a+b)/2-0.003,Y0-0.003,0.14,(a+b)/2+0.003,Y0,0.83,0x8a3a10);
    box(a,Y0-0.003,0.82,b,Y0,0.825,0x8a3a10);
    for(const [x,y] of [[a+0.06,Y0+0.06],[b-0.06,Y0+0.06],[a+0.06,Y1-0.06],[b-0.06,Y1-0.06]])draai(x,y,[[0.012,0],[0.025,0.12],[0,0.12]],0x9a7040,8)}}
 {const X0=8.86,X1=9.72,Y0=10.47,Y1=11.20;box(X0,Y0,0,X1,Y1,1.78,0xb4b4b2);box((X0+X1)/2-0.004,Y0-0.004,0.02,(X0+X1)/2+0.004,Y0,1.76,0x5a5a58);
  box(X0+0.10,Y0-0.004,1.00,X0+0.32,Y0,1.32,0x2a2a2a);
  for(const x of [(X0+X1)/2-0.05,(X0+X1)/2+0.03])box(x,Y0-0.05,0.75,x+0.02,Y0-0.004,1.45,0xd0d0d0);
  box(X0-0.004,10.62,0.90,X0,11.08,1.62,0xd8c8a0)}                                              // Kuifje-poster op de zijkant

 /* ---- KEUKEN oostgevel: houten vensterbank en paneelradiator onder het raam ---- */
 {const ax=9.212,ay=8.493,L=Math.hypot(0.748,2.745),ux=0.748/L,uy=2.745/L,nx=-uy,ny=ux,P=(s,o)=>[ax+ux*s+nx*o,ay+uy*s+ny*o];
  const a=P(0.62,0),b=P(2.60,0);wbox(a[0],a[1],b[0],b[1],0.20,0.78,0.82,0x9a6a3a);
  const c=P(1.05,0.04),d=P(2.15,0.04);wbox(c[0],c[1],d[0],d[1],0.06,0.15,0.60,WITK)}
 /* ---- kristallen plafondlampje in de keuken ---- */
 {const cx=8.00,cy=9.90;box(cx-0.08,cy-0.08,2.57,cx+0.08,cy+0.08,2.60,0xd8d8d0);
  for(let k=0;k<9;k++){const a=k/9*6.28,r=k%3==0?0.0:0.09,l=S(0.10,0.22);tak([cx+Math.cos(a)*r,cy+Math.sin(a)*r,2.57],[cx+Math.cos(a)*r,cy+Math.sin(a)*r,2.57-l],0.002,0.002,0xd0d0d0,3);
    klont(cx+Math.cos(a)*r,cy+Math.sin(a)*r,2.55-l,0.025,0.025,0.035,0xf0f0f0,0,6,3)}}

 /* ---- deur woonkamer-hal: glazen bovenlicht tot het plafond (foto 111225) ---- */
 muurgat(0,4.95,5.12,6.13,6.95,2.11,2.55);box(5.02,6.13,2.11,5.05,6.95,2.55,LICHTGLAS);box(4.957,6.08,2.55,5.12,7.00,2.60,WIT);
}

/* =====================================================================
   1.07 STELLINGKAST (x 5.09-6.38, y 8.49-9.63) — uit Q's 4 foto's (111407-111419).
   Lichtblauwe wanden, witte wandrails met plankdragers: links (oost) en rechts (west) bovenin witte planken,
   lager blanke grenen planken. Weggelaten: alle voorraad, kratten, dozen, tassen, koffiezetter, stofzuiger.
   ===================================================================== */
{const WITK=0xf2f2ee,GR=0xd8c08a,D=0.36;
 for(const y of [8.62,9.40]){box(6.36,y,0.60,6.378,y+0.025,2.30,WITK);box(5.088,y,0.55,5.106,y+0.025,2.25,WITK)}
 const plank=(x0,x1,z,col)=>{box(x0,8.50,z,x1,9.62,z+0.022,col);for(const y of [8.62,9.40]){const xb=x0<5.5?x0:x1-0.02;box(xb,y,z-0.14,xb+0.02,y+0.025,z,WITK)}};
 for(const [z,c] of [[2.05,WITK],[1.70,WITK],[1.28,GR],[0.90,GR]])plank(6.378-D,6.378,z,c);
 for(const [z,c] of [[1.95,WITK],[1.58,WITK],[1.15,GR],[0.75,GR]])plank(5.088,5.088+D,z,c);
 draai(5.73,9.05,[[0.05,2.60],[0.05,2.55],[0.03,2.52],[0.0,2.52]],0xe8e8e2,10);klont(5.73,9.05,2.47,0.03,0.03,0.045,0xfff6dc,0,8,4)}

/* =====================================================================
   1.01 SCHUUR (x 3.35-4.99, y 0.12-5.40) — uit Q's 8 foto's (162608-162638).
   Kale crème plaatwanden, betonvloer, peertje aan het plafond. Deur in de westmuur (opening y 2.29-3.22), draait naar binnen.
   Oostwand van noord naar zuid: grijze metalen stelling, dan drie paars geverfde houten stellingkasten met
   onderin een gele kast, een groene ladekast en een smal groen kastje.
   Weggelaten (los/rommel): fiets, kratten, tassen, ventilator, latten, gereedschap, stoel, duikspullen.
   ===================================================================== */
{const PA=0x5a4aa8,GE=0xd8a820,GN=0x8ac8a8,ME=0x9a9c9e;
 // deur: grijs stalen kozijn, blad binnen crème / buiten donkergrijs; dicht, klikbaar
 box(3.06,2.29,2.08,3.348,3.22,2.14,KOZIJN);box(3.06,2.29,0,3.15,2.34,2.10,KOZIJN);box(3.06,3.17,0,3.15,3.22,2.10,KOZIJN);
 {deurStart();box(3.11,2.34,0.01,3.13,3.17,2.07,0x55585c);box(3.13,2.34,0.01,3.15,3.17,2.07,0xe0dccc);
  box(3.15,2.42,1.00,3.19,2.46,1.04,0x9a9a92);box(3.07,2.42,1.00,3.11,2.46,1.04,0x9a9a92);deurEind('schuur',3.13,3.17,1.45,0)}
 box(3.348,2.00,1.02,3.37,2.07,1.10,0xeeeeea);box(3.348,2.10,1.00,3.37,2.17,1.07,0xeeeeea);           // stopcontact + schakelaar
 // grijze metalen stelling (6 legborden)
 {const X0=4.53,X1=4.988,Y0=3.20,Y1=4.10;for(const [x,y] of [[X0,Y0],[X0,Y1-0.03],[X1-0.03,Y0],[X1-0.03,Y1-0.03]])box(x,y,0,x+0.03,y+0.03,2.05,ME);
  for(const z of [0.12,0.50,0.88,1.26,1.64,2.02])box(X0,Y0,z,X1,Y1,z+0.025,ME)}
 // paarse houten stellingkasten (3 vakken) met kasten eronder
 {const X0=4.49,X1=4.988,P=[2.46,1.68,0.90,0.13];
  for(const y of P){box(X0,y-0.03,0,X0+0.03,y,2.26,PA);box(X1-0.03,y-0.03,0,X1,y,2.26,PA);for(const z of [0.5,1.2,1.9])box(X0,y-0.03,z,X1,y,z+0.03,PA)}
  for(let i=0;i<3;i++){const a=P[i+1],b=P[i]-0.03;for(const z of [1.18,1.56,1.94,2.24])box(X0,a,z,X1,b,z+0.02,PA)}
  box(X0+0.02,1.69,0.02,X1,2.42,0.98,GE);box(X0+0.015,2.055,0.04,X0+0.02,2.065,0.96,0x9a7a10);                     // gele kast, 2 deuren
  box(X0+0.02,0.91,0.02,X1,1.64,1.02,GN);for(const z of [0.36,0.69])box(X0+0.015,0.91,z,X0+0.02,1.64,z+0.008,0x5a8a70); // groene ladekast
  box(X0+0.02,0.14,0.02,X1,0.86,0.80,GN);box(X0+0.015,0.495,0.04,X0+0.02,0.505,0.78,0x5a8a70)}                      // smal groen kastje
 // peertje aan een snoer
 tak([4.17,2.75,2.60],[4.17,2.75,2.36],0.006,0.006,0x222222,4);box(4.15,2.73,2.30,4.19,2.77,2.36,0x2a2a2a);klont(4.17,2.75,2.25,0.03,0.03,0.05,0xfff6dc,0,8,4)}


/* =====================================================================
   2.05 BOVEN-WC (x 7.52-9.1, y 7.55-8.27, deuropening x 7.54-8.46 in de zuidmuur) — uit Q's 4 foto's in map 2.05 (011706-011726).
   Zwarte vloertegels, witte wandtegels liggend halfsteens tot ~1,2 m; daarboven perzik structuurverf (noord) en donkerrood (oost, achterwand).
   Staande wc met hoog opbouwreservoir tegen de oostgevel, koperen toevoerleiding rechts, rolhouder op de noordmuur.
   Weggelaten (los/rommel): bamboe pedaalemmer, ontstopper, borstel, stapel boeken, flesjes, krukje.
   ===================================================================== */
{const Z=2.81,X0=7.521,Y0=7.549,Y1=8.27,TEG=0xf3f3ef,VOEG=0xc9c9c2,ZW=0x232326,xo=y=>8.984+(y-7.545)*0.2579;
 plaat([[X0,Y0],[xo(Y0),Y0],[xo(Y1),Y1],[X0,Y1]],Z,Z+0.012,ZW);
 for(let x=X0+0.2;x<9.15;x+=0.2){const y0=x>xo(Y0)?Y0+(x-xo(Y0))/0.2579:Y0;if(y0<Y1-0.01)box(x-0.003,y0,Z+0.012,x+0.003,Y1,Z+0.013,0x6a6a66)}
 for(let y=Y0+0.2;y<Y1;y+=0.2)box(X0,y-0.003,Z+0.012,xo(y),y+0.003,Z+0.013,0x6a6a66);
 const wand=(ax,ay,bx,by,nx,ny)=>{const L=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/L,uy=(by-ay)/L,P=(s,o)=>[ax+ux*s+nx*o,ay+uy*s+ny*o],t=-(ux*ny-uy*nx);
   {const p=P(0,0),q=P(L,0);wbox(p[0],p[1],q[0],q[1],0.01*t,Z,Z+1.2,TEG)}
   for(let r=1;r<=8;r++){const z=Z+r*0.15,p=P(0,0.011),q=P(L,0.011);wbox(p[0],p[1],q[0],q[1],0.003*t,z-0.004,z+0.002,VOEG)}
   for(let r=0;r<8;r++)for(let s=(r%2)*0.15+0.3;s<L-0.02;s+=0.3){const p=P(s,0.011),q=P(s+0.005,0.011);wbox(p[0],p[1],q[0],q[1],0.003*t,Z+r*0.15,Z+r*0.15+0.15,VOEG)}};
 const en=[-0.968,0.250];                                                     // binnennormaal van de schuine oostgevel
 wand(X0,Y1,xo(Y1),Y1,0,-1);wand(xo(Y1),Y1,xo(Y0),Y0,en[0],en[1]);wand(X0,Y0,X0,Y1,1,0);wand(8.455,Y0,xo(Y0),Y0,0,1);
 // boven de tegels: perzik structuurverf op de noordmuur, donkerrood op de achterwand (oost)
 box(X0,Y1-0.006,Z+1.2,xo(Y1)-0.02,Y1,Z+2.58,0xe8b48a);
 wbox(xo(Y0)-0.005,Y0,xo(Y1)-0.005,Y1,0.006,Z+1.2,Z+2.58,0x7a2226);
 // reservoir hoog op de oostgevel, dubbele drukknop erop
 {const c=[xo(7.91)-0.10,7.91];wbox(xo(7.70)-0.01,7.70,xo(8.12)-0.01,8.12,0.17,Z+0.78,Z+1.18,0xf6f6f2);
  box(c[0]-0.05,7.86,Z+1.18,c[0]+0.03,7.96,Z+1.19,0xdcdcd6);box(c[0]-0.045,7.865,Z+1.19,c[0]-0.005,7.955,Z+1.193,0xe8e8e2);
  // koperen toevoerleiding aan de rechterkant (zuid) en de afvoer van reservoir naar pot
  kromtak([[c[0]+0.02,7.69,Z+0.10],[c[0]+0.02,7.69,Z+0.80],[c[0]+0.0,7.72,Z+0.85]],0.007,0.007,0xb88a3a,5);
  tak([c[0]-0.02,7.91,Z+0.78],[c[0]-0.06,7.91,Z+0.42],0.022,0.022,0xf6f6f2,8)}
 const draaiE=(cx,cy,pr,sx,sy,col,n=16)=>{for(let i=0;i<pr.length-1;i++)for(let k=0;k<n;k++){const a0=k/n*2*Math.PI,a1=(k+1)/n*2*Math.PI;
   const p=(j,a)=>[cx+Math.cos(a)*pr[j][0]*sx,cy+Math.sin(a)*pr[j][0]*sy,Z+pr[j][1]];const dz=pr[i+1][1]-pr[i][1],dr=pr[i+1][0]-pr[i][0],q=a=>[Math.cos(a)*dz/sx,Math.sin(a)*dz/sy,-dr];
   tri3(p(i,a0),p(i,a1),p(i+1,a1),col,q(a0),q(a1),q(a1));tri3(p(i,a0),p(i+1,a1),p(i+1,a0),col,q(a0),q(a1),q(a0))}};
 draaiE(8.62,7.91,[[0.0,0.0],[0.12,0.0],[0.11,0.12],[0.12,0.25],[0.17,0.34],[0.19,0.39],[0.19,0.40],[0.0,0.40]],1.35,1.0,0xf6f6f2,18);   // pot naar het westen
 draaiE(8.60,7.91,[[0.0,0.40],[0.20,0.40],[0.21,0.42],[0.13,0.43],[0.10,0.43]],1.35,1.02,0xfafaf6,18);                               // bril
 box(8.80,7.78,Z+0.40,8.85,8.04,Z+0.44,0xeeeee8);
 staand(8.845,7.71,Math.PI/2,[[0,0.44],[0.05,0.62],[0.13,0.74],[0.20,0.77],[0.27,0.74],[0.35,0.62],[0.40,0.44]].map(([s,z])=>[s,Z+z]),0.025,0xf6f6f2);  // deksel omhoog
 // chromen ring-rolhouder op de noordmuur (links van de wc)
 box(8.24,8.255,Z+0.70,8.30,8.27,Z+0.76,0xc8c8c8);
 {const P=[];for(let i=0;i<=12;i++){const a=i/12*2*Math.PI;P.push([8.27,8.20+Math.cos(a)*0.05,Z+0.68+Math.sin(a)*0.05])}kromtak(P,0.005,0.005,0xc8c8c8,4);tak([8.27,8.26,Z+0.73],[8.27,8.25,Z+0.73],0.006,0.006,0xc8c8c8,4)}
 // witte deurlijst om de opening
 box(7.539,7.40,Z,7.58,7.43,Z+2.1,WIT);box(8.415,7.40,Z,8.455,7.43,Z+2.1,WIT);box(7.539,7.40,Z+2.06,8.455,7.43,Z+2.1,WIT);}

/* =====================================================================
   BALKONS EN DAKTERRAS BOVEN. Borstwering (bovenkant 3,80) en vloeren komen uit SketchUp.
   Betonnen afdekband met duivenstrip, zwarte buisleuning op staanders met voetplaat (foto 162035, 161951, 162006).
   ===================================================================== */
const BETON=0xa8a6a0,LEUN=0x2a2c30;
const afdek=pts=>plaat(pts,3.80,3.83,BETON);
const leuning=P=>{for(let i=0;i<P.length-1;i++){const[a,b]=[P[i],P[i+1]];tak([a[0],a[1],4.10],[b[0],b[1],4.10],0.022,0.022,LEUN,8);
   const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/1.4));
   for(let k=(i?1:0);k<=n;k++){const t=k/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;box(x-0.06,y-0.04,3.83,x+0.06,y+0.04,3.84,LEUN);box(x-0.012,y-0.015,3.84,x+0.012,y+0.015,4.09,LEUN)}}};
const duif=(a,b)=>wbox(a[0],a[1],b[0],b[1],0.04,3.83,3.845,0x7a8aa8);

/* ---- 0.07 ongebruikt dakterras (Q: alleen tegels en de juiste randen, geen rommel) — foto 162033, 162035, 162057, 162059.
   Grijze betontegels 50x50, lichtrode bakstenen borstwering, grijze glazen deur uit de gang (draait naar buiten, scharnier west),
   raam met wit kozijn rechts van de deur. Weggelaten: witte standenstoelen, kussens, tuinslang. ---- */
{const Z=2.845,xe=y=>7.061+(y-0.121)*0.2591;
 plaat([[3.233,0.121],[7.061,0.121],[7.976,3.652],[3.233,3.652]],2.84,Z,0x6e6e6a);
 for(let x=3.733;x<8.0;x+=0.5){const y0=x>7.061?0.121+(x-7.061)/0.2591:0.121;if(y0<3.64)box(x-0.006,y0,Z,x+0.006,3.652,Z+0.002,0x4a4a48)}
 for(let y=0.621;y<3.65;y+=0.5)box(3.233,y-0.006,Z,xe(y),y+0.006,Z+0.002,0x4a4a48);
 box(3.233,0.121,2.84,3.26,3.652,2.93,0x3a3a3c);box(3.233,0.121,2.84,7.061,0.148,2.93,0x3a3a3c);wbox(7.061,0.121,7.976,3.652,0.027,2.84,2.93,0x3a3a3c); // loodslabbe langs de voet
 afdek([[3.06,0],[3.233,0.121],[3.233,3.652],[3.06,3.652]]);afdek([[3.06,0],[7.197,0.006],[7.061,0.121],[3.233,0.121]]);afdek([[7.061,0.121],[7.197,0.006],[8.191,3.652],[7.976,3.652]]);
 duif([3.20,0.14],[3.20,3.64]);duif([7.05,0.09],[3.23,0.09]);
 leuning([[3.15,3.60],[3.15,0.06],[7.13,0.06],[8.10,3.60]]);
 // deur: antraciet kozijn en blad met groot glas en een dicht onderpaneel, staat open naar buiten
 box(4.06,3.60,2.84,4.11,3.67,4.95,KOZIJN);box(4.99,3.60,2.84,5.04,3.67,4.95,KOZIJN);box(4.06,3.60,4.90,5.04,3.67,4.95,KOZIJN);
 deurStart();box(4.11,3.60,2.85,4.99,3.65,2.95,KOZIJN);box(4.11,3.60,2.95,4.18,3.65,4.88,KOZIJN);box(4.92,3.60,2.95,4.99,3.65,4.88,KOZIJN);box(4.11,3.60,4.80,4.99,3.65,4.88,KOZIJN);
 box(4.11,3.60,2.95,4.99,3.65,3.32,KOZIJN);box(4.18,3.615,3.32,4.92,3.635,4.80,GLAS);
 box(4.90,3.56,3.85,4.92,3.60,4.08,0xb8b8b4);box(4.84,3.55,3.93,4.92,3.57,3.95,0xb8b8b4);
 deurEind('dakterras',4.11,3.65,-1.45,0);
 // raam rechts van de deur (wit draairaam in antraciet kozijn, zwarte waterslag); de muur zelf heeft in het model geen opening
 box(6.60,3.625,3.92,7.35,3.65,5.08,KOZIJN);box(6.66,3.61,3.98,7.29,3.63,5.02,0xf2f2ee);box(6.71,3.605,4.03,7.24,3.62,4.97,0x6c7a82);
 box(6.58,3.57,3.86,7.37,3.65,3.92,0x2a2a2c);}

/* ---- 0.08 balkon van Lou en Q — uit Q's 13 foto's in map 0.08 (161919-162006).
   Houten vlondertegels 30x30 (4 latjes, om en om gedraaid), schuifpui/balkondeur uit 2.06 in de westmuur,
   ovale houten klaptafel met X-poten en 3 houten klapstoelen, grijze tuinbank met wit frame tegen de gevel,
   houten moestuinbak op poten langs de straatkant, bijzettafels, potten met planten, Boeddhabeeld, lampionnen en hangpot onder het roosterdak.
   Weggelaten (los/rommel): mok, olielamp, lantaarns en windlichten, snoeischaar, potgrond, kussens, gieter. ---- */
{const Z=2.84,Y0=8.629,Y1=11.186,X0=5.213,xe=y=>9.308+(y-Y0)*0.2417,LAT=0x9a6a40,LAT2=0x8a5c36,NAAD=0x3a2a1c;
 // vlondertegels
 for(let x=X0;x<9.95;x+=0.3)for(let y=Y0;y<Y1-0.01;y+=0.3){const x1=Math.min(x+0.3,xe(Math.min(y+0.3,Y1))),y1=Math.min(y+0.3,Y1);if(x1-x<0.05)continue;
   const om=(Math.round((x-X0)/0.3)+Math.round((y-Y0)/0.3))%2;box(x,y,2.82,x1,y1,Z-0.004,NAAD);
   for(let k=0;k<4;k++){if(om){const a=x+k*0.075+0.006,b=Math.min(a+0.063,x1-0.004);if(b>a)box(a,y+0.006,Z-0.004,b,y1-0.006,Z,k%2?LAT:LAT2)}
     else{const a=y+k*0.075+0.006,b=Math.min(a+0.063,y1-0.004);if(b>a)box(x+0.006,a,Z-0.004,x1-0.006,b,Z,k%2?LAT:LAT2)}}}
 afdek([[X0,Y1],[9.926,Y1],[10.313,11.522],[X0,11.522]]);afdek([[9.308,Y0],[9.54,Y0],[10.313,11.522],[9.926,Y1]]);
 duif([X0+0.02,Y1+0.01],[9.92,Y1+0.01]);duif([9.93,Y1-0.01],[9.31,Y0+0.01]);
 leuning([[5.26,11.33],[10.10,11.33],[9.43,8.66]]);
 // twee donkere banden in de gevel boven het balkon (foto 161922) en de bakstenen penant naast de deur
 [3.80,4.55].forEach(z=>box(X0,8.58,z,9.31,Y0,z+0.08,0x2a2426));
 // schuifpui uit 2.06 in de opening y 9.37-10.42: antraciet kozijn, vaste ruit aan de noordkant, schuifdeel staat open ervoor (foto 161951, 161932)
 box(5.15,9.37,2.82,5.25,9.42,4.95,KOZIJN);box(5.15,10.37,2.82,5.25,10.42,4.95,KOZIJN);box(5.15,9.37,4.88,5.25,10.42,4.95,KOZIJN);box(5.15,9.42,2.82,5.25,10.37,2.845,KOZIJN);
 box(5.19,9.90,2.845,5.24,9.95,4.88,KOZIJN);box(5.205,9.95,2.85,5.225,10.37,4.86,GLAS);                       // vaste ruit
 box(5.12,9.88,2.85,5.17,9.94,4.86,KOZIJN);box(5.12,10.32,2.85,5.17,10.37,4.86,KOZIJN);box(5.12,9.88,2.85,5.17,10.37,2.94,KOZIJN);box(5.12,9.88,4.80,5.17,10.37,4.86,KOZIJN);
 box(5.135,9.94,2.94,5.155,10.32,4.80,GLAS);box(5.10,9.90,3.75,5.12,9.92,4.05,0x9a9a96);                    // schuifdeel, open (staat voor de vaste ruit)
 // ovale houten klaptafel (lange as oost-west) met gekruiste poten
 {const cx=7.35,cy=9.80,A=0.64,B=0.38,P=[];for(let i=0;i<24;i++){const a=i/24*2*Math.PI;P.push([cx+Math.cos(a)*A,cy+Math.sin(a)*B])}
  plaat(P,Z+0.70,Z+0.73,0xb08050);for(let k=-6;k<=6;k++){const y=cy+k*0.05,h=Math.sqrt(Math.max(0,1-((y-cy)/B)**2))*A*0.88;if(h>0.05)box(cx-h,y-0.003,Z+0.73,cx+h,y+0.003,Z+0.732,0x7a5434)}
  for(const s of [-1,1]){const x=cx+s*0.34;tak([x-0.22,cy-0.30,Z],[x+0.22,cy-0.30,Z+0.70],0.02,0.02,0xa07040,4);tak([x+0.22,cy-0.30,Z],[x-0.22,cy-0.30,Z+0.70],0.02,0.02,0xa07040,4);
   tak([x-0.22,cy+0.30,Z],[x+0.22,cy+0.30,Z+0.70],0.02,0.02,0xa07040,4);tak([x+0.22,cy+0.30,Z],[x-0.22,cy+0.30,Z+0.70],0.02,0.02,0xa07040,4)}
  box(cx-0.36,cy-0.31,Z+0.66,cx+0.36,cy-0.29,Z+0.70,0xa07040);box(cx-0.36,cy+0.29,Z+0.66,cx+0.36,cy+0.31,Z+0.70,0xa07040)}
 // houten klapstoelen: latjes zitting en rug, zwart metalen onderstel
 const klapstoel=(x,y,ang)=>{const c=Math.cos(ang),s=Math.sin(ang),Q=(u,v)=>[x+c*u-s*v,y+s*u+c*v];      // u = naar voren (kijkrichting), v = opzij
  for(let k=0;k<4;k++){const u0=-0.18+k*0.095,a=Q(u0,-0.19),b=Q(u0,0.19);wbox(a[0],a[1],b[0],b[1],-0.07,Z+0.44,Z+0.465,0xa88060)}
  for(let k=0;k<3;k++){const z=Z+0.62+k*0.11,a=Q(-0.22-k*0.015,-0.20),b=Q(-0.22-k*0.015,0.20);wbox(a[0],a[1],b[0],b[1],0.02,z,z+0.08,0xa88060)}
  for(const v of [-0.19,0.19]){const p=Q(0.20,v),q=Q(-0.18,v),r=Q(-0.26,v),t=Q(0.12,v);
   tak([p[0],p[1],Z],[q[0],q[1],Z+0.44],0.009,0.009,LEUN,4);tak([r[0],r[1],Z],[t[0],t[1],Z+0.44],0.009,0.009,LEUN,4);tak([q[0],q[1],Z+0.44],[r[0]+(q[0]-r[0])*0.0,r[1],Z+0.92],0.009,0.009,LEUN,4)}};
 klapstoel(6.50,9.80,0);klapstoel(8.22,9.80,Math.PI);klapstoel(7.75,10.43,-Math.PI/2);
 // grijze tuinbank met wit metalen frame tegen de gevel
 {const x0=6.95,x1=8.40,y0=8.68,y1=9.30,F=0xf0f0ec;
  for(const x of [x0,x1]){tak([x,y1,Z],[x,y1,Z+0.40],0.014,0.014,F,4);tak([x,y0+0.08,Z],[x,y0+0.08,Z+0.40],0.014,0.014,F,4);tak([x,y0+0.08,Z+0.40],[x,y1,Z+0.40],0.014,0.014,F,4);
   tak([x,y0+0.08,Z+0.40],[x,y0+0.02,Z+0.88],0.014,0.014,F,4)}
  tak([x0,y1,Z+0.40],[x1,y1,Z+0.40],0.014,0.014,F,4);tak([x0,y0+0.02,Z+0.88],[x1,y0+0.02,Z+0.88],0.014,0.014,F,4);
  for(let k=0;k<7;k++){const y=y0+0.12+k*0.075;box(x0+0.02,y,Z+0.41,x1-0.02,y+0.06,Z+0.44,0x8a8c90)}
  for(let k=0;k<6;k++){const t=(k+0.5)/6,y=y0+0.075-t*0.05,z=Z+0.46+t*0.40;box(x0+0.02,y-0.018,z,x1-0.02,y+0.012,z+0.055,0x8a8c90)}}
 // pot met wilgenboog en het Boeddhabeeld in de hoek bij de bank
 draai(9.02,8.90,[[0,Z],[0.17,Z],[0.21,Z+0.36],[0.20,Z+0.38],[0,Z+0.36]],0x3a3a3e,14);
 for(const d of [-0.08,0.08])kromtak([[9.02+d,8.90,Z+0.36],[9.03+d*1.4,8.92,Z+0.80],[9.02+d*0.9,8.90,Z+1.20],[9.02,8.90,Z+1.34]],0.006,0.005,0xb89a60,4);
 {const bx=8.62,by=8.82,ST=0x7a7a76;plaat([[bx-0.13,by-0.08],[bx+0.13,by-0.08],[bx+0.13,by+0.08],[bx-0.13,by+0.08]],Z,Z+0.08,ST);
  klont(bx,by,Z+0.13,0.12,0.08,0.06,ST,0.05,8,4);klont(bx,by,Z+0.28,0.07,0.055,0.12,ST,0.04,8,5);klont(bx,by-0.005,Z+0.45,0.05,0.05,0.06,ST,0.03,8,5)}
 // houten moestuinbak op poten langs de straatkant
 {const yA=9.35,yB=10.50,d=0.48,o=0.06,EN=[-0.9707,0.2402];const p=(y,w)=>[xe(y)-o+EN[0]*w,y+EN[1]*w];
  const a=p(yA,0),b=p(yB,0),c=p(yB,d),e=p(yA,d);
  for(const q of [a,b,c,e])box(q[0]-0.03,q[1]-0.03,Z,q[0]+0.03,q[1]+0.03,Z+0.92,0x8a6a48);
  wbox(e[0],e[1],c[0],c[1],-0.02,Z+0.48,Z+0.90,0x9a7a56);wbox(a[0],a[1],b[0],b[1],0.02,Z+0.48,Z+0.90,0x9a7a56);
  wbox(a[0],a[1],e[0],e[1],-0.02,Z+0.48,Z+0.90,0x9a7a56);wbox(b[0],b[1],c[0],c[1],0.02,Z+0.48,Z+0.90,0x9a7a56);
  plaat([a,b,c,e],Z+0.48,Z+0.80,0x3a2e24);
  for(let i=0;i<9;i++){const t=(i+0.5)/9,y=yA+(yB-yA)*t,q=p(y,0.12+0.24*((i*7)%3)/2);klont(q[0],q[1],Z+0.84,0.06,0.06,0.04,0x5a8a3a,0.3,7,4)}}
 // halvemaan-bijzettafel (walnoot, zwarte poten) tegen de noordborstwering bij de deur, met potten ernaast (foto 161951)
 {const P=[[5.35,11.17]];for(let i=0;i<=10;i++){const a=Math.PI*i/10;P.push([5.75-Math.cos(a)*0.42,11.17-Math.sin(a)*0.30])}P.push([6.17,11.17]);
  plaat(P,Z+0.68,Z+0.70,0x6a4428);for(const [x,y] of [[5.50,11.05],[6.00,11.05],[5.75,10.90]])tak([x,y,Z],[x,y,Z+0.68],0.01,0.01,0x111111,4)}
 draai(6.48,10.95,[[0,Z],[0.15,Z],[0.18,Z+0.26],[0,Z+0.25]],0x222224,12);kromtak([[6.48,10.95,Z+0.25],[6.50,10.93,Z+0.9],[6.46,10.96,Z+1.5]],0.012,0.005,0x6a5a48,4);
 tak([6.49,10.94,Z+1.0],[6.62,10.85,Z+1.3],0.006,0.003,0x6a5a48,3);tak([6.47,10.96,Z+1.2],[6.36,11.02,Z+1.45],0.006,0.003,0x6a5a48,3);
 draai(6.22,10.62,[[0,Z],[0.12,Z],[0.15,Z+0.28],[0,Z+0.27]],0x222224,12);klont(6.22,10.62,Z+0.40,0.16,0.15,0.14,0x3a6a32,0.25,9,5);
 // houten bijzettafel in de noordoosthoek met grote pot (glansmispel) en rood potje
 {const x0=9.05,x1=9.62,y0=10.62,y1=11.02;box(x0,y0,Z+0.72,x1,y1,Z+0.745,0x9a7a56);for(const [x,y] of [[x0+0.03,y0+0.03],[x1-0.03,y0+0.03],[x0+0.03,y1-0.03],[x1-0.03,y1-0.03]])tak([x,y,Z],[(x0+x1)/2,(y0+y1)/2,Z+0.72],0.008,0.008,0x111111,4);
  draai(9.45,10.85,[[0,Z+0.745],[0.12,Z+0.745],[0.14,Z+0.98],[0,Z+0.97]],0x3a5a5a,12);klont(9.45,10.85,Z+1.28,0.22,0.20,0.32,0x3a5a30,0.35,9,5);
  draai(9.18,10.80,[[0,Z+0.745],[0.06,Z+0.745],[0.07,Z+0.85],[0,Z+0.84]],0x9a2222,10);klont(9.18,10.80,Z+0.93,0.08,0.08,0.08,0x7a2a2a,0.3,7,4)}
 // lavendel in een rieten mand en een witte pot langs de noordborstwering
 draai(8.70,10.95,[[0,Z],[0.16,Z],[0.19,Z+0.22],[0,Z+0.21]],0x8a7a60,12);klont(8.70,10.95,Z+0.32,0.17,0.15,0.14,0x8a9a8a,0.3,9,5);
 draai(8.35,11.02,[[0,Z],[0.12,Z],[0.15,Z+0.30],[0,Z+0.29]],0xeeeeea,12);
 // balkonbakken aan de leuning (rood blad) en hangpot + lampionnen onder het roosterdak
 for(const [x,y] of [[6.95,11.33],[8.40,11.33],[9.82,10.30]]){draai(x,y,[[0,3.92],[0.10,3.92],[0.14,4.12],[0,4.11]],0x6a6c70,10);klont(x,y,4.22,0.13,0.12,0.12,0x8a2a2a,0.35,8,4)}
 for(const d of [-1,1])tak([7.70+d*0.12,9.00,5.95],[7.70,9.00,5.12],0.004,0.004,0x333333,3);
 draai(7.70,9.00,[[0,4.90],[0.15,5.12],[0.16,5.14],[0,5.12]],0x6a6c70,12);klont(7.70,9.00,5.22,0.18,0.16,0.10,0x3a5a32,0.35,8,4);
 kromtak([[5.40,9.10,5.92],[6.30,9.15,5.78],[7.20,9.18,5.82],[8.10,9.20,5.76],[9.10,9.20,5.90]],0.003,0.003,0x444444,3);
 [[5.85,5.78,0xeeeee6],[6.75,5.73,0xe8e0b0],[7.65,5.74,0xeeeee6],[8.55,5.72,0xd8d0c0]].forEach(([x,z,c],i)=>lampion(x,9.17,z-0.12,0.09,0.09,c));}


/* =====================================================================
   BOVEN: 2.04 GANG, 2.01 BADKAMER, 2.03 WASRUIMTE, 2.06 KAMER LOU EN Q — uit Q's foto's van 07-12 (113005-115543).
   Muren en openingen komen uit SketchUp; hier staat alleen wat erin hoort. Losse spullen en rommel zijn weggelaten.
   ===================================================================== */
const rrect=(x0,y0,x1,y1,r,n=3)=>{const P=[],C=[[x1-r,y0+r,-Math.PI/2],[x1-r,y1-r,0],[x0+r,y1-r,Math.PI/2],[x0+r,y0+r,Math.PI]];
  for(const [cx,cy,a] of C)for(let i=0;i<=n;i++){const t=a+i/n*Math.PI/2;P.push([cx+Math.cos(t)*r,cy+Math.sin(t)*r])}return P};
// tegelwand: plaat met voegen. (ax,ay)->(bx,by) langs het muurvlak, (nx,ny) = normaal de kamer in; tegel tw breed, th hoog
const tegelwand=(ax,ay,bx,by,nx,ny,z0,z1,tw,th,TEG,VOEG)=>{const L=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/L,uy=(by-ay)/L,t=(ux*ny-uy*nx);
  const P=(s,o)=>[ax+ux*s+nx*o,ay+uy*s+ny*o];
  {const p=P(0,0),q=P(L,0);wbox(p[0],p[1],q[0],q[1],0.008*t,z0,z1,TEG)}
  for(let z=z0+th;z<z1-0.02;z+=th){const p=P(0,0.009),q=P(L,0.009);wbox(p[0],p[1],q[0],q[1],0.002*t,z-0.002,z+0.002,VOEG)}
  for(let s=tw;s<L-0.02;s+=tw){const p=P(s,0.009),q=P(s+0.004,0.009);wbox(p[0],p[1],q[0],q[1],0.002*t,z0,z1,VOEG)}};
// gordijn met plooien langs een lijn (zigzag)
const gordijn=(ax,ay,bx,by,z0,z1,col,d=0.05)=>{const L=Math.hypot(bx-ax,by-ay),n=Math.max(3,Math.round(L/0.09)),nx=-(by-ay)/L,ny=(bx-ax)/L;
  for(let i=0;i<n;i++){const f0=i/n,f1=(i+1)/n,o0=(i%2)*d,o1=((i+1)%2)*d;
    wbox(ax+(bx-ax)*f0+nx*o0,ay+(by-ay)*f0+ny*o0,ax+(bx-ax)*f1+nx*o1,ay+(by-ay)*f1+ny*o1,0.008,z0,z1,col)}};
const MATGLAS=0xcdd2cf,ALU=0xb0b0a8;
// witte binnendeur met kruk aan beide kanten; blad in het vlak van de muur (y-vlak), van xa naar xb, dikte y0..y1
const binnendeur=(xa,xb,y0,y1,Z,krukX)=>{box(xa,y0,Z,xb,y1,Z+2.07,WIT);for(const [a,b] of [[y0-0.04,y0],[y1,y1+0.04]])box(krukX-0.02,a,Z+1.02,krukX+0.02,b,Z+1.06,ALU);
  box(krukX-0.06,y0-0.045,Z+1.02,krukX+0.06,y0-0.03,Z+1.06,ALU);box(krukX-0.06,y1+0.03,Z+1.02,krukX+0.06,y1+0.045,Z+1.06,ALU)};
// deurlijst + matglas bovenlicht op een y-muur (beide kanten): opening xa..xb, muurvlakken ya (gangkant) en yb
const lijst=(xa,xb,ya,yb,Z)=>{for(const [y,d] of [[ya,ya<yb?-1:1],[yb,yb<ya?-1:1]]){const y2=y+d*0.015;
   box(xa-0.05,Math.min(y,y2),Z,xa,Math.max(y,y2),Z+2.56,WIT);box(xb,Math.min(y,y2),Z,xb+0.05,Math.max(y,y2),Z+2.56,WIT);
   box(xa,Math.min(y,y2),Z+2.08,xb,Math.max(y,y2),Z+2.13,WIT);box(xa,Math.min(y,y2+d*-0.01),Z+2.13,xb,Math.max(y,y2+d*-0.01),Z+2.53,MATGLAS);
   box(xa-0.05,Math.min(y,y2),Z+2.53,xb+0.05,Math.max(y,y2),Z+2.57,WIT)}};

// glas van het raampje aan het eind van de gang (oostkop) uit het model halen, zodat je erdoor kijkt
weg(t=>{const P=[0,3,6].map(k=>[t[k]/1000,t[k+1]/1000,t[k+2]/1000]);const zs=P.map(p=>p[2]);
 return P.every(p=>p[0]>=8.90&&p[0]<=9.15&&p[1]>=6.33&&p[1]<=7.20&&p[2]>=3.70&&p[2]<=4.96)&&Math.max(...zs)-Math.min(...zs)>0.3});
{const Z=2.81;
 /* ---- 2.04 gang ---- */
 // krijtmuur op de westwand (x 3.81) van de deur naar het dakterras tot Yannicks deur (foto 112850, 113031, 113056)
 box(3.81,3.85,Z,3.818,6.655,Z+2.585,0x1b1e21);
 {const KR=[0xd8d4c4,0xc8d4e0,0xe0d490,0xd8b8c8];let seed=7;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  for(let r=0;r<26;r++){const y0=3.95+R()*2.35,z0=Z+0.55+R()*1.85,L=0.12+R()*0.42,k=Math.round(L/0.035)*2*Math.PI,h=0.010+R()*0.012,P=[];
   for(let i=0;i<=40;i++){const t=i/40;P.push([3.822,y0+t*L-0.010*Math.sin(t*k),z0+h*(0.5-0.5*Math.cos(t*k))])}kromtak(P,0.0035,0.0035,KR[r%4],3)}
  // foto's met magneetjes
  for(let i=0;i<9;i++){const y=4.0+R()*2.5,z=Z+0.9+R()*1.2;box(3.818,y,z,3.822,y+0.09,z+0.12,0xc8b8a0);box(3.822,y+0.04,z+0.10,3.83,y+0.05,z+0.11,0xb02020)}}
 // kattenbakken bij de deur naar het dakterras: dichte bak tegen de krijtmuur, grijze en witte open bak tegen de oostwand (foto 113005-113026)
 {plaat(rrect(3.84,3.87,4.32,4.43,0.06),Z,Z+0.13,0x3a3c40);
  for(const [z0,z1,i] of [[Z+0.13,Z+0.30,0],[Z+0.30,Z+0.40,0.02],[Z+0.40,Z+0.45,0.06]])plaat(rrect(3.84+i,3.87+i,4.32-i,4.43-i,0.08),z0,z1,0xe4e4e0);
  box(3.95,4.43,Z+0.10,4.21,4.435,Z+0.33,0x26282a);   // instap naar het noorden
  plaat(rrect(4.62,3.87,5.07,4.30,0.08),Z,Z+0.24,0xa6a8a6);plaat(rrect(4.66,3.91,5.03,4.26,0.06),Z+0.24,Z+0.245,0xd8d4c8);
  box(4.58,4.32,Z,5.07,4.76,Z+0.15,0xeeeeea);box(4.61,4.35,Z+0.15,5.04,4.73,Z+0.152,0xd0ccc0);}
 // trapgat: witte leuning met ronde spijlen op een witte voet, vierkante paal met kap (foto 113038, 113056, 113059, 113101)
 box(6.06,7.36,Z-0.01,7.40,7.42,Z+0.11,WIT);box(6.01,7.34,Z-0.01,6.11,7.43,Z+1.03,WIT);box(5.995,7.33,Z+1.03,6.125,7.44,Z+1.07,WIT);
 box(6.11,7.355,Z+0.93,7.40,7.425,Z+0.99,WIT);
 for(let x=6.20;x<7.37;x+=0.115)cyl(x,7.39,Z+0.11,Z+0.93,0.016,0.016,WIT,6);
 // giraffe-schilderij op de zuidwand tussen 2.01 en 2.03 (foto 113038, 113056)
 box(6.70,6.27,Z+1.05,7.08,6.29,Z+2.00,0x2a1a12);box(6.74,6.29,Z+1.10,7.04,6.295,Z+1.95,0xb8642a);
 kromtak([[6.86,6.297,Z+1.18],[6.88,6.297,Z+1.55],[6.92,6.297,Z+1.80],[6.96,6.297,Z+1.84]],0.012,0.008,0x2a1a12,4);
 // oostkop: witte convector onder het raampje (foto 113038, 113044, 113052)
 {const a=[8.70,6.45],b=[8.85,7.03];wbox(a[0]-0.01,a[1],b[0]-0.01,b[1],0.12,Z+0.14,Z+0.74,0xf2f2ee);
  for(let z=Z+0.22;z<Z+0.72;z+=0.075)wbox(a[0]-0.135,a[1]+0.01,b[0]-0.135,b[1]-0.01,0.004,z,z+0.006,0xc8c8c2);
}
 // oostkop: het raampje zelf, net binnen de buitengevel: smal donker kozijn met glas (deels doorzichtig)
 {const a=[8.921,6.344],b=[9.138,7.184],L=Math.hypot(b[0]-a[0],b[1]-a[1]),A=Math.atan2(b[1]-a[1],b[0]-a[0]),q=[a[0]-0.05,a[1]],z0=3.80,z1=4.90,K=0x2a2a2c;
  staand(q[0],q[1],A,[[0,z0],[L,z0],[L,z1],[0,z1]],0.01,0x8fa6b2);
  const fr=(s0,s1,y0,y1)=>staand(q[0],q[1],A,[[s0,y0],[s1,y0],[s1,y1],[s0,y1]],0.05,K);
  fr(0,0.05,z0,z1);fr(L-0.05,L,z0,z1);fr(0,L,z0,z0+0.05);fr(0,L,z1-0.05,z1);fr(L/2-0.025,L/2+0.025,z0,z1)}
 // deuren uit de gang: allemaal wit met aluminium kruk en matglas bovenlicht; ze beginnen dicht
 lijst(5.34,6.24,6.27,6.18,Z);lijst(7.40,8.30,6.27,6.18,Z);lijst(4.11,5.01,7.64,7.79,Z);
 deurStart();binnendeur(5.36,6.22,6.20,6.25,Z,6.14);deurEind('badkamer',5.36,6.225,1.45,0);        // draait de gang in (scharnier west)
 deurStart();binnendeur(7.42,8.28,6.20,6.25,Z+0.025,7.50);deurEind('wasruimte',8.28,6.225,1.3,0,true);   // op slot (Q 17-12); blad 2,5 cm boven de vloer: daaronder schijnt de zaklamp door
 deurStart();binnendeur(7.56,8.44,7.43,7.48,Z,7.64);deurEind('boven-wc',8.44,7.455,1.45,0);        // wc-deur draait de gang in (scharnier oost)
 deurStart();binnendeur(4.11,5.01,7.69,7.74,Z,4.19);
  box(4.70,7.685,Z+0.12,4.88,7.745,Z+0.32,0xdcdcd6);box(4.73,7.68,Z+0.15,4.85,7.75,Z+0.29,0x9aa0a4);   // kattenluik
  deurEind('kamer Lou en Q',5.01,7.715,-1.0,0);                                                      // draait de kamer in (scharnier oost)

 /* ---- 2.03 wasruimte (foto 113115, 113119, 113130) ---- */
 // zaklamp op de vloer, wijst naar de deur (Q 17-12); het licht zelf (lichtbundel en streep onder de deur) staat in game.js (ZAKLAMP)
 tak([7.78,5.42,Z+0.028],[7.80,5.64,Z+0.028],0.026,0.026,0x1c1c1e,10);tak([7.80,5.64,Z+0.033],[7.805,5.72,Z+0.033],0.027,0.036,0x2a2a2e,10);
 tak([7.78,5.42,Z+0.028],[7.78,5.40,Z+0.028],0.02,0.02,0x5a5a5e,8);box(7.785,5.50,Z+0.05,7.80,5.54,Z+0.058,0x8a2020);
 {const TEG=0xf2f2ee,VOEG=0xc8c8c2,xs=y=>8.353+(y-5.11)*0.2589;
  tegelwand(6.86,5.11,8.353,5.11,0,1,Z,Z+1.30,0.30,0.15,TEG,VOEG);tegelwand(6.86,6.18,6.86,5.11,1,0,Z,Z+1.30,0.30,0.15,TEG,VOEG);
  tegelwand(8.353,5.11,xs(6.18),6.18,-0.968,0.251,Z,Z+1.30,0.30,0.15,TEG,VOEG);
  const kast=(z0,z1,txt)=>{box(7.50,5.12,z0,8.10,5.74,z1,0xf4f4f0);box(7.52,5.74,z1-0.12,8.08,5.745,z1-0.02,0xd8d8d4);
   const cx=7.80,cz=z0+(z1-z0)*0.45,D=[],Rg=[];for(let i=0;i<20;i++){const a=i/20*2*Math.PI;D.push([cx+Math.cos(a)*0.15,5.75,cz+Math.sin(a)*0.15]);Rg.push([cx+Math.cos(a)*0.19,5.745,cz+Math.sin(a)*0.19])}
   plaatV(Rg,0,0.006,0xb8bcc0);plaatV(D,0,0.008,0x2e3236)};
  kast(Z,Z+0.85);kast(Z+0.85,Z+1.70);
  tak([6.91,5.16,Z],[6.91,5.16,Z+2.55],0.035,0.035,0x8a8c8e,8);                       // grijze standleiding in de hoek
  box(8.14,5.118,Z+1.12,8.22,5.126,Z+1.20,0xf6f6f2);box(8.24,5.118,Z+1.12,8.32,5.126,Z+1.20,0xf6f6f2)}

 /* ---- 2.01 badkamer (19 foto's 113242-114204) ---- */
 {const TEG=0xf4f4f0,VOEG=0xb8b8b2,VL=0xeeeeea,VV=0x5a5a58,xs=y=>8.027+(y-3.85)*0.2591;
  // vloer: witte tegels 20x20 met donkere voeg
  plaat([[5.192,5.0],[6.739,5.0],[6.739,6.18],[5.192,6.18]],Z,Z+0.008,VL);plaat([[5.192,3.85],[8.027,3.85],[xs(5.0),5.0],[5.192,5.0]],Z,Z+0.008,VL);
  for(let x=5.392;x<8.3;x+=0.2){const y1=x<6.739?6.18:5.0,y0=x>8.027?3.85+(x-8.027)/0.2591:3.85;if(y0<y1-0.02)box(x-0.003,y0,Z+0.008,x+0.003,y1,Z+0.009,VV)}
  for(let y=4.05;y<6.18;y+=0.2)box(5.192,y-0.003,Z+0.008,y<5.0?xs(y):6.739,y+0.003,Z+0.009,VV);
  // wandtegels 15x15 tot ~1,95; in de douche tot het plafond
  const H=Z+1.95,T=Z+2.585;
  tegelwand(5.192,6.18,5.192,3.85,1,0,Z,H,0.15,0.15,TEG,VOEG);
  tegelwand(5.192,3.85,6.58,3.85,0,1,Z,H,0.15,0.15,TEG,VOEG);tegelwand(6.58,3.85,7.37,3.85,0,1,Z,Z+1.02,0.15,0.15,TEG,VOEG);tegelwand(7.37,3.85,8.027,3.85,0,1,Z,T,0.15,0.15,TEG,VOEG);
  tegelwand(8.027,3.85,xs(5.0),5.0,-0.968,0.251,Z,T,0.15,0.15,TEG,VOEG);
  tegelwand(xs(5.0),5.0,7.40,5.0,0,-1,Z,T,0.15,0.15,TEG,VOEG);tegelwand(7.40,5.0,6.739,5.0,0,-1,Z,H,0.15,0.15,TEG,VOEG);
  tegelwand(6.739,5.0,6.739,6.18,-1,0,Z,H,0.15,0.15,TEG,VOEG);
  tegelwand(6.739,6.18,6.24,6.18,0,-1,Z,H,0.15,0.15,TEG,VOEG);tegelwand(5.34,6.18,5.192,6.18,0,-1,Z,H,0.15,0.15,TEG,VOEG);
  // raam in de achterwand: wit draairaam met matglas in donker kozijn, natuurstenen vensterbank, liggende radiator eronder
  box(6.60,3.85,Z+1.10,7.35,3.862,Z+2.27,KOZIJN);box(6.65,3.862,Z+1.15,7.30,3.872,Z+2.22,0xf2f2ee);box(6.71,3.872,Z+1.21,7.24,3.876,Z+2.16,MATGLAS);
  box(6.55,3.85,Z+1.04,7.40,4.02,Z+1.10,0xc8c0b0);box(7.18,3.872,Z+1.55,7.21,3.92,Z+1.70,ALU);
  box(6.63,3.87,Z+0.18,7.32,3.97,Z+0.78,0xf4f4f0);for(let z=Z+0.25;z<Z+0.76;z+=0.06)box(6.64,3.97,z,7.31,3.975,z+0.008,0xd0d0cc);
  // zwarte ladekast (6 laden) met wit rekje ernaast (foto 113242, 113305)
  box(5.56,3.86,Z,6.36,4.34,Z+1.23,0x1e1e20);for(let k=1;k<6;k++){const z=Z+0.04+k*0.195;box(5.58,4.34,z-0.006,6.34,4.345,z,0x4a4a4c)}
  {const W=0xf2f2ee;for(const x of [5.22,5.51])box(x,3.88,Z,x+0.02,4.12,Z+0.72,W);for(const z of [Z+0.10,Z+0.40,Z+0.70])box(5.22,3.88,z,5.53,4.12,z+0.02,W)}
  // wastafel aan de westwand met afvoer, planchet en spiegel (foto 113310, 113322)
  plaat(rrect(5.20,4.70,5.66,5.20,0.08),Z+0.72,Z+0.86,0xf8f8f4);plaat(rrect(5.26,4.76,5.58,5.14,0.07),Z+0.86,Z+0.862,0xdcdcd8);
  tak([5.40,4.95,Z+0.72],[5.40,4.95,Z+0.38],0.025,0.02,0xc8c8c8,8);kromtak([[5.40,4.95,Z+0.38],[5.30,4.95,Z+0.30],[5.20,4.95,Z+0.30]],0.02,0.02,0xc8c8c8,8);
  kromtak([[5.22,4.95,Z+0.92],[5.24,4.95,Z+1.00],[5.32,4.95,Z+1.00]],0.012,0.010,0xc8c8c8,6);
  box(5.192,4.68,Z+1.08,5.33,5.22,Z+1.10,0xf6f6f2);box(5.192,4.72,Z+1.18,5.205,5.18,Z+1.90,0xb8c4c8);
  // chromen handdoekrek op de wand x 6.74
  for(const z of [Z+0.95,Z+1.20])tak([6.70,5.30,z],[6.70,5.90,z],0.012,0.012,0xc8c8c8,6);
  for(const y of [5.30,5.90])tak([6.739,y,Z+1.075],[6.70,y,Z+1.075],0.012,0.012,0xc8c8c8,6),tak([6.70,y,Z+0.95],[6.70,y,Z+1.20],0.012,0.012,0xc8c8c8,6);
  // douche in de vleugel: vaste glaswand met goud profiel, stabilisatiestang, thermostaatkraan met glijstang, putje
  box(7.395,4.45,Z,7.405,4.99,Z+2.00,0xa8c0c8);box(7.39,4.45,Z+1.98,7.41,4.99,Z+2.01,0xc8a040);box(7.39,4.45,Z,7.41,4.47,Z+2.01,0xc8a040);
  tak([7.40,4.72,Z+1.99],[xs(4.72)-0.01,4.72,Z+1.99],0.009,0.009,0xc8a040,6);
  {const p=y=>xs(y)-0.05;tak([p(4.25),4.25,Z+1.05],[p(4.55),4.55,Z+1.05],0.025,0.025,0xc8a040,8);
   tak([p(4.40),4.40,Z+1.10],[p(4.40),4.40,Z+2.05],0.012,0.012,0xc8a040,6);draai(p(4.40)-0.10,4.40,[[0,Z+2.06],[0.09,Z+2.06],[0.09,Z+2.08],[0,Z+2.09]],0xc8a040,14);
   tak([p(4.40),4.40,Z+2.07],[p(4.40)-0.10,4.40,Z+2.07],0.01,0.01,0xc8a040,5);
   kromtak([[p(4.40),4.40,Z+1.02],[p(4.40)-0.08,4.40,Z+0.75],[p(4.40)-0.04,4.42,Z+0.55],[p(4.40)-0.02,4.40,Z+1.10]],0.008,0.008,0xc8c8c8,5)}
  box(7.80,4.38,Z+0.008,7.92,4.50,Z+0.011,0x6a6a68)}

 /* ---- 2.06 kamer van Lou en Q (20 foto's 115421-115543) ---- */
 {const DH=0x3a2216,DH2=0x4e2e1c,X0=0.322,Y0=7.786,Y1=11.186,X1=5.062;
  // terracotta wand achter het bed
  box(X0,Y0,Z,X0+0.006,9.45,Z+2.585,0x9a4a30);
  // houten bed: hoofdbord met twee panelen tegen de westwand, voetbord, matras met rood dekbed en kussens
  box(X0+0.01,7.81,Z,X0+0.10,9.43,Z+1.05,DH);for(const [a,b] of [[7.90,8.58],[8.66,9.34]])box(X0+0.10,a,Z+0.48,X0+0.115,b,Z+0.96,DH2);
  box(2.32,7.81,Z,2.42,9.43,Z+0.72,DH);box(2.42,7.90,Z+0.25,2.43,9.34,Z+0.64,DH2);
  box(X0+0.10,7.81,Z+0.24,2.32,7.87,Z+0.44,DH);box(X0+0.10,9.37,Z+0.24,2.32,9.43,Z+0.44,DH);
  box(X0+0.10,7.87,Z+0.30,2.32,9.37,Z+0.50,0xb8b0a8);plaat(rrect(X0+0.12,7.86,2.31,9.38,0.06),Z+0.50,Z+0.62,0x9a2a48);
  klont(0.62,8.30,Z+0.70,0.18,0.30,0.08,0xa83a5a,0.12,9,5);klont(0.62,8.95,Z+0.70,0.18,0.30,0.08,0xb898c8,0.12,9,5);
  // twee peertjes aan een touw op de terracotta wand, met daartussen de vissenprent (foto 115458)
  for(const y of [7.98,9.28]){tak([X0+0.03,y,Z+1.92],[X0+0.07,y,Z+1.90],0.012,0.012,0xd8c8a8,5);kromtak([[X0+0.07,y,Z+1.90],[X0+0.09,y,Z+1.75],[X0+0.09,y,Z+1.50]],0.006,0.006,0xd8c8a8,4);
   tak([X0+0.09,y,Z+1.50],[X0+0.09,y,Z+1.43],0.012,0.012,0xb8b8b0,6);klont(X0+0.09,y,Z+1.37,0.05,0.05,0.06,0xf0d090,0,8,5)}
  box(X0+0.006,8.20,Z+1.30,X0+0.02,9.06,Z+2.12,0x1a1a1a);box(X0+0.02,8.24,Z+1.34,X0+0.024,9.02,Z+2.08,0xc8a878);
  for(const y of [8.45,8.63,8.81])tak([X0+0.026,y,Z+1.45],[X0+0.026,y,Z+1.95],0.010,0.010,0x8a2a20,4);
  // schuifdeurkast: eiken deur en spiegeldeur met aluminium strips (foto 115501, 115543)
  box(X0+0.01,9.47,Z,0.96,11.02,Z+2.36,0xf2f2ee);
  box(0.96,9.50,Z+0.03,0.99,10.27,Z+2.33,0xc8a478);box(0.99,10.24,Z+0.03,1.02,10.99,Z+2.33,0xb8c4c8);
  for(const z of [Z+0.60,Z+1.18,Z+1.76]){box(0.99,9.50,z,0.995,10.27,z+0.012,ALU);box(1.02,10.24,z,1.025,10.99,z+0.012,ALU)}
  // donker kastje aan het voeteneind met kattenkrabpaal erop, kist met bolpootjes voor het bed (foto 115421, 115455)
  box(2.48,7.80,Z,3.06,8.30,Z+0.74,DH);box(3.06,7.86,Z+0.08,3.065,8.24,Z+0.66,DH2);
  {const K=0x55534f,S=0xd8ccb0;plaat(rrect(2.48,7.80,3.08,8.32,0.04),Z+0.74,Z+0.78,K);
   for(const [x,y,h] of [[2.62,7.95,1.05],[2.95,8.15,0.55],[2.95,7.92,1.62]])tak([x,y,Z+0.78],[x,y,Z+0.78+h],0.045,0.045,S,8);
   plaat(rrect(2.50,7.83,3.06,8.29,0.06),Z+1.33,Z+1.37,K);plaat(rrect(2.75,7.82,3.10,8.10,0.05),Z+1.83,Z+1.87,K);
   draai(2.90,8.12,[[0,Z+1.37],[0.17,Z+1.37],[0.17,Z+1.62],[0,Z+1.63]],K,14);
   plaat(rrect(2.78,7.80,3.12,8.10,0.06),Z+2.40,Z+2.44,K);for(const z of [Z+2.44,Z+2.50])plaat(rrect(2.78,7.80,3.12,8.10,0.08),z,z+0.03,K);
   kromtak([[2.55,8.05,Z+1.30],[2.62,8.10,Z+1.05],[2.80,8.12,Z+1.00],[2.95,8.08,Z+1.12],[2.97,8.05,Z+1.30]],0.03,0.03,K,6)}
  {box(2.48,8.36,Z+0.06,2.98,9.32,Z+0.50,DH);box(2.46,8.34,Z+0.50,3.00,9.34,Z+0.53,DH2);
   for(const [a,b] of [[8.44,8.80],[8.88,9.24]])box(2.98,a,Z+0.12,2.99,b,Z+0.44,DH2);
   for(const [x,y] of [[2.52,8.40],[2.94,8.40],[2.52,9.28],[2.94,9.28]])klont(x,y,Z+0.03,0.035,0.035,0.035,DH,0,6,4)}
  // klassieke gitaar op een standaard bij de zuidwand, clownvissen-poster erboven (foto 115452, 115455)
  {const P=[];for(let i=0;i<=24;i++){const a=i/24*2*Math.PI;P.push([0.18*Math.cos(a)*(1-0.2*(Math.sin(a)>0?0.3:0)),0.23+0.21*Math.sin(a)])}
   const U=[];for(let i=0;i<=24;i++){const a=i/24*2*Math.PI;U.push([0.14*Math.cos(a),0.50+0.14*Math.sin(a)])}
   const BL=0x9a5a2a;staand(3.40,7.93,0,P.map(([s,z])=>[s,Z+0.10+z]),0.09,BL);staand(3.40,7.93,0,U.map(([s,z])=>[s,Z+0.10+z]),0.09,BL);
   klont(3.40,7.98,Z+0.52,0.04,0.006,0.04,0x2a1a12,0,8,4);
   box(3.375,7.91,Z+0.70,3.425,7.95,Z+1.12,0x4a2a18);box(3.36,7.91,Z+1.12,3.44,7.95,Z+1.30,0x5a3a20);
   tak([3.32,7.98,Z],[3.40,7.95,Z+0.12],0.01,0.01,0x1a1a1a,4);tak([3.48,7.98,Z],[3.40,7.95,Z+0.12],0.01,0.01,0x1a1a1a,4);tak([3.40,7.86,Z],[3.40,7.93,Z+0.12],0.01,0.01,0x1a1a1a,4)}
  box(3.55,Y0,Z+1.10,4.00,Y0+0.02,Z+1.75,0xd8d8d4);box(3.59,Y0+0.02,Z+1.14,3.96,Y0+0.025,Z+1.71,0x6a1a1a);
  klont(3.72,Y0+0.03,Z+1.50,0.08,0.006,0.04,0xd8882a,0,8,4);klont(3.82,Y0+0.03,Z+1.30,0.08,0.006,0.04,0xd8882a,0,8,4);
  // boekenkasten tegen de oostwand naast de balkondeur: zwart Fjällbo-rek en een stapel houten kisten (inhoud weggelaten) (foto 115441, 115445, 115452, 115515)
  {const HK=0x8a5a2a,ZK=0x1a1a1c,xa=4.74;
   for(const [y0,y1] of [[8.27,8.29],[8.98,9.00]])box(xa,y0,Z,X1-0.01,y1,Z+1.36,ZK);
   for(const z of [Z+0.06,Z+0.42,Z+0.78,Z+1.12,Z+1.33])box(xa,8.29,z,X1-0.01,8.98,z+0.025,HK);
   const kist=(y0,z0,w,h)=>{box(xa,y0,z0,X1-0.01,y0+0.02,z0+h,HK);box(xa,y0+w-0.02,z0,X1-0.01,y0+w,z0+h,HK);box(xa,y0,z0,X1-0.01,y0+w,z0+0.02,HK);
     box(xa,y0,z0+h-0.02,X1-0.01,y0+w,z0+h,HK);box(X1-0.02,y0,z0,X1-0.01,y0+w,z0+h,HK)};
   for(let k=0;k<5;k++)kist(9.00,Z+k*0.38,0.36,0.38);kist(8.29,Z+1.36,0.35,0.36);kist(8.64,Z+1.36,0.35,0.36);kist(8.50,Z+1.72,0.36,0.40);
   draai(4.92,9.18,[[0,Z+1.90],[0.14,Z+1.90],[0.17,Z+2.12],[0,Z+2.12]],0xc8a870,12);draai(4.92,8.80,[[0,Z+2.12],[0.15,Z+2.12],[0.17,Z+2.30],[0,Z+2.30]],0xc8a870,12)}
  // gordijnen: zwart met witte bloemen bij de balkondeur, rood bij het raam
  gordijn(4.72,9.05,4.72,9.35,Z+0.02,Z+2.50,0x1e1e22);gordijn(X1-0.02,10.40,X1-0.02,10.72,Z+0.02,Z+2.50,0x1e1e22);
  box(X1-0.04,9.00,Z+2.52,X1-0.03,10.80,Z+2.54,0x888888);
  // raam in de noordgevel (model heeft hier geen gat): links vast donker glas, rechts wit draaikiepraam, stenen vensterbank, convector eronder
  box(1.40,Y1-0.012,Z+0.96,2.86,Y1,Z+2.25,KOZIJN);box(1.46,Y1-0.016,Z+1.02,2.10,Y1-0.012,Z+2.19,0x5a6870);
  box(2.13,Y1-0.02,Z+1.02,2.80,Y1-0.012,Z+2.19,0xf2f2ee);box(2.19,Y1-0.024,Z+1.08,2.74,Y1-0.02,Z+2.13,0x6c7a82);box(2.17,Y1-0.06,Z+1.55,2.19,Y1-0.024,Z+1.70,ALU);
  box(1.36,Y1-0.15,Z+0.92,2.90,Y1,Z+0.96,0xc8c0b0);
  box(1.30,Y1-0.13,Z+0.12,2.60,Y1-0.01,Z+0.64,0xf2f2ee);for(let z=Z+0.20;z<Z+0.62;z+=0.07)box(1.31,Y1-0.135,z,2.59,Y1-0.13,z+0.008,0xcfcfca);
  box(1.40,11.52,3.77,2.86,11.535,5.06,KOZIJN);box(1.46,11.535,3.83,2.80,11.54,5.00,0x5a6870);     // zelfde raam aan de buitenkant
  gordijn(1.00,Y1-0.08,1.42,Y1-0.08,Z+0.95,Z+2.50,0x9a2a20);gordijn(2.84,Y1-0.08,3.26,Y1-0.08,Z+0.95,Z+2.50,0x9a2a20);box(0.98,Y1-0.10,Z+2.52,3.30,Y1-0.09,Z+2.54,0x888888);
  // witte tweezitsbank voor het raam (foto 115505, 115509)
  {const BK=0xe8e2d4;box(1.28,10.20,Z+0.04,3.06,11.02,Z+0.30,BK);
   plaat(rrect(1.28,10.20,1.48,11.02,0.05),Z+0.30,Z+0.62,BK);plaat(rrect(2.86,10.20,3.06,11.02,0.05),Z+0.30,Z+0.62,BK);
   box(1.48,10.80,Z+0.30,2.86,11.02,Z+0.58,BK);
   for(const [a,b] of [[1.48,2.17],[2.17,2.86]]){plaat(rrect(a+0.01,10.22,b-0.01,10.82,0.05),Z+0.30,Z+0.44,0xeee8dc);plaat(rrect(a+0.02,10.64,b-0.02,10.84,0.06),Z+0.44,Z+0.86,0xeee8dc)}
   for(const [x,y] of [[1.30,10.22],[3.04,10.22],[1.30,11.0],[3.04,11.0]])box(x-0.02,y-0.02,Z,x+0.02,y+0.02,Z+0.04,0x1a1a1a)}
  // bureau: blank houten werkblad op een donker ladeblok en een zwart stalen onderstel, iMac, grijze bureaustoel; lijst erboven
  {box(3.12,10.42,Z+0.74,4.86,11.16,Z+0.79,0xc89a5a);box(3.14,10.46,Z,3.64,11.12,Z+0.74,DH);
   for(const [z0,z1] of [[Z+0.56,Z+0.70],[Z+0.08,Z+0.52]])box(3.18,10.455,z0,3.60,10.46,z1,DH2);box(3.36,10.45,Z+0.62,3.42,10.455,Z+0.64,0xb89a5a);
   for(const y of [10.46,11.10])box(4.78,y,Z,4.82,y+0.04,Z+0.74,0x1a1a1a);box(3.64,10.46,Z+0.68,4.82,10.50,Z+0.72,0x1a1a1a);box(3.64,11.10,Z+0.68,4.82,11.14,Z+0.72,0x1a1a1a);
   box(4.00,10.98,Z+1.12,4.62,11.00,Z+1.50,0x1a1a1c);box(4.00,10.975,Z+0.98,4.62,10.98,Z+1.12,0xc8c8c8);tak([4.31,11.05,Z+0.79],[4.31,11.02,Z+1.02],0.03,0.02,0xc8c8c8,6);
   box(4.06,10.62,Z+0.79,4.42,10.74,Z+0.80,0xf2f2ee);
   const cx=4.20,cy=10.10;for(let k=0;k<5;k++){const a=k/5*2*Math.PI;tak([cx,cy,Z+0.08],[cx+Math.cos(a)*0.30,cy+Math.sin(a)*0.30,Z+0.06],0.018,0.014,0x1a1a1a,5);
     klont(cx+Math.cos(a)*0.30,cy+Math.sin(a)*0.30,Z+0.03,0.025,0.025,0.025,0x1a1a1a,0,6,3)}
   tak([cx,cy,Z+0.08],[cx,cy,Z+0.44],0.025,0.025,0x2a2a2a,6);plaat(rrect(cx-0.24,cy-0.22,cx+0.24,cy+0.24,0.10),Z+0.44,Z+0.52,0x7a7c80);
   staand(cx-0.21,cy-0.26,0,[[0,Z+0.58],[0.03,Z+0.98],[0.08,Z+1.06],[0.34,Z+1.06],[0.39,Z+0.98],[0.42,Z+0.58],[0.30,Z+0.54],[0.12,Z+0.54]],0.06,0x7a7c80);
   tak([cx,cy-0.18,Z+0.48],[cx,cy-0.25,Z+0.60],0.015,0.015,0x1a1a1a,5)}
  box(3.72,Y1-0.025,Z+1.42,4.36,Y1,Z+2.06,0xa8a080);box(3.78,Y1-0.03,Z+1.48,4.30,Y1-0.025,Z+2.00,0x1e2a4a);
  for(const z of [Z+1.65,Z+1.82])box(3.80,Y1-0.033,z,4.28,Y1-0.03,z+0.01,0x111111);for(const x of [3.95,4.12])box(x,Y1-0.033,Z+1.50,x+0.01,Y1-0.03,Z+1.98,0x111111);
  // plafondlamp: ronde ledlamp met ventilator (foto 115421, 115543)
  draai(2.70,9.50,[[0,Z+2.47],[0.30,Z+2.47],[0.31,Z+2.52],[0.10,Z+2.58],[0,Z+2.585]],0xf6f6f2,20);
  for(let k=0;k<12;k++){const a=k/12*2*Math.PI;tak([2.70+Math.cos(a)*0.05,9.50+Math.sin(a)*0.05,Z+2.465],[2.70+Math.cos(a)*0.17,9.50+Math.sin(a)*0.17,Z+2.465],0.004,0.004,0x9a9a96,3)}
 }}

LATER.forEach(f=>f());
