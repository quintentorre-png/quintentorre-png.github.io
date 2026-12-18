{
const $=id=>document.getElementById(id);
const renderer=new THREE.WebGLRenderer({antialias:false});
renderer.setPixelRatio(1);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.BasicShadowMap;renderer.shadowMap.autoUpdate=false;   // schaduwkaart 1x per beeld, niet bij elke render-pass
renderer.domElement.id='game';
document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(70,1,0.05,30);
cam.rotation.order='YXZ';

/* ---------- het huis uit het SketchUp-model ----------
   HOUSE: driehoeken in mm, SketchUp-assen (x oost, y noord, z omhoog).
   Three.js: x = x, y = z, z = -y. */
const GLASKLEUR=new Set([0x8fa6b2,0xa8c0c8]);   // doorzichtig glas in deuren, puien en de douchewand
const NH=HOUSE.length/9;for(let i=0;i<FURN.length;i++)HOUSE.push(FURN[i]);
const DTRI=new Map();DEUREN.forEach((d,di)=>{for(let t=d.i0;t<d.i1;t++)DTRI.set(NH+t,di)});
const N=HOUSE.length/9, posA=new Float32Array(N*9), colA=new Float32Array(N*9);
// dubbele vlakken: een omlaag gericht vlak dat precies op een omhoog gericht vlak ligt (vloer op vloer) gaf z-fighting:
// de vloer wisselde bij elke camerabeweging tussen licht en schaduw. Zulke onderkanten worden niet getekend.
const WEGVLAK=new Set();
{const g=new Map(),cell=0.5,K=(x,y)=>Math.floor(x/cell)*100000+Math.floor(y/cell),T=i=>{const a=[];for(let k=0;k<9;k++)a.push(HOUSE[i*9+k]/1000);return a};
 const nz=t=>{const ux=t[3]-t[0],uy=t[4]-t[1],uz=t[5]-t[2],vx=t[6]-t[0],vy=t[7]-t[1],vz=t[8]-t[2];const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;return z/(Math.hypot(x,y,z)||1)};
 const inT=(t,x,y)=>{const d1=(x-t[3])*(t[1]-t[4])-(t[0]-t[3])*(y-t[4]),d2=(x-t[6])*(t[4]-t[7])-(t[3]-t[6])*(y-t[7]),d3=(x-t[0])*(t[7]-t[1])-(t[6]-t[0])*(y-t[1]);return !((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0))};
 const NN=HOUSE.length/9,up=[],dn=[];
 for(let i=0;i<NN;i++){const t=T(i);if(Math.max(t[2],t[5],t[8])-Math.min(t[2],t[5],t[8])>0.002)continue;const n=nz(t);if(n>0.7)up.push([i,t]);else if(n<-0.7)dn.push([i,t])}
 for(const [i,t] of up){const x0=Math.min(t[0],t[3],t[6]),x1=Math.max(t[0],t[3],t[6]),y0=Math.min(t[1],t[4],t[7]),y1=Math.max(t[1],t[4],t[7]);
   for(let a=Math.floor(x0/cell);a<=Math.floor(x1/cell);a++)for(let b=Math.floor(y0/cell);b<=Math.floor(y1/cell);b++){const k=a*100000+b;if(!g.has(k))g.set(k,[]);g.get(k).push(t)}}
 for(const [i,t] of dn){const cx=(t[0]+t[3]+t[6])/3,cy=(t[1]+t[4]+t[7])/3,cz=t[2];const L=g.get(K(cx,cy));if(!L)continue;
   if(L.some(u=>Math.abs(u[2]-cz)<0.004&&inT(u,cx,cy)))WEGVLAK.add(i)}}
const GLASTRI=new Set(),GLASPOS=[];const tris=[]; // voor botsingen: [ax,ay,az,bx,...,nx,ny,nz]
function pip(P,x,y){let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!=(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)r=!r}return r}
const cBrickLo=new THREE.Color(0xb05a3e),cBrickUp=new THREE.Color(0x5a3e40);
const cWall=new THREE.Color(0xdedbd2),cFloor=new THREE.Color(0xd2cab6),cCeil=new THREE.Color(0xc8c6c0),cStep=new THREE.Color(0xb8aa8a);
for(let i=0;i<N;i++){
  const p=[];for(let k=0;k<3;k++){const x=HOUSE[i*9+k*3]/1000,y=HOUSE[i*9+k*3+1]/1000,z=HOUSE[i*9+k*3+2]/1000;p.push(x,z,-y)}
  posA.set(p,i*9);
  const ux=p[3]-p[0],uy=p[4]-p[1],uz=p[5]-p[2],vx=p[6]-p[0],vy=p[7]-p[1],vz=p[8]-p[2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
  const fc=i>=NH?new THREE.Color(FCOL[i-NH]):null;
  let c=fc?fc:Math.abs(ny)<.5?cWall:(p[1]+p[4]+p[7])/3%2.8>2.3||((p[1]+p[4]+p[7])/3>5.3)?cCeil:cFloor;
  // gevels: buitenkant van een muur krijgt baksteen (beneden oranjerood, boven donker paarsbruin; foto's 0.03/0.04)
  if(!fc&&Math.abs(ny)<.5){const cx=(p[0]+p[3]+p[6])/3,cy=-(p[2]+p[5]+p[8])/3,cz=(p[1]+p[4]+p[7])/3,ox=nx*0.06,oy=-nz*0.06;
    const outG=(x,y)=>!pip(GFOOT,x,y),outU=(x,y)=>!pip(UPFOOT,x,y);
    const inU=pip(UPFOOT,cx,cy)||pip(UPFOOT,cx+ox,cy+oy)||pip(UPFOOT,cx-ox,cy-oy);
    const ext=cz<2.8?(outG(cx+ox,cy+oy)||outG(cx-ox,cy-oy)):(!inU||outU(cx+ox,cy+oy)||outU(cx-ox,cy-oy));
    if(cx>-0.05&&ext)c=(cz<2.8||!inU)?cBrickLo:cBrickUp}
  for(let k=0;k<3;k++)colA.set([c.r,c.g,c.b],i*9+k*3);
  const glas=fc&&GLASKLEUR.has(FCOL[i-NH]);
  if(DTRI.has(i)){const d=DEUREN[DTRI.get(i)];(d.tp||(d.tp=[])).push(...p);if(!glas){(d.rp||(d.rp=[])).push(...p);(d.tc||(d.tc=[])).push(c.r,c.g,c.b,c.r,c.g,c.b,c.r,c.g,c.b)}posA.fill(0,i*9,i*9+9);tris.push([1e4,-50,1e4,1e4,-50,1e4,1e4,-50,1e4,0,1,0]);continue}
  if(i>=NH&&ZACHT.some(([a,b])=>i-NH>=a&&i-NH<b)){tris.push([1e4,-50,1e4,1e4,-50,1e4,1e4,-50,1e4,0,1,0]);continue}
  if(WEGVLAK.has(i))posA.fill(0,i*9,i*9+9);
  if(glas){GLASTRI.add(tris.length);GLASPOS.push(...p)}
  if(glas)posA.fill(0,i*9,i*9+9);   // glas: niet tekenen (je kijkt erdoorheen), wel botsen
  tris.push([...p,nx,ny,nz]);
}
const geo=new THREE.BufferGeometry();
geo.setAttribute('position',new THREE.BufferAttribute(posA,3));
geo.setAttribute('color',new THREE.BufferAttribute(colA,3));
geo.computeVertexNormals();
{const na=geo.attributes.normal.array;FNRM.forEach((v,t)=>{const o=(NH+t)*9;for(let k=0;k<3;k++){na[o+k*3]=v[k*3];na[o+k*3+1]=v[k*3+2];na[o+k*3+2]=-v[k*3+1]}})}
// Phong i.p.v. Lambert: licht per pixel. Lambert rekende licht per hoekpunt, waardoor grote vloerdriehoeken (vloer, tuin, straat) donker of licht werden afhankelijk van hun verre hoeken, en elkaar bij elke camerabeweging afwisselden.
// glas: een raster van losse lichte puntjes (1 op 6 pixels), zodat je erdoorheen kijkt maar ziet dat er glas zit. Niet in de normaal-pass (anders verdwijnen de lijnen erachter).
const glasMesh=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(GLASPOS,3));
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'void main(){vec2 f=floor(gl_FragCoord.xy);if(mod(f.x+f.y*3.,6.)>.5)discard;gl_FragColor=vec4(vec3(.8),1.);}'}));return m})();
const houseMat=new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,specular:0x000000,shininess:0});
const house=new THREE.Mesh(geo,houseMat);house.castShadow=true;house.receiveShadow=true;scene.add(house);scene.add(glasMesh);
/* woonkamer: grote tekst boven de tv in een eigen kleur (Q 17-12). Letters zijn puur rood en onverlicht: de nabewerking
   herkent die kleur en tekent ze in de accentkleur c2, zonder dither. Kind van glasMesh, zodat hij net als glas buiten de normaal-pass blijft. */
