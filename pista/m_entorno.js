// m_entorno.js — terreno e vizinhança do Kartódromo de Várzea Grande (substitui chao, cerca, arvores, casas).
// Script clássico; usa window.PK e PK.leve (m_boxes.js). Tudo procedural (canvas + geometria), sem recurso externo.
// Rodada 4: UM cenário só para os 4 níveis. Perto da pista em 3D; as quadras vizinhas em volumes simples; árvores em cartões (modelo
// completo só ao lado da câmera); além disso, chão pintado e um anel de horizonte pintado. O nível só muda quantidades e a nitidez do chão.
// Montado em fatias curtas (PK.espera / PK.respira) para não travar a página na carga.
// Fonte das posições: ref/LEVANTAMENTO.md + ref/mapa.json (foto aérea). O que a foto não mostra está marcado "estimado".
// Interface: PK.entorno = {h(x,z) altura do chão, zona(x,z), KART (polígono do terreno), postes (refletores), ruas}.
(function(){'use strict';
const PK=window.PK;if(!PK||PK.entorno)return;const T0=performance.now();
// fatias: P_() devolve a vez ao navegador quando a fatia passou de LIM ms (na carga 28; na troca de nitidez, com a corrida andando, 5)
const resp=PK.respira||(()=>0);let LIM=28,tF=performance.now();const P_=async()=>{if(performance.now()-tF>LIM){await resp();tF=performance.now()}};
const corpo=(async()=>{
const {T3,S}=PK,PT=PK.PT,N=PT.length,W=PK.W;
// ---------- remove os grupos antigos (com texturas e materiais, para devolver memória ao celular) ----------
['chao','cerca','arvores','casas'].forEach(n=>{const g=PK.GRS[n];if(!g)return;g.traverse(o=>{const m=o.material;if(m){m.map&&m.map.dispose();m.dispose()}});PK.off(n)});

// ---------- utilidades ----------
let sd=20270905;const rnd=()=>{const p=sd*16807;sd=p-Math.floor(p/2147483647)*2147483647;return sd/2147483647},rr=(a,b)=>a+rnd()*(b-a),pick=a=>a[(rnd()*a.length)|0];
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),sst=(a,b,v)=>{v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const hsh=(x,y)=>{const h=Math.sin(x*127.1+y*311.7)*43758.5453;return h-Math.floor(h)};
const HK=new Int32Array(65536).fill(1<<30),HL=new Int32Array(65536),HV=new Float64Array(65536),hsi=(x,y)=>{const k=(Math.imul(x,7919)^Math.imul(y,104729))&65535;if(HK[k]===x&&HL[k]===y)return HV[k];HK[k]=x;HL[k]=y;return HV[k]=hsh(x,y)};
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return(hsi(i,j)*(1-u)+hsi(i+1,j)*u)*(1-v)+(hsi(i,j+1)*(1-u)+hsi(i+1,j+1)*u)*v};
const fbm=(x,y)=>vn(x,y)*.55+vn(x*2.1+7.3,y*2.1+3.1)*.3+vn(x*4.3+1.7,y*4.3+9.2)*.15;
const C3=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)],mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t];
const lin=h=>{const c=new T3.Color(h);return[c.r,c.g,c.b]};
const inP=PK.inPoly,ni=g=>g.index?g.toNonIndexed():g;
const dSeg=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=cl(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);const p=x-a[0]-dx*t,q=z-a[1]-dz*t;return Math.sqrt(p*p+q*q)};
const dLine=(x,z,L)=>{let d=1e18;for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1],dx=b[0]-a[0],dz=b[1]-a[1];let t=((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1);t=t<0?0:t>1?1:t;const p=x-a[0]-dx*t,q=z-a[1]-dz*t,e=p*p+q*q;if(e<d)d=e}return Math.sqrt(d)};
const dPoly=(x,z,P)=>{if(inP(P,x,z))return 0;let d=1e9;for(let i=0;i<P.length;i++)d=Math.min(d,dSeg(x,z,P[i],P[(i+1)%P.length]));return d};
const resamp=(L,st)=>{const o=[];for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/st)),tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;for(let k=0;k<n;k++)o.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,tx,tz])}const a=L[L.length-2],b=L[L.length-1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);o.push([b[0],b[1],(b[0]-a[0])/l,(b[1]-a[1])/l]);return o};
const ext=(L,d0,d1)=>{const o=L.map(p=>p.slice());if(d0){const a=L[0],b=L[1],l=Math.hypot(a[0]-b[0],a[1]-b[1]);o.unshift([a[0]+(a[0]-b[0])/l*d0,a[1]+(a[1]-b[1])/l*d0])}if(d1){const a=L[L.length-1],b=L[L.length-2],l=Math.hypot(a[0]-b[0],a[1]-b[1]);o.push([a[0]+(a[0]-b[0])/l*d1,a[1]+(a[1]-b[1])/l*d1])}return o};

// ---------- malha do bairro: eixo "a" ao longo da R. Jacó (lés-nordeste), "b" ao longo da rua a oeste (sul-sudeste) ----------
const J=[-62,113],UA=[.934,-.357],VB=[.357,.934],GA=Math.atan2(.357,.934); // J = cruzamento sudoeste
const AB=(x,z)=>{x-=J[0];z-=J[1];return[x*UA[0]+z*UA[1],x*VB[0]+z*VB[1]]},XZ=(a,b)=>[J[0]+a*UA[0]+b*VB[0],J[1]+a*UA[1]+b*VB[1]];
const BS=[-328.5,-266,-203.5,-141,-62.5,0,62.5,125,187.5,250,312.5,375,437.5,500,562.5,625,687.5,750,812.5,875,937.5,1000],AS=[-4,-134,-264,-394,-524,-654,-784,-914,-1044,-1174];
// terreno do kartódromo (divisas lidas na foto; norte = estimado, a foto acaba em z=-103)
const DIV_S=[[-60,107],[10,80],[80,53],[127,35.5]],DIV_L=[[127,35.5],[112.1,2.8],[98.9,-26.2]];
const KART=[[-60,107],[10,80],[80,53],[127,35.5],[112.1,2.8],[98.9,-26.2],[94,-37],[91.5,-43],[62,-43],[57,-63],[20,-67],[-8,-77],[-20,-98],[-126,-99],[-122,-60],[-113,-30],[-102,0],[-91,30]];
const BALDIO=[[57,-63],[62,-43],[91.5,-43],[72,-103],[66,-103],[62,-70]];
const aMil=b=>211.4+.054*(b-2.7);
// zonas: K kartódromo, L loteamento, M mata, N capim alto/arbustos (norte), B baldio, E cerrado ralo (leste), C cerrado/pasto distante
const zona=(x,z)=>{if(inP(KART,x,z))return'K';const q=AB(x,z),a=q[0],b=q[1];
 if(a<(b<0?-9.5:-5.5))return b>-141||(a<-139&&b>-334)?'L':(b>-520?'N':'C');
 if(b>5.5)return a>7&&a<430&&b<345&&Math.abs(a-212)>8?'M':'C';
 if(a>aMil(b)+7)return a<520&&b>-420?'E':'C';
 if(inP(BALDIO,x,z))return'B';
 return b>-430?'N':'C'};

// ---------- ruas (eixos em metros; as do levantamento primeiro, depois a continuação estimada da malha) ----------
const TERRA={base:'#aa6f50',tons:['#9e6446','#b27a5a','#b98468','#a4694b','#ad6a48'],claro:'#c8a086',po:'#bc9c7e',poca:'#cdb299'};
const SAIBRO={base:'#b48a6c',tons:['#aa7f62','#bb9274','#c29a7c','#a87a5c'],claro:'#cdaa8e',po:'#c9aa8c',poca:'#d6bfa8'}; // ruas internas: terra clara/asfalto gasto empoeirado
const RUAS=[
 {n:'R. Jacó (leste)',p:ext([[-62,113],[0,90.5],[40,76],[80,61],[120,46],[137,40],[150,34]],0,1100),w:11,t:TERRA},
 {n:'Av. Mil',p:ext([[75,-100],[92,-60],[101.5,-37],[118.3,0],[136.5,40],[145,60]],1100,1100),w:12,t:TERRA},
 {n:'rua a oeste',p:[[-118,-30],[-108,0],[-97,30],[-86,60],[-72,95],[-62,113]],w:11,t:TERRA},
 {n:'continuação sul',p:ext([[-62,113],[-52,135],[-44,155]],0,1100),w:10,t:TERRA},
 {n:'trilha noroeste',p:ext([[-118,-30],[-116,-45],[-119,-60],[-122,-80],[-127,-105]],0,420),w:3.6,t:TERRA,tr:1},
 {n:'R. Jacó (oeste)',p:[J,XZ(-1300,0)],w:9,t:TERRA},
 {n:'R. 29',p:[XZ(-7,-62.5),XZ(-1300,-62.5)],w:8,t:SAIBRO},
 {n:'rua do fundo',p:[XZ(-8,-141),XZ(-1300,-141)],w:7,t:SAIBRO},
];
for(let i=0;i<3;i++)RUAS.push({p:[XZ(-134,BS[i]),XZ(-1300,BS[i])],w:8,t:SAIBRO});
for(let i=6;i<BS.length;i++)RUAS.push({p:[XZ(0,BS[i]),XZ(-1300,BS[i])],w:8,t:i%3?SAIBRO:TERRA});
for(let j=1;j<AS.length;j++)RUAS.push({p:[XZ(AS[j],j===1?-141:-333),XZ(AS[j],1100)],w:9,t:j%2?SAIBRO:TERRA});
RUAS.push({p:[XZ(218,-150),XZ(420,-170),XZ(700,-120),XZ(1300,-160)],w:6,t:TERRA},{p:[XZ(214,-330),XZ(60,-360),XZ(-200,-480),XZ(-700,-560)],w:5,t:TERRA},{p:[XZ(430,0),XZ(470,200),XZ(440,420),XZ(520,900)],w:6,t:TERRA},{p:[XZ(-8,345),XZ(430,352),XZ(900,330)],w:7,t:TERRA});
// faixa de terra atrás dos boxes (entra pela Av. Mil) e caminhos
const EST=[[-56,24],[-46,10],[-30,2],[-10,-7],[10,-16],[28,-23],[45,-32],[70,-37],[100,-37]];
const caixa=L=>{const b=[1e9,-1e9,1e9,-1e9];for(const p of L){b[0]=Math.min(b[0],p[0]);b[1]=Math.max(b[1],p[0]);b[2]=Math.min(b[2],p[1]);b[3]=Math.max(b[3],p[1])}return b};
const dRua=(x,z)=>{let d=1e9;for(const r of RUAS){const b=r.bb||(r.bb=caixa(r.p));const ux=Math.max(b[0]-x,x-b[1],0),uz=Math.max(b[2]-z,z-b[3],0);if(Math.sqrt(ux*ux+uz*uz)-r.w/2>=d)continue;const e=dLine(x,z,r.p)-r.w/2;if(e<d)d=e}return d};

// ---------- relevo: ondulação suave só fora do kartódromo (zero no terreno da pista e até ~15 m além da divisa) ----------
const GN=512,SEG=32,HG=new Float32Array((SEG+1)*(SEG+1));
for(let j=0;j<=SEG;j++)for(let i=0;i<=SEG;i++){const x=-GN/2+i*GN/SEG,z=-GN/2+j*GN/SEG,m=sst(15,60,dPoly(x,z,KART))*sst(GN/2,GN/2-34,Math.max(Math.abs(x),Math.abs(z)));
 HG[j*(SEG+1)+i]=m*((fbm(x/58+3.3,z/58+1.1)-.5)*1.05+(fbm(x/31,z/31+8)-.5)*.2)}
const hAt=(x,z)=>{const u=(x+GN/2)/GN*SEG,v=(z+GN/2)/GN*SEG;if(u<0||v<0||u>=SEG||v>=SEG)return 0;const i=u|0,j=v|0,f=u-i,g=v-j,k=j*(SEG+1)+i;return(HG[k]*(1-f)+HG[k+1]*f)*(1-g)+(HG[k+SEG+1]*(1-f)+HG[k+SEG+2]*f)*g};

await P_();
// ---------- lotes e casas do loteamento (gerados uma vez; servem à pintura do chão e às casas 3D) ----------
const PAREDE=['#e4ddcd','#d9d0bd','#ece6d8','#cfc8ba','#bdb6a8','#e6d6b4','#d3dfcc','#cbd9e3','#e8c9b6','#ead99f','#d2ae92','#c9c2b4'];
const TELHA=['#ddd0b6','#e6dac2','#d4c6ac','#cdbfa7','#e0d4bc','#d7cbb4','#d8cdb7','#b4b0a6','#a7a49c','#c3bfb4','#b38062','#bf9478'];
const QUINTAL=['#b09a82','#a48e76','#b9a58c','#9e8870','#aa947a','#988268','#93906c','#b5a188','#a8a39a','#9f978c'];
const LOTES=[];
for(let j=0;j<AS.length-1;j++)for(let i=0;i<BS.length-1;i++){if(i<3&&j===0)continue;
 const b0=BS[i]+(i===3?4:4.5),b1=BS[i+1]-4.5,aMax=j===0?(BS[i+1]<=0?-10.5:-6.5):AS[j]-5,aMin=AS[j+1]+5,c=XZ((aMin+aMax)/2,(b0+b1)/2);if(Math.hypot(c[0],c[1])>1250)continue;
 const n=Math.round((aMax-aMin)/10.2),w=(aMax-aMin)/n,mid=(b0+b1)/2;
 for(let k=0;k<n;k++)for(let s=0;s<2;s++){const a0=aMin+k*w,dir=s?-1:1,bF=s?b1:b0,dep=Math.abs(mid-bF),L={a0,a1:a0+w,bF,bB:mid,dir,q:pick(QUINTAL),k,n,t3:j===0&&k>=n-9&&b0>-142&&b1<126};
  const vazio=j===0&&i===4&&k>=n-3?.5:.05; // perto da rua a oeste a foto mostra pátios murados quase vazios
  if(rnd()>vazio){const cheia=rnd()<.62,hw=cheia?w-.16:w*rr(.74,.9),hl=rr(8.5,Math.min(14,dep*.55)),gir=false,sx=hw/7,sz=hl/10,rec=rnd()<.35?rr(.1,.6):rr(1.6,4.6),lado=rnd()<.5,gap=cheia?.08:.12; // foto: telhados quase contínuos, colados à rua e uns nos outros
   const ac=lado?a0+gap+hw/2:a0+w-gap-hw/2,bc=bF+dir*(rec+hl/2),p=XZ(ac,bc),t=rnd(),cob=t<.76?0:t<.85?1:2; // 0 fibrocimento, 1 cerâmica desbotada, 2 laje
   L.h={a:ac,b:bc,hw,hl,x:p[0],z:p[1],sx,sz,sy:rr(.93,1.1),rot:GA+(dir>0?Math.PI:0),gir,cob,par:pick(PAREDE),tel:cob===1?pick(['#dcae92','#d3a287','#e0bca2']):cob===2?pick(['#b7b1a4','#a9a499','#c6bfb0']):TELHA[(rnd()*10)|0],d:Math.hypot(p[0],p[1])};
   if(rnd()<.88){const aw=hw*rr(.45,.98),al=rr(3.5,Math.min(8,Math.max(4,dep-rec-hl-4)));L.ax={a:lado?ac-hw/2+aw/2:ac+hw/2-aw/2,b:bc+dir*(hl/2+al/2-.05),w:aw,l:al,hy:rr(2.2,2.75)}}
   L.muro=rnd()<.92?rr(1.7,2.4):0;L.rec=rec;L.mc=pick(['#c4bcae','#d3cbbc','#e0d8c8','#b5aea2','#b98b6c','#d8d2c6']);
   if(rnd()<.1)L.arv=[a0+w*rr(.25,.75),mid-dir*rr(2.5,6)];
   else if(rnd()<.66&&dep-rec-hl-(L.ax?L.ax.l:0)>6){const hw2=w*rr(.5,.96),ea=lado?a0+w-.1-hw2/2:a0+.1+hw2/2,hl2=rr(3.6,5),eb=mid-dir*(hl2/2+.3),q=XZ(ea,eb);L.ed={a:ea,b:eb,hw:hw2,hl:hl2,x:q[0],z:q[1],sx:hw2/7,sz:hl2/10,sy:rr(.84,.92),cob:rnd()<.85?0:2,rot:GA+(dir>0?Math.PI:0),par:rnd()<.6?L.h.par:pick(PAREDE),tel:TELHA[(rnd()*9)|0],d:Math.hypot(q[0],q[1])}}}
  else L.muro=rnd()<.6?rr(1.4,2.1):0,L.mc='#a9a297';
  LOTES.push(L)}}
// chácaras/casas soltas no cerrado (estimado)
const SOLTAS=[[172,-28,.3],[196,22,1.2],[236,-74,2.1],[258,44,.2],[204,-128,.9],[150,-150,.5],[-10,-190,.1],[60,-230,2.4]].map(v=>({x:v[0],z:v[1],sx:rr(.9,1.05),sz:rr(.85,1.15),sy:1,rot:v[2],par:pick(PAREDE),tel:pick(TELHA),hw:7,hl:10,d:Math.hypot(v[0],v[1]),solta:1}));
// =====================================================================================================
//  CHÃO PINTADO
// =====================================================================================================
const SPR={},spr=c=>SPR[c]||(SPR[c]=PK.cvs(32,32,x=>{const g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,c+'ff');g.addColorStop(.45,c+'b8');g.addColorStop(1,c+'00');x.fillStyle=g;x.fillRect(0,0,32,32)}));
const K_SECO=C3('#868858'),K_VERDE=C3('#6a8246'),K_PALHA=C3('#a0966a'),K_TERRA=C3('#a98562'),L1=C3('#c4ae90'),L2=C3('#b39a7c'),M1=C3('#2f4a28'),M2=C3('#3c5a30'),N1=C3('#5b7a42'),N2=C3('#74894c'),NE=C3('#41603a'),
 E1=C3('#bd9a72'),E2=C3('#9a9a5c'),B1=C3('#b39570'),B2=C3('#8f9658'),P1=C3('#a6a06c'),P2=C3('#6f8a4a'),MF1=C3('#3f6a34'),MF2=C3('#4f7c3c');
