// corrida: diretor de TV (PK.dir), sequências (PK.seq) e Ritmo Auto. Dono: `corrida`.
// O diretor é um ROTEIRO calculado uma vez por bateria, em tempo de TELA: tomadas da linha principal {t0,t1 (corrida), tela0,tela1, cam, alvo, b, tipo, motivo} + replays inseridos em pontos fixos.
// Por quadro só se lê a tomada do instante e se põe a câmera. Arrastar a linha do tempo cai sempre na linha principal, nunca num replay: mesmo instante, mesma tomada.
// Regras (contra corte nervoso): tomada de 4 s ou mais na TV, 5 na cola, 6 na aérea, 12 no máximo; entra 4 s antes do lance e fica 3 s depois; nada de corte no meio do lance; no máximo 14 cortes por minuto;
// acima de 1× só aérea ou na cola; replay a 0,35× no máximo um a cada 40 s de tela, nunca na primeira volta nem com ritmo acelerado à mão; bandeirada a 0,3×; todo piloto aparece.
(()=>{'use strict';const P=window.PK,D=P.DIN,LEN=P.LEN,H=.1,LENTO=.35,BAND=.3,RAPIDO=4,cl=P.cl;
 const MIN={tv:4,cola:5,cabine:4,aerea:6},MAXT=12;
 // o que cada câmera de beira de pista não enxerga (boxes, totens, placas, árvores), em índices do traçado: conta feita fora daqui, com raios contra as malhas de verdade (lab/tapa.py --grava)
 const CEGO=[[[41,42],[49,50],[66,142],[195,255],[271,289],[295,297],[359,359],[367,367],[373,373],[381,383],[392,398],[408,411],[420,425],[433,433],[441,441],[446,446]],[[35,35],[40,40],[90,139],[191,192],[196,218],[286,290],[294,295],[302,305],[406,431]],[[0,67],[75,75],[201,201],[212,213],[233,233],[248,248],[258,297],[307,307],[313,313],[319,326],[330,336],[339,339],[344,344],[348,350],[397,449]],[[0,18],[193,193],[199,200],[217,218],[227,229],[390,405],[422,449]],[[70,81],[107,107],[235,247]],[[0,38],[49,81],[145,145],[157,157],[176,177],[186,187],[193,203],[270,328],[426,449]],[[0,0],[29,29],[97,124],[308,308],[334,334],[341,342],[423,423],[426,431],[436,436],[443,443]],[[10,10],[36,36],[60,64],[71,102],[116,119],[122,123],[224,240],[245,255],[374,379],[385,385],[410,410],[442,443]],[[0,13],[18,18],[32,38],[52,52],[295,304],[383,383],[387,387],[400,414],[417,417],[443,449]],[[0,2],[122,137],[336,344],[353,353],[411,411],[415,415],[436,449]],[[19,24],[32,34],[51,53],[61,67],[70,150],[226,256],[265,267],[270,286],[290,290],[338,338],[360,362]]];
 const cega=(c,x)=>{const n=P.N,i=((Math.round(x/P.DS)%n)+n)%n,L=CEGO[c];if(L)for(const f of L)if(i>=f[0]-1&&i<=f[1]+1)return true;return false};
 // ================= roteiro =================
 // op = {alvo: nome seguido ou null, rit: 'auto' ou número, eu: nome de quem vê}
 const fazRoteiro=function*(h,op={}){const ht=P.HEAT[h],B=D.bateria(h),K=B.K,n=K.length,M=P.momentos(h),id={};K.forEach((k,i)=>id[k.d.name]=i);
  const rit=op.rit==null?'auto':op.rit,auto=rit==='auto',alvo=op.alvo!=null&&id[op.alvo]!=null?id[op.alvo]:-1,eu=op.eu!=null&&id[op.eu]!=null?id[op.eu]:-1,h0=alvo>=0?alvo:0;
  const Tf=K[h0].d.fin,fim=Math.max(...K.map(k=>k.d.fin))+2,NT=Math.ceil(fim/H)+1,rm=auto?1:rit,lento=auto||rit<=1;
  const xe=(a,t)=>{const i=cl(t/H,0,K[a].x.length-1.001),j=i|0;return K[a].x[j]+(K[a].x[j+1]-K[a].x[j])*(i-j)};
  const onde=(a,t)=>P.ptAt(xe(a,t),0); // ponto no eixo da pista: basta para escolher câmera
  const andando=(a,t)=>t<K[a].d.fin-.5,ordem=t=>K.map((k,i)=>i).filter(i=>andando(i,t)).sort((a,b)=>xe(b,t)-xe(a,t)||a-b);
  // ---------- 1. lances que pedem 1× e câmera própria ----------
  const I0=7,I1=Math.max(I0,Tf-4-(rm>1.2?(rm>=8?6.2:5.2)*rm:8)),blocos=[],perd=[];
  const lances=M.filter(m=>/ultra|lider|lado|erro/.test(m.tipo)&&m.t>I0&&m.t<I1).map(m=>{const a=id[m.a],b=m.b==null?-1:id[m.b],pass=m.tipo==='ultrapassagem'||m.tipo==='lider',meu=(alvo>=0&&(a===alvo||b===alvo))||(eu>=0&&(a===eu||b===eu));
   return{m,a,b,pass,meu,obr:pass&&(m.pos<=5||meu),t:m.t,j:pass?[m.t-4,m.t+3]:m.tipo==='erro'?[m.t-2,m.t+3.5]:[Math.max(m.t0-2.5,m.t-6),Math.min(m.t1+1.5,m.t+5)],nu:pass?[m.t-1.6,m.t+1.6]:m.tipo==='erro'?[m.t-.8,m.t+2]:[m.t-1.5,m.t+1.5],v:(meu?40:0)+m.peso+(pass?Math.max(0,6-m.pos)*2:0)}}).filter(l=>alvo<0||l.meu);
  const mn=rm>1.2?(rm>=8?6.2:5.2)*rm:4.5,MX=MAXT*rm;if(rm>1.2)for(const l of lances)l.j=[l.t-mn*.58,l.t+mn*.45]; // acelerado à mão: as durações continuam valendo em segundos de tela
  // quanto da corrida pode ficar em 1×: o resto passa a 4×
  const verba=auto?Math.max(110,Math.min(230,.22*Tf)):1e9;let gasto=0;
  const poe=l=>{let[a,b]=l.j;a=Math.max(a,I0);b=Math.min(b,I1);for(const q of blocos){if(q.t1<=a||q.t0>=b)continue;
     if((q.a===l.a&&q.b===l.b||q.a===l.b&&q.b===l.a)&&Math.max(q.t1,b)-Math.min(q.t0,a)<=MX-.5&&!blocos.some(z=>z!==q&&z.t0<Math.max(q.t1,b)&&z.t1>Math.min(q.t0,a))){const v=(Math.max(q.t1,b)-Math.min(q.t0,a))-(q.t1-q.t0);q.t0=Math.min(q.t0,a);q.t1=Math.max(q.t1,b);q.l.push(l);gasto+=v;return true}
     if(q.t0<=l.t)a=Math.max(a,q.t1);else b=Math.min(b,q.t0)}
   if(b-a<mn||a>l.nu[0]||b<l.nu[1])return false;blocos.push({t0:a,t1:b,a:l.a,b:l.b,l:[l]});gasto+=b-a;return true};
  lances.sort((p,q)=>(q.obr-p.obr)||q.v-p.v||p.t-q.t);
  // os obrigatórios entram todos; os outros, espalhados: um por fatia da corrida até acabar a verba
  for(const l of lances)if(l.obr&&!poe(l))perd.push(l);
  for(const l of lances)if(!l.obr&&(alvo>=0||gasto<verba)){const perto=blocos.some(q=>l.t>q.t0-(l.v>=35?6:20)&&l.t<q.t1+(l.v>=35?6:20));if(l.v>=35||!perto)poe(l)}
  blocos.sort((p,q)=>p.t0-q.t0);
  yield;
  // ---------- 2. ritmo de cada décimo de segundo ----------
  const alv=new Float64Array(NT).fill(rm),um=(a,b,v)=>{for(let i=Math.max(0,Math.round(a/H));i<Math.min(NT,Math.round(b/H));i++)alv[i]=v};
  // chegadas dos outros, depois do vencedor
  const cheg=[];if(rm>1.2)cheg.push({t0:Tf+10,t1:fim});else for(const f of K.map(k=>k.d.fin).filter(f=>f>Tf+9).sort((a,b)=>a-b)){const u=cheg[cheg.length-1];if(u&&f-u.t1<4)u.t1=f+1.5;else cheg.push({t0:Math.max(Tf+10,f-4.5),t1:f+1.5})}
  if(auto){let p=12;const vao=(a,b)=>{if(b-a>=19)um(a,b,RAPIDO)};for(const q of blocos){vao(p,q.t0);p=Math.max(p,q.t1)}vao(p,I1);p=Tf+10;for(const c of cheg){vao(p,c.t0);p=c.t1}vao(p,fim-2);um(Tf+4.4,Tf+10,alvo<0||h0===0?1.6:1)}
  if(lento)um(Tf-1.2,Tf+.7,BAND);
  // rampa: ~0,5 s de tela entre dois ritmos, sempre dentro do trecho mais rápido (o lance inteiro fica no ritmo dele)
  const R=Float64Array.from(alv);{const g=1+.115;for(let i=1;i<NT;i++)R[i]=Math.min(alv[i],Math.max(R[i-1],.3)*g);let u=alv[NT-1];for(let i=NT-2;i>=0;i--){u=Math.min(alv[i],Math.max(u,.3)*g);R[i]=Math.min(R[i],u)}}
  const TL=new Float64Array(NT+1);for(let i=0;i<NT;i++)TL[i+1]=TL[i]+H/R[i];
  const tela=t=>{if(t<=0)return t;const i=Math.min(NT-1,t/H|0);return TL[i]+(TL[i+1]-TL[i])*(t/H-i)},corr=s=>{if(s<=0)return s;let a=0,b=NT;while(b-a>1){const c=a+b>>1;TL[c]<=s?a=c:b=c}return(a+(s-TL[a])/(TL[b]-TL[a]))*H};
  const rap=(a,b)=>{for(let i=Math.max(0,a/H|0);i<=Math.min(NT-1,b/H|0);i++)if(R[i]>1.2)return true;return false};
  // ---------- 3. tomadas ----------
  const S=[],tom=(t0,t1,cam,a,b,tipo,motivo,x)=>{const s={t0,t1,cam,a,b:b==null?-1:b,tipo,motivo,tv:-1,...x};S.push(s);return s};
  tom(-5,2.5,'largada',0,-1,'largada','Largada',{fixo:1});tom(2.5,I0,'curva1',0,-1,'largada','Largada',{fixo:1});
  // câmera de beira de pista para um trecho: a que fica mais perto do assunto o tempo todo, com peso no lance
  const fixaTV=(s,tl,evita,so=-1)=>{let mj=-1,mc=1e9;const pt=[],np=Math.max(8,Math.min(40,Math.ceil((s.t1-s.t0)/.3))),ps=(s.t1-s.t0)/np;for(let j=0;j<=np;j++){const t=s.t0+j*ps,o=onde(s.a,t);pt.push([t,o[0],o[1],xe(s.a,t),s.b>=0?xe(s.b,t):null])}for(let c=0;c<P.TVC.length;c++){if(so>=0&&c!==so)continue;const e=P.TVC[c].p;let q=0,w=0,mx=0,cg=0,cn=0;for(const[t,ox,oz,xa,xb]of pt){const d=Math.sqrt((ox-e[0])*(ox-e[0])+(oz-e[2])*(oz-e[2])),p=tl!=null&&Math.abs(t-tl)<1.6?3:1;q+=p*(d>55?d*1.35-19:d);if(d>95||cega(c,xa)||xb!=null&&p>1&&cega(c,xb)){cg++;if(p>1)cn++}w+=p;mx=Math.max(mx,d)}q=q/w+mx*.25+(c===evita?30:0)+(cg?25+130*cg/pt.length:0)+(cn?90:0);if(q<mc){mc=q;mj=c;s.dm=mx;s.cego=cg;s.cegoN=cn}}s.tv=mj;return mc};
  let ultCab=-99,ultTV=-1;const visto=new Map(),telaDe=s=>tela(s.t1)-tela(s.t0);
  const gapS=(a,b,t)=>Math.abs(xe(a,t)-xe(b,t))/17;
  const camera=(s,ev)=>{const r=rap(s.t0+.3,s.t1-.3),d=telaDe(s),ant=S[S.length-2];let c;
   if(rm>=8)c='aerea';else if(r)c=d>=MIN.aerea&&(s.b<0||!(ant&&ant.cam==='aerea'))&&!(ant&&ant.cam==='aerea'&&ant.a===s.a)?'aerea':'cola';
   else if(ev){c='tv';const q=fixaTV(s,ev.t,ant&&ant.cam==='tv'&&ant.a===s.a?ant.tv:-1);if((q>85||ev.m.tipo==='lado'&&ev.t%3<1&&d>=5)&&d>=5||s.cegoN||s.cego>2)c='cola'}
   else{c='tv';const g=s.b>=0?gapS(s.a,s.b,(s.t0+s.t1)/2):9;fixaTV(s,null,ant&&ant.cam==='tv'?ant.tv:-1);
    if(ant&&ant.cam==='tv'&&d>=MIN.cola){c=s.b<0&&d>=MIN.aerea&&!S.slice(-4).some(z=>z.cam==='aerea')?'aerea':d<=6.5&&tela(s.t0)-ultCab>30&&g<1.5?'cabine':'cola'}else if((s.dm>75||s.cego>2)&&d>=MIN.cola)c='cola'}
   if(ant&&ant.cam===c&&ant.a===s.a&&!r&&c!=='tv')c=c==='cola'?'tv':'cola';
   if(c==='cola'&&s.b>=0&&xe(s.b,s.t0)<xe(s.a,s.t0)&&s.tipo!=='erro'){const x=s.a;s.a=s.b;s.b=x} // na cola: a câmera vai com quem persegue
   if(c==='cabine')ultCab=tela(s.t0);if(c!=='tv')s.tv=-1;s.cam=c;for(const q of[s.a,s.b])if(q>=0)visto.set(q,tela(s.t1))};
  // assunto de um trecho sem lance: a melhor briga do momento
  const hist=[];const assunto=(t0,t1)=>{if(alvo>=0&&andando(alvo,t0)){const o=ordem((t0+t1)/2),i=o.indexOf(alvo),f=o[i-1],r=o[i+1],t=(t0+t1)/2;let b=-1;if(f!=null&&gapS(alvo,f,t)<1.6)b=f;if(r!=null&&gapS(alvo,r,t)<(b>=0?gapS(alvo,b,t):1.6))b=r;return[alvo,b]}
   const t=(t0+t1)/2,o=ordem(t),s0=tela(t0);if(!o.length)return[0,-1];let mj=null,mv=-1e9;const u=hist[hist.length-1];
   const nota=(a,b,i)=>{const g=b<0?9:gapS(a,b,t);let v=40*cl(1-g/.8,0,1)+(i===0?(g<2?12:3):i<3?8:Math.max(0,6-i));if(a===eu||b===eu)v+=15;for(const q of[a,b])if(q>=0){const f=s0-(visto.has(q)?visto.get(q):-30);v+=(b<0||q===a?1:.5)*cl((f-60)/10,0,15)}
     let oc=0;for(const z of hist)if(z.k===a*20+b||z.k===b*20+a){const e=z.s1>s0-40?Math.min(z.s1,s0)-Math.max(z.s0,s0-40):0;oc+=e;if(z!==u&&s0-z.s1<8)v-=12}if(oc>20)v-=14;if(u&&(u.k===a*20+b||u.k===b*20+a))v+=oc>12?0:15;return v};
   for(let i=0;i<o.length;i++){if(i+1<o.length&&gapS(o[i],o[i+1],t)<2){const v=nota(o[i],o[i+1],i);if(v>mv){mv=v;mj=[o[i],o[i+1]]}}else{const v=nota(o[i],-1,i);if(v>mv){mv=v;mj=[o[i],-1]}}}return mj};
  const reg=s=>hist.push({k:s.a*20+s.b,s0:tela(s.t0),s1:tela(s.t1)});
  const enche=(a,b,ult)=>{const s1=tela(b);let s0=tela(a),d=s1-s0;if(d<=.05)return;const r=rap(a+.3,b-.3),mi=r?rm>=8?6:5.1:4.6;
   if(d<mi){const p=S[S.length-1];if(p&&!p.fixo&&telaDe(p)+d<=MAXT+1&&!(r&&p.cam==='tv')){p.t1=b;if(p.cam==='tv')fixaTV(p,p.ev?p.ev.t:null,-1);return}if(d<3&&p){p.t1=b;return}const fa=mi-d,mp=p&&(MIN[p.cam]||4);if(p&&!p.fixo&&telaDe(p)-fa>=mp&&!(p.ev&&tela(p.t1)-fa<tela(Math.min(p.t1,p.ev.nu[1])))){a=corr(s0-fa);p.t1=a;s0=tela(a);d=s1-s0}else if(p&&!p.fixo&&!(r&&p.cam==='tv')&&telaDe(p)+d<=MAXT+2){p.t1=b;return}}
   const nq=Math.max(1,Math.min(Math.floor(d/mi)||1,Math.round(d/(r?rm>1?9:7.5:6.6))));for(let q=0;q<nq;q++){const t0=q?corr(s0+d*q/nq):a,t1=q===nq-1?b:corr(s0+d*(q+1)/nq),[x,y]=assunto(t0,t1),s=tom(t0,t1,'tv',x,y,'corrida',y>=0?'Briga':alvo>=0?'Seguindo':'Na pista');camera(s,null);reg(s)}};
  let p=I0;yield;for(const q of blocos){yield;let e=q.l.slice().sort((x,y)=>y.v-x.v)[0];
   if(q.t0-p>.01){const d=tela(q.t0)-tela(p),S0=S.length;if(d<4.6&&q.t1-p<=MX){q.t0=p}else enche(p,q.t0)}
   const s=tom(q.t0,q.t1,'tv',q.a,q.b,e.pass?'ultrapassagem':e.m.tipo,e.m.texto,{ev:e,lances:q.l.map(l=>l.m)});if(alvo>=0&&s.b===alvo){s.b=s.a;s.a=alvo}camera(s,e);reg(s);p=q.t1}
  enche(p,I1);
  // chegada: já com o líder (ou com a briga pela vitória); linha a 0,3×; acompanha quem venceu; os outros chegando
  {const o=ordem(Tf-8),i=o.indexOf(h0),v=[o[i-1],o[i+1]].filter(x=>x!=null&&K[x].d.laps===K[h0].d.laps&&gapS(x,h0,Tf-8)<1)[0],s=tom(I1,Tf-4,'tv',h0,v==null?-1:v,'chegada','Chegando',{});const c=S[S.length-2];if(rm>1.2)s.cam=rm>=8?'aerea':'cola';else if(!(c&&c.cam==='cola'&&c.a===h0)&&tela(Tf-4)-tela(I1)>=5)s.cam='cola';else fixaTV(s,null,c?c.tv:-1);
   const jt=K.findIndex((k,q)=>q!==h0&&Math.abs(k.d.fin-Tf)<.5&&k.d.laps===K[h0].d.laps);tom(Tf-4,Tf+.7,'linha',h0,jt,'chegada','Bandeirada',{fixo:1});tom(Tf+.7,Math.min(fim-1.2,Tf+4.7),'vencedor',h0,-1,'chegada',h0===0?'Vencedor':'Chegou',{fixo:1});
   if(fim-1.2>Tf+4.7){let q=Tf+4.7;const ate=Math.min(fim,Tf+10);tom(q,ate,'chegando',h0,-1,'chegada','Chegando',{fixo:1});q=ate;for(const c of cheg){if(tela(c.t0)-tela(q)>5.2)enche(q,c.t0);else if(c.t0>q)S[S.length-1].t1=c.t0;tom(Math.max(q,c.t0),c.t1,'chegando',h0,-1,'chegada','Chegando',{fixo:1});q=c.t1}S[S.length-1].t1=fim}else S[S.length-1].t1=fim}
  yield;
  // ---------- 4. todos aparecem ----------
  if(alvo<0)for(let a=0;a<n;a++){const conta=x=>S.filter(s=>!s.fixo&&(s.a===x||s.b===x)).length;if(conta(a))continue;const c=S.filter(s=>s.tipo==='corrida'&&telaDe(s)>=5&&andando(a,s.t1)&&[s.a,s.b].every(q=>q<0||conta(q)>1)).sort((x,y)=>(rap(x.t0+.3,x.t1-.3)-rap(y.t0+.3,y.t1-.3))||x.t0-y.t0)[0];if(c){c.a=a;c.b=-1;c.motivo='Na pista';if(c.cam==='tv')fixaTV(c,null,-1);if(c.cam==='cabine')c.cam='cola'}}
  if(alvo<0)for(let a=0;a<n;a++){if(S.some(s=>!s.fixo&&(s.a===a||s.b===a)))continue;const tem=x=>S.filter(s=>!s.fixo&&(s.a===x||s.b===x)).length,c=S.filter(s=>s.ev&&!s.ev.obr&&andando(a,s.t1)&&[s.a,s.b].every(q=>q<0||tem(q)>1))[0];if(c){c.a=a;c.b=-1;c.ev=null;c.lances=null;c.tipo='corrida';c.motivo='Na pista';if(c.cam==='tv')fixaTV(c,null,-1)}} // corrida curta com muita gente: cede um lance menor
  // duas tomadas seguidas iguais são uma só
  for(let i=S.length-1;i>0;i--){const a=S[i-1],b=S[i];if(!a.fixo&&!b.fixo&&a.cam===b.cam&&a.a===b.a&&a.tv===b.tv){if(telaDe(a)+telaDe(b)<=MAXT+.5||rm>=8){a.t1=b.t1;if(b.ev&&!a.ev){a.ev=b.ev;a.tipo=b.tipo;a.motivo=b.motivo;a.lances=b.lances}else if(b.lances)a.lances=[...(a.lances||[]),...b.lances];S.splice(i,1)}else if(b.cam==='cola')b.cam='aerea';else if(b.cam==='aerea')b.cam='cola';else if(b.cam==='tv'){fixaTV(b,b.ev?b.ev.t:null,a.tv);if(b.tv===a.tv){b.cam='cola';b.tv=-1}}}}
  // nenhuma tomada de beira de pista fica atrás de parede no lance: refeitas as emendas acima, quem ainda não tem vista limpa vai na cola (ou do alto, se já vinha da cola com o mesmo piloto)
  for(let i=1;i<S.length;i++){const s=S[i],v=S[i-1],q=S[i+1];if(s.fixo||s.cam!=='tv'&&(rm>=8||v.fixo||v.cam!==s.cam||v.a!==s.a))continue;const tl=s.ev?s.ev.t:null,limpa=()=>s.cam==='tv'&&!s.cegoN&&s.cego<=2;if(s.cam==='tv'){fixaTV(s,tl,-1,s.tv);if(limpa())continue;fixaTV(s,tl,v.cam==='tv'?v.tv:-1)}if(limpa()&&![v,q].some(z=>z&&z.cam==='tv'&&z.tv===s.tv&&z.a===s.a))continue;const viz=(c,a)=>[v,q].some(z=>z&&z.cam===c&&z.a===a),tr=s.b>=0&&xe(s.b,s.t0)<xe(s.a,s.t0)&&s.tipo!=='erro'?[s.b,s.a]:[s.a,s.b],op=[['cola',tr[0],tr[1]],['aerea',s.a,s.b],['aerea',tr[0],tr[1]],['cola',tr[1],tr[0]],['aerea',tr[1],tr[0]],...(rap(s.t0,s.t1)?[]:[['cabine',tr[0],tr[1]]])].find(z=>z[1]>=0&&!viz(z[0],z[1]));if(op){s.cam=op[0];s.a=op[1];s.b=op[2];s.tv=-1}}
  // ---------- 5. replays em câmera lenta ----------
  const Z=[];let ex=0;{let ult=-99;const v2=K[0].d.pl?K[0].d.pl.C[1]:60;if(lento)for(const s of S){const e=s.ev,f=e&&e.pass&&e.t>v2&&(e.m.peso>=50||e.meu)?e:null;let c=f;const pd=perd.filter(l=>!l.ok&&l.t<s.t1-3&&l.t>s.t1-220&&s.t1>v2+4)[0];if(!c&&!pd)continue;if(!c)c=pd;
     const at=tela(s.t1)+ex;if(at-ult<40||s.t1>Tf-14||s.t1<c.t+2.4)continue;if(pd&&!s.fixo&&c!==pd&&!lances.some(l=>l===pd&&0)){c=pd}
     const viuTV=c===e&&s.cam==='tv',r={em:s.t1,a0:c.t-2,a1:c.t+.3,ritmo:LENTO,cam:viuTV?'cola':'tv',a:viuTV?(xe(c.a,c.t-2)<xe(c.b,c.t-2)?c.a:c.b):c.a,b:-1,tipo:'replay',motivo:c.m.texto,m:c.m,tv:-1,t0:c.t-2,t1:c.t+.3};r.b=r.a===c.a?c.b:c.a;if(r.cam==='tv'){fixaTV(r,c.t,s.tv);if(r.cegoN||r.cego>2){r.cam=s.cam==='aerea'?'cola':'aerea';r.tv=-1}}r.tela0=at;r.dur=(r.a1-r.a0)/LENTO;r.tela1=at+r.dur;c.ok=1;ex+=r.dur;ult=r.tela1;Z.push(r)}}
  // tempo de tela de cada tomada, com os replays no meio
  {let e=0,z=0;for(const s of S){while(z<Z.length&&Z[z].em<=s.t0+1e-6){e+=Z[z].dur;z++}s.tela0=tela(s.t0)+e;s.tela1=tela(s.t1)+e;s.ritmo=R[Math.max(0,Math.min(NT-1,((s.t0+s.t1)/2)/H|0))]}}
  return{h,B,K,S,Z,R,NT,Tf,lentoFim:lento,fim,h0,alvo,rit,tela,corr,dur:tela(fim)+ex+5,lances,perd,nome:i=>i<0?null:K[i].d.name}};
 const roteiro=(h,op)=>{const g=fazRoteiro(h,op);let r;while(!(r=g.next()).done);return r.value};P.roteiro=roteiro;
 // ================= no ar =================
 const DIR=P.dir,HK=P.HOOK,T3=P.T3;if(!DIR||!HK.seq||!('tempo'in HK)&&HK.tempo===undefined||!T3)return; // núcleo antigo: só o roteiro
 const V=(x,y,z)=>new T3.Vector3(x,y,z),E={ab:0,abD:0,abF:false,z:null,zs:0,feitos:-1,cong:0,congOk:false,i:-1,rz:null,R:null,ch:'',g:null,res:null,ri:0,seq:'',corte:false,toque:false,t:0,larg:0},guarda=new Map();
 // roteiro da bateria aberta: pronto na hora se já calculado; senão anda em fatias de ~2 ms por quadro (a largada tem câmera fixa e dá o tempo) e fecha de uma vez só se alguém arrastar o tempo
 const rito=()=>{const r=P.ritmoEsc;return r==='auto'||r==null?'auto':r};
 const pega=(ja)=>{const h=P.heat;if(P.mode!=='replay'||!D.pronta(h)||!P.HEAT[h]||P.HEAT[h][3].vazia)return null;const B=D.bateria(h),alvo=DIR.modo==='segue'?DIR.alvoSegue:null,ch=h+'|'+rito()+'|'+(alvo||'')+'|'+(P.eu||'');
  if(E.ch===ch&&E.R&&E.R.B===B)return E.R;const g=guarda.get(ch);if(g&&g.B===B){E.ch=ch;E.R=g;E.i=-1;return g}
  if(E.gch!==ch||E.gB!==B){E.gch=ch;E.gB=B;E.g=fazRoteiro(h,{rit:rito(),alvo,eu:P.eu})}
  const c=performance.now();for(;;){const r=E.g.next();if(r.done){if(guarda.size>5)guarda.clear();guarda.set(ch,r.value);E.ch=ch;E.R=r.value;E.i=-1;E.g=null;E.gch='';return r.value}if(!ja&&performance.now()-c>2)return null}};
 const acha=(R,t)=>{const S=R.S;let a=0,b=S.length;while(b-a>1){const c=a+b>>1;S[c].t0<=t+1e-6?a=c:b=c}return a};
 // ---------- relógio ----------
 // ritmo Auto sem diretor no ar (câmera escolhida à mão): o mesmo desenho de 1× nos lances e 4× no resto, sem câmera lenta
 const ritmoEm=(R,t)=>t<0?1:R.R[Math.min(R.NT-1,t/H|0)];
 HK.ritmo=t=>{const R=pega(false);return R&&R.rit==='auto'?Math.max(1,ritmoEm(R,t)):t<12?1:2};
 const seq=s=>{if(P.seq!==s)P.setSeq(s)};
 const saiZ=()=>{E.z=null;DIR.lento=false};
 HK.tempo=(dt,s)=>{if(!DIR.ligado||P.mode!=='replay')return false;
  if(s.fora&&E.ab>0&&s.t>-4.99)E.ab=0;
  if(E.ab>0){if(!s.play)return false;E.ab-=dt;if(E.ab>0){pega(false);s.t=-5;s.ritmo=1;return true}s.t-=E.ab+dt;E.ab=0;seq('largada')}
  const R=pega(s.t>I_LARG);if(!R)return false;if(s.fora){if(E.res&&!E.resNovo)E.res=null;E.resNovo=false;saiZ();E.cong=0;E.congOk=s.t>R.Tf-.02;E.zf=zDepois(R,s.t)}if(!s.play)return false;
  if(E.res){const q=E.res[E.ri];if(!q){E.res=null}else if(s.t>=q[1]){E.ri++;const p=E.res[E.ri];if(p){s.t=p[0];s.ritmo=1;s.salto=true;E.congOk=false;return true}E.res=null}}
  if(E.z){E.zs+=dt;const z=E.z;if(E.zs>=z.dur){const so=E.zs-z.dur;saiZ();s.t=R.corr(R.tela(z.em)+so);s.ritmo=Math.max(.3,ritmoEm(R,z.em));s.salto=true;return true}s.t=z.a0+E.zs*z.ritmo;s.ritmo=z.ritmo;return true}
  if(E.cong>0){E.cong-=dt;if(E.cong>0){s.t=R.Tf;s.ritmo=.05;return true}dt=-E.cong;E.cong=0}
  // anda no roteiro: integra o ritmo de cada décimo (o mesmo resultado a 30 ou a 144 quadros por segundo)
  let t=s.t;if(t<0){t+=dt;if(t>0)t=R.corr(t)}else t=R.corr(R.tela(t)+dt);
  if(R.lentoFim&&!E.congOk&&s.t<R.Tf&&t>=R.Tf){E.congOk=true;E.cong=.4-(R.tela(t)-R.tela(R.Tf));t=R.Tf}
  if(!E.res&&!E.toque&&E.zf<R.Z.length&&t>=R.Z[E.zf].em){const z=R.Z[E.zf++];E.z=z;E.zs=Math.max(0,R.tela(t)-R.tela(z.em));s.t=z.a0+E.zs*z.ritmo;s.ritmo=z.ritmo;s.salto=true;DIR.lento=true;return true}
  s.t=Math.min(t,s.fim);s.ritmo=t<0?1:ritmoEm(R,t);return true};
 const I_LARG=2.4,zDepois=(R,t)=>{let i=0;while(i<R.Z.length&&R.Z[i].em<=t+.01)i++;return i};
 // ---------- câmera ----------
 const al=V(0,0,0),al0=V(0,0,0),ol=V(0,0,0),ol0=V(0,0,0),cen=V(0,0,0),M={fov:40,s0:0,cen0:V(0,0,0)};
 const segue=(e,a,b,s,kd)=>{const v=(b-a)/kd;return b-v+(e-a+v)*(1-s)},seguir=(v,a,b,k,dt)=>{const kd=k*dt;if(kd<1e-5)return;const s=1-Math.exp(-kd);v.x=segue(v.x,a.x,b.x,s,kd);v.y=segue(v.y,a.y,b.y,s,kd);v.z=segue(v.z,a.z,b.z,s,kd)};
 const suave=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},lado=(d,o,y,v)=>{const p=P.ptAt(d,o);v.set(p[0],y,p[1]);return p};
 const orbita=(o,cx,cz,a,e,d)=>{const c=Math.cos(e);o.eye.set(cx+Math.sin(a)*c*d,Math.max(1.5,Math.sin(e)*d),cz+Math.cos(a)*c*d);o.look.set(cx,0,cz)};
 // enquadra a caixa que contém os karts do assunto (1 m de folga): devolve a abertura e deixa o centro em cen
 const caixa=(o,a,b,mn,mx)=>{const ks=P.ks,qa=ks[a].q,qb=b>=0&&ks[b]?ks[b].q:null,ex=o.eye.x,ez=o.eye.z;let junto=false;if(qb){const dx=qa.x-qb.x,dz=qa.z-qb.z;junto=dx*dx+dz*dz<900}
  const x=junto?(qa.x+qb.x)/2:qa.x,z=junto?(qa.z+qb.z)/2:qa.z,sa=Math.sin(qa.a),ca=Math.cos(qa.a),lv=Math.min(1.5,qa.v*.1);cen.set(x+sa*lv,.5,z+ca*lv);const dx=cen.x-ex,dz=cen.z-ez,d=Math.sqrt(dx*dx+dz*dz+o.eye.y*o.eye.y)||1,h=Math.sqrt(dx*dx+dz*dz)||1;let w=2.6;if(junto)w=Math.abs(((qa.x-qb.x)*dz-(qa.z-qb.z)*dx)/h)/2+2.1;
  const f=2*Math.atan(Math.max(2.4,w/Math.max(.4,P.C.aspect))/d)*57.3;return f<mn?mn:f>mx?mx:f};
 // garante o assunto no quadro: se a câmera deixou o piloto (ou, na briga, o rival) passar da margem, vira o olhar o que falta e abre a lente até o limite do plano.
 // Não guarda estado: é conta sobre a câmera já calculada, contínua (zero quando ninguém passa da margem). Conta a proporção da tela e o deslocamento do PK.enquadre.
 const ABRE={tv:46,linha:52,curva1:66,cola:72,aerea:50,vencedor:62},pf=V(0,0,0),pd=V(0,0,0),pu=V(0,0,0),MX=.8,MY=.68;
 const segura=(o,a,b,mxF)=>{const E_=o.eye,A=P.C.aspect,en=P.enquadre,sx=2*(+en.x||0),sy=-2*(+en.y||0),dx=o.look.x-E_.x,dy=o.look.y-E_.y,dz=o.look.z-E_.z,D0=Math.sqrt(dx*dx+dy*dy+dz*dz)||1;let ya=Math.atan2(dx,dz),el=Math.asin(dy/D0),f=o.fov;
  let ax=0,ay=0,bx=0,ok=true;const ve=k=>{const p=k.g.position,x=p.x-E_.x,y=p.y+.6-E_.y,z=p.z-E_.z,w=x*pf.x+y*pf.y+z*pf.z,t=Math.tan(f*Math.PI/360);if(w<.5){ok=false;return}ax=(x*pd.x+z*pd.z)/(w*t*A)+sx;ay=(x*pu.x+y*pu.y+z*pu.z)/(w*t)+sy};
  const base=()=>{const c=Math.cos(el),s=Math.sin(el),S=Math.sin(ya),K=Math.cos(ya);pf.set(S*c,s,K*c);pd.set(-K,0,S);pu.set(-S*s,c,-K*s)};
  for(let n=0;n<5;n++){base();ok=true;let l0,l1;ve(a);if(!ok){const p=a.g.position,x=p.x-E_.x,z=p.z-E_.z;ya=Math.atan2(x,z);el=Math.atan2(p.y+.6-E_.y,Math.sqrt(x*x+z*z));continue}l0=ax-MX;l1=ax+MX;const vy=ay;
   if(b){const xa=ax;ve(b);bx=ax;ax=xa;if(ok){const v=Math.abs(xa-bx);if(v>2*MX&&f<mxF){const q=Math.min(mxF,2*Math.atan(Math.tan(f*Math.PI/360)*v/(2*MX))*114.592/2);f=q;continue}const m0=Math.max(l0,bx-MX),m1=Math.min(l1,bx+MX);if(m0<=m1){l0=m0;l1=m1}else if(bx>xa)l0=l1;else l1=l0}ok=true}
   const t=Math.tan(f*Math.PI/360),h=l0>0?l0:l1<0?l1:0,v=vy>MY?vy-MY:vy<-MY?vy+MY:0;if(!h&&!v)break;ya-=Math.atan(h*t*A)/Math.max(.35,Math.cos(el));el+=Math.atan(v*t)}
  const c=Math.cos(el);o.look.set(E_.x+Math.sin(ya)*c*D0,E_.y+Math.sin(el)*D0,E_.z+Math.cos(ya)*c*D0);o.fov=f};
 const LV=V(0,0,0); // olhar suavizado, sem a correção do quadro (senão ela realimentava a suavização)
 const poeCam=(dt,o,s,cam,corte,u)=>{if(!corte)o.look.copy(LV);const ks=P.ks,a=s.a,k=ks[a]||ks[0],q=k.q,fit=Math.max(1,1.2/P.C.aspect),vr=Math.max(1,P.rate);o.near=.3;
  if(cam==='tv'||cam==='linha'||cam==='largada'||cam==='curva1'){
   if(cam==='tv'){const e=P.TVC[s.tv<0?0:s.tv].p;o.eye.set(e[0],e[1],e[2]);const f=caixa(o,a,s.b,7,40)*(1-.05*suave(u/3));o.near=1;al.copy(cen);M.fov=corte?f:M.fov+(f-M.fov)*(1-Math.exp(-2.2*vr*dt))}
   else if(cam==='linha'){lado(10,-2.7,.6,o.eye);const x=q.X-k.bt.xf;if(x>9){al.set(q.x,.6,q.z)}else{lado(Math.max(-60,Math.min(2,x)),q.o*.8,.7,al)}const d=o.eye.distanceTo(al),f=cl(2*Math.atan(2.9*Math.min(1.5,fit)/Math.max(3,d))*57.3,14,46);M.fov=corte?f:M.fov+(f-M.fov)*(1-Math.exp(-3*dt))}
   else if(cam==='largada'){lado(13.5,-4.4,1.4,o.eye);lado(-3,-.2,1.75,al);const g=P.t>0?.06*Math.exp(-P.t*9)*Math.sin(P.t*70):0;if(P.t<.4&&!calmo)o.eye.y+=g;M.fov=Math.min(58,44*Math.min(1.25,fit))}
   else{let x=0,z=0,n=0;for(let i=0;i<ks.length;i++){const p=ks[i].q;x+=p.x;z+=p.z;n++}const c=P.CV[0],p=P.side(c.mid,-c.s*17);o.eye.set(p[0],14,p[1]);al.set(x/n*.65+q.x*.35,.4,z/n*.65+q.z*.35);M.fov=Math.min(62,46*fit)}
   if(corte||al.distanceToSquared(al0)>900)o.look.copy(al);else seguir(o.look,al0,al,(cam==='tv'?9:7)*vr,dt);o.fov=M.fov}
  else if(cam==='cola'||cam==='cabine'){const tr=cam==='cola',sx=Math.sin(q.a),cx=Math.cos(q.a);ol.set(q.x+sx*(tr?-5.6:-.05),tr?2.3:1.1,q.z+cx*(tr?-5.6:-.05));D.alvo(q.X+(tr?8:11),q.o);al.set(D.aX,tr?.7:.15,D.aZ);if(k.fim)al.set(q.x+sx*8,.5,q.z+cx*8);const sa=corte||ol.distanceToSquared(ol0)>900;
   if(!tr||sa)o.eye.copy(ol);else seguir(o.eye,ol0,ol,7*vr,dt);if(sa)o.look.copy(al);else seguir(o.look,al0,al,(tr?7:9.8)*vr,dt);ol0.copy(ol);const f=tr?56+cl((q.v-15)*.8,-3,3):76;M.fov=corte?f:M.fov+(f-M.fov)*(1-Math.exp(-2.5*dt));o.fov=M.fov;o.near=.12}
  else if(cam==='aerea'||cam==='chegando'){const teto=cam==='aerea'?1.8:1.35,lin=cam==='chegando';let x=q.x,z=q.z;const b=s.b>=0&&ks[s.b]?ks[s.b].q:null;if(lin){const p=P.ptAt(6,0);x=p[0];z=p[1]}else if(b){const dx=b.x-x,dz=b.z-z;if(dx*dx+dz*dz<1600){x+=dx/2;z+=dz/2}}
   cen.set(x,.3,z);if(corte||cen.distanceToSquared(M.cen0)>2500)al.copy(cen);else{al.copy(al0);seguir(al,M.cen0,cen,3.2*Math.min(5,vr*1.25),dt)}M.cen0.copy(cen);const a0=(s.t0*.37%6.28)+u*(calmo?0:.035),r=(lin?24:27)*Math.min(teto,fit),y=(lin?15:24)*Math.min(teto,fit);o.eye.set(al.x+Math.sin(a0)*r,y,al.z+Math.cos(a0)*r);o.look.copy(al);o.fov=40;o.near=1}
  else if(cam==='vencedor'){lado(Math.min(q.X,k.bt.xf+LEN)+7.5,-1.6,1.25,ol);al.set(q.x,.85,q.z);if(corte){o.eye.copy(ol);o.look.copy(al)}else{seguir(o.eye,ol0,ol,5,dt);seguir(o.look,al0,al,12,dt)}ol0.copy(ol);o.fov=Math.min(56,38*Math.min(1.5,fit));o.near=.2}
  al0.copy(al);LV.copy(o.look);const mx=ABRE[cam];if(mx&&!(s.fixo&&cam==='curva1'&&P.t<3)){const r=s.b>=0?ks[s.b]:null;let j=null;if(r&&cam!=='linha'&&cam!=='vencedor'){const x=r.q.x-q.x,z=r.q.z-q.z;if(x*x+z*z<900)j=r}segura(o,k,j,Math.max(mx,o.fov))}};
 const calmo=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
 // abertura: aérea descendo, grid da última fila à pole, um piloto (o de quem está vendo; sem isso, o pole)
 const abertura=(dt,o)=>{const ks=P.ks,u=E.abD-E.ab,longa=E.abD>5,fit=Math.max(1,1.2/P.C.aspect),a1=longa?4:2.6,a2=longa?9.5:9,f=u<a1?0:u<a2?1:2,n=ks.length;o.corte=E.abF!==f;E.abF=f;o.near=.3;
  if(f===0){const w=suave(u/a1);orbita(o,-3,-8,-.55+.25*w,.36-.06*w,(185-65*w)*fit);o.near=4;o.fov=46}
  else if(f===1){const w=longa?suave((u-a1)/(a2-a1)):.72,x=-(2.2+n*2.6)-2+w*(n*2.6-3);lado(x,-4.1,longa?1.2:2.6,o.eye);lado(x+(longa?5.2:-7),.3,longa?.75:.4,o.look);o.fov=Math.min(62,46*Math.min(1.35,fit))}
  else{const k=ks[E.abK]||ks[0],q=k.q,w=(u-a2)/2.5;const s=Math.sin(q.a),c=Math.cos(q.a),fr=3.7-.35*w,la=q.o<0?-1.9:1.9;o.eye.set(q.x+s*fr-c*la,1.25,q.z+c*fr+s*la);o.look.set(q.x,.72,q.z);o.fov=Math.min(44,30*Math.min(1.5,fit))}
  return true};
 const rot={abertura:'Abertura',tv:'câmera',cola:'na cola',cabine:'cabine',aerea:'do alto',linha:'linha de chegada',largada:'largada',curva1:'do alto',vencedor:'vencedor',chegando:'do alto',boxes:'boxes'};
 const NUCLEO={tv:'tv',cola:'atras',cabine:'cabine'};let ultT=null,uCam='',uTela=0;
 HK.camera=(dt,o)=>{if(!DIR.ligado||P.mode!=='replay'||!P.ks.length)return false;
  if(E.ab>0&&P.t>-4.99)E.ab=0;if(E.ab>0){DIR.cam='abertura';DIR.motivo='Abertura';DIR.tomada=null;return abertura(dt,o)}
  const R=pega(dt===0||P.t>I_LARG);let s,cam;
  if(!R){s=LARG;cam='largada'}else if(E.z&&dt>0){s=E.z;cam=s.cam}else{if(E.z&&dt===0)saiZ();if(P.t>=R.fim-.02){s=FIMT;cam='boxes'}else{const i=E.i>=0&&R.S[E.i]&&P.t>=R.S[E.i].t0&&P.t<R.S[E.i].t1?E.i:acha(R,P.t);if(E.toque&&E.i>=0&&dt>0&&!R.S[i].fixo&&ultT)s=ultT;else{E.i=i;s=R.S[i]}cam=s.cam}}
  const troca=s!==ultT||cam!==uCam;if(troca){ultT=s;uCam=cam;uTela=P.tela;const k=P.ks[s.a]||P.ks[0];DIR.alvo=k?k.n:null;DIR.par=s.b>=0&&P.ks[s.b]?P.ks[s.b].n:null;DIR.cam=cam;DIR.motivo=s.motivo;DIR.tomada=s;DIR.lento=!!E.z;P.filma(NUCLEO[cam]||(cam==='largada'||cam==='linha'||cam==='vencedor'?'tv':'livre'),DIR.alvo)}
  // sequência do programa
  if(E.z)seq('replay');else if(!R)seq('largada');else{const t=P.t,w=R.K[0].d.fin;seq(t<3?'largada':t>=R.fim-2.01?'resultado':t>=w-4&&t<w+6?'chegada':'corrida')}
  o.corte=troca||P.salto&&dt>0;const u=P.tela-uTela;
  if(cam==='boxes'){const B0=P.B0,BD=P.BD;orbita(o,B0.x+BD.x*.45,B0.z+BD.z*.45+5,.45+(calmo?0:.35*Math.sin(u*.0698)),.3,78*Math.max(1,1.2/P.C.aspect));o.fov=46;o.near=3;return true}
  poeCam(dt,o,s,cam,o.corte||dt===0,u);return true};
 const LARG={t0:-5,t1:2.5,cam:'largada',a:0,b:-1,tipo:'largada',motivo:'Largada',tv:-1,fixo:1},FIMT={t0:1e9,t1:1e9,cam:'boxes',a:0,b:-1,tipo:'resultado',motivo:'Resultado',tv:-1,fixo:1};
 // ---------- comandos ----------
 const zera=()=>{ultT=null;uCam='';E.i=-1;saiZ();E.cong=0;E.res=null};
 DIR.liga=()=>{DIR.ligado=true;DIR.modo='livre';DIR.alvoSegue=null;zera();E.zf=0;const R=pega(true);if(R){E.zf=zDepois(R,P.t);E.congOk=P.t>=R.Tf-.02}if(P.mode==='replay')P.redraw();return true};
 DIR.segue=n=>{if(P.mode!=='replay'){P.filma('tv',n,true);P.redraw();return false}if(!P.ks.some(k=>k.n===n))return false;E.ab=0;DIR.ligado=true;DIR.modo='segue';DIR.alvoSegue=n;zera();E.zf=0;const R=pega(true);if(R){E.zf=zDepois(R,P.t);E.congOk=P.t>=R.Tf-.02}P.redraw();return true};
 DIR.manual=c=>{const z=E.z;E.ab=0;DIR.ligado=false;DIR.modo='manual';DIR.motivo='Câmera manual';DIR.tomada=null;zera();P.filma(c||P.cam,null,true);if(z&&P.mode==='replay'){P.cmd.ir(z.em)}else P.redraw();if(P.mode==='replay')seq(P.t<3?'largada':'corrida');return true};
 DIR.pula=()=>{if(E.ab>0){E.ab=1e-4;return true}if(E.z){E.zs=E.z.dur;return true}return false};
 // melhores momentos: largada, os lances de mais peso em ordem de corrida, bandeirada
 DIR.resumo=()=>{const R0=pega(true);if(P.mode!=='replay'||!R0)return false;DIR.liga();const R=pega(true),w=R.K[0].d.fin,ps=P.momentos(P.heat).filter(m=>(m.tipo==='lider'||m.tipo==='ultrapassagem'||m.fora)&&m.t>14&&m.t<w-16).sort((a,b)=>b.peso-a.peso||(a.pos||9)-(b.pos||9)||a.t-b.t),L=[];for(const m of ps){if(L.length>=4)break;if(L.every(q=>Math.abs(q[2]-m.t)>25))L.push([m.t-5,m.t+3.5,m.t])}L.sort((a,b)=>a[0]-b[0]);E.res=[[-2,10],...L,[w-7,w+6],[R.fim-.05,1e9]];E.ri=0;E.resNovo=true;E.ab=0;E.congOk=false;P.cmd.ir(-2);P.cmd.toca(true);return true};
 DIR.abertura={dur:12};DIR.rotulo=()=>rot[DIR.cam]||'';
 const AUTO=!/(^|[#,&])parado\b/.test(location.hash)||/(^|[#,&])diretor\b/.test(location.hash); // laboratório (#parado): câmera pedida é câmera dada; #parado,diretor liga o diretor
 // bateria aberta: abertura inteira na primeira vez, curta depois; as fatias do roteiro correm por baixo dela
 HK.setup.push(()=>{zera();E.ab=0;DIR.alvoSegue=null;if(P.mode!=='replay'){DIR.ligado=false;DIR.modo='livre';if(P.seq!=='corrida')P.setSeq('corrida');return}DIR.ligado=AUTO;DIR.modo=AUTO?'livre':'manual';E.zf=0;E.congOk=false;if(!AUTO){P.setSeq('largada');return}const h=P.HEAT[P.heat],id=h&&h[3].id;if(h&&h[3].vazia){DIR.ligado=false;return}
  let visto=false;try{const L=JSON.parse(localStorage.getItem('kart.vistas')||'[]');visto=L.includes(id);if(!visto&&!/parado/.test(location.hash)){L.push(id);localStorage.setItem('kart.vistas',JSON.stringify(L.slice(-60)))}}catch(e){}
  E.abD=E.ab=visto?4:12;E.abF=-1;DIR.abertura.dur=E.abD;const ks=P.ks;E.abK=Math.max(0,ks.findIndex(k=>k.n===P.eu));if(E.abK===0&&!(ks[0]&&ks[0].n===P.eu)){const p=ks.findIndex(k=>k.d&&k.d.pl&&k.d.pl.vaga===0);if(p>=0)E.abK=p}DIR.alvo=ks[E.abK]?ks[E.abK].n:null;P.setSeq('abertura')});
 // dedo no palco: a tomada não troca enquanto o dedo está lá (o tempo segue)
 {const c=P.$('c'),f=v=>()=>{E.toque=v};c.addEventListener('pointerdown',f(true));for(const e of['pointerup','pointercancel','lostpointercapture'])c.addEventListener(e,f(false))}
 DIR.pronto=true;P.dirEstado=E;
})();
