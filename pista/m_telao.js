// m_telao.js — telão junto ao pórtico de largada + cronômetro de pista depois da curva 1.
// Script clássico; usa só window.PK. Não substitui nenhum grupo antigo.
//
// DADOS DO CAMPEONATO (quando existirem):
//   window.PK.telaoDados = [{nome:'Raphael', pontos:25, elo:'Ouro', forca:1520, foto:'fotos/raphael.jpg'}, ...]
//   ou  window.PK.telaoDados = {tabela:[...], ultimoVencedor:'Raphael', etapa:'Etapa 1 · 10/01/2027'}
//   nome   texto (obrigatório)
//   pontos número; a tabela é ordenada por pontos (maior primeiro)
//   elo    índice 0..9 de PK.ELOH ou o nome do elo ('Ferro' ... 'Desafiante'); opcional
//   forca  número do rating; opcional
//   foto   URL / data URL / <img> / <canvas>; opcional (sem foto aparece a inicial). URL de outro site precisa liberar CORS.
//   Depois de alterar a tabela "por dentro" (sem atribuir de novo) chame PK.telao.atualiza().
//   PK.telaoDados = null volta para a tela do teste de 05/09/2026.
// PRÊMIO COM PATROCINADOR: quando o app manda `premios.volta` em `kart:dados` (ex.: 'Melhor volta Oficina do Zé'), esse nome entra no lugar de
//   'MELHOR VOLTA' no rodapé da classificação ao vivo e do resultado final. PK.telao.premioVolta = '...' faz o mesmo à mão ('' volta ao normal).
// TESTE: PK.telao.tela(n) fixa a tela n do rodízio (null solta); PK.telao.pos = posições em metros.
(function(){
'use strict';
const PK=window.PK;if(!PK)return;
const {T3,V,W,PT,TG,N,CV,START,HEAT,BEST,NUM,ELOH,FONT,f3}=PK;
const RED='#d1121b',YEL='#ffd61f',BG='#0b0708',EX=[9,8,7,6,5,5,4,4,3,2,1,0];
// elo de exemplo, igual ao do index.html (ordem de chegada nas baterias de teste)
// As baterias podem vir de fora e mudar durante o uso (PK.HOOK.dados): nada aqui supõe que existam duas
const eloX=n=>{if(PK.eloDe)return PK.eloDe(n);const i=HEAT[0]?HEAT[0][1].findIndex(d=>d.name===n):-1,j=HEAT[1]?HEAT[1][1].findIndex(d=>d.name===n):-1;return i>=0?EX[i]:j>=0?EX[j+1]:3};
const ehTeste=j=>{const h=HEAT[j],x=h&&h[3];return!x||x.teste!==false},rot=j=>up(PK.rotulo?PK.rotulo(j):'TESTE DE 05/09/2026');
const up=s=>String(s).toUpperCase();
// prêmio da melhor volta com o nome de quem patrocina (vem do app; sem patrocinador fica o rótulo de sempre)
let premioV='';const limpaP=v=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,44):'',rotV=padrao=>{const p=premioV||limpaP(PK.premios&&PK.premios.volta);return p&&up(p)!=='MELHOR VOLTA'?up(p):padrao};

// ---------------------------------------------------------------- geometria
const bar=(a,b,t,t2)=>{const A=V(...a),B=V(...b),d=B.clone().sub(A),l=d.length(),g=new T3.BoxGeometry(t,l,t2||t).toNonIndexed();
 g.applyMatrix4(new T3.Matrix4().compose(A.add(B).multiplyScalar(.5),new T3.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1)));return g};
const bx=(w,h,d,p)=>PK.TF(PK.box(w,h,d),p);
const mat4=(x,z,ry)=>new T3.Matrix4().compose(V(x,0,z),new T3.Quaternion().setFromEuler(new T3.Euler(0,ry,0)),V(1,1,1));

// --- telão: lado dos boxes, 8 m antes da linha de chegada, em duas colunas na faixa de concreto entre a faixa dos boxes e o galpão
//     (a 6,5 m do eixo da pista); tela girada 45 graus: metade para quem vem pela reta, metade para a pista/câmeras de TV
const TW=7,TH=3.5,TY=5.45;                       // tela 7 x 3,5 m, centro a 5,45 m (base a 3,7 m, logo acima do telhado dos boxes)
const bp=PK.boxes&&PK.boxes.telao&&PK.boxes.telao.pos,bq=bp&&(Array.isArray(bp)?bp:[bp.x,bp.z]),tp=bq?V(bq[0],0,bq[1]):START.localToWorld(V(-6.5,0,-8)),tn=V(.7071,0,-.7071).transformDirection(START.matrixWorld),tRy=Math.atan2(tn.x,tn.z),MT=mat4(tp.x,tp.z,tRy);
// --- cronômetro: lado direito do piloto, 2 pontos depois do fim da curva 1, a 6,6 m do eixo (2,6 m fora do asfalto)
const ci=(CV[0].i+CV[0].n+2)%N,cp=PK.side(ci,6.6),alvo=PT[(CV[0].i+CV[0].n-4+N)%N],cRy=Math.atan2(alvo[0]-cp[0],alvo[1]-cp[1]),MC=mat4(cp[0],cp[1],cRy);
const CW=2,CH=1,CY=2.95;                          // mostrador 2 x 1 m, centro a 2,95 m

