// m_som.js — som da pista (Web Audio), 100% sintetizado por código, sem áudio de terceiros. Rodada 6.
// Desligado até a pessoa pedir (PK.som.liga). Mesmo grafo no contexto real e no OfflineAudioContext (PK.som.offline).
// A câmera é o microfone: corte de imagem = corte de som, com fusão de 70 ms entre duas mesas completas (nunca estalo).
(function(){'use strict';
const PK=window.PK;if(!PK)return;
const AC=window.AudioContext||window.webkitAudioContext;
// ---------- mapa do vetor de parâmetros P (um só vetor, ~30 vezes por segundo) ----------
// 4 vozes de motor x9: rpm, carga, ganho, lado, corteHz, timbre, perto, traseira, eco | pelotão: 12 x (rpm, ganho) + lado, corteHz, eco
// 2 vozes de pneu x10: deriva, freada, travada, zebra, dentesHz, fora, velocidade, lado, corteHz, chiado | gerais
const NV=4,VQ=9,NK=12,PQ=NV*VQ,PG=PQ+NK*2,NT=2,TQ=10,TY=PG+3,WD=TY+NT*TQ,WC=WD+1,MG=WD+2,CAB=WD+3,CUT=WD+4,PIT=WD+5,ABF=WD+6,ECO=WD+7,ECD=WD+8,ECP=WD+9,AMB=WD+10,DIA=WD+11,NOI=WD+12,PUB=WD+13,ALT=WD+14,SOP=WD+15,NP=WD+16;
const cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};

// ---------------------------------------------------------------------------------------------
// Síntese (roda no AudioWorklet; cai para ScriptProcessor se não houver).
// Motor 4 tempos monocilíndrico (tipo GX 390): uma explosão a cada 2 voltas do virabrequim (rpm/120 Hz). Cada ciclo: pulso de escape
// (pressão + sopro) -> ressonâncias fixas do abafador; admissão meio ciclo depois -> caixa de ar; estalos de válvula; corrente (12 dentes).
// "perto" abre os ruídos mecânicos (válvula, corrente); "traseira" = quem ouve por trás recebe mais escape, pela frente mais admissão.
// Pelotão: os karts sem voz própria somam seus pulsos (cada um no seu giro) num abafador só: ouvem-se todos pelo custo de um.
// Pneus: só ruído filtrado, nenhum tom puro. Deriva normal = arrasto grave (0,35 a 1,4 kHz); o chiado só abre com erro ou escapada.
// ---------------------------------------------------------------------------------------------
function mkMesa(sr,K){
 const{NV,VQ,NK,PQ,PG,NT,TQ,TY,WD,WC,MG,CAB,CUT,PIT,ABF,ECO,ECD,ECP,AMB,DIA,NOI,PUB,ALT,SOP}=K,PI2=Math.PI*2,dt=1/sr;let sd=0x2F6E2B1;
 const rnd=()=>{sd^=sd<<13;sd^=sd>>>17;sd^=sd<<5;return(sd>>>0)/2147483648-1},r01=()=>rnd()*.5+.5,lim=(v,a,b)=>v<a?a:v>b?b:v;
 const bp=(f,q)=>{const w=PI2*Math.min(f,sr*.45)/sr,al=Math.sin(w)/(2*q),a0=1+al;return{b:al/a0,a1:-2*Math.cos(w)/a0,a2:(1-al)/a0,x1:0,x2:0,y1:0,y2:0}};
 const run=(F,x)=>{const y=F.b*(x-F.x2)-F.a1*F.y1-F.a2*F.y2;F.x2=F.x1;F.x1=x;F.y2=F.y1;F.y1=y;return y};
 const dec=t=>Math.exp(-dt/t),um=t=>1-Math.exp(-dt/t),kS=um(.035),kG=um(.04),kA=um(.05),kR=um(.115),kL=um(.02);
 const dA=dec(.0009),dB=dec(.0036),dN=dec(.0055),dI=dec(.004),dI2=dec(.009),dT=dec(.0006),lpc=f=>1-Math.exp(-PI2*Math.min(f,sr*.45)/sr);
 const sf=f=>2*Math.sin(Math.PI*Math.min(f,sr*.16)/sr),kg1=1-Math.exp(-PI2*38*dt),kg2=1-Math.exp(-PI2*24*dt),ng1=Math.sqrt(3*(2-kg1)/kg1),ng2=Math.sqrt(3*(2-kg2)/kg2);
 const pl=p=>Math.cos((p+1)*Math.PI/4),pr=p=>Math.sin((p+1)*Math.PI/4);

 // ===== uma mesa: 4 motores + pelotão + 2 pneus. Há duas, para a fusão no corte de câmera =====
 const mkCore=()=>{
  const V=[],T=[];
  for(let i=0;i<NV;i++)V.push({ph:i*.27,rpm:1800,ld:0,g:0,gl:.7,gr:.7,nr:1,es:.5,ec:0,lp:0,lp2:0,cA:1,amp:1,jit:1,eA:0,eB:0,eN:0,eI:0,eI2:0,eT:0,tq:0,half:1,tn:0,F:null,cl:0,cb:0,cph:0,hx:0});
  const tune=(v,tn)=>{v.tn=tn;v.F=[bp(168*tn,3.2),bp(395*tn,4),bp(905*tn,5),bp(2150*tn,3.5),bp(540*tn,2.4),bp(1280*tn,3),bp(3700,1.8),bp(118*tn,2)]};
  const pk={ph:new Float64Array(NK),w:new Float64Array(NK),g:new Float64Array(NK),eA:0,eB:0,eN:0,gl:.7,gr:.7,cA:.3,ec:0,lp:0,lp2:0,q:0,F:[bp(176,2.4),bp(410,2.8),bp(930,3),bp(2100,2.4)]};for(let i=0;i<NK;i++)pk.ph[i]=(i*.381)%1;
  // filtros de estado com frequência móvel: f = 2 sen(pi fc/sr)
  for(let i=0;i<NT;i++)T.push({sl:0,br:0,lk:0,kb:0,of:0,ch:0,v:0,hz:0,gl:.7,gr:.7,lp:0,lp2:0,cA:1,l1:0,b1:0,l2:0,b2:0,l3:0,b3:0,l4:0,b4:0,l5:0,b5:0,l6:0,b6:0,f1:.05,f2:.1,f3:.15,f4:.03,f5:.07,f6:.12,
   nt:0,w1:0,w2:0,w3:0,fl:0,ga:0,gb:0,kp:0,kn:0,k2:0,kj:1,e:0,o1:0,o2:0,Z1:bp(78,2.2),Z2:bp(165,2),Z3:bp(430,1.3)});
  let cab=0;
  return{
   // corte: a mesa que entra já começa com os valores novos (sem deslizar do kart antigo para o novo)
   salta(P){cab=P[CAB];for(let i=0;i<NV;i++){const v=V[i],o=i*VQ;v.rpm=P[o];v.ld=P[o+1];v.g=P[o+2];v.gl=pl(P[o+3]);v.gr=pr(P[o+3]);v.nr=P[o+6];v.es=P[o+7];v.ec=P[o+8];v.lp=v.lp2=0;v.eA=v.eB=v.eN=v.eI=v.eI2=v.eT=0}
    for(let i=0;i<NK;i++)pk.g[i]=P[PQ+i*2+1];pk.gl=pl(P[PG]);pk.gr=pr(P[PG]);pk.ec=P[PG+2];pk.lp=pk.lp2=0;
    for(let j=0;j<NT;j++){const q=T[j],o=TY+j*TQ;q.sl=P[o];q.br=P[o+1];q.lk=P[o+2];q.kb=P[o+3];q.hz=P[o+4];q.of=P[o+5];q.v=P[o+6];q.gl=pl(P[o+7]);q.gr=pr(P[o+7]);q.ch=P[o+9];q.lp=q.lp2=0;q.nt=0}},
   render(L,R,X,n,P,pit){
    cab+=(P[CAB]-cab)*Math.min(1,n*dt/.08);
    const wE=1-.3*cab,wI=.55+.6*cab,wM=.45+.7*cab,wC=.55+.6*cab;
    for(let i=0;i<NV;i++){const v=V[i],o=i*VQ,rT=P[o],lT=P[o+1],gT=P[o+2];
     if(gT<1e-4&&v.g<1e-4){v.g=0;v.rpm=rT;v.ld=lT;v.lp=v.lp2=0;continue}
     const tn=P[o+5]||1;if(tn!==v.tn)tune(v,tn);const F=v.F,glT=pl(P[o+3]),grT=pr(P[o+3]),cT=lpc(P[o+4]||12000),dc=(cT-v.cA)/n,nT=P[o+6],eT=P[o+7],xT=P[o+8];
     v.nr+=(nT-v.nr)*.06;v.es+=(eT-v.es)*.06;const nr=v.nr,es=v.es,gE=1.5*wE*(.78+.36*es),gI=1.1*wI*(1.2-.5*es)*(.45+.55*nr),gM=.5*wM*nr*nr,gC=wC*nr;
     for(let s=0;s<n;s++){
      v.rpm+=(rT-v.rpm)*kS;v.ld+=(lT-v.ld)*kS;v.g+=(gT-v.g)*kG;v.gl+=(glT-v.gl)*kG;v.gr+=(grT-v.gr)*kG;v.ec+=(xT-v.ec)*kG;v.cA+=dc;
      const ld=v.ld,rpm=v.rpm,idle=rpm<2100?1:rpm>2500?0:(2500-rpm)/400;
      v.ph+=rpm/120*v.jit*pit*dt;
      if(v.ph>=1){v.ph-=1;v.half=0;let am=1+rnd()*(.08+.22*(1-ld)+.1*idle);if(ld<.3&&rnd()>.25)am*=.4+.3*ld;v.amp=am;v.jit=1+rnd()*(.008+.022*idle+.01*(1-ld));v.eA+=am;v.eB+=am;v.eN+=am}
      if(!v.half&&v.ph>=.5){v.half=1;v.eI+=1;v.eI2+=1}
      const tq=(v.ph*4+.2)|0;if(tq!==v.tq){v.tq=tq;v.eT+=.5+.5*Math.abs(rnd())}
      v.eA*=dA;v.eB*=dB;v.eN*=dN;v.eI*=dI;v.eI2*=dI2;v.eT*=dT;
      const xe=(v.eA-.26*v.eB)*(.5+.5*ld)+rnd()*v.eN*(.2+.55*ld),xi=-v.eI*.45*ld+rnd()*v.eI2*(.12+.6*ld);
      const E=run(F[0],xe)*1.05+run(F[1],xe)+run(F[2],xe)*.95+run(F[3],xe)*(.28+.5*ld)+run(F[7],xe)*.6,I=run(F[4],xi)+run(F[5],xi)*.45;
      const M=gM>.01?run(F[6],rnd()*v.eT):0,body=(Math.sin(PI2*2*v.ph)*.03+Math.sin(PI2*4*v.ph+.7)*.02)*nr;
      // corrente: ruído de banda estreita na frequência de engrenamento
      let C=0;if(rpm>2300&&gC>.02){const cf=lim(12*rpm/60*v.tn*pit,150,1200),f1=PI2*cf*dt,ch=rpm>3800?1:Math.pow((rpm-2300)/1500,1.5),x=rnd();v.cl+=f1*v.cb;v.cb+=f1*(x-v.cl-.22*v.cb);v.cph+=cf*dt;if(v.cph>=1)v.cph-=1;C=(v.cb*.3+Math.sin(PI2*v.cph)*.012)*ch}
      let y=E*gE+I*gI+M*gM+body+C*gC;
      y=1.25*y/(1+Math.abs(y));                      // saturação suave
      v.hx+=(y-v.hx)*.004;y-=v.hx;                    // tira o DC
      v.lp+=(y-v.lp)*v.cA;v.lp2+=(v.lp-v.lp2)*v.cA;   // ar e distância
      const z=v.lp2*v.g*1.9;L[s]+=z*v.gl;R[s]+=z*v.gr;X[s]+=z*v.ec}
     v.cA=cT}
    // pelotão
    {let some=0;for(let i=0;i<NK;i++){const g=P[PQ+i*2+1];pk.g[i]+=(g-pk.g[i])*Math.min(1,n*dt/.05);if(g<1e-4&&pk.g[i]<1e-4)pk.g[i]=0;else some=1;pk.w[i]=P[PQ+i*2]/120*pit*dt*(1+.012*rnd())}
     if(some||pk.q>1e-5){const F=pk.F,glT=pl(P[PG]),grT=pr(P[PG]),cT=lpc(P[PG+1]||3000),dc=(cT-pk.cA)/n,xT=P[PG+2];let q=0;
      for(let s=0;s<n;s++){for(let i=0;i<NK;i++){const g=pk.g[i];if(g===0)continue;const p=pk.ph[i]+=pk.w[i];if(p>=1){pk.ph[i]=p-1;const a=g*(1+.2*rnd());pk.eA+=a;pk.eB+=a;pk.eN+=a}}
       pk.eA*=dA;pk.eB*=dB;pk.eN*=dN;pk.gl+=(glT-pk.gl)*kG;pk.gr+=(grT-pk.gr)*kG;pk.ec+=(xT-pk.ec)*kG;pk.cA+=dc;
       const x=pk.eA-.26*pk.eB+rnd()*pk.eN*.6;let y=(run(F[0],x)+run(F[1],x)+run(F[2],x)*.9+run(F[3],x)*.6)*1.5;y=y/(1+.35*Math.abs(y));
       pk.lp+=(y-pk.lp)*pk.cA;pk.lp2+=(pk.lp-pk.lp2)*pk.cA;const z=pk.lp2*2.1;q+=z<0?-z:z;L[s]+=z*pk.gl;R[s]+=z*pk.gr;X[s]+=z*pk.ec}
      pk.cA=cT;pk.q=q/n}}
    // pneus
    for(let j=0;j<NT;j++){const q=T[j],o=TY+j*TQ,sT=P[o],bT=P[o+1],lT=P[o+2],kT=P[o+3],hT=P[o+4]*pit,oT=P[o+5],vT=P[o+6],glT=pl(P[o+7]),grT=pr(P[o+7]),cT=P[o+9];
     if(sT+bT+lT+kT+oT<1e-4&&q.sl+q.br+q.lk+q.kb+q.of<4e-4){q.sl=q.br=q.lk=q.kb=q.of=0;q.v=vT;q.hz=hT;continue}
     q.cA=lpc(P[o+8]||12000);
     for(let s=0;s<n;s++){
      q.sl+=(sT-q.sl)*(sT>q.sl?kA:kR);q.br+=(bT-q.br)*(bT>q.br?kA:kR);q.lk+=(lT-q.lk)*(lT>q.lk?kG:kR);q.kb+=(kT-q.kb)*(kT>q.kb?kL:kG);q.of+=(oT-q.of)*kA;
      if(--q.nt<0){q.nt=31;q.v+=(vT-q.v)*.02;q.hz+=(hT-q.hz)*.02;q.ch+=(cT-q.ch)*.012;q.gl+=(glT-q.gl)*.02;q.gr+=(grT-q.gr)*.02;
       q.w1+=rnd()*.035-q.w1*.014;q.w2+=rnd()*.035-q.w2*.018;q.w3+=rnd()*.04-q.w3*.02;q.fl+=rnd()*.11-q.fl*.024; // passeio lento e tremulação
       const v=q.v,c=q.ch,sp=.7+.3*pit;q.f1=sf((300+110*v+330*c)*(1+q.w1)*sp);q.f2=sf((610+190*v+560*c)*(1+q.w2)*sp);q.f3=sf((1150+260*v+950*c)*(1+q.w3)*sp);q.f4=sf((190+90*v)*(1+q.w2)*sp);q.f5=sf((470+190*v)*(1+q.w3)*sp);q.f6=sf((900+380*v)*(1+q.w1)*sp)}
      const x=rnd(),y=rnd(),c=q.ch;
      // granulação: agarra e solta irregular da borracha (ruído lento, sem período)
      q.ga+=(y-q.ga)*kg1;q.gb+=(x-q.gb)*kg2;const g1=Math.abs(q.ga*ng1),g2=Math.abs(q.gb*ng2),gs=.42+.62*(g1>2.2?2.2:g1),gb=.3+.78*(g2>2.2?2.2:g2),fl=1+(q.fl>.45?.45:q.fl<-.45?-.45:q.fl);let z=0;
      const d1=.62-.18*c,d2=.6-.24*c;
      q.l1+=q.f1*q.b1;q.b1+=q.f1*(x-q.l1-d1*q.b1);q.l2+=q.f2*q.b2;q.b2+=q.f2*(x-q.l2-d2*q.b2);q.l3+=q.f3*q.b3;q.b3+=q.f3*(x-q.l3-.95*q.b3);
      z+=(q.b1*d1*1.35+q.b2*d2*(.75+.45*c)+q.b3*(.1+.4*c))*q.sl*gs*fl*.95;
      q.l4+=q.f4*q.b4;q.b4+=q.f4*(y-q.l4-.9*q.b4);q.l5+=q.f5*q.b5;q.b5+=q.f5*(y-q.l5-.85*q.b5);
      z+=(q.b4*.9*1.7+q.b5*.85*1.05)*q.br*gb*.46;
      q.l6+=q.f6*q.b6;q.b6+=q.f6*(y-q.l6-1.1*q.b6);z+=q.b6*q.lk*gs*gb*.4;
      // zebra: pancada grave por dente, com acento a cada bloco
      if(q.kb>1e-3){q.kp+=q.hz*q.kj*dt;if(q.kp>=1){q.kp-=1;q.k2=0;q.kn=(q.kn+1)%6;q.kj=1+.16*rnd();q.e+=(q.kn===0?2:.5)*(.7+.3*rnd())}if(!q.k2&&q.kp>=.2){q.k2=1;q.e+=(q.kn===4?1.4:.36)*(.7+.3*rnd())}}
      q.e*=dA;const ke=q.e*(1+.35*x);z+=(run(q.Z1,ke)*2.6+run(q.Z2,ke)*2.2+run(q.Z3,ke)*1.3)*q.kb*.36;
      // fora da pista: terra e grama
      q.o1+=(y-q.o1)*.035;q.o2+=(q.o1-q.o2)*.035;z+=(q.o2*3.4+q.b5*.25)*gb*q.of;
      z=z/(1+.35*Math.abs(z));q.lp+=(z-q.lp)*q.cA;q.lp2+=(q.lp-q.lp2)*q.cA;L[s]+=q.lp2*q.gl;R[s]+=q.lp2*q.gr}}
   }}};
 const M=[mkCore(),mkCore()];let at=0,cut=-1,xf=1,Pv=null,mg=0,tam=0,L1,R1,X1,L2,R2,X2,pit=1,c1=1;const XF=1/(.07*sr);

 // ===== eco dos boxes: rebote na fachada (atraso pela geometria) + cauda curta debaixo da cobertura =====
 const eL=(.4*sr)|0,eb=new Float32Array(eL),D=[.0297,.0371,.0411,.0437].map(t=>(t*sr)|0),fb=D.map(n=>new Float32Array(n)),fg=D.map(n=>Math.pow(10,-3*n/sr/.75)),fi=[0,0,0,0],fl=[0,0,0,0];
 let ew=0,ed=.09,eg=0,en=0,el=0,egl=.7,egr=.7,eq=0,mudaE=0;
 const eco=(L,R,X,n,P)=>{const lv=P[ECO];if(lv<1e-4&&en<1e-4&&eq<1e-6){ // vazio: limpa uma vez e não custa nada
   if(eq>=0){eb.fill(0);for(const b of fb)b.fill(0);fl[0]=fl[1]=fl[2]=fl[3]=el=0;eq=-1}ed=P[ECD]||.09;return}
  if(Math.abs(P[ECD]-ed)>.03)mudaE=1;const dT=P[ECD]||.09,gL=pl(P[ECP]),gR=pr(P[ECP]);let q=0;
  for(let s=0;s<n;s++){en+=(lv-en)*kA;
   if(mudaE){eg-=eg*um25;if(eg<.002){ed=dT;mudaE=0}}else{eg+=(1-eg)*um25;ed+=(dT-ed)*kD}
   egl+=(gL-egl)*kG;egr+=(gR-egr)*kG;eb[ew]=X[s];const p=ed*sr,i=p|0,f=p-i;let a=ew-i;if(a<0)a+=eL;let b=a-1;if(b<0)b+=eL;ew=ew+1===eL?0:ew+1;
   el+=((eb[a]*(1-f)+eb[b]*f)-el)*kE;const e=el*eg*en,x=el*.5*eg+X[s]*.3;
   const a0=fb[0][fi[0]],a1=fb[1][fi[1]],a2=fb[2][fi[2]],a3=fb[3][fi[3]],m=(a0+a1+a2+a3)*.5;
   fl[0]+=(a0-m-fl[0])*kE;fl[1]+=(a1-m-fl[1])*kE;fl[2]+=(a2-m-fl[2])*kE;fl[3]+=(a3-m-fl[3])*kE;
   for(let j=0;j<4;j++){fb[j][fi[j]]=x+fl[j]*fg[j];if(++fi[j]===D[j])fi[j]=0}
   const w=(a0+a2)*.32*en,v=(a1+a3)*.32*en;q+=(w<0?-w:w)+(v<0?-v:v);L[s]+=e*egl+w;R[s]+=e*egr+v}
  eq=q/n},um25=um(.012),kD=um(.12),kE=lpc(3400);

 // ===== ambiente: vento, pássaros de dia, grilos e refletores à noite, público ao longe, alto-falante do kartódromo =====
 const wn={l:0,r:0,l2:0,r2:0,g:0,gt:.5,a:0,c:0,CL:bp(620,.6),CR:bp(700,.6)},cb={a:0,d:0,n:0,p:0,f:0};
 const pas={t:2,n:0,k:0,on:0,f:0,ph:0,e:0,f0:3500,f1:4200,du:.1,gl:.5,gr:.5,g:0,tr:0,tp:0},gri=[{c:4150,ph:0,m:0,gl:.8,gr:.3,p:.62},{c:4720,ph:0,m:.4,gl:.25,gr:.8,p:.81}],hum={ph:0};
 // vozes ao longe: serra com altura que passeia -> 2 formantes que mudam a cada sílaba. Sem palavras.
 const mkF=(f,g,p)=>({f0:f,ph:0,s:0,e:0,t:0,l1:0,b1:0,l2:0,b2:0,F1:.05,F2:.15,T1:.05,T2:.15,g,gl:pl(p),gr:pr(p),fa:f}),gente=[mkF(128,1,-.5),mkF(205,.8,.2),mkF(150,.9,.6),mkF(236,.6,-.1)],loc=mkF(140,1,.35);
 const lo={on:0,t:6,x:new Float32Array((.21*sr)|0),i:0,hp:0,lp:0},kc=um(.25);
 const fala=(q,ri)=>{if((q.t-=dt)<0){q.t=(.09+.16*r01())*ri;const cala=r01()<.2;q.s=cala?0:.45+.55*r01();q.T1=sf(330+470*r01());q.T2=sf(950+1150*r01());q.fa=q.f0*(1+.16*rnd())}
  q.e+=(q.s-q.e)*kL;q.F1+=(q.T1-q.F1)*kL;q.F2+=(q.T2-q.F2)*kL;q.ph+=q.fa*dt;if(q.ph>=1)q.ph-=1;const x=(q.ph*2-1)*.7+rnd()*.3;
  q.l1+=q.F1*q.b1;q.b1+=q.F1*(x-q.l1-.22*q.b1);q.l2+=q.F2*q.b2;q.b2+=q.F2*(x-q.l2-.2*q.b2);return(q.b1*.22+q.b2*.2*.6)*q.e};
 const ambiente=(L,R,n,P)=>{const aT=P[AMB],dT=P[DIA],nT=P[NOI],pT=P[PUB],fT=P[ALT],vT=P[WD],cT=P[WC],abre=1-.75*P[CAB],kf=P[CAB]>.8?lpc(2500):1;
  for(let s=0;s<n;s++){cb.a+=(aT-cb.a)*kc*.6;cb.d+=(dT-cb.d)*kc;cb.n+=(nT-cb.n)*kc;cb.p+=(pT-cb.p)*kc*.6;wn.a+=(vT-wn.a)*kc;wn.c+=(cT-wn.c)*kG;const am=cb.a;
   if(am<1e-4&&wn.c<1e-4)continue;
   if((s&127)===0){wn.gt+=rnd()*.022+(.5-wn.gt)*.006;wn.gt=wn.gt<.15?.15:wn.gt>1?1:wn.gt}wn.g+=(wn.gt-wn.g)*.0003;
   const a=rnd(),b=rnd();wn.l+=(a-wn.l)*.045;wn.r+=(b-wn.r)*.045;wn.l2+=(wn.l-wn.l2)*.09;wn.r2+=(wn.r-wn.r2)*.09;
   const k=wn.a*wn.g*.55*am;let x=wn.l2*k,y=wn.r2*k,l=0,r=0;
   if(cb.d>.01){ // pássaro: assobios curtos com deslize, em grupos de 2 a 6
    if(!pas.on){if((pas.t-=dt)<0){if(pas.k<=0){pas.k=2+(r01()*5|0);pas.f0=2600+2200*r01();pas.f1=pas.f0*(.8+.5*r01());pas.du=.06+.09*r01();const q=rnd()*.9;pas.gl=pl(q);pas.gr=pr(q);pas.g=.25+.75*r01();pas.tr=r01()<.35?26:0}pas.on=1;pas.e=0}}
    else{pas.e+=dt/pas.du;if(pas.e>=1){pas.on=0;pas.k--;pas.t=pas.k>0?.05+.09*r01():2.2+6*r01()}else{pas.ph+=(pas.f0+(pas.f1-pas.f0)*pas.e)*dt;if(pas.ph>=1)pas.ph-=1;const q=Math.sin(Math.PI*pas.e);let z=Math.sin(PI2*pas.ph)*q*q*pas.g*.02;if(pas.tr)z*=.6+.4*Math.sin(PI2*pas.tr*pas.e*pas.du);z*=cb.d;l+=z*pas.gl;r+=z*pas.gr}}}
   if(cb.n>.01){for(let j=0;j<2;j++){const q=gri[j];q.m+=dt/q.p;if(q.m>=1)q.m-=1;if(q.m<.34){q.ph+=q.c*dt;if(q.ph>=1)q.ph-=1;const w=q.m/.34*3,e=Math.sin(Math.PI*(w-(w|0))),z=Math.sin(PI2*q.ph)*e*e*.0055*cb.n;l+=z*q.gl;r+=z*q.gr}}
    hum.ph+=120*dt;if(hum.ph>=1)hum.ph-=1;const h=(Math.sin(PI2*hum.ph)+.6*Math.sin(PI2*2*hum.ph+1)+.35*Math.sin(PI2*4*hum.ph))*.0035*cb.n;l+=h;r+=h}
   if(cb.p>.01){const g=cb.p*.085;for(let j=0;j<4;j++){const q=gente[j],z=fala(q,1)*g*q.g;l+=z*q.gl;r+=z*q.gr}}
   if(fT>.01||lo.on){ // alto-falante: uma frase de vez em quando, voz de corneta com repetição do pavilhão
    if((lo.t-=dt)<0){lo.on=lo.on?0:1;lo.t=lo.on?2+2.5*r01():(14+20*r01())/Math.max(.3,fT*2)}
    let z=lo.on?fala(loc,.9):0;lo.hp+=(z-lo.hp)*.08;z=(z-lo.hp)*1.6;const d=lo.x[lo.i];lo.lp+=(d-lo.lp)*.2;lo.x[lo.i]=z+lo.lp*.42;if(++lo.i===lo.x.length)lo.i=0;z=(z*.6+lo.lp*.8)*.06*fT;l+=z*loc.gl;r+=z*loc.gr}
   l=(x+l*am)*abre;r=(y+r*am)*abre;if(kf<1){pas.a1=(pas.a1||0)+(l-(pas.a1||0))*kf;pas.a2=(pas.a2||0)+(r-(pas.a2||0))*kf;l=pas.a1;r=pas.a2}
   const c=wn.c*.07;L[s]+=l+(c?run(wn.CL,a)*c:0);R[s]+=r+(c?run(wn.CR,b)*c:0)}};
 // sopro de entrada da câmera lenta
 const so={n:-1,e:1,l:0,b:0},l8=[0,0,0,0];
 return{render(L,R,n,P){
  L.fill(0);if(R!==L)R.fill(0);const on=P[MG]>0;
  if(!on&&mg===0){Pv=null;return}                                 // pausado: silêncio exato e custo zero
  if(tam<n){tam=n;L1=new Float32Array(n);R1=new Float32Array(n);X1=new Float32Array(n);L2=new Float32Array(n);R2=new Float32Array(n);X2=new Float32Array(n)}
  if(!Pv){M[at].salta(P);cut=P[CUT];pit=P[PIT];xf=1;Pv=P}         // começou agora: nada desliza de valores velhos
  let N=P;if(P[CUT]!==cut){if(xf>=1){cut=P[CUT];at^=1;M[at].salta(P);xf=0;Pa=Pv}else N=Pv}
  if(N===P)Pv=P;
  pit+=(P[PIT]-pit)*Math.min(1,n*dt/.18);X1.fill(0,0,n);
  if(xf>=1)M[at].render(L,R,X1,n,N,pit);
  else{L1.fill(0,0,n);R1.fill(0,0,n);L2.fill(0,0,n);R2.fill(0,0,n);X2.fill(0,0,n);M[at].render(L1,R1,X1,n,N,pit);M[at^1].render(L2,R2,X2,n,Pa,pit);
   for(let s=0;s<n;s++){xf=xf+XF>1?1:xf+XF;const a=Math.sin(xf*Math.PI/2),b=Math.cos(xf*Math.PI/2);L[s]=L1[s]*a+L2[s]*b;R[s]=R1[s]*a+R2[s]*b;X1[s]=X1[s]*a+X2[s]*b}}
  eco(L,R,X1,n,N);
  {const cT=P[ABF]>=15000?1:lpc(P[ABF]);for(let s=0;s<n;s++){c1+=(cT-c1)*kG*.4;l8[0]+=(L[s]-l8[0])*c1;l8[1]+=(l8[0]-l8[1])*c1;l8[2]+=(R[s]-l8[2])*c1;l8[3]+=(l8[2]-l8[3])*c1;L[s]=l8[1];R[s]=l8[3]}}
  if(so.n<0)so.n=P[SOP];else if(P[SOP]!==so.n){so.n=P[SOP];so.e=0}
  if(so.e<1)for(let s=0;s<n&&so.e<1;s++){so.e+=dt/.34;const w=Math.sin(Math.PI*so.e),f=sf(420+1700*so.e*w);so.l+=f*so.b;so.b+=f*(rnd()-so.l-.8*so.b);const z=so.b*w*w*.05;L[s]+=z;R[s]+=z}
  ambiente(L,R,n,N);
  const st=on?dt/.25:-dt/.2;for(let s=0;s<n;s++){mg+=st;mg=mg<0?0:mg>1?1:mg;const g=mg*mg*(3-2*mg);L[s]*=g;R[s]*=g}
 }};
 var Pa;
}
const MAPA={NV,VQ,NK,PQ,PG,NT,TQ,TY,WD,WC,MG,CAB,CUT,PIT,ABF,ECO,ECD,ECP,AMB,DIA,NOI,PUB,ALT,SOP};
// Os parâmetros chegam por mensagem (~30 por segundo, um vetor só); no teste offline a fila inteira vai em processorOptions.
const WSRC='const mkMesa='+mkMesa.toString()+';registerProcessor("pk-som",class extends AudioWorkletProcessor{constructor(o){super();this.c=mkMesa(sampleRate,'+JSON.stringify(MAPA)+');this.P=new Float32Array('+NP+');this.F=o.processorOptions&&o.processorOptions.fila||null;this.i=0;this.port.onmessage=e=>{this.P=e.data}}process(i,o){const O=o[0],F=this.F;if(F)while(this.i<F.length&&F[this.i][0]<=currentTime)this.P=F[this.i++][1];this.c.render(O[0],O[1]||O[0],O[0].length,this.P);return true}});';

// ---------------------------------------------------------------------------------------------
// Grafo: núcleo -> passa-altas -> compressor -> limitador suave -> ganho mestre. Bipes, buzina e palmas entram antes do compressor.
// ---------------------------------------------------------------------------------------------
async function build(ctx,off){
 const comp=ctx.createDynamicsCompressor();comp.threshold.value=-15;comp.knee.value=12;comp.ratio.value=3;comp.attack.value=.008;comp.release.value=.25;
 const pre=ctx.createGain();pre.gain.value=.8;                       // o compressor aplica ganho de compensação; isto mantém a folga
 const lim=ctx.createWaveShaper();{const n=2049,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1,a=Math.abs(x);c[i]=Math.sign(x)*(a<.5?a:.5+.28*Math.tanh((a-.5)/.28))}lim.curve=c} // teto 0,78 (com o mestre: -3 dB)
 const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=45;hp.Q.value=.6;
 const master=ctx.createGain();master.gain.value=0;
 const bus=ctx.createGain(),fx=ctx.createGain();bus.connect(hp);fx.connect(hp);hp.connect(comp);comp.connect(pre);pre.connect(lim);lim.connect(master);master.connect(ctx.destination);
 const P=new Float32Array(NP);let send,kind,tocar=null;
 try{if(!ctx.audioWorklet||!window.AudioWorkletNode)throw 0;
  // blob: falha em file:// (origem nula); data: serve de reserva
  const u=URL.createObjectURL(new Blob([WSRC],{type:'application/javascript'}));try{await ctx.audioWorklet.addModule(u)}catch(e1){await ctx.audioWorklet.addModule('data:application/javascript;charset=utf-8,'+encodeURIComponent(WSRC))}finally{URL.revokeObjectURL(u)}
  const mk=fila=>{const n=new AudioWorkletNode(ctx,'pk-som',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],processorOptions:{fila}});n.connect(bus);return n};
  if(off){const F=[];send=t=>F.push([t,P.slice()]);tocar=()=>mk(F)}else{const pt=mk(null).port;send=()=>pt.postMessage(P)}kind='worklet';
 }catch(e){ // sem AudioWorklet (página em http que não é localhost): mesma síntese num ScriptProcessor
  const mesa=mkMesa(ctx.sampleRate,MAPA),sp=ctx.createScriptProcessor(1024,0,2);let Q=P.slice();sp.onaudioprocess=ev=>{const o=ev.outputBuffer;mesa.render(o.getChannelData(0),o.getChannelData(1),o.length,Q)};sp.connect(bus);
  send=()=>{Q=P.slice()};kind='script'}
 // sons de programa (bipes, buzina, palmas): cada nó se desliga sozinho no fim; cala() derruba os que estiverem soando (pausa, salto, desligar)
 const vivos=new Set(),toca=(src,t,dur,pais)=>{const v={src,g:pais};vivos.add(v);src.onended=()=>{vivos.delete(v);try{src.disconnect();for(const p of pais)p.disconnect()}catch(e){}};src.start(t);src.stop(t+dur)};
 const cala=()=>{if(!vivos.size)return;const t=ctx.currentTime;for(const v of vivos){const g=v.g[v.g.length-1].gain;try{g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+.06);v.src.stop(t+.08)}catch(e){}}};
 let clap=null;const mkClap=()=>{if(clap)return clap;const sr=ctx.sampleRate,n=(sr*3)|0;clap=ctx.createBuffer(2,n,sr);let s=7;const r=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296};
  for(let c=0;c<2;c++){const d=clap.getChannelData(c);for(let k=0;k<420;k++){const u=r(),t0=((.04+u*.9)*n)|0,len=(sr*(.012+r()*.02))|0,a=(.3+r()*.7)*Math.sin(Math.PI*Math.pow(u,.7));let lp=0;const f=.25+r()*.5;for(let i=0;i<len&&t0+i<n;i++){lp+=((r()*2-1)-lp)*f;d[t0+i]+=lp*a*Math.exp(-i/(len*.22))}}}return clap};
 const beep=(t,f,dur,vol)=>{[[f,1],[f*2,.22],[f*3,.1]].forEach(q=>{const o=ctx.createOscillator(),g=ctx.createGain(),v=vol*q[1];o.frequency.value=q[0];g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.setValueAtTime(v,t+Math.max(.008,dur-.03));g.gain.linearRampToValueAtTime(0,t+dur);o.connect(g);g.connect(fx);toca(o,t,dur+.02,[g])})};
 const finish=t=>{ // buzina de ar (duas notas) + aplausos curtos
  [349,438,351.5].forEach(f=>{const o=ctx.createOscillator(),lp=ctx.createBiquadFilter(),g=ctx.createGain();lp.type='lowpass';lp.frequency.value=1700;lp.Q.value=1.2;g.gain.setValueAtTime(0,t);
   [[0,.34],[.5,.8]].forEach(q=>{const a=t+q[0];g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.11,a+.03);g.gain.setValueAtTime(.11,a+q[1]-.08);g.gain.linearRampToValueAtTime(0,a+q[1])});
   o.type='sawtooth';o.frequency.setValueAtTime(f*.97,t);o.frequency.linearRampToValueAtTime(f,t+.08);o.connect(lp);lp.connect(g);g.connect(fx);toca(o,t,1.5,[lp,g])});
  const b=ctx.createBufferSource(),bf=ctx.createBiquadFilter(),bg=ctx.createGain();b.buffer=mkClap();bf.type='bandpass';bf.frequency.value=1500;bf.Q.value=.5;bg.gain.value=.16;b.connect(bf);bf.connect(bg);bg.connect(fx);toca(b,t+.25,3,[bf,bg])};
 return{ctx,master,P,send,tocar,kind,beep,finish,cala,vivos,ctl:mkCtl(P,send,beep,finish,cala)}}

