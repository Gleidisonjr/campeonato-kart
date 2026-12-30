// m_pistasup.js — superfícies pavimentadas do Kartódromo de Várzea Grande (asfalto, concreto, zebras, pneus,
// faixa dos boxes), refeitas a partir de ref/LEVANTAMENTO.md e ref/mapa.json. Tudo procedural (canvas + geometria).
// Substitui os grupos antigos `pista`, `zebras` e `pneus` e redefine PK.PIT (eixo da faixa vermelha dos boxes).
// Rodada 6: montado em fatias (o carregador espera PK.espera antes do módulo seguinte): o maior bloco da carga cai de ~350 para ~140 ms.
if(window.PK)window.PK.espera=(async()=>{'use strict';
const PK=window.PK,T0=performance.now();if(!PK||PK.pistasup)return;
// respira só quando já trabalhou ~28 ms desde a última pausa: fatia curta não gasta um quadro de espera (a abertura não fica mais lenta)
let tU=performance.now();const r0=PK.respira,resp=r0?async()=>{if(performance.now()-tU<28)return;await r0();tU=performance.now()}:()=>0;
const {T3,PT,TG,N,DS,W,at,CURV,cvs,tex,std,side,ptAt,inPoly}=PK,OFF=PK.OFF; // OFF = linha de corrida lida em tempo de carga
let sd=20270905;const rnd=()=>{const p=sd*16807;sd=p-Math.floor(p/2147483647)*2147483647;return sd/2147483647},rr=(a,b)=>a+rnd()*(b-a),pick=a=>a[Math.floor(rnd()*a.length)];
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},md=i=>((i%N)+N)%N;
const smooth=(a,w,n=1)=>{for(;n--;)a=a.map((_,i)=>{let s=0;for(let k=-w;k<=w;k++)s+=a[md(i+k)];return s/(2*w+1)});return a};
const chaikin=(p,closed,n=2)=>{for(;n--;){const q=[];const m=p.length;for(let i=0;i<(closed?m:m-1);i++){const a=p[i],b=p[(i+1)%m];if(!closed&&i===0)q.push(a);q.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);if(!closed&&i===m-2)q.push(b)}p=q}return p};

await resp();
// ================= dados do levantamento (metros; x leste, z sul) =================
const LANE=[[-23.8,22],[-7.1,15.2],[31.7,2],[40,1.2],[48,2.5],[56,5],[56,8.5],[48,7],[40,5.8],[33.5,7.2],[-5.4,20.4],[-22.7,25.3]]; // faixa vermelha dos boxes
const TRI=[[56.5,8.8],[61,7.1],[66,4.9],[70,2.1],[73.2,-.4],[73.4,9],[69.5,14.3],[64,13.6],[58.6,11.7]]; // triângulo vermelho
const PATIO=[[48,-9.5],[58,-10.5],[70,-9.5],[71.5,-3],[66,1.5],[57,3],[48,2]]; // pátio de concreto sob a árvore
const AZUL=[[-43.4,35.2],[-40.5,34.2],[-36.6,34.8],[-36.2,38.6],[-37.4,41.2],[-41.6,41.4],[-43.8,38.6]]; // piso com pintura azulada (confiança baixa)
const LAJE=[[-80,14.5],[-70.5,12.5],[-70,20.5],[-79,22.5]],ABA=[[-63,-90],[-61,-90],[-61,-86],[-63,-86]];
const BOLSAO=[[-99,-19],[-92,-15.6],[-84,-15],[-76,-13.6],[-70.8,-10],[-69.6,-5],[-71,.2],[-75.4,2.6],[-79,6.4],[-81,12],[-82,18.5],[-87,18],[-92,4]],ILHA=[-79.4,-4.8,2.7];
const ATALHO=[[-28,50],[-15,48],[-5,46],[5,44.5],[15,43],[28,42.5],[38,45],[42,48]],LIGA=[[-31,45],[-45,45],[-59,45.5]];
const ZEB=[[7,14,1],[19,26,-1],[31,39,1],[39,44,-1],[44,53,1],[114,124,1],[128,138,-1],[143,161,1],[252,264,1],[299,313,-1],[313,322,1],[329,341,-1],[350,357,1],[359,369,-1],[373,384,1],[404,411,-1],[412,418,1],[421,432,-1]]; // [i0,i1,lado] (+1 = direita do piloto)
const CONC=[[76,90,1],[166,208,-1],[263,284,-1],[382,399,-1]]; // trechos em que o piso é concreto: [i0,i1,lado de dentro]
const CSPLIT={76:1,166:2,263:0,382:0}; // onde o concreto encontra o asfalto (m do eixo)

await resp();
// ================= bordas reais por trecho =================
// tL/tR = bordas da faixa de rolamento (m do eixo; esquerda negativa). 8 m na volta, mais nos trechos do levantamento.
let tL=Array(N).fill(-W),tR=Array(N).fill(W);
for(let i=0;i<N;i++){if(i>=76&&i<=90)tR[i]=6;if(i>=214&&i<=262){tL[i]=-3;tR[i]=8.5}if(i>=263&&i<=284)tL[i]=-5.5;if(i>=380&&i<=399){tL[i]=-5.5;tR[i]=4.5}}
tL=smooth(tL,2,2);tR=smooth(tR,2,2);
const isConc=(i,o)=>{i=md(i);for(const [a,b,s] of CONC)if(i>=a&&i<=b){const c=CSPLIT[a];return s>0?o>=c:o<=c}return false};
// força da borracha na linha de corrida: mais nas curvas e nas freadas
// Rodada 6: conta também a SAÍDA da curva (6 passos para trás) e o piso das retas sobe de .52 para .6
let RS=smooth(Array.from({length:N},(_,i)=>{let k=0;for(let j=-6;j<8;j++)k=Math.max(k,Math.abs(at(CURV,i+j))*(1-(j<0?-j*.14:j*.09)));return cl(.6+k*15,.6,1)}),2,1);
const off=i=>at(OFF,i)||0;

await resp();
// ================= texturas =================
const CELU=!!(PK.celular||PK.render&&PK.render.celular),pq=n=>CELU?Math.min(n,2):[0,1,3,3][n]; // PQ do shader: 0 liso · 1 relevo · 2 cor sem repetição · 3 relevo sem repetição (só computador)
const R=PK.R,ANI=Math.min(16,R.capabilities.getMaxAnisotropy()),nivel=()=>PK.qual?PK.qual.n:2;
const wrapd=(w,X,Y,r,f)=>{for(const dx of[-w,0,w])for(const dy of[-w,0,w]){const x=X+dx,y=Y+dy;if(x+r<0||x-r>w||y+r<0||y-r>w)continue;f(x,y)}};
const blob=(x,X,Y,r,c,a)=>{const g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,`rgba(${c},${a})`);g.addColorStop(1,`rgba(${c},0)`);x.fillStyle=g;x.fillRect(X-r,Y-r,2*r,2*r)};
const texN=(c,rp)=>{const t=tex(c,rp);t.anisotropy=ANI;return t};
const rep=(c,sx,sy)=>{const t=texN(c,true);t.repeat.set(sx||1,sy||1);return t};
const lerN=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
const dado=(d,w,h,srgb)=>{const t=new T3.DataTexture(d,w,h,T3.RGBAFormat);t.colorSpace=srgb?T3.SRGBColorSpace:T3.NoColorSpace;t.wrapS=t.wrapT=T3.RepeatWrapping;t.magFilter=T3.LinearFilter;t.minFilter=T3.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=ANI;t.needsUpdate=true;return t};
// normal a partir de um campo de altura (repete nas bordas); x = +u, y = +v
const normalDe=(H,w,h,k)=>{const d=new Uint8Array(w*h*4);for(let y=0,p=0;y<h;y++){const a=((y+h-1)%h)*w,b=((y+1)%h)*w,c=y*w;for(let x=0;x<w;x++,p+=4){const nx=(H[c+(x+w-1)%w]-H[c+(x+1)%w])*k,ny=(H[a+x]-H[b+x])*k,l=1/Math.sqrt(nx*nx+ny*ny+1);d[p]=127.5+127.5*nx*l;d[p+1]=127.5+127.5*ny*l;d[p+2]=127.5+127.5*l;d[p+3]=255}}return dado(d,w,h,false)};
// NT = nível para o qual as texturas foram feitas: 0/1 = metade do tamanho; relevo só onde é usado. Ao subir de nível, `texturas()` refaz.
let NT=nivel(),ES=NT>1?1:.5;const cvsE=(w,h,f)=>cvs(w*ES,h*ES,x=>{x.scale(ES,ES);f(x,w,h)}),semente=(k,f)=>{const g=sd;sd=k;const v=f();sd=g;return v}; // sorteio próprio: o desenho não muda com o nível
// asfalto: 1024 px = 2,6 m. Brita de ~1 cm exposta sobre o ligante; alfa = rugosidade (pedra polida brilha mais que o piche)
// (rodada 6) asfalto e concreto são geradores: na carga rodam em fatias (`lento`), na troca de nível de uma vez (`roda`); o desenho é o mesmo
const roda=g=>{let r;do r=g.next();while(!r.done);return r.value},lento=async g=>{for(;;){const r=g.next();if(r.done)return r.value;await resp()}};
const TA=2.6,gASF=function*(){const g0=sd;sd=101;const S=1024*ES,K=256,c=S/K,n=K*K,qx=new Float32Array(n),qy=new Float32Array(n),qr=new Float32Array(n),qh=new Float32Array(n),cr=new Uint8Array(n),cg=new Uint8Array(n),cb=new Uint8Array(n);
 for(let i=0;i<n;i++){qx[i]=rnd();qy[i]=rnd();qr[i]=rr(.34,.8);qh[i]=rnd()<.2?rr(0,.25):rr(.35,1);const t=rnd(),v=t<.66?rr(90,112):t<.93?rr(110,132):rr(134,160),q=rnd();cr[i]=v*(q<.3?1.03:1);cg[i]=v*(q<.3?.97:.98);cb[i]=v*(q<.3?.88:q>.85?1:.95)}
 const d=new Uint8Array(S*S*4),H=new Float32Array(S*S);
 // cada pedra pinta só os pixels que alcança (~20), em vez de cada pixel procurar em 9 pedras: mesmo desenho, pixel a pixel, com 1/6 da conta
 const BH=new Float64Array(S*S),BI=new Int32Array(S*S).fill(-1);
 const pedras=(Y,Y2)=>{for(let k=Y*K;Y<Y2;Y++)for(let X=0;X<K;X++,k++){const cx=X+qx[k],cy=Y+qy[k],r=qr[k],r2=r*r,hk=qh[k],x0=Math.ceil((cx-r)*c),x1=Math.floor((cx+r)*c),y1=Math.floor((cy+r)*c);
   for(let y=Math.ceil((cy-r)*c);y<=y1;y++){const dy=cy-y/c,o=((y+S)%S)*S;for(let x=x0;x<=x1;x++){const dx=cx-x/c,e=1-(dx*dx+dy*dy)/r2;if(e>0){const h=hk*(e>.5?1:.4+e*1.2),q=o+(x<0?x+S:x>=S?x-S:x);if(h>BH[q]){BH[q]=h;BI[q]=k}}}}}};
 // o sorteio (mesma conta de `rnd`) fica em variável local: na variável de fora cada sorteio aloca um número
 const linhas=(y,y2,z)=>{for(let p=y*S,f1=y2*S;p<f1;p++){const bh=BH[p],bi=BI[p],v=z*16807;z=v-Math.floor(v/2147483647)*2147483647;
   const g=(z/2147483647-.5)*20,q=p*4;H[p]=bh+g*.006;if(bi>=0&&bh>.2){const f=.72+.28*bh;d[q]=cr[bi]*f+g;d[q+1]=cg[bi]*f+g;d[q+2]=cb[bi]*f+g;d[q+3]=170+g}else{d[q]=72+g;d[q+1]=70+g;d[q+2]=67+g;d[q+3]=236}}return z};
 for(let Y=0;Y<K;Y+=128){pedras(Y,Y+128);yield}
 for(let y=0;y<S;y+=256){sd=linhas(y,y+256,sd);yield}
 const r={c:dado(d,S,S,true),n:NT>0?normalDe(H,S,S,.95):null};sd=g0;return r},fazASF=()=>roda(gASF()),ASF=await lento(gASF());
