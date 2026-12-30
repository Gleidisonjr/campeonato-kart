// m_placas.js — placas de ranking, placas de anúncio (tipo campo de futebol) e outdoors.
// Carregar depois de m_pistasup.js/m_boxes.js/m_entorno.js e antes de m_junta.js. Script clássico; usa só window.PK.
//
// PK.placas.setRanking({titulo, legenda, linhas:[{pos,nome,pts,elo?}]})   null volta para o teste de 05/09/2026
// PK.placas.setAnuncios([{texto, sub?, cor?, fundo?, img?, cota?}])       até 16; null volta para o padrão
//   cota = 'ouro' | 'prata' | 'bronze' (sem cota vale prata). Com todas iguais (ou sem cota) nada muda. Com cotas diferentes:
//   outdoors grandes só para a cota mais alta presente; nas placas baixas, 3 módulos do ouro para cada 2 da prata e 1 do bronze.
//   linhas: até 16 (as grandes mostram 5 por página, os totens 10; o que sobra vai para a página seguinte); elo = 0..9 ou nome do elo (desenha o capacete)
//   cor = cor do texto, fundo = cor da placa, img = URL ou data URL (proporção 3:1; URL de outro site precisa liberar CORS)
// PK.placas.ranking / .anuncios (leitura) · .aoMudar.push(fn) avisa quando o ranking muda
// PK.placas.pos = onde ficou cada placa (m) · .custo() · .hora(seg) fixa o relógio da rolagem (testes) · .partilha = quem está nos outdoors e a ordem dos módulos
//
// Custo: 2 chamadas (faces acesas + estrutura) e mais 1 à noite (halo dos refletores), 1 textura gerada só quando o conteúdo muda; giro e rolagem são contas do shader
// sobre um único uniform de tempo. A cota só muda o que é pintado na textura (quem aparece e quantas vezes): nenhuma chamada, triângulo ou leitura de textura a mais.
(()=>{'use strict';
const PK=window.PK;if(!PK||PK.placas)return;
const {T3,PT,TG,N,W,FONT,HEAT,BEST}=PK,up=s=>String(s==null?'':s).toUpperCase(),md=i=>((i%N)+N)%N;
const VER='#d1121b',AMA='#ffd61f',PRE='#120a0b';

// ================= conteúdo =================
// classificação das duas baterias reais de teste: 25-18-15-12-10-8-6-4-2-1 e +1 da melhor volta; empate: melhor chegada, depois melhor volta
const PTS=[25,18,15,12,10,8,6,4,2,1];
const rankTeste=()=>{const m={};HEAT.forEach(h=>h[1].forEach((d,i)=>{const r=m[d.name]||(m[d.name]={nome:d.name,pts:0,mc:99});if(!d.nc){r.pts+=PTS[i]||0;r.mc=Math.min(r.mc,i)}if(d.best===h[2])r.pts++}));
 return{titulo:'CLASSIFICAÇÃO',legenda:'TESTE · 05/09/2026',linhas:Object.values(m).sort((a,b)=>b.pts-a.pts||a.mc-b.mc||BEST[a.nome]-BEST[b.nome]).map((r,i)=>({pos:i+1,nome:r.nome,pts:r.pts}))}};
const ADS=[{texto:'ANUNCIE AQUI',sub:'espaço livre',cor:'#ffffff',fundo:'#d1121b'},{texto:'OFICINA DO ZÉ',sub:'exemplo de anúncio',cor:'#ffd61f',fundo:'#12305e'},
 {texto:'SEU ANÚNCIO AQUI',sub:'fale com o organizador',cor:'#1b1312',fundo:'#ffd61f'},{texto:'ESPAÇO DO PATROCINADOR',sub:'espaço livre',cor:'#ffffff',fundo:'#0b6b4b'},
 {texto:'LANCHE DO PADDOCK',sub:'exemplo de anúncio',cor:'#3a1206',fundo:'#ff9a2e'},{texto:'SUA MARCA NA PISTA',sub:'espaço livre',cor:'#14233f',fundo:'#f2f0ea'}];
const RK0=rankTeste();let rank=RK0,ads=ADS; // o ranking de teste é calculado uma vez só: as baterias podem mudar durante o uso
// --- cotas: `big` = artes dos outdoors, `seq` = arte de cada módulo das placas baixas, na ordem em que aparecem lado a lado
const PESO={ouro:3,prata:2,bronze:1},NIV=['ouro','prata','bronze'],VAGAS=24,cotaDe=a=>PESO[a&&a.cota]?a.cota:'prata';let big=ADS,seq=ADS;
function reparte(){const L=ads.slice(0,16),n=L.length,c=L.map(cotaDe);big=seq=L;if(n<2||c.every(q=>q===c[0]))return; // tudo igual: como sempre foi
 const alta=NIV.find(q=>c.includes(q));big=L.filter((a,i)=>c[i]===alta);
 // módulos de cada um: 3/2/1; se passar das vagas da textura, todos mantêm 1 e o que sobra vai primeiro para quem pagou mais
 let w=c.map(q=>PESO[q]);const tot=w.reduce((a,b)=>a+b,0);
 if(tot>VAGAS){const k=(VAGAS-n)/(tot-n),x=w.map(q=>(q-1)*k);w=x.map(v=>1+Math.floor(v));let sobra=VAGAS-w.reduce((a,b)=>a+b,0);
  x.map((v,i)=>[v-Math.floor(v),PESO[c[i]],i]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]||a[2]-b[2]).forEach(q=>{if(sobra>0&&q[0]>0){w[q[2]]++;sobra--}})}
 // cada anúncio fica espalhado pela fileira em vez de amontoado: quem tem mais módulos escolhe primeiro, em passos iguais pela volta; os outros ocupam os vãos
 const T=w.reduce((a,b)=>a+b,0),S=new Array(T).fill(-1),ord=w.map((q,i)=>i).sort((a,b)=>w[b]-w[a]||a-b);
 for(const i of ord){const ini=S.indexOf(-1);for(let k=0;k<w[i];k++){let p=(ini+Math.round(k*T/w[i]))%T;while(S[p]>=0)p=(p+1)%T;S[p]=i}}seq=S.map(i=>L[i])}
const eloN=e=>{if(e==null||e==='')return null;if(typeof e==='number')return PK.ELOH[e]?e:null;const i=PK.ELOH.findIndex(q=>q[0].toLowerCase()===String(e).toLowerCase());return i<0?null:i};

// ================= atlas =================
// medidas virtuais com 1024 de largura (x escala do nível). Em cima: até 3 páginas de ranking 640x400 (esquerda) e 2 totens 192x720 (direita).
// Depois, em pares, as artes grandes dos outdoors (512x176) e, no fim, as artes dos módulos das placas baixas (512x96).
const LG=1024,HR=1200,HO=176,HP=96,cv=document.createElement('canvas'),X=cv.getContext('2d'),CELU=!!(PK.celular||PK.render&&PK.render.celular);
const alt=()=>HR+Math.ceil(big.length/2)*HO+Math.ceil(seq.length/2)*HP;
// escala por nível, com teto de 7,3 milhões de pixels (16 anúncios no Ultra não podem estourar a memória do celular)
const escala=()=>Math.min([1.2,1.25,1.5,CELU?1.75:2][PK.qual.n],Math.sqrt(7.3e6/(LG*alt())));
const U={uA:{value:null},uT:{value:0},uN:{value:1},uG:{value:1},uP:{value:1},uQ:{value:1},uH:{value:1},uF:{value:0},uK:{value:0}};
let tx=null,esc=0;
const txt=(s,x,y,px,cor,al,mw,wt)=>{X.font=`${wt||800} ${px}px ${FONT}`;X.fillStyle=cor;X.textAlign=al||'left';X.textBaseline='middle';mw?X.fillText(s,x,y,mw):X.fillText(s,x,y)};
const ret=(x,y,w,h,c)=>{X.fillStyle=c;X.fillRect(x,y,w,h)};
// desenha f no quadro x,y,w,h do atlas; lw = largura em que o desenho foi pensado
const caixa=(x,y,w,h,lw,f)=>{const k=w/lw;X.save();X.beginPath();X.rect(x,y,w,h);X.clip();X.translate(x,y);X.scale(k,k);f(lw,h/k);X.restore()};
const fila2=(x,y,w,h,a,b)=>{const g=X.createLinearGradient(x,0,x+w,0);g.addColorStop(0,a);g.addColorStop(1,b);X.fillStyle=g;X.fillRect(x,y,w,h)};
const MED=[AMA,'#dfe3e8','#e0955a']; // ouro, prata e bronze no quadro da posição
// capacete do elo, de lado: casco, faixa e viseira nas cores do piloto na pista
const casco=(e,x,y,t)=>{const E=PK.ELOH[e],r=t/2;X.save();X.translate(x+r,y);X.beginPath();X.arc(0,0,r,Math.PI*.86,Math.PI*2.06);X.lineTo(r*.9,r*.62);X.lineTo(-r*.55,r*.78);X.closePath();X.fillStyle=E[1][0];X.fill();X.lineWidth=t*.07;X.strokeStyle='#fff';X.stroke();X.clip();
 if(E[2]){X.fillStyle=E[2][0];X.fillRect(-r,-r*.72,2*r,r*.26)}if(E[4]){X.fillStyle=E[4][0];X.fillRect(-r,r*.42,2*r,r*.5)}X.fillStyle=E[5]?E[5][0]:'#111';X.beginPath();X.roundRect(-r*.1,-r*.3,r*1.3,r*.56,r*.18);X.fill();X.lineWidth=t*.05;X.strokeStyle='#0b0708';X.stroke();X.restore()};
// página larga: 5 linhas grandes (6 se forem 16 pilotos); o líder ganha a faixa dourada
const NL=()=>rank.linhas.length>15?6:5,paginas=()=>Math.max(1,Math.min(3,Math.ceil(rank.linhas.length/NL())));
const pagina=p=>(w,h)=>{const nl=NL(),L=rank.linhas.slice(p*nl,p*nl+nl),hl=350/nl,k=hl/70;ret(0,0,w,h,PRE);ret(0,0,w,92,VER);X.globalAlpha=.22;X.fillStyle='#000';for(let i=0;i<4;i++){X.beginPath();X.moveTo(500+i*34,0);X.lineTo(516+i*34,0);X.lineTo(484+i*34,92);X.lineTo(468+i*34,92);X.fill()}X.globalAlpha=1;
 ret(0,92,w,6,AMA);txt(up(rank.titulo||'CLASSIFICAÇÃO'),24,50,74,'#fff','left',500);txt('PONTOS',w-24,52,46,AMA,'right',160);
 for(let i=0;i<L.length;i++){const r=L[i],y=98+i*hl,um=r.pos===1,e=eloN(r.elo);if(um)fila2(0,y,w,hl,'#ffd61f','#f2a900');else ret(0,y,w,hl,i%2?PRE:'#261a1c');
  ret(16,y+5*k,78,hl-10*k,um?'#14090a':MED[r.pos-1]||'#f4f1ea');txt(String(r.pos),55,y+hl/2+3,58*k,um?AMA:'#14090a','center',70);const c=PK.cor(String(r.nome));ret(108,y+5*k,16,hl-10*k,um?'#14090a':'#fff');ret(110,y+7*k,12,hl-14*k,c[0]);
  let nx=140;if(e!=null){casco(e,nx,y+hl/2,54*k);nx+=68*k}
  txt(up(r.nome),nx,y+hl/2+3,68*k,um?'#14090a':'#fff','left',590-nx);txt(String(r.pts),w-24,y+hl/2+3,68*k,um?'#14090a':'#fff','right',140)}
 ret(0,h-32,w,32,'#2c1c1e');txt(up(rank.legenda||''),24,h-15,27,'#f0e4e2','left',w-140,600);const np=paginas();if(np>1)for(let i=0;i<np;i++){X.fillStyle=i===p?AMA:'#7a6366';X.beginPath();X.arc(w-28-(np-1-i)*24,h-16,7,0,7);X.fill()}};
const totens=()=>rank.linhas.length>10?2:1;
const totem=q=>(w,h)=>{const n=rank.linhas.length,nl=n>10?Math.min(8,Math.ceil(n/2)):Math.max(6,n),L=rank.linhas.slice(q*nl,q*nl+nl),hl=810/nl,k=Math.min(1.12,hl/81);ret(0,0,w,h,PRE);ret(0,0,w,104,VER);ret(0,104,w,6,AMA);txt('RANKING',w/2,56,70,'#fff','center',w-24);
 L.forEach((r,i)=>{const y=110+i*hl,um=r.pos===1;if(um)fila2(0,y,w,hl,'#ffd61f','#f2a900');else ret(0,y,w,hl,i%2?PRE:'#261a1c');ret(6,y+6,46,hl-12,um?'#14090a':MED[r.pos-1]||'#f4f1ea');txt(String(r.pos),29,y+hl/2+3,46*k,um?AMA:'#14090a','center',40);ret(54,y+6,7,hl-12,PK.cor(String(r.nome))[0]);
  txt(up(r.nome),67,y+hl/2+3,54*k,um?'#14090a':'#fff','left',134);txt(String(r.pts),w-6,y+hl/2+3,50*k,um?'#14090a':'#fff','right',44)});
 ret(0,h-40,w,40,'#2c1c1e');txt(up(rank.legenda||''),w/2,h-19,28,'#f0e4e2','center',w-16,600)};
const imgs=new Map(),imagem=u=>{if(!u)return null;let e=imgs.get(u);if(!e){const im=new Image();e={ok:false,im};imgs.set(u,e);if(!/^data:/.test(u))im.crossOrigin='anonymous';im.onload=()=>{e.ok=true;refaz()};im.src=u}return e.ok?e.im:null};
const cober=(im,w,h)=>{const k=Math.max(w/im.naturalWidth,h/im.naturalHeight),a=im.naturalWidth*k,b=im.naturalHeight*k;X.drawImage(im,(w-a)/2,(h-b)/2,a,b)};
const clara=c=>{try{return PK.light(c)}catch(e){return false}};
const arte=(a,big)=>(w,h)=>{const f=a.fundo||'#d1121b',c=a.cor||(clara(f)?'#1b1312':'#fff'),im=imagem(a.img);ret(0,0,w,h,f);if(im){cober(im,w,h);return}
 // luz de baixo para cima (dá volume à lona) e faixas inclinadas nas pontas, na cor do texto, bem leves
 {const g=X.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,.10)');g.addColorStop(.5,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.16)');X.fillStyle=g;X.fillRect(0,0,w,h)}
 X.globalAlpha=.16;X.fillStyle=c;for(const s of[0,1])for(let k=0;k<3;k++){const x0=s?w-h*.2-k*h*.3:-h*.35+k*h*.3;X.beginPath();X.moveTo(x0+h*.35,0);X.lineTo(x0+h*.5,0);X.lineTo(x0+h*.15,h);X.lineTo(x0,h);X.fill()}X.globalAlpha=1;
 if(big){ret(0,h-8,w,8,c);const s=a.sub;txt(up(a.texto),w/2,h*(s?.42:.5),100,c,'center',w-52);if(s)txt(up(s),w/2,h*.79,33,c,'center',w-90,600)}
 else{const s=a.sub;txt(up(a.texto),w/2,h*(s?.42:.54),s?66:78,c,'center',w-90);if(s)txt(up(s),w/2,h*.83,24,c,'center',w-120,600)}};