// ---------------------------------------------------------------------------------------------
// Controle: lê a simulação (PK) a cada passo (~30 Hz) e escreve o vetor P. Não aloca.
// ---------------------------------------------------------------------------------------------
// Limiares da deriva (rad): liga acima de D1, só desliga abaixo de D0 (histerese); D2 = deriva cheia; DC..DE = o chiado abre.
const D1=.09,D0=.065,D2=.16,DC=.13,DE=.2;
let corteAviso=0; // o núcleo avisou um corte de câmera
function mkCtl(P,send,beep,finish,cala){
 const E=[],slot=[null,null,null,null],sg=[0,0,0,0],top=[null,null,null];let pt=null,pon=-1,pcam=null,pfoc=null,pex=0,pez=0,arma=false,vtop=0,first=true,tyk=null,tyw=0,pplay=false,psal=-1,pmode=null,enc=0,prate=1,ncut=0,nsop=0,pca=0,tm=0,fm=0,lxE=0,pubE=0,mudo=false;
 const hash=n=>{let h=7;for(const c of String(n))h=(h*31+c.charCodeAt(0))>>>0;return h%1000/1000};
 const novo=k=>({k,h:hash(k.n),v:0,rpm:1800,ld:0,d:0,dop:1,tn:.93+.14*hash(k.n),g:0,pan:0,fc:9000,nr:1,es:.5,ec:0,ed:.09,nw:1,fim:false,vid:1,par:0,on:false,lkT:0,sl:0,br:0,lk:0,kb:0,of:0,hz:0,vn:0,ch:0,ty:0,lado:0});
 const vivo=e=>{for(let i=0;i<E.length;i++)if(E[i]===e)return true;return false},quer=e=>e===top[0]||e===top[1]||e===top[2];
 const pneu=(j,e,w)=>{const o=TY+j*TQ;if(!e||w<=0){for(let i=0;i<6;i++)if(i!==4)P[o+i]=0;return}
  P[o]=e.sl*w*(1-.4*e.ch);P[o+1]=e.br*w;P[o+2]=e.lk*w;P[o+3]=e.kb*w;P[o+4]=e.hz*e.dop;P[o+5]=e.of*w*.62;P[o+6]=e.vn;P[o+7]=cl(e.pan+e.lado,-.8,.8);P[o+8]=Math.min(e.fc,3000);P[o+9]=e.ch};
 return function step(dt,time){
  const ks=PK.ks,mode=PK.mode,cam=PK.cam,t=PK.t,rate=PK.rate||1,play=PK.play&&dt>0,seq=PK.seq;if(!ks||!ks.length)return;const nk=ks.length;
  // encerramento: a corrida acabou sozinha (não foi pausa): motores desligam um a um nos boxes e o ambiente fica mais um pouco
  if(PK.play||mode!=='replay'||pmode!==mode||pt==null||t<pt-1e-6)enc=0;
  else if(pplay&&!PK.play){let f=PK.fim||0;if(!f)for(let i=0;i<nk;i++)if(ks[i].d&&ks[i].d.fin>f)f=ks[i].d.fin;if(f&&t>=f-.05)enc=150}
  pplay=PK.play;pmode=mode;const anda=play||enc>0&&dt>0;if(enc>0)enc=Math.max(0,enc-dt);
  if(!anda){if(!mudo){mudo=true;cala();P[MG]=0;send(time)}pt=t;return}        // pausado: um aviso e mais nada
  const volta=mudo;mudo=false;const sim=dt*rate;
  if(!vtop){let m=0;const V=PK.vel;for(let i=0;i<V.length;i++)if(V[i]>m)m=V[i];vtop=m*(PK.TT/53)*(1000/PK.LEN)}
  // salto no tempo: regra única do núcleo (contador PK.saltos, porque aqui não se lê todo quadro); sem ela, t andou diferente do que o ritmo manda
  const jump=first||volta||pt==null||(PK.saltos!==undefined?PK.saltos!==psal:play&&(t<pt-1e-6||Math.abs(t-pt-sim)>.3+sim*.6));
  psal=PK.saltos;if(jump&&!first)cala();
  // ---- largada: um bipe por luz, bipe longo e agudo quando apagam (só andando para a frente, sem salto, nunca no replay) ----
  const on=mode==='replay'&&t<0?cl(Math.floor(t+5)+1,0,5):0;
  if(play&&!first&&mode==='replay'&&seq!=='replay'&&rate<9){const d=Math.max(.05,Math.min(.12,.5/rate));
   if(on>0&&on!==pon&&(on===pon+1&&!jump||on===1&&t<-4.5))beep(time,880,d,.22);
   if(!jump&&pon>0&&on===0&&pt<0&&t>=0)beep(time,1320,Math.min(.6,Math.max(.15,.4/rate)),.24)}
  pon=on;
  // ---- ouvinte: a câmera é o microfone ----
  const ex=PK.eye.x,ey=PK.eye.y,ez=PK.eye.z,fp=acha(ks,PK.foc),fd=fp?Math.hypot(fp.x-ex,fp.z-ez,ey-.4):1e9,close=(cam==='atras'||cam==='cabine')&&fd<16,cab=cam==='cabine'&&fd<3;let fx=PK.look.x-ex,fy=PK.look.y-ey,fz=PK.look.z-ez;const D=Math.sqrt(fx*fx+fy*fy+fz*fz)||1;fx/=D;fy/=D;fz/=D;
  let rx=-fz,rz=fx;const rl=Math.sqrt(rx*rx+rz*rz);if(rl<.05){rx=1;rz=0}else{rx/=rl;rz/=rl}
  const fn=PK.foc,mx=ex-pex,mz=ez-pez,pulo=Math.sqrt(mx*mx+mz*mz)>(close?8+30*sim:6),cut=jump||corteAviso>0||cam!==pcam||close&&fn!==pfoc||pulo;corteAviso=0;pcam=cam;pfoc=fn;pex=ex;pez=ez;if(cut)ncut=(ncut+1)%1e6;
  const alto=close?0:ss(80,150,D),R=close?12:14+.5*Math.max(0,D-60),hf=Math.tan((PK.C.fov||46)*Math.PI/360)*(PK.C.aspect||1.5),sh=Math.max(.2,hf/Math.sqrt(1+hf*hf)),longe=Math.max(60,D*1.6);
  // eco: só com o microfone perto da fachada dos boxes e o kart passando na frente dela
  const bx=PK.boxes&&PK.boxes.eixo;let le=0,ox=0,oz=0,bdx=0,bdz=0,bl=0,la=0,lc=0;if(bx){ox=bx.o[0];oz=bx.o[1];bdx=bx.d[0];bdz=bx.d[1];bl=bx.len;const X=ex-ox,Z=ez-oz;la=X*bdx+Z*bdz;lc=Z*bdx-X*bdz-ZF;const u=la<0?-la:la>bl?la-bl:0;le=(1-alto)*(1-ss(22,75,Math.sqrt(u*u+lc*lc)))}
  E.length=nk;let foc=null;for(let i=0;i<nk;i++){let e=E[i];if(!e||e.k!==ks[i])e=E[i]=novo(ks[i]);if(!foc&&ks[i].n===fn)foc=e}if(!foc)foc=E[0]||null;
  top[0]=top[1]=top[2]=null;const luz=on/5;
  for(let i=0;i<nk;i++){const s=E[i],k=s.k,q=k.g.userData.q;if(!q)continue;
   const fim=!!(k.fim||(mode==='replay'&&k.d&&k.s>=k.d.laps)),nw=jump||s.nw;
   const vr=Math.max(0,q.v*(PK.TT/Math.max(k.lt,1e-3))*(1000/PK.LEN)),still=vr<.6,brk=q.brk||0;
   // carga do motor: o pé do piloto; depois da bandeirada, volta de desaceleração sem acelerar
   const acc=nw?0:(vr-s.v)/Math.max(sim,1e-3);s.v=vr;let ldT=still?0:q.thr!=null?cl(q.thr*1.15*(1-2.5*brk),0,1):cl(.86+acc*.3,0,1);if(fim)ldT*=.35;s.ld=nw?ldT:s.ld+(ldT-s.ld)*cl(dt*(ldT>s.ld?9:14),0,1);
   // boxes: estacionou, espera a vez e desliga (um a um)
   if(fim&&still){s.par+=dt;const lim=.3+(k.d&&k.d.pos||i+1)*.24;if(nw&&enc<=0&&s.par<=dt)s.vid=0;else if(s.par>lim)s.vid=Math.max(0,s.vid-dt/.7)}else{s.par=0;s.vid=1}
   // rotação: relação fixa (topo ~3.900 rpm) com embreagem centrífuga patinando abaixo de ~2.400; no grid, o giro sobe a cada luz
   const grid=still&&mode==='replay'&&t<.4&&t>-5.2?luz*(.55+.45*Math.sin(t*(5+3*s.h)+s.h*40))*620:0;
   const rT=s.vid<1?500+1300*s.vid:cl(Math.max(3900*vr/vtop,still?1800+grid:1850+550*s.ld),1750,4050);
   if(nw)s.rpm=rT;else{const m=(rT>s.rpm?2600:3200)*dt*Math.min(rate,4);s.rpm+=cl(rT-s.rpm,-m,m)}
   // geometria em relação ao ouvinte
   const dx=q.x-ex,dz=q.z-ez,d2=Math.sqrt(dx*dx+dz*dz),d=Math.sqrt(d2*d2+(ey-.4)*(ey-.4)),own=close&&s===foc;
   const vrad=cut||s.nw||!play?0:(d-s.d)/Math.max(sim,1e-3);s.d=d;
   const dopT=own?1:343/(343+cl(vrad,-32,32));s.dop=cut||s.nw?dopT:s.dop+(dopT-s.dop)*cl(dt*16,0,1);
   const side=(dx*rx+dz*rz)/(d2+.5),front=dx*fx+dz*fz;s.pan=own?(cab?.1:0):cl(front>0?side/sh:Math.sign(side),-1,1)*.78;
   // distância: volume (cheio até ~5 m, some depois de ~60 m) e timbre (o ar e o chão comem os agudos; perto, mecânica; longe, só escape)
   const q0=R/(R+Math.max(0,d-4)),g=Math.pow(q0,1.35)*(s===foc?1.12:1-(1-alto)*ss(longe*.7,longe*1.5,d))*(1-.25*alto);
   s.g=(own?1:g*(close?.62:1))*s.vid*(fim?.7:1)*(mode==='fantasma'&&i>0?.7:1);
   s.fc=own?12000:cl(14000/(1+Math.pow(d/20,1.35)),900+400*alto,13000);if(cab&&!own)s.fc=Math.min(s.fc,2500);
   s.nr=own?1:1/(1+d*d/90);const ha=Math.sin(q.a),hc=Math.cos(q.a);s.es=own?(cab?.45:1):.5+.5*(dx*ha+dz*hc)/(d2+.5); // 1 = ouvinte atrás do kart
   s.ec=0;if(le>0){const X=q.x-ox,Z=q.z-oz,a=X*bdx+Z*bdz,c=Z*bdx-X*bdz-ZF,u=a<0?-a:a>bl?a-bl:0,h=c<0?0:c;s.ec=le*(1-ss(10,42,Math.sqrt(u*u+h*h)));
    if(s.ec>0){const y=a-la,z1=c-lc,z2=-c-lc;s.ed=cl((Math.sqrt(y*y+z2*z2)-Math.sqrt(y*y+z1*z1))/343,.028,.22)}}
   // ---- pneus: kart de aluguel não canta o tempo todo; arrasto grave no limite, chiado só com erro ou escapada ----
   const sl=Math.abs(q.slip||0),off=cl(q.off||0,0,1),vn=cl(vr/19,0,1.1),mv=ss(3,7,vr);s.vn=vn;s.lado=own?-.22*cl((q.ay||0)/1.4,-1,1):0;
   s.on=sl>(s.on?D0:D1)&&vr>4;s.sl=s.on&&!fim?mv*(.25+.75*ss(D0,D2,sl))*(.7+.3*vn):0;s.ch=Math.max(ss(DC,DE,sl),off*.5);
   s.br=vr<.6?0:(.16*vn*vn+.7*ss(.12,.85,brk)*Math.sqrt(vn)*mv);
   const lk=!nw&&brk>.7&&(sl>.085||brk>.95)&&vr>5;s.lkT=lk?s.lkT+sim:0;s.lk=lk?ss(.65,1,brk)*(.2+.6*Math.exp(-s.lkT/.25))*(.6+.4*vn):0;
   s.kb=ss(.16,.6,q.bump||0)*mv*(.55+.45*vn);s.hz=vr*(PK.LEN/1000)/.25;s.of=off*mv*(.4+.6*vn);
   s.ty=s.g*(s.sl+s.br*.6+s.lk+s.kb+s.of);s.nw=0;
   if(s!==foc&&s.g>.003){if(!top[0]||s.g>top[0].g){top[2]=top[1];top[1]=top[0];top[0]=s}else if(!top[1]||s.g>top[1].g){top[2]=top[1];top[1]=s}else if(!top[2]||s.g>top[2].g)top[2]=s}}
  if(enc>20){let v=0;for(let i=0;i<nk;i++)v+=E[i].vid;if(v<=0)enc=20}
  // ---- vozes: 0 = assunto da câmera; 1..3 = os mais fortes entre os outros (troca só com a voz em silêncio, ou no corte) ----
  slot[0]=foc;
  for(let i=1;i<NV;i++){const e=slot[i];if(e){const a=vivo(e);if((!a||!quer(e)||e===foc)&&(sg[i]<.004||cut||!a||e===foc))slot[i]=null}}
  for(let j=0;j<3;j++){const e=top[j];if(!e||slot[1]===e||slot[2]===e||slot[3]===e)continue;for(let i=1;i<NV;i++)if(!slot[i]){slot[i]=e;sg[i]=0;break}}
  // ---- ritmo: rápido = motores baixos e abafados, sem pneu; muito rápido = só ambiente; lento = giro cai até uma oitava, agudos fecham ----
  const lr=Math.log(rate),eng=rate<=1.5?1:rate<=4?Math.pow(10,-.6*(lr-.405)/.981):.251*(1-ss(4,14,rate)),tyr=1-ss(1.6,3.5,rate),len=rate<.95?cl(-lr/1.05,0,1):0;
  P[PIT]=rate<1?Math.max(.5,Math.pow(rate,.65)):1;P[ABF]=len>0?16000*Math.pow(.075,len):rate>1.5?16000*Math.pow(.12,cl((lr-.405)/.981,0,1)):20000;
  if(rate<.95&&prate>=.95&&!first&&!volta)nsop=(nsop+1)%1e6;prate=rate;P[SOP]=nsop;
  const fme=enc>0?Math.min(1,enc/6):1,lup=(1+.7*len)*fme;let se=0,sd=0;const nf=1-.2*alto;
  for(let i=0;i<NV;i++){const s=slot[i],o=i*VQ;if(!s){P[o+2]=0;sg[i]=0;continue}
   const tg=i&&!quer(s)?0:s.g;sg[i]=i===0||cut?tg:sg[i]+(tg-sg[i])*cl(dt*12,0,1);const g=sg[i]*eng*nf*lup*(i?.84:1);
   P[o]=s.rpm*s.dop;P[o+1]=s.ld;P[o+2]=g;P[o+3]=s.pan;P[o+4]=s.fc;P[o+5]=s.tn;P[o+6]=s.nr;P[o+7]=s.es;P[o+8]=s.ec;const w=s.ec*g;se+=w;sd+=w*s.ed}
  // ---- pelotão: quem ficou sem voz própria continua audível no conjunto (e o que perde a voz passa para cá sem sumir) ----
  {let j=0,sw=0,sp=0,sf=0,sx=0;for(let i=0;i<nk&&j<NK;i++){const s=E[i];if(s===slot[0])continue;let f=1;for(let v=1;v<NV;v++)if(slot[v]===s)f=s.g>0?1-cl(sg[v]/s.g,0,1):0;const g=s.g*f*eng*nf*lup*.8;P[PQ+j*2]=s.rpm*s.dop;P[PQ+j*2+1]=g;j++;sw+=g;sp+=g*s.pan;sf+=g*s.fc;sx+=g*s.ec}
   for(;j<NK;j++)P[PQ+j*2+1]=0;if(sw>1e-5){P[PG]=sp/sw;P[PG+1]=sf/sw;P[PG+2]=sx/sw}}
  P[ECO]=le>0&&se>1e-4?.36:0;if(se>1e-4){P[ECD]=sd/se;const cx=ox+bdx*cl(la,0,bl)-ex,cz=oz+bdz*cl(la,0,bl)-ez;P[ECP]=cl((cx*rx+cz*rz)/(Math.sqrt(cx*cx+cz*cz)+.5),-.8,.8)}
  // ---- pneus: voz 0 = assunto; voz 1 = o vizinho com pneu mais audível (troca passando pelo silêncio) ----
  const dn=.92;pneu(0,foc,foc?foc.g*tyr*dn*(1-alto):0);
  let viz=null;for(let j=0;j<3;j++){const e=top[j];if(e&&(!viz||e.ty>viz.ty))viz=e}
  if(tyk!==viz&&(cut||!tyk||!vivo(tyk)||tyk===foc||tyw<.02||viz&&viz.ty>tyk.ty*1.6)){if(tyw<.02||cut||!tyk){tyk=viz;tyw=cut?1:0}else tyw=Math.max(0,tyw-dt*5)}else tyw=Math.min(1,tyw+dt*8);
  pneu(1,tyk&&tyk!==foc?tyk:null,tyk?tyk.g*.7*tyw*tyr*dn*(1-alto):0);
  // ---- ambiente por câmera, hora e momento ----
  const hr=PK.luz&&PK.luz.hora||'dia',nt=hr==='noite'?1:hr==='tarde'?.25:0,vf=foc?cl(foc.v/22,0,1):0,v2=vf*vf;
  // público: junto aos boxes; mais animado no grid, na bandeirada e no resultado
  let ven=null;if(mode==='replay')for(let i=0;i<nk;i++)if(ks[i].d&&ks[i].d.pos===1){ven=ks[i];break}
  const tf=ven?t-ven.d.fin:-1e9;let pb=mode==='replay'?.32:.14;if(mode==='replay'&&t<2)pb=.7;if(tf>0)pb=Math.max(pb,1-.55*ss(4,20,tf/Math.max(1,rate*.7)));if(enc>0)pb=.6;pb*=(.35+.65*le)*(nt===1?.8:1);
  P[WD]=cab?.6:close?.8:.7+.55*alto;P[WC]=cab?v2:close?.3*v2:0;P[CAB]=cab?1:close?.3:0;
  P[AMB]=(rate<.95?.5:1.5)*fme;P[DIA]=nt>0?1-nt:1;P[NOI]=nt;P[PUB]=pb*(1-.5*alto);P[ALT]=mode==='replay'?(t<1||tf>1||enc>0?1:.45)*(.4+.1*alto+.6*le):.3;
  P[MG]=1;P[CUT]=ncut;send(time);
  // ---- bandeirada do vencedor: uma vez por passagem para a frente; o replay em câmera lenta não repete a buzina ----
  if(ven&&seq!=='replay'){if(jump)arma=t<ven.d.fin;else if(arma&&t>=ven.d.fin){arma=false;if(play&&rate<9)finish(time)}else if(t<ven.d.fin)arma=true}
  pt=t;first=false}}