await resp();
// ruído grande que repete (4 canais): quebra a repetição e desenha gasto, sujeira e bordas
const MAC=(()=>{const S=256,d=new Uint8Array(S*S*4);[[4,5],[8,4],[5,5],[24,3]].forEach(([p0,oc],ch)=>{const A=new Float32Array(S*S);let amp=1,p=p0,tot=0;for(let o=0;o<oc;o++){const L=Float32Array.from({length:p*p},rnd);for(let y=0;y<S;y++){const fy=y/S*p,iy=fy|0,ty=fy-iy,sy=ty*ty*(3-2*ty);for(let x=0;x<S;x++){const fx=x/S*p,ix=fx|0,tx=fx-ix,sx=tx*tx*(3-2*tx),a=L[iy*p+ix],b=L[iy*p+(ix+1)%p],c=L[((iy+1)%p)*p+ix],e=L[((iy+1)%p)*p+(ix+1)%p];A[y*S+x]+=amp*((a+(b-a)*sx)*(1-sy)+(c+(e-c)*sx)*sy)}}tot+=amp;amp*=.55;p*=2}
  let mn=1e9,mx=-1e9;for(const v of A){mn=Math.min(mn,v);mx=Math.max(mx,v)}for(let i=0;i<S*S;i++)d[i*4+ch]=255*(A[i]-mn)/(mx-mn)});return dado(d,S,S,false)})();
await resp();
// concreto: 4 placas (2 x 2) por repetição; cor e altura desenhadas juntas (juntas, trincas, poros e vassourado)
const gCONCR=function*(){const g0=sd;sd=202;const S=1024,hc=document.createElement('canvas');hc.width=hc.height=S*ES;const y=hc.getContext('2d');y.scale(ES,ES);y.fillStyle='#808080';y.fillRect(0,0,S,S);
 for(let i=0;i<2600;i++){y.fillStyle=`rgba(${rnd()<.5?'96,96,96':'160,160,160'},${rr(.1,.32)})`;y.fillRect(rnd()*S-60,rnd()*S,rr(60,420),1)} // vassourado
 yield;const c=document.createElement('canvas');c.width=c.height=S*ES;const x=c.getContext('2d'),w=S,h=w/2;x.scale(ES,ES);x.fillStyle='#aaa598';x.fillRect(0,0,w,w);{
  for(let i=0;i<4;i++){x.fillStyle=['rgba(255,250,235,.09)','rgba(110,102,88,.1)','rgba(160,150,130,.07)','rgba(235,235,228,.06)'][i];x.fillRect((i%2)*h,(i>>1)*h,h,h)}
  for(let i=0;i<150;i++){const r=rr(25,120),q=rnd()<.6?'118,110,96':'212,208,196',a=rr(.07,.2);wrapd(w,rnd()*w,rnd()*w,r,(X,Y)=>blob(x,X,Y,r,q,a))}
  yield;const CR=[];for(let i=0;i<70000;i++){if(i===35000)yield;const v=(rnd()<.6?rr(104,152):rr(182,220))|0,a=(rr(.2,.6)*64)|0,k=v*64+a;x.fillStyle=CR[k]||(CR[k]=`rgba(${v},${(v*.98)|0},${(v*.93)|0},${(a+.5)/64})`);const s=rr(.7,2);x.fillRect(rnd()*w,rnd()*w,s,s)}
  yield;for(let i=0;i<2600;i++){const X=rnd()*w,Y=rnd()*w,s=rr(.8,2.2);x.fillStyle='rgba(62,58,52,.65)';x.fillRect(X,Y,s,s);y.fillStyle='rgba(20,20,20,.8)';y.fillRect(X,Y,s,s)} // poros
  for(let i=0;i<40;i++){const X=rnd()*w,Y=rnd()*w,r=rr(8,40);x.save();x.translate(X,Y);x.scale(rr(1,3.4),1);blob(x,0,0,r,rnd()<.35?'104,66,40':'48,45,42',rr(.12,.36));x.restore()} // óleo e ferrugem
  for(let i=0;i<90;i++){x.fillStyle=`rgba(34,34,36,${rr(.03,.1)})`;x.fillRect(rnd()*w-80,rnd()*w,rr(90,420),rr(2,8))}
  x.lineCap=y.lineCap='round';for(let i=0;i<9;i++){let X=rnd()*w,Y=rnd()*w,a=rnd()*6.3;const P=[[X,Y]];for(let k=0;k<20;k++){a+=rr(-.6,.6);X+=Math.cos(a)*rr(8,22);Y+=Math.sin(a)*rr(8,22);P.push([X,Y])}for(const [q,s,lw] of[[x,'rgba(46,42,36,.7)',1.4],[y,'rgba(0,0,0,.9)',2.2]]){q.strokeStyle=s;q.lineWidth=lw;q.beginPath();P.forEach((p,k)=>k?q.lineTo(...p):q.moveTo(...p));q.stroke()}}
  for(const p of[0,h,w]){for(const [lw,q] of [[26,'rgba(86,78,66,.2)'],[6,'rgba(58,54,48,.8)'],[2,'rgba(24,22,20,.95)']]){x.fillStyle=q;x.fillRect(p-lw/2,0,lw,w);x.fillRect(0,p-lw/2,w,lw)}y.fillStyle='rgba(0,0,0,1)';y.fillRect(p-3,0,6,w);y.fillRect(0,p-3,w,6)}
  for(let i=0;i<34;i++){const v=rnd()<.5,t=rnd()*w,p=pick([0,h,w]),r=rr(3,9),X=v?p:t,Y=v?t:p;x.fillStyle='rgba(74,68,60,.8)';y.fillStyle='rgba(0,0,0,.8)';for(const q of[x,y]){q.beginPath();q.ellipse(X,Y,r,r*rr(.5,.9),rnd()*3,0,7);q.fill()}}} // cantos lascados
 const t=rep(c);t.flipY=false;if(NT<1){sd=g0;return{c:t,n:null}}yield;const q=lerN(hc),Z=S*ES,H=new Float32Array(Z*Z);for(let i=0;i<H.length;i++)H[i]=q[i*4]/255;const r={c:t,n:normalDe(H,Z,Z,1.5)};sd=g0;return r},fazCONCR=()=>roda(gCONCR()),CONCR=await lento(gCONCR());
await resp();
// gasto da tinta de piso: R = quanto de tinta sobrou, G = tom, B = marcas de pneu
const gastC=cvs(512,512,(x,w)=>{x.fillStyle='rgb(255,170,0)';x.fillRect(0,0,w,w);
 for(let i=0;i<60;i++){const r=rr(24,90),a=rr(.08,.3);wrapd(w,rnd()*w,rnd()*w,r,(X,Y)=>blob(x,X,Y,r,rnd()<.6?'150,120,0':'255,235,0',a))}
 for(let i=0;i<14000;i++){const s=rr(.7,2.2);x.fillStyle=`rgba(${rr(0,140)|0},${rr(120,210)|0},0,${rr(.25,.8)})`;x.fillRect(rnd()*w,rnd()*w,s,s)}
 for(let i=0;i<150;i++){x.fillStyle=`rgba(10,140,0,${rr(.3,.8)})`;const X=rnd()*w,Y=rnd()*w,n=2+rnd()*5|0;for(let k=0;k<n;k++){x.beginPath();x.ellipse(X+rr(-7,7),Y+rr(-5,5),rr(1,5),rr(.7,2.6),rnd()*3,0,7);x.fill()}}
 x.lineCap='round';for(let i=0;i<34;i++){const X=rnd()*w,Y=rnd()*w,a=rr(-.12,.12)-.34,l=rr(60,300);x.strokeStyle=`rgba(200,120,255,${rr(.08,.3)})`;x.lineWidth=rr(4,10);wrapd(w,X,Y,l,(X2,Y2)=>{x.beginPath();x.moveTo(X2,Y2);x.lineTo(X2+Math.cos(a)*l,Y2+Math.sin(a)*l);x.stroke()})}});
// linha branca gasta (com falhas no canal alfa)
const linC=cvs(512,32,(x,w,h)=>{x.fillStyle='rgba(226,223,213,1)';x.fillRect(0,0,w,h);for(let i=0;i<900;i++){const v=rr(140,225);x.fillStyle=`rgba(${v|0},${v|0},${(v*.95)|0},${rr(.2,.6)})`;x.fillRect(rnd()*w,rnd()*h,rr(1,6),rr(1,3))}
 x.globalCompositeOperation='destination-out';for(let i=0;i<620;i++){x.fillStyle=`rgba(0,0,0,${rr(.25,.95)})`;x.fillRect(rnd()*w,rnd()*h,rr(1,9),rr(1,4))}for(let i=0;i<9;i++){x.fillStyle=`rgba(0,0,0,${rr(.3,.7)})`;x.fillRect(rnd()*w,0,rr(8,40),h)}
 for(const y of[0,h-3]){for(let X=0;X<w;X+=4){x.fillStyle=`rgba(0,0,0,${rr(.1,.9)})`;x.fillRect(X,y+rr(-1,1),4,3)}}});
await resp();
// borracha: riscos escuros ao longo da linha (o alfa do vértice dá a força e o esfumado das bordas)
const borC=cvs(1024,128,(x,w,h)=>{for(let i=0;i<420;i++){const y=h/2+(rnd()+rnd()+rnd()-1.5)*h*.42,l=rr(120,800),X=rnd()*w,a=rr(.04,.2),t=rr(1,5);for(const dx of[-w,0])
 {const g=x.createLinearGradient(X+dx,0,X+dx+l,0);g.addColorStop(0,'rgba(10,9,9,0)');g.addColorStop(.2,`rgba(10,9,9,${a})`);g.addColorStop(.8,`rgba(10,9,9,${a})`);g.addColorStop(1,'rgba(10,9,9,0)');x.fillStyle=g;x.fillRect(X+dx,y,l,t)}}});
