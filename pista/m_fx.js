// m_fx.js — efeitos guiados pelo estado do kart (g.userData.q, produzido por DIN no index.html):
// poeira na zebra/beira suja, fumaça leve de pneu (arrancada e travada), escape discreto, marcas de borracha, tremor da câmera
// e, à noite, a sombra dos karts sob os refletores.
// Tudo é encenação visual guiada pela física; nada aqui altera posição, tempo ou resultado.
// Custo: no máximo 2 draw calls de dia; à noite, +1 (sombras: 2 manchas por kart, 4 triângulos, só onde não há sombra de verdade). Partículas (2 triângulos cada): Baixa 60, Média 160, Alta 360, Ultra 700. Marcas (2 triângulos por trecho): 0/400/1000/2000.
// No celular: partículas 60/140/240/320 e marcas 0/300/700/1000.
// Vetores fixos, nada alocado por quadro; só o trecho que mudou vai para a placa.
(()=>{const PK=window.PK;if(!PK||PK.fx)return;
const {T3,S,HOOK}=PK,CEL=!!(PK.celular||PK.render&&PK.render.celular),NP=CEL?[60,140,240,320]:[60,160,360,700],NM=CEL?[0,300,700,1000]:[0,400,1000,2000],RAIO=[45,70,100,140],cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
let nv=PK.qual?PK.qual.n:2,sd=9;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
// ---------- partículas: quadradinhos instanciados virados para a câmera; a placa calcula o movimento a partir do nascimento ----------
const MX=NP[3],g=new T3.InstancedBufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
const at=n=>{const a=new T3.InstancedBufferAttribute(new Float32Array(MX*4),4);a.setUsage(T3.DynamicDrawUsage);g.setAttribute(n,a);return a},aP=at('iP'),aV=at('iV'),aC=at('iC'),aD=at('iD'),AT=[aP,aV,aC,aD]; // P=posição+nascimento, V=velocidade+vida, C=cor+opacidade, D=raio inicial, raio final, subida, giro
const U={uT:{value:0},uL:{value:new T3.Color(1,1,1)},fogColor:{value:new T3.Color()},fogNear:{value:1},fogFar:{value:1e4}};
const mt=new T3.ShaderMaterial({transparent:true,depthWrite:false,uniforms:U,
 vertexShader:`attribute vec4 iP,iV,iC,iD;uniform float uT;varying vec2 q;varying vec4 c;varying float vD;
void main(){float t=uT-iP.w,f=t/iV.w;q=position.xy;c=iC;if(f<0.||f>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
float fr=1.-exp(-t*2.6);vec3 p=iP.xyz+iV.xyz*fr/2.6;p.y+=iD.z*t;float r=mix(iD.x,iD.y,sqrt(f)),a=iD.w*(1.+f);
vec4 m=viewMatrix*vec4(p,1.);m.xy+=r*mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;vD=-m.z;c.a*=smoothstep(0.,.12,f)*(1.-f)*(1.-f)*smoothstep(.5,2.2,vD);gl_Position=projectionMatrix*m;}`,
 fragmentShader:`uniform vec3 uL,fogColor;uniform float fogNear,fogFar;varying vec2 q;varying vec4 c;varying float vD;
void main(){float d=length(q+.13*vec2(sin(q.y*5.+c.r*9.),cos(q.x*4.)));float a=c.a*smoothstep(1.,.1,d);if(a<.004)discard;
gl_FragColor=vec4(mix(c.rgb*uL,fogColor,smoothstep(fogNear,fogFar,vD)),a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
const PT_=new T3.Mesh(g,mt);PT_.frustumCulled=false;PT_.renderOrder=3;PT_.visible=false;PT_.matrixAutoUpdate=false;PT_.name='fx_particulas';S.add(PT_);
// trecho mexido desde o último envio: [s0,s1]; o envio usa uma faixa só, num objeto fixo (cresce se o quadro anterior ainda não foi enviado)
const faixa=a=>{const r={start:0,count:0};return(s,n)=>{s*=a.itemSize;n*=a.itemSize;if(a.updateRanges.length){const f=Math.max(s+n,r.start+r.count);s=Math.min(s,r.start);n=f-s}else a.updateRanges.push(r);r.start=s;r.count=n;a.needsUpdate=true}};
let ip=0,clk=0,vivo=-1,s0=1e9,s1=-1;aP.array.fill(-1e6);const manda=AT.map(faixa);
const solta=(x,y,z,vx,vy,vz,vida,cor,op,r0,r1,sobe)=>{const i=ip=(ip+1)%NP[nv],o=i*4,P=aP.array,V=aV.array,C=aC.array,D=aD.array;P[o]=x;P[o+1]=y;P[o+2]=z;P[o+3]=clk;V[o]=vx;V[o+1]=vy;V[o+2]=vz;V[o+3]=vida;C[o]=cor.r;C[o+1]=cor.g;C[o+2]=cor.b;C[o+3]=op;D[o]=r0;D[o+1]=r1;D[o+2]=sobe;D[o+3]=rnd()*6.28;if(i<s0)s0=i;if(i>s1)s1=i;if(clk+vida>vivo)vivo=clk+vida};
const TERRA=['#b9845a','#a8744c','#c4966c'].map(c=>new T3.Color(c)),OURO=['#ffd34d','#ffb800','#fff3b0'].map(c=>new T3.Color(c).multiplyScalar(1.7)),FUM=new T3.Color('#d6d6d8'),ESC=new T3.Color('#a9abb0');
// ---------- marcas de borracha: fila circular de trechos (os mais velhos são reaproveitados); vetores criados só a partir da Média ----------
let MA=null,gm=null,mP=null,mC=null,mandaP=null,mandaC=null,im=0,nm=0,m0=1e9,m1=-1;
const fazMarcas=()=>{const MM=NM[3];gm=new T3.BufferGeometry();mP=new T3.BufferAttribute(new Float32Array(MM*12),3);mC=new T3.BufferAttribute(new Uint8Array(MM*16).fill(255),4,true);mP.setUsage(T3.DynamicDrawUsage);mC.setUsage(T3.DynamicDrawUsage);mandaP=faixa(mP);mandaC=faixa(mC);
 const I=new Uint16Array(MM*6);for(let i=0;i<MM;i++){const o=6*i,v=4*i;I[o]=v;I[o+1]=v+1;I[o+2]=v+2;I[o+3]=v+2;I[o+4]=v+1;I[o+5]=v+3}gm.setIndex(new T3.BufferAttribute(I,1));gm.setAttribute('position',mP);gm.setAttribute('color',mC);
 MA=new T3.Mesh(gm,new T3.MeshBasicMaterial({color:'#08080a',vertexColors:true,transparent:true,depthWrite:false,side:T3.DoubleSide,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}));MA.frustumCulled=false;MA.matrixAutoUpdate=false;MA.renderOrder=0;MA.visible=false;MA.name='fx_marcas';S.add(MA)};
if(NM[nv])fazMarcas();
// trecho entre o par de pontos guardado em o[k..k+3] e o par novo (x0,z0)-(x1,z1), que passa a ser o guardado
const marca=(e,k,x0,z0,x1,z1,op0,op1)=>{const M=NM[nv],i=im,p=mP.array,c=mC.array,o=i*12,a=i*16;im=(im+1)%M;nm=Math.min(M,Math.max(nm,i+1));p[o]=e[k];p[o+2]=e[k+1];p[o+3]=e[k+2];p[o+5]=e[k+3];p[o+6]=x0;p[o+8]=z0;p[o+9]=x1;p[o+11]=z1;p[o+1]=p[o+4]=p[o+7]=p[o+10]=.041;c[a+3]=c[a+7]=op0*255;c[a+11]=c[a+15]=op1*255;if(i<m0)m0=i;if(i>m1)m1=i};
const limpaP=()=>{if(vivo<0)return;aP.array.fill(-1e6);s0=0;s1=MX-1;vivo=-1},limpaM=()=>{im=nm=0};
// ---------- sombra dos karts à noite: duas manchas alongadas por kart, para longe dos dois refletores que mais o iluminam ----------
// Cada mancha nasce sob o kart e se estica conforme a distância ao poste (lâmpada a 9 m); a força é a parte da luz que aquele refletor dá ali
// (a mesma poça de m_noite.js: centro 10 m à frente do poste, raio 34 m). Uma chamada, só com os refletores acesos e só para os karts que
// não recebem a sombra de verdade do m_luz.js (que cobre a vizinhança do kart em foco nos níveis altos). Nada é alocado por quadro.
const SK=16,gS=new T3.InstancedBufferGeometry();gS.setAttribute('position',new T3.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));gS.setIndex([0,1,2,0,2,3]);
const sA=new T3.InstancedBufferAttribute(new Float32Array(SK*8),4),sB=new T3.InstancedBufferAttribute(new Float32Array(SK*8),4);sA.setUsage(T3.DynamicDrawUsage);sB.setUsage(T3.DynamicDrawUsage);gS.setAttribute('iA',sA);gS.setAttribute('iB',sB);gS.instanceCount=0;
const US={fogNear:{value:1},fogFar:{value:1e4}},mS=new T3.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-5,uniforms:US,
 // iA = x, z do kart e direção da sombra · iB = comprimento, largura, força, recuo sob o kart
 vertexShader:`attribute vec4 iA,iB;varying vec2 q;varying float a,vD;void main(){q=vec2(position.x*2.,position.y);a=iB.z;vec2 d=iA.zw,p=iA.xy+d*(position.y*(iB.x+iB.w)-iB.w)+vec2(-d.y,d.x)*(position.x*iB.y*(1.+position.y*.4));vec4 m=viewMatrix*vec4(p.x,.046,p.y,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`,
 fragmentShader:`uniform float fogNear,fogFar;varying vec2 q;varying float a,vD;void main(){float l=1.-smoothstep(.35,1.,abs(q.x)),c=smoothstep(0.,.07,q.y)*(1.-smoothstep(.5,1.,q.y)),s=a*l*c*(1.-smoothstep(fogNear,fogFar,vD));if(s<.004)discard;gl_FragColor=vec4(0.,0.,.012,s);}`});
const SO=new T3.Mesh(gS,mS);SO.frustumCulled=false;SO.matrixAutoUpdate=false;SO.renderOrder=.9;SO.visible=false;SO.name='fx_sombra_noite';S.add(SO);HOOK.pronto&&HOOK.pronto.push(()=>{PK.compila&&PK.compila(SO)});
let pP=null,pC=new Float32Array(0); // centros das poças dos postes, refeitos só quando a lista de postes muda
function sombras(ks,nk,C){const N8=PK.noite,kk=N8?N8.k||0:0;if(!(kk>.02)||PK.mode==='fantasma'&&nk<2){gS.instanceCount=0;SO.visible=false;return}
 const P=N8.postes,np=P.length;if(!np){SO.visible=false;return}if(P!==pP||pC.length!==np*2){pP=P;pC=new Float32Array(np*2);for(let i=0;i<np;i++){const r=P[i][2]||0;pC[i*2]=P[i][0]+Math.sin(r)*10;pC[i*2+1]=P[i][1]+Math.cos(r)*10}}
 // onde o m_luz.js já faz sombra de verdade: computador na Alta e Ultra (todos os karts); uma cascata só (celular Alta/Ultra, computador Média) = perto do kart em foco.
 // (PK.luz.sombraDin fica com o valor do nível anterior quando o nível novo não tem cascata; por isso o nível entra na conta)
 const din=!!(PK.luz&&PK.luz.sombraDin)&&nv>=(CEL?2:1);if(din&&!CEL&&nv>=2){gS.instanceCount=0;SO.visible=false;return}
 let fx=0,fz=0;if(din){const f=PK.foc;let k=ks[0];for(let i=0;i<nk;i++)if(ks[i].n===f){k=ks[i];break}fx=k.g.position.x;fz=k.g.position.z}
 const A=sA.array,B=sB.array;let n=0;
 for(let i=0;i<nk&&n<SK*2;i++){const k=ks[i],g=k.g,u=g.userData,K=u.K;if(!g.visible||u.fantasma||K&&(!K.vis||K.px<7))continue;const x=g.position.x,z=g.position.z;
  if(din){const a=x-fx,b=z-fz;if(a*a+b*b<1156)continue}
  let w1=0,w2=0,i1=-1,i2=-1;for(let j=0;j<np;j++){const a=x-pC[j*2],b=z-pC[j*2+1],w=Math.exp(-5*(a*a+b*b)/1156);if(w>w1){w2=w1;i2=i1;w1=w;i1=j}else if(w>w2){w2=w;i2=j}}
  const tot=w1+w2+.2,ge=.85*kk*Math.min(1,(w1+w2)*2.2);
  for(let v=0;v<2;v++){const j=v?i2:i1,w=v?w2:w1;if(j<0||w<.03)continue;const dx=x-P[j][0],dz=z-P[j][1],D=Math.sqrt(dx*dx+dz*dz)||1,o=n++*4;A[o]=x;A[o+1]=z;A[o+2]=dx/D;A[o+3]=dz/D;B[o]=cl(.85+D*.125,1.5,6);B[o+1]=1.6;B[o+2]=ge*w/tot;B[o+3]=.4}}
 gS.instanceCount=n;SO.visible=n>0;if(n){sA.needsUpdate=true;sB.needsUpdate=true;if(S.fog){US.fogNear.value=S.fog.near??1;US.fogFar.value=S.fog.far??1e4}}}
// ---------- estado por kart (vetores fixos) ----------
const MK=16,O=Array.from({length:MK},()=>({k:null,x:0,z:0,e:new Float64Array(8),tem:false,md:0,op:0,ae:0})),esquece=()=>{for(let i=0;i<MK;i++)O[i].k=null};
let tA=NaN;const hs=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
const rm=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
HOOK.setup.push(()=>{esquece();limpaP();limpaM();tA=NaN});
PK.qual&&PK.qual.aoMudar.push(n=>{nv=n;ip=0;limpaP();limpaM();if(NM[n]&&!MA)fazMarcas()});
// posição no mundo de um ponto (x,z) do kart da vez
let qx=0,qz=0,co=1,se=0;const wx=(x,z)=>qx+x*co+z*se,wz=(x,z)=>qz-x*se+z*co;
const guarda=e=>{e[0]=wx(.715,-.66);e[1]=wz(.715,-.66);e[2]=wx(.565,-.66);e[3]=wz(.565,-.66);e[4]=wx(-.565,-.66);e[5]=wz(-.565,-.66);e[6]=wx(-.715,-.66);e[7]=wz(-.715,-.66)};
const quantas=r=>{const k=r,n=Math.floor(k);return n+(rnd()<k-n?1:0)};
HOOK.frame.push(dt=>{const ks=PK.ks,nk=Math.min(MK,ks.length),t=PK.t,rate=PK.rate,C=PK.C,modo=PK.mode,cam=PK.cam;let mov=false;const salto=typeof PK.salto==='boolean'?PK.salto:!(Math.abs(t-tA)<=Math.max(.4,dt*rate*1.8));tA=t; // regra única do núcleo (PK.salto); a conta antiga só vale sem ele
 const sim=Math.min(dt,.05)*rate;if(salto){esquece();limpaP()}
 for(let n=0;n<nk;n++){const k=ks[n],q=k.g.userData.q;if(!q)continue;const o=O[n];
  if(o.k!==k){o.k=k;o.x=q.x;o.z=q.z;o.tem=false;o.md=o.op=o.ae=0;continue}
  const dx=q.x-o.x,dz=q.z-o.z,ds=Math.sqrt(dx*dx+dz*dz);o.x=q.x;o.z=q.z;if(ds>1e-4)mov=true;if(!(dt>0)||modo==='fantasma'&&n>0)continue;
  const kmh=q.kmh??q.v*4,brk=q.brk??0,ax=q.ax??0,slip=Math.abs(q.slip??0),bump=q.bump??0,off=q.off??0,cx=q.x-C.position.x,cz=q.z-C.position.z,dc2=cx*cx+cz*cz,perto=dc2<RAIO[nv]*RAIO[nv];
  if(!NM[nv]&&!perto)continue;const a=k.g.rotation.y;co=Math.cos(a);se=Math.sin(a);qx=q.x;qz=q.z;
  const arr=ax>.12&&kmh<30&&kmh>.5&&modo==='replay'&&t<9?1-ss(14,30,kmh):0,trava=brk>.5&&kmh>32&&hs(Math.floor((q.X??0)/45),n+3)>.7?ss(.5,.85,brk):0,raspa=ss(.085,.135,slip)*ss(12,25,kmh);
  // borracha no chão: dois traços das rodas de trás
  if(NM[nv]){const op=Math.max(arr*.36,trava*.4,raspa*.16),e=o.e;if(o.tem&&ds<5.5){o.md+=ds;if((op>.02||o.op>.02)&&o.md>(op>.2?.45:.8)){marca(e,0,wx(.715,-.66),wz(.715,-.66),wx(.565,-.66),wz(.565,-.66),o.op,op);marca(e,4,wx(-.565,-.66),wz(-.565,-.66),wx(-.715,-.66),wz(-.715,-.66),o.op,op);guarda(e);o.md=0;o.op=op}else if(op<=.02&&o.md>.8){o.md=0;o.op=0;guarda(e)}}
   else{guarda(e);o.tem=true;o.op=0;o.md=0}}
  // nuvens: só perto da câmera e até 5x
  if(sim>0&&ds>1e-4&&rate<=5&&perto&&ds<6){const fx=dx/sim,fz=dz/sim,m=sim*(nv?1:.5),pz=Math.max(ss(.2,.75,bump),off)*ss(12,40,kmh),lado=(q.o??0)>0?-1:1; // lado da zebra: + do eixo = direita do piloto = -x do kart
   if(pz>.02)for(let c=quantas(46*pz*m);c-->0;){const u=rnd(),px=lado*(.55+rnd()*.25),pr=-.6-rnd()*.3;solta(wx(px,pr)-dx*u,.07,wz(px,pr)-dz*u,fx*.28+(rnd()-.5)*1.4,.5+rnd()*.9,fz*.28+(rnd()-.5)*1.4,.7+rnd()*.8,TERRA[rnd()*3|0],.2+.16*pz,.14,.75+rnd()*.5,.12)}
   // rastro dourado de quem tem a skin exclusiva: brilho rente ao chão atrás das rodas de trás, cresce com a velocidade
   const ud=k.g.userData.K;if(ud&&ud.dono&&!ud.fan&&nv>=1){const pr=ss(18,60,kmh);if(pr>.02)for(let c=quantas((CEL?120:200)*pr*m);c-->0;){const u=rnd(),px=(rnd()<.5?-1:1)*(.56+rnd()*.14);solta(wx(px,-.95)-dx*u,.1+rnd()*.16,wz(px,-.95)-dz*u,fx*.1+(rnd()-.5)*.5,.12+rnd()*.35,fz*.1+(rnd()-.5)*.5,.6+rnd()*.7,OURO[rnd()*3|0],1,.02+rnd()*.032,.008,.1)}}
   const fu=Math.max(arr*.9,trava*.8);if(fu>.03)for(let c=quantas(30*fu*m);c-->0;){const u=rnd(),px=(rnd()<.5?-1:1)*.64;solta(wx(px,-.75)-dx*u,.1,wz(px,-.75)-dz*u,fx*.16+(rnd()-.5)*.7,.25+rnd()*.4,fz*.16+(rnd()-.5)*.7,.7+rnd()*.7,FUM,.13+.1*fu,.12,.55+rnd()*.4,.25)}}
  if(nv>=2&&rate<=1&&dc2<256&&!k.fim){o.ae+=Math.min(dt,.05)*(kmh<3?7:3+4*(q.thr??0));if(o.ae>1){o.ae=0;solta(wx(-.55,-1.05),.23,wz(-.55,-1.05),-se*.5+(sim?dx/sim*.35:0),.1,-co*.5+(sim?dz/sim*.35:0),.45+rnd()*.35,ESC,.1,.035,.2,.2)}}}
 // relógio das nuvens: anda com a cena (para na pausa); no grid o escape respira em tempo real
 clk+=mov?sim:PK.play?Math.min(dt,.05):0;if(clk>5000){clk=0;limpaP()}
 const ha=vivo>clk;g.instanceCount=ha?NP[nv]:0;PT_.visible=ha;
 if(ha){U.uT.value=clk;const sun=PK.sun,l=U.uL.value;if(sun)l.copy(sun.color).multiplyScalar(cl(sun.intensity/3.1,0,1.2)*.75);else l.setRGB(1,1,1);l.r+=.16;l.g+=.17;l.b+=.19;
  if(S.fog){U.fogColor.value.copy(S.fog.color);U.fogNear.value=S.fog.near??1;U.fogFar.value=S.fog.far??1e4}
  if(s1>=0){for(let i=0;i<4;i++)manda[i](s0,s1-s0+1);s0=1e9;s1=-1}}
 if(MA){MA.visible=nm>0;gm.setDrawRange(0,nm*6);if(m1>=0){mandaP(m0*4,(m1-m0+1)*4);mandaC(m0*4,(m1-m0+1)*4);m0=1e9;m1=-1}}
 sombras(ks,nk,C);
 // câmera: treme com a zebra e a velocidade, inclina com a curva e mergulha na freada (volta sozinha: o núcleo reposiciona a câmera todo quadro)
 if(!rm.matches&&(cam==='cabine'||cam==='atras')&&nk){const f=PK.foc;let k=ks[0];for(let i=0;i<nk;i++)if(ks[i].n===f){k=ks[i];break}const q=k.g.userData.q;if(q){const cab=cam==='cabine',v=cl((q.kmh??q.v*4)/78,0,1),A=(mov&&dt?1:0)*(cab?1:.55)*(.0016*v*v+.0085*(q.bump??0)),w=clk/Math.max(1,rate);
   C.position.y+=A*2.2*(Math.sin(w*83)+.6*Math.sin(w*131+1));C.rotateX(A*.55*Math.sin(w*97+2)-(q.ax??0)*-(cab?.012:.006));C.rotateZ((q.ay??0)*(cab?-.022:-.009)+A*.7*Math.sin(w*71))}}
});
PK.fx={sombraNoite:SO,limpar:()=>{limpaP();limpaM()},get marcas(){return nm},get vivas(){let n=0;for(let i=0;i<NP[nv];i++)if(clk-aP.array[i*4+3]<aV.array[i*4+3])n++;return n},particulas:PT_,get marcasMalha(){return MA}};
})();