const acha=(ks,n)=>{for(let i=0;i<ks.length;i++)if(ks[i].n===n)return ks[i].g.userData.q;return null};
const ZF=5.5; // m: distância da fachada ao eixo do galpão (origem de PK.boxes.eixo), rumo à pista

// ---------------------------------------------------------------------------------------------
// Ligar, desligar e SER OUVIDO.
// No iPhone o Web Audio sozinho cai na categoria "ambiente", que a chave lateral de silencioso cala. Dois contornos:
//  1) navigator.audioSession.type='playback' (Safari 16.4+). Dentro de iframe sem permissão de microfone o Safari ignora isso sem avisar;
//     por isso lemos o valor de volta para saber se pegou.
//  2) reserva: um <audio> com arquivo próprio e mudo (mudo.wav), tocando em laço enquanto o som da pista está ligado: põe a página na
//     categoria "reprodução", que a chave não cala. Começa no mesmo toque.
// ---------------------------------------------------------------------------------------------
let G=null,want=false,busy=null,offT=0,ativo=true,estado=AC?'desligado':'indisponivel';const VOL=.9,ouve=[];
const CH='kart.som',le=()=>{try{return localStorage.getItem(CH)}catch(e){return null}},grava=v=>{try{localStorage.setItem(CH,v)}catch(e){}};
const diz=e=>{if(e===estado)return;estado=e;for(let i=0;i<ouve.length;i++)try{ouve[i](e)}catch(x){console.warn(x)}};
const MACA=/iP(hone|ad|od)/.test(navigator.userAgent)||/Mac/.test(navigator.platform||'')&&(navigator.maxTouchPoints||0)>1;
const sessao=on=>{try{const a=navigator.audioSession;if(!a)return false;a.type=on?'playback':'auto';return a.type==='playback'}catch(e){return false}};
const wavMudo=()=>{const n=8000,b=new ArrayBuffer(44+n*2),v=new DataView(b),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,16000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);return b};
let calado=null,fonte=0,querM=false;
const mudo=on=>{querM=on;if(!on){if(calado)calado.pause();return}
 if(!calado){calado=document.createElement('audio');calado.loop=true;calado.preload='auto';calado.setAttribute('playsinline','');calado.setAttribute('x-webkit-airplay','deny');calado.disableRemotePlayback=true;calado.src='mudo.wav';
  calado.onerror=()=>{if(fonte++)return;calado.src=URL.createObjectURL(new Blob([wavMudo()],{type:'audio/wav'}));if(querM){const p=calado.play();p&&p.catch(()=>{})}}} // arquivo ausente ou servidor sem trechos: mesma coisa, feita na hora
 if(calado.paused){const p=calado.play();p&&p.catch(()=>{})}};
