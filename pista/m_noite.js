// m_noite.js — modo noite da pista (botão "Noite"). Script clássico; usa só window.PK.
// Ideia: nenhuma luz real nova. A luz dos refletores é um "mapa de luz" em canvas (visto de cima, 1024 px
// para 480 m) somado à luz difusa de todo material com iluminação (injeção por onBeforeCompile), então
// chão, pista, zebras, pneus, karts, árvores e prédios clareiam ao passar sob um poste. O brilho no
// capacete/carenagem vem do ambiente de reflexo noturno (PMREM do céu escuro + pontos claros dos refletores).
// Interface para outros módulos: PK.noite (ver o fim do arquivo e o relatório).
(function(){'use strict';
const PK=window.PK;if(!PK||PK.noite)return;
const {T3,S,R,V}=PK,W=PK.W,N=PK.PT.length;
const SPAN=480,MS=1024; // metros cobertos pelo mapa de luz e tamanho do canvas
const FRIO=[.86,.92,1],QUENTE=[1,.72,.42];

// ---------- céu: bloco noturno misturado por um uniform (nt=0 é o dia, sem mudança) ----------
const sky=PK.skyMat;
if(sky&&sky.uniforms&&!sky.uniforms.nt){sky.uniforms.nt={value:0};
 sky.fragmentShader=('uniform float nt;\nfloat nH(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}\nfloat nN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(nH(vec3(i,1.)),nH(vec3(i+vec2(1.,0.),1.)),f.x),mix(nH(vec3(i+vec2(0.,1.),1.)),nH(vec3(i+vec2(1.,1.),1.)),f.x),f.y);}\n'+sky.fragmentShader)
 .replace('#include <tonemapping_fragment>',`if(nt>0.){vec3 w=normalize(d);float y=max(w.y,0.);
 vec3 c=mix(vec3(.034,.046,.082),vec3(.004,.007,.02),pow(y,.45));c+=vec3(.03,.02,.012)*exp(-y*8.);
 vec3 p=w*170.,id=floor(p),f=fract(p)-.5+(vec3(nH(id+1.3),nH(id+2.7),nH(id+4.1))-.5)*.5;
 c+=vec3(.8,.86,1.)*step(.9935,nH(id))*smoothstep(.2,0.,length(f))*(.25+.75*nH(id+7.))*smoothstep(.03,.3,w.y);
 vec2 q=w.xz/(w.y+.18)*1.6;float k=nN(q)*.55+nN(q*2.3)*.3+nN(q*5.)*.15;c=mix(c,vec3(.045,.055,.085),smoothstep(.5,.85,k)*smoothstep(.02,.3,w.y)*.7);
 float s=max(dot(w,sun),0.);c+=vec3(.78,.85,1.)*(smoothstep(.99988,.99994,s)*1.5+pow(s,900.)*.1+pow(s,14.)*.025);
 if(w.y<0.)c=mix(vec3(.064,.066,.094),vec3(.012,.015,.018),min(1.,-w.y*5.));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,c,nt);}
#include <tonemapping_fragment>`);sky.needsUpdate=true}

// ---------- mapa de luz ----------
const cv=document.createElement('canvas');cv.width=cv.height=MS;const cx=cv.getContext('2d',{willReadFrequently:true}),KM=MS/SPAN,mp=v=>(v+SPAN/2)*KM;
// a placa recebe uma cópia em bytes, feita em faixas nas folgas: mandar o canvas de uma vez custava ~50 ms no quadro da troca
const mapD=new Uint8Array(MS*MS*4),mapT=new T3.DataTexture(mapD,MS,MS);let copiado=0;
const copia=(n=MS)=>{n=Math.min(n,MS-copiado);if(n>0){mapD.set(cx.getImageData(0,copiado,MS,n).data,copiado*MS*4);copiado+=n}return copiado>=MS},recopia=()=>{copiado=0;copia();mapT.needsUpdate=true};
mapT.colorSpace=T3.NoColorSpace;mapT.flipY=false;mapT.generateMipmaps=false;mapT.minFilter=mapT.magFilter=T3.LinearFilter;
const tEsc=new T3.DataTexture(new Uint8Array([0,0,0,255]),1,1);tEsc.needsUpdate=true; // de dia o mapa nem sobe para a placa (4 MB)
const U={uNM:{value:tEsc},uNK:{value:0}},uF={value:1}; // uniforms compartilhados por todos os materiais
const css=(c,e)=>`rgb(${c.map(v=>Math.min(255,Math.round(v*e*255))).join(',')})`;
// o canvas guarda a raiz quadrada da luz (mais degraus no escuro); o shader eleva ao quadrado
const poca=(x,z,r,c,f)=>{const X=mp(x),Z=mp(z),rr=r*KM,g=cx.createRadialGradient(X,Z,0,X,Z,rr);for(let i=0;i<=8;i++){const t=i/8;g.addColorStop(t,css(c,Math.sqrt(f*(Math.exp(-5*t*t)-.0067*t))))}cx.fillStyle=g;cx.fillRect(X-rr,Z-rr,2*rr,2*rr)};
const borrado=(pts,c,e,blur,larg,fechar)=>{cx.save();cx.translate(-4000,0);cx.shadowOffsetX=4000;cx.shadowBlur=blur*KM;cx.shadowColor=css(c,e);cx.beginPath();pts.forEach((p,i)=>i?cx.lineTo(mp(p[0]),mp(p[1])):cx.moveTo(mp(p[0]),mp(p[1])));if(fechar)cx.closePath();
 if(larg){cx.lineWidth=larg*KM;cx.lineJoin=cx.lineCap='round';cx.strokeStyle='#000';cx.stroke()}else{cx.fillStyle='#000';cx.fill()}cx.restore()};

// ---------- postes: fórmula do index.html ("postes de luz") ou, se existir, o InstancedMesh da cena ----------
const formula=()=>{const l=[];for(let k=0;k<14;k++){const i=Math.round((k+.3)*N/14),p=PK.outside(i,W+11);if(p[2]>W+7)l.push([p[0],p[1],Math.atan2(PK.PT[i][0]-p[0],PK.PT[i][1]-p[1])])}return l};
const G=new T3.Group();G.name='noite';G.visible=false;S.add(G);
const dentro=o=>{for(;o;o=o.parent)if(o===G)return 1;return 0};
const achaPostes=()=>{let b=null;S.traverse(o=>{if(!o.isInstancedMesh||dentro(o)||o.count<3||o.count>40)return;const g=o.geometry;g.boundingBox||g.computeBoundingBox();const q=g.boundingBox;if(q.max.y>6&&q.max.y<15&&q.min.y<.6&&q.max.x-q.min.x<4&&q.max.z-q.min.z<4&&(!b||o.count>b.count))b=o});return b};
const achaCasas=()=>{let b=null;S.traverse(o=>{if(!o.isInstancedMesh||dentro(o)||o.count<20)return;let c=0;for(let p=o.parent;p;p=p.parent)if(/casa/i.test(p.name))c=1;if(!c)return;const g=o.geometry;g.boundingBox||g.computeBoundingBox();const q=g.boundingBox;if(q.min.y<.4&&q.max.y>2&&q.max.y<9&&(!b||q.max.y<b.geometry.boundingBox.max.y))b=o});return b};

// ---------- materiais e geometria do grupo (criados uma vez; a geometria é refeita com dispose) ----------
const mLum=new T3.MeshBasicMaterial({color:'#fff'});
const mCone=new T3.ShaderMaterial({forceSinglePass:true,uniforms:{uF},transparent:true,depthWrite:false,side:T3.DoubleSide,blending:T3.AdditiveBlending,fog:false,
 vertexShader:'varying vec3 vN,vP;varying float vH;void main(){vH=position.y/9.;vN=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*m;}',
 fragmentShader:`uniform float uF;varying vec3 vN,vP;varying float vH;void main(){float e=abs(dot(normalize(vN),normalize(vP))),dc=length(vP);float a=(pow(vH,3.)*.17+.012*vH)*pow(e,1.6)*exp(-dc/260.)*smoothstep(14.,38.,dc)*uF;gl_FragColor=vec4(vec3(.82,.9,1.)*a,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
const mHalo=new T3.ShaderMaterial({uniforms:{uF},transparent:true,depthWrite:false,blending:T3.AdditiveBlending,fog:false,
 vertexShader:'attribute vec2 off;attribute vec4 cor;attribute vec2 tam;varying vec2 vO;varying vec4 vC;void main(){vO=off;vC=cor;vec4 m=modelViewMatrix*vec4(position,1.);if(cor.a<0.)vC.rgb*=smoothstep(16.,42.,-m.z);m.xy+=off*max(tam,vec2(-m.z*.011*step(0.,cor.a)));gl_Position=projectionMatrix*m;}',
 fragmentShader:`uniform float uF;varying vec2 vO;varying vec4 vC;void main(){float r=length(vO),a=uF*(exp(-r*r*7.)*.42+smoothstep(.16,0.,r)*1.4*max(vC.a,0.));a*=smoothstep(1.,.7,r);gl_FragColor=vec4(vC.rgb*a,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
let mPoste=null;
const limpa=()=>{for(const o of [...G.children]){G.remove(o);o.geometry&&o.geometry.dispose();o.isInstancedMesh&&o.dispose()}};
// altura da primeira face acima de 2 m, olhando para cima de cada ponto [x,z]: uma passada só por todos os triângulos parados da cena, em fatias.
// (era um raio do three por ponto: 12 raios x ~30 ms no quadro em que a noite ligava)
const TETO=new Map(),ct=(x,z)=>x.toFixed(2)+','+z.toFixed(2),teto=(x,z)=>{const y=TETO.get(ct(x,z));return y===undefined?null:y};
function*tetos(L){const n=L.length,Y=new Float64Array(n).fill(99),X=Float64Array.from(L,p=>p[0]),Z=Float64Array.from(L,p=>p[1]),O=[],M=new T3.Matrix4(),v=V(),bx=new T3.Box3(),T=new Float64Array(9);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,ct_=0;
 for(let i=0;i<n;i++){x0=Math.min(x0,X[i]);x1=Math.max(x1,X[i]);z0=Math.min(z0,Z[i]);z1=Math.max(z1,Z[i])}
 S.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||dentro(o)||/^kart/.test(o.name)||!o.geometry||!o.geometry.attributes.position||o.isInstancedMesh&&o.count>60)return;for(let p=o;p;p=p.parent)if(PK.ks.some(k=>k.g===p))return;O.push(o)});
 for(const o of O){const g=o.geometry,p=g.attributes.position,ix=g.index,m=Array.isArray(o.material)?o.material[0]:o.material,sd=m?m.side:0;if(!g.boundingBox)g.computeBoundingBox();
  for(let k=0,c=o.isInstancedMesh?o.count:1;k<c;k++){M.copy(o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(k,M);M.premultiply(o.matrixWorld)}bx.copy(g.boundingBox).applyMatrix4(M);if(bx.max.y<2||bx.min.y>15.3||bx.max.x<x0||bx.min.x>x1||bx.max.z<z0||bx.min.z>z1)continue;
   const nt=(ix?ix.count:p.count)/3;for(let t=0;t<nt;t++){if(++ct_%1500===0)yield;for(let q=0;q<3;q++){const e=ix?ix.getX(t*3+q):t*3+q;v.fromBufferAttribute(p,e).applyMatrix4(M);T[q*3]=v.x;T[q*3+1]=v.y;T[q*3+2]=v.z}
    const ax=T[0],ay=T[1],az=T[2],bx_=T[3]-ax,by=T[4]-ay,bz=T[5]-az,cx_=T[6]-ax,cy=T[7]-ay,cz=T[8]-az,d=bx_*cz-bz*cx_;if(d>-1e-9&&d<1e-9||sd===0&&d<0||sd===1&&d>0)continue; // d>0: face virada para baixo
    for(let i=0;i<n;i++){const px=X[i]-ax,pz=Z[i]-az,u=(px*cz-pz*cx_)/d;if(u<0||u>1)continue;const w=(bx_*pz-bz*px)/d;if(w<0||u+w>1)continue;const y=ay+u*by+w*cy;if(y>2&&y<=15.3&&y<Y[i])Y[i]=y}}}}
 for(let i=0;i<n;i++)TETO.set(ct(X[i],Z[i]),Y[i]<99?Y[i]:null)}

// halos extras (o que os módulos pedirem por PK.noite.halo): [x,y,z,meia largura,meia altura,[r,g,b],miolo 0..1 ou -1 = só clarão]; mesma chamada dos postes
const HALOS=[];
const N8={on:false,postes:formula(),aoMudar:[],luzes:[],janelas:.5,forca:.56};
let sujo=true,assin='';
// montagem em fatias: roda nas folgas depois da carga (N8._folga); se a noite for pedida antes de acabar, termina na hora
let GER=null,assG='';const assina=()=>(achaPostes()||{}).uuid+'|'+(achaCasas()||{}).uuid;
const monta=()=>{const a=assina();if(!GER||assG!==a){assG=a;GER=montaG()}while(!GER.next().done);GER=null;assin=a};
function*montaG(){limpa();S.updateMatrixWorld(true);sujo=true;
 // postes
 const pm=achaPostes(),M=new T3.Matrix4(),P=V(),Q=new T3.Quaternion(),E=new T3.Euler(),SC=V();let topo=9.1;
 if(pm){const l=[];for(let i=0;i<pm.count;i++){pm.getMatrixAt(i,M);M.premultiply(pm.matrixWorld).decompose(P,Q,SC);E.setFromQuaternion(Q,'YXZ');l.push([P.x,P.z,E.y])}N8.postes=l;topo=pm.geometry.boundingBox.max.y*SC.y}
 else{if(!N8.postes.length)N8.postes=formula();mPoste=mPoste||PK.std('#7d8387',{metalness:.6,roughness:.45});
  const im=new T3.InstancedMesh(PK.merge([PK.TF(PK.cyl(.09,9,8),[0,4.5,0]),PK.TF(PK.box(1.5,.12,.12),[0,9,0]),PK.TF(PK.box(.5,.28,.34),[-.5,8.9,.16],[.5,0,0]),PK.TF(PK.box(.5,.28,.34),[.5,8.9,.16],[.5,0,0])]),mPoste,N8.postes.length);
  N8.postes.forEach((p,i)=>{M.makeRotationY(p[2]||0).setPosition(p[0],0,p[1]);im.setMatrixAt(i,M)});im.userData.dia=1;G.add(im)}
 const yl=topo-.36,L=[]; // emissivos: [matriz, cor]
 const cx4=(x,y,z,ry,sx,sy,sz,c)=>L.push([new T3.Matrix4().compose(V(x,y,z),new T3.Quaternion().setFromEuler(new T3.Euler(0,ry,0)),V(sx,sy,sz)),c]);
 const cones=[],hp=[],ho=[],hi=[],hc=[],ht=[];
 const halo=(x,y,z,l,a,c,m)=>{const k=hp.length/3;[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(q=>{hp.push(x,y,z);ho.push(...q);hc.push(c[0],c[1],c[2],m);ht.push(l,a)});hi.push(k,k+1,k+2,k,k+2,k+3)};
 N8.postes.forEach((p,k)=>{const r=p[2]||0,s=Math.sin(r),c=Math.cos(r);
  for(const o of[-.5,.5])cx4(p[0]+c*o+s*.1,yl,p[1]-s*o+c*.1,r,.46,.07,.32,[7,7.4,8]);
  const g=new T3.CylinderGeometry(.25,7,yl,18,1,true).toNonIndexed(),a=g.attributes.position;g.translate(0,yl/2,0);for(let i=0;i<a.count;i++)a.setZ(i,a.getZ(i)+(1-a.getY(i)/yl)*6.5+.15);g.computeVertexNormals();g.applyMatrix4(M.makeRotationY(r).setPosition(p[0],0,p[1]));cones.push(g);
  halo(p[0]+s*.1,yl-.05,p[1]+c*.1,2.6,2.6,[.9,.95,1],1)});
 HALOS.forEach(h=>halo(...h));
 if(cones.length){const m=new T3.Mesh(PK.merge(cones),mCone);m.renderOrder=3;G.add(m);cones.forEach(g=>g.dispose());
  const h=new T3.BufferGeometry();h.setAttribute('position',new T3.Float32BufferAttribute(hp,3));h.setAttribute('off',new T3.Float32BufferAttribute(ho,2));h.setAttribute('cor',new T3.Float32BufferAttribute(hc,4));h.setAttribute('tam',new T3.Float32BufferAttribute(ht,2));h.setIndex(hi);const hm=new T3.Mesh(h,mHalo);hm.frustumCulled=false;hm.renderOrder=4;G.add(hm)}
 // boxes: fita de LED quente sob a cobertura (altura achada por raio para cima, sem depender do galpão antigo)
 const B0=PK.B0,BD=PK.BD,BL=PK.BL,dx=BD.x/BL,dz=BD.z/BL;let nx=-dz,nz=dx;{const c=PK.PIT.reduce((a,p)=>[a[0]+p[0]/PK.PIT.length,a[1]+p[1]/PK.PIT.length],[0,0]);if((c[0]-B0.x-BD.x/2)*nx+(c[1]-B0.z-BD.z/2)*nz<0){nx=-nx;nz=-nz}}
 const ry=Math.atan2(-dz,dx);N8.tetoBox=null;yield;TETO.clear();{const L=[];for(let k=0;k<8;k++){const t=(k+.5)/8*BL;L.push([B0.x+dx*t+nx*2.4,B0.z+dz*t+nz*2.4])}L.push(PK.side(0,2.3),PK.side(0,-2.3));yield*tetos(L)}yield;
 for(let k=0;k<8;k++){const t=(k+.5)/8*BL,x=B0.x+dx*t+nx*2.4,z=B0.z+dz*t+nz*2.4,y=teto(x,z);if(y==null||y>8)continue;N8.tetoBox=y;cx4(x,y-.07,z,ry,BL/8*.62,.06,.14,[4.2,2.5,1.05])}
 // pórtico: barra de LED branca sob a travessa
 {const a=PK.side(0,2.3),b=PK.side(0,-2.3),t=PK.TG[0],r=Math.atan2(t[0],t[1]);for(const q of[a,b]){const y=teto(q[0],q[1]);if(y!=null)cx4(q[0],y-.06,q[1],r,3.6,.06,.12,[8,8,7.4])}}
 // janelas acesas em parte das casas (se as casas forem um InstancedMesh num grupo "casas")
 const casas=achaCasas(),porta=[];
 if(casas&&N8.janelas>0){const q=casas.geometry.boundingBox,H=new T3.Matrix4(),T=new T3.Matrix4(),lx=q.max.x-q.min.x,lz=q.max.z-q.min.z,hy=q.min.y+(q.max.y-q.min.y)*.56,mz=(q.min.z+q.max.z)/2,mx=(q.min.x+q.max.x)/2,ww=1.7,hh=1.15,es=V(1,1,1);
  for(let i=0;i<casas.count;i++){const h=Math.sin(i*12.9898+4.1)*43758.5453,f=h-Math.floor(h);if(f>N8.janelas)continue;casas.getMatrixAt(i,H);H.premultiply(casas.matrixWorld);P.setFromMatrixPosition(H);if(Math.hypot(P.x,P.z)>330)continue;
   const g=f/N8.janelas,cor=g*7%1<.22?[1.05,1.3,1.6]:[1.7,1.02,.42];
   const lg=lx<lz,cmp=lg?lz:lx,jan=(ax,lado,u)=>{(ax?T.compose(V(lado>0?q.max.x:q.min.x,hy,mz+u*lz),Q.identity(),es.set(.08,hh,ww)):T.compose(V(mx+u*lx,hy,lado>0?q.max.z:q.min.z),Q.identity(),es.set(ww,hh,.08)));L.push([H.clone().multiply(T),cor])};
   [1,-1].forEach((lado,k)=>{if(g*(k?3:5)%1>.25)jan(lg?1:0,lado,(g*(k?29:41)%1-.5)*.5);if(g*(k?11:19)%1>.3){jan(lg?0:1,lado,(g*(k?23:37)%1<.5?-.22:.22));
     const e=H.elements,ax=lg?8:0,l=Math.hypot(e[ax],e[ax+2])||1;porta.push([P.x+e[ax]/l*lado*(cmp/2+2.5),P.z+e[ax+2]/l*lado*(cmp/2+2.5)])}})}}
 N8._porta=porta;
 if(L.length){const im=new T3.InstancedMesh(new T3.BoxGeometry(1,1,1),mLum,L.length),c=new T3.Color();L.forEach((l,i)=>{im.setMatrixAt(i,l[0]);im.setColorAt(i,c.setRGB(...l[1]))});im.frustumCulled=false;G.add(im)}
 yield;
 // mapa de luz
 cx.globalCompositeOperation='source-over';cx.fillStyle='#000';cx.fillRect(0,0,MS,MS);cx.globalCompositeOperation='lighter';
 borrado(PK.PT,FRIO,.4,9,2*W+7,true);yield;borrado(PK.PIT,FRIO,.26,5,7);yield;
 for(const p of N8.postes){const r=p[2]||0;poca(p[0]+Math.sin(r)*10,p[1]+Math.cos(r)*10,34,FRIO,.85);poca(p[0]+Math.sin(r)*4,p[1]+Math.cos(r)*4,10,FRIO,.1);yield}
 {const a=[B0.x-dx*1-nx*2.5,B0.z-dz*1-nz*2.5],b=[B0.x+BD.x+dx*1-nx*2.5,B0.z+BD.z+dz*1-nz*2.5];borrado([a,b,[b[0]+nx*10,b[1]+nz*10],[a[0]+nx*10,a[1]+nz*10]],QUENTE,.8,3.5)}yield;
 poca(PK.PT[0][0],PK.PT[0][1],16,[1,.97,.9],.6);
 for(let i=0;i<porta.length;i++){poca(porta[i][0],porta[i][1],7,QUENTE,.3);if(i%6===5)yield}
 N8.luzes.forEach(l=>poca(l[0],l[1],l[2],l[3],l[4]));
 copiado=0;while(!copia(128))yield;
 mapT.needsUpdate=true;sujo=false}

// ---------- injeção nos materiais iluminados ----------
const feito=new WeakMap(),k0=T3.Material.prototype.customProgramCacheKey;
const D=(7/SPAN).toFixed(5);
const FRAG=`if(uNK>0.){vec2 nu=vNW.xz/${SPAN.toFixed(1)}+.5;vec3 nc=texture2D(uNM,nu).rgb;float e0=nc.r+nc.g+nc.b,ex=dot(texture2D(uNM,nu+vec2(${D},0.)).rgb,vec3(1.)),ez=dot(texture2D(uNM,nu+vec2(0.,${D})).rgb,vec3(1.));
vec3 nl=normalize(vec3((ex-e0)*1.6,1.,(ez-e0)*1.6)),nn=inverseTransformDirection(normal,viewMatrix);
nc*=nc;nc/=1.+.45*max(nc.r,max(nc.g,nc.b));
float nq=1.-smoothstep(9.,17.,vNW.y);
#ifdef LZ
nq*=lzNoite(nn);
#endif
reflectedLight.directDiffuse+=nc*(uNK*1.18*max(dot(nn,nl)*.72+.28,0.)*nq)*material.diffuseColor;}
#ifdef LZ
LZ_FIM
#endif
`;
function injeta(m){if(!m||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial)||feito.get(m)===m.onBeforeCompile)return;
 const velho=m.onBeforeCompile,chave=m.customProgramCacheKey;
 const novo=function(s,r){velho&&velho.call(this,s,r);s.uniforms.uNM=U.uNM;s.uniforms.uNK=U.uNK;const X=N8.ext,L=X&&N8.leve&&X.leve;if(X)Object.assign(s.uniforms,L?L.U:X.U);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vNW;').replace('#include <project_vertex>','#include <project_vertex>\n{vec4 nw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nnw=instanceMatrix*nw;\n#endif\nvNW=(modelMatrix*nw).xyz;}');if(L){s.uniforms.uEI={value:this.envMapIntensity===undefined?1:this.envMapIntensity};s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vNW;uniform sampler2D uNM;uniform float uNK;\n'+(N8.leveQ?'#define LVQ\n':'')+L.pars);L.troca(s);return}
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vNW;uniform sampler2D uNM;uniform float uNK;'+(X?X.pars:'')).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+(X?FRAG.replace('LZ_FIM',X.fim):FRAG.replace('LZ_FIM','')));if(X)X.troca(s)};
 m.onBeforeCompile=novo;m.customProgramCacheKey=function(){return(chave===k0?String(velho):chave.call(this))+(N8.ext?N8.leve?N8.leveQ?'|leve+':'|leve':'|luz':'|noite')};feito.set(m,novo);m.needsUpdate=true}
// percorre a cena sem criar lixo (é chamado de tempos em tempos pelo m_luz.js)
const injetaObj=o=>{if(!o.isMesh||dentro(o)&&!o.userData.dia)return;const m=o.material;if(Array.isArray(m))for(let i=0;i<m.length;i++)injeta(m[i]);else injeta(m)};
const injetaTudo=()=>S.traverse(injetaObj);
// troca entre o shader leve (níveis 0 e 1) e o completo: marca tudo o que já foi injetado; o three guarda os dois programas
const remarca=()=>S.traverse(o=>{const m=o.material;if(!m)return;for(const q of Array.isArray(m)?m:[m])if(feito.has(q))q.needsUpdate=true});

// ---------- ambiente de reflexo noturno (feito uma vez e guardado) ----------
let envN=null,envD=null;
function ambiente(){if(envN)return envN;const e=new T3.Scene(),gs=new T3.SphereGeometry(50,24,12),gp=new T3.SphereGeometry(1,8,6),mm=new T3.MeshBasicMaterial({color:new T3.Color(26,28,31)}),nt=sky.uniforms.nt.value;sky.uniforms.nt.value=1;
 e.add(new T3.Mesh(gs,sky));for(let k=0;k<9;k++){const a=k*2.4+.4,el=.5+((k*5)%4)*.16,q=new T3.Mesh(gp,mm);q.position.set(Math.cos(a)*Math.cos(el)*40,Math.sin(el)*40,Math.sin(a)*Math.cos(el)*40);q.scale.setScalar(k%3?1.5:2.3);e.add(q)}
 const pm=new T3.PMREMGenerator(R);envN=pm.fromScene(e,0,.1,100).texture;pm.dispose();gs.dispose();gp.dispose();mm.dispose();sky.uniforms.nt.value=nt;return envN}

// ---------- liga / desliga ----------
const guard=new Map(),basic=new WeakMap();let dia=null;
const karts=on=>PK.ks.forEach(k=>k.g.traverse(o=>{const m=o.material;if(!o.isMesh||!m||!m.isMeshBasicMaterial||m.transparent)return;if(on&&!basic.has(m)){basic.set(m,m.color.clone());m.color.multiplyScalar(.5)}else if(!on&&basic.has(m)){m.color.copy(basic.get(m));basic.delete(m)}}));
// m_luz.js comanda as três horas: k = quanto os refletores estão acesos (0 a 1); avisa(on) = é noite?
N8._k=k=>{if(k>0&&(sujo||assina()!==assin))monta();N8.k=k;U.uNK.value=N8.forca*k;if(!(k>0)&&U.uNM.value===mapT){U.uNM.value=tEsc;mapT.dispose();mapT.needsUpdate=true}else if(k>0)U.uNM.value=mapT;uF.value=Math.pow(k,1.35);mLum.color.setScalar(Math.min(1,.25+k));G.visible=k>0||G.children.some(o=>o.userData.dia);G.children.forEach(o=>{o.visible=k>0||!!o.userData.dia})};
N8._avisa=on=>{if(on===N8.on)return;N8.on=on;karts(on);N8.aoMudar.forEach(f=>{try{f(on)}catch(e){console.error('PK.noite.aoMudar',e)}})};N8._tudo=injetaTudo;N8._remarca=remarca;N8._U=U;
function set(on){on=!!on;if(PK.luz){PK.luz.set(on?'noite':'dia');return}if(on===N8.on)return;N8.on=on;
 if(on){const a=(achaPostes()||{}).uuid+'|'+(achaCasas()||{}).uuid+'|'+S.children.length;if(sujo||a!==assin){monta();assin=(achaPostes()||{}).uuid+'|'+(achaCasas()||{}).uuid+'|'+S.children.length;U.uNM.value=mapT}
  injetaTudo();
  dia={exp:R.toneMappingExposure,fog:S.fog&&{c:S.fog.color.clone(),n:S.fog.near,f:S.fog.far},bg:PK.$('st').style.background};envD=S.environment;
  S.traverse(o=>{if(!o.isLight||dentro(o)||guard.has(o))return;if(o.isHemisphereLight){guard.set(o,{i:o.intensity,c:o.color.clone(),g:o.groundColor.clone()});o.color.set('#31466f');o.groundColor.set('#15181f');o.intensity=.6}
   else if(o.isDirectionalLight){guard.set(o,{i:o.intensity,c:o.color.clone()});o.color.set('#9fb6ea');o.intensity*=.085}
   else if(o.isAmbientLight){guard.set(o,{i:o.intensity,c:o.color.clone()});o.color.set('#31466f');o.intensity*=.2}});
  S.environment=ambiente();sky.uniforms.nt.value=1;R.toneMappingExposure=1.05;if(S.fog){S.fog.color.setRGB(.052,.055,.08);S.fog.near=150;S.fog.far=1100}PK.$('st').style.background='#0b0f1a';
  U.uNK.value=N8.forca;G.visible=true;G.children.forEach(o=>{if(o.userData.dia)o.visible=true});karts(true)}
 else{guard.forEach((v,o)=>{o.intensity=v.i;o.color.copy(v.c);v.g&&o.groundColor.copy(v.g)});guard.clear();
  if(S.environment===envN)S.environment=envD;sky.uniforms.nt.value=0;if(dia){R.toneMappingExposure=dia.exp;if(S.fog&&dia.fog){S.fog.color.copy(dia.fog.c);S.fog.near=dia.fog.n;S.fog.far=dia.fog.f}PK.$('st').style.background=dia.bg}
  U.uNK.value=0;karts(false);G.visible=G.children.some(o=>o.userData.dia);G.children.forEach(o=>{o.visible=!!o.userData.dia})}
 N8.aoMudar.forEach(f=>{try{f(on)}catch(e){console.error('PK.noite.aoMudar',e)}});
 if(btn)btn.setAttribute('aria-pressed',on)}
PK.HOOK.setup.push(()=>{if(N8.ext)injetaTudo();else if(N8.on)injetaTudo();if(N8.on)karts(true)});

// ---------- interface ----------
// PK.noite.on            leitura: noite ligada?
// PK.noite.set(bool)     liga/desliga por código (o botão acompanha)
// PK.noite.postes        [[x,z,giro],...] refletores (giro = rotação Y; o poste olha para a pista)
// PK.noite.aoMudar       lista de fn(on): chamada depois de cada troca (acenda aqui seus emissivos/luzes)
// PK.noite.luz(x,z,raio,cor,forca)  acrescenta uma poça de luz ao mapa (cor [r,g,b] 0..1 ou '#hex'; forca ~0,2 a 1,2); devolve o registro
// PK.noite.halo(x,y,z,meiaLargura,meiaAltura,[r,g,b],miolo)  clarão que olha para a câmera (miolo 1 = lâmpada; -1 = só o clarão, ex.: atrás de uma tela);
//                        entra na mesma chamada dos halos dos postes. Aceso só à noite e no fim de tarde
// PK.noite.refazer()     refaz postes, LEDs, janelas e mapa (chame se mudou postes/casas/cobertura depois de ligar)
// PK.noite.forca         ganho geral das poças (padrão 0,62); PK.noite.janelas = fração de casas acesas
// PK.noite.injeta(mat)   aplica o mapa de luz a um material criado depois (feito sozinho ao ligar e a cada setup)
// PK.noite.mapa          {tex, span} textura do mapa de luz (u=x/span+.5, v=z/span+.5; valor = raiz da luz)
Object.assign(N8,{k:0,ext:null,leve:false,leveQ:false,set:on=>{set(on);PK.redraw()},mapa:{tex:mapT,span:SPAN},injeta,grupo:G,
 luz:(x,z,raio=10,cor=QUENTE,forca=.6)=>{if(typeof cor==='string'){const c=new T3.Color(cor);cor=[c.r,c.g,c.b].map(v=>Math.sqrt(v))}const l=[x,z,raio,cor,forca];N8.luzes.push(l);if((N8.on||N8.k)&&!sujo){poca(...l);recopia()}else sujo=true;return l},
 halo:(x,y,z,l=2,a=l,cor=[1,.75,.45],miolo=1)=>{HALOS.push([x,y,z,l,a,cor,miolo]);sujo=true;GER=null},
 refazer:()=>{sujo=true;if(N8.on||N8.k){monta();injetaTudo();U.uNK.value=N8.forca*(N8.k||1);G.children.forEach(o=>o.visible=true);PK.redraw()}}});
// folga(ms) → true quando a noite está pronta: monta em fatias e pede ao núcleo para compilar o que é só da noite
N8._folga=ms=>{const c=performance.now();if(!GER){const a=assina();if(!sujo&&a===assin)return true;assG=a;GER=montaG()}
 do{if(GER.next().done){GER=null;assin=assG;for(const o of G.children){o.visible=N8.k>0||!!o.userData.dia;if(PK.compila)PK.compila(o)}return true}}while(performance.now()-c<ms);return false};
PK.noite=N8;
let btn=null;addEventListener('load',()=>{if(PK.luz)return;btn=PK.toggle('Noite',false,on=>set(on));if(/noite/.test(location.hash))N8.set(true)}); // com m_luz.js o botão é de três estados e fica lá
})();