const FARC='#8f9560'; // cor média do horizonte (anel liso além do mapa distante)
function corBase(x,z,far){const wx=x+(fbm(x/19+3,z/19)-.5)*12,wz=z+(fbm(x/19,z/19+5)-.5)*12,zn=zona(wx,wz),n1=fbm(x/38,z/38),n2=fbm(x/9+11,z/9+4),n3=fbm(x/150+2,z/150+7);
 switch(zn){
  case'K':{let c=mix(K_SECO,K_VERDE,cl(sst(.36,.66,n1)+(x>40&&z>-5?.35:0)+(z<-80?.3:0),0,1));c=mix(c,K_PALHA,sst(.52,.78,n2)*.65);return mix(c,K_TERRA,sst(.64,.8,fbm(x/6+5,z/6+9))*.6)}
  case'L':return mix(L1,L2,n2);
  case'M':return far?mix(MF1,MF2,n2):mix(M1,M2,n2);
  case'N':{let c=mix(N1,N2,n2);c=mix(c,NE,sst(.55,.75,n1)*.75);return mix(c,P1,sst(.6,.85,n3)*.5)}
  case'B':return mix(mix(B1,B2,sst(.4,.62,n1)),K_TERRA,sst(.55,.8,n2)*.6);
  case'E':{let c=mix(E1,E2,sst(.42,.62,n1));return mix(c,N1,sst(.6,.78,n2)*.65)}
  default:{let c=mix(P1,P2,sst(.35,.7,n3));c=mix(c,E1,sst(.58,.8,n1)*.55);return mix(c,NE,sst(.66,.82,fbm(x/70+9,z/70))*.6)}}}

// pinta o mapa do chão (assíncrona: anda em fatias). ras = rascunho da abertura: o MESMO desenho (mesma sequência de sorteio) sem o granulado fino e o
// pedrisco, que não se veem da vista aérea da primeira imagem, e com o fundo de cor em 4 m em vez de 2; o completo é pintado logo depois
const pula=n=>{while(n-->0)rnd()};
async function pinta(x,G,R,far,ras){const k=R/G,BR=far?160:ras?128:256,im=x.createImageData(BR,BR),D=im.data;
 for(let j=0;j<BR;j++){await P_();for(let i=0;i<BR;i++){const c=corBase((i+.5)/BR*G-G/2,(j+.5)/BR*G-G/2,far),o=(j*BR+i)*4;D[o]=c[0];D[o+1]=c[1];D[o+2]=c[2];D[o+3]=255}}
 const tmp=PK.cvs(BR,BR,y=>y.putImageData(im,0,0));x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(tmp,0,0,R,R);
 x.setTransform(k,0,0,k,R/2,R/2); // daqui em diante desenha-se em metros (x leste, z sul)
 const H=G/2,vis=(px,pz,m=0)=>Math.abs(px)<H+m&&Math.abs(pz)<H+m;
 const dab=(px,pz,r,c,a)=>{x.globalAlpha=a;x.drawImage(spr(c),px-r,pz-r,2*r,2*r)};
 const path=(L,fecha)=>{x.beginPath();L.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));fecha&&x.closePath()};
 const traco=(L,w,c,a=1,fecha)=>{x.globalAlpha=a;x.strokeStyle=c;x.lineWidth=w;x.lineJoin=x.lineCap='round';path(L,fecha);x.stroke()};
 const mancha=(P,c,a,borda=2.2,tons)=>{x.globalAlpha=a;x.fillStyle=c;path(P,1);x.fill();for(let i=0;i<P.length;i++)for(const q of resamp([P[i],P[(i+1)%P.length]],1.3)){dab(q[0]+rr(-1,1)*borda*.5,q[1]+rr(-1,1)*borda*.5,rr(.5,1)*borda,c,a*rr(.5,.9))}
  if(tons){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;P.forEach(p=>{x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])});const n=(x1-x0)*(z1-z0)/7;for(let i=0;i<n;i++){const px=rr(x0,x1),pz=rr(z0,z1);if(inP(P,px,pz))dab(px,pz,rr(.8,2.6),pick(tons),rr(.2,.5))}}};
 // ---- granulado geral de vegetação (só de perto) ----
 if(!far){const TON={K:['#7f8a4c','#96935c','#6f8244','#a59a66','#87814e'],N:['#44663a','#74904c','#527240','#8a9a58','#3a5a32','#9a9a62'],B:['#a58c66','#8c9456','#b79c76','#7f8a4c'],E:['#c6a67e','#8f9656','#b08e66','#6f8a48','#d0b48e'],M:['#294424','#3a5a2e','#22391f'],L:['#bfa98a','#cdb99c','#b0977a'],C:['#9a9a62','#6f8a4a','#b3a070']};
  if(ras)pula(55000);else for(let i=0;i<11000;i++){if(!(i&127))await P_();const px=rr(-H,H),pz=rr(-H,H),z=zona(px,pz);dab(px,pz,z==='N'?rr(.5,1.9):rr(.3,1.3),pick(TON[z]),rr(.18,.5))}
  // touceiras escuras de arbusto no norte e manchas de capim seco no cerrado
  for(let i=0;i<1000;i++){if(!(i&127))await P_();const px=rr(-H,H),pz=rr(-H,H),z=zona(px,pz);if(z==='N'&&fbm(px/30+4,pz/30)>.5)dab(px,pz,rr(1.2,3.2),'#2f5528',rr(.3,.6));else if(z==='E'||z==='B')dab(px,pz,rr(1,3),rnd()<.5?'#d2b690':'#7e8c4e',rr(.25,.5))}}
 // ---- loteamento: quintais, muros, telhados distantes ----
 x.save();x.transform(UA[0],UA[1],VB[0],VB[1],J[0],J[1]);
 for(const L of LOTES){await P_();const c=XZ((L.a0+L.a1)/2,(L.bF+L.bB)/2);if(!vis(c[0],c[1],20))continue;const b0=Math.min(L.bF,L.bB),dp=Math.abs(L.bF-L.bB),w=L.a1-L.a0;
  x.globalAlpha=1;x.fillStyle=L.q;x.fillRect(L.a0,b0,w,dp);
  if(!far){for(let i=0;i<5;i++){x.globalAlpha=rr(.15,.4);x.drawImage(spr(pick(['#a89070','#d2bea0','#b9a27f','#9c9a68','#b78a66'])),L.a0+rr(0,w)-2,b0+rr(0,dp)-2,rr(2.5,5),rr(2.5,5))}}
  const h=L.h;if(h){if(far||!L.t3){x.globalAlpha=.4;x.fillStyle='#3a3026';x.fillRect(h.a-h.hw/2-1.6,h.b-h.hl/2+.9,h.hw,h.hl);x.globalAlpha=1;x.fillStyle=h.tel;x.fillRect(h.a-h.hw/2,h.b-h.hl/2,h.hw,h.hl);if(L.ax){x.fillStyle='#b5ab98';x.fillRect(L.ax.a-L.ax.w/2,L.ax.b-L.ax.l/2,L.ax.w,L.ax.l)}if(L.ed){x.fillStyle=L.ed.tel;x.fillRect(L.ed.a-2.2,L.ed.b-2.8,4.4,5.6)}}
   else{x.globalAlpha=.55;x.fillStyle='#9a8e7e';x.fillRect(h.a-h.hw/2-.9,h.b-h.hl/2-.9,h.hw+1.8,h.hl+1.8);x.globalAlpha=.5;x.fillStyle='#b7b0a4';x.fillRect(h.a-1.2,Math.min(h.b-L.dir*h.hl/2,L.bF),2.4,Math.abs(h.b-L.dir*h.hl/2-L.bF));for(const q of[L.ax&&[L.ax.a,L.ax.b,L.ax.w,L.ax.l],L.ed&&[L.ed.a,L.ed.b,L.ed.hw,L.ed.hl]])if(q){x.globalAlpha=.4;x.fillStyle='#3a3026';x.fillRect(q[0]-q[2]/2-1,q[1]-q[3]/2+.6,q[2],q[3]);x.globalAlpha=1;x.fillStyle=L.h.tel;x.fillRect(q[0]-q[2]/2,q[1]-q[3]/2,q[2],q[3])}}} // calçada em volta e caminho até o portão
  if(L.muro){if(far||!L.t3){x.globalAlpha=.42;x.fillStyle='#3d3328';x.fillRect(L.a0-1.3,b0+.5,1.3,dp);x.fillRect(L.a0,L.bB-.2,w,.9)}x.globalAlpha=.9;x.fillStyle=L.mc;x.fillRect(L.a0-.12,b0,.3,dp);x.fillRect(L.a0,L.bB-.15,w,.3);x.fillRect(L.a0,L.bF-.15,w*.68,.3)}}
 x.restore();
 // ---- terreno do kartódromo ----
 await P_();
 {const TT=['#a0664a','#ad7558','#b48064','#a56c50','#ae6e4e','#bc8c6c'];
  mancha([[0,-55],[20,-62],[36,-58],[38,-42],[20,-35],[0,-40]],'#b39a74',far?.5:.42,4,far?0:['#c2aa84','#9c9a62','#b08e68','#8a9254']);
  mancha([[41,-61],[57,-62],[61,-46],[45,-43]],'#5f8244',.6,3.5,far?0:['#557a3c','#6c8c48','#4c7038']);mancha([[30,-29],[45,-35],[75,-33],[80,-27],[66,-23],[40,-21]],'#688846',.5,3,far?0:['#5c7e40','#74904c']); // gramados mais verdes a nordeste e junto da árvore // nordeste aberto: terra clara com capim ralo
  mancha([[62,-45],[92,-45],[84,-70],[74,-100],[64,-100],[60,-66]],'#b89872',.5,5,far?0:['#c8aa86','#a88a66','#929656','#bb9a78']); // baldio até a Av. Mil
  mancha([[-45,-75],[-30,-76],[-24,-66],[-30,-58],[-44,-60]],'#a8825e',.7,3,far?0:['#b08a64','#9a7a58','#b89670','#8f8a56']);
  mancha([[-74,-34],[-66,-37],[-62,-26],[-70,-18],[-76,-24]],'#a88a62',.5,3,far?0:['#b08a64','#948a58']);
  mancha([[50,31],[58,27],[68,28],[73,34],[70,41],[58,43],[50,39]],'#b06c4a',.95,2.4,far?0:TT); // mancha grande de terra vermelha do miolo leste
  mancha([[-8,33],[2,32],[4,38],[-6,40]],'#ad7250',.7,2,far?0:TT);
  if(!far)for(const q of [[84,30,5],[100,24,4],[30,50,4],[-30,60,5],[-62,80,4],[-20,-30,5],[-60,-10,6],[-85,-60,7],[-50,-40,5],[40,60,3],[104,5,3],[75,-22,4],[-100,-80,5]])for(let i=0;i<14;i++)dab(q[0]+rr(-1,1)*q[2],q[1]+rr(-1,1)*q[2],rr(.8,2.2),pick(['#a8805a','#b08862','#9c7a56','#a8704e']),rr(.2,.45));
  // faixa de terra batida em diagonal atrás dos boxes (14 m a oeste, 8 m a leste) com a entrada pela Av. Mil
  const E=resamp(EST,1.5),ne=E.length;E.forEach((p,i)=>{const w=14-6*i/ne;if(!far)for(const s of[-1,1])dab(p[0]-p[3]*s*(w/2+rr(-.5,1.5)),p[1]+p[2]*s*(w/2+rr(-.5,1.5)),rr(1,2.6),'#b98a66',rr(.3,.6))});
  E.forEach((p,i)=>{const w=14-6*i/ne;dab(p[0],p[1],w*.62,'#a8765a',.5);if(!far)for(let q=0;q<2;q++){const d=rr(-.45,.45)*w;dab(p[0]-p[3]*d,p[1]+p[2]*d,rr(1,2.4),pick(TT),rr(.3,.55))}});
  if(!far){for(const o of[-1.9,-.4,1.3,2.8])traco(E.filter((_,i)=>i>6).map((p,i)=>{const d=o+(vn(i/9,o*3)-.5)*1.4;return[p[0]-p[3]*d,p[1]+p[2]*d]}),.5,'#c88660',.45);
   traco([[20,-28],[35,-24],[45,-27]],3.2,'#c9b08a',.55);traco([[-56,24],[-58,34],[-56,44]],4,'#b2683f',.5)}}
 // ---- ruas de terra ----
 const rua=r=>{const w=r.w,t=r.t,P=resamp(r.p,far?12:1.5).filter(p=>vis(p[0],p[1],15));if(P.length<2)return;const L=P.map(p=>[p[0],p[1]]);
  if(far){traco(L,w,t.base,1);traco(L,w*.4,t.claro,.5);return}
  for(const p of P)for(const s of[-1,1])if(rnd()<.85){const d=w/2+rr(-.4,1.9);dab(p[0]-p[3]*d*s+rr(-.5,.5),p[1]+p[2]*d*s+rr(-.5,.5),rr(.8,2.5),t.po,rr(.25,.6))} // poeira que passa da beira
  traco(L,w,t.base,1);
  for(const p of P)for(let q=0;q<3;q++){const d=rr(-.46,.46)*w;dab(p[0]-p[3]*d,p[1]+p[2]*d,rr(.9,2.6),pick(t.tons),rr(.25,.55))} // manchas de tom (latossolo não é chapado)
  for(const p of P)for(const s of[-1,1]){if(rnd()<.5){const d=w/2+rr(-1.1,.2);dab(p[0]-p[3]*d*s,p[1]+p[2]*d*s,rr(.5,1.4),rnd()<.5?'#9a9a5c':'#a8946a',rr(.5,.9))}} // capim e terra clara mordendo a beira
  // valeta e erosão nas beiras: sulco escuro sinuoso, barranco claro e línguas de areia
  for(const s of[-1,1]){const V=P.map((p,i)=>{const d=s*(w/2-.55+(vn(i/7,s*3+w)-.5)*1.3);return[p[0]-p[3]*d,p[1]+p[2]*d]});traco(V,.5,'#6e4430',.26);traco(V.map((p,i)=>[p[0]-P[i][3]*s*.42,p[1]+P[i][2]*s*.42]),.34,t.poca,.3);
   for(let i=3;i<P.length-3;i+=Math.round(rr(4,13))){const p=P[i],l=rr(1.2,3.4);x.globalAlpha=.24;x.strokeStyle='#74462f';x.lineWidth=rr(.12,.3);x.beginPath();x.moveTo(p[0]-p[3]*s*(w/2-.4),p[1]+p[2]*s*(w/2-.4));x.quadraticCurveTo(p[0]-p[3]*s*(w/2-l*.6)+p[2]*l*.5,p[1]+p[2]*s*(w/2-l*.6)+p[3]*l*.5,p[0]-p[3]*s*(w/2-l)+p[2]*l*1.4,p[1]+p[2]*s*(w/2-l)+p[3]*l*1.4);x.stroke()}}
  if(!r.tr){const of=w>9?[-w*.3,-w*.3+1.55,w*.1,w*.1+1.55]:[-w*.22,-w*.22+1.5,w*.2];
   of.forEach((o,q)=>{const T=P.map((p,i)=>{const d=o+(vn(i/14+q*5,q*3.1)-.5)*1.5;return[p[0]-p[3]*d,p[1]+p[2]*d]});traco(T,.62,t.claro,.5);traco(T.map(p=>[p[0]+.32,p[1]+.2]),.14,'#7d3f26',.28)}); // trilhos de pneu compactados
   for(const p of P)if(rnd()<.3)dab(p[0]+rr(-.6,.6),p[1]+rr(-.6,.6),rr(.5,1.1),'#8f4a2c',rr(.2,.4)); // camalhão/cascalho no meio
   for(let i=8;i<P.length-8;i+=Math.round(rr(10,30))){const p=P[i],d=pick(of)+rr(-.3,.3),cx=p[0]-p[3]*d,cz=p[1]+p[2]*d,ra=rr(1.1,2.6),rb=ra*rr(.4,.7),an=Math.atan2(p[3],p[2])+rr(-.3,.3); // poças secas
    for(let q=0;q<7;q++){const u=rr(-1,1),v=rr(-1,1),c=Math.cos(an),s=Math.sin(an);dab(cx+(u*ra*c-v*rb*s)*.6,cz+(u*ra*s+v*rb*c)*.6,rr(.5,1)*rb,'#7f4128',.22)}for(let q=0;q<9;q++){const u=rr(-1,1),v=rr(-1,1),c=Math.cos(an),s=Math.sin(an);dab(cx+(u*ra*c-v*rb*s)*.45,cz+(u*ra*s+v*rb*c)*.45,rr(.4,.8)*rb,t.poca,.4)}}}
  if(ras)pula(Math.ceil(P.length*2.5)*6);else for(let i=0;i<P.length*2.5;i++){const p=pick(P),d=rr(-.5,.5)*w;x.globalAlpha=rr(.3,.6);x.fillStyle=rnd()<.5?'#7a3d24':'#d9a988';x.fillRect(p[0]-p[3]*d+rr(-.7,.7),p[1]+p[2]*d+rr(-.7,.7),.22,.22)}}; // pedrisco
 for(const q of[...RUAS].reverse()){await P_();rua(q)}await P_();
 if(!far){for(const c of [J,[136.5,40],[-88,56]])for(let i=0;i<60;i++)dab(c[0]+rr(-8,8),c[1]+rr(-8,8),rr(1.2,3),pick(TERRA.tons),rr(.25,.5)); // cruzamentos remexidos
  for(let i=0;i<10;i++)dab(98+rr(-4,3),-37+rr(-4,4),rr(1.5,3),pick(TERRA.tons),rr(.3,.5))} // boca da entrada
 // ---- sob o pavimento: terra neutra (o piso é de outro módulo; aqui só não pode vazar verde nas frestas) ----
 {const NEU='#8f8370',B0=[-51.5,24.5],BU=[.947,-.322],BV=[.322,.947],bx=(t,d)=>[B0[0]+BU[0]*t+BV[0]*d,B0[1]+BU[1]*t+BV[1]*d];
  traco(PT,2*W+7,'#9a8c6c',.3,1);traco(PT,2*W+3.4,NEU,.75,1);traco(PT,2*W+1.6,NEU,1,1);
  x.globalAlpha=1;x.fillStyle=NEU;path([bx(-2,-1.5),bx(88,-1.5),bx(88,-.5),bx(107,-12),bx(109,7),bx(88,21),bx(-2,21)],1);x.fill(); // boxes, faixa vermelha, triângulo
  path([[47,-11],[72,-11],[72,4],[47,4]],1);x.fill();x.beginPath();x.ellipse(-82,-4,11,13.5,.37,0,7);x.fill(); // pátio sob a árvore; bolsão oeste
  const i1=PK.CV&&PK.CV[0]?PK.CV[0].mid:36;traco([PT[26],PT[324]],8,NEU,1);traco([PT[i1],PT[66]],9,NEU,1);traco([PT[232],PT[82]],9,NEU,1)}
 x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;
 if(far){const g=x.createRadialGradient(R/2,R/2,R*.4,R/2,R/2,R*.5);g.addColorStop(0,FARC+'00');g.addColorStop(1,FARC+'ff');x.fillStyle=g;x.fillRect(0,0,R,R)}}