const categoria=on=>{const ok=sessao(on);mudo(on&&(PK.som.forcaMudo||MACA&&!ok))};
const confere=()=>{if(!want||!ativo||document.hidden)return;if(!G)return diz(busy?'ligando':'toque');diz(G.ctx.state==='running'||sus?'ligado':'toque')};
const start=()=>{if(!AC)return;clearTimeout(offT);categoria(true);
 try{if(!G&&!busy){diz('ligando');const ctx=new AC({latencyHint:'balanced'});ctx.onstatechange=()=>setTimeout(confere,250);
   busy=build(ctx).then(g=>{G=g;busy=null;if(want){fade(true);setTimeout(confere,400)}else ctx.suspend()}).catch(e=>{busy=null;want=false;diz('indisponivel');console.warn('Som indisponível',e)});ctx.resume&&ctx.resume().catch(()=>{})}
  else if(G){G.ctx.resume&&G.ctx.resume().catch(()=>{});fade(true);setTimeout(confere,400)}}catch(e){want=false;diz('indisponivel');console.warn('Som indisponível',e)}};
const fade=on=>{if(!G)return;const g=G.master.gain,t=G.ctx.currentTime;try{g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(on?VOL:0,t+(on?.6:.2))}catch(e){g.value=on?VOL:0}};
const stop=()=>{diz('desligado');clearTimeout(offT);fade(false);offT=setTimeout(()=>{if(want)return;categoria(false);if(G){G.cala();G.P[MG]=0;G.send(G.ctx.currentTime);G.ctx.suspend&&G.ctx.suspend().catch(()=>{})}},300);if(!G)categoria(false)};
// Controle a ~30 Hz; vigia: se o laço parar ou a página ficar pausada, silencia e depois suspende o áudio (custo zero).
let ac=0,ult=0,vig=0,sus=false,quieto=0,preso=0,rel=-1;const HZ=1/31;
const dorme2=()=>{sus=true;G.ctx.suspend&&G.ctx.suspend().catch(()=>{});if(calado)calado.pause()},acorda2=()=>{sus=false;quieto=0;G.ctx.resume&&G.ctx.resume().catch(()=>{});if(querM)mudo(true)};
PK.HOOK.frame.push(dt=>{if(!want||!G||!dt)return;ult=performance.now();
 if(sus&&PK.play)acorda2();
 if(G.ctx.state!=='running'){ac=0;return}
 ac+=dt;if(ac<HZ&&PK.play&&!corteAviso)return;const h=ac;ac=0;try{G.ctl(h,G.ctx.currentTime)}catch(e){want=false;clearInterval(vig);G.P[MG]=0;G.send(0);stop();console.warn('Som desligado por erro',e)}});