await resp();
// zebra: 1 m ao longo = largura da textura, com 4 dentes de serra; v=0 junto da pista, v=1 fora (atrás aparece o concreto)
const fazZEB=()=>semente(303,()=>{const S=512,hc=cvs(S,S,(y,w)=>{const g=y.createLinearGradient(0,0,w,0);for(let k=0;k<4;k++){g.addColorStop(k/4,'#3a3a3a');g.addColorStop(k/4+.2,'#c8c8c8');g.addColorStop(k/4+.235,'#c8c8c8');g.addColorStop(k/4+.2499,'#3a3a3a')}y.fillStyle=g;y.fillRect(0,0,w,w);
   y.fillStyle='#909090';y.fillRect(0,0,w,w*.17);y.fillRect(0,w*.9,w,w*.1)}),y=hc.getContext('2d');
 const c=cvs(S,S,(x,w)=>{x.fillStyle='#e6e4de';x.fillRect(0,0,w,w);for(let i=0;i<70;i++){const r=rr(14,70);blob(x,rnd()*w,rnd()*w,r,rnd()<.65?'118,106,90':'255,255,255',rr(.08,.28))}
  for(let i=0;i<9000;i++){const v=rr(70,190);x.fillStyle=`rgba(${v|0},${v|0},${(v*.96)|0},${rr(.1,.45)})`;x.fillRect(rnd()*w,rnd()*w,rr(1,3),rr(1,3))}
  for(let k=0;k<4;k++){const X=(k/4+.243)*w,g=x.createLinearGradient(X-16,0,X+12,0);g.addColorStop(0,'rgba(50,44,38,0)');g.addColorStop(.6,'rgba(50,44,38,.42)');g.addColorStop(1,'rgba(50,44,38,0)');x.fillStyle=g;x.fillRect(X-16,w*.17,28,w*.73)} // terra no pé de cada dente
  for(let i=0;i<64;i++){const Y=w-rnd()*rnd()*w,X=rnd()*w,l=rr(110,460),a=rr(.05,.2),t=rr(3,10);for(const dx of[-w,0]){const g=x.createLinearGradient(X+dx,0,X+dx+l,0);g.addColorStop(0,'rgba(26,26,28,0)');g.addColorStop(.25,`rgba(26,26,28,${a})`);g.addColorStop(.75,`rgba(26,26,28,${a})`);g.addColorStop(1,'rgba(26,26,28,0)');x.fillStyle=g;for(let q=0;q<3;q++)x.fillRect(X+dx,Y+q*t*.2,l,t*(1-q*.4))}} // riscos de pneu macios (retângulo duro lia como ladrilho)
  const g=x.createLinearGradient(0,w,0,w*.5);g.addColorStop(0,'rgba(34,33,33,.6)');g.addColorStop(1,'rgba(34,33,33,0)');x.fillStyle=g;x.fillRect(0,0,w,w);
  for(let i=0;i<150;i++){const X=rnd()*w,Y=rnd()*w,n=1+rnd()*5|0;x.fillStyle=`rgba(136,130,120,${rr(.5,.95)})`;for(let k=0;k<n;k++){x.beginPath();x.ellipse(X+rr(-9,9),Y+rr(-7,7),rr(1.5,8),rr(1,5),rnd()*3,0,7);x.fill()}y.fillStyle='rgba(40,40,40,.35)';y.fillRect(X-4,Y-3,8,6)}});
 if(NT<1)return{c:rep(c),n:null};const q=lerN(hc),H=new Float32Array(S*S);for(let i=0;i<S;i++)for(let j=0;j<S;j++)H[(S-1-i)*S+j]=q[(i*S+j)*4]/255;return{c:rep(c),n:normalDe(H,S,S,5)}}),ZEBT=fazZEB();
await resp();
// remendos, manchas de óleo, trincas, juntas de pavimentação e marcas de freada: 16 quadros de 256 px
const decC=cvs(1024,1024,(x)=>{const cell=(k,f)=>{x.save();x.translate((k%4)*256,(k>>2)*256);x.beginPath();x.rect(6,6,244,244);x.clip();f();x.restore()};
 const patch=(c,a,tar)=>()=>{x.fillStyle=`rgba(${c},${a})`;x.beginPath();const p=[[22,30],[236,26],[232,228],[26,232]].map(q=>[q[0]+rr(-8,8),q[1]+rr(-8,8)]);p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();x.fill();
  for(let i=0;i<500;i++){x.fillStyle=`rgba(${rnd()<.5?'18,18,22':'120,120,126'},${rr(.1,.35)})`;x.fillRect(rr(30,226),rr(34,224),rr(1,3),rr(1,3))}if(tar){x.strokeStyle='rgba(12,12,14,.75)';x.lineWidth=5;x.lineJoin='round';x.stroke()}};
 cell(0,patch('26,25,24',.4,1));cell(1,patch('150,144,134',.22,0));cell(2,patch('30,29,28',.3,1));
 const oil=n=>()=>{for(let i=0;i<n;i++){const X=rr(92,164),Y=rr(92,164),r=rr(12,34);x.save();x.translate(X,Y);x.rotate(rnd()*3);x.scale(rr(1,1.6),1);blob(x,0,0,r,'10,10,12',rr(.35,.75));x.restore()}for(let i=0;i<26;i++){blob(x,rr(50,206),rr(50,206),rr(3,8),'8,8,10',rr(.4,.8))}};
 cell(3,oil(5));cell(4,oil(9));cell(5,oil(3));
 const crack=(n,lw)=>()=>{x.lineCap='round';for(let j=0;j<n;j++){let X=rr(20,60),Y=rr(60,196),a=rr(-.4,.4);x.strokeStyle=`rgba(12,12,14,${rr(.5,.8)})`;x.lineWidth=lw*rr(.7,1.3);x.beginPath();x.moveTo(X,Y);while(X<232){a=cl(a+rr(-.7,.7),-1,1);X+=Math.cos(a)*rr(5,14);Y=cl(Y+Math.sin(a)*rr(5,14),14,242);x.lineTo(X,Y);if(rnd()<.12){x.moveTo(X,Y);x.lineTo(X+rr(-14,14),Y+rr(-26,26));x.moveTo(X,Y)}}x.stroke()}};
 cell(6,crack(1,1.5));cell(7,crack(3,1.1));cell(10,crack(2,3.2)); // 10 = trinca selada com piche
 cell(8,()=>{x.strokeStyle='rgba(14,14,16,.8)';x.lineWidth=3;x.beginPath();x.moveTo(0,128);for(let X=0;X<=256;X+=8)x.lineTo(X,128+rr(-1.6,1.6));x.stroke();x.fillStyle='rgba(20,20,24,.16)';x.fillRect(0,128,256,60)}); // junta de pavimentação
 cell(9,()=>{for(const y of[58,198]){for(let i=0;i<36;i++){const X=rr(10,120),l=rr(60,236-X),a=rr(.1,.34),g=x.createLinearGradient(X,0,X+l,0);g.addColorStop(0,'rgba(8,8,10,0)');g.addColorStop(.3,`rgba(8,8,10,${a})`);g.addColorStop(1,`rgba(8,8,10,${a*.9})`);x.fillStyle=g;x.fillRect(X,y+rr(-17,17),l,rr(2,6))}}}); // freada: duas trilhas
 cell(11,()=>{for(let i=0;i<40;i++)blob(x,rr(50,206),rr(50,206),rr(10,44),'196,178,150',rr(.1,.3))}); // areia/terra clara
 cell(12,()=>{x.lineCap='round';for(let j=0;j<2;j++){x.strokeStyle='rgba(8,8,10,.5)';x.lineWidth=13;x.beginPath();x.arc(128+j*30,300,rr(170,200),-2.3,-.85);x.stroke()}})}); // marca de rodada (arco)
// números das vagas do grid nos quadros livres 13 e 14 (8 por quadro, 60 x 120 px cada): tinta branca gasta. Sorteio próprio; refeito quando a fonte da pista carrega.
const numGrid=()=>{const x=decC.getContext('2d');let s=4711;const r=()=>(s=(s*16807)%2147483647)/2147483647;x.save();x.clearRect(256,768,512,256);x.textAlign='left';x.textBaseline='alphabetic';
 for(let k=0;k<16;k++){const X=(k<8?256:512)+8+(k%4)*60,Y=768+8+((k%8)>>2)*120,t=String(k+1);x.font='800 100px '+PK.FONT;const m=x.measureText(t),l=m.actualBoundingBoxLeft||0,w=(m.actualBoundingBoxRight||m.width)+l,a=m.actualBoundingBoxAscent||72,sx=Math.min(1.05,46/w),sy=104/a;
  x.save();x.beginPath();x.rect(X+4,Y+4,52,112);x.clip();x.translate(X+30-w*sx/2+l*sx,Y+112);x.scale(sx,sy);x.fillStyle='rgba(232,229,220,.95)';x.fillText(t,0,0);x.restore()}
 x.globalCompositeOperation='destination-out';for(let i=0;i<3400;i++){x.fillStyle=`rgba(0,0,0,${.2+r()*.75})`;x.fillRect(256+r()*512,768+r()*256,1+r()*5,1+r()*2.6)}for(let i=0;i<26;i++){x.fillStyle=`rgba(0,0,0,${.15+r()*.4})`;x.fillRect(256+r()*512,768+r()*256,6+r()*30,2+r()*7)}x.restore()};
numGrid();
// xadrez da linha de chegada no quadro 15: 4 x 4 casas de 60 px (0,4 m), tinta um pouco gasta e riscos de borracha no sentido da corrida (vertical)
{const x=decC.getContext('2d');let s=9157;const r=()=>(s=(s*16807)%2147483647)/2147483647;x.save();x.clearRect(768,768,256,256);x.beginPath();x.rect(774,774,244,244);x.clip();
 for(let i=-1;i<5;i++)for(let j=-1;j<5;j++){x.fillStyle=(i+j)&1?'rgba(20,20,22,.95)':'rgba(240,237,228,.98)';x.fillRect(776+i*60,776+j*60,60,60)}
 for(let i=0;i<1300;i++){const v=150+r()*70;x.fillStyle=`rgba(${v|0},${v|0},${(v*.95)|0},${.1+r()*.3})`;x.fillRect(768+r()*256,768+r()*256,1+r()*4,1+r()*3)} // tinta suja
 for(let i=0;i<11;i++){const X=776+r()*240,w=3+r()*7,a=.1+r()*.22,g=x.createLinearGradient(X,0,X+w,0);g.addColorStop(0,'rgba(14,14,16,0)');g.addColorStop(.5,`rgba(14,14,16,${a})`);g.addColorStop(1,'rgba(14,14,16,0)');x.fillStyle=g;x.fillRect(X,768,w,256)} // borracha
 x.globalCompositeOperation='destination-out';for(let i=0;i<520;i++){x.fillStyle=`rgba(0,0,0,${.2+r()*.6})`;x.fillRect(768+r()*256,768+r()*256,1+r()*4,1+r()*2.4)}x.restore()}
await resp();
// pneu: u em volta, v ao longo do perfil (lado de baixo, ombro, banda, ombro, lado de cima, furo). Branco = tinta; escuro = borracha à mostra
const fazPNEU=()=>semente(404,()=>{const W2=512,H2=256,hc=cvs(W2,H2,(y,w,h)=>{y.fillStyle='#909090';y.fillRect(0,0,w,h)}),y=hc.getContext('2d');
 const c=cvs(W2,H2,(x,w,h)=>{x.fillStyle='#efefec';x.fillRect(0,0,w,h);const row=v=>h*(1-v),A=row(.51),B=row(.325);
  x.fillStyle='#3a3a3c';x.fillRect(0,0,w,row(5/6));x.fillStyle='#1e1e20';x.fillRect(0,row(.96),w,row(.87)-row(.96)); // parede do furo (sem tinta por dentro)
  const sulco=(X,Y,a,b)=>{x.fillStyle='rgba(24,23,22,.88)';x.fillRect(X,Y,a,b);y.fillStyle='#181818';y.fillRect(X,Y,a,b)};
  for(let X=0;X<w;X+=16){sulco(X,A,3.2,(B-A)*.34);sulco(X+8,A+(B-A)*.36,3,(B-A)*.28);sulco(X+3,B-(B-A)*.34,3.2,(B-A)*.34)}for(const v of[.355,.385,.445,.478])sulco(0,row(v),w,3);
  for(const v of[.07,.13,.24,.6,.73,.79]){x.fillStyle='rgba(90,88,84,.5)';x.fillRect(0,row(v),w,1.6);y.fillStyle='#c8c8c8';y.fillRect(0,row(v),w,2)}
  for(let k=0;k<2;k++)for(let i=0;i<9;i++){const X=40+k*256+i*13;x.fillStyle='rgba(60,58,56,.55)';x.fillRect(X,row(.705),8,8);y.fillStyle='#dcdcdc';y.fillRect(X,row(.705),8,8)} // letras em relevo na lateral
  for(let i=0;i<2600;i++){const v=rr(60,190);x.fillStyle=`rgba(${v|0},${v|0},${(v*.96)|0},${rr(.1,.4)})`;x.fillRect(rnd()*w,rnd()*h,rr(1,4),rr(1,2.4))}
  for(let i=0;i<120;i++){const X=rnd()*w,Y=rnd()*h,n=1+rnd()*5|0;x.fillStyle=`rgba(30,29,28,${rr(.6,.95)})`;for(let k=0;k<n;k++){x.beginPath();x.ellipse(X+rr(-10,10),Y+rr(-6,6),rr(1.5,8),rr(1,5),rnd()*3,0,7);x.fill()}} // tinta descascada
  for(let i=0;i<34;i++)blob(x,rnd()*w,rnd()*h,rr(8,34),'104,70,44',rr(.12,.34));const g=x.createLinearGradient(0,row(0),0,row(.3));g.addColorStop(0,'rgba(96,66,42,.55)');g.addColorStop(1,'rgba(96,66,42,0)');x.fillStyle=g;x.fillRect(0,row(.3),w,row(0)-row(.3))});
 const t=rep(c,3,1);t.wrapT=T3.ClampToEdgeWrapping;if(NT<2)return{c:t,n:null};const q=lerN(hc),H=new Float32Array(W2*H2);for(let i=0;i<H2;i++)for(let j=0;j<W2;j++)H[(H2-1-i)*W2+j]=q[(i*W2+j)*4]/255;const n=normalDe(H,W2,H2,2.2);n.repeat.set(3,1);n.wrapT=T3.ClampToEdgeWrapping;return{c:t,n}}),PNEU=fazPNEU();
