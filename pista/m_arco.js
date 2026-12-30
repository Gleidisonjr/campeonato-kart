// m_arco.js — artepista, rodada 6: arco de largada (estrutura de evento) com a faixa do patrocinador da cota ouro e as 5 luzes de largada.
// Script clássico; usa só window.PK. Carrega depois de m_boxes.js (precisa de PK.leve e do mastro do semáforo já montado).
//   PK.arco.tipo            'trelica' (padrão) | 'inflavel' | 'nenhum'      · escolha do dono: PK.opcao('arco'); PK.arco.tipos e PK.arco.nomes para o seletor
//   PK.arco.set(tipo)       troca na hora (o seletor "Proposta: escolha a versão" chama PK.setOpcao('arco', v), que cai aqui pelo HOOK.opcao)
//   PK.arco.custo()         triângulos de cada versão e chamadas
// Custo: 2 chamadas no total. (1) o arco inteiro: metal + lona no mesmo material Lambert do cenário (o mesmo programa de `boxes_telhas`), com três
// geometrias na mesma malha: completa (níveis 2 e 3, de perto), leve SEM diagonais (níveis 0 e 1) e de longe (tiras; a treliça de 2 a 5 cm vira
// subpixel acima de ~70 m). (2) a malha `panos`: bandeiras de vento da marca, bandeiras dos mastros, os dois fiscais de bandeira e TODAS as
// lâmpadas de largada (arco, mastro e repetidor da torre), no lugar das 5 malhas de lâmpada que o núcleo acendia uma a uma.
// A sombra sai de volumes invisíveis que só existem na passada de sombra (0 chamada na imagem).
// A marca vem de PK.patros() (ouro primeiro); sem o app aparecem os exemplos do núcleo ("SUA MARCA"), marcados como exemplo. Nenhuma marca real.
(()=>{'use strict';const PK=window.PK;if(!PK||PK.arco)return;const {T3,V}=PK,ST=PK.START,LV=PK.leve;if(!ST||!LV)return;
const W=PK.W,PI=Math.PI,CEL=!!(PK.celular||PK.render&&PK.render.celular),nivel=()=>PK.qual?PK.qual.n:2,FONTE=PK.FONT||'"Saira Condensed","Arial Narrow",Arial,sans-serif';
// quadro da largada (PK.START): +x = esquerda do piloto (sul), +z = sentido de corrida, linha de chegada em z = 0
const XP=W+.85,HT=4.9,HB=HT-1.05,LADO=.29,XB=XP-.17,YF0=HB+.135,YF1=HT-.135,YL=HT-1.52; // pés a 0,85 m da borda; vigas em 4,90 e 3,85 m; faixa entre as vigas; caixa das luzes
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],uni=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},mad=(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s];