const dark=[],galv=[],red=[];
{ // telão (frente = +z local)
 const g=[],d=[],r=[],top=TY+TH/2-.2,bot=TY-TH/2+.25;
 d.push(bx(TW+.44,TH+.44,.36,[0,TY,0]));                                                  // caixa dos módulos de LED
 for(const s of[-1,1]){d.push(bx(TW+.44,.2,.1,[0,TY+s*(TH/2+.12),.2]),bx(.2,TH+.44,.1,[s*(TW/2+.12),TY,.2]))} // moldura
 d.push(bx(1.2,1,.28,[2.1,TY-.5,-.3]),bx(1.2,1,.28,[-2.1,TY-.5,-.3]));                    // caixas de fonte/controle atrás
 r.push(bx(TW+.44,.5,.2,[0,TY+TH/2+.5,.06]));                                             // testeira vermelha
 g.push(bx(TW+.5,.06,.26,[0,TY+TH/2+.78,.06]),bx(TW+.5,.06,.26,[0,TY+TH/2+.235,.06]));    // filetes da testeira
 for(const s of[-1,1]){const x=s*.55;g.push(PK.TF(PK.cyl(.15,top,10),[x,top/2,-.5]),PK.TF(PK.cyl(.24,.04,10),[x,.32,-.5]));          // 2 colunas de tubo + flange
  for(let k=0;k<4;k++)g.push(bx(.05,.09,.05,[x+.2*Math.cos(k*1.571+.785),.38,-.5+.2*Math.sin(k*1.571+.785)]))}                        // chumbadores
 d.push(bx(1.9,.3,.9,[0,.15,-.5]));                                                        // bloco de fundação
 for(let k=0,y=.7;y<bot-1;k++,y+=1.1){g.push(bx(1.1,.07,.07,[0,y,-.5]));if(y+1.1<bot-1)g.push(bar([k%2?-.55:.55,y,-.5],[k%2?.55:-.55,y+1.1,-.5],.05))} // travamento entre colunas
 for(const y of[bot,top])for(const z of[-.25,-.72]){g.push(bx(TW-.2,.1,.1,[0,y,z]))}      // treliça horizontal atrás da tela (banzos)
 for(const y of[bot,top])for(let k=0;k<8;k++){const x0=-TW/2+.1+k*(TW-.2)/8,x1=x0+(TW-.2)/8;g.push(bar([x0,y,k%2?-.25:-.72],[x1,y,k%2?-.72:-.25],.05))}
 for(let k=0;k<=4;k++){const x=-TW/2+.15+k*(TW-.3)/4;g.push(bx(.08,top-bot,.08,[x,(top+bot)/2,-.25]));if(k<4)g.push(bar([x,k%2?bot:top,-.25],[x+(TW-.3)/4,k%2?top:bot,-.25],.05))}
 for(const s of[-1,1])g.push(bar([s*.55,bot-1.9,-.5],[s*2.9,bot,-.5],.1));                // mãos-francesas
 for(let k=0;k<=8;k++)for(const s of[-1,1])g.push(bx(.07,.07,.03,[-TW/2-.12+k*(TW+.24)/8,TY+s*(TH/2+.12),.262]));  // parafusos da moldura
 for(let k=1;k<=3;k++)for(const s of[-1,1])g.push(bx(.07,.07,.03,[s*(TW/2+.12),TY-TH/2-.12+k*(TH+.24)/4,.262]));
 for(const [l,o] of[[d,dark],[g,galv],[r,red]])l.forEach(q=>{q.applyMatrix4(MT);o.push(q)});
}
{ // cronômetro (frente = +z local)
 const g=[],d=[];
 d.push(bx(CW+.24,CH+.24,.3,[0,CY,0]),bx(CW+.44,.06,.75,[0,CY+CH/2+.15,.2]),bx(.06,CH+.3,.55,[CW/2+.19,CY,.12]),bx(.06,CH+.3,.55,[-CW/2-.19,CY,.12])); // caixa preta + pala contra o sol
 d.push(bx(.6,.5,.2,[0,1.72,-.2]));                                                       // caixinha de ligação no poste
 for(const s of[-1,1]){g.push(PK.TF(PK.cyl(.065,CY+CH/2+.1,8),[s*.62,(CY+CH/2+.1)/2,-.22]),bx(.34,.04,.34,[s*.62,.02,-.22]),bx(.2,.1,.16,[s*.62,CY+.3,-.17]),bx(.2,.1,.16,[s*.62,CY-.3,-.17]))}
 g.push(bx(1.24,.06,.06,[0,1.9,-.22]));
 for(const sx of[-1,1])for(const sy of[-1,1])g.push(bx(.06,.06,.03,[sx*(CW/2+.06),CY+sy*(CH/2+.06),.16]));
 for(const [l,o] of[[d,dark],[g,galv]])l.forEach(q=>{q.applyMatrix4(MC);o.push(q)});
}
const G=PK.grp('telao');
PK.add(PK.merge(dark),PK.std('#121317',{roughness:.55,metalness:.35}),true,true,G);
PK.add(PK.merge(galv),PK.std('#9aa0a6',{roughness:.42,metalness:.75,envMapIntensity:.9}),true,true,G);
PK.add(PK.merge(red),PK.std(RED,{roughness:.5,metalness:.2}),true,true,G);