const canC=cvs(256,64,(x,w,h)=>{x.fillStyle='#a5a092';x.fillRect(0,0,w,h);for(let i=0;i<1500;i++){const v=rr(100,195);x.fillStyle=`rgba(${v|0},${v|0},${(v*.94)|0},.4)`;x.fillRect(rnd()*w,rnd()*h,rr(1,3),rr(1,2))}
 x.fillStyle='rgba(74,58,42,.75)';x.fillRect(0,h*.4,w,h*.2);for(let i=0;i<60;i++)blob(x,rnd()*w,h*rr(.3,.7),rr(4,16),rnd()<.5?'120,74,44':'52,48,40',rr(.2,.5));for(let i=0;i<14;i++)blob(x,rnd()*w,rnd()*h,rr(6,20),'60,64,44',rr(.1,.3));x.fillStyle='rgba(44,40,36,.95)';x.fillRect(126,0,3,h)});

await resp();
// ---------- material de piso: cor, rugosidade e relevo calculados por posição no chão (PQ = nível de qualidade) ----------
const MATS=[],PISO_V='attribute vec2 aux;varying vec2 vAx;varying vec3 vPW;',NT8=()=>{const n=PK.noite&&PK.noite._U;return{uKM:n&&n.uNM||{value:null},uKK:n&&n.uNK||{value:0}}}, // luz da noite (m_noite.js): mapa dos refletores e força; lida quando o material compila
// reflexo rasante dos postes: segue o raio espelhado até a altura das lâmpadas e lê o mapa de luz ali; mais a luz mínima que mantém a pista legível
NOITE=(P,g,m)=>`#include <aomap_fragment>
if(uKK>0.){vec3 kd=${P}-cameraPosition;float kl=length(kd);kd/=kl;float ky=max(-kd.y,.02),kf=1.-ky;kf*=kf;kf=kf*kf*(1.-ky);vec3 kn=texture2D(uKM,(${P}.xz+kd.xz*min(8.5/ky,34.))/480.+.5).rgb;float ki=dot(kn,vec3(.33));

#ifdef LVE
reflectedLight.directSpecular+=vec3(.93,.97,1.)*(ki*ki)*(uKK*${g}*(.02+.5*kf));
#endif
reflectedLight.directDiffuse+=diffuseColor.rgb*(uKK*${m});}`,
U0={uAsf:{value:ASF.c},uAsN:{value:ASF.n},uMac:{value:MAC},uCoN:{value:CONCR.n}};
const GLSL_ASF=`vec4 pA(vec2 w,vec4 m2){vec4 a=texture2D(uAsf,w*${(1/TA).toFixed(4)});
#if PQ>1
a=mix(a,texture2D(uAsf,mat2(.8,.6,-.6,.8)*w*${(.71/TA).toFixed(4)}+.31),smoothstep(.4,.6,m2.r));
#endif
return a;}
vec2 pN(vec2 w,vec4 m2){
#if PQ<1
return vec2(0.);
#else
vec2 n=texture2D(uAsN,w*${(1/TA).toFixed(4)}).xy*2.-1.;
#if PQ>2
vec2 b=texture2D(uAsN,mat2(.8,.6,-.6,.8)*w*${(.71/TA).toFixed(4)}+.31).xy*2.-1.;n=mix(n,mat2(.8,-.6,.6,.8)*b,smoothstep(.4,.6,m2.r));
#endif
return n;
#endif
}
`;
const CORPO={
 asfalto:`vec4 a=pA(w,m2);vec3 c=a.rgb*vColor.rgb*mix(.76,1.24,m1.r)*mix(.88,1.12,m2.g);float rg=mix(.8,.96,m2.b)*mix(1.,a.a,.5);
float b=clamp(vAx.x*mix(.8,1.12,m2.g),0.,1.);c=mix(c,c*.16+vec3(.010,.0097,.0095),b*.86);rg=mix(rg,.52,b*.85);gl=mix(.6,.42,b);
float e=smoothstep(.5,.85,vAx.y+(m2.b-.5)*.75+(m1.g-.5)*.35);c=mix(c,mix(vec3(.27,.165,.095),vec3(.3,.24,.17),m1.b)*(.55+a.r*3.),e*.72);rg=mix(rg,.98,e);
vec2 nn=pN(w,m2)*mix(.95,.4,b)*(1.-.5*e);`,
 concreto:`vec4 a=texture2D(map,vMapUv);vec3 c=a.rgb*vColor.rgb*mix(.84,1.12,m1.r)*mix(.92,1.08,m2.g);float rg=mix(.78,.95,m2.b);
float b=clamp(vAx.x*mix(.6,1.2,m2.g),0.,1.);c=mix(c,vec3(.035,.034,.033),b*.62);gl=mix(.7,.45,b);rg=mix(rg,.55,b*.6);float e=smoothstep(.5,.9,vAx.y+(m2.b-.5)*.8);c=mix(c,vec3(.31,.2,.12),e*.6);
#if PQ<1
vec2 nn=vec2(0.);
#else
vec2 nn=texture2D(uCoN,vMapUv).xy*2.-1.;
#endif
`,
 tinta:`vec4 a=pA(w,m2);vec3 t=texture2D(map,w*.21).rgb;float f=smoothstep(.2,.52,t.r+(m2.g-.42)*.5-(1.-a.a)*.12);vec3 c=mix(a.rgb*vec3(1.1,1.02,.95)*1.15,vColor.rgb*(.55+.75*t.g)*mix(.78,1.18,m1.r),f*.94);
c=mix(c,vec3(.03,.028,.027),t.b*.5);float e=smoothstep(.62,1.,m2.b*.75+m1.g*.45);c=mix(c,vec3(.36,.24,.16),e*.35);float rg=mix(.95,.6,f);rg=mix(rg,.92,e);vec2 nn=pN(w,m2)*mix(.9,.42,f);`,
 beira:`vec4 a=texture2D(uAsf,w*.23+.13);float al=smoothstep(.0,.34,(1.-vAx.y)*1.15+(m2.b-.5)*1.1-.3);vec3 c=mix(vec3(.25,.155,.09),vec3(.33,.26,.17),m2.r)*(.42+a.r*3.4);
float bo=step(.47,texture2D(uAsf,w*.61+.4).r)*step(.5,texture2D(uMac,w*1.7).a)*step(vAx.y,.75);c=mix(c,vec3(.018),bo*vAx.x);float rg=.98;diffuseColor.a*=al*.96;
vec2 nn=vec2(0.);
#if PQ>0
nn=(texture2D(uAsN,w*.23+.13).xy*2.-1.)*1.2;
#endif
`};
const piso=(tipo,o={})=>{const m=std('#fff',{vertexColors:true,envMapIntensity:.55,...o}),U=U0;m.defines.PQ=pq(nivel());MATS.push(m);
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,NT8());
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+PISO_V).replace('#include <project_vertex>','#include <project_vertex>\nvPW=(modelMatrix*vec4(transformed,1.)).xyz;vAx=aux;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vAx;varying vec3 vPW;uniform sampler2D uAsf,uAsN,uMac,uCoN,uKM;uniform float uKK;\n'+GLSL_ASF).replace('#include <aomap_fragment>',NOITE('vPW','gl','.035'))
   .replace('#include <map_fragment>',`vec2 w=vPW.xz;vec4 m1=texture2D(uMac,w*.0231),m2=texture2D(uMac,w.yx*.121+.37);float gl=.4;${CORPO[tipo]}\ndiffuseColor.rgb*=c;`).replace('#include <color_fragment>','')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=rg;')
   .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(nn.x,max(sqrt(max(1.-dot(nn,nn),.05)),.2),nn.y,0.)).xyz);')};
 m.customProgramCacheKey=()=>'piso_'+tipo;return m};
