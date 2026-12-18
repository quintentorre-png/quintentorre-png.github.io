import sys,re
src=open(sys.argv[1],encoding='utf-8').read()
src=re.sub(r'\n<meta name="claude:search"[^>]*>','',src)   # de 3D-versie zet hieronder een eigen beschrijving
def rep(a,b,n=1):
    global src
    c=src.count(a)
    assert c==n,(a[:60],c)
    src=src.replace(a,b)
# 1. per-oog ditherverschuiving
rep('uniform mat4 invProj;uniform mat3 camRot;varying vec2 v;','uniform mat4 invProj;uniform mat3 camRot;uniform vec2 boff;varying vec2 v;')
rep('float on=step(b8(gl_FragCoord.xy)+.001,l);','float on=step(b8(gl_FragCoord.xy+boff)+.001,l);')
rep('invProj:{value:new THREE.Matrix4()},camRot:{value:new THREE.Matrix3()}}','invProj:{value:new THREE.Matrix4()},camRot:{value:new THREE.Matrix3()},boff:{value:new THREE.Vector2()}}')
# 2. anaglyph-blok na de postscene
ANA=r'''
/* ---------- 3D-BRIL (anaglyph): links rood, rechts cyaan ---------- */
const rtE=[mk(false),mk(false)];
const stereo=new THREE.StereoCamera();
const qs=new URLSearchParams(location.search);
const ANA={sep:+(qs.get('sep')||0.26),sluier:+(qs.get('sluier')??0),focus:+(qs.get('focus')||1.4),swap:qs.has('swap')};
const comb=new THREE.ShaderMaterial({uniforms:{tL:{value:rtE[0].texture},tR:{value:rtE[1].texture},sw:{value:0},res:{value:new THREE.Vector2(1,1)},rot:{value:new THREE.Vector2()},dens:{value:0.11},D:{value:13},view:{value:+(qs.get('view')||0)}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D tL,tR;uniform float sw,view,dens,D;uniform vec2 res,rot;varying vec2 v;
 float h(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);}
 // sluier: korte nepstreepjes die met de wereld meedraaien en voor elk oog verschoven staan
 // met bril zweven ze als stof vlak voor je, zonder bril lopen ze door de echte lijnen heen
 float sl(vec2 p){vec2 c=floor(p/7.);if(h(c)>dens)return 0.;vec2 f=p-c*7.;float k=h(c+3.1),o=floor(h(c+7.7)*5.);
  return k<.5?(abs(f.y-o-1.)<.5&&f.x>=1.&&f.x<6.?1.:0.):(abs(f.x-o-1.)<.5&&f.y>=1.&&f.y<6.?1.:0.);}
 void main(){float a=texture2D(tL,v).r,b=texture2D(tR,v).r;
  vec2 p=floor(v*res)+rot;
  a=abs(a-sl(p+vec2(D*.5,0.)));b=abs(b-sl(p-vec2(D*.5,0.)));
  if(sw>.5){float t=a;a=b;b=t;}
  vec3 c=vec3(a,b,b);
  if(view>.5&&view<1.5)c=vec3(c.r);else if(view>1.5)c=vec3(c.g);
  gl_FragColor=vec4(c,1.);}`,depthTest:false,depthWrite:false});
const cScene=new THREE.Scene();cScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),comb));

/* ---------- geheime tekst op de tv (woonkamer) ----------
   Beide ogen zien dezelfde tekst, maar voor elk oog een stuk verschoven (DX punten).
   Met bril smelten de twee tot 1 scherpe tekst die voor het scherm zweeft.
   Zonder bril zie je een rode en een cyaan kopie door elkaar, in ruis: onleesbaar.
   Tekst aanpassen: TVTEKST hieronder, of ?tv=... in de link. */
const TVTEKST=qs.get('tv')||'E=mc²';
/* Camouflage: rond de echte tekst liggen lokletters en streepjes in hetzelfde lettertype, elk op een eigen willekeurige diepte.
   Elk oog ziet een warboel van letters. Met bril staat alleen de echte tekst op 1 diepte (voor het scherm) en springt eruit. */
{const W=160,H=84,DX=+(qs.get('tvdx')||18),NL=+(qs.get('tvlok')||15),RU=+(qs.get('tvruis')||0.06);
 const FONT=fs=>'900 '+fs+'px Arial,Helvetica,sans-serif';
 const cL=document.createElement('canvas'),cR=document.createElement('canvas');[cL,cR].forEach(c=>{c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,W,H);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle'});
 const gL=cL.getContext('2d'),gR=cR.getContext('2d');
 let fs=52;gL.font=FONT(fs);while(gL.measureText(TVTEKST).width>W-10-DX&&fs>8){fs--;gL.font=FONT(fs)}
 const r=rnd(777),LET='E=mc²abxyz+−7π∑√0123AQ';
 // lokletters: losse tekens, dezelfde grootte, met een eigen verschuiving tussen de ogen die ver van die van de echte tekst ligt
 for(let k=0;k<NL;k++){const ch=LET[Math.floor(r()*LET.length)],x=r()*W,mid=k%3==0,y=mid?H/2+2+(r()-.5)*fs*0.5:r()*H,f=fs*(mid?0.85+r()*0.25:0.7+r()*0.45);
  let d;do{d=-16+r()*28}while(Math.abs(d-DX)<9);
  for(const [g,sg] of [[gL,.5],[gR,-.5]]){g.font=FONT(Math.round(f));g.save();g.translate(x+sg*d,y);g.rotate((r()-.5)*0.0);g.fillText(ch,0,0);g.restore()}}
 for(const [g,sg] of [[gL,.5],[gR,-.5]]){g.font=FONT(fs);g.fillText(TVTEKST,W/2+sg*DX,H/2+2)}
 const hs=(x,y,k)=>{let h=Math.imul(x+1,0x9E3779B1)^Math.imul(y+7,0x85EBCA77)^Math.imul(k,0x27D4EB2F);h^=h>>>15;h=Math.imul(h,0x2C1B3C6D);h^=h>>>12;return (h>>>0)/4294967296};
 const tex=(c,k)=>{const g=c.getContext('2d'),o=g.getImageData(0,0,W,H);
  for(let i=0;i<W*H;i++){const x=i%W,y=(i/W)|0,on=o.data[i*4]>110?hs(x,y,k)<.96:hs(x,y,k+1)<RU,v=on?255:0;o.data[i*4]=o.data[i*4+1]=o.data[i*4+2]=v}
  g.putImageData(o,0,0);const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;return t};
 [[tex(cL,1),1],[tex(cR,3),2]].forEach(([t,lay])=>{const me=new THREE.Mesh(new THREE.PlaneGeometry(0.76,0.40),new THREE.MeshBasicMaterial({map:t}));
  me.position.set(4.792,0.92,-9.02);me.rotation.y=-Math.PI/2;me.layers.set(lay);scene.add(me)})}
const BOFF=[new THREE.Vector2(0,0),new THREE.Vector2(3,5)];
function anaRender(){
 cam.updateMatrixWorld();cam.focus=ANA.focus;stereo.eyeSep=ANA.sep;stereo.update(cam);
 post.uniforms.c0.value.setRGB(0,0,0);post.uniforms.c1.value.setRGB(1,1,1);
 [stereo.cameraL,stereo.cameraR].forEach((ce,i)=>{
  renderer.setRenderTarget(rtC);renderer.render(scene,ce);
  glasMesh.visible=false;scene.overrideMaterial=normMat;renderer.setRenderTarget(rtN);renderer.render(scene,ce);scene.overrideMaterial=null;glasMesh.visible=true;
  post.uniforms.invProj.value.copy(ce.projectionMatrix).invert();post.uniforms.camRot.value.setFromMatrix4(ce.matrixWorld);
  post.uniforms.boff.value.copy(BOFF[i]);
  renderer.setRenderTarget(rtE[i]);renderer.render(pScene,pCam)});
 comb.uniforms.sw.value=ANA.swap?1:0;comb.uniforms.res.value.copy(post.uniforms.res.value);comb.uniforms.dens.value=ANA.sluier;
 comb.uniforms.rot.value.set(Math.round(-yaw*post.uniforms.ppr.value),Math.round(pitch*post.uniforms.ppr.value));
 renderer.setRenderTarget(null);renderer.render(cScene,pCam)}
// geheime tekst: echte tekst alleen in rood (zichtbaar door het rode glas), lokwoorden en ruis in cyaan
const LOK=['zolder','kelder','schuur','badkamer','boven','beneden','tuin','gang','keuken','wc','zolder','balkon'];
function rnd(s){return()=>{s=(s*16807)%2147483647;return s/2147483647}}
function geheimTekst(cv,tekst,seed){
 const w=cv.width,h=cv.height,g=cv.getContext('2d'),r=rnd(seed||7);
 const A=document.createElement('canvas');A.width=w;A.height=h;const a=A.getContext('2d');
 const B=document.createElement('canvas');B.width=w;B.height=h;const b=B.getContext('2d');
 a.fillStyle='#000';a.fillRect(0,0,w,h);a.fillStyle='#fff';a.font='italic '+Math.round(h*.62)+'px "IM Fell English",Georgia,serif';a.textBaseline='middle';a.fillText(tekst,6,h*.52);
 b.fillStyle='#000';b.fillRect(0,0,w,h);b.fillStyle='#fff';b.font=a.font;b.textBaseline='middle';
 for(let k=0;k<3;k++){b.globalAlpha=.75+r()*.25;b.fillText(LOK[Math.floor(r()*LOK.length)],2+r()*30,h*(.3+.45*r()))}
 const da=a.getImageData(0,0,w,h).data,db=b.getImageData(0,0,w,h).data,o=g.createImageData(w,h),d=o.data;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,cel=((x>>1)*73856093^(y>>1)*19349663^seed*83492791)>>>0;
  const n=(cel%100)<34?200+(cel%55):0;
  d[i]=da[i];const c=Math.max(db[i],n);d[i+1]=c;d[i+2]=c;d[i+3]=255}
 g.putImageData(o,0,0)}
function geheimMap(fl){const g=mapC.getContext('2d'),o=g.getImageData(0,0,340,340),d=o.data;
 // lokkaart: de andere verdieping, alleen in cyaan
 const L=document.createElement('canvas');L.width=L.height=340;const l=L.getContext('2d');l.fillStyle='#000';l.fillRect(0,0,340,340);
 l.strokeStyle='#fff';l.lineWidth=1.4;l.beginPath();const s=SECT[fl?'1.0':'3.7'];for(let i=0;i<s.length;i+=4){l.moveTo(mx(s[i])+9,my(s[i+1])-7);l.lineTo(mx(s[i+2])+9,my(s[i+3])-7)}l.stroke();
 l.fillStyle='#fff';l.font=mg.font;l.fillText(fl?'beneden':'boven',14,20);
 const q=l.getImageData(0,0,340,340).data;
 for(let y=0;y<340;y++)for(let x=0;x<340;x++){const i=(y*340+x)*4,v=Math.max(d[i],d[i+1],d[i+2]);
  const cel=((x>>2)*73856093^(y>>2)*19349663)>>>0;const n=(cel%100)<16?170:0;
  d[i]=v>128?255:0;const c=Math.max(q[i]>100?255:0,n);d[i+1]=c;d[i+2]=c}
 g.putImageData(o,0,0)}
'''
rep('pScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),post));','pScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),post));'+ANA)
# 2b. tekst boven de tv (accentkleur c2): alleen in het linkeroog = rood in beeld
src=src.replace('post.uniforms.boff.value.copy(BOFF[i]);','post.uniforms.boff.value.copy(BOFF[i]);post.uniforms.c2.value.setScalar(i?0:1);')
# 3. resize
rep('rtC.setSize(w,h);rtN.setSize(w,h);','rtC.setSize(w,h);rtN.setSize(w,h);rtE[0].setSize(w,h);rtE[1].setSize(w,h);')
# 4. render
rep(''' renderer.setRenderTarget(rtC);renderer.render(scene,cam);
 glasMesh.visible=false;scene.overrideMaterial=normMat;renderer.setRenderTarget(rtN);renderer.render(scene,cam);scene.overrideMaterial=null;glasMesh.visible=true;
 post.uniforms.invProj.value.copy(cam.projectionMatrixInverse);post.uniforms.camRot.value.setFromMatrix4(cam.matrixWorld);
 renderer.setRenderTarget(null);renderer.render(pScene,pCam);}''',''' anaRender();}''')