function pinta(){const H=alt(),e=escala(),L=Math.round(LG*e),A=Math.round(H*e),novo=!tx||cv.height!==A||cv.width!==L;if(novo){cv.width=L;cv.height=A;esc=e}
 X.setTransform(L/LG,0,0,A/H,0,0);X.globalAlpha=1;const nb=big.length,ns=seq.length,rb=Math.ceil(nb/2),rs=Math.ceil(ns/2);ret(0,0,LG,HR,PRE);
 for(let p=0;p<paginas();p++)caixa(0,p*400,640,400,768,pagina(p));for(let q=0;q<totens();q++)caixa(640+q*192,0,192,720,256,totem(q));
 for(let i=0;i<rb*2;i++)caixa(i%2*512,HR+(i>>1)*HO,512,HO,512,arte(big[i%nb],true));for(let i=0;i<rs*2;i++)caixa(i%2*512,HR+rb*HO+(i>>1)*HP,512,HP,512,arte(seq[i%ns],false));
 if(novo){if(tx)tx.dispose();else tx=new T3.CanvasTexture(cv);tx.colorSpace=T3.SRGBColorSpace;tx.flipY=false; /* sempre o mesmo objeto: trocar por um novo deixava a textura velha viva na placa */tx.anisotropy=Math.min(PK.qual.n>1?8:4,PK.R.capabilities.getMaxAnisotropy());U.uA.value=tx}
 tx.needsUpdate=true;U.uN.value=ns;U.uG.value=nb;U.uP.value=paginas();U.uQ.value=totens();U.uH.value=H;U.uF.value=HR+rb*HO}