const OV=(o,u)=>({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:u,...o});
const mAsf=piso('asfalto'),mConc=piso('concreto',{map:CONCR.c}),mTinta=piso('tinta',{map:rep(gastC)}),mBeira=piso('beira',OV({},-3));
const mLin=std('#fff',OV({map:rep(linC),roughness:.52,vertexColors:true},-6)),mBor=std('#fff',OV({map:rep(borC),vertexColors:true,roughness:.42},-10)),mDec=std('#fff',OV({map:texN(decC),vertexColors:true,roughness:.62},-14));
const mZeb=std('#fff',{map:ZEBT.c,normalMap:ZEBT.n,vertexColors:true,roughness:.62,envMapIntensity:.7}),mCan=std('#fff',{map:rep(canC),roughness:.95});
// linhas: falhas grandes de desgaste pela posição (não repetem)
mLin.onBeforeCompile=s=>{s.uniforms.uMac=U0.uMac;Object.assign(s.uniforms,NT8());s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vPL;').replace('#include <project_vertex>','#include <project_vertex>\nvPL=(modelMatrix*vec4(transformed,1.)).xz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vPL;uniform sampler2D uMac;uniform float uKK;').replace('#include <aomap_fragment>','#include <aomap_fragment>\nif(uKK>0.)reflectedLight.directDiffuse+=diffuseColor.rgb*(uKK*.13);').replace('#include <map_fragment>','#include <map_fragment>\n{vec4 q=texture2D(uMac,vPL*.19);diffuseColor.a*=smoothstep(.12,.5,q.b+.12);diffuseColor.rgb*=mix(.7,1.02,q.g);}')};mLin.customProgramCacheKey=()=>'piso_linha';
mZeb.onBeforeCompile=s=>{Object.assign(s.uniforms,NT8());s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uKK;').replace('#include <aomap_fragment>','#include <aomap_fragment>\nif(uKK>0.)reflectedLight.directDiffuse+=diffuseColor.rgb*(uKK*.10);')};mZeb.customProgramCacheKey=()=>'piso_zebra';

sd=20270905; // geometria sempre igual, qualquer que seja o nível inicial
await resp();
// ================= construtor de malhas =================
const MB=()=>({P:[],U:[],C:[],A:[],I:[],n:0});
// c = cor do vértice; se c.aux existir: [borracha, sujeira] (acostamento: [borracha solta, distância 0..1 da borda])
const vx=(b,x,y,z,u,v,c)=>{b.P.push(x,y,z);b.U.push(u,v);for(let k=0;k<c.length;k++)b.C.push(c[k]);b.A.push(c.aux?c.aux[0]:0,c.aux?c.aux[1]:0);return b.n++};
const mk=(b,mat,name,o={})=>{const P=b.P,I=b.I;for(let k=0;k<I.length;k+=3){const a=I[k]*3,c=I[k+1]*3,d=I[k+2]*3;if((P[c+2]-P[a+2])*(P[d]-P[a])-(P[c]-P[a])*(P[d+2]-P[a+2])<0){const t=I[k+1];I[k+1]=I[k+2];I[k+2]=t}} // sempre de frente para cima
 const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.setAttribute('uv',new T3.Float32BufferAttribute(b.U,2));if(b.C.length)g.setAttribute('color',new T3.Float32BufferAttribute(b.C,b.C.length/b.n));
 if(mat.defines&&mat.defines.PQ!=null)g.setAttribute('aux',new T3.Float32BufferAttribute(b.A,2));g.setIndex(I);if(o.relevo)g.computeVertexNormals();else{const q=new Float32Array(P.length);for(let k=1;k<q.length;k+=3)q[k]=1;g.setAttribute('normal',new T3.BufferAttribute(q,3))}
 const m=new T3.Mesh(g,mat);m.name=name;m.receiveShadow=true;m.castShadow=false;m.renderOrder=o.ordem||0;(o.pai||G).add(m);return m};
const quadIdx=(b,a,c,d,e)=>b.I.push(a,c,d,d,c,e);
// faixa ao longo do traçado, do índice i0 ao i1 (pode passar de N), entre os deslocamentos lo(i) e hi(i)
const ribbon=(b,i0,i1,lo,hi,cols,y,col,uv)=>{let prev=null;for(let i=i0;i<=i1;i++){const j=md(i),a=lo(j),e=hi(j),row=[];for(let c=0;c<=cols;c++){const o=lerp(a,e,c/cols),p=side(j,o),q=uv(p,i,o,c/cols);row.push(vx(b,p[0],y,p[1],q[0],q[1],col(j,o,p)))}
  if(prev)for(let c=0;c<cols;c++)quadIdx(b,prev[c],prev[c+1],row[c],row[c+1]);prev=row}};
// faixa ao longo de uma linha qualquer
const path=(b,pts,w0,w1,y,col,uk,closed)=>{const n=pts.length,m=closed?n+1:n;let s=0,prev=null;for(let k=0;k<m;k++){const i=k%n,p=pts[i],a=closed?pts[(i-1+n)%n]:pts[Math.max(0,i-1)],e=closed?pts[(i+1)%n]:pts[Math.min(n-1,i+1)],l=Math.hypot(e[0]-a[0],e[1]-a[1])||1,tx=(e[0]-a[0])/l,tz=(e[1]-a[1])/l;
  if(k)s+=Math.hypot(p[0]-pts[(k-1)%n][0],p[1]-pts[(k-1)%n][1]);const row=[w0,w1].map((o,c)=>{const X=p[0]-tz*o,Z=p[1]+tx*o;return vx(b,X,y,Z,uk?s*uk:X/8,uk?c:Z/8,typeof col==='function'?col(X,Z,c):col)});if(prev)quadIdx(b,prev[0],prev[1],row[0],row[1]);prev=row}};
// polígono plano (com furos)
const poly=(b,pts,y,col,uvf,holes=[])=>{const V2=p=>new T3.Vector2(p[0],p[1]),all=[pts,...holes].flat(),base=b.n;all.forEach(p=>{const q=uvf?uvf(p):[p[0]/8,p[1]/8];vx(b,p[0],y,p[1],q[0],q[1],typeof col==='function'?col(p):col)});
 T3.ShapeUtils.triangulateShape(pts.map(V2),holes.map(h=>h.map(V2))).forEach(t=>b.I.push(base+t[0],base+t[1],base+t[2]))};
// decalque: retângulo no chão, centro (x,z), direção (dx,dz), meio comprimento a, meia largura w, quadro k do atlas
const decal=(b,x,z,dx,dz,a,w,k,c,y=.034)=>{const u0=(k%4)/4,v0=1-((k>>2)+1)/4,e=.008,l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;const q=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([s,t])=>vx(b,x+dx*a*s-dz*w*t,y,z+dz*a*s+dx*w*t,u0+e+(s+1)/2*(.25-2*e),v0+e+(t+1)/2*(.25-2*e),c));quadIdx(b,q[0],q[1],q[2],q[3])};

const NIV=[];let SOMBRA=null; // NIV = funções chamadas quando o nível de qualidade muda
PK.off('pista');PK.off('zebras');PK.off('pneus');
const G=PK.grp('pista');

await resp();
// ================= ocupação (para canaleta e pneus não caírem em piso pavimentado) =================
const laneD=(x,z)=>{const ax=-51.5,az=24.5,ux=.947,uz=-.322,s=cl((x-ax)*ux+(z-az)*uz,-4,106);return Math.hypot(x-ax-ux*s,z-az-uz*s)}; // distância ao eixo do conjunto dos boxes
const onTrack=(x,z,mg)=>{for(let j=0;j<N;j++){const dx=x-PT[j][0],dz=z-PT[j][1];if(dx*dx+dz*dz>260)continue;const a=dx*TG[j][0]+dz*TG[j][1],o=-dx*TG[j][1]+dz*TG[j][0];if(Math.abs(a)<1.5&&o>tL[j]-mg&&o<tR[j]+mg)return true}return false};
const SEC=[]; // polígonos dos pavimentos secundários
const paved=(x,z,mg=1.2)=>onTrack(x,z,mg)||SEC.some(p=>inPoly(p,x,z));
const strip2poly=(pts,w)=>{const L=[],R=[];pts.forEach((p,i)=>{const a=pts[Math.max(0,i-1)],e=pts[Math.min(pts.length-1,i+1)],l=Math.hypot(e[0]-a[0],e[1]-a[1])||1,tx=(e[0]-a[0])/l,tz=(e[1]-a[1])/l;L.push([p[0]+tz*w,p[1]-tx*w]);R.unshift([p[0]-tz*w,p[1]+tx*w])});return[...L,...R]};

await resp();
// ================= asfalto =================
const bA=MB(),bC=MB(),bT=MB(),bL=MB(),bD=MB();
const TOM=[];{let v=1,n=0;for(let i=0;i<N;i++){if(n--<=0){v=rr(.8,1.22);n=rr(9,34)|0}TOM.push(v)}} // panos de asfalto de idades diferentes
const AX=(c,a,b)=>{c.aux=[a,b];return c};
const bort=(i,o)=>Math.exp(-(((o-off(i))/1.0)**2))*RS[i]*1.2+.36*Math.exp(-(((o-off(i))/2.1)**2)); // borracha: trilho estreito e uma névoa larga em volta
const suj=(i,o)=>{const d=Math.min(o-tL[i],tR[i]-o),fo=Math.abs(o-off(i));return cl((1-ss(0,1.5,d))*.62+ss(3.4,6.5,fo)*.24,0,1)}; // terra e areia: na beira e longe da linha
const cAsf=(i,o)=>{const t=TOM[i]*1.06;return AX([t,t*.965,t*.89],bort(i,o),suj(i,o))};
const cCon=(i,o)=>AX([.93,.9,.84],bort(i,o)*.8,suj(i,o)*.9);
const uvW=p=>[p[0]/8,p[1]/8];
{const cuts=[0,76,90,166,208,263,284,382,399,N],L=i=>tL[i],R=i=>tR[i];
 for(let k=0;k<cuts.length-1;k++){const a=cuts[k],e=cuts[k+1],z=CONC.find(c=>c[0]===a);
  if(!z){ribbon(bA,a,e,L,R,a===208?14:11,.024,cAsf,uvW);continue}
  const c=CSPLIT[a],sp=()=>c,lo=z[2]>0?sp:L,hi=z[2]>0?R:sp,wc=z[2]>0?6-c:c+5.5;
  ribbon(bC,a,e,lo,hi,6,.024,cCon,(p,i,o,f)=>[i*DS/6,z[2]>0?f:1-f]); // u ao longo (2 placas de 3 m), v atravessado (2 placas)
  ribbon(bA,a,e,z[2]>0?L:sp,z[2]>0?sp:R,z[2]>0?6:4,.024,(i,o)=>{const q=cAsf(i,o);if(a===166)for(let k=0;k<3;k++)q[k]*=.82;return q},uvW)}} // tira escura velha por fora da curva noroeste

// pavimentos secundários (mais claros e gastos), por baixo da pista para não sobrar buraco
const sec=(pts,y,c,holes)=>{SEC.push(pts);poly(bA,pts,y,c,null,holes)};
{ // pátio dos boxes: tudo entre a borda direita da reta e o fundo da faixa vermelha
 const A=[];for(let k=17;k>=-26;k--)A.push(side(md(k),3));A.push([57,9.2],[57,4.4],[48,2.1],[40,.8],[31.7,1.6],[-7.1,14.8],[-24.4,21.8]);
 sec(A,.012,p=>{const g=1.25+.12*Math.sin(p[0]*.37);return AX([g,g*.97,g*.92],0,.3)});
 // pátio na frente do galpão oeste (estimado pela foto), até a ligação oeste
 const B=[[-48,37.3],[-25.2,29.2],...[16,18,19,20,21,22,23].map(i=>side(i,3)),[-34,42.5],[-47.5,42.5]];sec(B,.013,AX([1.5,1.45,1.36],0,.34));
 // entrada dos boxes: faixa cinza entre o pátio de concreto e o triângulo vermelho (vista na foto)
 const E=chaikin([[53,6.4],[59,5.2],[65,3.2],[70.5,.6],[75,-2]],false),EP=strip2poly(E,2.3);SEC.push(EP);path(bA,E,-2.3,2.3,.014,AX([1.45,1.4,1.3],0,.32));
 // atalho leste e ligação oeste
 const AT=chaikin(ATALHO,false),LG=chaikin(LIGA,false);SEC.push(strip2poly(AT,3.5),strip2poly(LG,4));
 path(bA,AT,-3.5,3.5,.016,(X,Z)=>{const g=1.38+.12*Math.sin(X*.5+Z);return AX([g,g*.97,g*.92],0,.34)});path(bA,LG,-4,4,.018,AX([1.46,1.41,1.33],0,.32));
 // bolsão oeste com ilha de grama
 const BO=chaikin(BOLSAO,true),IL=Array.from({length:18},(_,k)=>[ILHA[0]+Math.cos(k/18*6.2832)*ILHA[2],ILHA[1]+Math.sin(k/18*6.2832)*ILHA[2]]);
 SEC.push(BO);poly(bA,BO,.015,p=>{const g=1.88+.13*Math.sin(p[0]*.6)*Math.cos(p[1]*.5);return AX([g,g*.975,g*.92],0,.34)},null,[IL]);
 // concreto fora da pista: laje, aba, pátio sob a árvore e calçada do galpão oeste
 const rot=(p,a)=>[(p[0]*Math.cos(a)-p[1]*Math.sin(a))/6,(p[0]*Math.sin(a)+p[1]*Math.cos(a))/6];
 const LJ=[side(232,-2.4),[-70.5,12.5],[-69,20.6],side(236,-2.4)];SEC.push(LJ,PATIO,ABA);
 poly(bC,LJ,.015,[.95,.92,.86],p=>rot(p,.2));poly(bC,ABA,.015,[.92,.89,.83],p=>rot(p,0));
 const PA=PATIO.map(p=>p[0]>65?[p[0]+2,p[1]]:p);poly(bC,PA,.015,p=>{const g=.97+.05*Math.sin(p[0]);return[g,g*.97,g*.91]},p=>rot(p,.1));
 path(bC,chaikin([[-64.5,26],[-58,31],[-51.6,30.2]],false),-.75,.75,.016,[.93,.9,.84],1/3)}

await resp();
// ================= pintura de piso =================
{const red=p=>{const t=ss(-24,56,p[0]);return[lerp(.5,.44,t),lerp(.155,.125,t),lerp(.105,.08,t)]},uv6=p=>[p[0]/6,p[1]/6];
 poly(bT,LANE,.02,red,uv6);
 SEC.push(TRI);poly(bT,TRI,.017,[.55,.19,.12],uv6);
 poly(bT,AZUL,.019,[.205,.21,.235],uv6)} // azul bem apagado (~35% sobre o asfalto gasto)

await resp();
// ================= linhas brancas =================
const WH=[1,1,1];
ribbon(bL,0,N,i=>tL[i]+.06,i=>tL[i]+.2,1,.03,()=>WH,(p,i,o,f)=>[i*DS/3.3,f]);ribbon(bL,0,N,i=>tR[i]-.2,i=>tR[i]-.06,1,.03,()=>WH,(p,i,o,f)=>[i*DS/3.3+.4,f]);
for(const [o,a,e] of [[.95,217,260],[4.25,219,258],[5.65,220,257]])ribbon(bL,a,e,()=>o-.06,()=>o+.06,1,.03,()=>WH,(p,i,o2,f)=>[i*DS/3.3+o,f]); // faixas longitudinais da reta oeste
{const a=ptAt(245*DS,2.9),e=ptAt(245*DS,8.3);path(bL,[[a[0],a[1]],[e[0],e[1]]],-.25,.25,.0305,WH,1/3)} // marca atravessada
{const inset=(P,k0,k1,d)=>{const r=[];for(let k=k0;k<=k1;k++){const p=P[k],a=P[Math.max(k0,k-1)],e=P[Math.min(k1,k+1)],l=Math.hypot(e[0]-a[0],e[1]-a[1]),tx=(e[0]-a[0])/l,tz=(e[1]-a[1])/l;r.push([p[0]-tz*d,p[1]+tx*d])}return r};
 path(bL,inset(LANE,0,5,.12),-.06,.06,.0305,WH,1/3);path(bL,inset(LANE,6,11,.12),-.06,.06,.0305,WH,1/3); // bordas da faixa vermelha
 path(bL,[[-22.3,21.8],[-21.2,25.1]],-.1,.1,.0305,WH,1/3);path(bL,[[54.6,4.9],[54.6,8.2]],-.1,.1,.0305,WH,1/3); } // fim e começo da faixa

// ================= largada (rodada 6): xadrez e vagas do grid PINTADOS no asfalto =================
// Saem do núcleo a faixa xadrez nova em folha (plano a 4,5 cm) e as 16 "tábuas" brancas de 1 cm flutuando a 4,6 cm: entram tinta gasta na malha das
// linhas (0 chamada a mais, −2 no total), o número da vaga e o xadrez no atlas de remendos (quadros 13, 14 e 15). A borracha da linha de corrida passa por cima.
const VAGAS=16,vagaD=k=>-(2.2+k*2.6),vagaO=k=>k%2?1.5:-1.5;
{const lg=PK.GRS.largada,ST=PK.START;
 if(lg)for(const o of[...lg.children])if(o.isMesh&&o.material===PK.white){lg.remove(o);o.geometry.dispose()}
 if(ST)for(const o of[...ST.children])if(o.isMesh&&o.geometry&&o.geometry.type==='PlaneGeometry'&&Math.abs(o.position.y-.045)<.002){ST.remove(o);o.geometry.dispose();if(o.material.map)o.material.map.dispose();o.material.dispose()}
 // retângulo no chão em coordenadas da pista: d = metros ao longo (0 = linha de chegada), o = metros do eixo (+ = direita do piloto)
 const ret=(b,d0,d1,o0,o1,y,c,uv)=>{const q=[[d0,o0],[d0,o1],[d1,o0],[d1,o1]].map(([d,o],k)=>{const p=ptAt(d,o),t=uv(k,d,o);return vx(b,p[0],y,p[1],t[0],t[1],c)});quadIdx(b,q[0],q[1],q[2],q[3])};
 // xadrez: 4 fileiras de 20 casas de 0,4 m = 5 ladrilhos de 1,6 m do quadro 15 do atlas (um sim, um não em meia-volta: o desgaste não se repete e o xadrez continua)
 {const a=(768+8)/1024,z=(768+248)/1024,b0=1-a,b1=1-z;for(let c=0;c<5;c++){const g=c%2;ret(bD,-.8,.8,-4+c*1.6,-2.4+c*1.6,.034,[1,1,1,1],q=>[(q&1)^g?z:a,(q>>1)^g?b0:b1])}}
 // vagas: colchete de 12 cm na frente e nos lados do bico de cada kart
 for(let k=0;k<VAGAS;k++){const D=vagaD(k),O=vagaO(k),u=k*.37;
  ret(bL,D+.99,D+1.11,O-.76,O+.76,.0302,WH,(q,d,o)=>[u+(o-O)/3.3,q>>1]);
  for(const s of[-1,1])ret(bL,D+.15,D+.99,O+s*.76,O+s*.64,.0302,WH,(q,d,o)=>[u+.5+s*.2+(d-D)/3.3,q&1]);
  // número da vaga: 0,5 x 1,0 m, alongado como pintura de pista, lido por quem chega por trás (pé do algarismo para o kart)
  const cx=(k<8?256:512)+8+(k%4)*60,cy=768+8+((k%8)>>2)*120,e=4,U0=(cx+e)/1024,U1=(cx+60-e)/1024,V0=1-(cy+e)/1024,V1=1-(cy+120-e)/1024;
  ret(bD,D+1.36,D+2.36,O-.25,O+.25,.034,[1,1,1,.96],q=>[q&1?U1:U0,q>>1?V0:V1])}}

await resp();
// ================= borracha da linha de corrida (segue PK.OFF) =================
{const b=MB(),hw=1.25,cols=4;let prev=null;for(let i=0;i<=N;i++){const j=md(i),c=cl(off(j),tL[j]+.75,tR[j]-.75),row=[];for(let k=0;k<=cols;k++){const f=k/cols,o=cl(c+(f*2-1)*hw,tL[j]+.12,tR[j]-.12),p=side(j,o),al=RS[j]*(isConc(j,o)?.45:.7)*(k===0||k===cols?0:k===2?1:.72);row.push(vx(b,p[0],.033,p[1],i*DS/11,f,[1,1,1,al]))}
  if(prev)for(let k=0;k<cols;k++)quadIdx(b,prev[k],prev[k+1],row[k],row[k+1]);prev=row}const m=mk(b,mBor,'borracha',{ordem:3});NIV.push(n=>{m.visible=n>0})}

await resp();
// ================= remendos, óleo, trincas, juntas e freadas =================
{const D=(i,o,a,w,k,c,ang=0)=>{const p=side(md(i),o),t=at(TG,i),ca=Math.cos(ang),sa=Math.sin(ang);decal(bD,p[0],p[1],t[0]*ca-t[1]*sa,t[1]*ca+t[0]*sa,a,w,k,c)},K=a=>[1,1,1,a];
 for(let i=6;i<N;i+=rr(11,27)|0){const j=md(i);if(isConc(j,tL[j]+.5)||isConc(j,tR[j]-.5))continue;const p=side(j,(tL[j]+tR[j])/2),t=TG[j];decal(bD,p[0],p[1],t[0],t[1],.9,(tR[j]-tL[j])/2-.02,8,K(rr(.5,.9)))} // juntas
 for(let n=0;n<26;n++){const i=rr(0,N)|0,w=rr(.5,1.25),o=rr(tL[i]+w+.3,tR[i]-w-.3);if(isConc(i,o))continue;D(i,o,rr(1,3.2),w,pick([0,0,2,1]),K(rr(.55,1)),rr(-.06,.06))} // remendos
 for(let n=0;n<46;n++){const i=rr(0,N)|0,o=rr(tL[i]+.8,tR[i]-.8);D(i,o,rr(1,2.2),rr(.7,1.5),pick([6,7,7,10]),K(rr(.5,.95)),rr(-1.6,1.6))} // trincas
 for(let n=0;n<40;n++){const i=n<12?md(438+n):rr(0,N)|0,o=cl(off(i)+rr(-1.2,1.2),tL[i]+.8,tR[i]-.8),r=rr(.45,1.1);D(i,o,r*rr(1,1.5),r,pick([3,4,5]),K(rr(.45,.9)),rnd()*6)} // óleo (mais no grid)
 for(const c of PK.CV){for(let n=0;n<2;n++){const i=md(c.i-3+n*2+(rr(-1,1)|0)),o=cl(off(i)+rr(-.5,.5),tL[i]+.9,tR[i]-.9),p0=side(i,o),j=md(i+3),p1=side(j,cl(off(j)+rr(-.3,.3),tL[j]+.9,tR[j]-.9));decal(bD,(p0[0]+p1[0])/2,(p0[1]+p1[1])/2,p1[0]-p0[0],p1[1]-p0[1],rr(3,4.6),.62,9,K(rr(.55,.95)))} // freadas
  const i=md(c.i+c.n-2),s=-c.s,o=s>0?tR[i]-1.4:tL[i]+1.4;D(i,o,1.6,1.3,11,K(.75),rnd()*6);if(rnd()<.45){const q=md(c.i+(c.n>>1));D(q,cl(off(q)*-.6,tL[q]+1.6,tR[q]-1.6),1.5,1.5,12,K(.6),rnd()*6)}} // terra trazida para a saída da curva, rodadas
 for(let n=0;n<36;n++){const i=rr(0,N)|0,s=rnd()<.5?-1:1,o=s>0?tR[i]-rr(.5,1.1):tL[i]+rr(.5,1.1);D(i,o,rr(1,2.2),rr(.4,.8),11,K(rr(.4,.8)),rr(-.2,.2))} // sujeira clara fora da linha
 // pavimentos secundários: mais trincas e manchas
 const rp=(P)=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;P.forEach(p=>{x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])});for(let k=0;k<40;k++){const x=rr(x0,x1),z=rr(z0,z1);if(inPoly(P,x,z))return[x,z]}return null};
 const far=(x,z,r)=>!onTrack(x,z,r);
 SEC.forEach((P,k)=>{const n=k===0?26:k===5?16:k===1?8:k>=6?4:9;for(let q=0;q<n;q++){const p=rp(P);if(!p)continue;const r=rr(.6,1.5),a=rnd()*6.3;if(!far(p[0],p[1],r+.3)||Math.hypot(p[0]-ILHA[0],p[1]-ILHA[1])<ILHA[2]+r+.4)continue;
   decal(bD,p[0],p[1],Math.cos(a),Math.sin(a),r*rr(1,1.6),r,k>=6&&k<=8?pick([6,7,3]):pick([6,7,7,10,3,5,1,0]),K(rr(.45,.9)),.036)}});
 // faixa vermelha: pingos de óleo e marcas de pneu
 for(let n=0;n<16;n++){const s=rr(1,80),x=-23.25+s*.947+rr(-1.6,1.6)*.322,z=23.65-s*.322+rr(-1.6,1.6)*.947,r=rr(.35,.8);if(s>57)continue;decal(bD,x,z,.947,-.322,r*rr(1,2.6),r,pick([3,4,5,9]),K(rr(.4,.8)),.037)}}