// bordje(tekst, y noord, y zuid, z boven, z onder, pijlY): tekst bovenaan op de oostwand (x4.955), met pijl omlaag naar pijlY (optioneel)
function bordje(tekst,yN,yS,zT,zB,pijlY,tekstH){const W=1024,H=Math.round(W*(zT-zB)/(yN-yS)),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 const tex=new THREE.CanvasTexture(c);tex.magFilter=tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;const th=Math.round(H*tekstH/(zT-zB));
 const teken=()=>{g.clearRect(0,0,W,H);let fs=Math.round(th*0.85);const F=()=>g.font='italic '+fs+'px "IM Fell English",Georgia,serif';F();while(g.measureText(tekst).width>W-30&&fs>20){fs-=4;F()}
  g.fillStyle=g.strokeStyle='#ff0000';g.textAlign='center';g.textBaseline='middle';g.lineWidth=fs*0.06;g.lineJoin='round';g.strokeText(tekst,W/2,th/2+8);g.fillText(tekst,W/2,th/2+8);
  if(pijlY!=null){const u=(yN-pijlY)/(yN-yS)*W,a=th+H*0.03,b=H-4,k=Math.max(12,W*0.035);g.lineWidth=Math.max(6,fs*0.09);g.lineCap='round';
   g.beginPath();g.moveTo(u,a);g.lineTo(u,b-k*0.6);g.stroke();g.beginPath();g.moveTo(u-k,b-k*1.3);g.lineTo(u,b);g.lineTo(u+k,b-k*1.3);g.closePath();g.fill()}
  tex.needsUpdate=true};
 teken();if(document.fonts&&document.fonts.load)document.fonts.load('italic 40px "IM Fell English"').then(teken,()=>{});
 const me=new THREE.Mesh(new THREE.PlaneGeometry(yN-yS,zT-zB),new THREE.MeshBasicMaterial({map:tex,alphaTest:0.5,side:THREE.DoubleSide}));
 me.position.set(4.955,(zT+zB)/2,-(yN+yS)/2);me.rotation.y=-Math.PI/2;glasMesh.add(me)}