let ped=0;const refaz=()=>{if(ped)return;ped=1;setTimeout(()=>{ped=0;pinta();PK.redraw()},0)};

// ================= geometria =================
// faces acesas: aT = (tipo, deslocamento). tipo 0 placa baixa · 1 página do ranking · 2 totem · 3 outdoor · 4 fundo liso · 5 lâmpada. uv: v cresce para baixo.
const fp=[],fu=[],ft=[],sp=[],sn=[],sc=[],hp=[],ho=[];
// cor da estrutura por vértice (um material só)
const cS=c=>{const k=new T3.Color(c);return[k.r,k.g,k.b]},ESC=cS('#2b2f34'),ACO=cS('#8d959b'),CHA=cS('#a9b0b3'),VIG=cS('#5d656c');let cE=ESC;const com=(c,f)=>{const a=cE;cE=c;f();cE=a};
const face=(a,b,y0,y1,u0,u1,t,k,v0=0,v1=1)=>{ // a = canto esquerdo de quem olha, b = direito ([x,z]; y0/y1 podem variar por ponta)
 const Y0=Array.isArray(y0)?y0:[y0,y0],Y1=Array.isArray(y1)?y1:[y1,y1],q=[[a[0],Y1[0],a[1],u0,v0],[a[0],Y0[0],a[1],u0,v1],[b[0],Y0[1],b[1],u1,v1],[b[0],Y1[1],b[1],u1,v0]];
 for(const i of[0,1,2,0,2,3]){const p=q[i];fp.push(p[0],p[1],p[2]);fu.push(p[3],p[4]);ft.push(t,k)}};