// ================= lona: 1024 x 256 lógicos = arte da faixa (88 de altura) + tira branca (metal e caixas usam a cor do vértice) + panos (bandeira de vento da marca e 3 bandeiras) =================
const TWd=CEL||nivel()<2?1024:2048,ESC=TWd/1024,lonaC=document.createElement('canvas');lonaC.width=TWd;lonaC.height=256*ESC;
const lonaT=PK.tex(lonaC);lonaT.anisotropy=CEL?4:8;lonaT.name='arco_lona';
const TH=256,SW=[.5,1-97/TH,.5,1-97/TH,.5,1-97/TH],VT=1-.6/TH,VB=1-87.4/TH,uvp=(x,y)=>[x/1024,1-y/TH]; // UV da tira branca; topo e pé da arte; ponto do desenho → UV
const PANO={vento:[0,112,400,96],f0:[408,112,144,96],f1:[560,112,144,96],f2:[712,112,144,96]},AM={fundo:[906,160],cor:[982,160]}; // [x,y,largura,altura] no desenho; AM = amostras de cor da marca
const patro=()=>{try{const l=PK.patros?PK.patros():null;return l&&l.length?l[0]:null}catch(e){return null}},clara=c=>{try{return PK.light(c)}catch(e){return false}};
const IMG=new Map();let chave=null,vivo=false;
const imagem=u=>{if(!u)return null;let i=IMG.get(u);if(!i){i=new Image();if(!/^data:/.test(u))i.crossOrigin='anonymous';i.onload=()=>{i.ok=1;pinta(true)};i.onerror=()=>{i.ruim=1};IMG.set(u,i);i.src=u}return i.ok?i:null};
function pinta(forca){const p=patro(),k=p?[p.texto,p.sub,p.cor,p.fundo,p.img,p.exemplo].join('|'):'-';if(k===chave&&!forca)return;chave=k;
 const x=lonaC.getContext('2d'),H=88,L=1024;x.setTransform(ESC,0,0,ESC,0,0);x.globalCompositeOperation='source-over';
 const fundo=p&&p.fundo||'#14090a',cor=p&&p.cor||(clara(fundo)?'#14090a':'#ffd500'),fino=clara(fundo)?'rgba(20,9,10,.82)':'rgba(255,255,255,.9)';
 x.fillStyle=fundo;x.fillRect(0,0,L,H);
 {const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(255,255,255,.10)');g.addColorStop(.45,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.16)');x.fillStyle=g;x.fillRect(0,0,L,H)} // volume da lona
 for(const X of[0,L-88])for(let i=0;i<4;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#101010':'#f4f2ec';x.fillRect(X+i*22,j*22,22,22)} // xadrez nas pontas
 // cortes de 12° (a cara do app) separando as três zonas
 const corte=(X,w)=>{x.beginPath();x.moveTo(X+9,0);x.lineTo(X+9+w,0);x.lineTo(X-9+w,H);x.lineTo(X-9,H);x.closePath();x.fill()};x.fillStyle=cor;corte(98,7);corte(L-105,7);x.globalAlpha=.55;corte(292,3);corte(L-295,3);x.globalAlpha=1;
 x.textBaseline='middle';x.fillStyle=fino;x.font=`800 29px ${FONTE}`;
 x.textAlign='left';x.fillText('LARGADA',122,H*.31,160);x.fillText('CHEGADA',116,H*.71,160);
 x.textAlign='right';x.fillText('CAMPEONATO',L-116,H*.31,172);x.fillText('DE KART 2027',L-122,H*.71,172);
 x.textAlign='center';const im=p&&imagem(p.img);
 if(im){const a=im.width/im.height,h=Math.min(78,392/a),w=h*a;x.drawImage(im,L/2-w/2,H/2-h/2,w,h)}
 else if(p){const t=String(p.texto||'').toUpperCase(),s=p.sub?String(p.sub).toUpperCase():'';x.fillStyle=cor;x.font=`italic 800 ${s?62:72}px ${FONTE}`;x.fillText(t,L/2,s?H*.41:H*.54,392);
  if(s){x.font=`600 19px ${FONTE}`;x.fillStyle=fino;x.fillText(s,L/2,H*.84,392)}}
 else{x.fillStyle=cor;x.font=`italic 800 58px ${FONTE}`;x.fillText('KARTÓDROMO DE VÁRZEA GRANDE',L/2,H*.54,392)}
 x.fillStyle='rgba(255,255,255,.14)';x.fillRect(0,0,L,2.5);x.fillStyle='rgba(0,0,0,.2)';x.fillRect(0,H-2.5,L,2.5); // bainha
 x.fillStyle='#fff';x.fillRect(0,H,L,TH-H);
 // bandeira de vento da marca (deitada: o comprimento do pano corre em x; lida de baixo para cima no mastro)
 {const [X,Y,w,h]=PANO.vento;x.save();x.beginPath();x.rect(X,Y-2,w+4,h+4);x.clip();x.fillStyle=fundo;x.fillRect(X,Y-2,w+4,h+4);x.fillStyle=cor;x.fillRect(X,Y-2,34,h+4);x.fillRect(X+w-16,Y-2,20,h+4);
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#101010':'#f4f2ec';x.fillRect(X+2+i*10.6,Y-2+j*25,10.6,25)}
  x.textAlign='center';x.textBaseline='middle';x.fillStyle=cor;const im2=p&&imagem(p.img);
  if(im2){const a=im2.width/im2.height,hh=Math.min(h-14,(w-80)/a),ww=hh*a;x.drawImage(im2,X+w/2+8-ww/2,Y+h/2-hh/2,ww,hh)}
  else{x.font=`italic 800 70px ${FONTE}`;x.fillText(p?String(p.texto||'').toUpperCase():'KART 2027',X+w/2+8,Y+h*.54,w-76)}x.restore()}
 // bandeiras dos mastros e da chegada (genéricas, sem marca): quadriculada, verde com faixa amarela, azul com faixa branca
 {let [X,Y,w,h]=PANO.f0;x.fillStyle='#fff';x.fillRect(X-2,Y-2,w+4,h+4);for(let i=0;i<6;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#111':'#fff';x.fillRect(X+i*24,Y+j*24,24,24)}
  [X,Y,w,h]=PANO.f1;x.fillStyle='#1f9b47';x.fillRect(X-2,Y-2,w+4,h+4);x.fillStyle='#ffd61f';x.fillRect(X-2,Y+h*.36,w+4,h*.28);
  [X,Y,w,h]=PANO.f2;x.fillStyle='#1d4d73';x.fillRect(X-2,Y-2,w+4,h+4);x.fillStyle='#fff';x.fillRect(X-2,Y+h*.36,w+4,h*.28)}
 x.fillStyle=fundo;x.fillRect(868,116,74,88);x.fillStyle=cor;x.fillRect(946,116,74,88); // amostras de cor (arco inflável)
 lonaT.needsUpdate=true;if(vivo)try{PK.redraw()}catch(e){}}
pinta(true);
if(document.fonts&&document.fonts.load)Promise.all([document.fonts.load(`800 40px ${FONTE}`),document.fonts.load(`600 40px ${FONTE}`)]).then(()=>pinta(true),()=>{});
if(PK.HOOK.dados)PK.HOOK.dados.push(()=>pinta(false));

// ================= peças (triângulos no formato do cenário leve: PK.leve) =================
const ALU=[.56,.58,.6],ALU2=[.47,.49,.51],ACO=[.2,.21,.225],PRETO=[.011,.012,.014],BR=[1,1,1];
const t3=(b,a,c,d,na,nc,nd,uv,cor,e)=>LV.tri(b,[a[0],a[1],a[2],c[0],c[1],c[2],d[0],d[1],d[2]],[na[0],na[1],na[2],nc[0],nc[1],nc[2],nd[0],nd[1],nd[2]],uv||SW,[cor[0],cor[1],cor[2],cor[0],cor[1],cor[2],cor[0],cor[1],cor[2]],e||0);
// tubo aberto de n lados entre a e z
const tubo=(b,a,z,r,n,cor)=>{const d=uni(sub(z,a)),u=uni(cruz(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),v=cruz(d,u);let n0=u;
 for(let k=1;k<=n;k++){const an=k/n*2*PI,n1=[u[0]*Math.cos(an)+v[0]*Math.sin(an),u[1]*Math.cos(an)+v[1]*Math.sin(an),u[2]*Math.cos(an)+v[2]*Math.sin(an)],a0=mad(a,n0,r),z0=mad(z,n0,r),a1=mad(a,n1,r),z1=mad(z,n1,r);
  t3(b,a0,z0,a1,n0,n0,n1,null,cor);t3(b,a1,z0,z1,n1,n0,n1,null,cor);n0=n1}};
// retângulo de 4 cantos (a,c em cima; d,f embaixo), normal n; uv = [ua,va, uc,vc, ud,vd, uf,vf] ou nada (tira branca); dois = frente e verso
const quad=(b,a,c,d,f,n,uv,cor,e,dois)=>{const U=uv?[[uv[0],uv[1],uv[2],uv[3],uv[4],uv[5]],[uv[4],uv[5],uv[2],uv[3],uv[6],uv[7]]]:[null,null];t3(b,a,c,d,n,n,n,U[0],cor,e);t3(b,d,c,f,n,n,n,U[1],cor,e);
 if(dois){const m=[-n[0],-n[1],-n[2]];t3(b,a,c,d,m,m,m,U[0],cor,e);t3(b,d,c,f,m,m,m,U[1],cor,e)}};
// caixa (sem a face de baixo quando semFundo)
const caixa=(b,cx,cy,cz,sx,sy,sz,cor,semFundo)=>{const x0=cx-sx/2,x1=cx+sx/2,y0=cy-sy/2,y1=cy+sy/2,z0=cz-sz/2,z1=cz+sz/2;
 quad(b,[x0,y1,z1],[x1,y1,z1],[x0,y0,z1],[x1,y0,z1],[0,0,1],null,cor);quad(b,[x1,y1,z0],[x0,y1,z0],[x1,y0,z0],[x0,y0,z0],[0,0,-1],null,cor);
 quad(b,[x1,y1,z1],[x1,y1,z0],[x1,y0,z1],[x1,y0,z0],[1,0,0],null,cor);quad(b,[x0,y1,z0],[x0,y1,z1],[x0,y0,z0],[x0,y0,z1],[-1,0,0],null,cor);
 quad(b,[x0,y1,z0],[x1,y1,z0],[x0,y1,z1],[x1,y1,z1],[0,1,0],null,cor);if(!semFundo)quad(b,[x0,y0,z1],[x1,y0,z1],[x0,y0,z0],[x1,y0,z0],[0,-1,0],null,cor)};
// treliça quadrada de 29 cm (tipo Q30): 4 tubos de 50 mm; completa = diagonais de 20 mm em zigue-zague nas 4 faces a cada 0,5 m;
// leve (níveis 0 e 1) = SEM diagonais, só travessas nas duas faces que olham ao longo da pista, a cada ~1,25 m
const trelica=(b,a,z,completa)=>{const ez=uni(sub(z,a)),L=Math.hypot(...sub(z,a)),ex=Math.abs(ez[1])>.9?[1,0,0]:uni(cruz([0,1,0],ez)),ey=cruz(ez,ex),h=LADO/2,C=[[-h,-h],[h,-h],[h,h],[-h,h]],
  pt=(s,c)=>[a[0]+ez[0]*s+ex[0]*c[0]+ey[0]*c[1],a[1]+ez[1]*s+ex[1]*c[0]+ey[1]*c[1],a[2]+ez[2]*s+ex[2]*c[0]+ey[2]*c[1]];
 for(const c of C)tubo(b,pt(0,c),pt(L,c),.025,completa?5:4,ALU);
 const n=Math.max(1,Math.round(L/(completa?.5:1.25)));
 for(let k=0;k<4;k++){const c0=C[k],c1=C[(k+1)%4],nz=Math.abs(ex[2]*(c0[0]+c1[0])+ey[2]*(c0[1]+c1[1]))/(2*h); // esta face olha ao longo da pista?
  if(completa){for(let i=0;i<n;i++)tubo(b,pt(L*i/n,i%2?c1:c0),pt(L*(i+1)/n,i%2?c0:c1),.011,3,ALU2);for(const s of[0,L])tubo(b,pt(s,c0),pt(s,c1),.011,3,ALU2)}
  else if(nz>.9)for(let i=0;i<=n;i++)tubo(b,pt(L*i/n,c0),pt(L*i/n,c1),.012,3,ALU2)}};
// faixa do patrocinador: lona esticada entre as vigas, impressa dos dois lados (cada face lida de quem olha para ela)
const faixa=(b,e)=>{quad(b,[XB,YF1,-.01],[-XB,YF1,-.01],[XB,YF0,-.01],[-XB,YF0,-.01],[0,0,-1],[0,VT,1,VT,0,VB,1,VB],BR,e);quad(b,[-XB,YF1,.01],[XB,YF1,.01],[-XB,YF0,.01],[XB,YF0,.01],[0,0,1],[0,VT,1,VT,0,VB,1,VB],BR,e)};
const perto=(b,completa)=>{for(const s of[-1,1]){trelica(b,[s*XP,.06,0],[s*XP,HT+LADO/2,0],completa);caixa(b,s*XP,.03,0,.62,.06,.62,ACO,true);for(const d of[-1,1])tubo(b,[s*XP,.06,d*.95],[s*XP,1.5,d*.12],.02,completa?4:3,ALU2)}
 trelica(b,[-XP-LADO/2,HT,0],[XP+LADO/2,HT,0],completa);trelica(b,[-XP-LADO/2,HB,0],[XP+LADO/2,HB,0],completa);faixa(b,.1);
 caixa(b,0,YL,0,2.9,.5,.2,PRETO);if(completa){for(const s of[-1,1])caixa(b,s*1.2,YL+.29,0,.05,.09,.05,ACO,true);caixa(b,0,YL-.27,0,2.94,.035,.23,[.72,.48,.03])}};
// de longe: cada perna e cada viga viram duas tiras cruzadas (o que sobra de uma treliça quando o tubo some), mais a faixa e a caixa das luzes
const longe=b=>{const w=.075,c=[.5,.52,.54];for(const s of[-1,1]){const x=s*XP;quad(b,[x-w,HT+.14,0],[x+w,HT+.14,0],[x-w,0,0],[x+w,0,0],[0,0,1],null,c,0,true);quad(b,[x,HT+.14,-w],[x,HT+.14,w],[x,0,-w],[x,0,w],[1,0,0],null,c,0,true)}
 for(const y of[HT,HB]){quad(b,[-XP,y+w,0],[XP,y+w,0],[-XP,y-w,0],[XP,y-w,0],[0,0,1],null,c,0,true);quad(b,[-XP,y,-w],[XP,y,-w],[-XP,y,w],[XP,y,w],[0,1,0],null,c,0,true)}
 faixa(b,.1);caixa(b,0,YL,0,2.9,.5,.2,PRETO)};
const MAT=LV.mat({map:lonaT}),tmp=new T3.Group(),geo=f=>{const b=LV.balde();f(b);const m=LV.malha(b,MAT,'x',tmp,false,true);tmp.remove(m);return m.geometry};
const G2=geo(b=>perto(b,true)),G1=geo(b=>perto(b,false)),G0=geo(longe),nt=g=>g.attributes.position.count/3;
const GR=new T3.Group();GR.name='arco';ST.add(GR);
const surdo=o=>{o.raycast=()=>{};return o};
// O m_noite.js procura um "teto" sobre a linha de chegada varrendo os triângulos de toda malha parada da cena e, se acha, pendura ali uma barra de LED
// branca (era para o pórtico antigo). No arco ela atravessava a faixa e, no inflável, boiava no vão. As malhas do arco são por isso instanciadas
// de 1, com count = 0 fora do desenho (só existem entre onBeforeRender e onAfterRender, e na passada de sombra): a varredura não acha triângulo nenhum.
const fantasma=(g,m,nome)=>{const o=surdo(new T3.InstancedMesh(g,m,1));o.setMatrixAt(0,new T3.Matrix4());o.count=0;o.boundingSphere=g.boundingSphere;o.onBeforeRender=()=>{o.count=1};o.onAfterRender=()=>{o.count=0};o.onBeforeShadow=()=>{o.count=1};o.onAfterShadow=()=>{o.count=0};o.name=nome;return o};
const arco=fantasma(G1,MAT,'arco_trelica');arco.castShadow=false;arco.receiveShadow=true;GR.add(arco);

// ================= lâmpadas de largada (arco, mastro e repetidor da torre): entram na MESMA malha dos panos, mais abaixo =================
// quem acende é o núcleo, pelos mesmos PK.LUZ[i].material.emissiveIntensity (4 = acesa): os 10 objetos passam a ser de mentira e só guardam o estado em `est`
const est=new Float32Array(5),CAB=[];
{const sm=PK.semaforo||{},luz=(k,c,n,R,alt,noArco)=>CAB.push([k,c,uni(n),R,alt,noArco?1:0]);
 // semáforo que já existia: mastro (frente e verso) e repetidor sob a torre; a 1ª luz fica à esquerda de quem olha, nas duas faces
 if(sm.MX!=null)for(let k=-2;k<=2;k++)for(const f of[-1,1])luz(k+2,[sm.MX+f*k*.5,sm.MY,sm.MZ+f*.145],[0,0,f],.2,.085);
 if(sm.rep){const e=sm.rep.elements,n=[e[8],e[9],e[10]];for(let k=-2;k<=2;k++){const p=V(k*.33,0,.055).applyMatrix4(sm.rep);luz(k+2,[p.x,p.y,p.z],n,.13,.07)}}
 for(let k=-2;k<=2;k++)for(const f of[-1,1])luz(k+2,[f*k*.56,YL,f*.101],[0,0,f],.17,.05,true)} // no arco, idem (somem com uArco = 0 quando o arco não é a treliça)
if(PK.LUZ&&PK.LUZ.length){const L=PK.LUZ,n=L.length;for(let i=0;i<n;i++){const o=L[i];if(o&&o.material&&o.material.emissiveIntensity>1)est[Math.min(4,i>>1)]=1;if(o&&o.isMesh){o.parent&&o.parent.remove(o);o.geometry&&o.geometry.dispose();o.material&&o.material.dispose()}}
 for(let i=0;i<n;i++){const k=Math.min(4,i>>1);L[i]={falsa:true,visible:true,material:{get emissiveIntensity(){return est[k]?4:.1},set emissiveIntensity(v){est[k]=v>1?1:0}}}}}

// ================= panos e fiscais (vida barata): UMA malha, UM material, tudo no vértice =================
// bandeiras de vento da marca na reta, bandeiras dos mastros dos boxes, as lâmpadas de largada e os dois fiscais de bandeira (braço + haste + pano girando no ombro).
// aV = (amplitude da onda, fase, distância ao mastro 0..1, peso do giro) · aPiv = (ombro xyz, qual fiscal) ou, sem giro, (balanço da haste xyz, 0) · aEixo = eixo do giro;
// nas lâmpadas aEixo = (nº da lâmpada 1..5, 1 se está no arco, 0)
const uT={value:0},uAc={value:new T3.Vector2(0,0)},uArco={value:1},VIDA={malha:null,nFixo:0,nTudo:0,tri:0,lampadas:0};
{const P=[],Nn=[],U=[],C=[],AV=[],PV=[],EX=[],I=[],rq=v=>Math.sqrt(Math.max(0,v));let nv=0;
 const vt=(p,n,uv,c,e,av,pv,ex)=>{P.push(p[0],p[1],p[2]);Nn.push(n[0],n[1],n[2]);U.push(uv[0],uv[1]);C.push(rq(c[0]),rq(c[1]),rq(c[2]),e);AV.push(av[0],av[1],av[2],av[3]);PV.push(pv[0],pv[1],pv[2],pv[3]);EX.push(ex[0],ex[1],ex[2]);return nv++};
 const BRs=[SW[0],SW[1]],Z3=[0,1,0],Z4=[0,0,0,0];
 // pano em grade: o(u,v) dá o ponto (u = 0 no mastro → 1 na ponta solta; v = 0 embaixo → 1 em cima), cel = região do desenho, gira = arte deitada
 const pano=(o,n,nu,nw,cel,gira,amp,fase,av3,pv,ex,cor,e)=>{const b=nv;for(let j=0;j<=nw;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nw,q=!cel?BRs:gira?uvp(cel[0]+v*cel[2],cel[1]+(1-u)*cel[3]):uvp(cel[0]+u*cel[2],cel[1]+(1-v)*cel[3]);
   vt(o(u,v),n,q,cor||BR,e||0,[amp,fase,u,av3||0],typeof pv==='function'?pv(u,v):pv||Z4,ex||Z3)}
  const g=cruz(sub(o(1,0),o(0,0)),sub(o(0,1),o(0,0))),inv=g[0]*n[0]+g[1]*n[1]+g[2]*n[2]<0; // a frente do triângulo acompanha a normal dada (material de dois lados)
  for(let j=0;j<nw;j++)for(let i=0;i<nu;i++){const a=b+j*(nu+1)+i;inv?I.push(a,a+nu+1,a+1,a+1,a+nu+1,a+nu+2):I.push(a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1)}};
 // haste: prisma de 3 lados entre a e z
 const haste=(a,z,r,cor,av3,pv,ex,flex)=>{const d=uni(sub(z,a)),u=uni(cruz(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),v=cruz(d,u),b=nv;for(let k=0;k<3;k++){const an=k/3*2*PI,n=[u[0]*Math.cos(an)+v[0]*Math.sin(an),u[1]*Math.cos(an)+v[1]*Math.sin(an),u[2]*Math.cos(an)+v[2]*Math.sin(an)];
   vt(mad(a,n,r),n,BRs,cor,0,[0,0,0,av3||0],pv||Z4,ex||Z3);vt(mad(z,n,r),n,BRs,cor,0,[0,0,0,av3||0],pv||(flex?[flex[0],flex[1],flex[2],0]:Z4),ex||Z3)}
  for(let k=0;k<3;k++){const p=b+k*2,q=b+((k+1)%3)*2;I.push(p,q,p+1,p+1,q,q+1)}};
 const mW=ST.matrixWorld,pw=(x,y,z)=>{const v=V(x,y,z).applyMatrix4(mW);return[v.x,v.y,v.z]},dw=(x,y,z)=>{const v=V(x,y,z).transformDirection(mW);return[v.x,v.y,v.z]};
 // ---- bandeiras de vento da marca: na faixa de 1,1 m entre a pista e a faixa dos boxes, ao lado do grid. Do lado dos boxes porque as duas câmeras
 // de TV da reta ficam do outro lado (x = +11 e +13): ali as bandeiras entram no FUNDO da imagem, atrás dos karts, e não tapam kart nem placa de anúncio.
 const HP=3.5,LW=.62,fz=dw(0,0,1),nx=dw(1,0,0);
 [[-4.62,-6],[-4.62,-11],[-4.62,-16],[-4.62,-21],[-4.62,-26],[-4.62,-31]].forEach(([x,z],i)=>{const b=pw(x,0,z),fase=i*2.1+x,fl=[fz[0]*.03,0,fz[2]*.03+.012];
  haste(b,[b[0],HP,b[2]],.013,[.62,.62,.6],0,null,null,fl);
  pano((u,v)=>{const y=.75+v*(HP-.85),w=LW*(v>.8?Math.sqrt(Math.max(0,1-((v-.8)/.2)**2))*.9+.1:1);return[b[0]+fz[0]*u*w,y,b[2]+fz[2]*u*w]},nx,2,9,PANO.vento,true,.13,fase,0,(u,v)=>{const k=(.75+v*(HP-.85))/HP;return[fl[0]*k,0,fl[2]*k,0]},null,null,.05)});
 // ---- bandeiras dos mastros dos boxes (m_boxes.js diz onde) ----
 for(const f of(PK.boxes&&PK.boxes.panos)||[]){const m=f.m,o=(u,v)=>{const q=V(u*f.w,(v-.5)*f.h,0).applyMatrix4(m);return[q.x,q.y,q.z]},n=V(0,0,1).transformDirection(m);pano(o,[n.x,n.y,n.z],8,2,PANO[f.k]||PANO.f0,false,.2,f.fase||0,0,null,null,null,.04)}
 // ---- lâmpadas: calota de 8 gomos (miolo claro, borda escura); cor sem luz, acesa pelo estado do núcleo ----
 {const N=8,i0=I.length;for(const [k,cL,nL,R,alt,noArco] of CAB){const c=pw(cL[0],cL[1],cL[2]),n=dw(nL[0],nL[1],nL[2]),u=uni(cruz(n,Math.abs(n[1])>.9?[1,0,0]:[0,1,0])),v=cruz(n,u),o=nv,ex=[k+1,noArco,0];vt(mad(c,n,alt),n,BRs,[1.22,1.22,1.22],0,Z4,Z4,ex);
   for(const [r,h,sh] of[[.58,.72,.96],[1,0,.5]])for(let i=0;i<N;i++){const an=i/N*2*PI,x=Math.cos(an)*R*r,y=Math.sin(an)*R*r;vt([c[0]+u[0]*x+v[0]*y+n[0]*alt*h,c[1]+u[1]*x+v[1]*y+n[1]*alt*h,c[2]+u[2]*x+v[2]*y+n[2]*alt*h],n,BRs,[sh,sh,sh],0,Z4,Z4,ex)}
   for(let i=0;i<N;i++){const j=(i+1)%N;I.push(o,o+1+i,o+1+j,o+1+i,o+1+N+i,o+1+N+j,o+1+i,o+1+N+j,o+1+j)}}VIDA.lampadas=(I.length-i0)/3}
 VIDA.nFixo=I.length;
 // ---- fiscais: braço (triângulos vindos do m_boxes.js, com peso por vértice), haste e pano ----
 ((PK.boxes&&PK.boxes.fiscais)||[]).forEach((f,qual)=>{if(qual>1)return;const m=f.m,pv3=V(f.ombro[0],f.ombro[1],f.ombro[2]).applyMatrix4(m),pv=[pv3.x,pv3.y,pv3.z,qual],e3=V(.1,1,-.22).normalize().transformDirection(m),ex=[e3.x,e3.y,e3.z];
  for(const [tp,tn,tc,w] of f.tri){const b=nv;for(let q=0;q<3;q++)vt([tp[q*3],tp[q*3+1],tp[q*3+2]],[tn[q*3],tn[q*3+1],tn[q*3+2]],BRs,[tc[q*3],tc[q*3+1],tc[q*3+2]],0,[0,0,0,w[q]],w[q]>0?pv:Z4,w[q]>0?ex:Z3); // vértice sem peso fica parado (aPiv só vale como ombro quando há giro)
   const g=cruz([tp[3]-tp[0],tp[4]-tp[1],tp[5]-tp[2]],[tp[6]-tp[0],tp[7]-tp[1],tp[8]-tp[2]]);g[0]*(tn[0]+tn[3]+tn[6])+g[1]*(tn[1]+tn[4]+tn[7])+g[2]*(tn[2]+tn[5]+tn[8])<0?I.push(b,b+2,b+1):I.push(b,b+1,b+2)}
  const dir=V(f.bra[0],f.bra[1],f.bra[2]).normalize(),L3=(x,y,z)=>{const q=V(x,y,z).applyMatrix4(m);return[q.x,q.y,q.z]},h=f.mao,pe=L3(h[0]-dir.x*.1,h[1]-dir.y*.1,h[2]-dir.z*.1),tp=L3(h[0]+dir.x*.92,h[1]+dir.y*.92,h[2]+dir.z*.92);
  haste(pe,tp,.014,[.62,.6,.5],1,pv,ex);
  // pano de 0,66 x 0,5 m preso na ponta da haste, aberto para o lado de fora do corpo
  const lado=V(-1,0,0).transformDirection(m),ax=V(dir.x,dir.y,dir.z).transformDirection(m),nn=V().crossVectors(lado,ax).normalize(),xz=f.tipo==='xadrez';
  pano((u,v)=>[tp[0]-ax.x*(1-v)*.5+lado.x*u*.66,tp[1]-ax.y*(1-v)*.5+lado.y*u*.66,tp[2]-ax.z*(1-v)*.5+lado.z*u*.66],[nn.x,nn.y,nn.z],5,2,xz?PANO.f0:null,false,.11,qual*2.3,1,pv,ex,xz?BR:[.04,.4,.1],.03)});
 VIDA.nTudo=I.length;VIDA.tri=I.length/3;
 if(I.length){const g=new T3.BufferGeometry(),A=(n,a,k)=>g.setAttribute(n,new T3.Float32BufferAttribute(a,k));A('position',P,3);A('normal',Nn,3);A('uv',U,2);A('color',C,4);A('aV',AV,4);A('aPiv',PV,4);A('aEixo',EX,3);g.setIndex(I);
  const matPano=()=>{const mp=LV.mat({map:lonaT,side:T3.DoubleSide}),f0=mp.onBeforeCompile;
  mp.onBeforeCompile=(s,r)=>{f0(s,r);s.uniforms.uT=uT;s.uniforms.uAc=uAc;s.uniforms.uLz={value:est};s.uniforms.uArco=uArco;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT,uArco,uLz[5];uniform vec2 uAc;attribute vec4 aV;attribute vec4 aPiv;attribute vec3 aEixo;varying float vLz;')
   .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nif(aV.x>0.)objectNormal=normalize(objectNormal*(objectNormal.y<0.?-.5:.5)+vec3(0.,.8,0.));')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
{float f=aV.z,o=sin(uT*5.2-f*4.4+aV.y)*.62+sin(uT*8.3-f*8.6+aV.y*1.7)*.38;
transformed+=normal*(aV.x*f*o);transformed.y-=aV.x*f*f*.3*(1.+.5*sin(uT*2.1+aV.y));
vLz=0.;
if(aV.w>0.){float an=aV.w*(aPiv.w<.5?uAc.x:uAc.y),c=cos(an),s=sin(an);vec3 v=transformed-aPiv.xyz;transformed=aPiv.xyz+v*c+cross(aEixo,v)*s+aEixo*(dot(aEixo,v)*(1.-c));}
else if(aEixo.x>.5){vLz=1.+uLz[int(aEixo.x-.5)];if(aEixo.y>.5)transformed*=uArco;}
else transformed+=aPiv.xyz*(sin(uT*1.4+aV.y)+.5*sin(uT*2.3+aV.y*1.3));}`);
   const EM='totalEmissiveRadiance+=vColor.a*uNt';if(s.fragmentShader.indexOf(EM)<0)console.warn('m_arco: gancho das lâmpadas não achado');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vLz;').replace(EM,'if(vLz>.5){totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.05,.007,.007),vec3(2.3,.075,.03),vLz-1.);diffuseColor.rgb=vec3(0.);}\n'+EM);
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal*=faceDirection;\n#endif')}; // o verso do pano recebe a luz da frente
  mp.customProgramCacheKey=()=>'arco_panos';return mp},mp=matPano();VIDA.fazMat=matPano;
  g.computeBoundingSphere();g.boundingSphere.radius+=1.6; // folga para a onda do pano e o giro do braço
  const me=surdo(new T3.Mesh(g,mp));me.name='panos';me.castShadow=false;me.receiveShadow=false;me.matrixAutoUpdate=false;PK.S.add(me);VIDA.malha=me}}
// relógio do vento (segue a câmera lenta, não acelera no ritmo rápido) e ângulo dos fiscais, tirado só do tempo de corrida (arrastar o tempo dá a mesma pose)
let fW=Infinity,fL=-Infinity,ksV=null,k0V=null,detV=null;const ssm=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
const vida=dt=>{const me=VIDA.malha;if(!me)return;const r=PK.rate;uT.value=(uT.value+(dt||0)*(r>0&&r<1?r:1))%3600;
 const d=PK.boxes&&PK.boxes.leve&&PK.boxes.leve.detalhes,det=d?d.visible:true;if(det!==detV){detV=det;me.geometry.setDrawRange(0,det?VIDA.nTudo:VIDA.nFixo)} // fiscais só aparecem junto com as pessoas (detalhes de perto)
 let a0=.05*Math.sin(uT.value*.9),a1=.045*Math.sin(uT.value*.8+2);
 if(det){const t=PK.t,ks=PK.ks;
  if(PK.mode==='replay'){if(ks!==ksV||ks[0]!==k0V){ksV=ks;k0V=ks[0];fW=Infinity;fL=-Infinity;for(let i=0;i<ks.length;i++){const q=ks[i].d,f=q&&q.fin;if(f>0&&f<1e7&&!q.nc){if(f<fW)fW=f;if(f>fL)fL=f}}}
   a0+=ssm(-.2,.3,t)*(1-ssm(5.5,7,t))*.5*Math.sin(t*7.6); // largada: bandeira verde agitada por ~6 s
   if(fW<Infinity)a1+=ssm(fW-1.6,fW-.5,t)*(1-ssm(fL+2,fL+4.5,t))*.62*Math.sin((t-fW)*10.2)} // chegada: a quadriculada começa 1,6 s antes de o vencedor cruzar (d.fin) e segue até o último
  else{const T=PK.TT||60,tt=((t%T)+T)%T;a0+=(1-ssm(2.5,4,tt))*.42*Math.sin(tt*7.2)}} // pista livre: pista aberta, verde a cada passagem
 uAc.value.set(a0,a1)};

// ================= arco inflável (versão B, para o dono escolher): tubo de lona soprada de 1,1 m, cantos chanfrados =================
// Mesmo material dos panos (0 programa novo, 1 chamada no lugar da treliça): xadrez no pé, anéis na cor da marca e brancos, a faixa da marca na viga
// (mesma arte da treliça, dos dois lados), soprador e 4 estais. Balança de leve no vértice. Não leva as luzes: quem larga é o semáforo do mastro.
let INF=null;
const fazInflavel=()=>{if(!VIDA.fazMat)return null;const mp=VIDA.fazMat(),R=.55,X0=W+.8+R,HI=5.25,CH=1.15,NR=14,X1=X0-CH,pts=[[-X0,0],[-X0,HI-CH]];
 for(let k=1;k<6;k++){const a=k/6*PI/2;pts.push([-X0+CH*(1-Math.cos(a)),HI-CH+CH*Math.sin(a)])}pts.push([-X1,HI],[X1,HI]);for(let k=1;k<6;k++){const a=k/6*PI/2;pts.push([X1+CH*Math.sin(a),HI-CH*(1-Math.cos(a))])}pts.push([X0,HI-CH],[X0,0]);
 const Q=[],TP=[];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/.85)),tp=i===0||i===pts.length-2?0:i===7?2:1;for(let k=0;k<n;k++){Q.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);TP.push(tp)}}Q.push(pts[pts.length-1]);
 const P=[],Nn=[],U=[],C=[],AV=[],PV=[],EX=[],I=[];let nv=0;
 const vt=(p,n,uv,c,e)=>{const h=p[1]*.19,h2=h*h;P.push(p[0],p[1],p[2]);Nn.push(n[0],n[1],n[2]);U.push(uv[0],uv[1]);C.push(c,c,c,e);AV.push(0,p[0]*.22,0,0);PV.push(.025*h2,0,.07*h2,0);EX.push(0,1,0);return nv++};
 const anel=i=>{const p=Q[i],a=Q[Math.max(0,i-1)],b=Q[Math.min(Q.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/l,ty=(b[1]-a[1])/l,r=R*(1+.1*Math.max(0,1-p[1]/.7)),o=[];
  for(let k=0;k<=NR;k++){const th=k/NR*2*PI,c=Math.cos(th),s=Math.sin(th);o.push([[p[0]-ty*r*c,p[1]+tx*r*c,r*s],[-ty*c,tx*c,s]])}return o};
 const sFu=uvp(AM.fundo[0],AM.fundo[1]),sBr=[SW[0],SW[1]],f0=PANO.f0;let A0=anel(0);
 for(let i=0;i<Q.length-1;i++){const A1=anel(i+1),tp=TP[i],pe=tp===0&&Math.min(Q[i][1],Q[i+1][1])<.3,faixaB=tp===0&&!pe&&(Math.round(Math.min(Q[i][1],Q[i+1][1])/.82)&1)===0;
  for(let k=0;k<NR;k++){let uv=[sFu,sFu,sFu,sFu],e=.05;
   if(tp===2&&(k>=2&&k<=4||k>=9&&k<=11)){const fr=k<=4,u0=fr?(Q[i][0]+X1)/(2*X1):(X1-Q[i][0])/(2*X1),u1=fr?(Q[i+1][0]+X1)/(2*X1):(X1-Q[i+1][0])/(2*X1),va=fr?VT+(VB-VT)*(k-2)/3:VT+(VB-VT)*(12-k)/3,vb=fr?VT+(VB-VT)*(k-1)/3:VT+(VB-VT)*(11-k)/3;uv=[[u0,va],[u0,vb],[u1,va],[u1,vb]];e=.1}
   else if(pe){const c=k&1,xa=f0[0]+c*24+1,xb=f0[0]+c*24+23,a=uvp(xa,f0[1]+f0[3]-1),b=uvp(xb,f0[1]+f0[3]-1),d=uvp(xa,f0[1]+1),g=uvp(xb,f0[1]+1),sob=Q[i+1][1]>Q[i][1];uv=sob?[a,b,d,g]:[d,g,a,b]}
   else if(faixaB)uv=[sBr,sBr,sBr,sBr];
   const b=nv;vt(A0[k][0],A0[k][1],uv[0],1,e);vt(A0[k+1][0],A0[k+1][1],uv[1],1,e);vt(A1[k][0],A1[k][1],uv[2],1,e);vt(A1[k+1][0],A1[k+1][1],uv[3],1,e);I.push(b,b+1,b+2,b+1,b+3,b+2)}A0=A1}
 // soprador (do lado da grama) e estais: sem balanço
 const fixo=(p,n,c)=>{P.push(p[0],p[1],p[2]);Nn.push(n[0],n[1],n[2]);U.push(sBr[0],sBr[1]);C.push(c,c,c,0);AV.push(0,0,0,0);PV.push(0,0,0,0);EX.push(0,1,0);return nv++};
 const cx=(x,y,z,sx,sy,sz,c)=>{for(const [n,u,v] of[[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]],[[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[1,0,0],[0,0,-1]]]){const b=nv,h=[sx/2,sy/2,sz/2],ce=[x+n[0]*h[0],y+n[1]*h[1],z+n[2]*h[2]],eu=Math.abs(u[0])*h[0]+Math.abs(u[1])*h[1]+Math.abs(u[2])*h[2],ev=Math.abs(v[0])*h[0]+Math.abs(v[1])*h[1]+Math.abs(v[2])*h[2];
   for(const [a,d] of[[-1,-1],[1,-1],[-1,1],[1,1]])fixo([ce[0]+u[0]*eu*a+v[0]*ev*d,ce[1]+u[1]*eu*a+v[1]*ev*d,ce[2]+u[2]*eu*a+v[2]*ev*d],n,c);I.push(b,b+1,b+2,b+1,b+3,b+2)}};
 const corda=(a,z,r,c)=>{const d=uni(sub(z,a)),u=uni(cruz(d,[0,1,0])),v=cruz(d,u),b=nv;for(let k=0;k<3;k++){const an=k/3*2*PI,n=[u[0]*Math.cos(an)+v[0]*Math.sin(an),u[1]*Math.cos(an)+v[1]*Math.sin(an),u[2]*Math.cos(an)+v[2]*Math.sin(an)];fixo(mad(a,n,r),n,c);fixo(mad(z,n,r),n,c)}for(let k=0;k<3;k++){const p=b+k*2,q=b+((k+1)%3)*2;I.push(p,q,p+1,p+1,q,q+1)}};
 cx(X0+.78,.21,.55,.42,.42,.5,.34);cx(X0+.36,.24,.55,.46,.24,.24,.42);for(const s of[-1,1])for(const d of[-1,1])corda([s*X0,HI-CH-.2,d*R*.9],[s*(X0+.4),0,d*3.1],.009,.3); // (cor guardada como raiz: .34 = cinza-escuro)
 const g=new T3.BufferGeometry(),A=(n,a,k)=>g.setAttribute(n,new T3.Float32BufferAttribute(a,k));A('position',P,3);A('normal',Nn,3);A('uv',U,2);A('color',C,4);A('aV',AV,4);A('aPiv',PV,4);A('aEixo',EX,3);g.setIndex(I);g.computeBoundingSphere();g.boundingSphere.radius+=.4;
 const m=fantasma(g,mp,'arco_inflavel');m.castShadow=true;m.receiveShadow=false;GR.add(m);return m};

// ================= sombra: volumes invisíveis (o tubo é fino demais para o mapa de sombra) =================
// O volume do mastro (m_boxes.js) e os do arco viram UMA malha instanciada que só existe durante a passada de sombra (count = 0 no resto do tempo:
// nenhuma chamada na imagem; é o mesmo truque das sombras das árvores no m_entorno.js).
const velha=ST.children.find(o=>o.name==='sombra do mastro');let gMastro=null,somb=null;
if(velha){ST.remove(velha);gMastro=velha.geometry.clone();gMastro.translate(velha.position.x,velha.position.y,velha.position.z);velha.geometry.dispose();
 somb=surdo(new T3.InstancedMesh(gMastro,velha.material,1));somb.setMatrixAt(0,new T3.Matrix4());somb.name='sombra do mastro e do arco';somb.castShadow=true;somb.receiveShadow=false;somb.frustumCulled=false;somb.count=0;
 somb.onBeforeShadow=()=>{somb.count=1};somb.onAfterShadow=()=>{somb.count=0};GR.add(somb)}
const volumes=tipo=>{if(!somb)return;const ant=somb.geometry;if(tipo!=='trelica'){somb.geometry=gMastro}else{
  const cx=(x,y,z,sx,sy,sz)=>PK.TF(PK.box(sx,sy,sz),[x,y,z]),g=[gMastro.clone(),cx(-XP,2.5,0,.17,5,.17),cx(XP,2.5,0,.17,5,.17),cx(0,(YF0+YF1)/2,0,2*XB,YF1-YF0,.04),cx(0,HT,0,2*XP,.1,.2),cx(0,HB,0,2*XP,.1,.2),cx(0,YL,0,2.9,.5,.2)];
  somb.geometry=PK.merge(g);g.forEach(q=>q.dispose())}
 if(ant!==gMastro&&ant!==somb.geometry)ant.dispose()};

// ================= versão em uso, distância e nível =================
const cw=V(0,2.6,0);ST.updateMatrixWorld(true);cw.applyMatrix4(ST.matrixWorld);
let tipo='trelica',gAt=null,nAt=-1;
const lod=()=>{if(tipo!=='trelica')return;const c=PK.C,n=nivel(),d=c.position.distanceTo(cw)*Math.tan(c.fov*PI/360)/.42,lim=n>1?72:46,lg=gAt===G0?d>lim-6:d>lim,g=lg?G0:n>1?G2:G1;if(g!==gAt){gAt=g;arco.geometry=g;arco.boundingSphere=g.boundingSphere}};
const aplica=v=>{v=v==='nenhum'||v==='inflavel'?v:'trelica';if(v==='inflavel'&&!INF&&!(INF=fazInflavel()))v='trelica';const mudou=v!==tipo||nAt<0;tipo=v;nAt=0;arco.visible=v==='trelica';if(INF)INF.visible=v==='inflavel';uArco.value=v==='trelica'?1:0;gAt=null;lod();if(mudou){volumes(v);GR.updateMatrixWorld(true);if(PK.refresh)PK.refresh()}};
PK.arco={grupo:GR,get tipo(){return tipo},tipos:['trelica','inflavel'],nomes:{trelica:'Treliça com as luzes',inflavel:'Inflável'},set:v=>{aplica(v);return tipo},repinta:()=>pinta(true),
 vida:VIDA,custo:()=>({chamadas:(tipo==='nenhum'?0:1)+(VIDA.malha?1:0),panos:VIDA.tri,trelica:nt(G2),trelica_leve:nt(G1),longe:nt(G0),inflavel:INF?INF.geometry.index.count/3:0,lampadas:VIDA.lampadas,em_uso:tipo==='nenhum'?0:tipo==='inflavel'?INF.geometry.index.count/3:nt(arco.geometry)})};
aplica(PK.opcao?PK.opcao('arco','trelica'):'trelica');
vivo=true;PK.HOOK.frame.push(lod);PK.HOOK.frame.push(vida);if(PK.HOOK.opcao)PK.HOOK.opcao.push((c,v)=>{if(c==='arco')aplica(v)});
})();