// a tela de pintura é devolvida assim que a placa de vídeo recebe a textura; se o contexto se perder, o chão é repintado
const GN2=1600,tChao=PK.tex(PK.cvs(8,8,(x,w)=>{x.fillStyle='#8a8458';x.fillRect(0,0,w,w)})),tLonge=PK.tex(PK.cvs(8,8,(x,w)=>{x.fillStyle=FARC;x.fillRect(0,0,w,w)}));tChao.anisotropy=4;tLonge.anisotropy=2;
let chaoW=0,chaoVez=0;
const troca=(t,c)=>{t.dispose();t.image=c;t.onUpdate=()=>{t.onUpdate=null;const w=c.width;setTimeout(()=>{if(t.image===c){t.image={width:w,height:w};c.width=c.height=0}},0)};t.needsUpdate=true};
const chaoRes=async(w,ras)=>{const id=ras?-w:w;if(id===chaoW)return;const v=++chaoVez;chaoW=id;const s0=sd,c=PK.cvs(w,w,()=>{});sd=4242;const guarda=sd;await pinta(c.getContext('2d'),GN,w,false,ras);sd=s0;if(v!==chaoVez){c.width=0;return}troca(tChao,c);tChao.anisotropy=w>1024?8:4};
const longeRes=async()=>{const s0=sd,c=PK.cvs(640,640,()=>{});sd=777;await pinta(c.getContext('2d'),GN2,640,true);sd=s0;troca(tLonge,c)};
PK.R.domElement.addEventListener('webglcontextrestored',async()=>{for(const t of[tChao,tLonge])t.image=PK.cvs(8,8,(x,w)=>{x.fillStyle=FARC;x.fillRect(0,0,w,w)});const w=Math.abs(chaoW);chaoW=0;await longeRes();chaoRes(w)});
await chaoRes(1024,true);await longeRes();

// =====================================================================================================
//  FOLHAGEM: materiais, folhas pintadas e modelos
// =====================================================================================================
let NV=PK.qual?PK.qual.n:2;const AO_NIVEL=[]; // funções chamadas ao trocar de nível
const uT={value:0};
// distância (≥ m) até o eixo da pista: empurra o ponto para fora se estiver perto demais
const recua=(x,z,m)=>{for(let k=0;k<40;k++){let d=1e9,b=null;for(const p of PT){const e=Math.hypot(p[0]-x,p[1]-z);if(e<d){d=e;b=p}}if(d>=m)break;x+=(x-b[0])/d*(m-d+.05);z+=(z-b[1])/d*(m-d+.05)}return[x,z]};
const TVC=(PK.TVC||[]).map(c=>[c.p[0],c.p[2]]),perto=(x,z,r)=>TVC.some(c=>Math.hypot(c[0]-x,c[1]-z)<r);
// canvas -> textura com alfa sem franja escura (a cor dos pixels vazios vira a cor média da folha)
// (rodada 6) em fatias: a cada 48 linhas a página pode respirar (era o maior bloco deste módulo: ~66 ms numa vez só, o triplo no celular)
const texAlfa=async(c,mundo,med)=>{const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data,o=new Uint8Array(d.length);for(let y=0;y<h;y++){if(y&&!(y%48))await P_();for(let x=0;x<w;x++){const i=(y*w+x)*4,j=((h-1-y)*w+x)*4,a=d[i+3];o[j+3]=a;if(a>250){o[j]=d[i];o[j+1]=d[i+1];o[j+2]=d[i+2]}else{const m=med(x/w,y/h);if(!a){o[j]=m[0];o[j+1]=m[1];o[j+2]=m[2];continue}const k=a/255;o[j]=m[0]+(d[i]-m[0])*k;o[j+1]=m[1]+(d[i+1]-m[1])*k;o[j+2]=m[2]+(d[i+2]-m[2])*k}}}
 const t=new T3.DataTexture(o,w,h,T3.RGBAFormat);t.colorSpace=T3.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T3.LinearMipmapLinearFilter;t.magFilter=T3.LinearFilter;t.anisotropy=4;if(mundo)t.wrapS=t.wrapT=T3.RepeatWrapping;t.needsUpdate=true;return t};
const texFolha=async(w,h,k,p,med)=>{const c=PK.cvs(w*k,h*k,()=>{}),x=c.getContext('2d');x.scale(k,k);await p(x);await P_();const t=await texAlfa(c,0,med);c.width=c.height=0;return t};
// material de folha: recorte nítido em qualquer distância (com cobertura MSAA), verso com a luz da frente, luz atravessando contra o sol, vento
const VENTO='float vt(vec3 w){return sin(uT*1.25+w.x*.13+w.z*.1)+.5*sin(uT*2.7+w.x*.37+w.y*.6);}\n';
const folha=(map,op={})=>{const m=new T3.MeshLambertMaterial({map,alphaTest:.5,side:T3.DoubleSide,vertexColors:!!op.vc,alphaToCoverage:true,blending:T3.CustomBlending,blendSrc:T3.OneFactor,blendDst:T3.ZeroFactor,blendSrcAlpha:T3.ZeroFactor,blendDstAlpha:T3.OneFactor});
 m.onBeforeCompile=s=>{const tw=map.image.width,th=map.image.height;Object.assign(s.uniforms,{uT},op.u||{});
  s.vertexShader='uniform float uT;\nattribute float aF;varying float vF;\n'+VENTO+(op.vh||'')+s.vertexShader.replace('#include <begin_vertex>',(op.vb||'#include <begin_vertex>\nvF=aF;')+(op.vb&&!op.vento?'':`
{vec3 w0=vec3(0.);
#ifdef USE_INSTANCING
w0=(instanceMatrix*vec4(position,1.)).xyz;
#else
w0=(modelMatrix*vec4(position,1.)).xyz;
#endif
float g=vt(w0);transformed+=aF*vec3(g*.05,sin(uT*3.7+w0.x*1.9+w0.z*2.3)*.022,g*.035);
float s2=sin(uT*.55+w0.x*.021+w0.z*.017);transformed.xz+=aF*max(position.y-1.5,0.)*.011*vec2(s2,s2*.6+.4*sin(uT*.83+w0.z*.03));}`)); // (rodada 6) além do tremor das folhas, a copa inteira balança devagar: até ~5 cm no topo (a sombra assada não acompanha, por isso pouco)
  if(op.vn)s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',op.vn);
  s.fragmentShader='varying float vF;\n'+(op.fh||'')+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+(op.fm||''))
  .replace('#include <alphatest_fragment>',`{vec2 ts=vMapUv*vec2(${tw}.,${th}.),q1=dFdx(ts),q2=dFdy(ts);float ml=max(0.,.5*log2(max(dot(q1,q1),dot(q2,q2))));float a=diffuseColor.a*(1.+min(ml,5.)*.2);${op.vb?'':'vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));if(vF>.01)a*=smoothstep(.06,.4,abs(dot(fn,normalize(vViewPosition))));'}a=(a-.5)/max(fwidth(a),.001)+.5;if(a<.06)discard;diffuseColor.a=min(a,1.);}`)
  .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal*=faceDirection;\n#endif')
  .replace('#include <lights_fragment_end>',`${PK.leve.amb(.24)}
#if NUM_DIR_LIGHTS>0
{float cs=max(dot(normalize(vViewPosition),-directionalLights[0].direction),0.);reflectedLight.directDiffuse+=directionalLights[0].color*BRDF_Lambert(diffuseColor.rgb*vec3(1.35,1.3,.45))*vF*(${(op.tl||.16).toFixed(2)}+.85*cs*cs*cs);}
#endif`)
  .replace('#include <opaque_fragment>','gl_FragColor=vec4(outgoingLight,diffuseColor.a);')};
 m.customProgramCacheKey=()=>'ent_folha_'+(op.k||'a');return m};


// =====================================================================================================
//  ATLAS DE FOLHAS (desenhado em 1024, guardado em 768: mangueira | copa larga / cerrado | palma + casca) E DE CAPIM (512)
// =====================================================================================================
const hsl=(h,s,l)=>`hsl(${h.toFixed(0)},${s.toFixed(0)}%,${l.toFixed(0)}%)`;
const fol1=(x,px,py,l,w,a,h,s,li,nerv=1)=>{x.save();x.translate(px,py);x.rotate(a);const f=()=>{x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(l*.45,-w,l,0);x.quadraticCurveTo(l*.45,w,0,0)};x.fillStyle=hsl(h,s,li);f();x.fill();x.save();f();x.clip();x.fillStyle=hsl(h+4,s,li*1.22);x.fillRect(0,-w,l,w);x.restore();if(nerv){x.strokeStyle=hsl(h-12,s*.8,Math.min(75,li*1.6));x.lineWidth=Math.max(.8,w*.09);x.beginPath();x.moveTo(0,0);x.lineTo(l*.94,0);x.stroke()}x.restore()};
const tFolha=await texFolha(1024,1024,.75,async x=>{x.clearRect(0,0,1024,1024);
 const cel=(cx,cy,f)=>{x.save();x.beginPath();x.rect(cx+3,cy+3,506,506);x.clip();x.translate(cx+256,cy+256);f();x.restore()},gal=(n,R0,c)=>{x.strokeStyle=c;for(let i=0;i<n;i++){const a=i/n*6.283+rr(-.3,.3),l=R0*rr(.6,.95);x.lineWidth=rr(2.5,5);x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(Math.cos(a+.3)*l*.5,Math.sin(a+.3)*l*.5,Math.cos(a)*l,Math.sin(a)*l);x.stroke()}};
 // mangueira: rosetas de folhas compridas e pendentes, verde-escuro com algumas novas
 cel(0,0,()=>{gal(9,220,'#3b3022');for(let c=0;c<3;c++)for(let i=0;i<34;i++){const a=rnd()*6.283,r=Math.sqrt(rnd())*(196+16*Math.sin(a*4)),px=Math.cos(a)*r,py=Math.sin(a)*r,nova=c===2&&rnd()<.16,b=rnd()*6.28;for(let k=0;k<7;k++){const g=b+k*.62+rr(-.45,.45);fol1(x,px+rr(-9,9),py+rr(-9,9),rr(32,58),rr(6,10),g,(nova?74:96)+rr(-7,8),nova?44:rr(34,46),(nova?36:14+c*7)+rr(-3,5)+(py<0?3:-1))}}});
 await P_();// copa larga (ipê/oiti): folhas ovais em ramos
 cel(512,0,()=>{gal(11,225,'#4a3c2a');for(let c=0;c<3;c++)for(let i=0;i<170;i++){const a=rnd()*6.283,r=Math.sqrt(rnd())*(205+24*Math.sin(a*5+1));fol1(x,Math.cos(a)*r,Math.sin(a)*r,rr(24,38),rr(8,13),rnd()*6.283,86+rr(-10,12),rr(34,46),21+c*7+rr(-4,6)+(Math.sin(a)<0?3:-2))}});
 await P_();// cerrado: ramos tortos à vista, folhas miúdas em tufos, mais vazado e acinzentado
 cel(0,512,()=>{gal(13,235,'#5d4f3c');for(let c=0;c<2;c++)for(let i=0;i<34;i++){const a=rnd()*6.283,r=Math.sqrt(rnd())*200,px=Math.cos(a)*r,py=Math.sin(a)*r;for(let k=0;k<13;k++)fol1(x,px+rr(-24,24),py+rr(-24,24),rr(18,30),rr(6,10),rnd()*6.283,74+rr(-10,14),rr(24,36),27+c*8+rr(-4,7))}});
 await P_();// palma: folha pinada (512 x 256), nervura no meio, base à esquerda
 x.save();x.beginPath();x.rect(515,515,506,250);x.clip();for(let s=-1;s<2;s+=2)for(let i=0;i<74;i++){const t=i/74,px=524+t*470,l=(118*Math.pow(Math.sin(Math.min(1,t*1.25+.16)*Math.PI*.62+.35),.8))*rr(.85,1.05)*(t>.8?1-(t-.8)*2.6:1);fol1(x,px,640,Math.max(18,l),rr(4.5,6.5),s*(1.02-.5*t)+rr(-.06,.06),88+rr(-8,10),rr(32,44),rr(24,38),0)}x.strokeStyle='#8a8a4a';x.lineWidth=5;x.beginPath();x.moveTo(516,640);x.lineTo(1000,640);x.stroke();x.restore();
 // casca: sulcos verticais, 256 x 256
 x.fillStyle='#6b645a';x.fillRect(512,768,256,256);for(let i=0;i<1100;i++){const v=rnd()<.55?rr(45,85):rr(120,170);x.globalAlpha=rr(.15,.5);x.fillStyle=`rgb(${v*.98|0},${v*.94|0},${v*.87|0})`;x.fillRect(512+rnd()*254,768+rnd()*250,rr(1,5),rr(8,46))}for(let i=0;i<26;i++){x.globalAlpha=.16;x.fillStyle='#b9bfae';x.beginPath();x.ellipse(512+rnd()*256,768+rnd()*256,rr(4,16),rr(4,12),0,0,7);x.fill()}x.globalAlpha=1;
 x.fillStyle='#75695a';x.fillRect(768,768,256,256)},(M=>(u,v)=>v>.75&&u>.5?M[0]:v>.5&&u<.5?M[1]:u<.5?M[2]:M[3])([[107,100,90],[86,98,60],[40,62,28],[62,84,40]]));
const CEL={manga:[0,.5,.5,1],copa:[.5,.5,1,1],cerr:[0,0,.5,.5],palma:[.5,.25,1,.5],casca:[.504,.004,.746,.246]}; // u0,v0,u1,v1
// capim em tons de cinza-amarelado (a cor vem do chão ou da instância): linha de cima baixo (4 tufos), linha de baixo alto (2 verdes, 2 com pendão)
const tCapim=await texFolha(1024,512,.5,async x=>{x.clearRect(0,0,1024,512);
 const lam=(x0,y0,l,a,w,g,q)=>{const ex=x0+Math.sin(a)*l,ey=y0-Math.cos(a)*l,mx=x0+Math.sin(a*.35)*l*.6,my=y0-l*.62,nx=w/2;x.fillStyle=`rgb(${g*q[0]|0},${g*q[1]|0},${g*q[2]|0})`;x.beginPath();x.moveTo(x0-nx,y0);x.quadraticCurveTo(mx-nx,my,ex,ey);x.quadraticCurveTo(mx+nx,my,x0+nx,y0);x.fill()};
 for(let t=0;t<4;t++){await P_();x.save();x.beginPath();x.rect(t*256+2,2,252,254);x.clip();for(let i=0;i<190;i++){const u=rnd()*.94-.47;lam(t*256+128+u*215,256,rnd()<.3?rr(130,235):rr(45,140),u*1.1+rr(-.6,.6),rr(2.6,6),rr(120,215)*(.75+.25*i/190),rnd()<.24?[1.12,1,.66]:[.94,1,.72])}x.restore();
  x.save();x.beginPath();x.rect(t*256+2,258,252,254);x.clip();for(let i=0;i<115;i++){const u=(rnd()+rnd())/2-.5;lam(t*256+128+u*130,512,rr(110,215)+(1-Math.abs(u)*2)*20,u*1.2+rr(-.5,.5),rr(3.5,7),rr(115,215)*(.75+.25*i/115),rnd()<.35?[1.15,1,.62]:[.95,1,.7])}
  if(t>1)for(let i=0;i<14;i++){const a=rr(-.32,.32),l=rr(190,246),x0=t*256+128+rr(-34,34);x.strokeStyle='#c9bb84';x.lineWidth=1.8;x.beginPath();x.moveTo(x0,512);x.lineTo(x0+Math.sin(a)*l,512-Math.cos(a)*l);x.stroke();for(let k=0;k<16;k++){const f=1-k*.018,px=x0+Math.sin(a)*l*f,py=512-Math.cos(a)*l*f;x.fillStyle=k%2?'#dccb94':'#b7a56c';x.beginPath();x.ellipse(px+(k%2?4:-4),py,5.5,2,a+(k%2?.9:-.9)*-1+1.57,0,7);x.fill()}}x.restore()}
 },(m=>()=>m)([138,146,100]));