if(PK.HOOK.corte)PK.HOOK.corte.push(()=>{corteAviso=1});
const vigia=()=>{if(!want||!G||sus)return;const rodando=G.ctx.state==='running';if(performance.now()-ult>700&&G.P[MG]){G.cala();G.P[MG]=0;G.send(G.ctx.currentTime)}
 // o Safari às vezes volta de uma ligação "rodando" com o relógio parado: suspende e retoma; se nem assim, refaz no próximo toque
 if(rodando&&!document.hidden){const c=G.ctx.currentTime;preso=c===rel?preso+1:0;rel=c;if(preso===3)G.ctx.suspend().then(()=>G&&G.ctx.resume()).catch(()=>{});if(preso>=8){preso=0;try{G.ctx.close().catch(()=>{})}catch(e){}G=null;diz('toque');return}}
 quieto=G.P[MG]?0:quieto+1;if(quieto>=4&&!document.hidden&&rodando)dorme2()};
// acorda: o Safari só solta o áudio dentro de um toque e o interrompe em ligação, troca de aba ou bloqueio ('interrupted')
const acorda=()=>{if(!want||!ativo||document.hidden)return;if(!G){if(!busy)start();return}if(sus)return;if(querM)mudo(true);if(G.ctx.state!=='running'&&G.ctx.resume){G.ctx.resume().catch(()=>{});fade(true)}setTimeout(confere,350)};
const toque=()=>{if(want&&(!G||G.ctx.state!=='running'||querM&&calado&&calado.paused))acorda()};
for(const n of['touchend','pointerup','click','keydown'])document.addEventListener(n,toque,{capture:true,passive:true});
const dorme=on=>{ativo=on;if(!G)return;if(on&&!document.hidden)acorda();else{G.cala();G.P[MG]=0;G.send(G.ctx.currentTime);G.ctx.suspend&&G.ctx.suspend().catch(()=>{});if(calado)calado.pause()}};
PK.HOOK.ativo.push(dorme); // o laço parou (aba oculta, app escondeu a pista): silêncio na hora
addEventListener('pageshow',e=>{if(e.persisted)acorda()});
addEventListener('pagehide',e=>{if(calado)calado.pause();if(e.persisted)return;want=false;clearInterval(vig);if(G&&G.ctx.close)G.ctx.close().catch(()=>{});G=null});
const muda=on=>{want=on;grava(on?'1':'0');clearInterval(vig);sus=false;quieto=preso=0;if(on)vig=setInterval(vigia,500);on?start():stop()};
let botao=null;