mk(bA,mAsf,'asfalto');mk(bC,mConc,'concreto');mk(bT,mTinta,'tinta do piso');mk(bL,mLin,'linhas brancas',{ordem:2});mk(bD,mDec,'remendos e manchas',{ordem:4});

  // funções chamadas quando o nível de qualidade muda
await resp();
// ================= beira da pista: terra, brita e borracha solta entre o asfalto e a grama =================
{const b=MB(),V0=[0,.35,1];for(const s of[-1,1]){let prev=null;for(let i=0;i<=N;i++){const j=md(i),e=s>0?tR[j]:tL[j],p=side(j,e+s*1.9),q=side(j,e+s*2.9);
   if(paved(p[0],p[1],1.5)||SEC.some(P=>inPoly(P,q[0],q[1]))||(laneD(p[0],p[1])<13.5&&s>0)){prev=null;continue}
   const fora=s*off(j)<0?.95:.35,row=V0.map(v=>{const t=side(j,e+s*(v*2.7-.03));return vx(b,t[0],.013,t[1],0,0,AX([1,1,1],fora*cl(RS[j]*1.1,0,1),v))});if(prev)for(let k=0;k<2;k++)quadIdx(b,prev[k],prev[k+1],row[k],row[k+1]);prev=row}}
 mk(b,mBeira,'beira da pista',{ordem:1})}