bordje('De drie wijzen!',9.77,8.27,2.30,1.86,null,0.44);
bordje('De asset zit hier',8.22,7.02,2.27,1.00,7.70,0.36);   // pijl omlaag naar het Fjällbo-kastje naast de tv, tussen de lijstjes door
/* 2.06 kamer Lou en Q, zuidmuur boven het bed (Q 17-12): pijlenkruis met cijfers (links 2, rechts 4, boven 6, onder 8, midden 0)
   en daaronder op volgorde de logo's van ASML, Nike, Apple en Coca-Cola. Zelfde rood als de teksten in de woonkamer. */
{const xL=2.32,xR=0.52,zT=2.81+2.50,zB=2.81+0.92,W=1024,H=Math.round(W*(zT-zB)/(xL-xR)),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 const tex=new THREE.CanvasTexture(c);tex.magFilter=tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;
 const teken=()=>{g.clearRect(0,0,W,H);g.fillStyle=g.strokeStyle='#ff0000';g.lineCap='round';g.lineJoin='round';g.textAlign='center';g.textBaseline='middle';
  // pijlenkruis
  const cx=W/2,cy=H*0.34,L=H*0.2,r=H*0.07,k=H*0.045,fs=Math.round(H*0.13);const tx=(t,x,y)=>{g.lineWidth=Math.max(4,parseInt(g.font.match(/(\d+)px/)[1])*0.09);g.strokeText(t,x,y);g.fillText(t,x,y)};
  g.font='italic '+Math.round(fs*1.1)+'px "IM Fell English",Georgia,serif';tx('0',cx,cy+4);
  [[-1,0,'2'],[1,0,'4'],[0,-1,'6'],[0,1,'8']].forEach(([dx,dy,n])=>{const a=[cx+dx*r,cy+dy*r],b=[cx+dx*L,cy+dy*L],px=-dy,py=dx;
   g.lineWidth=H*0.018;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0]-dx*k*0.6,b[1]-dy*k*0.6);g.stroke();
   g.beginPath();g.moveTo(b[0],b[1]);g.lineTo(b[0]-dx*k*1.4+px*k,b[1]-dy*k*1.4+py*k);g.lineTo(b[0]-dx*k*1.4-px*k,b[1]-dy*k*1.4-py*k);g.closePath();g.fill();
   g.font='italic '+fs+'px "IM Fell English",Georgia,serif';tx(n,b[0]+dx*fs*0.62,b[1]+dy*fs*0.62+4)});
  // logo's op een rij: ASML, Nike, Apple, Coca-Cola
  const ly=H*0.83,cw=W/4,lh=H*0.2;
  {const x=cw*0.5;let f=Math.round(lh*0.62);const F=()=>g.font='900 '+f+'px Arial,Helvetica,sans-serif';F();while(g.measureText('ASML').width>cw*0.8&&f>10){f-=2;F()}g.fillText('ASML',x,ly)}
  {const x=cw*1.5,s=cw*0.42;g.save();g.translate(x,ly);g.beginPath();   // Nike-swoosh
   g.moveTo(-s,-s*0.05);g.bezierCurveTo(-s*1.15,s*0.45,-s*0.7,s*0.55,-s*0.1,s*0.28);g.lineTo(s*1.05,-s*0.38);g.lineTo(-s*0.15,s*0.12);g.bezierCurveTo(-s*0.65,s*0.32,-s*0.95,s*0.25,-s,-s*0.05);g.closePath();g.fill();g.restore()}
  {const x=cw*2.5,s=lh*0.42;g.save();g.translate(x,ly+s*0.12);g.beginPath();   // Apple: appel met hap en blaadje
   g.moveTo(0,-s*0.62);g.bezierCurveTo(s*0.35,-s*0.95,s*1.0,-s*0.8,s*0.98,-s*0.15);g.bezierCurveTo(s*0.96,s*0.45,s*0.62,s*0.98,s*0.35,s*0.98);
   g.bezierCurveTo(s*0.15,s*0.98,s*0.1,s*0.88,0,s*0.88);g.bezierCurveTo(-s*0.1,s*0.88,-s*0.15,s*0.98,-s*0.35,s*0.98);
   g.bezierCurveTo(-s*0.62,s*0.98,-s*0.96,s*0.45,-s*0.98,-s*0.15);g.bezierCurveTo(-s*1.0,-s*0.8,-s*0.35,-s*0.95,0,-s*0.62);g.fill();
   g.globalCompositeOperation='destination-out';g.beginPath();g.arc(s*1.12,-s*0.05,s*0.34,0,7);g.fill();g.globalCompositeOperation='source-over';
   g.beginPath();g.ellipse(s*0.16,-s*0.98,s*0.13,s*0.28,0.75,0,7);g.fill();g.restore()}
  {const x=cw*3.5;let f=Math.round(lh*0.75);g.font=f+'px Lobster,"Brush Script MT",cursive';while(g.measureText('Coca-Cola').width>cw*0.94&&f>10){f-=2;g.font=f+'px Lobster,"Brush Script MT",cursive'}tx('Coca-Cola',x,ly)}
  tex.needsUpdate=true};
 teken();if(document.fonts&&document.fonts.load)Promise.all([document.fonts.load('italic 40px "IM Fell English"'),document.fonts.load('40px Lobster')]).then(teken,teken);
 const me=new THREE.Mesh(new THREE.PlaneGeometry(xL-xR,zT-zB),new THREE.MeshBasicMaterial({map:tex,alphaTest:0.5,side:THREE.DoubleSide}));
 me.position.set((xL+xR)/2,(zT+zB)/2,-(7.786+0.012));me.rotation.y=Math.PI;glasMesh.add(me)}
/* deuren: elk deurblad is een los deel dat om zijn scharnier draait (klik/tik erop) */
const doorObjs=[],pickObjs=[],PICKMAT=new THREE.MeshBasicMaterial({visible:false,side:THREE.DoubleSide});
DEUREN.forEach(d=>{if(!d.tp)return;const hx=d.hx,hz=-d.hy,P=d.tp.slice(),RP=(d.rp||[]).slice();for(const A of [P,RP])for(let k=0;k<A.length;k+=3){A[k]-=hx;A[k+2]-=hz}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(RP,3));g.setAttribute('color',new THREE.Float32BufferAttribute(d.tc,3));g.computeVertexNormals();
  const m=new THREE.Mesh(g,houseMat);m.castShadow=true;m.receiveShadow=true;const piv=new THREE.Group();piv.position.set(hx,0,hz);piv.add(m);scene.add(piv);
  if(d.schuif){d.closed=0;d.opened=1}else{d.closed=d.staat?-d.open:0;d.opened=d.staat?0:d.open}d.cur=d.staat?d.opened:d.closed;d.target=d.cur;d.hx3=hx;d.hz3=hz;
  {const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));const pm=new THREE.Mesh(pg,PICKMAT);pm.userData.door=d;piv.add(pm);pickObjs.push(pm)}
  d.piv=piv;zetDeur(d);d.mesh=m;d.local=P;d.world=[];m.userData.door=d;doorObjs.push(m);updDoor(d)});
function zetDeur(d){if(d.schuif){d.piv.position.set(d.hx3+d.cur*d.schuif[0],0,d.hz3-d.cur*d.schuif[1]);d.piv.rotation.y=0}else d.piv.rotation.y=d.cur}
function updDoor(d){const c=d.schuif?1:Math.cos(d.cur),sn=d.schuif?0:Math.sin(d.cur),L=d.local,W=d.world;W.length=0;
  for(let k=0;k<L.length;k+=9){const t=[];for(let j=0;j<9;j+=3){const x=L[k+j],y=L[k+j+1],z=L[k+j+2];t.push(d.piv.position.x+x*c+z*sn,y,d.piv.position.z-x*sn+z*c)}W.push(t)}}

/* rooster voor botsingen (cellen van 0,5 m in x/z) */
const CS=0.5,grid=new Map();const gk=(i,j)=>i*1000+j;
tris.forEach((t,ti)=>{const x0=Math.min(t[0],t[3],t[6]),x1=Math.max(t[0],t[3],t[6]),z0=Math.min(t[2],t[5],t[8]),z1=Math.max(t[2],t[5],t[8]);
  for(let i=Math.floor(x0/CS);i<=Math.floor(x1/CS);i++)for(let j=Math.floor(z0/CS);j<=Math.floor(z1/CS);j++){const k=gk(i,j);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(ti)}});