const mkScreen=(w,h,cw,ch,M,y,z)=>{const c=document.createElement('canvas');c.width=cw;c.height=ch;const t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=Math.min(8,PK.R.capabilities.getMaxAnisotropy());
 const m=new T3.Mesh(new T3.PlaneGeometry(w,h),new T3.MeshBasicMaterial({map:t,toneMapped:false,fog:false}));m.position.set(0,y,z);m.applyMatrix4(M);m.castShadow=false;m.receiveShadow=false;G.add(m);return{c,x:c.getContext('2d'),t,m}};
const TS=mkScreen(TW,TH,16,8,MT,TY,.185),CS=mkScreen(CW,CH,512,256,MC,CY,.156);
// resolução da tela por nível: 512 px na Baixa, 768 na Média, 1024 na Alta e na Ultra (o desenho é sempre em 1024 x 512, com escala)
let ESC=0;const tamanho=()=>{const e=[.5,.75,1,1][PK.qual.n];if(e===ESC)return false;ESC=e;TS.t.dispose();TS.c.width=1024*e;TS.c.height=512*e;return true};tamanho();

// ---------------------------------------------------------------- desenho: telão
const X=TS.x,CWp=1024,CHp=512;
const txt=(s,x,y,px,cor,al,mw,wt)=>{X.font=`${wt||800} ${px}px ${FONT}`;X.fillStyle=cor;X.textAlign=al||'left';X.textBaseline='middle';mw?X.fillText(s,x,y,mw):X.fillText(s,x,y)};
const rect=(x,y,w,h,c,r)=>{X.fillStyle=c;if(r){X.beginPath();X.roundRect(x,y,w,h,r);X.fill()}else X.fillRect(x,y,w,h)};
const base=(tit,dir,rod,rod2)=>{rect(0,0,CWp,CHp,BG);rect(0,0,CWp,72,RED);rect(0,72,CWp,5,YEL);txt(tit,22,39,50,'#fff','left',dir?600:980);if(dir)txt(dir,CWp-22,39,44,YEL,'right',360);
 rect(0,446,CWp,66,'#1d1416');rect(0,446,CWp,3,'#3a2a2d');let w2=0;if(rod2){X.font=`600 28px ${FONT}`;w2=Math.min(350,X.measureText(rod2).width)}if(rod)txt(rod,22,481,rod2?36:40,'#fff','left',rod2?Math.max(620,CWp-74-w2):980);if(rod2)txt(rod2,CWp-22,481,28,'#c9bfc0','right',350,600)};
const posBox=(p,x,y,h,first)=>{rect(x,y+4,62,h-8,first?YEL:'#f4f1ea',8);txt(p,x+31,y+h/2+2,h*.66,'#14090a','center',54)};
const chip=(c,x,y,h)=>rect(x,y+6,12,h-12,c,4);
const eloChip=(e,x,y,sz,rot)=>{const E=ELOH[e];if(!E)return;X.fillStyle=E[1][0];X.beginPath();X.arc(x+sz/2,y,sz/2,0,7);X.fill();X.lineWidth=3;X.strokeStyle='#fff';X.stroke();
 if(E[2]){X.fillStyle=E[2][0];X.fillRect(x+sz/2-3,y-sz/2+2,6,sz-4)}if(rot!==false)txt(up(E[0]),x+sz+10,y+2,sz*.82,'#e9e2d8','left',150,600)};