await resp();
// ================= canaleta / guia de concreto a ~1,8 m da borda, com calha =================
{const faz=(PF,pu)=>{const b=MB();for(const s of[-1,1]){let prev=null,u=0,ok=true;for(let i=0;i<=N;i++){const j=md(i),e=(s>0?tR[j]:tL[j])+s*1.85,p=side(j,e),q=side(j,e+s*.34);u+=DS/2;
   if(paved(p[0],p[1],1.5)||paved(q[0],q[1],1.5)||laneD(p[0],p[1])<15){prev=null;continue}if(prev&&i%pu&&i<N)continue;const row=PF.map(([o,y])=>{const t=side(j,e+s*o);return vx(b,t[0],y,t[1],u,o/.34,[])});if(prev)for(let k=0;k<PF.length-1;k++)quadIdx(b,prev[k],prev[k+1],row[k],row[k+1]);prev=row}}return b};
 const m=mk(faz([[0,.0],[.005,.05],[.095,.055],[.135,.016],[.205,.016],[.245,.055],[.335,.05],[.34,0]],1),mCan,'canaleta',{relevo:1}),g2=m.geometry,g1=mk(faz([[0,.0],[.03,.053],[.17,.012],[.31,.053],[.34,0]],2),mCan,'tmp',{relevo:1});
 G.remove(g1);NIV.push(n=>{m.geometry=n>(CELU?2:1)?g2:g1.geometry})}

await resp();
// ================= zebras: blocos de 1,5 m, brancos e pretos; rampa baixa com dentes de serra e costas de concreto =================
// Rodada 6: os blocos escuros são VERMELHOS (como na pista real) e o lado de dentro escurece de borracha onde a linha de corrida encosta na zebra (só cor de vértice).
{const GZ=PK.grp('zebras'),b=MB(),PRO=[[-.02,.025,0],[.1,.036,.1],[1.02,.076,.82],[1.2,.074,.92],[1.3,0,1]],edge=(d,s)=>{const x=d/DS,i=Math.floor(x),f=x-i,A=s>0?tR:tL;return lerp(A[md(i)],A[md(i+1)],f)},BZ=[1,1,.34,.12,0],PRETO=[.05,.047,.045];
 for(const [i0,i1,s] of ZEB){const len=(i1-i0)*DS,n=Math.max(2,Math.round(len/1.5)),bl=len/n;for(let k=0;k<n;k++){const t=rr(.86,1.04),tv=.84+(t-.86)*1.5,c=k%2?[.5*tv,.032*tv,.024*tv]:[.84*t,.825*t,.78*t],cc=[.4,.38,.34],rows=[];
   for(let h=0;h<=2;h++){const d=i0*DS+(k+h/2)*bl,e=edge(d,s),fim=(k===0&&h===0)||(k===n-1&&h===2)?.45:1,j=md(Math.round(d/DS)),bz=(1-ss(.5,1.75,s>0?tR[j]-off(j):off(j)-tL[j]))*cl(RS[j]*1.15,0,1)*.74;
    rows.push(PRO.map(([o,y,v],m)=>{const p=ptAt(d,e+s*o),q=bz*BZ[m];return vx(b,p[0],y*fim,p[1],s*d,v,m===4?cc:q>.01?[lerp(c[0],PRETO[0],q),lerp(c[1],PRETO[1],q),lerp(c[2],PRETO[2],q)]:c)}))}
   for(let h=0;h<2;h++)for(let m=0;m<4;m++)quadIdx(b,rows[h][m],rows[h][m+1],rows[h+1][m],rows[h+1][m+1])}}
 mk(b,mZeb,'zebras',{relevo:1,pai:GZ}).castShadow=false}

await resp();
// ================= pneus de contenção: onde e como aparecem em imagens reais (fontes e certeza por trecho em PNEUS.md) =================
// Fila simples de pneus de carro deitados e encostados, pintados em grupos alternados de brancos e vermelhos.
{const GP=PK.grp('pneus'),TH=.205,PASSO=.635,TI=[],SET=[],RUN=[],o=new T3.Object3D(),co=new T3.Color();
 const FILAS=[ // [tipo, pontos (m)]: 'p' = pintada; 'e' = escura e gasta, com poucos pintados
  ['p',[[-58,26],[-56.6,18],[-55.4,11],[-54.4,5],[-52.4,-.5],[-49,-6],[-45.1,-11.5],[-42.3,-16.4],[-40.6,-20.7],[-38.5,-24.9],[-36.1,-28.6],[-32.7,-31.7],[-28,-34.2],[-24.3,-36.7],[-19,-39.8],[-14.6,-43],[-11.8,-47.3],[-9,-49.8],[-6.5,-55.4],[-4,-59.8],[-2.6,-64.6],[-1,-71.3],[-1.9,-76.3],[-4.7,-82.5],[-8.7,-86.4],[-14.3,-90.6],[-19.6,-92.6],[-25.5,-94.6],[-36.4,-97],[-42.6,-97.6],[-54.4,-99],[-64,-100.3],[-73,-100],[-78.3,-99.2],[-82.4,-97.1],[-87,-94.4],[-90.8,-91.6],[-94.2,-88.8],[-96.7,-86.3],[-99.8,-83],[-103.2,-78.9],[-106.4,-74],[-109.5,-69],[-111.8,-63.3],[-113.8,-58]]],
  ['e',[[-113.8,-58],[-114.7,-51],[-114.2,-44],[-112.4,-35],[-108.6,-25.4],[-104.8,-16.4],[-101.2,-6.9],[-97.3,2.2],[-94.2,9],[-91.4,17.5],[-88.4,26],[-85.4,34.2]]],
  ['p',[[-85.4,34.2],[-82.7,43],[-80.6,49],[-77.8,55.5],[-75.2,61.8],[-72.4,69.9],[-69.7,75],[-66.4,82.3],[-64.2,88.5],[-60.2,96.6],[-56.4,102.2],[-52.5,103],[-47.4,101.4],[-37.8,97.8],[-28.4,94.2],[-14.7,88.7],[-1,82.8],[7,79],[13.7,76.9],[22.4,73.3],[31.7,69.4],[40.4,65.7],[49.1,62.9],[58.1,59.3],[66.9,55.4],[75.6,51.6],[84,47.4],[93,43.6],[102,40],[111,35.8],[116.2,33.4],[118.4,31.2],[118.2,27],[117,20.5],[115.2,13.5],[113.4,7],[110.8,-.2],[108,-7.8],[105.2,-15],[101.4,-21.4],[96.4,-26.2],[90,-28.8],[83.6,-29],[77.4,-26.8],[72.6,-22.6],[69.4,-17.4],[67.6,-13.4]]],
  ['p',[[-57.2,64.4],[-54,71.4],[-49.6,77.6],[-43,80.9],[-34.6,81.2],[-27.6,79.4]]],
  ['p',[[-5.2,51.6],[-5.4,57],[-6.2,62.6],[-9.4,68],[-14,72],[-18.6,74.6]]]];
 // fila entre a pista e a faixa dos boxes (some no triângulo vermelho) e filas que fecham os atalhos
 {const L=[];for(let i=434;i>=425;i--)L.push(side(i,tR[i]+.42));FILAS.push(['x',L],['x',[[8.9,46.9],[8.2,41]]],['x',[[-14,51.2],[-15.2,44.7]]],['x',[[-51.4,41.4],[-51.6,49]]])}
 const BR=['#ece9e1','#e4e0d6','#d6d1c4','#efede7','#cbc5b6'],VM=['#a5241d','#96201b','#b02c22','#7f2019','#a83a2e'],PR=['#3c3b3a','#333334','#474440'],pe=(x,z,y,c)=>{const e=rr(.94,1.04);o.position.set(x,y,z);o.rotation.set(rr(-.03,.03),rnd()*6.3,rr(-.03,.03));o.scale.set(e,rr(.92,1.06),e);o.updateMatrix();TI.push([x,z,y+TH,o.matrix.clone(),co.set(pick(c)).clone(),SET.length])};
 for(const [tipo,P0] of FILAS){const x0=tipo==='x',P=P0.length>2?chaikin(P0,false,2):P0;let acc=.32,cor=0,n=4,vao=0,run=[],q0=TI.length;const fecha=()=>{if(run.length>1)RUN.push(run);run=[]};
  for(let k=0;k<P.length-1;k++){const a=P[k],e=P[k+1],l=Math.hypot(e[0]-a[0],e[1]-a[1]),ux=(e[0]-a[0])/l,uz=(e[1]-a[1])/l;
   while(acc<l){if(n--<=0){cor^=1;n=x0?rr(1,3)|0:cor?rr(2.6,5)|0:rr(3,6)|0;if(!x0&&rnd()<.05)vao=1} // troca de grupo
    const d=x0?rr(-.03,.03):rr(-.07,.07),x=a[0]+ux*acc-uz*d,z=a[1]+uz*acc+ux*d;acc+=PASSO*rr(.97,1.05);
    if(vao>0||(x0?onTrack(x,z,.2):paved(x,z,1))){if(vao>0)vao--;fecha();continue}
    if(TI.length-q0>=112){q0=TI.length;SET.push(0)}
    const r=rnd(),c=tipo==='e'?(r<.72?PR:r<.86?VM:BR):r<(x0?.4:.07)?PR:cor?VM:BR;pe(x,z,0,c);run.push([x,z]);
    if(tipo==='p'&&rnd()<.055)pe(x+rr(-.05,.05),z+rr(-.05,.05),TH*.985,c)}
   acc-=l}
  fecha();SET.push(0)}
 for(const p of[[-70.6,33],[-68.2,39.4],[-67.6,40.1],[-65.4,46.6],[-61.6,55.2]])pe(p[0],p[1],0,PR);SET.push(0); // pneus soltos entre as duas retas
 // ---- geometrias: poucos lados de longe, perfil completo de perto; todas usam a mesma textura (v = posição no perfil; além de 1 = fundo do furo)
 const baixo=n=>{const P=[],Q=[],U=[],I=[];for(let i=0;i<=n;i++){const a=i/n*6.28319,s=Math.sin(a),c=Math.cos(a);P.push(s*.318,0,c*.318,s*.306,TH,c*.306,s*.306,TH,c*.306,0,.13,0);Q.push(s,.1,c,s,.25,c,0,1,0,0,1,0);U.push(i/n,.3,i/n,.6,i/n,.62,i/n,1.3);if(i<n){const k=i*4,j=k+4;I.push(k,j,k+1,k+1,j,j+1,k+2,j+2,k+3)}}
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.setAttribute('normal',new T3.Float32BufferAttribute(Q,3));g.setAttribute('uv',new T3.Float32BufferAttribute(U,2));g.setIndex(I);return g};
 const torno=(D,n)=>{const g=new T3.LatheGeometry(D.map(p=>new T3.Vector2(p[0],p[1])),n),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,D[i%D.length][2]);return g};
 const G4=baixo(4),G6=baixo(6),G10=baixo(10),GM=torno([[.29,0,.18],[.318,.05,.333],[.318,.155,.5],[.285,TH,.667],[.2,.17,.833],[.2,.02,1]],12),GA=torno([[.285,0,.167],[.308,.016,.25],[.318,.05,.333],[.318,.155,.5],[.308,.189,.58],[.285,TH,.667],[.235,.193,.75],[.2,.17,.833],[.2,.03,1]],20);
 const mS=std('#fff',{map:PNEU.c,roughness:.85}),mD=std('#fff',{map:PNEU.c,normalMap:PNEU.n,roughness:.8,side:T3.DoubleSide});
 const im=(L,g,nome)=>{const m=new T3.InstancedMesh(g,mS,L.length);L.forEach((t,i)=>{m.setMatrixAt(i,t[3]);m.setColorAt(i,t[4])});m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;m.name=nome;m.computeBoundingSphere();GP.add(m);return m};
 const setores=[];for(let k=0;k<SET.length;k++){const L=TI.filter(t=>t[5]===k);if(L.length)setores.push(L)}
 for(let k=setores.length-1;k>=0;k--)if(setores[k].length<60){let b=-1,bd=1e9;const [x,,]=setores[k][0],z=setores[k][0][1];setores.forEach((L,j)=>{if(j===k||L.length>150)return;for(const t of L){const d=Math.hypot(t[0]-x,t[1]-z);if(d<bd){bd=d;b=j}}});if(b>=0){setores[b].push(...setores[k]);setores.splice(k,1)}} // junta filas curtas ao setor vizinho
 const SM=setores.map((L,k)=>im(L,G6,'pneus '+k)),TODOS=im(TI,G4,'pneus (todos, de longe)');TODOS.visible=false;
 // (pedido do motor, regressão `travas`) o material de perto (mD: dois lados, com relevo) só entrava na cena com a câmera ao lado da fila e o programa era compilado no meio da corrida.
 // Uma malha invisível de 1 pneu deixa a pré-compilação da carga achá-lo.
 {const pc=new T3.InstancedMesh(GA,mD,1);pc.setMatrixAt(0,TI[0][3]);pc.setColorAt(0,TI[0][4]);pc.castShadow=pc.receiveShadow=true;pc.visible=false;pc.matrixAutoUpdate=false;pc.name='pneus (pré-compilação)';GP.add(pc)}
 // troca de geometria só quando a câmera anda mais de 2 m (nada é alocado nem reenviado)
 // celular, Alta/Ultra: o perfil completo (320 triângulos por pneu) só com a câmera ao lado da fila; no resto o médio (120) e o simples
 const PTO=CELU?[35,14,0,5]:[35,14,24,34],MED=CELU?[0,45,30,42]:[0,45,60,90],G14=baixo(14);let ux=1e9,uy=0,uz=0,on=-1;
 const lod=()=>{const c=PK.C.position,n=nivel(),dx=c.x-ux,dy=c.y-uy,dz=c.z-uz;if(n===on&&dx*dx+dy*dy+dz*dz<4)return;ux=c.x;uy=c.y;uz=c.z;on=n;let mn=1e9;
  for(let k=0;k<SM.length;k++){const m=SM[k],b=m.boundingSphere,d=b.center.distanceTo(c)-b.radius;if(d<mn)mn=d;const p=d<PTO[n];m.geometry=p?(n>1?GA:n?GM:G10):d<MED[n]?(n>1?GM:G10):CELU&&n>1&&d<75?G14:G6;m.material=n>1&&(p||d<MED[n])?mD:mS}
  const t=mn>70;TODOS.visible=t;for(let k=0;k<SM.length;k++)SM[k].visible=!t};
 PK.HOOK.frame.push(lod);lod();NIV.push(()=>{on=-1});
 NIV.push(()=>{mS.map=mD.map=PNEU.c;if(mD.normalMap!==PNEU.n){mD.normalMap=PNEU.n;mD.needsUpdate=true}});
 PK.pneus={setores:SM.length,n:TI.length,pontos:TI.map(t=>({x:t[0],z:t[1],h:t[2]}))};PK.pneusN=[TI.length,TI.length];
 // sombra de contato: uma faixa macia só, por baixo das filas
 SOMBRA=()=>{const b=MB();for(const r of RUN){let ant=null;const m=r.length-1,passo=r.length>40?4:3;for(let k=0;k<=m;k=k===m?m+1:Math.min(m,k+passo)){const a=r[Math.max(0,k-1)],e=r[Math.min(m,k+1)],l=Math.hypot(e[0]-a[0],e[1]-a[1])||1,tx=(e[0]-a[0])/l,tz=(e[1]-a[1])/l,p=r[k],w=[-.58,.58].map((s,j)=>vx(b,p[0]-tz*s,.031,p[1]+tx*s,.5,j,[]));if(ant)quadIdx(b,ant[0],ant[1],w[0],w[1]);ant=w}}
  mk(b,mCt.clone(),'sombra dos pneus',{ordem:5,pai:GP}).receiveShadow=false};

 // ================= cones na entrada e na saída dos boxes (ESTIMADO) =================
 const CN=[];
 for(const [x,z] of[...[13.5,11.5,9.5,7.5].map(i=>ptAt(i*DS,tR[i|0]+1.8)),[55.2,10],[53,9.2],[57.4,10.6]])CN.push([x,z]);
 const cC=cvs(8,64,(x,w,h)=>{x.fillStyle='#d2500f';x.fillRect(0,0,w,h);x.fillStyle='#e6e3da';x.fillRect(0,h*.2,w,h*.16);x.fillRect(0,h*.46,w,h*.14);x.fillStyle='#2a2826';x.fillRect(0,h*.84,w,h*.16)});
 const gC=new T3.LatheGeometry([[.2,0],[.2,.03],[.125,.04],[.095,.2],[.03,.5],[.0,.505]].map(p=>new T3.Vector2(...p)),10),uC=gC.attributes.uv,pC=gC.attributes.position;for(let i=0;i<uC.count;i++)uC.setY(i,pC.getY(i)<.035?.02:.16+.84*pC.getY(i)/.505);
 const cn=PK.inst(gC,std('#fff',{map:tex(cC),roughness:.6}),CN.filter(p=>!onTrack(p[0],p[1],.35)),(o,v)=>{o.position.set(v[0],.02,v[1]);o.rotation.y=rnd()*6},true);cn.name='cones'}