# 5. kaart
rep('if(mapOn)drawMap(fl,pos.x,-pos.z,yaw);','if(mapOn){drawMap(fl,pos.x,-pos.z,yaw);geheimMap(fl)}')
# 6. plaatsnaam via geheime tekst
rep('<div id="where"></div>','<div id="where" style="opacity:0"></div><canvas id="gwhere" width="260" height="34" style="position:fixed;left:8px;top:8px;pointer-events:none;image-rendering:pixelated"></canvas>')
rep("$('load').remove();","{let last='',sd=1;new MutationObserver(()=>{const t=$('where').textContent;if(t!==last){last=t;geheimTekst($('gwhere'),t,++sd)}}).observe($('where'),{childList:true,characterData:true,subtree:true})}\n$('load').remove();")
# 7. toetsen
rep("if(e.code=='KeyT')tuin();","if(e.code=='KeyT')tuin();if(e.code=='BracketRight')ANA.sep=Math.min(.5,ANA.sep+.02);if(e.code=='BracketLeft')ANA.sep=Math.max(.12,ANA.sep-.02);if(e.code=='KeyX')ANA.swap=!ANA.swap;")
# 8. teksten
rep('<title>Hofgeist: het huis</title>','<title>Hofgeist: het huis (3D-bril)</title>\n<meta name="claude:search" content="Een inloopbaar huis in 1-bit stijl, als rood-cyaan anaglyph voor een 3D-bril. Zonder bril zie je alles dubbel in rood en cyaan, met bril is het beeld helder en diep. Plattegrond en plaatsnaam zijn alleen goed leesbaar door het rode glas.">')
# (startkaart met uitleg is weg sinds de intro van 17-12; de toetsen [ ] en X staan in de toetsenregel)
rep('Shift door muren · T tuin','Shift door muren · [ ] 3D · X ogen wisselen · T tuin')
open(sys.argv[2],'w',encoding='utf-8').write(src)
print('ok',len(src))