// ---------- grão do chão ----------
const altura=(w,f)=>{const c=PK.cvs(w,w,x=>f(x,w)),d=c.getContext('2d').getImageData(0,0,w,w).data,h=new Float32Array(w*w);for(let i=0;i<w*w;i++)h[i]=d[i*4]/255;return h};
const volta=(w,px,py,m,f)=>{for(const ox of[-w,0,w])for(const oy of[-w,0,w]){const X=px+ox,Y=py+oy;if(X>-m&&Y>-m&&X<w+m&&Y<w+m)f(X,Y)}},cz=(v,a)=>`rgba(${v|0},${v|0},${v|0},${a})`;
PK.grp('chao');
// chão: Lambert, mapa + 2 leituras de um grão de 256 px (R grama, G terra; média 0,5), sem relevo
// (grama) B = touceiras e A = seco/viçoso, do ruído que repete do m_pistasup.js: na leitura grande (14 m) o risco de capim virava "macarrão" de meio metro
const sdG=sd;sd=777;const uDL={value:await(async()=>{const w=256,pt=(f)=>{const h=altura(w,f);let s=0;for(const v of h)s+=v;s/=h.length;return h.map(v=>v-s+.5)};
 const a=pt((x,w)=>{x.fillStyle='#5a5a5a';x.fillRect(0,0,w,w);x.lineCap='round';for(let i=0;i<2600;i++){const px=rnd()*w,py=rnd()*w,t=rnd()*6.283,l=rr(4,12),v=60+rnd()*165*(i/2600*.5+.5);volta(w,px,py,13,(X,Y)=>{x.strokeStyle=cz(v,.8);x.lineWidth=rr(.8,1.7);x.beginPath();x.moveTo(X,Y);x.lineTo(X+Math.cos(t)*l,Y+Math.sin(t)*l);x.stroke()})}});await P_();
 const b=pt((x,w)=>{x.fillStyle='#808080';x.fillRect(0,0,w,w);for(let i=0;i<150;i++){const px=rnd()*w,py=rnd()*w,q=rr(6,34),v=rnd()<.5?85:170;volta(w,px,py,q,(X,Y)=>{const g=x.createRadialGradient(X,Y,0,X,Y,q);g.addColorStop(0,cz(v,.3));g.addColorStop(1,cz(v,0));x.fillStyle=g;x.fillRect(X-q,Y-q,2*q,2*q)})}for(let i=0;i<2600;i++){x.fillStyle=cz(rnd()<.5?rr(70,110):rr(145,190),.45);const q=rr(.8,2);x.fillRect(rnd()*w,rnd()*w,q,q)}});
 const o=new Uint8Array(w*w*4),nz=PK.pistasup&&PK.pistasup.ruido,med=k=>{let s=0;for(let i=k;i<w*w*4;i+=4)s+=nz[i];return 127.5-s/(w*w)},m1=nz?med(1):0,m2=nz?med(2):0;let gs=99;const gr=()=>{gs=gs*16807%2147483647;return gs/2147483647-.5},sal=new Float32Array(w*w);for(let i=0;i<w*w;i++)sal[i]=gr();
 for(let i=0;i<w*w;i++){const L=i%w?i-1:i+w-1,U=(i+w*(w-1))%(w*w),tu=sal[i]*46+(sal[L]+sal[U])*30;o[i*4]=cl(a[i],0,1)*255;o[i*4+1]=cl(b[i],0,1)*255;o[i*4+2]=127.5+tu+(nz?(nz[i*4+1]+m1-127.5)*.34:0);o[i*4+3]=nz?cl(nz[i*4+2]+m2,0,255):128}const t=new T3.DataTexture(o,w,w,T3.RGBAFormat);t.wrapS=t.wrapT=T3.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T3.LinearMipmapLinearFilter;t.magFilter=T3.LinearFilter;t.needsUpdate=true;return t})()};sd=sdG;await P_();
const mChao=map=>{const m=new T3.MeshLambertMaterial({map});m.onBeforeCompile=s=>{s.uniforms.dL=uDL;
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vGw;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGw=(modelMatrix*vec4(position,1.)).xz;');
 s.fragmentShader='uniform sampler2D dL;varying vec2 vGw;\n'+s.fragmentShader.replace('#include <map_fragment>',`{float eF=1.-smoothstep(18.,95.,length(vViewPosition));vec2 a=texture2D(dL,vGw*.6).rg;vec4 b=texture2D(dL,vec2(vGw.x*.8-vGw.y*.6,vGw.x*.6+vGw.y*.8)*.071);
vec4 c=texture2D(map,vMapUv);float gr=1.-smoothstep(1.12,1.62,c.r/max(c.g,.001));gr=smoothstep(.3,.7,gr+(a.r-.5)*.55*eF+(b.g-.5)*.5);
c.rgb*=mix(1.,mix(a.g,a.r,gr)*2.,eF*.8)*mix(1.,mix(b.g,b.b,gr)*2.,mix(.6,.35+.35*eF,gr))*mix(1.08,1.02,gr);
c.rgb=mix(c.rgb,c.rgb*mix(vec3(1.04,.98,.94),vec3(.94,1.07,.8),gr),.6);c.rgb*=mix(vec3(1.),mix(vec3(1.13,1.01,.84),vec3(.9,1.,.94),smoothstep(.3,.7,b.a)),gr*eF*.7);diffuseColor*=c;}`).replace('#include <lights_fragment_end>',PK.leve.amb(.25))};m.customProgramCacheKey=()=>'ent_chaoL';return m};
{const g=new T3.PlaneGeometry(GN,GN,SEG,SEG);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,HG[i]);g.computeVertexNormals();
 PK.add(g,mChao(tChao),0).name='chao_perto';
 const anel=(a,b)=>{const P=[],U=[],I=[],q=[[-1,-1],[1,-1],[1,1],[-1,1]];q.forEach(c=>{P.push(c[0]*a,0,c[1]*a);U.push(c[0]*a/(2*b)+.5,.5-c[1]*a/(2*b))});q.forEach(c=>{P.push(c[0]*b,0,c[1]*b);U.push(c[0]*.5+.5,.5-c[1]*.5)});for(let i=0;i<4;i++){const j=(i+1)%4;I.push(i,j+4,i+4,i,j,j+4)}
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.setAttribute('uv',new T3.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g};
 // um anel só até o horizonte (fora do mapa a borda da textura, já da cor do horizonte, se estende)
 const h=anel(GN/2,2300),q=h.attributes.position,u=h.attributes.uv;for(let i=0;i<q.count;i++)u.setXY(i,q.getX(i)/GN2+.5,.5-q.getZ(i)/GN2);PK.add(h,mChao(tLonge),0).name='chao_longe'}
await P_();

// ---------- geometria com cor por vértice ----------
const cor=(g,f)=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const r=typeof f==='function'?f(p.getX(i),p.getY(i),p.getZ(i)):f;c[i*3]=r[0];c[i*3+1]=r[1];c[i*3+2]=r[2]}g.setAttribute('color',new T3.BufferAttribute(c,3));return g};
const junta=gs=>{let n=0;gs.forEach(g=>n+=g.attributes.position.count);const P=new Float32Array(n*3),Q=new Float32Array(n*3),C=new Float32Array(n*3).fill(1),uv=gs.every(g=>g.attributes.uv),U=uv&&new Float32Array(n*2);let o=0;
 for(const g of gs){P.set(g.attributes.position.array,o*3);Q.set(g.attributes.normal.array,o*3);g.attributes.color&&C.set(g.attributes.color.array,o*3);uv&&U.set(g.attributes.uv.array,o*2);o+=g.attributes.position.count}
 const b=new T3.BufferGeometry();b.setAttribute('position',new T3.BufferAttribute(P,3));b.setAttribute('normal',new T3.BufferAttribute(Q,3));b.setAttribute('color',new T3.BufferAttribute(C,3));uv&&b.setAttribute('uv',new T3.BufferAttribute(U,2));return b};
const cru=(P,Q,C,U)=>{const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));if(Q)g.setAttribute('normal',new T3.Float32BufferAttribute(Q,3));else g.computeVertexNormals();C&&g.setAttribute('color',new T3.Float32BufferAttribute(C,3));U&&g.setAttribute('uv',new T3.Float32BufferAttribute(U,2));return g};
// tubo afilado ao longo de pontos (tronco, galho, poste)
const tubo=(pts,rs,n,c,tw=0)=>{const P=[],Q=[],C=[],ring=(k,j)=>{const a=j/n*Math.PI*2+tw*k;return[pts[k][0]+Math.cos(a)*rs[k],pts[k][1],pts[k][2]+Math.sin(a)*rs[k],Math.cos(a),Math.sin(a)]};
 for(let k=0;k<pts.length-1;k++)for(let j=0;j<n;j++){const a=ring(k,j),b=ring(k,j+1),d=ring(k+1,j),e=ring(k+1,j+1);for(const v of[a,d,b,b,d,e]){P.push(v[0],v[1],v[2]);Q.push(v[3],.12,v[4]);const s=.78+.3*hsh(Math.round(v[0]*40),Math.round(v[1]*40+v[2]*17));C.push(c[0]*s,c[1]*s,c[2]*s)}}return cru(P,Q,C)};
// marco invisível: o modo noite acha os refletores (InstancedMesh alto) e as casas (grupo "casas") pela forma
const mkM=new T3.MeshBasicMaterial(),marco=(grupo,nome,g,Ms)=>{const m=new T3.InstancedMesh(g,mkM,Ms.length);Ms.forEach((x,i)=>m.setMatrixAt(i,x));m.visible=false;m.name='marco_'+nome;PK.GRS[grupo].add(m)};
// =====================================================================================================
//  ESTÁTICOS: tudo o que não se mexe entra num balde só (PK.leve do m_boxes.js: 1 atlas, 1 material, 1 chamada)
// =====================================================================================================
PK.grp('cerca');
const LV=PK.leve,SB=LV.balde(),V0=PK.V(0,0,0),N3=new T3.Matrix3(),BARRO=lin('#a8663f'),M4=(x,y,z,ry=0,sx=1,sy=1,sz=1)=>new T3.Matrix4().compose(PK.V(x,y,z),new T3.Quaternion().setFromAxisAngle(PK.V(0,1,0),ry),PK.V(sx,sy,sz));
// c: cor linear; o.cel = célula do atlas (mu, mv = repetições já pintadas nela), o.poeira = barrado de terra, o.cima = normais para cima, o.topo = false tira a tampa, o.luz = acende à noite
const assa=(g,M,c=[1,1,1],o={})=>{const p=g.attributes.position,q=g.attributes.normal,uv=g.attributes.uv,co=g.attributes.color,ix=g.index,nt=(ix?ix.count:p.count)/3,P=new Float32Array(9),Q=new Float32Array(9),U=new Float32Array(6),C=new Float32Array(9),y0=M.elements[13];N3.getNormalMatrix(M);
 for(let t=0;t<nt;t++){for(let j=0;j<3;j++){const a=ix?ix.getX(t*3+j):t*3+j,ly=p.getY(a);V0.fromBufferAttribute(p,a).applyMatrix4(M);P[j*3]=V0.x;P[j*3+1]=V0.y;P[j*3+2]=V0.z;V0.fromBufferAttribute(q,a).applyMatrix3(N3).normalize();Q[j*3]=V0.x;Q[j*3+1]=V0.y;Q[j*3+2]=V0.z;
   const s=o.poeira?(ly<.02?.5:.04):0,f=o.poeira?.86:1;for(let d=0;d<3;d++)C[j*3+d]=Math.min(1,c[d]*(co?co.array[a*3+d]:1)*f*(1-s)+BARRO[d]*s);
   if(o.cel){const w=LV.uv(o.cel,cl(uv.getX(a)/(o.mu||1),0,1),cl(uv.getY(a)/(o.mv||1),0,1));U[j*2]=w[0];U[j*2+1]=w[1]}}
  if(o.cima&&Q[1]+Q[4]+Q[7]<0)for(let j=0;j<9;j++)Q[j]=-Q[j];
  if(!o.cel){const ax=P[3]-P[0],ay=P[4]-P[1],az=P[5]-P[2],bx=P[6]-P[0],by=P[7]-P[1],bz=P[8]-P[2];if(Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)<.024)continue;if(Q[1]<-.7&&P[1]-y0<4||o.topo===false&&Q[1]>.7)continue}
  LV.tri(SB,P,Q,o.cel?U:null,C,o.luz||0)}};
const I4=new T3.Matrix4(),fio=[];
// divisa da R. Jacó e da Av. Mil: alambrado de mourões brancos (visto nas fotos ao nível do chão), atrás da fila de pneus do m_pistasup.js
{const pal=lin('#e9e5da'),suj=lin('#b98a6a'),MOU=[],pn=PK.pneus&&PK.pneus.pontos||[],dP=(x,z)=>{let d=1e9;for(const p of pn)d=Math.min(d,Math.hypot(p.x-x,p.z-z));return d};
 // fica pelo menos 2,1 m atrás dos pneus (as placas de anúncio vão entre os dois) e nunca dentro da rua
 for(const D of[DIV_S,DIV_L])resamp(D,2.5).forEach((p,i)=>{if(D===DIV_L&&i===0)return;const q=recua(p[0],p[1],7.3);let k=1.3,x,z;for(;;k+=.2){x=q[0]-p[3]*k;z=q[1]+p[2]*k;if(k>3.4||dP(x,z)>2.1||dRua(x-p[3]*.2,z+p[2]*.2)<0)break}if(dRua(x,z)<-.6||perto(x,z,4.5))return;MOU.push([x,z,Math.atan2(-p[3],p[2]),hAt(x,z)])});
 const g=junta([cor(PK.TF(new T3.CylinderGeometry(.075,.075,2.2,4,1,true),[0,1.1,0],[0,Math.PI/4,0]),(x,y)=>mix(suj,pal,sst(.0,.5,y))),cor(PK.TF(new T3.CylinderGeometry(.065,.065,.5,3,1,true),[0,2.36,.14],[.6,0,0]),pal)]);
 MOU.forEach(v=>assa(g,M4(v[0],v[3],v[1],v[2])));
 for(let i=1;i<MOU.length;i++){const a=MOU[i-1],b=MOU[i];if(Math.hypot(a[0]-b[0],a[1]-b[1])<3.6)for(const y of[.4,.95,1.5,2.1])fio.push(a[0],y+a[3],a[1],b[0],y+b[3],b[1])}
 // portão de entrada (Av. Mil, ~(96; -37)) e cerca nas duas alas (estimado: a foto não mostra)
 const gd=[.414,.91],gc=[94,-37],cz=lin('#b9b6ae'),fe=lin('#6f767a'),gp=t=>[gc[0]+gd[0]*t,gc[1]+gd[1]*t],ry=Math.atan2(-gd[1],gd[0]);
 for(const t of[-4.2,4.2]){const p=gp(t);assa(cor(PK.TF(PK.box(.42,2.7,.42),[p[0],1.35,p[1]],[0,ry,0]),(x,y)=>mix(suj,cz,sst(0,.6,y))),I4)}
 const ala=(a,b,h)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/2.6));for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n;assa(cor(new T3.CylinderGeometry(.045,.045,h+.1,3,1,true),fe),M4(x,(h+.1)/2,z))}for(const y of[.1,.6,1.1,1.6,h])fio.push(a[0],y,a[1],b[0],y,b[1])};
 ala(gp(4.4),gp(10.6),2.1);ala(gp(-4.4),gp(-30),2.1);ala(gp(-30),[gp(-30)[0]-14,gp(-30)[1]+2],2.1);
 for(const s of[-1,1]){const a=gp(s*4);ala(a,[a[0]-3.6,a[1]+s*1.5],1.9)}} // folhas abertas para dentro
await P_();