const quad=(a,b,c,d)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];const l=Math.hypot(...n)||1;n=n.map(q=>q/l);for(const p of[a,b,c,a,c,d]){sp.push(...p);sn.push(...n);sc.push(...cE)}};
// caixa orientada: centro c, eixo e=[ex,ez] (largura), w x h x d, faces pedidas ('fblrtd')
const bloco=(x,y,z,e,w,h,d,fs='fblrt')=>{const n=[-e[1],e[0]],P=(i,j,k)=>[x+e[0]*w/2*i+n[0]*d/2*k,y+h/2*j,z+e[1]*w/2*i+n[1]*d/2*k];
 if(fs.includes('f'))quad(P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1));if(fs.includes('b'))quad(P(1,-1,-1),P(-1,-1,-1),P(-1,1,-1),P(1,1,-1));if(fs.includes('r'))quad(P(1,-1,1),P(1,-1,-1),P(1,1,-1),P(1,1,1));
 if(fs.includes('l'))quad(P(-1,-1,-1),P(-1,-1,1),P(-1,1,1),P(-1,1,-1));if(fs.includes('t'))quad(P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1));if(fs.includes('d'))quad(P(-1,-1,-1),P(1,-1,-1),P(1,-1,1),P(-1,-1,1))};
const pos=[],LAMP=5;
// placa grande: (x,z) centro, dir = para onde a frente olha [dx,dz], w x h, base; frente e verso = tipo de face
const painel=(nome,x,z,dir,w,h,base,fr,vs,o={})=>{const l=Math.hypot(...dir),n=[dir[0]/l,dir[1]/l],e=[n[1],-n[0]],E=(u,k)=>[x+e[0]*u+n[0]*k,z+e[1]*u+n[1]*k],y=base+h/2,m=.16,d=.34;
 // e aponta para a direita de quem olha a frente
 const lado=(tp,k,s)=>{const L=u=>E(u*s,s*d/2);if(tp===1||tp===2){face(L(-w/2),L(w/2),base,base+h,0,1,tp,k)}
  else if(tp===3){const hh=Math.min(h,w*HO/512),ww=hh*512/HO,b0=base+(h-hh)/2;if(h-hh>.05){fundoF(L(-w/2),L(w/2),base,b0);fundoF(L(-w/2),L(w/2),b0+hh,base+h)}face(L(-ww/2),L(ww/2),b0,b0+hh,0,1,3,k)}
  else{ // costas à mostra: chapas galvanizadas com emendas, montantes e travessas
   const a=L(-w/2),b=L(w/2),nc=Math.round(w/1.35);com(CHA,()=>quad([a[0],base,a[1]],[b[0],base,b[1]],[b[0],base+h,b[1]],[a[0],base+h,a[1]]));
   com(VIG,()=>{for(let i=0;i<=nc;i++){const p=E((-w/2+.08+(w-.16)*i/nc)*s,s*(d/2+.05));bloco(p[0],y,p[1],[e[0]*s,e[1]*s],.09,h,.1,'flr')}});
   com(ACO,()=>{for(const v of[.12,.5,.88]){const p=E(0,s*(d/2+.14));bloco(p[0],base+h*v,p[1],[e[0]*s,e[1]*s],w,.12,.08,'ftd')}})}};
 const fundoF=(a,b,y0,y1)=>face(a,b,y0,y1,0,1,4,0);
 lado(fr,o.k||0,1);lado(vs==null?-1:vs,(o.k||0)+3,-1);
 for(const s of[-1,1]){bloco(...((p)=>[p[0],y,p[1]])(E(s*(w/2+m/2),0)),e,m,h+2*m,d+.12,'fblr');bloco(...((p)=>[p[0],y+s*(h/2+m/2),p[1]])(E(0,0)),e,w,m,d+.12,'fbtd')}
 const pes=o.pes||[-w*.3,w*.3],esp=o.esp||.26;cE=VIG;if(base>.3)for(const u of pes){const p=E(u,0);bloco(p[0],base/2,p[1],e,esp,base,esp,'fblr');bloco(p[0],.12,p[1],e,esp*3.2,.24,esp*3.2,'fblrt')}
 if(o.trelica){const a=pes[0],b=pes[pes.length-1];for(const yy of[base*.45,base*.9]){const p=E((a+b)/2,0);bloco(p[0],yy,p[1],e,b-a,.12,.12,'fbtd')}}
 // refletores: braços, calhas e lâmpadas viradas para a lona (as lâmpadas entram na malha das faces: acendem à noite)
 if(o.luz)for(const s of[1,-1]){const yy=base+h+m+.12,es=[e[0]*s,e[1]*s],nl=LAMP;for(let i=0;i<nl;i++){const u=(-.5+(i+.5)/nl)*w,q=E(u,s*1.25),b=E(u,s*.7);bloco(b[0],yy,b[1],es,.05,.05,1.1,'lrt');bloco(q[0],yy+.08,q[1],es,.95,.12,.3,'fblrt');
   const c=(a,k)=>[q[0]+e[0]*a+n[0]*k*s,q[1]+e[1]*a+n[1]*k*s],A=c(-.44*s,-.16),B=c(.44*s,-.16),C=c(-.44*s,.13),D=c(.44*s,.13);
   const f=(p0,y0,p1,y1,p2,y2,p3,y3)=>{for(const [p,yv] of[[p0,y0],[p1,y1],[p2,y2],[p0,y0],[p2,y2],[p3,y3]]){fp.push(p[0],yv,p[1]);fu.push(.5,.5);ft.push(5,0)}};
   f(A,yy+.05,B,yy+.05,D,yy-.03,C,yy-.03);f(C,yy-.03,D,yy-.03,D,yy+.03,C,yy+.03); // vidro (por baixo) e filete que se vê de frente
   for(const [a,b2] of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){hp.push(q[0],yy-.03,q[1]);ho.push(a,b2)}}}
 cE=ESC;
 pos.push({nome,x:+x.toFixed(1),z:+z.toFixed(1),w,h,base,dir:n.map(q=>+q.toFixed(3))})};