await resp();
// ================= eixo da faixa dos boxes (os karts estacionam de PIT[2] a PIT[6], virados para o oeste) =================
// s, d = metros ao longo e à frente do conjunto dos boxes; d=7 deixa 0,8 m até os pilares e 1,5 m até a torre de cronometragem
{const Cx=(s,d=7)=>[-51.5+.9468*s+.3219*d,24.5-.3219*s+.9468*d];PK.PIT.length=0;PK.PIT.push(side(16,2),Cx(28,8.9),Cx(35.5),Cx(43),Cx(50.5),Cx(58),Cx(65.5),Cx(74),Cx(85),[40,3.1],[48,4.2],[55.5,6.6],side(423,2))}

await resp();
// ================= sombra de contato: mancha escura macia no pé de pilhas, barreiras e postes (o mapa de sombra não pega essa escala) =================
const mCt=new T3.MeshBasicMaterial({color:'#000',map:tex(cvs(64,64,(x,w)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(0,0,0,.72)');g.addColorStop(.5,'rgba(0,0,0,.5)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,w,w)})),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-12});
const gCt=new T3.PlaneGeometry(2,2);gCt.rotateX(-Math.PI/2);
const contato=l=>{const g=PK.GRS.pneus,im=new T3.InstancedMesh(gCt,mCt,l.length),o=new T3.Object3D();l.forEach((v,i)=>{o.position.set(v[0],.03,v[1]);o.rotation.set(0,v[4]||0,0);o.scale.set(v[2],1,v[3]&&v[3]>1?v[3]:v[2]);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.renderOrder=5;im.name='contato';im.castShadow=im.receiveShadow=false;g.add(im);return im};
SOMBRA();
// troca a imagem dentro do MESMO objeto de textura (um objeto novo deixaria o velho ser reenviado pela carga em fatias)
const poe=(t,n)=>{t.dispose();t.image=n.image;t.needsUpdate=true;return t};
// no celular, ao descer para Baixa/Média as texturas grandes encolhem à metade (média de 2 x 2), sem refazer o desenho: devolve ~20 MB
const metade=t=>{if(!t||!t.image)return t;const i=t.image,w=i.width>>1,h=i.height>>1;let n;
 if(i.data){const a=i.data,d=new Uint8Array(w*h*4),W2=i.width*4;for(let y=0,p=0;y<h;y++)for(let x=0,q=y*2*W2;x<w;x++,q+=8)for(let k=0;k<4;k++,p++)d[p]=(a[q+k]+a[q+4+k]+a[q+W2+k]+a[q+W2+4+k]+2)>>2;n=dado(d,w,h,t.colorSpace===T3.SRGBColorSpace)}
 else n={image:cvs(w,h,x=>x.drawImage(i,0,0,w,h))};return poe(t,n)};
let decM=false;
const decal2=(n,forca)=>{const m=CELU&&n<2;if(m===decM&&!forca)return;decM=m;poe(mDec.map,{image:m?cvs(512,512,x=>x.drawImage(decC,0,0,512,512)):decC})};
if(document.fonts&&document.fonts.load)document.fonts.load('800 40px '+PK.FONT).then(f=>{if(f&&f.length){numGrid();decal2(nivel(),true);PK.redraw()}}).catch(()=>{});
const encolhe=n=>{if(!CELU||n>1||ES!==1)return;ES=.5;NT=1;for(const o of[ASF,CONCR]){metade(o.c);metade(o.n)}};
// texturas maiores e relevo quando o nível sobe acima do que foi gerado na carga
const texturas=n=>{if(n<=NT)return;const e=n>1?1:.5,maior=e!==ES,antes=NT;NT=n;ES=e;const troca=(a,b)=>{poe(a.c,b.c);if(a.n&&b.n)poe(a.n,b.n);else{a.n&&a.n.dispose();a.n=b.n}};
 if(maior||antes<1){troca(ASF,fazASF());troca(CONCR,fazCONCR());U0.uAsf.value=ASF.c;U0.uAsN.value=ASF.n;U0.uCoN.value=CONCR.n;mConc.map=CONCR.c}
 if(antes<1){troca(ZEBT,fazZEB());mZeb.map=ZEBT.c}if(n>1&&antes<2)troca(PNEU,fazPNEU())};
const aplica=n=>{texturas(n);encolhe(n);decal2(n);const zn=n>0?ZEBT.n:null;if(mZeb.normalMap!==zn){mZeb.normalMap=zn;mZeb.needsUpdate=true}for(const m of MATS)if(m.defines.PQ!==pq(n)){m.defines.PQ=pq(n);m.needsUpdate=true}NIV.forEach(f=>f(n))};aplica(nivel());if(PK.qual)PK.qual.aoMudar.push(aplica);
PK.pistasup={ruido:MAC.image.data,ms:Math.round(performance.now()-T0),contato,mats:{mAsf,mConc,mTinta,mBeira,mLin,mBor,mDec,mZeb,mCan},tL,tR,paved,isConc,LANE,TRI,SEC,xadrezReal:[7.5,21.5]};
PK.refresh();
})();