function near(x,z,r){const out=new Set();for(let i=Math.floor((x-r)/CS);i<=Math.floor((x+r)/CS);i++)for(let j=Math.floor((z-r)/CS);j<=Math.floor((z+r)/CS);j++){const a=grid.get(gk(i,j));if(a)a.forEach(t=>out.add(t))}return out}
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_c=new THREE.Vector3(),_p=new THREE.Vector3(),_q=new THREE.Vector3(),_tri=new THREE.Triangle();
// hoogste vloer onder (x,z) tussen yLo en yHi
function floorAt(x,z,yLo,yHi){let best=-1e9;
  for(const ti of near(x,z,0)){const t=tris[ti];if(Math.abs(t[10])<.3)continue;
    const d1=(x-t[3])*(t[2]-t[5])-(t[0]-t[3])*(z-t[5]),d2=(x-t[6])*(t[5]-t[8])-(t[3]-t[6])*(z-t[8]),d3=(x-t[0])*(t[8]-t[2])-(t[6]-t[0])*(z-t[2]);
    if((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0))continue;
    const y=t[1]-(t[9]*(x-t[0])+t[11]*(z-t[2]))/t[10];if(y>=yLo&&y<=yHi&&y>best)best=y}
  return best}
// duw een bol (x,y,z,r) horizontaal weg van muren
function pushOut(P,y,r){let moved=false;
  for(const ti of near(P.x,P.z,r)){const t=tris[ti];if(Math.abs(t[10])>.7)continue;
    _a.set(t[0],t[1],t[2]);_b.set(t[3],t[4],t[5]);_c.set(t[6],t[7],t[8]);_tri.set(_a,_b,_c);
    _p.set(P.x,y,P.z);_tri.closestPointToPoint(_p,_q);
    let dx=P.x-_q.x,dz=P.z-_q.z,dy=y-_q.y;const d=Math.hypot(dx,dy,dz);
    if(d<r){const h=Math.hypot(dx,dz);if(h<1e-5){dx=t[9];dz=t[11];const m=Math.hypot(dx,dz)||1;dx/=m;dz/=m}else{dx/=h;dz/=h}
      const push=Math.sqrt(Math.max(0,r*r-dy*dy))-h;if(push>0){P.x+=dx*push;P.z+=dz*push;moved=true}}}
  for(const d of doorObjs.map(m=>m.userData.door)){if(Math.hypot(P.x-d.piv.position.x,P.z-d.piv.position.z)>1.4)continue;
    for(const t of d.world){_a.set(t[0],t[1],t[2]);_b.set(t[3],t[4],t[5]);_c.set(t[6],t[7],t[8]);_tri.set(_a,_b,_c);
      _p.set(P.x,y,P.z);_tri.closestPointToPoint(_p,_q);let dx=P.x-_q.x,dz=P.z-_q.z,dy=y-_q.y;const h=Math.hypot(dx,dz);
      if(Math.hypot(dx,dy,dz)<r&&h>1e-5){dx/=h;dz/=h;const push=Math.sqrt(Math.max(0,r*r-dy*dy))-h;if(push>0){P.x+=dx*push;P.z+=dz*push;moved=true}}}}
  return moved}

/* ---------- licht: een lamp per kamer (SketchUp x,y; hoogte) ----------
   Gegokt per kamer uit de plattegrond. Vier schaduwlampen schuiven mee naar de lampen dichtbij. */
const LAMPS=[[4.17,2.75,2.45],[4.2,1.0,2.5],[6.0,2.3,2.3],[2.45,6.72,1.62],[2.6,9.0,2.35],[7.6,6.6,2.3],[6.0,10.4,2.6],[8.0,9.9,2.6],
 [2.7,9.5,5.4],[6.2,6.85,5.0],[6.6,7.9,5.0],[2.0,5.7,5.0],[4.45,5.6,5.0],[0.45,8.63,4.55],[6.0,4.6,5.0],[7.6,5.95,5.3],[8.2,7.9,5.0]]
 .map(([x,y,h])=>new THREE.Vector3(x,h-0.2,-y));
const domeMat=new THREE.MeshBasicMaterial({color:0xf4f2ea});
const GEENKAP=new Set([0,1,3,4,6,7,8,13]); // 1.06: eigen lampen in furn.js (draadlampen, glazen schaal, kristal)
LAMPS.forEach((p,i)=>{if(GEENKAP.has(i))return;const g=new THREE.Group();g.position.copy(p);
  const cord=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.3,4),new THREE.MeshLambertMaterial({color:0x333333}));cord.position.y=.15;g.add(cord);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(.14,16,6,0,Math.PI*2,0,Math.PI/2),domeMat);dome.scale.y=.6;g.add(dome);scene.add(g)});
LAMPS.push(new THREE.Vector3(7.88,2.05,-8.30)); // wc: spiraal-wandlamp (geen kapje), zwakker
const LSC={};LSC[LAMPS.length-1]=0.4;LSC[13]=0.5;
// woonkamer: booglamp (5 kapjes) en kerstboomlichtjes als eigen lichtbronnen; draadlampen en schaal wat sterker (grote kamer)
LAMPS.push(new THREE.Vector3(2.0,1.85,-10.75));LAMPS.push(new THREE.Vector3(0.66,1.55,-10.68));LSC[LAMPS.length-1]=0.5;LSC[3]=1.8;LSC[4]=1.8;
LAMPS.push(new THREE.Vector3(5.73,2.30,-9.05));LSC[LAMPS.length-1]=0.6;   // 1.07 stellingkast: fitting met peertje
const NIN=LAMPS.length;
// buitenlicht zonder kapje: lampionnen in de tuin (terras, frame, heg west)
[[1.4,4.3,2.5],[1.5,-1.0,2.0],[0.5,1.6,1.7],[5.0,-1.0,1.8],[9.0,5.0,2.3],[10.4,8.8,1.8],[7.2,9.6,5.45]].forEach(([x,y,h])=>LAMPS.push(new THREE.Vector3(x,h,-y)));
// lamp 0 (de dichtstbijzijnde die je kunt zien) werpt schaduw; twee andere zichtbare lampen helpen zonder schaduw
const POOL=[];for(let i=0;i<7;i++){const l=new THREE.PointLight(0xfff6e8,0,i?3.6:5.2,2);if(!i){l.castShadow=true;l.shadow.mapSize.set(512,512);l.shadow.bias=-0.003;l.shadow.normalBias=0.04;l.shadow.camera.near=0.1}scene.add(l);POOL.push(l)}
const POOLI=[1.15,0.6,0.6];
// rustig licht: elke lichtbron houdt zijn lamp vast en faadt in/uit (0,4 s); de schaduwlamp wisselt alleen via uit- en weer infaden
const SLOT=POOL.map((l,i)=>({l,lamp:-1,w:0,sh:i==0}));const ZIEN=new Map();let WENS=[],SCHADUW;
const ray=new THREE.Raycaster();
// zichtlijn naar een lamp: alleen de driehoeken in de rastercellen langs de lijn testen (de oude raycast over het hele huis kostte ~80 ms per keer = haperen)
const _ray=new THREE.Ray(),_hit=new THREE.Vector3();
function canSee(p){const c=cam.position,d=c.distanceTo(p);if(d<0.3)return true;const L=d-0.25;_ray.origin.copy(c);_ray.direction.copy(p).sub(c).normalize();
  const seen=new Set();const n=Math.ceil(L/0.2);
  for(let k=0;k<=n;k++){const t=Math.min(L,k*0.2),x=c.x+_ray.direction.x*t,z=c.z+_ray.direction.z*t;const a=grid.get(gk(Math.floor(x/CS),Math.floor(z/CS)));if(!a)continue;
    for(const ti of a){if(seen.has(ti))continue;seen.add(ti);if(GLASTRI.has(ti))continue;const q=tris[ti];_a.set(q[0],q[1],q[2]);_b.set(q[3],q[4],q[5]);_c.set(q[6],q[7],q[8]);
      if(_ray.intersectTriangle(_a,_b,_c,false,_hit)&&_hit.distanceTo(c)<L)return false}}
  return true}