// linhas genéricas: {p,c,n,num,dir,dc,elo}
const linhas=(L,y0,h)=>L.forEach((r,i)=>{const y=y0+i*h;if(i%2===0)rect(0,y,CWp,h,'#151011');if(r.hl)rect(0,y,CWp,h,'#3a1014');posBox(r.p,16,y,h,r.p===1||r.p==='1');chip(r.c,90,y,h);
 let nx=114,mw=r.elo!=null?330:480;txt(up(r.n),nx,y+h/2+2,h*.74,'#fff','left',mw);X.font=`800 ${h*.74}px ${FONT}`;const nw=Math.min(mw,X.measureText(up(r.n)).width);if(r.num!=null&&r.num!=='')txt('#'+r.num,nx+nw+14,y+h/2+4,h*.5,'#a99c9e','left',70,600);
 if(r.elo!=null)eloChip(r.elo,540,y+h/2,h*.56);if(r.mid)txt(r.mid,820,y+h/2+2,h*.58,'#d8cfd0','right',120,600);txt(r.dir,CWp-22,y+h/2+2,h*.7,r.dc||'#fff','right',r.mid?170:260)});

const fotos=new Map();
const foto=src=>{if(!src)return null;let f=fotos.get(src);if(f)return f.ok?f.img:null;f={ok:false,img:null};fotos.set(src,f);
 const pronto=img=>{try{const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d'),w=img.naturalWidth||img.width,h=img.naturalHeight||img.height,s=Math.min(w,h);x.drawImage(img,(w-s)/2,(h-s)/2,s,s,0,0,96,96);x.getImageData(0,0,1,1);f.img=c;f.ok=true;suja=true}catch(e){}};
 if(typeof src==='string'){const im=new Image();if(!/^data:/.test(src))im.crossOrigin='anonymous';im.onload=()=>pronto(im);im.onerror=()=>{};im.src=src}else if(src.complete===false){src.addEventListener('load',()=>pronto(src))}else pronto(src);return f.ok?f.img:null};
const avatar=(r,x,y,sz)=>{const im=foto(r.foto);X.save();X.beginPath();X.arc(x+sz/2,y,sz/2,0,7);X.closePath();if(im){X.clip();X.drawImage(im,x,y-sz/2,sz,sz)}else{X.fillStyle=r.c;X.fill();txt(up(r.n).slice(0,1),x+sz/2,y+2,sz*.62,PK.light(r.c)?'#14090a':'#fff','center')}X.restore();X.lineWidth=3;X.strokeStyle='#fff';X.beginPath();X.arc(x+sz/2,y,sz/2,0,7);X.stroke()};

let dados=null,suja=true,fixa=null;
const norm=d=>{if(!d)return null;const tb=Array.isArray(d)?d:d.tabela;if(!Array.isArray(tb)||!tb.length)return null;
 const el=e=>{if(e==null||e==='')return null;if(typeof e==='number')return ELOH[e]?e:null;const i=ELOH.findIndex(q=>q[0].toLowerCase()===String(e).toLowerCase());return i<0?null:i};
 const t=tb.filter(r=>r&&r.nome).map((r,i)=>({n:String(r.nome),pts:+r.pontos||0,elo:el(r.elo),forca:r.forca,foto:r.foto,c:PK.cor(String(r.nome))[0],i})).sort((a,b)=>b.pts-a.pts||a.i-b.i);
 return t.length?{t,venc:Array.isArray(d)?null:d.ultimoVencedor,etapa:Array.isArray(d)?null:d.etapa}:null};

// telas ------------------------------------------------------------
const ordem=()=>{const ks=PK.ks,all=ks.every(k=>k.fim);return[...ks].sort((a,b)=>all?a.d.pos-b.d.pos:Math.abs(b.s-a.s)>1e-6?b.s-a.s:a.d.pos-b.d.pos)};
const melhorAteAgora=()=>{let b=null;PK.ks.forEach(k=>{if((k.fim||Math.floor(k.s+1e-9)>=k.d.bl)&&(!b||k.d.best<b.d.best))b=k});return b};
const telas=()=>{const m=PK.mode,ks=PK.ks,o=[];
 if(m==='replay'&&ks.length&&ks[0].d){const hn=up(HEAT[PK.heat][0]);
  if(PK.t<0)return[{k:'grid',hn}];
  if(ks.every(k=>k.fim)){o.push({k:'venc',hn});for(let i=0;i<ks.length;i+=6)o.push({k:'res',i,hn});return o.concat(camp())}
  for(let i=0;i<ks.length;i+=6)o.push({k:'cls',i,hn});return o}
 return camp()};
const camp=()=>{if(dados){const o=[],n=dados.t.length;for(let i=1;i<Math.max(n,2);i+=5)o.push({k:'tab',i});return o}
 const o=[];HEAT.forEach((h,j)=>{for(let i=0;i<h[1].length;i+=6)o.push({k:'teste',j,i})});o.push({k:'voltas'});return o};

const desenha={
 grid(s){const n=Math.max(1,Math.ceil(-PK.t)),ks=[...PK.ks].sort((a,b)=>a.d.pos-b.d.pos);base('LARGADA',s.hn,'GRID DE LARGADA · '+ks.length+' KARTS',rot(PK.heat));
  rect(16,92,270,340,'#1a1012',14);txt('LARGADA EM',151,126,34,YEL,'center',240);txt(String(n),151,268,250,'#fff','center',240);txt(n>1?'SEGUNDOS':'SEGUNDO',151,404,30,'#c9bfc0','center',240,600);
  const h=ks.length>6?56:64;ks.forEach((k,i)=>{const col=ks.length>6?i%2:0,row=ks.length>6?i>>1:i,x=306+col*354,y=94+row*h+(col?h*.3:0)*0,w=ks.length>6?340:700;rect(x,y+3,w,h-6,'#151011',8);rect(x,y+3,54,h-6,i?'#f4f1ea':YEL,8);txt(String(i+1),x+27,y+h/2+2,h*.6,'#14090a','center',46);chip(PK.cor(k.n)[0],x+62,y,h);txt(up(k.n),x+84,y+h/2+2,h*.62,'#fff','left',w-160);txt('#'+k.d.n,x+w-10,y+h/2+3,h*.46,'#a99c9e','right',60,600)})},
 cls(s){const o=ordem(),ld=o[0],b=melhorAteAgora();base('CLASSIFICAÇÃO · '+s.hn,`VOLTA ${Math.min(Math.floor(ld.s)+1,ld.d.laps)} / ${ld.d.laps}`,b?`${rotV('MELHOR VOLTA')}  ${f3(b.d.best)}  ${up(b.n)}`:rotV('MELHOR VOLTA')+'  —',o.length>6?`${s.i+1}–${Math.min(s.i+6,o.length)} DE ${o.length}`:'AO VIVO');
  linhas(o.slice(s.i,s.i+6).map((k,j)=>{const i=s.i+j,gap=ld.s-k.s;return{p:i+1,c:PK.cor(k.n)[0],n:k.n,num:k.d.n,hl:k.n===PK.foc,dir:k.fim?(k.d.nc?'PAROU':'CHEGOU'):i?(gap>=1?'+'+Math.floor(gap)+(Math.floor(gap)>1?' VOLTAS':' VOLTA'):'+'+(gap*ld.d.oth).toFixed(1).replace('.',',')+' s'):'LÍDER',dc:i?'#fff':YEL}}),86,59)},
 venc(s){const o=ordem(),v=o[0],d=v.d,c=PK.cor(v.n),bb=o.find(k=>k.d.best===HEAT[PK.heat][2])||v;base('RESULTADO FINAL · '+s.hn,rot(PK.heat),`${rotV('MELHOR VOLTA DA BATERIA')}  ${f3(bb.d.best)}  ${up(bb.n)}`);
  rect(0,77,CWp,369,'#151011');rect(0,77,34,369,c[0]);rect(34,77,10,369,c[1]);txt('VENCEDOR',76,128,54,YEL,'left',400);txt(up(v.n),72,246,170,'#fff','left',640);txt('#'+d.n,76,372,84,'#a99c9e','left',200);
  rect(740,100,262,150,'#1d1416',14);txt(String(d.of),871,160,104,'#fff','center',230);txt('VOLTAS',871,224,32,YEL,'center',230);
  rect(740,266,262,160,'#1d1416',14);txt(f3(d.best),871,326,82,'#fff','center',240);txt('MELHOR VOLTA',871,392,32,YEL,'center',240);
  txt('TEMPO  '+f3(d.tot),250,376,50,'#e9e2d8','left',440,600)},
 res(s){const o=ordem(),bt=HEAT[PK.heat][2];base('RESULTADO FINAL · '+s.hn,'VOLTAS · MELHOR',`VENCEDOR  ${up(o[0].n)}`,o.length>6?`${s.i+1}–${Math.min(s.i+6,o.length)} DE ${o.length} · ${rot(PK.heat)}`:rot(PK.heat));
  linhas(o.slice(s.i,s.i+6).map((k,j)=>({p:k.d.nc?'NC':s.i+j+1,c:PK.cor(k.n)[0],n:k.n,num:k.d.n,mid:k.d.of+' V',dir:f3(k.d.best),dc:k.d.best===bt?YEL:'#fff'})),86,59)},
 teste(s){const h=HEAT[s.j],L=h[1],ult=HEAT[HEAT.length-1];base('CAMPEONATO DE KART 2027',ehTeste(s.j)?'COMEÇA EM 2027':up(h[0]),`ÚLTIMO VENCEDOR  ${up(ult[1][0].name)}`,`${up(ult[0])} · ${rot(HEAT.length-1)}`);
  rect(0,77,CWp,44,'#1d1416');txt(`${rot(s.j)} · ${up(h[0])}`,22,100,32,YEL,'left',560);txt(ehTeste(s.j)?'ELO DE EXEMPLO · MELHOR VOLTA':'ELO · MELHOR VOLTA',CWp-22,100,26,'#c9bfc0','right',400,600);
  linhas(L.slice(s.i,s.i+6).map((d,j)=>({p:d.nc?'NC':s.i+j+1,c:PK.cor(d.name)[0],n:d.name,num:d.n,elo:eloX(d.name),mid:d.of+' V',dir:f3(d.best),dc:d.best===h[2]?YEL:'#fff'})),123,53.5)},
 voltas(){const ns=Object.keys(BEST).sort((a,b)=>BEST[a]-BEST[b]).slice(0,6),ult=HEAT[HEAT.length-1];base('CAMPEONATO DE KART 2027','LÍDER: A DEFINIR',`ÚLTIMO VENCEDOR  ${up(ult[1][0].name)}`,`${up(ult[0])} · ${rot(HEAT.length-1)}`);
  rect(0,77,CWp,44,'#1d1416');txt('MELHORES VOLTAS'+(ehTeste(0)?' · '+rot(0):''),22,100,32,YEL,'left',560);txt(ehTeste(0)?'ELO DE EXEMPLO':'ELO',CWp-22,100,26,'#c9bfc0','right',400,600);
  linhas(ns.map((n,i)=>({p:i+1,c:PK.cor(n)[0],n,num:NUM[n],elo:eloX(n),dir:f3(BEST[n]),dc:i?'#fff':YEL})),123,53.5)},
 tab(s){const T=dados.t,l=T[0],n=T.length;base('CAMPEONATO DE KART 2027',dados.etapa?up(dados.etapa):'CLASSIFICAÇÃO',dados.venc?`ÚLTIMO VENCEDOR  ${up(dados.venc)}`:'CLASSIFICAÇÃO DO CAMPEONATO',n>6?`${s.i+1}–${Math.min(s.i+5,n)} DE ${n}`:'');
  rect(0,77,CWp,96,'#2a0d10');rect(0,77,12,96,YEL);avatar(l,28,125,80);txt('LÍDER DO CAMPEONATO',126,100,26,YEL,'left',300);txt(up(l.n),124,142,58,'#fff','left',380);
  if(l.elo!=null)eloChip(l.elo,540,125,34);if(l.forca!=null){txt(String(l.forca),820,118,40,'#fff','right',110);txt('RATING',820,152,20,'#c9bfc0','right',110,600)}txt(String(l.pts),CWp-22,118,60,YEL,'right',150);txt('PONTOS',CWp-22,156,20,'#c9bfc0','right',150,600);
  rect(0,173,CWp,24,'#1d1416');txt('PILOTO',114,186,18,'#a99c9e','left',200,600);txt('ELO',540,186,18,'#a99c9e','left',100,600);txt('RATING',820,186,18,'#a99c9e','right',100,600);txt('PONTOS',CWp-22,186,18,'#a99c9e','right',100,600);
  T.slice(s.i,s.i+5).forEach((r,j)=>{const h=49,y=198+j*h;if(j%2===0)rect(0,y,CWp,h,'#151011');posBox(s.i+j+1,16,y,h,false);avatar(r,88,y+h/2,h-10);txt(up(r.n),140,y+h/2+2,h*.74,'#fff','left',380);if(r.elo!=null)eloChip(r.elo,540,y+h/2,h*.56);if(r.forca!=null)txt(String(r.forca),820,y+h/2+2,h*.6,'#d8cfd0','right',110,600);txt(String(r.pts),CWp-22,y+h/2+2,h*.74,'#fff','right',150)})}
};
// leve textura de módulos de LED por cima (dá cara de painel e não de TV)
const ledMask=PK.cvs(8,8,x=>{x.fillStyle='rgba(0,0,0,.16)';x.fillRect(0,0,8,1);x.fillRect(0,0,1,8)});let ledPat=null;
const pinta=s=>{X.setTransform(ESC,0,0,ESC,0,0);X.globalAlpha=1;desenha[s.k](s);ledPat=ledPat||X.createPattern(ledMask,'repeat');X.setTransform(1,0,0,1,0,0);X.fillStyle=ledPat;X.fillRect(0,0,TS.c.width,TS.c.height);TS.t.needsUpdate=true};

// ---------------------------------------------------------------- desenho: cronômetro (7 segmentos)
const SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg','-':'g',' ':''};
const seg7=(x,ch,ox,oy,w,h,on,off)=>{const t=w*.2,g=t*.22,m=oy+h/2,H=(y,a)=>{x.beginPath();x.moveTo(ox+g+t*.5,y);x.lineTo(ox+g+t,y-t/2);x.lineTo(ox+w-g-t,y-t/2);x.lineTo(ox+w-g-t*.5,y);x.lineTo(ox+w-g-t,y+t/2);x.lineTo(ox+g+t,y+t/2);x.closePath();x.fillStyle=a?on:off;x.fill()},
 Vt=(cx,y0,y1,a)=>{x.beginPath();x.moveTo(cx,y0+g);x.lineTo(cx+t/2,y0+g+t/2);x.lineTo(cx+t/2,y1-g-t/2);x.lineTo(cx,y1-g);x.lineTo(cx-t/2,y1-g-t/2);x.lineTo(cx-t/2,y0+g+t/2);x.closePath();x.fillStyle=a?on:off;x.fill()},s=SEG[ch]||'';
 H(oy+t/2,s.includes('a'));H(m,s.includes('g'));H(oy+h-t/2,s.includes('d'));Vt(ox+t/2,oy+t/2,m,s.includes('f'));Vt(ox+w-t/2,oy+t/2,m,s.includes('b'));Vt(ox+t/2,m,oy+h-t/2,s.includes('e'));Vt(ox+w-t/2,m,oy+h-t/2,s.includes('c'))};
const segStr=(x,str,xr,oy,w,h,on,off)=>{const gap=w*.24,pw=w*.34;let tw=0;for(const c of str)tw+=(c===':'||c==='.'?pw:w)+gap;let ox=xr-tw+gap;
 for(const c of str){if(c==='.'||c===':'){x.fillStyle=on;const r=w*.11;if(c==='.'){x.beginPath();x.arc(ox+pw/2,oy+h-r,r,0,7);x.fill()}else{x.beginPath();x.arc(ox+pw/2,oy+h*.3,r,0,7);x.arc(ox+pw/2,oy+h*.7,r,0,7);x.fill()}ox+=pw+gap}else{seg7(x,c,ox,oy,w,h,on,off);ox+=w+gap}}};
const crono=(num,rot,tempo)=>{const x=CS.x;x.fillStyle='#050404';x.fillRect(0,0,512,256);x.fillStyle='#0e0b0a';x.fillRect(8,8,496,240);
 x.font=`800 34px ${FONT}`;x.textBaseline='middle';x.textAlign='left';x.fillStyle='#ff2a1f';x.fillText('KART',22,46);segStr(x,num,196,20,30,52,'#ff2a1f','#2a0907');
 x.textAlign='right';x.fillStyle='#ffb000';x.fillText(rot,492,46,270);x.fillStyle='#3a2a10';x.fillRect(20,84,472,3);
 segStr(x,tempo,494,102,58,134,'#ffb000','#241703');CS.t.needsUpdate=true};
const fmt7=(s,dec)=>{const a=Math.floor(s/60),b=(s%60).toFixed(dec);return a?a+':'+b.padStart(dec+3,'0'):b.padStart(dec+3,' ')};
const cronoEstado=()=>{const k=PK.ks.find(q=>q.n===PK.foc)||PK.ks[0];if(!k)return['  ','SEM KART','--.---'];
 if(PK.mode==='replay'&&k.d){const d=k.d,n=Math.min(Math.floor(k.s+1e-9),d.laps),nn=String(d.n).padStart(2,' ');if(PK.t<0||n<1)return[nn,'ÚLTIMA VOLTA','--.---'];return[nn,'ÚLTIMA VOLTA',fmt7(n===d.bl?d.best:d.oth,3)]}
 const nn=String(NUM[k.n]??'').padStart(2,' ');return[nn,'VOLTA ATUAL',fmt7(Math.max(0,Math.min(PK.t,k.lt)),1)]};

// ---------------------------------------------------------------- laço
let nd=0,nc=0,rel=0,ult=-1e9,chave='',cch='',cult=-1e9,idx=0;
// só trabalha com a tela no campo de visão, de frente e perto o bastante para se ler alguma coisa (sem alocar por quadro)
const mPV=new T3.Matrix4(),fru=new T3.Frustum(),esfera=(M,y,r)=>new T3.Sphere(V(0,y,0).applyMatrix4(M),r),eT=esfera(MT,TY,4),eC=esfera(MC,CY,1.2),frT=V(0,0,1).transformDirection(MT),frC=V(0,0,1).transformDirection(MC);
const ve=(e,f,longe)=>{const p=PK.C.position,x=p.x-e.center.x,y=p.y-e.center.y,z=p.z-e.center.z;return x*f.x+y*f.y+z*f.z>0&&x*x+y*y+z*z<longe*longe&&fru.intersectsSphere(e)};
const quadro=dt=>{rel+=dt||0;const agora=performance.now(),qc=agora-cult>(PK.qual.n>1?95:190)||!cch,qt=agora-ult>480||suja;if(!qc&&!qt)return;
 PK.C.updateMatrixWorld();fru.setFromProjectionMatrix(mPV.multiplyMatrices(PK.C.projectionMatrix,PK.C.matrixWorldInverse));
 // cronômetro: 5 (Baixa e Média) ou 10 vezes por segundo, só se mudou
 if(qc&&(!cch||ve(eC,frC,60))){cult=agora;const e=cronoEstado(),c=e.join('|');if(c!==cch){cch=c;nc++;crono(...e)}}
 // telão: troca de tela a cada 8 s; redesenha no máximo 2 vezes por segundo, só se o conteúdo mudou
 if(!qt||chave&&!ve(eT,frT,130))return;ult=agora;
 const L=telas();idx=fixa!=null?((fixa%L.length)+L.length)%L.length:Math.floor(rel/8)%L.length;const s=L[idx];
 let c=s.k+'|'+(s.i||0)+'|'+(s.j||0)+'|'+PK.mode+'|'+PK.heat+'|'+rotV('')+'|';
 if(s.k==='grid')c+=Math.ceil(-PK.t);else if(s.k==='cls'){const o=ordem(),ld=o[0];c+=PK.foc+o.map(k=>k.n+(k.fim?'f':((ld.s-k.s)*k.d.oth).toFixed(1))).join(',')+Math.floor(ld.s)}
 if(suja||c!==chave){chave=c;ult=agora;suja=false;nd++;pinta(s)}};
PK.HOOK.frame.push(quadro);PK.qual.aoMudar.push(()=>{if(tamanho())suja=true});PK.HOOK.setup.push(()=>{suja=true;cch=''});if(PK.HOOK.dados)PK.HOOK.dados.push(()=>{suja=true;cch=''});
try{Object.defineProperty(PK,'telaoDados',{configurable:true,get:()=>dados&&dados.src,set:v=>{dados=norm(v);if(dados)dados.src=v;suja=true}})}catch(e){}
// o recado do prêmio chega na mesma mensagem dos outros dados do app (mesma conferência de origem da página)
addEventListener('message',e=>{const m=e.data;if(window.parent===window||e.source!==window.parent||!m||m.tipo!=='kart:dados'||!('premios'in m))return;
 if(e.origin!==location.origin&&!(location.protocol==='file:'&&(e.origin==='null'||e.origin==='file://')))return;
 const v=limpaP(m.premios&&m.premios.volta);if(v!==premioV){premioV=v;suja=true;PK.redraw()}});
PK.telao={grupo:G,get premioVolta(){return rotV('')},set premioVolta(v){premioV=limpaP(v);suja=true;PK.redraw()},tela:n=>{fixa=n;suja=true;PK.redraw()},atualiza:()=>{const s=dados&&dados.src;dados=norm(s);if(dados)dados.src=s;suja=true;PK.redraw()},get telas(){return telas().map(s=>s.k)},get desenhos(){return[nd,nc]},
 pos:{telao:{x:+tp.x.toFixed(1),z:+tp.z.toFixed(1),giro:+tRy.toFixed(3),tela:[TW,TH],centroY:TY},cronometro:{x:+cp[0].toFixed(1),z:+cp[1].toFixed(1),giro:+cRy.toFixed(3),mostrador:[CW,CH],centroY:CY,ponto:ci}}};
if(document.fonts&&document.fonts.load)Promise.all([document.fonts.load(`800 40px ${FONT}`),document.fonts.load(`600 40px ${FONT}`)]).then(()=>{suja=true;cch='';PK.redraw()},()=>{});
quadro(0);PK.refresh();
})();
