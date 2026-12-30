// m_boxes.js — edificações do Kartódromo Municipal de Várzea Grande (galpão, cobertura, boxes, anexos, torre, pódio, mobiliário).
// Script clássico; usa só window.PK. Substitui os grupos antigos 'boxes' e 'carros'.
// Rodada 4: UMA versão para os 4 níveis (a antiga versão cheia saiu): tudo fundido em 3 malhas (fixo, telhas e detalhes de perto), material
// Lambert único com atlas. O nível só decide se os detalhes aparecem e a nitidez do atlas (1024 px em 0/1, 1536 px em 2/3).
// Posições, tamanhos e cores de telhado: ref/mapa.json (levantamento da foto aérea). Fachadas, alturas, interiores,
// cores de parede, letreiros, torre, pódio e mobiliário são ESTIMADOS (kartódromo municipal brasileiro típico).
if(window.PK)PK.espera=(async function(){'use strict'; // montado em fatias (o carregador espera PK.espera antes do próximo módulo)
const PK=window.PK;if(!PK||PK.boxes)return;const resp=PK.respira||(()=>0);
const {T3,V}=PK,PI=Math.PI;
// ---------- eixo do conjunto (levantamento): origem = canto noroeste do galpão; s = ENE; d = rumo à pista ----------
const OX=-51.5,OZ=24.5,DL=Math.hypot(.947,.322),DX=.947/DL,DZ=-.322/DL,LEN=86;
PK.B0.set(OX,0,OZ);PK.BD.set(DX*LEN,0,DZ*LEN);PK.BLD[0][0]=OX;PK.BLD[0][1]=OZ;PK.BLD[1][0]=OX+DX*LEN;PK.BLD[1][1]=OZ+DZ*LEN;PK.BL=LEN;
PK.off('boxes');PK.off('carros');
const G=PK.grp('boxes');
let sd=7;const rnd=()=>{const p=sd*16807;sd=p-Math.floor(p/2147483647)*2147483647;return sd/2147483647},rr=(a,b)=>a+rnd()*(b-a);

// ---------- tudo o que é estático vira poucas malhas com UM material (Lambert, 1 atlas, cor por vértice) e com triângulos que ninguém vê já
// descartados. PK.leve é usado também pelo m_entorno.js.
const LV=PK.leve=(()=>{const AT=1024,FT=[];let ES=(PK.qual?PK.qual.n:2)>1?1.5:1;const c=document.createElement('canvas');c.width=c.height=AT*ES;const x=c.getContext('2d'),fundo=()=>{x.setTransform(ES,0,0,ES,0,0);x.fillStyle='#fff';x.fillRect(0,0,AT,AT)};fundo();
 const t=PK.tex(c);t.anisotropy=4;const BU=(AT-12)/AT,BW=12/AT,CE={},U={uNt:{value:0}}; // (BU,BW) = canto branco; uNt = noite
 // céu: com o shader leve do m_luz.js usa o harmônico dele; sem ele, reforça a luz do hemisfério (o Lambert não lê o mapa de reflexo)
 const amb=k=>`#ifdef LVE\nirradiance+=lvIrr(lvN)*${k.toFixed(2)};\n#else\nirradiance*=${(1+k*2.6).toFixed(2)};\n#endif\n#include <lights_fragment_end>`;
 // cor do vértice: raiz da cor linear em 8 bits (rgb) e quanto acende à noite (a)
 const mat=o=>{const m=new T3.MeshLambertMaterial({map:t,vertexColors:true,...o});m.onBeforeCompile=s=>{s.uniforms.uNt=U.uNt;s.fragmentShader='uniform float uNt;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=vColor.rgb*vColor.rgb;')
  .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor.a*uNt*vec3(3.2,2.2,1.13)*diffuseColor.rgb;').replace('#include <lights_fragment_end>',amb(.42))};m.customProgramCacheKey=()=>'leve_fixo';return m};
 const i8=v=>v<-1?-127:v>1?127:v*127;
 const balde=()=>({p:[],n:[],u:[],c:[]}),VAZ=[BU,BW,BU,BW,BU,BW];
 // um triângulo: P e N com 9 números, UV com 6 (ou null = branco), cor linear por vértice (9) e brilho noturno
 const tri=(b,P,N,UV,C,e=0)=>{const ax=P[3]-P[0],ay=P[4]-P[1],az=P[5]-P[2],bx=P[6]-P[0],by=P[7]-P[1],bz=P[8]-P[2],nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,inv=nx*(N[0]+N[3]+N[6])+ny*(N[1]+N[4]+N[7])+nz*(N[2]+N[5]+N[8])<0;UV=UV||VAZ;
  for(let q=0;q<3;q++){const i=inv&&q?3-q:q;b.p.push(P[i*3],P[i*3+1],P[i*3+2]);b.n.push(i8(N[i*3]),i8(N[i*3+1]),i8(N[i*3+2]),0);b.u.push(UV[i*2]*65535,UV[i*2+1]*65535);b.c.push(Math.sqrt(C[i*3])*255,Math.sqrt(C[i*3+1])*255,Math.sqrt(C[i*3+2])*255,e*255)}};
 const malha=(b,m,nome,pai,sombra=true,uvM=false)=>{const g=new T3.BufferGeometry(),A=(n,a,k,z)=>g.setAttribute(n,new T3.BufferAttribute(a,k,z));A('position',new Float32Array(b.p),3);A('normal',new Int8Array(b.n),4,true);uvM?A('uv',new Float32Array(b.u).map(v=>v/65535),2):A('uv',new Uint16Array(b.u),2,true);A('color',new Uint8ClampedArray(b.c),4,true);g.attributes.color.array=new Uint8Array(g.attributes.color.array.buffer);
  g.computeBoundingSphere();const o=new T3.Mesh(g,m);o.name=nome;o.castShadow=sombra;o.receiveShadow=true;pai.add(o);b.p=b.n=b.u=b.c=null;return o};
 // junta vértices numa grade de q metros (karts e pessoas parados: de longe bastam poucas centenas de triângulos)
 const grade=(P,N,C,I,q)=>{const K=new Map(),A=[],id=new Int32Array(P.length/3);for(let i=0;i<id.length;i++){const k=Math.round(P[i*3]/q)*4e6+Math.round(P[i*3+1]/q)*2e3+Math.round(P[i*3+2]/q);let j=K.get(k);if(j===undefined){K.set(k,j=A.length);A.push([0,0,0,0,0,0,0,0,0,0])}const a=A[j];for(let d=0;d<3;d++){a[d]+=P[i*3+d];a[3+d]+=N[i*3+d];a[6+d]+=C[i*3+d]}a[9]++;id[i]=j}
  for(const a of A){const w=a[9],l=Math.hypot(a[3],a[4],a[5])||1;for(let d=0;d<3;d++){a[d]/=w;a[3+d]/=l;a[6+d]/=w}}
  const V=new Set(),T=[];for(let i=0;i<I.length;i+=3){const a=id[I[i]],b=id[I[i+1]],c=id[I[i+2]];if(a===b||b===c||a===c)continue;const s=[a,b,c].sort((x,y)=>x-y),k=(s[0]*1e5+s[1])*1e5+s[2];if(V.has(k))continue;V.add(k);T.push([A[a],A[b],A[c]])}return T};
 return{tex:t,U,mat,amb,balde,tri,malha,grade,fixo:mat({}),
  celula:(n,X,Y,w,h,src)=>{const d=()=>{x.fillStyle='#fff';x.fillRect(X,Y,w,h);x.imageSmoothingQuality='high';x.drawImage(src,X,Y,w,h)};d();const i=FT.findIndex(f=>f.n===n);d.n=n;i<0?FT.push(d):FT[i]=d;CE[n]=[X+1,Y+1,w-2,h-2];t.needsUpdate=true},
  // nitidez do atlas: refaz a tela no novo tamanho a partir das células guardadas
  escala:e=>{if(e===ES)return;ES=e;t.dispose();c.width=c.height=AT*ES;fundo();FT.forEach(d=>d());t.needsUpdate=true},
  uv:(n,u,v)=>{const q=CE[n];return[(q[0]+u*q[2])/AT,1-(q[1]+(1-v)*q[3])/AT]}}})();
const LB=LV.balde(),LD=LV.balde(),LT=LV.balde();let DET=0; // fixo, detalhes (nível 1 em diante, de perto), telhas
const TERRA_L=[.34,.165,.09];
function levar(name,T,n){let a=[1e9,1e9,1e9],z=[-1e9,-1e9,-1e9];for(let i=0;i<n*3;i+=3)for(let d=0;d<3;d++){a[d]=Math.min(a[d],T.p[i+d]);z[d]=Math.max(z[d],T.p[i+d])}
 if(name==='tela'||(name==='cor'||name==='k')&&Math.max(z[0]-a[0],z[1]-a[1],z[2]-a[2])<.3)return;
 const at=name==='atl'||name==='jan',e=name==='lum'?1:name==='jan'?.27:0,b=name==='tel'?LT:DET?LD:LB;
 for(let i=0;i<n;i+=3){const P=T.p.slice(i*3,i*3+9),N=T.n.slice(i*3,i*3+9),C=T.c.slice(i*3,i*3+9),ax=P[3]-P[0],ay=P[4]-P[1],az=P[5]-P[2],bx=P[6]-P[0],by=P[7]-P[1],bz=P[8]-P[2],ar=Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)/2;
  if(!at&&ar<.012)continue; // topo e fundo de barra fina
  if(!at&&name!=='tel'&&N[1]<-.7&&Math.max(P[1],P[4],P[7])<2.4)continue; // virado para baixo, perto do chão
  
  if(name==='par')for(let q=0;q<3;q++){const y=P[q*3+1],k=y<.3?.42:y<1.05?.06:0;for(let d=0;d<3;d++)C[q*3+d]=C[q*3+d]*.9*(1-k)+TERRA_L[d]*k}
  if(name==='chao')for(let q=0;q<9;q+=3){C[q]=.56;C[q+1]=.53;C[q+2]=.47}
  let U=null;if(at||name==='tel'){U=T.u.slice(i*2,i*2+6);if(at)for(let q=1;q<6;q+=2)U[q]=.5+U[q]*.5}
  LV.tri(b,P,N,U,C,e);if(name==='atl'&&n>6)LV.tri(b,P,N.map(v=>-v),U,C,e)}} // bandeira: frente e verso
// ---------- construtor ----------
const det=fn=>{const o=DET;DET=1;fn();DET=o}; // o que for criado aqui dentro só aparece de perto e a partir da qualidade Média
const nivel=()=>PK.qual?PK.qual.n:2;
const M=(x=0,y=0,z=0,ry=0,rx=0,rz=0)=>new T3.Matrix4().compose(V(x,y,z),new T3.Quaternion().setFromEuler(new T3.Euler(rx,ry,rz,'YXZ')),V(1,1,1));
const FM=M(OX,0,OZ,Math.atan2(-DZ,DX));           // quadro principal: x = s, z = d
let F=FM;const inF=(m,fn)=>{const o=F;F=o.clone().multiply(m);fn();F=o};
const _c=new T3.Color(),_p=V(),_n=V(),_m3=new T3.Matrix3(),_r3=new T3.Matrix3();
// uv: nada = metros no quadro local (triplanar); [u0,v0,u1,v1] = recorte do atlas
function put(name,geo,m,col,uv,gl){const T={p:[],n:[],u:[],c:[]};emite(T,gl||geo,m,col,uv);levar(name,T,T.p.length/3);geo.dispose();gl&&gl.dispose()}
function emite(b,geo,m,col,uv){const g=geo.index?geo.toNonIndexed():geo,P=g.attributes.position,Nn=g.attributes.normal,U=g.attributes.uv;
 _m3.getNormalMatrix(m);_r3.setFromMatrix4(F);_c.set(col||'#fff');
 for(let i=0;i<P.count;i++){_p.fromBufferAttribute(P,i).applyMatrix4(m);_n.fromBufferAttribute(Nn,i).applyMatrix3(_m3).normalize();
  let u,v;if(uv){u=uv[0]+(uv[2]-uv[0])*U.getX(i);v=uv[1]+(uv[3]-uv[1])*U.getY(i)}else{const ax=Math.abs(_n.x),ay=Math.abs(_n.y),az=Math.abs(_n.z);if(ay>.7){u=_p.x;v=_p.z}else if(ax>az){u=_p.z;v=_p.y}else{u=_p.x;v=_p.y}}
  _p.applyMatrix4(F);_n.applyMatrix3(_r3);b.p.push(_p.x,_p.y,_p.z);b.n.push(_n.x,_n.y,_n.z);b.u.push(u,v);b.c.push(_c.r,_c.g,_c.b)}
 if(g!==geo)g.dispose()}
const bb=(n,x0,x1,y0,y1,z0,z1,col)=>put(n,new T3.BoxGeometry(x1-x0,y1-y0,z1-z0),M((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),col);
const bx=(n,w,h,d,x,y,z,col,ry=0,rx=0,rz=0)=>put(n,new T3.BoxGeometry(w,h,d),M(x,y,z,ry,rx,rz),col);
const cy=(n,r,h,x,y,z,col,seg=8,rx=0,rz=0,r2)=>put(n,new T3.CylinderGeometry(r2==null?r:r2,r,h,seg),M(x,y,z,0,rx,rz),col,null,new T3.CylinderGeometry(r2==null?r:r2,r,h,r<.05?3:r<.12?5:Math.min(seg,8),1,r<.12));
// placa inclinada entre (zA,yA) e (zB,yB), de x0 a x1 (telhados, caibros)
const slab=(n,x0,x1,zA,yA,zB,yB,t,col)=>{const L=Math.hypot(zB-zA,yB-yA);put(n,new T3.BoxGeometry(x1-x0,t,L),M((x0+x1)/2,(yA+yB)/2,(zA+zB)/2,0,-Math.atan2(yB-yA,zB-zA)),col)};
// parede com barrado: caixa de 0 a 1 m na cor do barrado e o resto na cor da parede
const WALL='#e9e1cc',BARR='#3d6078',STEEL='#3c444c',GALV='#9aa0a4',CONC='#b7b1a4',WOOD='#9a7447';
const wall=(x0,x1,z0,z1,h,y0=0,cw=WALL)=>{const hb=Math.min(h,1);if(y0<1){bb('par',x0,x1,y0,hb,z0,z1,BARR);if(h>1)bb('par',x0,x1,1,h,z0,z1,cw)}else bb('par',x0,x1,y0,h,z0,z1,cw)};

// ---------- texturas em canvas ----------
const cvs=PK.cvs,FONT=PK.FONT;
// telha ondulada: 6 ondas por 1,06 m de chapa, emenda a cada 2,4 m, escorridos e manchas (a cor vem do vértice)
const roofC=cvs(512,512,(x,w,h)=>{for(let i=0;i<w;i++){const c=Math.cos(i/w*12*PI),v=Math.round(255*(.82+.18*c-(c<-.6?.07:0)));x.fillStyle=`rgb(${v},${v},${Math.round(v*.93)})`;x.fillRect(i,0,1,h)}
 for(let k=0;k<150;k++){x.fillStyle=`rgba(${rnd()<.45?'124,80,50':'62,58,52'},${rr(.03,.13)})`;const X=(Math.floor(rnd()*6)+.5)*w/6+rr(-14,14),L=rr(60,460);x.fillRect(X,rnd()*h,rr(2,14),L)} // sujeira escorre pelo canal da onda
 for(let k=0;k<60;k++){const X=rnd()*w,Y=rnd()*h,r=rr(10,70),g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,`rgba(${rnd()<.5?'92,84,74':'150,96,60'},${rr(.07,.2)})`);g.addColorStop(1,'rgba(90,80,70,0)');x.fillStyle=g;x.fillRect(X-r,Y-r,2*r,2*r)}
 const g=x.createLinearGradient(0,0,0,70);g.addColorStop(0,'rgba(58,46,36,.42)');g.addColorStop(.12,'rgba(84,62,46,.26)');g.addColorStop(1,'rgba(90,70,54,0)');x.fillStyle=g;x.fillRect(0,0,w,70);
 x.fillStyle='rgba(24,20,18,.75)';x.fillRect(0,0,w,4);x.fillStyle='rgba(255,255,255,.3)';x.fillRect(0,h-6,w,4);
 for(let i=0;i<6;i++)for(const Y of[22,h*.5]){const X=i*w/6;x.fillStyle='rgba(120,70,40,.5)';x.fillRect(X-1,Y,4,rr(14,40));x.fillStyle='#4a453f';x.beginPath();x.arc(X+1,Y,4,0,7);x.fill()}});
const roofT=PK.tex(roofC,true);roofT.repeat.set(1/1.06,1/2.4);

await resp();
// atlas: letreiros, números, portões, portas, janelas (2048 x 1024: tudo que tem letra ou esquadria num só material)
const AW=2048,AH=1024,AT={};
const atlasC=document.createElement('canvas');atlasC.width=AW;atlasC.height=AH;
function drawAtlas(){const x=atlasC.getContext('2d');x.clearRect(0,0,AW,AH);x.fillStyle='#fff';x.fillRect(0,0,AW,AH);
 const R=(k,X,Y,w,h,fn)=>{AT[k]=[(X+2)/AW,1-(Y+h-2)/AH,(X+w-2)/AW,1-(Y+2)/AH];x.save();x.beginPath();x.rect(X,Y,w,h);x.clip();x.translate(X,Y);fn(w,h);x.restore()};
 const tx=(t,w,h,fg,k=.62,yy=.54,wt=800,mw=.92)=>{x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';x.font=`${wt} ${h*k}px ${FONT}`;x.fillText(t,w/2,h*yy,w*mw)};
 const pl=(k,X,Y,w,h,t,bg,fg,brd)=>R(k,X,Y,w,h,(w,h)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);if(brd){x.strokeStyle=brd;x.lineWidth=6;x.strokeRect(5,5,w-10,h-10)}tx(t,w,h,fg)});
 const grime=(w,h,a=.1,n=30)=>{for(let i=0;i<n;i++){x.fillStyle=`rgba(90,70,50,${rnd()*a})`;x.fillRect(rnd()*w,rnd()*h,rr(2,8),rr(10,h*.5))}};
 R('big',0,0,2048,128,(w,h)=>{x.fillStyle='#1d4d73';x.fillRect(0,0,w,h);x.fillStyle='#f4c21f';x.fillRect(0,0,w,8);x.fillRect(0,h-8,w,8);tx('KARTÓDROMO MUNICIPAL DE VÁRZEA GRANDE',w,h,'#fff',.66,.53);grime(w,h,.06)});
 R('camp',0,128,1024,128,(w,h)=>{x.fillStyle='#d1121b';x.fillRect(0,0,w,h);for(let i=0;i<16;i++)for(let j=0;j<2;j++){x.fillStyle=(i+j)%2?'#111':'#fff';x.fillRect(j*16,i*16,16,16);x.fillRect(w-32+j*16,i*16,16,16)}tx('CAMPEONATO DE KART 2027',w,h,'#fff',.6,.54,800,.86)});
 pl('vg',1024,128,768,128,'VÁRZEA GRANDE · MT','#14090a','#ffd61f');
 R('logo',1792,128,256,128,(w,h)=>{x.fillStyle='#f6f3ea';x.fillRect(0,0,w,h);x.fillStyle='#1d4d73';x.fillRect(0,0,w,10);x.fillRect(0,h-10,w,10);tx('KARTÓDROMO',w,h,'#1d4d73',.36,.38);tx('VÁRZEA GRANDE · MT',w,h,'#b3261e',.2,.72,700)});
 ['SECRETARIA','LANCHONETE','CRONOMETRAGEM','BANHEIROS','MASCULINO','FEMININO','OFICINA','DEPÓSITO'].forEach((t,i)=>pl('s'+i,i*256,256,256,64,t,'#1d4d73','#fff','#f4c21f'));
 ['DIREÇÃO DE PROVA','VESTIÁRIO','SAÍDA DOS BOXES','ENTRADA DOS BOXES','DEVAGAR · 10 km/h','USE CAPACETE'].forEach((t,i)=>pl('t'+i,i*256,320,256,64,t,i<2?'#1d4d73':'#ffd61f',i<2?'#fff':'#14090a',i<2?'#f4c21f':'#14090a'));
 ['07','12','23'].forEach((t,i)=>pl('k'+i,1536+i*64,320,64,64,t,'#ffd61f','#14090a'));
 R('ext',1728,320,64,64,(w,h)=>{x.fillStyle='#c81e1e';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.fillRect(26,14,12,38);x.fillRect(20,10,24,6);x.fillRect(36,8,14,4)});
 ['1','2','3'].forEach((t,i)=>pl('p'+i,1792+i*64,320,64,64,t,'#f6f3ea','#14090a'));
 for(let i=0;i<14;i++)R('b'+i,i*128,384,128,96,(w,h)=>{x.fillStyle='#14090a';x.fillRect(0,0,w,h);x.strokeStyle='#ffd61f';x.lineWidth=5;x.strokeRect(4,4,w-8,h-8);x.fillStyle='#ffd61f';x.textAlign='center';x.textBaseline='middle';x.font=`700 22px ${FONT}`;x.fillText('BOX',w/2,22);x.font=`800 62px ${FONT}`;x.fillText(String(i+1),w/2,62)});
 R('avis',1792,384,128,96,(w,h)=>{x.fillStyle='#6b4a2c';x.fillRect(0,0,w,h);x.fillStyle='#2f5d43';x.fillRect(6,6,w-12,h-12);for(let i=0;i<7;i++){x.fillStyle=['#fff','#fdf3c4','#e8f0ff'][i%3];x.fillRect(12+(i%4)*27+rr(-2,2),12+(i>>2)*40+rr(-2,3),22,30);x.fillStyle='rgba(0,0,0,.45)';for(let j=0;j<4;j++)x.fillRect(15+(i%4)*27,18+(i>>2)*40+j*6,16,1.5)}});
 R('ac',1920,384,128,96,(w,h)=>{x.fillStyle='#e9e9e6';x.fillRect(0,0,w,h);x.fillStyle='#9a9d9f';x.beginPath();x.arc(46,48,34,0,7);x.fill();x.strokeStyle='#d9dadb';x.lineWidth=2;for(let r=6;r<34;r+=6){x.beginPath();x.arc(46,48,r,0,7);x.stroke()}x.fillStyle='#c9cacb';for(let j=0;j<8;j++)x.fillRect(90,12+j*10,30,4);grime(w,h,.12,10)});
 const gate=(k,X,open)=>R(k,X,480,256,256,(w,h)=>{x.fillStyle='#8f969b';x.fillRect(0,0,w,h);for(let j=0;j<h;j+=10){const g=x.createLinearGradient(0,j,0,j+10);g.addColorStop(0,'#aab0b4');g.addColorStop(.6,'#8b9297');g.addColorStop(1,'#5c6267');x.fillStyle=g;x.fillRect(0,j,w,10)}
  grime(w,h,.14,40);if(open){const H=h*open;x.fillStyle='#17191c';x.fillRect(10,h-H,w-20,H);const g=x.createLinearGradient(0,h-H,0,h);g.addColorStop(0,'rgba(0,0,0,.7)');g.addColorStop(1,'rgba(70,64,58,.55)');x.fillStyle=g;x.fillRect(10,h-H,w-20,H);
   x.fillStyle='#2c2f33';x.fillRect(30,h-52,70,40);x.fillRect(150,h-70,60,60);x.fillStyle='#3a1a17';x.fillRect(112,h-30,30,22);x.fillStyle='#55595e';x.fillRect(10,h-H-8,w-20,8)}
  x.fillStyle='#4a5055';x.fillRect(0,0,10,h);x.fillRect(w-10,0,10,h);x.fillRect(0,0,w,14);const g=x.createLinearGradient(0,h,0,h-40);g.addColorStop(0,'rgba(150,66,34,.6)');g.addColorStop(1,'rgba(150,66,34,0)');x.fillStyle=g;x.fillRect(0,h-40,w,40)});
 gate('gf',0,0);gate('ga',256,.55);
 R('porta',512,480,128,256,(w,h)=>{x.fillStyle='#d8d8d4';x.fillRect(0,0,w,h);x.fillStyle='#f1f1ee';x.fillRect(8,8,w-16,h-8);x.strokeStyle='#b9b9b4';x.lineWidth=3;x.strokeRect(20,22,w-40,96);x.strokeRect(20,134,w-40,100);x.fillStyle='#5f6468';x.fillRect(w-30,128,14,6);x.fillRect(w-22,122,6,18);
  const g=x.createLinearGradient(0,h,0,h-46);g.addColorStop(0,'rgba(150,66,34,.55)');g.addColorStop(1,'rgba(150,66,34,0)');x.fillStyle=g;x.fillRect(0,h-46,w,46)});
 R('jan',640,480,256,192,(w,h)=>{x.fillStyle='#c9ccce';x.fillRect(0,0,w,h);const gl=(X,W2)=>{const g=x.createLinearGradient(X,0,X+W2,h);g.addColorStop(0,'#33506a');g.addColorStop(.5,'#6f93ad');g.addColorStop(.52,'#27405a');g.addColorStop(1,'#3d5d78');x.fillStyle=g;x.fillRect(X,10,W2,h-20)};gl(10,w/2-14);gl(w/2+4,w/2-14);
  x.strokeStyle='rgba(225,228,230,.85)';x.lineWidth=3;for(let i=1;i<6;i++){x.beginPath();x.moveTo(10,10+i*(h-20)/6);x.lineTo(w-10,10+i*(h-20)/6);x.stroke()}for(let i=1;i<8;i++){x.beginPath();x.moveTo(10+i*(w-20)/8,10);x.lineTo(10+i*(w-20)/8,h-10);x.stroke()}x.fillStyle='#e3e5e6';x.fillRect(w/2-5,0,10,h)});
 R('balc',896,480,384,192,(w,h)=>{x.fillStyle='#c9ccce';x.fillRect(0,0,w,h);const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#2a211b');g.addColorStop(1,'#4a3a2c');x.fillStyle=g;x.fillRect(10,10,w-20,h-20);
  for(let j=0;j<2;j++){x.fillStyle='#6d5a48';x.fillRect(10,58+j*52,w-20,5);for(let i=0;i<13;i++){x.fillStyle=['#c8372c','#e6c53a','#3f8f58','#e8e4da','#3667a8'][(i*3+j)%5];const hh=rr(16,34);x.fillRect(22+i*27,58+j*52-hh,rr(12,20),hh)}}
  x.fillStyle='#e8e4da';x.fillRect(250,118,90,56);x.fillStyle='#b9b4a8';x.fillRect(250,118,90,6);x.fillStyle='rgba(255,226,170,.16)';x.fillRect(10,10,w-20,h-20)});
 R('basc',640,672,192,64,(w,h)=>{x.fillStyle='#c9ccce';x.fillRect(0,0,w,h);for(let i=0;i<3;i++){const g=x.createLinearGradient(0,6,0,h-6);g.addColorStop(0,'#8fb0c4');g.addColorStop(1,'#48667e');x.fillStyle=g;x.fillRect(8+i*61,7,54,h-14)}});
 R('menu',832,672,128,64,(w,h)=>{x.fillStyle='#14090a';x.fillRect(0,0,w,h);tx('SALGADOS · SUCOS · ÁGUA',w,h,'#ffd61f',.24,.3,700);tx('PASTEL · ESPETINHO · CALDO',w,h,'#fff',.2,.68,600)});
 R('fundo',1280,480,512,256,(w,h)=>{x.fillStyle='#14090a';x.fillRect(0,0,w,h);for(let i=0;i<32;i++)for(let j=0;j<2;j++){x.fillStyle=(i+j)%2?'#14090a':'#fff';x.fillRect(i*16,j*16,16,16);x.fillRect(i*16,h-32+j*16,16,16)}
  x.fillStyle='#d1121b';x.fillRect(0,40,w,6);x.fillRect(0,h-46,w,6);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font=`800 74px ${FONT}`;x.fillText('CAMPEONATO DE KART',w/2,104,w*.9);x.fillStyle='#ffd61f';x.font=`800 54px ${FONT}`;x.fillText('TEMPORADA 2027',w/2,166,w*.9);x.fillStyle='#fff';x.font=`600 24px ${FONT}`;x.fillText('KARTÓDROMO MUNICIPAL DE VÁRZEA GRANDE',w/2,204,w*.9)});
 R('f0',0,736,144,96,(w,h)=>{for(let i=0;i<6;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#111':'#fff';x.fillRect(i*24,j*24,24,24)}});
 R('f1',144,736,144,96,(w,h)=>{x.fillStyle='#1f9b47';x.fillRect(0,0,w,h);x.fillStyle='#ffd61f';x.fillRect(0,h*.36,w,h*.28)});
 R('f2',288,736,144,96,(w,h)=>{x.fillStyle='#1d4d73';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.fillRect(0,h*.36,w,h*.28)});
 // painel de ferramentas, traçado da pista, regras e quadro de energia
 R('ferr',0,832,320,192,(w,h)=>{x.fillStyle='#b7a27c';x.fillRect(0,0,w,h);x.fillStyle='rgba(60,44,28,.55)';for(let i=8;i<w;i+=12)for(let j=8;j<h;j+=12)x.fillRect(i,j,2,2);x.strokeStyle='#5d4a30';x.lineWidth=6;x.strokeRect(3,3,w-6,h-6);x.lineCap='round';
  const T=(X,Y,L,c,cab)=>{x.fillStyle='rgba(0,0,0,.25)';x.fillRect(X+3,Y+4,7,L);x.fillStyle=c;x.fillRect(X,Y,7,L);if(cab){x.fillStyle=cab;x.fillRect(X-2,Y+L*.55,11,L*.45)}else{x.fillStyle=c;x.beginPath();x.arc(X+3.5,Y,8,0,7);x.arc(X+3.5,Y+L,8,0,7);x.fill();x.fillStyle='#b7a27c';x.beginPath();x.arc(X+3.5,Y-3,3.5,0,7);x.arc(X+3.5,Y+L+3,3.5,0,7);x.fill()}};
  for(let i=0;i<7;i++)T(24+i*19,34,46-i*3,'#8d9399');for(let i=0;i<6;i++)T(176+i*20,24,52-(i%3)*7,'#9aa0a5',['#c8372c','#e6b53a','#2f6fb0'][i%3]);
  x.strokeStyle='#6c7177';x.lineWidth=9;x.beginPath();x.arc(56,142,22,.4,5.6);x.stroke();x.fillStyle='#3a3d41';x.fillRect(100,118,12,54);x.fillStyle='#7d8389';x.fillRect(88,112,40,14);x.strokeStyle='#d9a521';x.lineWidth=6;x.beginPath();x.arc(180,144,24,0,7);x.stroke();x.beginPath();x.arc(180,144,17,0,7);x.stroke();x.fillStyle='#c8372c';x.fillRect(226,120,70,20);x.fillStyle='#22262b';x.fillRect(226,146,70,24)});
 R('trac',320,832,256,192,(w,h)=>{x.fillStyle='#f3f0e6';x.fillRect(0,0,w,h);x.fillStyle='#1d4d73';x.fillRect(0,0,w,30);tx('TRAÇADO DA PISTA',w,30,'#fff',.7);let a=1e9,b=-1e9,c=1e9,d=-1e9;PK.PT.forEach(p=>{a=Math.min(a,p[0]);b=Math.max(b,p[0]);c=Math.min(c,p[1]);d=Math.max(d,p[1])});const k=Math.min((w-24)/(b-a),(h-52)/(d-c));
  for(const[lw,cr] of[[7,'#26282b'],[1.2,'#fff']]){x.strokeStyle=cr;x.lineWidth=lw;x.lineJoin='round';x.beginPath();PK.PT.forEach((p,i)=>{const X=w/2+(p[0]-(a+b)/2)*k,Y=36+(h-42)/2+(p[1]-(c+d)/2)*k;i?x.lineTo(X,Y):x.moveTo(X,Y)});x.closePath();x.stroke()}});
 R('regr',576,832,128,192,(w,h)=>{x.fillStyle='#fdfbf2';x.fillRect(0,0,w,h);x.fillStyle='#d1121b';x.fillRect(0,0,w,34);tx('REGRAS',w,34,'#fff',.72);x.fillStyle='#33383d';for(let i=0;i<11;i++)x.fillRect(12,46+i*12,rr(60,100),3);x.fillStyle='#d1121b';for(let i=0;i<11;i+=3)x.fillRect(6,45+i*12,4,5)});
 R('quad',704,832,96,128,(w,h)=>{x.fillStyle='#8f959a';x.fillRect(0,0,w,h);x.strokeStyle='#666c71';x.lineWidth=4;x.strokeRect(6,6,w-12,h-12);x.fillStyle='#ffd61f';x.beginPath();x.moveTo(w/2,34);x.lineTo(w/2+20,70);x.lineTo(w/2-20,70);x.fill();x.fillStyle='#111';x.fillRect(w/2-2,46,4,13);x.fillRect(w/2-2,62,4,4);x.fillStyle='#50565b';x.fillRect(w-20,84,8,16)});
 R('larg',800,832,384,72,(w,h)=>{x.fillStyle='#14090a';x.fillRect(0,0,w,h);for(let i=0;i<4;i++)for(let j=0;j<6;j++){x.fillStyle=(i+j)%2?'#fff':'#14090a';x.fillRect(i*12,j*12,12,12);x.fillRect(w-48+i*12,j*12,12,12)}tx('LARGADA',w,h,'#ffd61f',.74,.55,800,.7)});
 R('chg',1184,832,384,72,(w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);for(let i=0;i<4;i++)for(let j=0;j<6;j++){x.fillStyle=(i+j)%2?'#111':'#fff';x.fillRect(i*12,j*12,12,12);x.fillRect(w-48+i*12,j*12,12,12)}tx('CHEGADA',w,h,'#d1121b',.74,.55,800,.7)});
 R('carr',800,904,160,120,(w,h)=>{x.fillStyle='#b3261e';x.fillRect(0,0,w,h);for(let i=0;i<5;i++){x.fillStyle='#8f1d17';x.fillRect(6,6+i*23,w-12,2);x.fillStyle='#d8dadc';x.fillRect(36,14+i*23,w-72,5)}});
 R('muro',432,736,1024,96,(w,h)=>{x.fillStyle='#e9e1cc';x.fillRect(0,0,w,h);tx('KARTÓDROMO MUNICIPAL',w,h,'#1d4d73',.7,.55,800,.96);grime(w,h,.12,60)});
}
drawAtlas();LV.celula('placas',0,0,1024,512,atlasC);
if(document.fonts&&document.fonts.load)document.fonts.load('800 40px "Saira Condensed"').then(f=>{if(f&&f.length){sd=7919;drawAtlas();LV.celula('placas',0,0,1024,512,atlasC);PK.redraw()}}).catch(()=>{});
await resp();
// quadro do atlas (plano virado para +z antes do giro ry)
const qd=(k,w,h,x,y,z,ry=0,col='#fff',n='atl',rx=0)=>put(n,new T3.PlaneGeometry(w,h),M(x,y,z,ry,rx),col,AT[k]);
const qx=(k,w,h,d,y,x,ry,col,n)=>qd(k,w,h,x,y,d,ry,col,n); // em parede leste/oeste: (posição em d, altura, x da face)
const E=PI/2,Wd=-PI/2,Nt=PI,O=.014; // giros: leste, oeste, norte; afastamento da parede

// ====================================================================================================
// 1) GALPÃO OESTE (levantamento: ~23 x 13 m, telha bege, ~5 m). Feito com 12 m de fundo para sobrar 1,5 m até a borda da pista.
// ====================================================================================================
const GS=23,GD=12,GH=4.4,GR=5.25;
wall(0,GS,0,.2,GH);wall(0,GS,GD-.2,GD,GH);wall(0,.2,.2,GD-.2,GH);wall(GS-.2,GS,.2,GD-.2,GH);
{const tri=new T3.Shape();tri.moveTo(0,0);tri.lineTo(GD,0);tri.lineTo(GD/2,GR-GH-.05);tri.closePath();
 for(const X of[.2,GS])put('par',new T3.ExtrudeGeometry(tri,{depth:.2,bevelEnabled:false}),M(X,GH,0,-E),WALL)}
const RB='#d6c7a6';
slab('tel',-.35,GS+.35,-.45,GH-.02,GD/2,GR+.04,.07,RB);slab('tel',-.35,GS+.35,GD/2,GR+.04,GD+.45,GH-.02,.07,RB);
bx('cor',GS+.8,.07,.55,GS/2,GR+.1,GD/2,'#b9ad94');                                             // cumeeira
for(const z of[-.5,GD+.5])bb('cor',-.35,GS+.35,GH-.2,GH-.06,z-.08,z+.08,GALV);               // calhas
for(const[X,Z] of[[.5,-.42],[GS-.5,-.42],[.5,GD+.42],[GS-.5,GD+.42]])bb('cor',X-.05,X+.05,0,GH-.2,Z-.05,Z+.05,GALV); // condutores
for(let k=0;k<=4;k++){const X=k*GS/4;bb('par',Math.max(0,X-.14),Math.min(GS,X+.14),0,GH,GD,GD+.08,WALL)} // pilastras da fachada sul
// fachada sul (para a pista): 3 portões de enrolar da garagem dos karts, secretaria e direção de prova
qd('gf',3.2,3.2,2.9,1.6,GD+O);qd('ga',3.2,3.2,8.6,1.6,GD+O);qd('gf',3.2,3.2,14.35,1.6,GD+O);
qd('porta',.9,2.1,18.1,1.05,GD+O);qd('s0',1.3,.33,18.1,2.36,GD+O);qd('jan',1.5,1.1,20.0,1.6,GD+O,0,'#fff','jan');
qd('porta',.9,2.1,21.9,1.05,GD+O,0,'#dfe6ea');qd('t0',1.1,.27,21.75,2.36,GD+O);
bb('cor',GS/2-7.7,GS/2+7.7,3.3,4.34,GD+.08,GD+.1,'#16384f');qd('big',15.2,.95,GS/2,3.82,GD+.1+O);
const AC=(x,y,z,ry)=>inF(M(x,y,z,ry),()=>{bb('cor',-.42,.42,-.28,.28,0,.3,'#e6e6e2');qd('ac',.8,.52,0,0,.3+O);bb('cor',-.4,-.34,-.34,-.28,0,.32,STEEL);bb('cor',.34,.4,-.34,-.28,0,.32,STEEL)});
AC(20.0,2.72,GD,0);
for(const X of[2.9,8.6,14.35,20])bb('lum',X-.3,X+.3,3.2,3.28,GD+.1,GD+.26,'#fff');     // arandelas sobre os portões
// fachada leste (para a cobertura): lanchonete; ao sul dela o painel do pódio
qx('balc',2.6,1.25,4.3,1.72,GS+O,E,'#fff','jan');bb('cor',GS,GS+.42,1.02,1.08,2.95,5.65,'#d9d4c8');bb('cor',GS+.02,GS+.08,.0,1.02,2.95,3.02,STEEL);bb('cor',GS+.02,GS+.08,0,1.02,5.58,5.65,STEEL);
qx('s1',2.4,.5,4.3,2.72,GS+O,E);qx('menu',1.3,.65,6.5,1.75,GS+O,E);qx('porta',.9,2.1,1.5,1.05,GS+O,E,'#e3dccb');qx('avis',1.0,.75,2.55,1.7,GS+O,E);
qx('logo',4.4,.62,GD/2,4.02,GS+O,E);
bb('cor',GS,GS+.05,.8,3.1,7.5,GD,'#14090a');qx('fundo',4.4,2.2,9.75,1.95,GS+.05+O,E);
// fundo (norte, para o estacionamento): entrada do público
bb('cor',GS/2-6.9,GS/2+6.9,3.28,4.22,-.03,0,'#16384f');qd('big',13.5,.85,GS/2,3.75,-.03-O,Nt);
qd('porta',.95,2.15,GS/2-.5,1.08,-O,Nt);qd('porta',.95,2.15,GS/2+.5,1.08,-O,Nt);qd('jan',1.5,1.1,6.2,1.6,-O,Nt,'#fff','jan');qd('jan',1.5,1.1,16.8,1.6,-O,Nt,'#fff','jan');qd('gf',3,3,20.6,1.5,-O,Nt);
bb('cor',GS/2-1.6,GS/2+1.6,2.5,2.58,-1.3,0,'#c9c3b4');bb('lum',GS/2-.3,GS/2+.3,2.44,2.5,-.8,-.6,'#fff');
// oeste: basculantes altos e condensadora
qx('basc',1.6,.55,3.5,3.3,-O,Wd,'#fff','jan');qx('basc',1.6,.55,8.5,3.3,-O,Wd,'#fff','jan');AC(0,2.3,6,Wd);
// pódio 1-2-3 encostado no painel (ESTIMADO)
{const px=GS+.95,pz=9.75;[[0,.72,'#e8bd2e',0],[1.2,.52,'#c3c8ce',1],[-1.2,.36,'#b57a48',2]].forEach(([dz,h,c,i])=>{bb('cor',px-.6,px+.6,.05,h,pz+dz-.58,pz+dz+.58,c);qx('p'+i,.42,.3,pz+dz,h*.5+.03,px+.6+O,E)});
 bb('cor',px-.75,px+.75,0,.06,pz-1.95,pz+1.95,'#8f1d1d')}

// ====================================================================================================
// 2) COBERTURA CLARA (~9,5 x 7 m, telha metálica quase branca, 3,5 m): área de convivência da lanchonete (uso ESTIMADO)
// ====================================================================================================
{const x0=24,x1=33.5,z0=.5,z1=7.5;
 slab('tel',x0-.2,x1+.2,z0-.3,3.28,z1+.25,3.62,.06,'#eeece6');
 for(const X of[x0+.25,(x0+x1)/2,x1-.25]){for(const Z of[z0+.35,z1-.3])cy('cor',.07,3.3+(Z>4?.26:0),X,(3.3+(Z>4?.26:0))/2,Z,'#e4e6e8',8);slab('cor',X-.05,X+.05,z0+.2,3.17,z1-.1,3.49,.16,'#e4e6e8')}
 for(const Z of[z0+1.2,4,z1-1.2])bb('cor',x0,x1,3.2+(Z-z0)*.047,3.28+(Z-z0)*.047,Z-.04,Z+.04,'#d5d8da');
 bb('cor',x0-.2,x1+.2,3.12,3.24,z0-.44,z0-.3,GALV);
 wall(GS,x1,0,.15,2.6);                                                                         // muro de fundo contínuo
 bb('chao',GS,x1,-.1,.05,.15,z1);bb('chao',GS,27,-.1,.05,z1,GD+.3);
 for(const X of[26.4,31.1])bb('lum',X-.6,X+.6,3.2,3.26,3.9,4.04,'#fff');
 // mesas e cadeiras plásticas, freezer, lixeira
 const mesa=(X,Z,a)=>inF(M(X,.05,Z,a),()=>{bb('cor',-.38,.38,.68,.72,-.38,.38,'#f3f1ec');for(const[i,j] of[[-1,-1],[1,-1],[1,1],[-1,1]]){bb('cor',i*.3-.02,i*.3+.02,0,.68,j*.3-.02,j*.3+.02,'#e6e3dc')}
  [0,1,2,3].forEach(q=>inF(M(0,0,0,q*E+.15*q),()=>{bb('cor',-.21,.21,.4,.44,.5,.9,'#f6f4ef');bb('cor',-.21,.21,.44,.82,.87,.91,'#f6f4ef');for(const i of[-1,1])for(const j of[.53,.87])bb('cor',i*.18-.015,i*.18+.015,0,.4,j-.015,j+.015,'#e6e3dc')}))});
 mesa(26.3,2.6,.2);mesa(29.6,5.2,-.3);mesa(31.4,2.3,.5);
 bb('cor',GS+.1,GS+.75,.05,.92,6.1,7.3,'#f2f2f0');bb('cor',GS+.1,GS+.75,.92,.96,6.1,7.3,'#c8cdd2');cy('cor',.27,.85,24.6,.48,.75,'#2f6fb0',10);cy('cor',.27,.85,25.25,.48,.75,'#3f9a55',10)}

// ====================================================================================================
// 3) FILEIRA DE BOXES (~52 x 5,5 m, 5 panos; o 4º mais escuro; ~3 m). Aberta para a faixa vermelha (ESTIMADO).
// ====================================================================================================
const PAN=[[33.5,41,2,'#d0c1a1',0],[41,55,4,'#ddd0b4',.07],[55,65,3,'#d8caab',0],[65,74,2,'#90857a',-.1],[74,86,3,'#dacdb0',.05]];
const BAYS=[],TIRES=[],ZF=5.5,yR=(z,dy)=>2.78+dy+(z+.25)*.09;
bb('chao',33.5,LEN,-.1,.05,.15,ZF);
PAN.forEach(([x0,x1,n,col,dy],pi)=>{const w=(x1-x0)/n,gap=pi===3?.25:.02;
 slab('tel',x0+gap,x1-.02,-.25,2.78+dy+.1,ZF+.05,yR(ZF+.05,dy)+.1,.06,col);
 wall(x0,x1,0,.15,2.78+dy);                                                     // muro de fundo
 bb('cor',x0+gap,x1,2.95+dy,3.15+dy,5.14,5.26,STEEL);                            // viga da frente
 bb('cor',x0+gap,x1,3.15+dy,yR(5.2,dy)+.07,5.17,5.23,'#16384f');
 for(const z of[1.7,3.5])bb('cor',x0+gap,x1,yR(z,dy)-.03,yR(z,dy)+.07,z-.03,z+.03,STEEL); // terças
 bb('cor',x0+gap,x1,2.66+dy,2.78+dy,-.4,-.26,GALV);bb('cor',x1-.4,x1-.3,0,2.66+dy,-.38,-.28,GALV); // calha e condutor
 for(let k=0;k<=n;k++){const X=x0+k*w,fim=k===0||k===n;if(k===n&&pi<4)continue;
  bb('par',X-.1,X+.1,0,yR(5.2,dy)-.1+.07,5.1,5.3,'#dcd5c2');bb('par',X-.11,X+.11,0,1,5.09,5.31,BARR);       // pilar de concreto pintado
  slab('cor',X-.04,X+.04,.15,yR(.15,dy)-.02,5.1,yR(5.1,dy)-.02,.14,STEEL);                                   // tesoura/caibro metálico
  wall(X-.07,X+.07,.15,fim?4.9:4.1,fim?2.78+dy:2.25)}                                                         // divisória
 for(let k=0;k<n;k++)BAYS.push({x0:x0+k*w,x1:x0+(k+1)*w,c:x0+(k+.5)*w,dy,pi})});
qd('camp',5.4,.55,45.5,2.05,.15+O);qd('vg',4,.5,60,2.05,.15+O);qd('camp',5.4,.55,80,2.05,.15+O);qd('s6',2.6,.6,69.5,2.2,.15+O);
qd('muro',14,1.3,62,1.75,-O,Nt,WALL);
const tire=(x,z,n,lean)=>{for(let i=0;i<n;i++)TIRES.push(F.clone().multiply(M(x+(lean?rr(-.02,.02):0),.05+.1+i*.2,z+(lean?rr(-.02,.02):0),rnd()*6)))};
const tireUp=(x,z,ry)=>TIRES.push(F.clone().multiply(M(x,.05+.14,z,ry,0,E)));
const bancada=(x,z,ry)=>inF(M(x,.05,z,ry),()=>{bb('cor',-.9,.9,.84,.9,-.3,.3,WOOD);for(const i of[-1,1])for(const j of[-1,1])bb('cor',i*.84-.025,i*.84+.025,0,.84,j*.25-.025,j*.25+.025,STEEL);bb('cor',-.86,.86,.22,.25,-.27,.27,'#565d63');
 bb('cor',-.7,-.3,.9,1.12,-.15,.12,'#b3261e');bb('cor',.25,.7,.25,.5,-.2,.2,'#2f6fb0');cy('cor',.11,.3,.1,1.05,0,'#d9a521',8)});
const banco=(x,z,ry)=>inF(M(x,.05,z,ry),()=>{bb('cor',-.85,.85,.42,.47,-.17,.17,WOOD);for(const i of[-.7,.7])bb('cor',i-.03,i+.03,0,.42,-.15,.15,STEEL)});
const galao=(x,z,c,ry=0)=>inF(M(x,.05,z,ry),()=>{bb('cor',-.17,.17,0,.42,-.09,.09,c);bb('cor',-.1,.08,.42,.47,-.03,.03,c);cy('cor',.03,.06,.12,.47,0,'#14090a',6)});
const tambor=(x,z,c)=>{cy('cor',.29,.88,x,.49,z,c,10);cy('cor',.3,.03,x,.36,z,'#20262b',10);cy('cor',.3,.03,x,.66,z,'#20262b',10)};
const extintor=(x,zf)=>{cy('cor',.075,.46,x,.95,zf+.085,'#c81e1e',8);cy('cor',.03,.1,x,1.23,zf+.085,'#14090a',6);qd('ext',.2,.2,x,1.75,zf+O)};
BAYS.forEach((b,i)=>{const L=b.x0+.07,Rr=b.x1-.07,dy=b.dy,yl=yR(2.8,dy)-.14;
 bb('lum',b.c-.62,b.c+.62,yl,yl+.05,2.74,2.86,'#fff');bb('cor',b.c-.66,b.c+.66,yl+.05,yl+.08,2.7,2.9,'#d8dadc');for(const X of[b.c-.5,b.c+.5])bb('cor',X-.01,X+.01,yl+.08,yR(2.8,dy)+.07,2.79,2.81,STEEL);
 bb('cor',b.c-.44,b.c+.44,2.3+dy,2.95+dy,5.25,5.28,'#14090a');qd('b'+i,.84,.63,b.c,2.625+dy,5.28+O);qd('b'+i,.84,.63,b.c,2.625+dy,5.25-O,Nt);
 if(i%3===0)extintor(b.x0,5.31);
 if(i%4===1)tambor(b.x1-.5,4.75,i%8===1?'#2f6fb0':'#3f9a55');
 const kb=b.pi===2;                                                   // os 3 boxes do pano 3 guardam os karts de aluguel
 if(b.pi===3){bancada(b.c,.6,0);bancada(Rr-.45,2.6,E);tire(L+.4,.55,4,1);tire(L+.4,1.0,3,1);tire(L+.85,.55,2,1);galao(b.c+1.3,.5,'#c81e1e',.3);galao(b.c+1.55,.62,'#d9a521',-.4);tambor(L+.5,3.3,'#30363b');tireUp(Rr-.3,4.2,.2)}
 else{if(i%3===0)bancada(b.c+rr(-.3,.3),.6,0);else if(i%3===1)banco(L+.32,rr(1.6,2.6),E);else banco(b.c,.45,0);
  tire(L+.42,.55,2+(i*7)%3,1);if(i%2)tire(Rr-.42,.55,2+(i*5)%3,1);if(i%5===2)tire(L+.42,1.02,2,1);
  if(!kb&&i%3!==1)galao(Rr-.35,rr(1.4,3),i%2?'#c81e1e':'#d9a521',rr(-1,1));if(i%4===3)tireUp(Rr-.28,rr(3,3.9),rr(-.3,.3))}});

// kart de aluguel coberto com lona no box 7 (ESTIMADO; barato: 2 caixas arredondadas)
inF(M(56.7,.05,2.7,.06),()=>{put('cor',PK.rb(1.42,.42,2.02,.32),M(0,.25,.02),'#5d6f80');put('cor',PK.rb(.62,.4,.74,.28),M(0,.56,-.36),'#566878');put('cor',PK.rb(.5,.3,.3,.14),M(0,.5,.3),'#5a6c7c')});

await resp();
// ====================================================================================================
// 4) TORRE DE CRONOMETRAGEM elevada (ESTIMADA) no ponto do objeto escuro de ~3 x 3 m visto junto ao xadrez
// ====================================================================================================
const TW={s:47.5,d:10.15}; // recuada: 1,5 m livres até a pista e até a fila de karts estacionados
inF(M(TW.s,0,TW.d),()=>{const a=.77,py=2.7,ch=2.15;
 for(const i of[-1,1])for(const j of[-1,1]){bb('cor',i*a-.07,i*a+.07,0,py,j*a-.07,j*a+.07,STEEL);bb('cor',i*a-.13,i*a+.13,0,.1,j*a-.13,j*a+.13,CONC)}
 for(const i of[-1,1])for(const s of[-1,1])bx('cor',.05,3.4,.05,i*a,1.35,0,STEEL,0,s*Math.atan2(2*a,py),0);   // contraventamento
 for(const j of[-1,1])bb('cor',-a,a,1.3,1.38,j*a-.03,j*a+.03,STEEL);
 for(const j of[-1,1]){slab('cor',j*a-.05,j*a+.05,-1.3,py-.18,1.3,py-.18,.12,STEEL)}bb('cor',-1.35,1.35,py-.14,py,-1.35,1.35,'#4a535b');bb('chao',-1.33,1.33,py,py+.03,-1.33,1.33);
 const w=1.12;wall(-w,w,-w,-w+.1,py+ch,py+.03);wall(-w,w,w-.1,w,py+ch,py+.03);wall(-w,-w+.1,-w+.1,w-.1,py+ch,py+.03);wall(w-.1,w,-w+.1,w-.1,py+ch,py+.03);
 bb('cor',-w-.01,w+.01,py+.03,py+.75,-w-.01,w+.01,BARR);
 slab('tel',-1.5,1.5,-1.5,py+ch+.02,1.5,py+ch+.3,.06,'#e4e2dc');bb('cor',-w,w,py+ch,py+ch+.26,w-.1,w,WALL);
 qd('jan',1.8,.85,0,py+1.3,w+O,0,'#fff','jan');qx('jan',1.6,.85,0,py+1.3,w+O,E,'#fff','jan');qx('jan',1.6,.85,0,py+1.3,-w-O,Wd,'#fff','jan');
 qd('s2',2.0,.42,0,py+ch+.09,w+O+.02);qd('porta',.8,1.95,.2,py+1.02,-w-O,Nt,'#dfe6ea');qx('s2',1.4,.3,.1,py+.42,w+.012+O,E);
 for(const i of[-1,1])bb('cor',i*.25-.52-.02,i*.25-.52+.02,0,py+1.0,-1.39,-1.35,GALV);for(let k=1;k<=9;k++)bb('cor',-.79,-.25,k*.29-.015,k*.29+.015,-1.385,-1.355,GALV);   // escada marinheiro
 for(const[x0,x1,z0,z1] of[[-1.33,1.33,1.31,1.33],[-1.33,-1.31,-1.33,1.33],[1.31,1.33,-1.33,1.33],[-.2,1.33,-1.33,-1.31]]){bb('cor',x0,x1,py+.95,py+1.0,z0,z1,GALV);bb('cor',x0,x1,py+.5,py+.53,z0,z1,GALV)}
 for(const[i,j] of[[-1,-1],[1,-1],[1,1],[-1,1],[0,1],[1,0],[-1,0]])bb('cor',i*1.32-.02,i*1.32+.02,py,py+1,j*1.32-.02,j*1.32+.02,GALV);
 bb('lum',-.4,.4,py+ch-.02,py+ch+.03,w+.02,w+.12,'#fff');inF(M(w,py+.45,-.5,E),()=>{bb('cor',-.4,.4,-.26,.26,0,.28,'#e6e6e2');qd('ac',.76,.48,0,0,.28+O)})});

// ====================================================================================================
// 5) ANEXOS LESTE (alinhados norte-sul). Uso ESTIMADO: A = banheiros com varanda de telha escura; B = vestiário/depósito
// ====================================================================================================
const FA=M(34,0,-1,E);   // quadro do anexo A: x = para o norte (0..11), z = para o leste (0..3,5; varanda até 6,5)
F=FA;{wall(0,11,0,.15,2.7);wall(0,11,3.35,3.5,3.1);wall(0,.15,.15,3.35,2.7);wall(10.85,11,.15,3.35,2.7);wall(5.4,5.55,.15,3.35,2.7);
 slab('tel',-.25,11.25,-.3,2.72,3.75,3.22,.06,'#bdbcb6');bb('cor',-.25,11.25,2.56,2.68,-.44,-.3,GALV);
 slab('tel',-1.6,11.2,3.5,3.0,6.5,2.55,.06,'#5d5852');                                              // varanda: faixa escura de 3 m vista na foto
 for(const X of[8.2,11])cy('cor',.06,2.5,X,1.25,6.35,STEEL,8);bb('cor',-1.5,11.1,2.42,2.52,6.3,6.4,STEEL);for(const X of[-1.4,2.8,7,11.1])slab('cor',X-.03,X+.03,3.5,2.9,6.4,2.47,.1,STEEL);
 bb('chao',-1.5,11,-.1,.05,3.5,6.5);
 qd('porta',.85,2.1,2.7,1.05,3.5+O,0,'#c7d6e2');qd('porta',.85,2.1,8.2,1.05,3.5+O,0,'#e6c9cf');qd('s4',1.3,.32,2.7,2.35,3.5+O);qd('s5',1.3,.32,8.2,2.35,3.5+O);qd('s3',2.2,.5,5.45,2.7,3.5+O);
 qd('basc',1.2,.42,1.0,2.3,3.5+O,0,'#fff','jan');qd('basc',1.2,.42,9.9,2.3,3.5+O,0,'#fff','jan');qd('basc',1.2,.42,2.7,2.25,-O,Nt,'#fff','jan');qd('basc',1.2,.42,8.2,2.25,-O,Nt,'#fff','jan');
 qx('s3',2.2,.5,1.75,2.25,-O,Wd);
 banco(5.4,3.85,0);tambor(.5,3.95,'#2f6fb0');bb('lum',5.0,5.9,2.72,2.77,4.6,4.72,'#fff');bb('cor',3.6,4.4,.8,.88,3.5,3.95,'#e8e8e4');cy('cor',.03,.8,4,.4,3.72,GALV,6)}
const FB=M(40.5,0,-8,0);  // quadro do anexo B: x = leste (0..7,5), z = sul (0..8,5)
F=FB;{wall(0,7.5,0,.15,2.7);wall(0,7.5,8.35,8.5,3.15);wall(0,.15,.15,8.35,2.7);wall(7.35,7.5,.15,8.35,2.7);
 slab('tel',-.25,7.75,-.3,2.72,8.8,3.3,.06,'#c8b999');bb('cor',-.25,7.75,2.56,2.68,-.44,-.3,GALV);bb('cor',7.2,7.3,0,2.56,-.42,-.32,GALV);
 qd('gf',3,2.6,2.3,1.3,8.5+O);qd('s7',1.8,.4,2.3,2.85,8.5+O);qd('porta',.9,2.1,5.6,1.05,8.5+O,0,'#dfe6ea');qd('t1',1.5,.36,5.6,2.4,8.5+O);qd('basc',1.2,.42,6.8,2.25,8.5+O,0,'#fff','jan');
 qx('jan',1.4,1.0,4.2,1.6,7.5+O,E,'#fff','jan');bb('lum',3.4,4.1,2.95,3.02,8.52,8.64,'#fff');
 bb('chao',0,7.5,-.1,.05,8.5,9.15);extintor(4.6,8.5);
 tire(7.9,7.9,4,1);tire(8.4,7.95,3,1);tire(8.15,7.45,4,1);tire(8.7,7.5,2,1)}
// portão de correr entre o fim dos boxes e o anexo A (ESTIMADO): acesso do estacionamento à faixa dos boxes
{const a=[OX+DX*LEN,OZ+DZ*LEN],b=[34,-1.1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);F=M(a[0],0,a[1],Math.atan2(-(b[1]-a[1]),b[0]-a[0]));
 bb('par',0,.25,0,2.4,-.12,.13,WALL);bb('par',L-.25,L,0,2.4,-.12,.13,WALL);bb('cor',.25,L-.25,.08,.14,.0,.06,GALV);bb('cor',.25,L-.25,1.95,2.03,0,.06,STEEL);bb('cor',.25,L-.25,.14,.22,0,.06,STEEL);
 for(let k=0;k<=14;k++){const X=.3+k*(L-.6)/14;bb('cor',X-.02,X+.02,.22,1.95,.01,.05,STEEL)}}
F=FM;
// mastros e bandeiras diante da entrada norte do galpão (ESTIMADO)
// (rodada 6) o pano não é mais assado aqui: vai em PK.boxes.panos e o m_arco.js o desenha tremulando (malha única dos panos)
const PANOS=[],FISCAIS=[];
[['f1',9.2],['f0',11.5],['f2',13.8]].forEach(([k,X],i)=>{cy('cor',.045,7.2,X,3.6,-2.6,'#d9dcde',8);cy('cor',.07,.08,X,7.24,-2.6,'#e8bd2e',8);bb('cor',X-.2,X+.2,0,.12,-2.8,-2.4,CONC);
 PANOS.push({k,m:F.clone().multiply(M(X+.05,6.6,-2.6,.25)),w:1.5,h:1,fase:i*1.7})});
// placas de aviso na faixa dos boxes
{const pl=(k,X,Z,ry)=>{cy('cor',.03,2.2,X,1.1,Z,GALV,6);qd(k,1.3,.34,X,2.0,Z+.035*Math.cos(ry),ry);bb('cor',X-.66,X+.66,1.82,2.18,Z-.015,Z+.015,'#14090a')};
 pl('t3',LEN-.6,5.4,0);pl('t4',70,5.4,0);pl('t5',47,5.4,0);pl('t2',33.9,5.4,0)}
// uma caminhonete atrás do galpão, na faixa de terra (ESTIMADO: a foto não mostra veículos)
{const rb=PK.rb,car=(x,z,ry,col,pk)=>inF(M(x,0,z,ry),()=>{const L=pk?5.1:4.1,H=pk?.72:.62,Wd2=pk?1.85:1.75;put('cor',rb(Wd2,H,L,.3),M(0,pk?.74:.64,0),col);
  put('cor',rb(Wd2-.15,.52,pk?1.9:2.2,.35),M(0,pk?1.32:1.16,pk?.55:-.2),'#1c232c');if(pk)bb('cor',-.78,.78,1.0,1.12,-2.3,-.55,'#23272b');
  for(const i of[-1,1])for(const j of[-1,1])cy('cor',pk?.37:.32,.24,i*(Wd2/2-.08),pk?.37:.32,j*L*.32,'#15151a',10,0,E);
  for(const i of[-1,1]){bb('cor',i*.6-.16,i*.6+.16,H+.02,H+.14,L/2-.04,L/2+.01,'#f3ecd0');bb('cor',i*.6-.16,i*.6+.16,H+.02,H+.14,-L/2-.01,-L/2+.04,'#a31616')}});
 car(9.6,-12.6,-.05,'#d8d8d8',1)}

// ====================================================================================================
// 6) DETALHES DE PERTO (tudo ESTIMADO): ferramentas, bandeiras, avisos (e as pessoas, mais abaixo)
// ====================================================================================================
det(()=>{
 // painéis de ferramenta, traçado e regras
 for(const i of[0,3,8,9,12]){const b=BAYS[i];qd('ferr',1.35,.78,b.c+(i===9?.2:0),1.36,.17+O)}
 qd('trac',1.5,1.12,BAYS[1].c,1.6,.17+O);qd('regr',.6,.9,BAYS[1].c+1.15,1.6,.17+O);qd('regr',.55,.82,GS/2+3.4,1.62,GD+.09);
 // carrinhos de ferramenta
 for(const [i,x,z,a] of[[3,.9,2.6,.4],[9,-.7,3.9,-.2],[12,1.2,2.2,1.2]]){const b=BAYS[i];inF(M(b.c+x,.05,z,a),()=>{bb('cor',-.34,.34,.14,.84,-.22,.22,'#a5231b');qd('carr',.64,.66,0,.49,.22+O*.6);bb('cor',-.36,.36,.84,.87,-.24,.24,'#26282b');for(const u of[-.28,.28])for(const v of[-.17,.17])cy('cor',.06,.04,u,.07,v,'#17181a',8,0,E);cy('cor',.014,.5,-.42,.8,0,GALV,6,E);bb('cor',-.2,.05,.87,.92,-.1,.1,'#7d8389');bb('cor',.12,.22,.87,1.0,-.05,.05,'#2f6fb0')})}
 // coleta seletiva e bebedouro na área de convivência; ventiladores e cardápio
 [['#2f6fb0',27.4],['#b3261e',28.0],['#e0b021',28.6],['#3f8f58',29.2]].forEach(([c,X])=>{put('cor',PK.rb(.46,.78,.42,.06),M(X,.45,.45),c);bb('cor',X-.24,X+.24,.84,.88,.23,.67,'#2a2d31')});
 bb('cor',32.5,32.9,.05,1.05,.18,.5,'#d9dcde');bb('cor',32.52,32.88,1.05,1.1,.2,.48,'#8c9296');cy('cor',.012,.1,32.7,1.14,.3,GALV,5);
 // bandeiras de sinalização no guarda-corpo da torre (lado da pista)
 [['#1f8f45',-1.05],['#e0b021',-.63],['#b3261e',-.21],['#1f5fa8',.21],['#ececea',.63]].forEach(([c,u])=>{cy('cor',.012,.95,TW.s+u,3.35,TW.d+1.37,WOOD,5);const g=new T3.PlaneGeometry(.36,.42,4,1),P=g.attributes.position;for(let j=0;j<P.count;j++)P.setZ(j,Math.sin(P.getX(j)*17)*.025);g.computeVertexNormals();put('atl',g,M(TW.s+u+.19,3.02,TW.d+1.39),c,[.905,.52,.91,.53])});qd('f0',.42,.42,TW.s+1.24,3.02,TW.d+1.39);
});
const GL=new T3.Group();GL.name='boxes_fixos';G.add(GL);
// pneus empilhados: lateral de 7 lados e tampa
{ const gl=PK.merge([PK.TF(new T3.CylinderGeometry(.14,.14,.2,7,1,true)),PK.TF(new T3.CircleGeometry(.14,7),[0,.1,0],[-PI/2,0,0])]);const F1=F;F=M();TIRES.forEach((m,i)=>put('cor',gl.clone(),m,i%3?'#1c1c1f':'#242427'));F=F1;gl.dispose()}

await resp();
// ---------- karts de aluguel parados (sem piloto): peças k_* e fw* de window.KART3D ----------
const KP=[[60.05,2.95,-.1,'#1f6fd1','k1'],[63.3,2.6,.04,'#d1121b','k0']]; // o 3º fica sob a lona
{const montaKarts=()=>{const D=window.KART3D;if(!D)return;const dec=(x,C)=>{const b=atob(x),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new C(u.buffer)};
 const part=k=>{const d=D[k];if(!d)return null;const p=dec(d.p,Int16Array),n=dec(d.n,Int8Array);return{p,n,i:dec(d.i,d.nv<65536?Uint16Array:Uint32Array),piv:d.piv||[0,0,0]}};
 const Q={};for(const k of['k_body','k_accent','k_dark','k_metal','k_engine','k_tire','fwL_tire','fwR_tire','fwL_metal','fwR_metal']){Q[k]=part(k);if(!Q[k])return}
 const push=(a,q,m,col)=>{const o=a.p.length/3;_m3.getNormalMatrix(m);_c.set(col);for(let i=0;i<q.p.length;i+=3){_p.set(q.p[i]/8000,q.p[i+1]/8000,q.p[i+2]/8000).applyMatrix4(m);_n.set(q.n[i]/127,q.n[i+1]/127,q.n[i+2]/127).applyMatrix3(_m3).normalize();a.p.push(_p.x,_p.y,_p.z);a.n.push(_n.x,_n.y,_n.z);a.c.push(_c.r,_c.g,_c.b)}for(let i=0;i<q.i.length;i++)a.i.push(q.i[i]+o)};
 const sc=new T3.Matrix4().makeScale(1.06,1.06,1.06);
 // vértices juntados numa grade de 5 cm e as placas de número
  const F1=F;KP.forEach(([s,d,ry,col,num],n)=>{const K=FM.clone().multiply(M(s,.08,d,ry)).multiply(sc),st=[-.3,.22][n],a={p:[],n:[],c:[],i:[]};push(a,Q.k_body,K,col);push(a,Q.k_accent,K,'#f1f1ee');LV.grade(a.p,a.n,a.c,a.i,.05).forEach(junta3);
   const e={p:[],n:[],c:[],i:[]};push(e,Q.k_dark,K,'#17171a');push(e,Q.k_tire,K,'#151517');push(e,Q.k_metal,K,'#75777b');push(e,Q.k_engine,K,'#5b5d61');for(const l of['L','R']){const t=Q['fw'+l+'_tire'];push(e,t,K.clone().multiply(M(t.piv[0],t.piv[1],t.piv[2],st)),'#151517')}LV.grade(e.p,e.n,e.c,e.i,.062).forEach(junta3);
   F=K;put('atl',new T3.PlaneGeometry(.2,.14),M(0,.436,.502,0,-1.22),'#fff',AT[num]);put('atl',new T3.PlaneGeometry(.24,.16),M(0,.2,-.948,PI),'#fff',AT[num])});F=F1};
const junta3=t=>LV.tri(LB,[t[0][0],t[0][1],t[0][2],t[1][0],t[1][1],t[1][2],t[2][0],t[2][1],t[2][2]],[t[0][3],t[0][4],t[0][5],t[1][3],t[1][4],t[1][5],t[2][3],t[2][4],t[2][5]],null,[t[0][6],t[0][7],t[0][8],t[1][6],t[1][7],t[1][8],t[2][6],t[2][7],t[2][8]]);
montaKarts()}

// ---------- noite: luminárias e janelas acesas, poças de luz quente ----------
const W2=(s,d)=>[OX+DX*s-DZ*d,OZ+DZ*s+DX*d];
const LUZES=[[...W2(7,13.5),7,.55],[...W2(17.5,13.5),7,.5],[...W2(28.7,4),7,.8],[...W2(25,9.7),5,.5],[...W2(11.5,-2),6,.45],[...W2(TW.s,TW.d),5,.45],[38.8,-6,6,.6],[44.3,1.6,5,.5]];
// (o mapa de luz do m_noite clareia tudo o que está na poça, inclusive o lado de cima das telhas: à noite a telha é escurecida)
const mTel=LV.mat({map:roofT}),noite=on=>{mTel.color.setScalar(on?.8:1);LV.U.uNt.value=on?1:0};
let ligou=false;const liga=()=>{if(ligou||!PK.noite)return;ligou=true;LUZES.forEach(l=>PK.noite.luz(l[0],l[1],l[2],[1,.74,.45],l[3]));PK.noite.aoMudar.push(noite);if(PK.noite.on)noite(true)};
liga();if(!ligou){PK.HOOK.setup.push(liga);setTimeout(liga,0);PK.HOOK.pronto?PK.HOOK.pronto.push(liga):addEventListener('load',liga)}

// ---------- dados para os outros módulos ----------
PK.boxes={grupo:G,karts:KP.length,eixo:{o:[OX,OZ],d:[DX,DZ],len:LEN},local:W2,vaos:BAYS.map(b=>({n:BAYS.indexOf(b)+1,centro:W2(b.c,2.8),frente:W2(b.c,ZF)})),
 torre:W2(TW.s,TW.d),podio:W2(GS+.95,9.75),panos:PANOS,fiscais:FISCAIS,telao:{pos:W2(61.9,-.75),nota:'posição recomendada: colunas atrás do muro de fundo dos boxes'},tri:()=>ME.reduce((a,m)=>a+m.geometry.attributes.position.count/3,0),noite};
// ---------- pessoas genéricas (ESTIMADO, ambientação): corpo MakeHuman CC0 em m_gente_dados.js; sem o arquivo, a cena fica sem elas ----------
{const D=window.GENTE||{};
 const Q={};for(const k in D){const d=D[k],b=atob(d.z);let h=0;const nu=()=>{let v=0,s=0,c;do{c=b.charCodeAt(h++);v|=(c&127)<<s;s+=7}while(c>127);return v},sg=()=>{const v=nu();return v&1?-(v+1>>1):v>>1};
  const nv=nu(),nt=nu(),nr=nu(),p=new Int16Array(nv*3),n=new Int8Array(nv*3),c=new Uint8Array(nv),i=new Uint16Array(nt*3);for(let j=0;j<nv*3;j++)p[j]=(j>2?p[j-3]:0)+sg()*8;for(let j=0,m=0;j<nt*3;j++){const v=nu();i[j]=v?m-v:m++}for(let r=0,j=0;r<nr;r++){const v=nu(),q=nu();c.fill(v,j,j+=q)}
  // normais: soma das faces em volta de cada posição (vértices repetidos na troca de cor contam juntos)
  const S=new Map(),de=new Int32Array(nv);let ns=0;for(let j=0;j<nv;j++){const u=p[j*3]*67108864+p[j*3+1]*8192+p[j*3+2];let v=S.get(u);if(v===undefined)S.set(u,v=ns++);de[j]=v}
  const A=new Float64Array(ns*3);for(let t=0;t<nt*3;t+=3){const a=i[t]*3,e=i[t+1]*3,f=i[t+2]*3,ax=p[e]-p[a],ay=p[e+1]-p[a+1],az=p[e+2]-p[a+2],bx=p[f]-p[a],by=p[f+1]-p[a+1],bz=p[f+2]-p[a+2],x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;for(let q=0;q<3;q++){const w=de[i[t+q]]*3;A[w]+=x;A[w+1]+=y;A[w+2]+=z}}
  for(let j=0;j<nv;j++){const w=de[j]*3,l=Math.hypot(A[w],A[w+1],A[w+2])||1;for(let q=0;q<3;q++)n[j*3+q]=A[w+q]/l*127}Q[k]={...d,p,n,c,i}}
 const PELE=['#8a5a3c','#b07d5a','#6b4530','#c69673'],ST=PK.START,sm=M(ST.position.x,0,ST.position.z,ST.rotation.y);
 // [pose, quadro, x, z, giro, camisa, calça, boné ou null, pele, altura do piso, escala]
 // (rodada 6) dois fiscais de bandeira: o da largada (verde, já existia) e o da chegada (quadriculada, de macacão claro, na faixa entre a pista e os boxes, junto do pé do arco, virado para quem vem; não tapa placa de anúncio).
 // O braço, a haste e o pano deles NÃO são assados: vão em PK.boxes.fiscais e o m_arco.js os anima (giro no ombro dentro do shader).
 const L=[['bandeira',sm,8.7,9.2,Wd,'#c8621d','#2b3038','#c8621d',0,0,1,'verde'],['bandeira',sm,-5.3,-1.6,2.094,'#e3dfd4','#d2cec2','#1b1c1f',2,0,1.02,'xadrez'],['curvado',FM,BAYS[0].c,1.32,PI,'#23508a','#23508a','#1b1c1f',1,.05,1],
  ['cintura',FM,66.4,4.55,.25,'#23508a','#23508a','#b3261e',1,.05,1.03],['parado',FM,24.05,4.1,Wd+.15,'#ded9cc','#3c4a63',null,3,.05,.98],['cintura',FM,30.3,6.75,.3,'#a5352b','#4a4a46','#e6e2d8',0,.05,1.02]];
 let P=[],Nn=[],C=[],Ix=[];
 const push=(g,m,col)=>{g=g.index?g:g;const o=P.length/3,a=g.attributes.position,b=g.attributes.normal;_m3.getNormalMatrix(m);_c.set(col);for(let i=0;i<a.count;i++){_p.fromBufferAttribute(a,i).applyMatrix4(m);_n.fromBufferAttribute(b,i).applyMatrix3(_m3).normalize();P.push(_p.x,_p.y,_p.z);Nn.push(_n.x,_n.y,_n.z);C.push(_c.r,_c.g,_c.b)}if(g.index)for(let i=0;i<g.index.count;i++)Ix.push(o+g.index.getX(i));else for(let i=0;i<a.count;i++)Ix.push(o+i);g.dispose()};
 L.forEach(([k,fr,x,z,ry,cam,cal,bone,pl,y,e,band],n)=>{const q=Q[k];if(!q)return;P.length=Nn.length=C.length=Ix.length=0;const PW=[];const m=fr.clone().multiply(M(x,y,z,ry)).multiply(new T3.Matrix4().makeScale(e,e,e)),cs=[PELE[pl],['#17120f','#2a1c14','#4a4642'][n%3],cam,cal,'#1d1c1b'].map(c=>new T3.Color(c)),o=P.length/3;_m3.getNormalMatrix(m);
  for(let i=0,j=0;i<q.p.length;i+=3,j++){_p.set(q.p[i]/8000,q.p[i+1]/8000,q.p[i+2]/8000);const yy=_p.y;if(band){const t=Math.max(0,Math.min(1,(_p.z-.02)/.14));PW.push(_p.x<-.165&&yy>1.25?t*t*(3-2*t):0)}_p.applyMatrix4(m);_n.set(q.n[i]/127,q.n[i+1]/127,q.n[i+2]/127).applyMatrix3(_m3).normalize();P.push(_p.x,_p.y,_p.z);Nn.push(_n.x,_n.y,_n.z);const c=cs[q.c[j]];C.push(c.r,c.g,c.b)}
  for(const i of q.i)Ix.push(i+o);
  if(bone){const inc=k==='curvado'?.5:k==='agachado'?.3:0,t=m.clone().multiply(M(q.cab[0],q.cab[3]-.085,q.cab[2]-.02,0,inc)),g=new T3.SphereGeometry(.105,8,3,0,2*PI,0,PI/2);g.scale(.88,.98,1.08);push(g,t,bone);const v=new T3.CylinderGeometry(.09,.09,.012,6,1,false,-PI/2,PI);push(v,t.clone().multiply(M(0,.012,.075,0,.18)),bone)}
  const fz=band?{tipo:band,m:m.clone(),mao:q.mao,bra:q.bra,ombro:[-.21,1.4,0],tri:[]}:null;if(fz)FISCAIS.push(fz);
  for(let i=0;i<Ix.length;i+=3){const T=[[],[],[]],w=[0,0,0];for(let q=0;q<3;q++){const v=Ix[i+q]*3;w[q]=PW[Ix[i+q]]||0;for(let d=0;d<3;d++){T[0].push(P[v+d]);T[1].push(Nn[v+d]);T[2].push(C[v+d])}}
   if(fz&&w[0]+w[1]+w[2]>0)fz.tri.push([T[0],T[1],T[2],w]);else LV.tri(LD,...[T[0],T[1]],null,T[2])}})}

// ---------- semáforo de largada: o pórtico sai (a foto não mostra nenhum) e as 5 luzes vão para um mastro na grama, ao sul da reta ----------
// quadro da largada: +x = esquerda do piloto (sul), +z = sentido de corrida. Caixa de 5,65 a 8,25: 1,6 m livres da borda da pista.
{const ST=PK.START,MX=6.95,MY=3.55,MZ=12,E3=1.3,b=new T3.Box3();
 [...ST.children].forEach(o=>{if(PK.LUZ.includes(o)||o===PK.flag||!o.geometry)return;o.geometry.computeBoundingBox();b.copy(o.geometry.boundingBox);const y=o.position.y+b.max.y,la=Math.max(Math.abs(b.min.x),Math.abs(b.max.x));if(y>3&&b.min.x<0){ST.remove(o);o.geometry.dispose()}});
 // cada lâmpada é uma malha só: frente e verso do mastro + repetidor sob a plataforma da torre (o núcleo só muda o material dela)
 const inv=M(ST.position.x,0,ST.position.z,ST.rotation.y).invert(),RP=FM.clone().multiply(M(TW.s+1.16,2.3,TW.d,E));
 PK.LUZ.forEach((o,i)=>{if(i%2){o.visible=false;return}const k=(i>>1)-2,P0=[MX+k*.5,MY,MZ],esf=()=>new T3.SphereGeometry(.21,10,7),r=inv.clone().multiply(RP).multiply(M(k*.33,0,.06)).multiply(new T3.Matrix4().makeScale(.62,.62,.4));r.premultiply(M(-P0[0],-P0[1],-P0[2]));
  const g=[PK.TF(esf(),[0,0,.13],[0,0,0],[1,1,.55]),PK.TF(esf(),[0,0,-.13],[0,0,0],[1,1,.55]),esf().toNonIndexed().applyMatrix4(r)];o.geometry.dispose();o.geometry=PK.merge(g);o.scale.set(1,1,1);o.position.set(...P0);o.material.color.set('#2a0606');o.material.emissive.set('#b00603');o.castShadow=false;});
 const F0=F;F=M(ST.position.x,0,ST.position.z,ST.rotation.y);inF(M(MX,0,MZ),()=>{
  bb('cor',-.28,.28,0,.22,-.28,.28,CONC);cy('cor',.075,3.3,0,1.8,0,GALV,12);bb('cor',-.14,.14,.22,.25,-.14,.14,STEEL);for(const s of[-1,1])bx('cor',.05,.95,.05,s*.42,2.95,0,GALV,0,0,-s*.95);
  bb('cor',-1.3,1.3,MY-.33,MY+.33,-.12,.12,'#0d0e10');bb('cor',-1.36,1.36,MY+.33,MY+.4,-.34,.34,'#17191c');bb('cor',-1.32,1.32,MY-.37,MY-.33,-.14,.14,'#e0b021');
  for(let k=-2;k<=2;k++)for(const f of[-1,1]){put('cor',new T3.CylinderGeometry(.25,.25,.24,14,1,true,-PI/2-.35,PI+.7),M(k*.5,MY,f*.24,0,f>0?PI/2:-PI/2),'#202327');put('cor',new T3.RingGeometry(.2,.25,16),M(k*.5,MY,f*.127,f>0?0:PI),'#2c3035')}
  qd('larg',1.5,.28,0,MY-.62,-.06,PI);qd('larg',1.5,.28,0,MY-.62,.06);bb('cor',-.76,.76,MY-.77,MY-.47,-.05,.05,'#14090a');bb('cor',-.2,.2,1.1,1.65,.08,.24,'#8f959a')});F=RP;bb('cor',-.86,.86,-.21,.21,-.05,.05,'#0d0e10');bb('cor',-.88,.88,.21,.25,-.05,.2,'#17191c');for(const u of[-.7,.7])bb('cor',u-.02,u+.02,.2,.34,-.03,.03,STEEL);F=F0;
 if(PK.pistasup&&PK.pistasup.contato){const c=Math.cos(ST.rotation.y),n=Math.sin(ST.rotation.y),L=[[ST.position.x+MX*c+MZ*n,ST.position.z-MX*n+MZ*c,.62]];for(const i of[-1,1])for(const j of[-1,1])L.push([...W2(TW.s+i*.77,TW.d+j*.77),.36]);L.push([...W2(TW.s,TW.d),2.1,.5]);PK.pistasup.contato(L)}
 {const g=PK.merge([PK.TF(PK.box(.3,3.3,.3),[0,1.65,0]),PK.TF(PK.box(.8,.4,.8),[0,.2,0])]),m=new T3.Mesh(g,new T3.MeshBasicMaterial({colorWrite:false,depthWrite:false}));m.name='sombra do mastro';m.castShadow=true;m.position.set(MX,0,MZ);ST.add(m)} // o poste é fino demais para o mapa de sombra: este volume invisível só projeta a sombra
 PK.semaforo={x:ST.position.x+MX*Math.cos(ST.rotation.y)+MZ*Math.sin(ST.rotation.y),z:ST.position.z-MX*Math.sin(ST.rotation.y)+MZ*Math.cos(ST.rotation.y),y:MY,MX,MY,MZ,rep:inv.clone().multiply(RP)}} // MX,MY,MZ e rep (quadro da largada): o m_arco.js refaz todas as lâmpadas numa malha só

await resp();
// ---------- malhas finais e níveis: os detalhes de perto (ferramentas, avisos, pessoas) existem a partir do nível 1 ----------
const ME=[LV.malha(LB,LV.fixo,'boxes_fixo',GL),LV.malha(LT,mTel,'boxes_telhas',GL,true,true),LV.malha(LD,LV.fixo,'boxes_detalhes',GL,false)];
{let det=null;const vz=V(),RD=[0,45,70,95],DT=ME[2];
 // os detalhes dependem da distância e do zoom; sem criar objetos
 const lod=()=>{const n=nivel(),c=PK.C,p=c.position,s=Math.max(20,Math.min(LEN,(p.x-OX)*DX+(p.z-OZ)*DZ)),tg=Math.tan(c.fov*PI/360);vz.set(OX+DX*s,1.5,OZ+DZ*s);const v=p.distanceTo(vz)*tg/.42<RD[n];if(v!==det){det=v;DT.visible=v}};
 PK.HOOK.frame.push(lod);lod();
 if(PK.qual)PK.qual.aoMudar.push(n=>LV.escala(n>1?1.5:1));
 // nada aqui se mexe: o grupo sai da conta de matrizes de todo quadro (quem puser objeto novo nele deve chamar updateMatrixWorld(true))
 G.updateMatrixWorld(true);G.traverse(o=>{o.matrixAutoUpdate=false});G.matrixWorldAutoUpdate=false;
 PK.boxes.leve={fixo:ME[0],telhas:ME[1],detalhes:ME[2]}}

PK.refresh();
})();