// 2.03 wasruimte: zaklamp op de vloer schijnt naar de deur en eronderdoor de gang in (Q 17-12). Onverlichte gloed die bij het licht wordt opgeteld.
{const Z=2.81,glow=(pts,cols)=>{const g=new THREE.BufferGeometry(),p=[],c=[];pts.forEach(([x,y,z])=>p.push(x,z,-y));cols.forEach(v=>c.push(v,v*0.97,v*0.88));
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  scene.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})))};
 const zf=Z+0.004,L=[7.805,5.73];
 // lens
 glow([[7.785,5.723,Z+0.012],[7.825,5.723,Z+0.012],[7.825,5.723,Z+0.052],[7.785,5.723,Z+0.012],[7.825,5.723,Z+0.052],[7.785,5.723,Z+0.052]],[1,1,1,1,1,1]);
 // bundel binnen: van de lens naar de deur
 glow([[L[0],L[1],zf],[7.50,6.19,zf],[8.20,6.19,zf]],[1,0.75,0.75]);
 // streep in de kier onder de deur
 glow([[7.43,6.226,Z+0.001],[8.27,6.226,Z+0.001],[8.27,6.226,Z+0.024],[7.43,6.226,Z+0.001],[8.27,6.226,Z+0.024],[7.43,6.226,Z+0.024]],[1,1,1,1,1,1]);
 // gloed op de gangvloer voor de deur
 glow([[7.45,6.25,zf],[8.25,6.25,zf],[8.50,6.95,zf],[7.45,6.25,zf],[8.50,6.95,zf],[7.20,6.95,zf]],[0.85,0.85,0,0.85,0,0])}
// eerste lampion van het snoer langs het pad: pulserend lichtje
let pulsM=null,pulsL=null;
if(PULSLAMP){const [x,y,z,r]=PULSLAMP;pulsM=new THREE.Mesh(new THREE.SphereGeometry(r*1.1,12,8),new THREE.MeshBasicMaterial({color:0xffffff}));pulsM.position.set(x,z,-y);scene.add(pulsM);
 pulsL=new THREE.PointLight(0xfff2d8,0,2.6,2);pulsL.position.set(x,z-0.02,-y+0.15);scene.add(pulsL)}
scene.add(new THREE.AmbientLight(0xffffff,0.06));
scene.add(new THREE.HemisphereLight(0xdfe6ff,0x6a6050,0.05));
{const moon=new THREE.DirectionalLight(0xd8e0ff,0.25);moon.position.set(-6,10,8);scene.add(moon)}