// --- pneus: afastamento lateral do ponto mais distante em cada trecho (com e sem PK.pneus)
const fora={'1':new Float32Array(N),'-1':new Float32Array(N)},altP={'1':new Float32Array(N),'-1':new Float32Array(N)};
{const p=PK.pneus&&PK.pneus.pontos;if(p)for(const q of p){let b=0,bd=1e9;for(let i=0;i<N;i++){const d=(PT[i][0]-q.x)**2+(PT[i][1]-q.z)**2;if(d<bd){bd=d;b=i}}const t=TG[b],o=-(q.x-PT[b][0])*t[1]+(q.z-PT[b][1])*t[0],s=o>0?1:-1,a=Math.abs(o);if(a<13){fora[s][b]=Math.max(fora[s][b],a);altP[s][b]=Math.max(altP[s][b],q.h||.4)}}}
// fileira de placas baixas: índices i0..i1 (sentido da corrida), lado s (+1 direita do piloto), afastamento mínimo do eixo
const POSTES=[];{const g=PK.GRS.cerca;g&&g.traverse(o=>{if(!o.isInstancedMesh)return;o.geometry.computeBoundingBox();if(o.geometry.boundingBox.max.y<6)return;const m=o.instanceMatrix.array;for(let i=0;i<o.count;i++)POSTES.push([m[i*16+12],m[i*16+14]])})}
const LIVRE=10; // m livres na frente de cada câmera de TV (senão a placa aparece cortada em primeiro plano)
const MOD=5.07,PH=.95,PD=.14;let modulos=0;const filas=[];
function fila(nome,i0,i1,s,min=8.2,max=12){const n=md(i1-i0)+1,o=[],hs=[];
 for(let j=0;j<n;j++){let a=min,h=0;for(let k=-4;k<=4;k++){const i=md(i0+j+k);if(fora[s][i]){a=Math.max(a,fora[s][i]+1.15);h=Math.max(h,altP[s][i])}}o.push(Math.min(a,max));hs.push(h)}
 const sua=v=>v.map((_,j)=>{let t=0,c=0;for(let k=-5;k<=5;k++){const q=v[Math.max(0,Math.min(n-1,j+k))];t+=q;c++}return Math.max(t/c,v===o?v[j]:0)}),oo=sua(o),hh=sua(hs);
 // pontos válidos: longe de outro trecho da pista e dos tripés das câmeras de TV
 let run=[];const runs=[];for(let j=0;j<n;j++){const i=md(i0+j),p=PK.side(i,s*oo[j]);let ok=true;for(let k=0;k<N&&ok;k++){const q=(PT[k][0]-p[0])**2+(PT[k][1]-p[1])**2;if(q<(W+2)**2)ok=false}for(const c of PK.TVC){const ax=p[0]-c.p[0],az=p[1]-c.p[2],d=Math.sqrt(ax*ax+az*az);if(d<2.2||d<LIVRE&&(PT[c.i][0]-c.p[0])*ax+(PT[c.i][1]-c.p[2])*az>0)ok=false}
  for(const c of POSTES)if(Math.hypot(c[0]-p[0],c[1]-p[1])<1.3)ok=false;
  if(ok)run.push([p[0],p[1],hh[j]]);else{if(run.length>3)runs.push(run);run=[]}}if(run.length>3)runs.push(run);
 for(const r of runs){let ac=0;const L=[0];for(let j=1;j<r.length;j++)L.push(ac+=Math.hypot(r[j][0]-r[j-1][0],r[j][1]-r[j-1][1]));const nm=Math.floor(ac/MOD+.02);if(nm<2)continue;const ini=(ac-nm*MOD)/2;
  const em=d=>{d=Math.max(0,Math.min(ac,d));let j=1;while(j<L.length-1&&L[j]<d)j++;const f=(d-L[j-1])/(L[j]-L[j-1]||1);return[0,1,2].map(k=>r[j-1][k]+(r[j][k]-r[j-1][k])*f)};
  const V=[];for(let k=0;k<=nm*2;k++)V.push(em(ini+k*MOD/2));
  const base=p=>p[2]?Math.max(.14,Math.min(.75,p[2]-.12)):.14,nr=V.map((p,k)=>{const a=V[Math.max(0,k-1)],b=V[Math.min(V.length-1,k+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[-(b[1]-a[1])/l,(b[0]-a[0])/l]}); // normal para a direita do sentido da corrida
  for(let k=0;k<V.length;k++){const p=V[k],m=nr[k],b=base(p);if(k<V.length-1){const q=V[k+1],mq=nr[k+1],c=base(q),A=t=>[p[0]+m[0]*t,p[1]+m[1]*t],B=t=>[q[0]+mq[0]*t,q[1]+mq[1]*t],t=PD/2;
    // lado +t (direita do sentido): quem olha dali vê o começo do trecho à esquerda ou à direita conforme o lado
    face(A(t),B(t),[b,c],[b+PH,c+PH],k/2,(k+1)/2,0,filas.length);face(B(-t),A(-t),[c,b],[c+PH,b+PH],(V.length-2-k)/2,(V.length-1-k)/2,0,filas.length+2);
    const a1=A(t),a0=A(-t),b1=B(t),b0=B(-t);quad([a0[0],b+PH,a0[1]],[a1[0],b+PH,a1[1]],[b1[0],c+PH,b1[1]],[b0[0],c+PH,b0[1]]);if(k%2===0)modulos++}
   if(k%2===0||k===V.length-1){const e=[-m[1],m[0]];bloco(p[0],(b+PH)/2,p[1],e,.08,b+PH+.03,PD+.05,k===0||k===V.length-1?'fblr':'fb')}}
  filas.push({nome,i0,i1,lado:s,modulos:nm,de:V[0].slice(0,2).map(q=>+q.toFixed(1)),ate:V[V.length-1].slice(0,2).map(q=>+q.toFixed(1))})}}

//@LUGARES
// placas de ranking
painel('ranking-curva1',-42,41,[.93,-.36],6.4,4,1.9,1,3,{trelica:1});
painel('ranking-totem-largada',19,28.4,[.93,-.36],1.7,6.375,.5,2,2,{pes:[0],esp:.6});
painel('ranking-curva12',74,28,[.02,-1],8,5,2.4,1,3,{trelica:1,k:1});
painel('ranking-grampo-norte',-112,-77,[.96,-.28],8,5,2.2,1,null,{trelica:1});
painel('ranking-totem-reta-oeste',-88.5,-21,[-.36,-.93],1.7,6.375,.5,2,2,{pes:[0],esp:.6});
painel('ranking-totem-subida',-74,9,[.4,.92],1.7,6.375,.5,2,2,{pes:[0],esp:.6});
// outdoors
painel('outdoor-fim-da-reta',-53.7,97.2,[-.36,-.93],16,5.5,3,3,3,{trelica:1,luz:1,k:0,esp:.34,pes:[-5.6,2]}); // deslocado: o poste em (-65,5; 92,6) cobria a borda
painel('outdoor-grampo-leste',79.5,-45,[.42,.91],13,4.47,3.2,3,3,{trelica:1,luz:1,k:1,esp:.34});
painel('outdoor-curva10',119.05,26,[-.99,.13],12,4.125,2.6,3,3,{trelica:1,luz:1,k:2,esp:.34});
painel('outdoor-curva-norte',7,-77,[-.68,.73],14,4.81,2.8,3,3,{trelica:1,luz:1,k:4,esp:.34});
// fileiras
fila('reta',441,8,-1);
fila('curva2',32,58,-1);
fila('reta-oeste',214,252,1,12.6,13.5);
fila('entre-retas',238,257,-1,6.3,6.6);
fila('curva4',120,142,1);
fila('curva5',174,200,1);
fila('curva6',262,290,1);
fila('curva10',352,376,1);
fila('grampo-leste',384,402,1);
//@FIM

const gf=new T3.BufferGeometry();gf.setAttribute('position',new T3.Float32BufferAttribute(fp,3));gf.setAttribute('uv',new T3.Float32BufferAttribute(fu,2));gf.setAttribute('aT',new T3.Float32BufferAttribute(ft,2));
const gs=new T3.BufferGeometry();gs.setAttribute('position',new T3.Float32BufferAttribute(sp,3));gs.setAttribute('normal',new T3.Float32BufferAttribute(sn,3));gs.setAttribute('color',new T3.Float32BufferAttribute(sc,3));
const mat=new T3.ShaderMaterial({name:'placas',uniforms:U,vertexShader:'attribute vec2 aT;varying vec2 vU;varying vec2 vT;void main(){vU=uv;vT=aT;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform sampler2D uA;uniform highp float uT;uniform float uN,uG,uP,uQ,uH,uF,uK;varying highp vec2 vU;varying vec2 vT;
void main(){vec2 u=vU,o,z;float s=1.,b=mix(1.,.86,uK);
 if(vT.x>3.5){ // fundo liso e lâmpadas dos refletores
  gl_FragColor=vec4(vT.x>4.5?mix(vec3(.55,.57,.6),vec3(1.,.98,.92),uK):vec3(.006,.003,.0035),1.);
 }else{
 if(vT.x<.5){ // fileira: para, e a cada 5 s tudo anda um anúncio para o lado
  highp float q=uT/5.;highp float x=u.x+vT.y+floor(q)+smoothstep(.84,1.,fract(q));float c=mod(floor(x)+.5,uN);c=floor(c);u.x=fract(x);z=vec2(512.,96.);o=vec2(mod(c,2.)*512.,uF+floor(c/2.)*96.);
  b*=mix(.82,1.,smoothstep(0.,.09,min(vU.y,1.-vU.y))); // friso da borda
 }else{ // ranking, totem e outdoor: lâminas verticais viram e mostram a página/arte seguinte
  bool r=vT.x<1.5,t=vT.x>1.5&&vT.x<2.5;float n=r?uP:t?uQ:uG;highp float q=uT/(r?6.:t?8.:9.)+vT.y*.37;float p=clamp((fract(q)-.86)*10.-floor(u.x*(t?6.:20.))*(t?.066:.02),0.,1.),c=mod(floor(q)+vT.y+step(.5,p)+.5,n);c=floor(c);if(n>1.5)s=.25+.75*abs(cos(p*3.14159));
  if(r){z=vec2(640.,400.);o=vec2(0.,c*400.);}else if(t){z=vec2(192.,720.);o=vec2(640.+c*192.,0.);}
  else{z=vec2(512.,176.);o=vec2(mod(c,2.)*512.,1200.+floor(c/2.)*176.);
   if(uK>0.){float l=fract(u.x*${LAMP}.)-.5,h=1.-u.y;b*=mix(1.,.5+.95*exp(-l*l*mix(3.,26.,h*h))*(.25+.75*h),uK);}} // fachos dos refletores na lona
  b*=mix(.8,1.,smoothstep(0.,.035,u.y)); // sombra da moldura
 }
 vec2 e=vec2(1024.,uH);vec3 c=textureGrad(uA,(o+clamp(u*z,vec2(1.),z-1.))/e,dFdx(vU)*z/e,dFdy(vU)*z/e).rgb;
 gl_FragColor=vec4(min(c*s*b,1.),1.);}
#include <colorspace_fragment>
}`});mat.toneMapped=false;
const G=PK.grp('placas_led'),fixo=(g,m,n,cs)=>{const o=new T3.Mesh(g,m);o.name=n;o.castShadow=cs;o.receiveShadow=cs;o.matrixAutoUpdate=false;G.add(o);return o};
fixo(gf,mat,'placas_faces',false);{const e=fixo(gs,PK.std('#fff',{vertexColors:true,roughness:.55,metalness:.3}),'placas_estrutura',true);
 // fora do mapa de altura do módulo de luz (passe com material próprio): a chapa fina marcava triângulos escuros nas próprias costas
 e.onBeforeRender=(r,c,k,ge,mt)=>{if(mt!==e.material)gs.setDrawRange(0,0)};e.onAfterRender=()=>{if(gs.drawRange.count===0)gs.setDrawRange(0,Infinity)}}
// halo dos refletores: quadradinhos aditivos virados para a câmera, só à noite
const gh=new T3.BufferGeometry();gh.setAttribute('position',new T3.Float32BufferAttribute(hp,3));gh.setAttribute('off',new T3.Float32BufferAttribute(ho,2));
const halo=fixo(gh,new T3.ShaderMaterial({name:'placas_halo',uniforms:{uK:U.uK},transparent:true,depthWrite:false,blending:T3.AdditiveBlending,fog:false,toneMapped:false,
 vertexShader:'attribute vec2 off;varying vec2 v;void main(){v=off;vec4 m=modelViewMatrix*vec4(position,1.);m.xy+=off*max(.75,-m.z*.008);m.z+=.25;gl_Position=projectionMatrix*m;}',
 fragmentShader:'uniform float uK;varying vec2 v;void main(){float r=length(v),a=exp(-r*r*6.)*.5*smoothstep(1.,.6,r)*uK;gl_FragColor=vec4(vec3(1.,.95,.84)*a,1.);\n#include <colorspace_fragment>\n}'}),'placas_halo',false);halo.renderOrder=4;halo.visible=false;G.matrixAutoUpdate=false;G.updateMatrixWorld(true);

// ================= ligação =================
const PERIODO=5040; // s; o relógio volta para não perder precisão no celular
let preso=false;PK.HOOK.frame.push(dt=>{if(!preso){const t=U.uT.value+dt;U.uT.value=t>PERIODO?0:t}});
const avisa=()=>{for(const f of PL.aoMudar)try{f(rank)}catch(e){console.error('PK.placas.aoMudar',e)}};
// A cota vem do app em cada anúncio de `kart:dados`. Se a página entregar a lista já sem esse campo, leio da mesma mensagem (com a mesma conferência de origem)
// e caso pelo lugar na lista e pelo texto. Quando `setAnuncios` já recebe `cota`, vale a que veio.
const chv=a=>up(String(a&&a.texto||'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,40));let recado=null;
let cru=null; // a lista como chegou em setAnuncios (null = anúncios padrão)
function casa(){const antes=ads.map(cotaDe).join();ads=!cru?ADS:!recado?cru:cru.map((a,i)=>{if(PESO[a.cota])return a;const k=chv(a),q=recado[i]&&recado[i].k===k?recado[i]:recado.find(r=>r.k===k);return q?{...a,cota:q.cota}:a});return ads.map(cotaDe).join()!==antes}
addEventListener('message',e=>{const m=e.data;if(window.parent===window||e.source!==window.parent||!m||m.tipo!=='kart:dados'||!('anuncios'in m))return;
 if(e.origin!==location.origin&&!(location.protocol==='file:'&&(e.origin==='null'||e.origin==='file://')))return;
 recado=Array.isArray(m.anuncios)?m.anuncios.slice(0,16).filter(a=>a&&typeof a==='object'&&(a.texto||a.img)).map(a=>({k:chv(a),cota:PESO[a.cota]?a.cota:'prata'})):null;if(casa()){reparte();refaz()}});
const PL={grupo:G,pos,filas,modulos,aoMudar:[],get ranking(){return rank},get anuncios(){return ads},
 setRanking(r){rank=r&&Array.isArray(r.linhas)?{titulo:r.titulo||'CLASSIFICAÇÃO',legenda:r.legenda||'',linhas:r.linhas.filter(l=>l&&l.nome).slice(0,16).map((l,i)=>({pos:l.pos==null?i+1:l.pos,nome:String(l.nome),pts:l.pts==null?0:l.pts,elo:l.elo}))}:RK0;refaz();avisa()},
 setAnuncios(l){const a=Array.isArray(l)?l.filter(q=>q&&(q.texto||q.img)).slice(0,16):[];cru=a.length?a:null;casa();reparte();for(const k of imgs.keys())if(!ads.some(q=>q.img===k))imgs.delete(k);refaz()},
 get partilha(){const t=a=>String(a.texto||'');return{outdoors:big.map(t),baixas:seq.map(t),cotas:ads.map(cotaDe)}},
 hora(s){preso=s!=null;if(preso)U.uT.value=s;PK.redraw()},
 custo:()=>({chamadas:halo.visible?3:2,triangulos:(fp.length+sp.length+(halo.visible?hp.length:0))/9,faces:fp.length/9,estrutura:sp.length/9,textura:[cv.width,cv.height],modulos,vagas:[big.length,seq.length]})};
PK.placas=PL;pinta();
PK.qual.aoMudar.push(()=>{if(escala()!==esc)refaz()});
const noite=on=>{U.uK.value=on?1:0;halo.visible=!!on&&!haloN};let haloN=false; // haloN: os clarões entram na chamada dos halos dos postes (m_noite.js)
const pronto=f=>PK.HOOK.pronto?PK.HOOK.pronto.push(f):addEventListener('load',f);
pronto(()=>{if(PK.noite){if(PK.noite.halo){haloN=true;for(let i=0;i<hp.length;i+=18)PK.noite.halo(hp[i],hp[i+1],hp[i+2],.8,.8,[1,.95,.84],.45)}PK.noite.aoMudar.push(noite);noite(PK.noite.on);for(const p of pos)if(PK.noite.luz)PK.noite.luz(p.x+p.dir[0]*3.5,p.z+p.dir[1]*3.5,p.w>5?10:6,[.95,.95,1],.4)}});
if(document.fonts&&document.fonts.load)Promise.all([document.fonts.load(`800 40px ${FONT}`),document.fonts.load(`600 40px ${FONT}`)]).then(refaz,()=>{});
PK.refresh();
})();