// ---------- postes de refletor da pista (estimado: a foto não mostra; um só InstancedMesh alto e estreito) ----------
const POSTES=[];
{const obs=[],B0=[-51.5,24.5],BU=[.947,-.322],BV=[.322,.947];for(let t=-2;t<=106;t+=4)for(const d of[0,6,12,17])obs.push([B0[0]+BU[0]*t+BV[0]*d,B0[1]+BU[1]*t+BV[1]*d,7]);
 for(let x=48;x<=72;x+=6)for(let z=-10;z<=3;z+=6)obs.push([x,z,6]);obs.push([-82,-4,16],[9.6,13.5,6],[-25,58.4,4],[57,-20,7]);
 const i1=PK.CV&&PK.CV[0]?PK.CV[0].mid:36;for(const s of[[PT[26],PT[324]],[PT[i1],PT[66]],[PT[232],PT[82]]])for(const p of resamp(s,4))obs.push([p[0],p[1],7]);
 for(const p of resamp(EST,4))obs.push([p[0],p[1],6]);for(let i=212;i<=264;i+=3){const p=PK.side(i,6);obs.push([p[0],p[1],5.2])} // reta oeste larga (pavimento até +8,5 m)
 (PK.TVC||[]).forEach(c=>obs.push([c.p[0],c.p[2],8]));
 const livre=(x,z)=>{let d=1e9;for(const p of PT)d=Math.min(d,Math.hypot(p[0]-x,p[1]-z)-(W+4.8));for(const o of obs)d=Math.min(d,Math.hypot(o[0]-x,o[1]-z)-o[2]);return inP(KART,x,z)?d:-9};
 const NP=18;for(let k=0;k<NP;k++){const i=Math.round((k+.3)*N/NP)%N;let b=null;const cand=[PK.outside(i,W+11)];for(const di of[0,-7,7,-13,13])for(const d of[W+11,-(W+11),W+13.5,-(W+13.5),W+9,-(W+9),W+7,-(W+7)])cand.push(PK.side((i+di+N)%N,d));
  for(const c of cand){const f=livre(c[0],c[1]);if(f>=0&&POSTES.every(p=>Math.hypot(p[0]-c[0],p[1]-c[1])>23)&&dLine(c[0],c[1],DIV_S)>2.5&&dLine(c[0],c[1],DIV_L)>2.5){b=c;break}}
  if(b){let m=1e9,im=0;PT.forEach((p,j)=>{const d=Math.hypot(p[0]-b[0],p[1]-b[1]);if(d<m){m=d;im=j}});POSTES.push([b[0],b[1],Math.atan2(PT[im][0]-b[0],PT[im][1]-b[1])])}}
 const aco=lin('#8a9195'),esc=lin('#2c3033'),cz=lin('#a9a69e'),led=lin('#e8eef2');
 const g=junta([tubo([[0,.5,0],[0,9.55,0]],[.13,.075],5,aco),cor(PK.TF(PK.box(.5,.5,.5),[0,.25,0]),cz),cor(PK.TF(PK.box(1.9,.1,.1),[0,9.55,0]),aco),cor(PK.TF(PK.box(.08,.5,.08),[0,9.3,0]),aco),
  ...[-.72,-.25,.25,.72].map(x=>cor(PK.TF(PK.box(.4,.3,.12),[x,9.3,.17],[.62,0,0]),(a,b,c)=>c>.2?led:esc))]);
 for(const v of POSTES)assa(g,M4(v[0],0,v[1],v[2]));marco('cerca','postes_refletor',g,POSTES.map(v=>M4(v[0],0,v[1],v[2])))}
await P_();

// ---------- rede elétrica só nas ruas que encostam no kartódromo: postes, 3 fios com barriga e luz de rua ----------
const LUZ_RUA=[];
{const L=[],cz=lin('#a8a59c'),es=lin('#3a3d40'),lu=lin('#d9d6c8');
 const linha=(eixo,lado,d0,d1,passo=44)=>{const P=resamp(eixo,1),o=[];for(let q=d0;q<Math.min(d1,P.length-1);q+=passo){const p=P[Math.round(q)],x=p[0]-p[3]*lado,z=p[1]+p[2]*lado,g=Math.sign(lado);if(Math.hypot(x,z)>235)continue;o.push([x,z,Math.atan2(p[2]*g,p[3]*g),p[3]*g,-p[2]*g])} // [x,z,giro,ex,ez]: o braço de luz aponta para a rua
  for(let i=0;i<o.length;i++){L.push(o[i]);if(i){const a=o[i-1],b=o[i],ha=hAt(a[0],a[1]),hb=hAt(b[0],b[1]);for(const[of,y,sag]of[[-.85,9.02,.5],[.85,9.02,.5],[.12,7.3,.7]]){const ax=a[0]+a[3]*of,az=a[1]+a[4]*of,bx=b[0]+b[3]*of,bz=b[1]+b[4]*of;
     for(let k=0;k<5;k++){const t0=k/5,t1=(k+1)/5;fio.push(ax+(bx-ax)*t0,y+ha+(hb-ha)*t0-sag*4*t0*(1-t0),az+(bz-az)*t0,ax+(bx-ax)*t1,y+ha+(hb-ha)*t1-sag*4*t1*(1-t1),az+(bz-az)*t1)}}}}};
 const R=n=>RUAS.find(r=>r.n===n).p;
 linha(R('rua a oeste'),6.3,4,200);linha(R('continuação sul'),6.2,22,330);linha(R('R. Jacó (leste)'),-6.2,16,520);linha(R('Av. Mil'),-6.8,870,1560);
 const g=junta([cor(PK.TF(new T3.CylinderGeometry(.1,.17,9.3,4,1,true),[0,4.65,0]),cz),cor(PK.TF(PK.box(2.1,.13,.12),[0,9,0]),lin('#5a4634')),cor(PK.TF(PK.box(1.5,.08,.08),[.75,8.1,0],[0,0,.16]),es)]),gl=PK.TF(PK.box(.5,.1,.24),[1.55,8.2,0]);
 L.forEach((v,i)=>{const M=M4(v[0],hAt(v[0],v[1]),v[1],v[2]),luz=i%2===0;assa(g,M);assa(gl,M,lu,{luz:luz?1:0});if(luz)LUZ_RUA.push(v)});
 const lg=new T3.BufferGeometry();lg.setAttribute('position',new T3.Float32BufferAttribute(fio,3));const ls=new T3.LineSegments(lg,new T3.LineBasicMaterial({color:'#23262a',transparent:true,opacity:.55}));ls.name='fios';PK.GRS.cerca.add(ls)}
await P_();
// =====================================================================================================
//  ÁRVORES: tronco e galhos com casca + copa de cartões de folhagem (normais infladas)
// =====================================================================================================
PK.grp('arvores');
const NZ=(x,y,z)=>{const l=Math.hypot(x,y,z)||1;return[x/l,y/l,z/l]};
const novo=()=>({P:[],Q:[],C:[],U:[],F:[]});
const fecha=o=>{const g=cru(o.P,o.Q,o.C,o.U);g.setAttribute('aF',new T3.Float32BufferAttribute(o.F,1));return g};
// cartão: centro c, frente n, tamanho s (largura) x s*as, célula do atlas, normal de sombreamento q, claridade k
const cartao=(o,c,n,s,cel,q,k,as=1,fl=1)=>{const a=rnd()*6.283,r=Math.abs(n[1])<.9?NZ(n[2],0,-n[0]):[1,0,0],u=[n[1]*r[2]-n[2]*r[1],n[2]*r[0]-n[0]*r[2],n[0]*r[1]-n[1]*r[0]],ca=Math.cos(a)*s/2,sa=Math.sin(a)*s/2,X=[r[0]*ca+u[0]*sa,r[1]*ca+u[1]*sa,r[2]*ca+u[2]*sa],Y=[(-r[0]*sa+u[0]*ca)*as,(-r[1]*sa+u[1]*ca)*as,(-r[2]*sa+u[2]*ca)*as],e=.006,m=rnd()<.5,
 v=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[c[0]+X[0]*i+Y[0]*j,c[1]+X[1]*i+Y[1]*j,c[2]+X[2]*i+Y[2]*j,(m?-i:i)>0?cel[2]-e:cel[0]+e,j>0?cel[3]-e:cel[1]+e]);
 for(const i of[0,1,2,0,2,3]){const w=v[i],dx=w[0]-c[0],dy=w[1]-c[1],dz=w[2]-c[2],qq=NZ(q[0]+dx/s*.7,q[1]+dy/s*.7,q[2]+dz/s*.7);o.P.push(w[0],w[1],w[2]);o.Q.push(...qq);const kk=k*(1+dy/s*.22);o.C.push(kk,kk,kk);o.U.push(w[3],w[4]);o.F.push(fl)}};
// galho com casca
const galho=(o,pts,rs,n,k=1)=>{const c=CEL.casca,ring=(i,j)=>{const a=j/n*6.2832,x=Math.cos(a),z=Math.sin(a);return[pts[i][0]+x*rs[i],pts[i][1],pts[i][2]+z*rs[i],x,z,c[0]+(c[2]-c[0])*(j/n),i%2?c[3]:c[1]]};
 for(let i=0;i<pts.length-1;i++)for(let j=0;j<n;j++){const a=ring(i,j),b=ring(i,j+1),d=ring(i+1,j),e=ring(i+1,j+1);for(const v of[a,d,b,b,d,e]){o.P.push(v[0],v[1],v[2]);o.Q.push(...NZ(v[3],.1,v[4]));o.C.push(k,k*.96,k*.9);o.U.push(v[5],v[6]);o.F.push(0)}}};
const curva3=(a,b,s)=>{const o=[a],n=3;for(let i=1;i<n;i++){const t=i/n;o.push([a[0]+(b[0]-a[0])*t+rr(-s,s),a[1]+(b[1]-a[1])*(t*.75+.25*t*t)+rr(-s,s)*.5,a[2]+(b[2]-a[2])*t+rr(-s,s)])}o.push(b);return o};
// copa por lóbulos: cada lóbulo é uma nuvem de cartões na casca de um elipsoide; miolo escuro, topo claro
const copa=(o,lob,cel,nC,tam,cc,esp=.62)=>{let H0=1e9,H1=-1e9,RM=0;lob.forEach(l=>{H0=Math.min(H0,l[1]-l[4]);H1=Math.max(H1,l[1]+l[4]);RM=Math.max(RM,Math.hypot(l[0]-cc[0],l[2]-cc[2])+l[3])});
 lob.forEach(l=>{const n=Math.round(nC*(l[5]||1)),ph=rnd()*6.28;for(let i=0;i<n;i++){let y=1-(i+.5)/n*1.72;const r=Math.sqrt(Math.max(0,1-y*y)),a=i*2.39996+ph,q=rr(esp,1),d=[Math.cos(a)*r,y,Math.sin(a)*r],p=[l[0]+d[0]*l[3]*q,l[1]+d[1]*l[4]*q,l[2]+d[2]*l[3]*q];
  const f=NZ(p[0]-cc[0],(p[1]-cc[1])*1.1,p[2]-cc[2]),nrm=NZ(d[0]*.7+f[0]*.6,d[1]*.7+f[1]*.6+.22,d[2]*.7+f[2]*.6),fr=NZ(d[0]+rr(-.75,.75),d[1]+rr(-.6,.75),d[2]+rr(-.75,.75));
  const hh=(p[1]-H0)/(H1-H0),re=Math.hypot(p[0]-cc[0],p[2]-cc[2])/RM,k=cl(.36+.42*hh+.2*re+.2*d[1]*q-(1-q)*.45+rr(-.07,.07),.28,1.12);
  cartao(o,p,fr,l[3]*tam*rr(.85,1.2),cel,nrm,k)}})};
const ESP={
 // A: copa arredondada larga (ipê, oiti, cambará)
 A:()=>{const o=novo();galho(o,[[0,-.1,0],[.05,.5,.02],[.16,1.9,.06],[.08,3.5,-.1]],[.29,.19,.155,.12],7);
  const lob=[[0,6.7,0,2.1,1.6],[1.9,5.6,.7,1.65,1.3],[-1.7,5.8,-.9,1.75,1.4],[.1,5.2,-1.95,1.55,1.25],[-.5,5.3,1.9,1.6,1.3],[1.2,6.3,-1.2,1.4,1.15],[-1.4,6.6,.9,1.4,1.1]];
  lob.forEach((l,i)=>i<6&&galho(o,curva3([.1,rr(2.6,3.4),-.05],[l[0]*.85,l[1]-.3,l[2]*.85],.16),[.12,.09,.06,.025],4));copa(o,lob,CEL.copa,17,1.02,[0,5.3,0]);return fecha(o)},
 // B: cerrado tortuoso, copa rala em tufos
 B:()=>{const o=novo();galho(o,[[0,-.1,0],[.1,.45,.03],[.38,1.25,.1],[-.08,2.2,.32],[.2,3,.05]],[.25,.19,.16,.13,.09],6,1.12);
  const lob=[[.55,4.4,.1,1.25,.8],[-1.15,3.75,.7,1.05,.68],[1.25,3.5,-.95,1,.66],[-.35,3.55,-1.25,.95,.62],[.6,3.3,1.35,.9,.6]],b=[[.2,3,.05],[-.05,2.2,.3],[.25,1.6,.15],[-.05,2.3,.25],[.1,2.6,.15]];
  lob.forEach((l,i)=>galho(o,curva3(b[i],[l[0],l[1]-.1,l[2]],.2),[.09,.075,.05,.02],4,1.1));copa(o,lob,CEL.cerr,13,1.12,[0,3.2,0],.45);return fecha(o)},
 // C: mangueira de quintal, copa baixa, densa e redonda
 C:()=>{const o=novo();galho(o,[[0,-.1,0],[.02,.4,0],[0,1.4,0],[.1,2.5,0]],[.55,.42,.34,.28],8);
  const lob=[[0,5.6,0,2.2,1.65],[1.9,4.3,.3,1.8,1.5],[-1.2,4.3,1.75,1.8,1.5],[-1,4.4,-1.8,1.8,1.45],[1,4.2,-1.8,1.6,1.35],[1,4.4,1.9,1.65,1.4],[-2.05,4.1,0,1.65,1.4],[.9,5.6,-.7,1.5,1.2]];
  lob.forEach((l,i)=>i&&galho(o,curva3([.08,rr(1.9,2.6),0],[l[0]*.8,l[1]-.2,l[2]*.8],.14),[.17,.13,.08,.03],4,.85));copa(o,lob,CEL.manga,18,1,[0,4.1,0],.66);return fecha(o)},
 // P: bocaiuva: estipe com anéis e bojo, coroa de folhas pinadas arqueadas
 P:()=>{const o=novo();galho(o,[[0,-.1,0],[.05,.5,.01],[.16,1.8,.03],[.3,3.6,.06],[.4,5.4,.09],[.45,7,.1]],[.24,.17,.18,.2,.15,.13],7,.95);const T=[.45,7,.1],c=CEL.palma;
  for(let k=0;k<17;k++){const a=k*2.4+rr(-.2,.2),t=k/17,inc=1.25-t*1.55,L=rr(2.9,3.5),dx=Math.cos(a),dz=Math.sin(a),pr=[];let x=0,y=0,an=inc;for(let s=0;s<=4;s++){pr.push([x,y,an]);x+=Math.cos(an)*L/4;y+=Math.sin(an)*L/4;an-=.36+t*.1}
   const kk=.62+.42*(1-t);for(const lado of[-1,1])for(let s=0;s<4;s++){const pt=(i,b)=>{const q=pr[i],w=b?.82*lado:0,cai=b?-.3:0;return[T[0]+dx*q[0]-dz*w,T[1]+q[1]+cai,T[2]+dz*q[0]+dx*w,c[0]+(c[2]-c[0])*i/4,(c[1]+c[3])/2+(b?lado*(c[3]-c[1])*.49:0)]},v=[pt(s,0),pt(s+1,0),pt(s+1,1),pt(s,1)];
    for(const i of[0,1,2,0,2,3]){const w=v[i];o.P.push(w[0],w[1],w[2]);o.Q.push(...NZ(dx*.35-dz*lado*.3,.85,dz*.35+dx*lado*.3));const m=kk*(i===2||i===3?1.05:.85);o.C.push(m,m,m*.92);o.U.push(w[3],w[4]);o.F.push(.5+s*.5)}}}
  for(let i=0;i<8;i++)cartao(o,[T[0]+rr(-.2,.2),T[1]-rr(0,.4),T[2]+rr(-.2,.2)],NZ(rr(-1,1),0,rr(-1,1)),.7,CEL.casca,[0,.5,0],.55,1,0);return fecha(o)},
 // S: arbusto
 S:()=>{const o=novo();copa(o,[[0,.62,0,.62,.6],[.42,.42,.2,.45,.42],[-.36,.45,-.26,.46,.44]],CEL.copa,6,1.35,[0,.25,0],.4);return fecha(o)}};
// árvore grande em (57; -20): mangueira velha, copa de ~9 m de raio, tronco curto e grosso com raízes, galhos em dois níveis
const grande=()=>{const o=novo();galho(o,[[0,-.3,0],[0,.18,0],[.03,.7,.02],[.08,1.6,.05],[.15,2.7,.1]],[1.5,1.08,.85,.74,.72],10,.9);
 for(let k=0;k<7;k++){const a=k*.9+rr(-.2,.2);galho(o,[[Math.cos(a)*.62,.62,Math.sin(a)*.62],[Math.cos(a)*1.15,.2,Math.sin(a)*1.15],[Math.cos(a)*1.95,-.12,Math.sin(a)*1.95]],[.26,.2,.06],5,.85)}
 const lob=[],pr=[];for(let k=0;k<7;k++){const a=k/7*6.283+rr(-.15,.15),R=rr(4.1,5),e=[Math.cos(a)*R,rr(5.2,6.2),Math.sin(a)*R],c=curva3([.15,rr(2.2,2.8),.1],e,.4);galho(o,c,[.42,.32,.24,.13],7,.88);pr.push([c,a])}
 {const c=curva3([.15,2.6,.1],[.4,8.6,-.2],.35);galho(o,c,[.42,.33,.22,.1],6,.85)}
 for(let k=0;k<11;k++){const a=k/11*6.283+rr(-.1,.1),R=6.5+rr(-.45,.55);lob.push([Math.cos(a)*R,rr(4.6,6),Math.sin(a)*R,rr(2.2,2.7),rr(1.7,2.1)])}
 for(let k=0;k<8;k++){const a=k/8*6.283+.3,R=rr(4,4.8);lob.push([Math.cos(a)*R,rr(7.6,8.4),Math.sin(a)*R,rr(2.3,2.8),rr(1.7,2.1)])}
 for(let k=0;k<5;k++){const a=k/5*6.283+.7;lob.push([Math.cos(a)*2,rr(9.4,10.1),Math.sin(a)*2,rr(2.2,2.6),rr(1.5,1.8)])}lob.push([0,7,0,3.6,2.4,.7]);
 lob.forEach((l,i)=>{if(i>18)return;let b=null,m=1e9;pr.forEach(q=>{const p=q[0][2],d=Math.hypot(p[0]-l[0],p[2]-l[2]);if(d<m){m=d;b=p}});galho(o,curva3(b,[l[0]*.92,l[1]-.3,l[2]*.92],.25),[.16,.12,.08,.03],4,.8)});
 copa(o,lob,CEL.manga,30,.84,[0,5.4,0],.7);return fecha(o)};