/* ---------- 1-bit nabewerking (zelfde shader als de gang) ---------- */
const mk=d=>{const t=new THREE.WebGLRenderTarget(4,4,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});if(d){t.depthTexture=new THREE.DepthTexture();t.depthTexture.type=THREE.UnsignedIntType}return t};
const rtC=mk(true),rtN=mk(true);
const normMat=new THREE.MeshNormalMaterial({side:THREE.DoubleSide});
const PAL=[['#1e1f16','#e6eedf'],['#1b1a17','#ece4cf'],['#0e1a2b','#d6e4ea'],['#120d0a','#f0b35e'],['#0b1a0f','#8cf0a2']];
const post=new THREE.ShaderMaterial({
 uniforms:{tC:{value:rtC.texture},tN:{value:rtN.texture},tD:{value:rtC.depthTexture},res:{value:new THREE.Vector2()},near:{value:cam.near},far:{value:cam.far},
  c0:{value:new THREE.Color(PAL[0][0])},c1:{value:new THREE.Color(PAL[0][1])},c2:{value:new THREE.Color('#e0442a')},edges:{value:1},ppr:{value:300},invProj:{value:new THREE.Matrix4()},camRot:{value:new THREE.Matrix3()}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 uniform sampler2D tC,tN,tD;uniform vec2 res;uniform float near,far,edges,ppr;uniform vec3 c0,c1,c2;uniform mat4 invProj;uniform mat3 camRot;varying vec2 v;
 float lin(vec2 p){float z=texture2D(tD,p).x*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
 vec3 nrm(vec2 p){return texture2D(tN,p).xyz*2.-1.;}
 float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
 float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
 float b8(vec2 a){return b4(.5*a)*.25+b2(a);}
 void main(){
  vec2 px=1./res;vec3 col=texture2D(tC,v).rgb;
  if(col.r>.97&&col.g<.03&&col.b<.03){gl_FragColor=vec4(c2,1.);return;}
  float l=dot(col,vec3(.299,.587,.114));l=smoothstep(.31,.86,pow(l,1.15));
  vec4 vd=invProj*vec4(v*2.-1.,1.,1.);vec3 wd=normalize(camRot*(vd.xyz/vd.w));
  vec2 sc=vec2(atan(wd.x,-wd.z),asin(clamp(wd.y,-1.,1.)))*ppr;
  float on=step(b8(gl_FragCoord.xy)+.001,l);
  float d0=lin(v);vec3 n0=nrm(v);float e=0.;
  for(int i=0;i<4;i++){vec2 o=i==0?vec2(px.x,0):i==1?vec2(-px.x,0):i==2?vec2(0,px.y):vec2(0,-px.y);
   float d1=lin(v+o);if((d0-d1)/d1>.06)e=1.;
   if(i==0||i==2){if(dot(n0,nrm(v+o))<.9&&d0<far*.9)e=1.;}}
  e*=edges;
  float outv=mix(on,l>.92?0.:1.,e);
  gl_FragColor=vec4(mix(c0,c1,outv),1.);
 }`,depthTest:false,depthWrite:false});
const pScene=new THREE.Scene();const pCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
pScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),post));
function setPal(i){const p=PAL[i];post.uniforms.c0.value.set(p[0]);post.uniforms.c1.value.set(p[1]);document.documentElement.style.setProperty('--ink',p[0]);document.documentElement.style.setProperty('--paper',p[1]);drawMapBase()}
function resize(){const h=Math.min(400,innerHeight),w=Math.round(h*innerWidth/innerHeight);
 renderer.setSize(w,h,false);rtC.setSize(w,h);rtN.setSize(w,h);post.uniforms.res.value.set(w,h);post.uniforms.ppr.value=h/(cam.fov*Math.PI/180);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

/* ---------- plattegrond (M) ---------- */
const mapC=$('map'),mg=mapC.getContext('2d');let mapOn=false,mapFloor=-1;
const MX0=-0.6,MY0=-0.6,MS=340/12.6;
const mx=x=>(x-MX0)*MS,my=y=>340-(y-MY0)*MS;
function drawMapBase(){mapFloor=-1}
function drawMap(fl,px,py,yw){
  const css=getComputedStyle(document.documentElement),ink=css.getPropertyValue('--ink'),paper=css.getPropertyValue('--paper');
  mg.fillStyle=ink;mg.fillRect(0,0,340,340);mg.strokeStyle=paper;mg.lineWidth=1.4;mg.beginPath();
  const s=SECT[fl?'3.7':'1.0'];for(let i=0;i<s.length;i+=4){mg.moveTo(mx(s[i]),my(s[i+1]));mg.lineTo(mx(s[i+2]),my(s[i+3]))}mg.stroke();
  mg.fillStyle=paper;mg.font='italic 13px "IM Fell English",Georgia,serif';mg.fillText(fl?'boven':'beneden',8,18);
  mg.save();mg.translate(mx(px),my(py));mg.rotate(-yw);mg.beginPath();mg.moveTo(0,-8);mg.lineTo(5,6);mg.lineTo(-5,6);mg.closePath();mg.fill();mg.restore()}
const toggleMap=()=>{mapOn=!mapOn;mapC.classList.toggle('on',mapOn)};

/* ---------- besturing ---------- */
// start in de smalle gang aan de voorkant, kijkend het huis in
// intro: je begint buiten op straat voor de voordeur, loopt na 'tap to start' vanzelf naar de deur, tikt de deur open: Succes!
const VD=[8.528,5.982],VN=[0.9658,-0.2626];   // midden van de voordeur (SketchUp x,y) en de richting naar buiten
const IN_A=[VD[0]+VN[0]*4.8,VD[1]+VN[1]*4.8],IN_B=[VD[0]+VN[0]*1.45,VD[1]+VN[1]*1.45],IN_YAW=Math.atan2(VN[0],-VN[1]);
let fase='start';   // start -> loop -> deur -> spel
const pos=new THREE.Vector3(IN_A[0],0,-IN_A[1]);let feet=0,camF=0,vy=0,yaw=IN_YAW,pitch=0,bob=0;
const EYE=1.6,R0=0.2,STEP0=0.42,PROBES0=[0.55,1.0,1.35];
// lichte sprong (spatie / knop 'Spring'): het oog gaat even ~22 cm omhoog en zolang je 'in de lucht' bent is je lijf smaller en hoger,
// zodat je een beetje langs en over dingen glipt. Bij het landen duwt de gewone botsing je weer netjes vrij.
let jumpT=-1;const JD=0.5,jumpH=()=>jumpT>=0?0.22*Math.sin(Math.PI*jumpT/JD):0;
function springen(){if(jumpT<0)jumpT=0}
let R=R0,STEP=STEP0,PROBES=PROBES0;
const keys={};let active=false,locked=false,drag=false;
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code=='Space'){e.preventDefault();if(!e.repeat&&active)springen()}if(e.code=='KeyE')post.uniforms.edges.value=1-post.uniforms.edges.value;if(e.code=='KeyM')toggleMap();if(e.code=='KeyT')tuin();if(e.code.startsWith('Arrow'))e.preventDefault()});
addEventListener('keyup',e=>keys[e.code]=false);
const cv=renderer.domElement;
$('start').addEventListener('click',()=>{if(fase=='start'){fase='loop';$('start').hidden=true;return}
  active=true;$('start').hidden=true;$('cross').style.display='block';if(!isTouch)try{const r=cv.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(_){}});
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===cv;if(!locked&&active){active=false;$('start').hidden=false;$('cross').style.display='none'}});
const look=(dx,dy)=>{yaw-=dx*0.0022;pitch=Math.max(-1.35,Math.min(1.35,pitch-dy*0.0022))};
addEventListener('mousemove',e=>{if(locked)look(e.movementX,e.movementY);else if(active&&drag)look(e.movementX*1.5,e.movementY*1.5)});
cv.addEventListener('mousedown',()=>{drag=true});addEventListener('mouseup',()=>drag=false);
const isTouch=('ontouchstart' in window)||navigator.maxTouchPoints>0;
const joy={x:0,y:0,id:null,ox:0,oy:0},lk={id:null,x:0,y:0};let palI=0;
if(isTouch){document.body.classList.add('touch');$('keys').textContent='Links slepen: lopen · rechts slepen: kijken · tik op een deur: open/dicht · Door muren / Tuin: knoppen'}
$('mapb').addEventListener('click',e=>{e.stopPropagation();toggleMap()});
$('tuinb').addEventListener('click',e=>{e.stopPropagation();tuin()});
$('springb').addEventListener('click',e=>{e.stopPropagation();springen()});
$('ghostb').addEventListener('click',e=>{e.stopPropagation();ghostBtn=!ghostBtn;$('ghostb').classList.toggle('on',ghostBtn)});
['touchstart','touchend'].forEach(ev=>['mapb','ghostb','springb'].forEach(id=>$(id).addEventListener(ev,e=>e.stopPropagation())));
const knob=$('knob');
function setKnob(){knob.style.transform=`translate(${joy.x*36}px,${joy.y*36}px)`}
addEventListener('touchstart',e=>{if(!active)return;for(const t of e.changedTouches){
  if(t.clientX<innerWidth*0.45&&joy.id===null){joy.id=t.identifier;joy.ox=t.clientX;joy.oy=t.clientY;const j=$('joy');j.style.left=(t.clientX-60)+'px';j.style.top=(t.clientY-60)+'px';j.style.bottom='auto'}
  else if(lk.id===null){lk.id=t.identifier;lk.x=t.clientX;lk.y=t.clientY}}},{passive:true});
addEventListener('touchmove',e=>{if(!active)return;e.preventDefault();for(const t of e.changedTouches){
  if(t.identifier===joy.id){let dx=(t.clientX-joy.ox)/55,dy=(t.clientY-joy.oy)/55;const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m}joy.x=dx;joy.y=dy;setKnob()}
  else if(t.identifier===lk.id){look((t.clientX-lk.x)*2.2,(t.clientY-lk.y)*2.2);lk.x=t.clientX;lk.y=t.clientY}}},{passive:false});
const tend=e=>{for(const t of e.changedTouches){if(t.identifier===joy.id){joy.id=null;joy.x=joy.y=0;setKnob();const j=$('joy');j.style.left='28px';j.style.top='';j.style.bottom='40px'}if(t.identifier===lk.id)lk.id=null}};
addEventListener('touchend',tend);addEventListener('touchcancel',tend);

// deur open/dicht: klik (midden van het scherm) of tik op de deur
const dray=new THREE.Raycaster(),_v2=new THREE.Vector2();let msgT=0;
function deurKlik(nx,ny){dray.setFromCamera(_v2.set(nx,ny),cam);dray.far=2.6;const h=dray.intersectObjects(pickObjs)[0];if(!h)return false;const d=h.object.userData.door;
  if(d.slot){$('where').textContent=d.naam+': op slot';msgT=performance.now()+1500;return true}
  d.target=Math.abs(d.target-d.opened)<1e-3?d.closed:d.opened;return true}
cv.addEventListener('click',()=>{if(locked)deurKlik(0,0)});
let tikRust=0;
function voordeurTik(cx,cy){if(fase!='deur')return;dray.setFromCamera(_v2.set(cx/innerWidth*2-1,-(cy/innerHeight)*2+1),cam);dray.far=4;
  const h=dray.intersectObjects(pickObjs)[0];if(!h||h.object.userData.door.naam!='voordeur')return;
  const d=h.object.userData.door;d.target=d.opened;fase='spel';tikRust=performance.now()+600;$('intro').hidden=true;document.body.classList.remove('intro');
  const s=$('succes');s.hidden=false;s.style.opacity=1;setTimeout(()=>s.style.opacity=0,1800);setTimeout(()=>s.hidden=true,2700);
  active=true;$('cross').style.display='block';if(!isTouch)try{const r=cv.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(_){}}
addEventListener('pointerup',e=>voordeurTik(e.clientX,e.clientY));
addEventListener('keydown',e=>{if(e.code=='KeyF'&&active)deurKlik(0,0)});
const tap={};addEventListener('touchstart',e=>{for(const t of e.changedTouches)tap[t.identifier]={x:t.clientX,y:t.clientY,t:performance.now()}},{passive:true});
addEventListener('touchend',e=>{if(!active||performance.now()<tikRust)return;for(const t of e.changedTouches){const a=tap[t.identifier];delete tap[t.identifier];
  if(a&&performance.now()-a.t<300&&Math.hypot(t.clientX-a.x,t.clientY-a.y)<12&&t.clientX>innerWidth*0.45)deurKlik(t.clientX/innerWidth*2-1,-(t.clientY/innerHeight)*2+1)}});
// T / knop Tuin: heen en weer tussen de tuin (onder de overkapping) en de hal
function tuin(){const inT=-pos.z<5.2&&pos.x<3.1;if(inT){pos.set(7.7,0,-5.9);yaw=1.25}else{pos.set(0.8,0,-4.2);yaw=Math.PI*0.95}feet=inT?0:0;vy=0;pitch=0}
// doorloopmodus: Shift ingedrukt (desktop) of de knop Door muren (telefoon)
let ghostBtn=false;const ghost=()=>keys.ShiftLeft||keys.ShiftRight||ghostBtn;
function moveBy(dx,dz,gh){
  // in kleine stapjes bewegen zodat je niet door dunne muren glipt
  const n=Math.ceil(Math.hypot(dx,dz)/0.04)||1;
  for(let k=0;k<n;k++){const px=pos.x,pz=pos.z;pos.x+=dx/n;pos.z+=dz/n;
    const f2=floorAt(pos.x,pos.z,feet-0.2,feet+(gh?0.6:STEP));if(f2>feet)feet=f2; // trede op
    if(gh)continue;
    for(let it=0;it<4;it++){let m=false;for(const y of PROBES)m=pushOut(pos,feet+y,R)||m;if(!m)break}
    // nog steeds klem (hoek): probeer alleen de x- of alleen de z-component, zodat je langs glijdt
    const want=Math.hypot(dx,dz)/n,got=Math.hypot(pos.x-px,pos.z-pz);
    if(got<want*0.15){let best=null;
      for(const [ax,az] of [[dx/n,0],[0,dz/n]]){if(Math.hypot(ax,az)<1e-6)continue;
        const Q={x:px+ax,z:pz+az};for(let it=0;it<4;it++){let m=false;for(const y of PROBES)m=pushOut(Q,feet+y,R)||m;if(!m)break}
        const g=Math.hypot(Q.x-px,Q.z-pz);if(!best||g>best.g)best={x:Q.x,z:Q.z,g}}
      if(best&&best.g>got){pos.x=best.x;pos.z=best.z}}}
}
function settle(){const f=floorAt(pos.x,pos.z,feet-1.5,feet+STEP);feet=f>-1e8?f:feet}
feet=floorAt(pos.x,pos.z,-1,1);if(feet<-1e8)feet=0;

// vaste testpunten via de URL (alleen om te controleren): ?at=x,y,z,yaw,pitch in SketchUp-meters
const at=new URLSearchParams(location.search).get('at');
if(at){const a=at.split(',').map(Number);pos.set(a[0],0,-a[1]);feet=a[2]||0;yaw=(a[3]||0)*Math.PI/180;pitch=(a[4]||0)*Math.PI/180;settle()}


const order=LAMPS.map((p,i)=>i);let frameN=0,lit=[];
let t0=performance.now(),time=0;
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-t0)/1000);t0=now;time+=dt;
 if(active){let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),s=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);f-=joy.y;s+=joy.x;
  if(keys.ArrowLeft&&!locked){yaw+=dt*1.8;s+=1}if(keys.ArrowRight&&!locked){yaw-=dt*1.8;s-=1}
  const sp=(ghost()?2.2:1.4)*dt,len=Math.max(1,Math.hypot(f,s));
  const dx=(-Math.sin(yaw)*f+Math.cos(yaw)*s)/len*sp,dz=(-Math.cos(yaw)*f-Math.sin(yaw)*s)/len*sp;
  const ox=pos.x,oz=pos.z;
  moveBy(dx,dz,ghost());
  // niet te hoog of uit het model lopen
  if(Math.abs(pos.x-4.6)>12||Math.abs(pos.z+5)>12){pos.x=ox;pos.z=oz}
  if(Math.abs(f)+Math.abs(s)>.05)bob+=dt*(sp/dt)*5.5;}
 else if(fase=='start'&&!at)yaw=IN_YAW+Math.sin(time*.25)*.2;
 if(fase=='loop'){const tx=IN_B[0]-pos.x,tz=-IN_B[1]-pos.z,L=Math.hypot(tx,tz),st=1.2*dt;
  yaw+=Math.atan2(Math.sin(IN_YAW-yaw),Math.cos(IN_YAW-yaw))*Math.min(1,dt*3);pitch+=(-0.06-pitch)*Math.min(1,dt*3);
  if(L>st){moveBy(tx/L*st,tz/L*st,true);bob+=dt*1.2*5.5}else{pos.x=IN_B[0];pos.z=-IN_B[1];fase='deur';$('intro').hidden=false}}
 // zwaartekracht
 {const g=floorAt(pos.x,pos.z,feet-3,feet+0.05);if(g>-1e8&&g<feet-0.01){vy-=9.8*dt;feet=Math.max(g,feet+vy*dt)}else{vy=0;if(g>-1e8)feet=g}}
 doorObjs.forEach(m=>{const d=m.userData.door;if(d.cur!==d.target){const st=(d.schuif?0.9:2.2)*dt,df=d.target-d.cur;d.cur=Math.abs(df)<st?d.target:d.cur+Math.sign(df)*st;zetDeur(d);updDoor(d)}});
 if(jumpT>=0){jumpT+=dt;if(jumpT>JD)jumpT=-1}{const j=jumpH();if(jumpT>=0){R=0.07;STEP=STEP0+0.15;PROBES=PROBES0.map(y=>y+j*2)}else{R=R0;STEP=STEP0;PROBES=PROBES0}}
 camF=Math.abs(feet-camF)>0.8?feet:camF+(feet-camF)*Math.min(1,dt*9);cam.position.set(pos.x,camF+EYE+jumpH()+Math.sin(bob)*0.01,pos.z);cam.rotation.set(pitch,yaw,0);
 // schaduwlampen naar de dichtstbijzijnde lampen (zelfde verdieping eerst)
 const fl=feet>1.6?1:0;
 if(frameN++%8==0){const cp=cam.position;
  const vis=order.filter(i=>Math.abs(LAMPS[i].y-cp.y)<3&&cp.distanceTo(LAMPS[i])<15).sort((a,b)=>cp.distanceToSquared(LAMPS[a])-cp.distanceToSquared(LAMPS[b])).filter(i=>canSee(LAMPS[i]));
  const near=order.filter(i=>Math.abs(LAMPS[i].y-cp.y)<3).sort((a,b)=>cp.distanceToSquared(LAMPS[a])-cp.distanceToSquared(LAMPS[b]));
  const tnow=performance.now();vis.forEach(i=>ZIEN.set(i,tnow));
  const zicht=near.filter(i=>tnow-(ZIEN.get(i)||-1e9)<900&&cp.distanceTo(LAMPS[i])<15);   // een lamp die net achter een deurpost verdwijnt telt nog even mee
  const rang=[...zicht,...near.filter(i=>!zicht.includes(i))];lit=rang.slice(0,3);
  // hysterese: een lamp die al brandt blijft branden zolang hij in de top 9 staat; zo wisselt het licht niet bij elke stap
  const top9=rang.slice(0,9),nw=WENS.filter(i=>top9.includes(i));for(const i of rang){if(nw.length>=6)break;if(!nw.includes(i))nw.push(i)}
  nw.sort((a,b)=>rang.indexOf(a)-rang.indexOf(b));WENS=nw;
  const cur=SLOT[0].lamp,d0=WENS.length?cp.distanceTo(LAMPS[WENS[0]]):0;
  SCHADUW=(cur>=0&&zicht.includes(cur)&&cp.distanceTo(LAMPS[cur])<d0*1.6+0.8)?cur:WENS[0]}
 {const st=Math.min(1,dt*1.2),naar=(s,t)=>{s.w+=Math.max(-st,Math.min(st,t-s.w))};const S=SLOT[0];
  if(S.lamp===SCHADUW)naar(S,1);else{naar(S,0);if(S.w<=0)S.lamp=SCHADUW===undefined?-1:SCHADUW}
  for(const s of SLOT.slice(1)){if(s.lamp>=0&&WENS.includes(s.lamp))naar(s,1-(S.lamp===s.lamp?S.w:0));else{naar(s,0);if(s.w<=0)s.lamp=-1}}
  for(const L of WENS){if(L===S.lamp&&S.w>=0.999)continue;if(!SLOT.slice(1).some(s=>s.lamp===L)){const f=SLOT.slice(1).find(s=>s.lamp<0);if(f){f.lamp=L;f.w=0}}}
  for(const s of SLOT){const p=LAMPS[s.lamp];if(!p||s.w<=0){s.l.intensity=0;continue}const o=s.lamp>=NIN,k=LSC[s.lamp]||1;
   s.l.distance=o?7:k<1?2.2:k>1?6:5.2;s.l.position.set(p.x,p.y-0.12,p.z);s.l.intensity=(o?1.5:1)*k*0.8*s.w}}
 if(pulsM){const p=0.5+0.5*Math.sin(time*3.2);pulsM.material.color.setScalar(0.22+0.78*p);pulsL.intensity=1.4*p}
 if(performance.now()>msgT)$('where').textContent=fl?'boven':'beneden';
 if(mapOn)drawMap(fl,pos.x,-pos.z,yaw);
 renderer.shadowMap.needsUpdate=true;
 renderer.setRenderTarget(rtC);renderer.render(scene,cam);
 glasMesh.visible=false;scene.overrideMaterial=normMat;renderer.setRenderTarget(rtN);renderer.render(scene,cam);scene.overrideMaterial=null;glasMesh.visible=true;
 post.uniforms.invProj.value.copy(cam.projectionMatrixInverse);post.uniforms.camRot.value.setFromMatrix4(cam.matrixWorld);
 renderer.setRenderTarget(null);renderer.render(pScene,pCam);}
$('load').remove();$('start').hidden=false;
if(at){active=true;fase='spel';document.body.classList.remove('intro');$('start').hidden=true;window.__dbg={canSee,WEGVLAK,lit:()=>lit,POOL,LAMPS,DEUREN,deurKlik,pos,moveBy,pushOut,set feetV(v){feet=v},get feet(){return feet},set yaw(v){yaw=v},keys,near,floorAt,tris}}
requestAnimationFrame(frame);
}