// Render offline (teste): avança a simulação com pista.go e grava seg segundos. Devolve {buf, log} (log = estado por passo).
PK.som={NP,MAPA,mkMesa,build,aoMudar:ouve,forcaMudo:false,get on(){return want},get estado(){return estado},get escolheu(){return le()!==null},get kind(){return G&&G.kind},get state(){return G&&G.ctx.state},get vivos(){return G?G.vivos.size:0},get mudoTocando(){return !!calado&&!calado.paused},
 // chamar direto dentro do toque
 liga:v=>{if(!AC)return;v=!!v;if(v===want){if(v)acorda();return}if(botao)botao.click();else muda(v)},alterna:()=>PK.som.liga(!want),
 offline:async(o)=>{o=Object.assign({t0:10,seg:10,rate:1,hz:30,sr:48000},o||{});const OC=window.OfflineAudioContext||window.webkitOfflineAudioContext,ctx=new OC(2,(o.seg*o.sr)|0,o.sr),g=await build(ctx,true),h=1/o.hz,log=[];
  g.master.gain.setValueAtTime(0,0);g.master.gain.linearRampToValueAtTime(VOL,.3);
  if(o.go)window.pista.go(Object.assign({},o.go,{t:o.t0,play:true}));
  const n=Math.round(o.seg*o.hz);for(let i=0;i<n;i++){const tt=o.tf?o.tf(i*h):o.t0+i*h*o.rate;if(o.antes)o.antes(i*h);window.pista.go({t:tt,play:!(o.pf&&o.pf(i*h))});
   g.ctl(h,i*h+.0001);if(o.P)o.P(g.P);if(o.log!==false){const k=PK.ks.find(k=>k.n===PK.foc)||PK.ks[0],q=k.g.userData.q;log.push([i*h,PK.t,q.v*(PK.TT/k.lt)*(1000/PK.LEN)*3.6,q.k])}}
  if(g.tocar)g.tocar();const buf=await ctx.startRendering();return{buf,log,kind:g.kind,vivos:g.vivos.size}},
 corte:()=>{corteAviso=1},
 wav:buf=>{const n=buf.length,c=buf.numberOfChannels,b=new ArrayBuffer(44+n*c*2),v=new DataView(b),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};w(0,'RIFF');v.setUint32(4,36+n*c*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,c,true);v.setUint32(24,buf.sampleRate,true);v.setUint32(28,buf.sampleRate*c*2,true);v.setUint16(32,c*2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*c*2,true);
  const ch=[];for(let i=0;i<c;i++)ch.push(buf.getChannelData(i));let pk=0;for(let i=0;i<n;i++)for(let j=0;j<c;j++){const x=ch[j][i];pk=Math.max(pk,Math.abs(x));v.setInt16(44+(i*c+j)*2,Math.max(-1,Math.min(1,x))*32767,true)}
  const u=new Uint8Array(b);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return{b64:btoa(s),peak:pk}}};
if(AC){botao=PK.toggle('Som',le()==='1',muda);botao.title='Liga o som do motor, da largada e do ambiente (som sintetizado)';botao.setAttribute('aria-label','Som');
 // quem já escolheu ouvir: a página fica pronta e o primeiro toque em qualquer lugar solta o som
 if(le()==='1'){want=true;vig=setInterval(vigia,500);diz('toque')}}
})();