const TA={A:[],B:[],C:[]},DOMO=[],PALM=[],ARB=[],CAP=[];
const longe=(x,z,m)=>{m*=m;for(let i=0;i<N;i+=3){const p=PT[i][0]-x,q=PT[i][1]-z;if(p*p+q*q<=m)return false}return true};
const arv=(t,x,z,s)=>TA[t].push([x,z,s,rnd()*6.28]);
// listadas no levantamento (raio da copa → escala) + grupos lidos na foto a nordeste/leste
[[88,19,2,'B'],[84,22,1.5,'B'],[45,-72,6,'C'],[48,-88,4,'A'],[57,-79,4,'A'],[-123,-53,4,'C'],[-108,-93,4,'A'],[-90,-96,3,'B'],[-18,121,4.6,'C'],[-27,116,3.6,'C'],[25,107,3.8,'C'],
 [104,-92,6,'C'],[114,-86,6,'A'],[120,-96,5,'C'],[97,-85,4,'A'],[118,-57,7,'C'],[125,-52,5,'A'],[112,-50,3,'B'],[143,-38,5,'A'],[134,-78,6,'C'],[146,-86,6,'A'],[140,-97,5,'C'],[129,4,3,'B'],[141,22,4,'B'],[148,-6,4,'A'],[134,-22,3,'B'],[150,-58,4.5,'C']]
 .forEach(v=>arv(v[3],v[0],v[1],v[2]/(v[3]==='B'?2.1:v[3]==='A'?3.4:3.9)));
// borda da mata junto à R. Jacó e à rua de continuação (borda nítida na rua)
for(let a=12;a<204;a+=rr(5.5,8.5))arv(rnd()<.6?'A':'C',...XZ(a,rr(7.6,10.5)),rr(1.05,1.5));
for(let b=14;b<150;b+=rr(7,11))arv(rnd()<.6?'A':'C',...XZ(rr(8.8,11),b),rr(1,1.4));
for(let a=224;a<330;a+=rr(7,11))arv(rnd()<.6?'A':'C',...XZ(a,rr(8,10.5)),rr(1.05,1.5));
for(let b=14;b<120;b+=rr(8,12)){arv(rnd()<.6?'A':'C',...XZ(aMil(b)-rr(8.5,10.5),b),rr(1,1.4));arv(rnd()<.5?'A':'C',...XZ(aMil(b)+rr(8.5,10.5),b),rr(1,1.4))}
// espalhadas por zona (só até ~215 m; dali em diante o anel pintado do horizonte)
for(let i=0;i<2600;i++){const x=rr(-215,215),z=rr(-215,215),zn=zona(x,z),d=Math.hypot(x,z);if(d>215||zn==='K'||zn==='M'||zn==='L'||dRua(x,z)<3||!longe(x,z,W+13))continue;
 const dens=zn==='N'?(fbm(x/45+2,z/45)>.5?.11:.03):zn==='E'?.022:zn==='B'?.014:.03;if(rnd()>dens)continue;
 const t=zn==='N'?pick(['A','A','C','B']):pick(['B','B','A','C']);if([...TA.A,...TA.B,...TA.C].every(q=>Math.hypot(q[0]-x,q[1]-z)>5))arv(t,x,z,rr(.75,1.35))}
await P_();
// quintais (mangueira no fundo do lote)
LOTES.forEach(L=>{if(L.arv){const p=XZ(L.arv[0],L.arv[1]),d=Math.hypot(p[0],p[1]);if(L.t3)arv('C',p[0],p[1],rr(.6,.95));else if(d<420)DOMO.push([p[0],p[1],rr(2.6,3.8)])}});
// palmeiras (bocaiuva/babaçu): algumas no cerrado a leste, no norte e nos quintais
[[131,-64],[152,-30],[146,12],[108,-74],[-40,-118],[22,-112],[70,-118],[-132,-78],[-112,84],[-124,26],[-104,128],[168,-70],[160,48],[-150,-110],[2,-150],[188,-10],[-36,172],[-142,150]].forEach(v=>PALM.push([v[0],v[1],rr(.8,1.25),rnd()*6.28]));
// mata ao sul: copas que passam por cima do tapete (o tapete é uma malha ondulada, mais abaixo); densas só junto da rua
const MATA=[];for(let i=0;i<4000&&MATA.length<520;i++){const a=rr(11,427),b=11+Math.pow(rnd(),1.5)*328;if(Math.abs(a-212)<11||rnd()>(b<45?.9:.35))continue;const p=XZ(a,b);if(Math.hypot(p[0],p[1])<340)MATA.push([p[0],p[1],rr(.85,1.4)*(b>60?1.35:1),b])}
// além da área mapeada: capões e árvores soltas, poucas (servem às câmeras De cima e Livre)
for(let i=0;i<3000&&DOMO.length<330;i++){const a=rnd()*6.283,d=rr(230,620),x=Math.cos(a)*d,z=Math.sin(a)*d,zn=zona(x,z);if(zn==='M'||zn==='K'||zn==='L'||dRua(x,z)<3)continue;if(rnd()>(fbm(x/70+9,z/70)>.58?.5:.06))continue;DOMO.push([x,z,rr(4,7)*(d>420?1.5:1)])}
await P_();

// arbustos e touceiras de capim (tudo em cartão): beiras das ruas, norte, baldio, cerca viva da Av. Mil, borda da mata
const livreTV=(x,z)=>!perto(x,z,8);
{const naBeira=(x,z)=>PK.pistasup&&PK.pistasup.paved&&PK.pistasup.paved(x,z,1.5);let nc=0;
 for(let i=0;i<9000&&nc<520;i++){if(!(i&255))await P_();const x=rr(-170,170),z=rr(-160,170),zn=zona(x,z);if(zn==='M'||zn==='L'||!livreTV(x,z))continue;const dr=dRua(x,z);if(dr<.4||!longe(x,z,W+9.5))continue;if(zn==='K'&&!(x>5&&z<-45&&longe(x,z,W+14)&&dLine(x,z,EST)>7))continue;
  const p=zn==='N'?.8:zn==='B'?.45:zn==='E'?.25:zn==='K'?.5:.2;if(rnd()>p*(dr<4?1.4:1))continue;nc++;(rnd()<(zn==='N'?.42:.3)?ARB:CAP).push([x,z,rr(.8,1.7),rnd()])}
 for(const p of resamp(RUAS[1].p,2.6))if(p[1]>-46&&p[1]<36&&rnd()<.85)ARB.push([p[0]+p[3]*8.4+rr(-.6,.6),p[1]-p[2]*8.4+rr(-.6,.6),rr(1.1,1.9),0]);
 // sub-bosque na beira da mata: duas fileiras de moitas altas fecham a vista entre os troncos
 for(const[b0,b1,s0,s1,ps]of[[6,7.4,1,1.7,2.4],[8,9.8,2,3.2,2.6]])for(let a=8;a<206;a+=rr(.7,1.3)*ps){const p=XZ(a,rr(b0,b1));ARB.push([p[0],p[1],rr(s0,s1),0])}
 for(let b=8;b<120;b+=rr(2.2,3.6)){const p=XZ(rr(7.2,9),b);ARB.push([p[0],p[1],rr(1.6,2.8),0])}
 for(let a=9;a<206;a+=rr(1.6,3)){const p=XZ(a,rr(5.7,7));CAP.push([p[0],p[1],rr(.9,1.5),rnd()*.8])}
 for(const D of[DIV_S,DIV_L])for(const p of resamp(D,1.9))if(rnd()<.6){const x=p[0]+rr(-1,1),z=p[1]+rr(-1,1),q=recua(x,z,7.6);if(livreTV(q[0],q[1])&&!naBeira(q[0],q[1]))CAP.push([q[0],q[1],rr(.4,.8),rnd()*.8])}
 for(const r of RUAS.slice(0,4))for(const p of resamp(r.p,4)){if(Math.hypot(p[0],p[1])>180)continue;for(const s of[-1,1])if(rnd()<.4){const d=r.w/2+rr(.3,1.6),x=p[0]-p[3]*d*s,z=p[1]+p[2]*d*s,zn=zona(x,z);if(zn!=='L'&&zn!=='K')CAP.push([x,z,rr(.6,1.2),rnd()])}}}
await P_();
const mArv=folha(tFolha,{vc:1,k:'arv'}),mArvS=new T3.MeshBasicMaterial({map:tFolha,alphaTest:.5,side:T3.DoubleSide}),mArvM=folha(tFolha,{vc:1,k:'arv'}),GEO={};for(const e of'ABCPS'){GEO[e]=ESP[e]();await P_()}
GEO.T=(()=>{const o=novo();for(let k=0;k<3;k++){const a=k*1.047+.2,c=Math.cos(a)*.5,s=Math.sin(a)*.5,q=k+1,u0=q/4+.006,u1=(q+1)/4-.006,v=[[-c,0,-s,u0,.004],[c,0,s,u1,.004],[c,1,s,u1,.494],[-c,1,-s,u0,.494]];for(const i of[0,1,2,0,2,3]){const w=v[i];o.P.push(w[0],w[1],w[2]);o.Q.push(...NZ(w[0]*.5,1,w[2]*.5));const m=w[1]?1:.5;o.C.push(m,m,m);o.U.push(w[3],w[4]);o.F.push(w[1]*3)}}return fecha(o)})(); // touceira de capim alto
// ---------- impostores: cada espécie é fotografada uma vez (3 alturas de câmera) e vira 1 cartão de 2 triângulos ao longe ----------
const IMP=['A','B','C','P','S','T'],IH=['A','B','C'],DIM={}; // P (palmeira), S (arbusto) e T (capim) só existem em cartão
const fImp=async CELI=>{const cw=CELI*3,ch=CELI*6,d=new Uint8Array(cw*ch*4),rt=new T3.WebGLRenderTarget(cw,CELI,{samples:4}),cam=new T3.OrthographicCamera(-1,1,1,-1,.1,100),cena=new T3.Scene(),m=new T3.MeshBasicMaterial({map:tFolha,vertexColors:true,alphaTest:.42,side:T3.DoubleSide,fog:false,toneMapped:false});
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>','gl_FragColor=vec4(pow(gl_FragColor.rgb,vec3(1./2.2)),1.);')};
 const R=PK.R,me=new T3.Mesh(GEO.A,m);cena.add(me);me.frustumCulled=false;
 for(let i=0;i<IMP.length;i++){const e=IMP[i],g=GEO[e];m.map=e==='T'?tCapim:tFolha;g.computeBoundingBox();const b=g.boundingBox,cy=(Math.max(0,b.min.y)+b.max.y)/2,h=(b.max.y-Math.max(0,b.min.y))/2,rx=Math.max(-b.min.x,b.max.x,-b.min.z,b.max.z),rad=Math.max(h,rx)*1.05;DIM[e]={cy,rad,rx,alt:b.max.y};me.geometry=g;
  // o estado do desenhador é guardado e devolvido em cada espécie (entre uma e outra o navegador respira)
  const o={rt:R.getRenderTarget(),c:R.getClearColor(new T3.Color()),a:R.getClearAlpha(),ac:R.autoClear,sm:R.shadowMap.needsUpdate},f=new Uint8Array(cw*CELI*4);R.shadowMap.needsUpdate=false;R.setClearColor(0,0);rt.viewport.set(0,0,cw,CELI);R.setRenderTarget(rt);R.clear();R.autoClear=false;
  [.06,.72,1.5].forEach((el,j)=>{cam.left=cam.bottom=-rad;cam.right=cam.top=rad;cam.up.set(0,1,0);cam.position.set(0,cy+Math.sin(el)*30,Math.cos(el)*30);cam.lookAt(0,cy,0);cam.updateProjectionMatrix();rt.viewport.set(j*CELI,0,CELI,CELI);R.setRenderTarget(rt);R.render(cena,cam)});
  R.readRenderTargetPixels(rt,0,0,cw,CELI,f);R.setRenderTarget(o.rt);R.setClearColor(o.c,o.a);R.autoClear=o.ac;R.shadowMap.needsUpdate=o.sm;
  // cor média da espécie nos pixels vazios (sem franja escura)
  const s=[0,0,0];let n=0;for(let k=0;k<f.length;k+=4)if(f[k+3]>200){s[0]+=f[k];s[1]+=f[k+1];s[2]+=f[k+2];n++}for(let k=0;k<f.length;k+=4){const a=f[k+3]/255;if(a<.99)for(let q=0;q<3;q++)f[k+q]=s[q]/(n||1)*(1-a)+f[k+q]*a}
  d.set(f,i*cw*CELI*4);await P_()}
 rt.dispose();m.dispose();
 const t=new T3.DataTexture(d,cw,ch,T3.RGBAFormat);t.colorSpace=T3.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T3.LinearMipmapLinearFilter;t.magFilter=T3.LinearFilter;t.needsUpdate=true;return t},tImp=await fImp(192);await P_();

// ---------- lista única de árvores: modelo completo só perto da câmera; todo o resto num lote só de cartões (1 chamada, 2 triângulos cada) ----------
const uDC={value:new T3.Vector4()},CORTE=[.5,.7,.86,2]; // sorteio (pr) abaixo do corte = aparece a partir deste nível
const TREE=[],LOD={hi:{},HD:[24,32,44,56]};
const poe=(e,x,z,s,rot,c,pr=0,soLonge=0,ky=1)=>{const k=[s*rr(.92,1.1),s*rr(.9,1.12)*ky,s*rr(.92,1.1)],y=hAt(x,z)-.05,m=new T3.Matrix4().compose(PK.V(x,y,z),new T3.Quaternion().setFromAxisAngle(PK.V(0,1,0),rot),PK.V(...k)),r=(k[0]+k[2])/2;TREE.push({e,x,y,z,s:r,sy:k[1]/r,h:rnd(),m:m.elements,c,pr,soLonge,ei:IMP.indexOf(e)})};
const tom=(a,b,v=.12)=>{const k=rr(a,b);return[k*rr(1-v,1+v),k,k*rr(1-v*1.3,1+v*.5)]};
for(const t of'ABC')TA[t].forEach(v=>poe(t,v[0],v[1],v[2],v[3],t==='B'?tom(.95,1.3):tom(.82,1.2)));
PALM.forEach(v=>poe('P',v[0],v[1],v[2],v[3],tom(1,1.3),0,1));
DOMO.forEach(v=>{const zn=zona(v[0],v[1]),e=zn==='E'||zn==='C'?pick(['B','A','B','C']):pick(['A','C','A','B']);poe(e,v[0],v[1],v[2]/(e==='B'?2.1:e==='A'?3.4:3.9),rnd()*6.28,tom(.78,1.2),rnd(),1)});
MATA.forEach(v=>poe(rnd()<.55?'A':'C',v[0],v[1],v[2],rnd()*6.28,tom(.85,1.25,.16),v[3]<30?0:rnd(),1));
// na reta oeste, larga, as placas ficam mais longe do eixo
const reta=(x,z)=>{for(let i=205;i<272;i+=2)if(Math.hypot(PT[i][0]-x,PT[i][1]-z)<20)return true;return false};
// nada de moita ou capim alto entre a pista e as placas
const fora=v=>!perto(v[0],v[1],7.5)&&longe(v[0],v[1],W+9)&&!reta(v[0],v[1]);
ARB.forEach(v=>{if(fora(v))poe('S',v[0],v[1],v[2],0,tom(.85,1.35,.16),v[3]*.95,1,.85)});
CAP.forEach(v=>{if(fora(v)){const seco=rnd()<.42,t=seco?tom(.3,.44,.05):tom(.2,.33,.08),q=seco?[1.15,.95,.62]:[.82,1.05,.42];poe('T',v[0],v[1],v[2]*1.25,0,t.map((k,i)=>k*q[i]),v[3],1,.8)}});
for(const e of IH){const L=TREE.filter(t=>t.e===e&&!t.soLonge),n=L.length,im=new T3.InstancedMesh(GEO[e],mArv,n);im.setColorAt(0,new T3.Color(1,1,1));im.instanceMatrix.setUsage(T3.DynamicDrawUsage);im.count=0;im.frustumCulled=false;im.receiveShadow=true;im.name='arvores_'+e;PK.GRS.arvores.add(im);LOD.hi[e]=im;
 // só para o mapa de sombra: as árvores da espécie perto do kartódromo, sem custo na imagem (count volta a 0 depois da passada de sombra)
 const Ls=L.filter(t=>Math.hypot(t.x,t.z)<175),so=new T3.InstancedMesh(GEO[e],mArvS,Ls.length),M=new T3.Matrix4();Ls.forEach((t,i)=>so.setMatrixAt(i,M.fromArray(t.m)));so.castShadow=true;so.receiveShadow=false;so.frustumCulled=false;so.count=0;so.name='sombra_arvores_'+e;so.onBeforeShadow=()=>{so.count=Ls.length};so.onAfterShadow=()=>{so.count=0};PK.GRS.arvores.add(so)}
await P_();
{const nv=t=>{let k=0;while(t.pr>=CORTE[k])k++;return k},L=TREE.map(t=>[nv(t),Math.hypot(t.x,t.z),t]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),nT=L.length,qt=[0,1,2,3].map(k=>L.filter(a=>a[0]<=k).length);
 const g=new T3.InstancedBufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setAttribute('normal',new T3.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));g.setAttribute('uv',new T3.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);
 const iP=new Float32Array(nT*4),iQ=new Float32Array(nT*4),iC=new Float32Array(nT*3);L.forEach(([,,t],i)=>{iP.set([t.x,t.y,t.z,t.s],i*4);iQ.set([t.ei,t.h,t.sy,t.soLonge?0:1],i*4);iC.set(t.c,i*3)});for(const[n,a,k]of[['iP',iP,4],['iQ',iQ,4],['iC',iC,3]])g.setAttribute(n,new T3.InstancedBufferAttribute(a,k));
 const m=folha(tImp,{k:'imp',u:{uDC},tl:.1,vh:`uniform vec4 uDC;\nattribute vec4 iP,iQ;attribute vec3 iC;varying vec3 vIc;vec3 iPos;\nconst vec4 DM[${IMP.length}]=vec4[${IMP.length}](${IMP.map(e=>`vec4(${DIM[e].cy.toFixed(3)},${DIM[e].rad.toFixed(3)},0.,0.)`).join(',')});\n`,
  vn:`vec3 objectNormal;{vec4 dm=DM[int(iQ.x+.5)];vec3 ct=iP.xyz+vec3(0.,dm.x*iP.w*iQ.z,0.),v=normalize(cameraPosition-ct),rt=normalize(vec3(v.z,0.,-v.x)+vec3(1e-5,0.,0.)),up=vec3(0.,1.,0.);vec2 c=position.xy;float j=0.;vec2 q=c;
if(v.y>.4){up=cross(v,rt);j=1.;if(v.y>.86){j=2.;float an=iQ.y*6.283,sn=sin(an),cs=cos(an);q=mat2(cs,sn,-sn,cs)*c;}}
iPos=ct+(rt*q.x+up*q.y*(j<.5?iQ.z:1.))*dm.y*iP.w;
if(iQ.w>.5&&distance(iP.xyz+vec3(0.,3.,0.),uDC.xyz)<uDC.w)iPos=vec3(0.,-90.,0.);
objectNormal=normalize(v*.6+rt*q.x*.75+up*q.y*.75+vec3(0.,.38,0.));
vec2 u=uv;if(iQ.y>.5&&j<1.5)u.x=1.-u.x;vMapUv=(vec2(j,iQ.x)+u*.984+.008)/vec2(3.,6.);vIc=iC;vF=1.;}`,
  vb:'vec3 transformed=iPos;',fh:'varying vec3 vIc;\n',fm:'diffuseColor.rgb*=vIc;'});
 const me=new T3.Mesh(g,m);me.frustumCulled=false;me.receiveShadow=false;me.name='arvores_cartoes';PK.GRS.arvores.add(me);AO_NIVEL.push(()=>{g.instanceCount=qt[NV]});LOD.cartoes=qt;
 // refeito só quando a câmera anda 4 m, sem alocar
 const PR=TREE.filter(t=>!t.soLonge),cn={A:0,B:0,C:0};let ux=1e9,uy=0,uz=0;LOD.zera=()=>{ux=1e9};
 LOD.att=()=>{const c=PK.C.position,dx=c.x-ux,dy=c.y-uy,dz=c.z-uz;if(dx*dx+dy*dy+dz*dz<16)return;ux=c.x;uy=c.y;uz=c.z;const D=LOD.HD[NV],D2=D*D;uDC.value.set(ux,uy,uz,D);cn.A=cn.B=cn.C=0;
  for(let i=0;i<PR.length;i++){const t=PR[i],a=t.x-ux,b=t.y+3-uy,d=t.z-uz;if(a*a+b*b+d*d<D2){const im=LOD.hi[t.e],k=cn[t.e]++;im.instanceMatrix.array.set(t.m,k*16);im.instanceColor.array.set(t.c,k*3)}}
  for(let i=0;i<IH.length;i++){const e=IH[i],im=LOD.hi[e],n=cn[e];if(n){im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true}im.count=n;im.visible=n>0}}}
{const big=PK.add(grande(),mArvM,true);big.position.set(57,0,-20);big.name='arvore_grande'}
await P_();
// tapete da mata: malha ondulada escura abaixo do dossel (fecha o fundo) com saia até o chão na borda; as duas quadras numa malha só
{const tc=PK.tex(PK.cvs(256,256,x=>{x.scale(.5,.5);const w=512;x.fillStyle='#24391a';x.fillRect(0,0,w,w);for(let i=0;i<46;i++){const px=rnd()*w,py=rnd()*w,q=rr(34,62),l=rr(.85,1.2),h=rr(90,108);for(let k=0;k<44;k++){const a=rnd()*6.283,d=Math.sqrt(rnd())*q,X0=px+Math.cos(a)*d,Y0=py+Math.sin(a)*d*.9,c=hsl(h+rr(-6,6),rr(28,40),l*(17+15*(1-d/q)*rr(.6,1.2)));const m=rr(7,13);x.fillStyle=c;volta(w,X0,Y0,20,(X,Y)=>{x.beginPath();x.ellipse(X,Y,m,m*.75,a,0,7);x.fill()})}}}),true);tc.anisotropy=2;
 const P=[],C=[],U=[],I=[];for(const[a0,a1,ca]of[[8.5,203.5,13],[220.5,430,20]]){const As=[a0],Bs=[7.5],o=P.length/3;for(let a=a0+2.2;a<a1-2.2-ca*.4;a+=ca)As.push(a);As.push(a1-2.2,a1);for(let b=9.7;b<340;b+=b<40?8:b<120?14:26)Bs.push(b);Bs.push(342.8,345);const nA=As.length,nB=Bs.length;
  for(let j=0;j<nB;j++)for(let i=0;i<nA;i++){const bd=Math.min(i,j,nA-1-i,nB-1-j),q=bd>1?.3:0,p=XZ(As[i]+rr(-q,q)*ca,Bs[j]+rr(-q,q)*(Bs[Math.min(j+1,nB-1)]-Bs[Math.max(j-1,0)])*.5+(bd<2&&j<2?1.6:0)),y=bd===0?0:bd===1?rr(3.2,5):rr(5,8.2);
   P.push(p[0],hAt(p[0],p[1])+y,p[1]);const k=bd===0?.85:1+y*.07+rr(-.12,.12);C.push(k*rr(.9,1.06),k,k*rr(.85,1.05));U.push((p[0]+y*.7)/24,(p[1]+y*.8)/24)}
  for(let j=0;j<nB-1;j++)for(let i=0;i<nA-1;i++){const a=o+j*nA+i,b=a+1,c=a+nA,d=c+1;(i+j)%2?I.push(a,c,b,b,c,d):I.push(a,c,d,a,d,b)}}
 const g=cru(P,[],C,U);g.setIndex(I);g.computeVertexNormals();
 const m=new T3.MeshLambertMaterial({map:tc,vertexColors:true});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',PK.leve.amb(.2))};m.customProgramCacheKey=()=>'ent_mataL';PK.add(g,m,true).name='mata'}
await P_();

// ---------- horizonte: anel pintado a 335 m (mata, cerrado, loteamento, capões conforme o lado); some quando a câmera sobe ou se afasta ----------
const HZ={f:{value:1}};
{const L=1024,A=128,c=PK.cvs(L,A*4,()=>{}),x=c.getContext('2d'); // 8 px por metro; 4 faixas de 16 m de altura que se repetem na horizontal
 const v=(px,m,f)=>{for(const o of[-L,0,L])if(px+o>-m&&px+o<L+m)f(px+o)};
 const copaH=(px,by,r,h,s,l)=>{const n=20+r*.9|0,D=[];for(let i=0;i<n;i++){const a=rnd()*6.283,d=Math.sqrt(rnd());D.push([Math.cos(a)*d*r,Math.sin(a)*d*r*.68,rr(.22,.4)*r])}D.sort((a,b)=>b[1]-a[1]);v(px,r*2,X=>D.forEach((q,i)=>{x.fillStyle=hsl(h+(i%5)*2-4,s,l*(.72+.5*(1-(q[1]/r+.68)/1.36)));x.beginPath();x.ellipse(X+q[0],by+q[1],q[2],q[2]*.8,0,0,7);x.fill()}))};
 const arvH=(q,px,alt,r,h,s,l)=>{const b=(q+1)*A-5;v(px,8,X=>{x.fillStyle=hsl(32,18,l*.75);x.fillRect(X-1.2,b-alt,2.4,alt)});copaH(px,b-alt,r,h,s,l)};
 const chao=(q,h,s,l,a)=>{const b=(q+1)*A;for(let i=0;i<L;i+=5)v(i+rr(-3,3),14,X=>{x.fillStyle=hsl(h+rr(-6,6),s,l*rr(.8,1.15));x.beginPath();x.ellipse(X,b-3,rr(6,13),a*rr(.6,1.3),0,0,7);x.fill()});x.fillStyle=hsl(h,s,l*.9);x.fillRect(0,b-5,L,5)};
 const faixa=(q,f)=>{x.save();x.beginPath();x.rect(0,q*A+3,L,A-3);x.clip();f(q);x.restore()};
 faixa(0,q=>{for(let i=0;i<46;i++)arvH(q,i*L/46+rr(-9,9),rr(48,74),rr(20,31),104,24,30);for(let i=0;i<58;i++)arvH(q,i*L/58+rr(-8,8),rr(26,50),rr(18,27),98,30,23)});await P_();
 faixa(1,q=>{for(let i=0;i<20;i++)arvH(q,rnd()*L,rr(30,48),rr(13,22),92,20,36);chao(q,76,24,40,11);for(let i=0;i<13;i++)arvH(q,rnd()*L,rr(28,54),rr(15,27),86,27,29)});await P_();
 faixa(2,q=>{for(let i=0;i<17;i++)arvH(q,rnd()*L,rr(34,52),rr(14,24),98,26,29);const b=(q+1)*A;for(let k=0;k<2;k++)for(let i=0;i<L;){const w=rr(48,92),h=k?rr(17,23):rr(26,32),t=rr(5,9),p=pick(PAREDE),tl=pick(TELHA);v(i,100,X=>{x.fillStyle=p;x.fillRect(X,b-h,w-2,h);x.fillStyle='#00000030';x.fillRect(X,b-h,w-2,3);x.fillStyle=tl;x.beginPath();x.moveTo(X-3,b-h);x.lineTo(X+w*.12,b-h-t);x.lineTo(X+w*.88,b-h-t);x.lineTo(X+w+1,b-h);x.fill();x.fillStyle='#3a444a';x.fillRect(X+w*.25,b-h*.66,9,8);x.fillRect(X+w*.62,b-h*.66,9,8)});i+=w+rr(0,16)}for(let i=0;i<5;i++)arvH(q,rnd()*L,rr(16,30),rr(10,17),94,28,26)});await P_();
 faixa(3,q=>{for(let i=0;i<30;i++)arvH(q,rnd()*L,rr(34,58),rr(16,26),100,22,33);chao(q,88,27,33,17);for(let i=0;i<20;i++)arvH(q,rnd()*L,rr(22,42),rr(15,25),92,30,26)});await P_();
 const t=await texAlfa(c,0,(u,w)=>[[58,76,44],[92,104,62],[150,140,116],[70,88,48]][Math.min(3,w*4|0)]);t.wrapS=T3.RepeatWrapping;t.needsUpdate=true;c.width=0;
 const NS=96,R=335,P=[],Q=[],C=[],U=[],I=[],tipo=[];for(let i=0;i<=NS;i++){const a=i/NS*6.2832,z=zona(Math.cos(a)*R,Math.sin(a)*R);tipo.push(z==='M'?0:z==='L'?2:z==='N'?3:z==='E'?1:fbm(Math.cos(a)*2.3+5,Math.sin(a)*2.3+5)>.5?3:1)}tipo[NS]=tipo[0];
 const peso=(q,i)=>{const k=j=>tipo[(j+NS)%NS]===q?1:0;return Math.min(1,(k(i-1)+2*k(i)+k(i+1))/2)};
 for(let q=0;q<4;q++)for(let i=0;i<NS;i++){const p=[peso(q,i),peso(q,i+1)];if(!p[0]&&!p[1])continue;const o=P.length/3;for(const j of[0,1]){const a=(i+j)/NS*6.2832,x=Math.cos(a),z=Math.sin(a),k=.85+.4*fbm(x*3+q,z*3);for(const s of[0,1]){P.push(x*R,s?15.4*k-.6:-.6,z*R);Q.push(-x*.45,.9,-z*.45);C.push(1,1,1,p[j]);U.push((i+j)/NS*16,1-(q+(s?.02:.985))/4)}}I.push(o,o+2,o+1,o+1,o+2,o+3)}
 const g=cru(P,Q,null,U);g.setAttribute('color',new T3.Float32BufferAttribute(C,4));g.setIndex(I);
 const m=new T3.MeshLambertMaterial({map:t,vertexColors:true,transparent:true,depthWrite:false,side:T3.DoubleSide,forceSinglePass:true});m.onBeforeCompile=s=>{s.uniforms.uHz=HZ.f;s.fragmentShader='uniform float uHz;\n'+s.fragmentShader.replace('#include <alphatest_fragment>','diffuseColor.a*=uHz;if(diffuseColor.a<.02)discard;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>',PK.leve.amb(.3))};m.customProgramCacheKey=()=>'ent_horizonte';
 const me=PK.add(g,m,false,false);me.name='horizonte';me.renderOrder=-5;me.frustumCulled=false;HZ.m=me;
 HZ.att=()=>{const c=PK.C.position,f=(1-sst(18,42,c.y))*(1-sst(190,280,Math.sqrt(c.x*c.x+c.z*c.z)));HZ.f.value=f;me.visible=f>.02}}
await P_();
// ---------- capim baixo ao redor da câmera: um só lote que acompanha a vista (posições fixas no mundo) ----------
const GR={N:[2800,6000,10000,16000],L:[21,30,40,52]};
// (rodada 6) o mapa de onde nasce capim (~150 ms de conta, o triplo no celular) NÃO entra mais na espera da abertura: o capim só aparece com a câmera
// abaixo de 6,8 m, e a primeira imagem é a vista aérea. A máscara nasce vazia (nenhuma lâmina) e é calculada em fatias logo depois da primeira imagem;
// quando chega, o capim cresce em meio segundo (uGf) em vez de pipocar. A malha já é desenhada antes (lâminas de tamanho zero): nada compila depois.
{const R=256,k=GN/R,D=new Uint8Array(R*R*4),pv=PK.pistasup&&PK.pistasup.paved,B0=[-51.5,24.5],BU=[.947,-.322],BV=[.322,.947],SM=192,sk=GN/SM;
 const tm=new T3.DataTexture(D,R,R,T3.RGBAFormat);tm.minFilter=tm.magFilter=T3.LinearFilter;tm.needsUpdate=true;let gT0=0;
 const mascara=async()=>{const dP=new Float32Array(SM*SM),dR=new Float32Array(SM*SM),zn=new Array(SM*SM);
 for(let j=0;j<SM;j++){await P_();for(let i=0;i<SM;i++){const x=(i+.5)*sk-GN/2,z=(j+.5)*sk-GN/2;let d=1e9;if(x>-140&&x<140&&z>-115&&z<125)for(let q=0;q<N;q+=2){const e=(PT[q][0]-x)**2+(PT[q][1]-z)**2;if(e<d)d=e}dP[j*SM+i]=Math.sqrt(d);dR[j*SM+i]=dRua(x,z);zn[j*SM+i]=zona(x,z)}}
 for(let j=0;j<R;j++){await P_();for(let i=0;i<R;i++){const x=(i+.5)*k-GN/2,z=(j+.5)*k-GN/2,q=((j*SM/R)|0)*SM+((i*SM/R)|0),o=(j*R+i)*4,Z=zn[q],d=dP[q];let a=0,h=0;
  if(Z!=='L'&&Z!=='M'&&dR[q]>-1){const n=vn(x/7+3,z/7),n2=vn(x/2.3,z/2.3+9);
   if(Z==='K'){a=.5+n*.5;h=.05+.2*Math.max(0,n-.45)+.16*Math.max(0,n2-.6)+.3*sst(14,24,d)*n;
    if(d<34&&pv&&pv(x,z,3.4))a=0;
    else{const s=(x-B0[0])*BU[0]+(z-B0[1])*BU[1],t=(x-B0[0])*BV[0]+(z-B0[1])*BV[1];if((s>-3&&s<109&&t>-3&&t<21)||perto(x,z,6)||(x>46&&x<73&&z>-12&&z<5))a=0;else if(d<14&&pv&&!pv(x,z,4.2))h+=0;else if(d<14)h+=.14*n2}
    if(dLine(x,z,EST)<5)a*=.12}
   else{a=Z==='N'?1:Z==='E'?.5:.7;h=((Z==='N'?.62:.3)+n*.38)*(d<24?.25:1);}
   if(dR[q]<1.2)a*=.35}
  D[o]=a*255;D[o+1]=cl(h,0,1)*255;D[o+2]=cl((hAt(x,z)+1.28)/2.56,0,1)*255;D[o+3]=255}}
 tm.needsUpdate=true;gT0=performance.now();try{PK.redraw()}catch(e){}};
 const g=new T3.InstancedBufferGeometry(),P=[],U=[],F=[];for(const a of[0]){const c=Math.cos(a)*.5,s=Math.sin(a)*.5;for(const[u,v]of[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){P.push((u*2-1)*c,v,(u*2-1)*s);U.push(u,v);F.push(v)}}
 g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.setAttribute('normal',new T3.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));g.setAttribute('uv',new T3.Float32BufferAttribute(U,2));g.setAttribute('aF',new T3.Float32BufferAttribute(F,1));
 const nM=GR.N[3],A=new Float32Array(nM*3);for(let i=0;i<nM;i++){A[i*3]=(i*.7548776662)%1;A[i*3+1]=(i*.5698402910)%1;A[i*3+2]=hsh(i*.37,i*.11)}g.setAttribute('iN',new T3.InstancedBufferAttribute(A,3));
 const u={uC:{value:new T3.Vector2()},uL:{value:52},uMk:{value:tm},uCh:{value:tChao},uGf:{value:0}};GR.u=u;
 const opg={k:'grama',tl:.07,u,vento:1,vh:'attribute vec3 iN;uniform vec2 uC;uniform float uL,uGf;uniform sampler2D uMk,uCh;varying vec3 vGc;varying float vAl;\n',
  vb:`vec2 gp=uC+mod(iN.xy*uL-uC,uL)-uL*.5;vec4 mk=textureLod(uMk,gp/${GN}.+.5,0.);vec3 gc=textureLod(uCh,vec2(gp.x/${GN}.+.5,.5-gp.y/${GN}.),1.).rgb;
float h1=fract(iN.z*7.31),h2=fract(iN.z*19.7),fd=1.-smoothstep(.34,.5,length(gp-uC)/uL),kk=step(iN.z+.001,mk.r)*fd*(1.-smoothstep(4.2,6.8,cameraPosition.y))*uGf;float tr=smoothstep(1.3,1.75,gc.r/max(gc.g,.001));kk*=1.-tr*step(.16,h2);gc=mix(gc,vec3(.23,.2,.09),tr);
float al=(.09+mk.g*.95)*(.55+.9*h1)*kk,lg=(.2+al*.62)*(.75+.6*h2)*kk,an=iN.z*6.283*5.,cs=cos(an),sn=sin(an);
vec3 transformed=vec3(gp.x+(position.x*cs-position.z*sn)*lg,mk.b*2.56-1.29+position.y*al,gp.y+(position.x*sn+position.z*cs)*lg);
transformed.x+=vt(vec3(gp.x,0.,gp.y))*position.y*al*.13;vF=position.y;
vMapUv=vec2((floor(h2*4.)+uv.x*.976+.012)/4.,mk.g>.33?uv.y*.49+.003:uv.y*.49+.503);vGc=gc*mix(vec3(1.06,.98,.85),vec3(.84,1.06,.7),h1)*(.8+.42*h2);`,
  fh:'varying vec3 vGc;\n',fm:'diffuseColor.rgb=vGc*(diffuseColor.r+diffuseColor.g)*mix(mix(1.02,1.5,vF),1.12,smoothstep(14.,46.,length(vViewPosition)));'},m=folha(tCapim,opg);
 // vento já aplicado acima; a parte genérica usa aF (0..1), leve
 const me=new T3.Mesh(g,m);me.frustumCulled=false;me.receiveShadow=true;me.name='grama_perto';PK.GRS.arvores.add(me);GR.m=me;
 const dv=PK.V(0,0,0);GR.att=()=>{const c=PK.C,L=u.uL.value=GR.L[NV];let x=c.position.x,z=c.position.z;c.getWorldDirection(dv);const l=Math.sqrt(dv.x*dv.x+dv.z*dv.z)||1;
  let q=null;if(PK.cam==='tv'){const ks=PK.ks,f=PK.foc;for(let i=0;i<ks.length;i++)if(ks[i].n===f){q=ks[i].g.userData.q;break}}if(q){const d=Math.sqrt((q.x-x)*(q.x-x)+(q.z-z)*(q.z-z));if(d>L*.3){x=q.x+(x-q.x)/d*L*.12;z=q.z+(z-q.z)/d*L*.12}else{x+=dv.x/l*L*.3;z+=dv.z/l*L*.3}}
  else{const a=PK.cam==='livre'&&dv.y<-.05?Math.min(L*.36,-c.position.y/dv.y):L*.36;x+=dv.x/l*a;z+=dv.z/l*a}
  u.uC.value.set(x,z);if(u.uGf.value<1&&gT0)u.uGf.value=Math.min(1,(performance.now()-gT0)/500);me.visible=c.position.y<6.8&&PK.cam!=='cima'};
 AO_NIVEL.push(()=>{me.geometry.instanceCount=GR.N[NV]});
 if(PK.HOOK.pronto)PK.HOOK.pronto.push(()=>{GR.vem=mascara().catch(e=>console.error(e))});else await mascara()}

await P_();

// ---------- casas: só as duas quadras que encostam na rua a oeste (volume com telhado, sem anexos, caixas d'água, portões nem varais) ----------
{const H=[...LOTES.filter(L=>L.h&&L.t3).map(L=>L.h),...SOLTAS.map(s=>(s.cob=1,s.tel='#d9ab90',s))],hw=3.5,hl=5,hp=2.8,hr=3.62;
 // reboco: manchas de chuva escorrida, trinca, remendo e barrado de poeira vermelha; pw = pixels por metro
 const reb=(x,x0,y0,w,h,pw)=>{x.save();x.beginPath();x.rect(x0,y0,w,h);x.clip();x.fillStyle='#f1eee8';x.fillRect(x0,y0,w,h);
  for(let i=0;i<w*h/900;i++){x.globalAlpha=rr(.03,.1);x.fillStyle=rnd()<.6?'#8d8374':'#ffffff';const r=rr(4,26);x.beginPath();x.ellipse(x0+rnd()*w,y0+rnd()*h,r,r*rr(.4,1),rnd()*3,0,7);x.fill()}
  for(let i=0;i<w/26;i++){const px=x0+rnd()*w,l=rr(.15,.6)*h,g=x.createLinearGradient(0,y0,0,y0+l);g.addColorStop(0,'#5d564c');g.addColorStop(1,'#5d564c00');x.globalAlpha=rr(.08,.24);x.fillStyle=g;x.fillRect(px,y0,rr(2,11),l)}
  const b=pw*.75,g=x.createLinearGradient(0,y0+h-b,0,y0+h);g.addColorStop(0,'#b1764f00');g.addColorStop(1,'#a8663fd0');x.globalAlpha=1;x.fillStyle=g;x.fillRect(x0,y0+h-b,w,b);for(let i=0;i<w/7;i++){x.globalAlpha=rr(.1,.35);x.fillStyle='#a9683f';const r=rr(3,13);x.beginPath();x.arc(x0+rnd()*w,y0+h-rnd()*rnd()*b*1.3,r,0,7);x.fill()}
  x.globalAlpha=.4;x.strokeStyle='#8b8172';x.lineWidth=1;for(let i=0;i<w/260;i++){let a=x0+rnd()*w,c=y0+rnd()*h*.6;x.beginPath();x.moveTo(a,c);for(let k=0;k<7;k++){a+=rr(-9,9);c+=rr(4,14);x.lineTo(a,c)}x.stroke()}x.restore()};
 const jan=(x,px,py,w,h,gr)=>{x.fillStyle='#00000038';x.fillRect(px-3,py-2,w+8,h+9);x.fillStyle='#d9d6cf';x.fillRect(px-5,py-5,w+10,h+10);const g=x.createLinearGradient(px,py,px+w,py+h);g.addColorStop(0,'#5a6a74');g.addColorStop(.5,'#2b353c');g.addColorStop(1,'#1b2227');x.fillStyle=g;x.fillRect(px,py,w,h);x.fillStyle='#c9ccce';x.fillRect(px+w/2-2,py,4,h);x.fillRect(px,py+h*.3,w,3);if(gr){x.strokeStyle='#e4e2dc';x.lineWidth=2;for(let i=1;i<8;i++){x.beginPath();x.moveTo(px+w*i/8,py-3);x.lineTo(px+w*i/8,py+h+3);x.stroke()}x.beginPath();x.moveTo(px,py+h*.62);x.lineTo(px+w,py+h*.62);x.stroke()}x.fillStyle='#b5aea2';x.fillRect(px-8,py+h+5,w+16,5)};
 const porta=(x,px,py,w,h,c)=>{x.fillStyle='#d5d0c6';x.fillRect(px-5,py-5,w+10,h+5);x.fillStyle=c;x.fillRect(px,py,w,h);x.fillStyle='#00000030';for(let i=0;i<9;i++)x.fillRect(px,py+h*i/9,w,2);x.fillStyle='#d8d8d0';x.fillRect(px+w-12,py+h*.52,5,9)};
 const tP=PK.cvs(1024,768,x=>{x.fillStyle='#f1eee8';x.fillRect(0,0,1024,768);reb(x,0,0,512,256,73);reb(x,512,0,512,256,73);reb(x,0,256,1024,256,91);reb(x,0,512,1024,256,91);
  porta(x,128,92,68,164,'#7a5336');jan(x,305,92,120,86,1);jan(x,620,88,66,56,1);porta(x,830,92,64,164,'#8b9298');jan(x,180,352,120,88,1);jan(x,590,356,64,52,0);jan(x,800,350,120,88,1);jan(x,330,612,64,52,0);jan(x,690,606,120,88,1)});
 const P=[],Q=[],U=[],pa=(a,b,n,u0,v0,u1,v1)=>{const A=[[a[0],-.3,a[1],u0,v0],[b[0],-.3,b[1],u1,v0],[b[0],hp,b[1],u1,v1],[a[0],hp,a[1],u0,v1]];for(const i of[0,1,2,0,2,3]){P.push(A[i][0],A[i][1],A[i][2]);Q.push(...n);U.push(A[i][3],A[i][4])}},e=.002;
 pa([-hw,hl],[hw,hl],[0,0,1],e,2/3+e,.5-e,1-e);pa([hw,-hl],[-hw,-hl],[0,0,-1],.5+e,2/3+e,1-e,1-e);pa([hw,hl],[hw,-hl],[1,0,0],e,1/3+e,1-e,2/3-e);pa([-hw,-hl],[-hw,hl],[-1,0,0],e,e,1-e,1/3-e);
 for(const s of[1,-1])for(const v of s>0?[[-hw,hp,hl],[hw,hp,hl],[0,hr,hl]]:[[hw,hp,-hl],[-hw,hp,-hl],[0,hr,-hl]]){P.push(...v);Q.push(0,0,s);U.push(.02+(v[0]+hw)/70,.9+(v[1]-hp)*.06)}
 LV.celula('paredes',0,512,512,384,tP);await P_();
 const suj=(x,w,n,cs)=>{for(let i=0;i<n;i++){x.globalAlpha=rr(.04,.14);x.fillStyle=pick(cs);const r=rr(6,38),px=rnd()*w,py=rnd()*w;volta(w,px,py,r,(X,Y)=>{x.beginPath();x.ellipse(X,Y,r*.5,r,0,0,7);x.fill()})}x.globalAlpha=1};
 const tFib=PK.cvs(256,256,(x,w)=>{for(let i=0;i<w;i+=16){const g=x.createLinearGradient(i,0,i+16,0);g.addColorStop(0,'#c6c4be');g.addColorStop(.3,'#ffffff');g.addColorStop(.55,'#f4f2ee');g.addColorStop(1,'#bfbdb7');x.fillStyle=g;x.fillRect(i,0,16,w)}suj(x,w,70,['#4c4a40','#6a6350','#8a5a3c','#ffffff','#3c4034']);
  for(let j=0;j<2;j++){x.fillStyle='#0000004a';x.fillRect(0,j*128+124,w,4);x.fillStyle='#ffffff50';x.fillRect(0,j*128,w,2);for(let i=8;i<w;i+=48){x.fillStyle='#57483a';x.beginPath();x.arc(i,j*128+112,2.2,0,7);x.fill()}}for(let i=0;i<3;i++){x.globalAlpha=.1;x.fillStyle=pick(['#fff','#554f45']);x.fillRect(((rnd()*3)|0)*80,(i%2)*128,80,128)}x.globalAlpha=1});
 const tCer=PK.cvs(256,256,(x,w)=>{for(let j=0;j<8;j++)for(let i=0;i<16;i++){const v=rr(.72,1.04);const g=x.createLinearGradient(i*16,0,i*16+16,0),c=f=>`rgb(${Math.min(255,250*v*f)|0},${Math.min(255,240*v*f)|0},${Math.min(255,232*v*f)|0})`;g.addColorStop(0,c(.5));g.addColorStop(.35,c(1));g.addColorStop(.7,c(.92));g.addColorStop(1,c(.45));x.fillStyle=g;x.fillRect(i*16,j*32,16,32);x.fillStyle='#0006';x.fillRect(i*16,j*32+28,16,4)}suj(x,w,70,['#2f2a24','#4a4636','#ffffff'])});
 const ox=hw+.02,oz=hl+.28,ye=hp-.1;const telha=(mu,mv)=>{const RP=[],RU=[];for(const s of[-1,1])for(const[x,z,u,v]of(s<0?[[-ox,oz,0,0],[0,oz,0,1],[0,-oz,1,1],[-ox,oz,0,0],[0,-oz,1,1],[-ox,-oz,1,0]]:[[ox,-oz,0,0],[0,-oz,0,1],[0,oz,1,1],[ox,-oz,0,0],[0,oz,1,1],[ox,oz,1,0]])){RP.push(x,x?ye:hr+.05,z);RU.push(u*mu,v*mv)}return cru(RP,null,null,RU)};
 {const pad=(t,mu,mv)=>PK.cvs(256,128,x=>{const a=256/mu,b=128/mv;for(let i=0;i<mu;i++)for(let j=0;j<mv;j++)x.drawImage(t,i*a,128-(j+1)*b,a,b)});LV.celula('fib',512,512,256,128,pad(tFib,4,1.5));LV.celula('cer',768,512,256,128,pad(tCer,3,1.4))}
 await P_();
 const gP=cru(P,Q,null,U),gF=telha(4,1.5),gC=telha(3,1.4),MH=H.map(v=>M4(v.x,hAt(v.x,v.z),v.z,v.rot,v.sx,v.sy,v.sz));
 H.forEach((v,i)=>{assa(gP,MH[i],lin(v.par),{cel:'paredes'});v.cob===1?assa(gC,MH[i],lin(v.tel),{cel:'cer',mu:3,mv:1.4,cima:1}):assa(gF,MH[i],lin(v.tel),{cel:'fib',mu:4,mv:1.5,cima:1})});
 marco('casas','casas_paredes',gP,MH);await P_();
 // muros: a divisa do quarteirão com a rua a oeste (o que se vê da pista), a frente e uma lateral de cada lote; sem tampa
 const g=ni(new T3.BoxGeometry(1,1,1)).translate(0,.5,0),mu=(a,b,l,ao,c,h)=>{const p=XZ(a,b);assa(g,M4(p[0],hAt(p[0],p[1])-.3,p[1],GA+(ao?Math.PI/2:0),l,h+.3,.3),lin(c),{poeira:1,topo:false})};
 for(const L of LOTES){if(!L.t3)continue;const dp=Math.abs(L.bF-L.bB),bm=(L.bF+L.bB)/2,w=L.a1-L.a0,rua=L.k===L.n-1;if(rua)mu(L.a1+.75,bm,dp,1,['#cfc6b4','#d9d1c0','#c2bbad','#d6cbb0'][(L.bF+999|0)&3],Math.max(L.muro,1.9));if(!L.muro)continue;mu(L.a0,bm,dp,1,L.mc,L.muro);if(L.dir>0)mu((L.a0+L.a1)/2,L.bB,w,0,L.mc,L.muro);if(!(L.h&&L.rec<1))mu(L.a0+w*.33,L.bF,w*.66,0,L.mc,L.muro)}}
await P_();
{const m=LV.malha(SB,LV.fixo,'entorno_fixo',PK.GRS.cerca);m.frustumCulled=false}
PK.HOOK.frame.push(dt=>{uT.value=(uT.value+(dt||0))%3600;LOD.att();GR.att();HZ.att()});
// luz de rua (sódio) no mapa de luz do modo noite, quando esse módulo existir
{let feito=false;const liga=()=>{if(feito||!PK.noite)return;feito=true;LUZ_RUA.forEach(v=>PK.noite.luz(v[0]+v[3]*3,v[1]+v[4]*3,15,[1,.74,.4],.42))};PK.HOOK.setup.push(liga);PK.HOOK.pronto?PK.HOOK.pronto.push(liga):setTimeout(liga,0)}

PK.entorno={nivel:()=>NV,lod:LOD,grama:GR,horizonte:HZ,h:hAt,zona,KART,AB,XZ,postes:POSTES,ruas:RUAS,lotes:LOTES,estimado:['limite norte do terreno','postes de refletor (posição e modelo)','rede elétrica','portão e cerca da entrada','alambrado da divisa (posição)','casas/lotes além da foto','mata e cerrado além da foto','horizonte pintado','relevo','espécie e porte das árvores','capim']};
// ---------- troca de nível: mesma cena; mudam a quantidade de cartões e de capim, a distância das árvores completas e a nitidez do chão ----------
let fim=false;const nivel=n=>{NV=n;AO_NIVEL.forEach(f=>f());LOD.zera();if(fim)chaoRes(n<2?1024:2048)}; // antes da primeira imagem não repinta: `sobe` cuida disso
AO_NIVEL.forEach(f=>f());LOD.att();PK.qual&&PK.qual.aoMudar.push(nivel);
{const sobe=async()=>{if(!fim){LIM=5;await GR.vem;fim=true;chaoRes(NV>1?2048:1024)}};PK.HOOK.pronto?PK.HOOK.pronto.push(sobe):setTimeout(sobe,1500)}
// nada disto se mexe: os grupos saem da conta de matrizes de todo quadro
for(const n of['chao','cerca','arvores','casas']){const g=PK.GRS[n];g.updateMatrixWorld(true);g.traverse(o=>{o.matrixAutoUpdate=false});g.matrixWorldAutoUpdate=false}
PK.entorno.t0=Math.round(T0);PK.entorno.ms=Math.round(performance.now()-T0);
PK.refresh();
})();
if(PK.respira)PK.espera=corpo;else corpo.catch(e=>console.error(e));
})();
