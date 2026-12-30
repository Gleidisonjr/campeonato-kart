// m_kart.js — karts, pilotos e capacetes desenhados em lote (instâncias). Dados em kart3d.js (KART3D2, malhas compactadas).
// Todos os karts de um mesmo nível de detalhe saem numa única chamada: ossos (18 por kart) e cores vão em duas texturas pequenas,
// uma linha por kart. Níveis: 0 completo (só qualidade Alta/Ultra), 1 leve, 2 médio (mesmos vértices do 1, menos triângulos), 3 longe.
// Na Cabine só entra a parte do próprio kart que o piloto enxerga. Nada é alocado por quadro.
(()=>{const PK=window.PK,T3=PK.T3,D=window.KART3D2,EK=window.ELOKIT,{S,cl,cvs}=PK;if(!D||!EK)return;PK.semLodJunta=true;
const KS=1.06,MAXK=16,NB=18,QP=8000,v3=a=>new T3.Vector3(a[0],a[1],a[2]),PV=n=>v3(D.piv[n]),hex=c=>new T3.Color(c),Q=()=>PK.qual?PK.qual.n:2,CELU=!!(PK.celular||PK.render&&PK.render.celular);
// luz da noite (m_noite.js): mapa dos refletores e força; preto e zero se o módulo não existir
const NT8=()=>{const n=PK.noite&&PK.noite._U;return{uKM:n&&n.uNM||{value:null},uKK:n&&n.uNK||{value:0}}}; // este módulo carrega antes do da noite: só na compilação
// ---------- leitura das malhas (feito por ferramentas/gera.py + codec.js) ----------
const MALHA=(c,m,rig)=>{const L=!m,cx=n=>c.ctx(n),r=L?m={}:m;
 const nt=r.nt=c.cru(r.nt),nv=r.nv=c.cru(r.nv),np=r.np=c.cru(r.np);
 if(L){r.F=new Uint16Array(nt*3);r.V=new Uint16Array(nv);r.P=new Int16Array(np*3);r.N=new Int16Array(nv*2);r.U=new Int16Array(nv*2);r.S=new Uint8Array(nv);r.A=new Uint8Array(nv);r.J=new Uint8Array(nv*4);r.W=new Uint8Array(nv*4)}
 const{F,V,P,N,U,S,A,J,W}=r,E=new Int32Array(192),pf=new Uint16Array(16),prim=new Int32Array(np).fill(-1),prox=new Int32Array(nv).fill(-1);let ne=0,nf=0,hp=0,hv=0,ult=-1;
 const cE=cx(64),cN=cx(8),cD=cx(1024),cF=cx(16),cQ=cx(4),cW=cx(64),cPb=[0,1,2].map(()=>cx(1024)),cPs=cx(4),cS=cx(64),cSf=cx(4),cU=cx(1024),cX=cx(16),cA=cx(1024),cJ=cx(4),cJj=cx(256),cJw=cx(512),cNn=cx(1024),T=[0,0,0],O=[0,0,0];
 // posição x de um canto; pr = [a,b,c] aresta e vértice oposto (paralelogramo) ou null
 const pos=(x,g,a,b,o)=>{if(c.bit(cN,g,x===hp?1:0)){x=hp++;let e=0;for(let k=0;k<3;k++){const q=a<0?(ult<0?0:P[ult*3+k]):P[a*3+k]+P[b*3+k]-P[o*3+k],d=c.num(cPb[k],e,P[x*3+k]-q);if(L)P[x*3+k]=q+d;e=Math.min(7,32-Math.clz32(Math.abs(d)))}}
  else{let i=-1;if(!L)for(let k=0;k<Math.min(16,nf);k++)if(pf[(nf-1-k)&15]===x){i=k;break}
   if(c.bit(cQ,0,i>=0?1:0)){i=c.arv(cF,0,4,i);x=pf[(nf-1-i)&15]}else x=hp-1-c.num(cD,0,hp-1-x)}
  pf[nf++&15]=x;ult=x;return x};
 // vértice (canto) na posição p: um dos já criados ali ou um novo, previsto pelos vizinhos a, b e pelo oposto o
 const vert=(v,p,a,b,o)=>{let k=0,q=prim[p],n=0;const novo=v===hv;if(q>=0){let g=0;for(;;){const f=c.bit(cW,Math.min(g,7)*2+(prox[q]<0?1:0),!L&&q===v?1:0);if(f)return q;g++;if(prox[q]<0)break;q=prox[q]}k=1;q=prim[p]}else q=a;
  v=hv++;prox[v]=prim[p];prim[p]=v;V[v]=p;
  let s=q<0?0:S[q];const ig=c.bit(cSf,k,S[v]===s?1:0);if(!ig)s=c.arv(cS,0,5,S[v]);if(L)S[v]=s;const v2=v*2,v4=v*4;
  const pa=q>=0?A[q]:16,da=c.num(cA,k,A[v]-pa);if(L)A[v]=pa+da;
  // uv: macacão, pneu e adesivos guardam de verdade; plástico, banco, luva e gola são projeção de caixa (só o eixo); o resto não usa
  if(s===9||s===6||s===31){const g=q>=0&&S[q]===s,pl=!k&&g&&b>=0&&S[b]===s&&S[o]===s;for(let i=0;i<2;i++){const e=pl?U[a*2+i]+U[b*2+i]-U[o*2+i]:g?U[q*2+i]:0,d=c.num(cU,i*2+(pl?0:1),U[v2+i]-e);if(L)U[v2+i]=e+d}}
  else if(s===2||s===3||s===10||s===12){const e=q>=0&&S[q]===s?U[q*2]:3,d=c.arv(cX,(e&3)*4,2,U[v2]);if(L)U[v2]=d}
  if(rig){let e=q>=0?1:0;if(e&&!L)for(let i=0;i<4;i++)if(J[v4+i]!==J[q*4+i]||W[v4+i]!==W[q*4+i])e=0;e=c.bit(cJ,k,e);if(e){if(L)for(let i=0;i<4;i++){J[v4+i]=J[q*4+i];W[v4+i]=W[q*4+i]}}
   else{let t=32;for(let i=0;i<4;i++){J[v4+i]=c.arv(cJj,(q>=0?J[q*4+i]&7:0)*32,5,J[v4+i]);W[v4+i]=i===3?t:c.arv(cJw,(i+(q>=0&&J[q*4+i]===J[v4+i]?0:3))*64,6,W[v4+i]);t-=W[v4+i];if(!t){if(L)for(let l=i+1;l<4;l++)J[v4+l]=W[v4+l]=0;break}}}}
  return v};
 const pE=(a,b,o)=>{const i=(ne++%32)*6;E[i]=a;E[i+1]=b;E[i+2]=o};
 for(let t=0;t<nt;t++){let i=32;const f=t*3;
  if(!L){for(let k=0;k<Math.min(32,ne)&&i===32;k++){const j=((ne-1-k)%32)*6;for(let g=0;g<3;g++){const x=V[F[f+g]],y=V[F[f+(g+1)%3]];if(E[j]>=0&&V[E[j]]===y&&V[E[j+1]]===x){const a=F[f+g],b=F[f+(g+1)%3],d=F[f+(g+2)%3];F[f]=a;F[f+1]=b;F[f+2]=d;i=k;break}}}}
  if(!c.bit(cN,2,i<32?1:0)){for(let k=0;k<3;k++){const p=T[k]=pos(L?0:V[F[f+k]],k?1:0,-1),u=k?O[k-1]:hv?hv-1:-1;O[k]=F[f+k]=vert(F[f+k],p,u,-1,-1)}pE(O[0],O[1],O[2]);pE(O[1],O[2],O[0]);pE(O[2],O[0],O[1])}
  else{i=c.arv(cE,0,5,i);const j=((ne-1-i)%32)*6,b0=E[j],a0=E[j+1],o0=E[j+2],pa=V[a0],pb=V[b0];E[j]=E[j];
   const a=vert(L?-2:F[f],pa,-1,-1,-1),b=vert(L?-2:F[f+1],pb,-1,-1,-1),x=pos(L?0:V[F[f+2]],3,pa,pb,V[o0]),d=vert(L?-2:F[f+2],x,a,b,o0);if(L){F[f]=a;F[f+1]=b;F[f+2]=d}pE(b,d,a);pE(d,a,b)}}
 // normais: diferença para a normal média (por área) dos triângulos do vértice
 const G=new Float64Array(nv*3);for(let f=0;f<nt*3;f+=3){const a=V[F[f]]*3,b=V[F[f+1]]*3,d=V[F[f+2]]*3,x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2],X=P[d]-P[a],Y=P[d+1]-P[a+1],Z=P[d+2]-P[a+2],nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X;for(let k=0;k<3;k++){const v=F[f+k]*3;G[v]+=nx;G[v+1]+=ny;G[v+2]+=nz}}
 for(let v=0,e=0;v<nv;v++){let x=G[v*3],y=G[v*3+1],z=G[v*3+2],l=Math.abs(x)+Math.abs(y)+Math.abs(z)||1;x/=l;y/=l;if(z<0){const q=(1-Math.abs(y))*(x>=0?1:-1);y=(1-Math.abs(x))*(y>=0?1:-1);x=q}
  const a=Math.round(x*511),b=Math.round(y*511),d=c.num(cNn,Math.min(e,7),N[v*2]-a),g=c.num(cNn,8+Math.min(32-Math.clz32(Math.abs(d)),7),N[v*2+1]-b);if(L){N[v*2]=a+d;N[v*2+1]=b+g}e=(32-Math.clz32(Math.abs(d))+32-Math.clz32(Math.abs(g))+1)>>1}
 return r};
// índices de um nível mais simples, sobre os vértices da malha acima
const INDICES=(c,I)=>{const L=!I,n=c.cru(L?0:I.length),X=c.ctx(1024),r=I||new Uint16Array(n);let a=0,b=0;for(let i=0;i<n;i++){let k=0;if(!L&&i>2)for(let j=1;j<16&&!k;j++)if(i-j>=0&&r[i-j]===r[i])k=j;k=c.arv(X,900+0,4,k);if(k){if(L)r[i]=r[i-k]}else{const d=c.num(X,0,r[i]-a);if(L)r[i]=a+d;a=r[i]}}return r};
// número com sinal: tamanho em bits (árvore com contexto), bits de cima modelados, os de baixo quase crus
const NUM=(c,X,k,v)=>{const u=v<0?-v:v,b=c.arv(X,k*32,5,32-Math.clz32(u));if(!b)return 0;let r=1;for(let i=b-2;i>=0;i--){const q=u>>i&1;r=r<<1|(i>b-4?c.bit(X,512+(b*8)+(b-2-i)*2+(r&1),q):c.meio(q))}return c.bit(X,768+(k&7),v<0?1:0)?-r:r};
const LEITOR=(s,p=0)=>{let R=0xFFFFFFFF,C=0;for(let i=0;i<5;i++)C=(C<<8|s[p++])>>>0;
 const bit=(X,i)=>{const q=X[i*2],w=X[i*2+1],b=(R>>>16)*((q+w)>>>1);let r;if(C<b){R=b;X[i*2]=q+(65535-q>>4);X[i*2+1]=w+(65535-w>>7);r=0}else{R-=b;C-=b;X[i*2]=q-(q>>4);X[i*2+1]=w-(w>>7);r=1}while(R<16777216){R=R*256;C=(C<<8|s[p++])>>>0}return r},
 meio=()=>{R=R>>>1;let r=0;if(C>=R){C-=R;r=1}while(R<16777216){R=R*256;C=(C<<8|s[p++])>>>0}return r},c={bit,meio,ctx:n=>new Uint16Array(n*2).fill(32768),arv:(X,b,n)=>{let r=1;for(let i=0;i<n;i++)r=r<<1|bit(X,b+r);return r-(1<<n)},cru:()=>{let r=0;for(let i=0;i<17;i++)r=r<<1|meio();return r},num:(X,k)=>NUM(c,X,k,0)};return c};
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const le=(u,rig,tam)=>{const c=LEITOR(u),m=MALHA(c,null,rig);if(tam)m.I=INDICES(c);const n=m.nv,p=new Int16Array(n*4),s=new Uint8Array(n*4),U=m.U; // para a placa: posição Int16, normal octaédrica, uv Int16
 for(let i=0;i<n;i++){const v=m.V[i]*3,l=m.S[i];p[i*4]=m.P[v];p[i*4+1]=m.P[v+1];p[i*4+2]=m.P[v+2];s[i*4]=l;s[i*4+1]=m.A[i]*8-(m.A[i]>31?1:0);
  if(l===2||l===3||l===10||l===12){const a=U[i*2];U[i*2]=Math.round(m.P[v+(a?2:0)]*2.56);U[i*2+1]=Math.round(m.P[v+(a===2?0:1)]*2.56)}if(!rig)m.W[i*4]=32}
 return{p,s,n:m.N,u:U,j:m.J,w:m.W,i:m.F,m:m.I||null}};
const geo=d=>{const g=new T3.BufferGeometry(),A=(n,a,k)=>g.setAttribute(n,new T3.BufferAttribute(a,k));A('position',d.p,4);A('normal',d.n,2);A('uv',d.u,2);A('aS',d.s,4);A('aJ',d.j,4);A('aW',d.w,4);g.setIndex(new T3.BufferAttribute(d.i,1));return g};
// outra geometria sobre os mesmos vértices, com índices (ou trecho) e lista de instâncias próprios
const ESF=()=>new T3.Sphere(new T3.Vector3(0,.5,0),1.45),vista=(b,ind,n)=>{const g=new T3.BufferGeometry();for(const k in b.attributes)g.setAttribute(k,b.attributes[k]);g.setIndex(ind||b.index);if(n)g.setDrawRange(0,n);g.boundingSphere=ESF();const a=new T3.InstancedBufferAttribute(new Uint8Array(MAXK*4),4);a.setUsage(T3.DynamicDrawUsage);g.setAttribute('aK',a);return g};
// Folha de adesivos (um quadro de 1024x512 por kart), cores e pintura de cada elo: elokit.js, a fonte única da pista e do app
const{FW,FH,LAD}=EK,reUV=d=>{EK.uvAdesivos(d.p.length/4,i=>[d.p[i*4]/QP,d.p[i*4+2]/QP],i=>[d.u[i*2]/2,d.u[i*2+1]/2],(i,u,v)=>{d.u[i*2]=Math.round(u*2048);d.u[i*2+1]=Math.round(v*2048)});return d};
// A malha do capacete traz, no alto da nuca, uma aba solta marcada como friso preto: de trás lia como uma faixa escura. Vira casco (defletor pintado pelo elo).
const aba=d=>{const p=d.p,s=d.s;for(let i=0,n=p.length/4;i<n;i++)if(s[i*4]===19&&p[i*4+1]>.95*QP&&p[i*4+2]<-.45*QP)s[i*4]=17;return d};
const G={};{const d1=aba(le(b64(D.l1.z),1,1)),b1=geo(d1);G.l1=vista(b1);G.b1=d1;G.lm=vista(b1,new T3.BufferAttribute(d1.m,1));G.fan=vista(b1);G.fanm=vista(b1,G.lm.index);G.l2=vista(geo(aba(le(b64(D.l2.z),0))));G.d0=vista(geo(reUV(le(b64(D.d0.z),1))))}
// silhueta de sombra no espaço do kart (lida pelo módulo de luz em g.userData.sombra)
G.som=(()=>{const g=new T3.BufferGeometry(),p=G.l2.attributes.position,a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)for(let k=0;k<3;k++)a[i*3+k]=p.array[i*4+k]/QP*KS;g.setAttribute('position',new T3.BufferAttribute(a,3));g.setIndex(G.l2.index);return g})();
// Cabine dos níveis baixos: a parte da frente do nível 1 com o volante e as luvas da malha completa (montada na primeira vez que a câmera pede)
const cab1=()=>{if(G.cab1)return G.cab1;const a=G.b1,b=le(b64(D.vo.z),1),n=a.p.length/4,ni=D.l1.nc*3,o={};D.vo.z=null;for(const k of['p','s','n','u','j','w']){const x=new a[k].constructor(a[k].length+b[k].length);x.set(a[k]);x.set(b[k],a[k].length);o[k]=x}
 o.i=new Uint16Array(ni+b.i.length);o.i.set(a.i.subarray(0,ni));for(let i=0;i<b.i.length;i++)o.i[ni+i]=b.i[i]+n;return G.cab1=vista(geo(o))};
// malha completa: só quando a qualidade pede, lida fora da linha principal (até chegar, vale o nível 1)
let pede0=false;const chega0=d=>{const b=geo(aba(d));G.l0=vista(b);G.cab0=vista(b,null,D.l0.nc*3);G.fan0=vista(b);D.l0.z=null;mL0.geometry=G.l0;agenda()};
const quer0=()=>{if(pede0||!D.l0.z)return;pede0=true;const u=b64(D.l0.z),aqui=()=>setTimeout(()=>chega0(le(u,1)),0);
 try{const f=`const NUM=${NUM},MALHA=${MALHA},INDICES=${INDICES},LEITOR=${LEITOR},le=${le};onmessage=e=>{const d=le(e.data,1);postMessage(d,[d.p.buffer,d.s.buffer,d.n.buffer,d.u.buffer,d.j.buffer,d.w.buffer,d.i.buffer])}`,l=URL.createObjectURL(new Blob([f],{type:'text/javascript'})),w=new Worker(l),fim=()=>{w.terminate();URL.revokeObjectURL(l)};
  w.onmessage=e=>{fim();chega0(e.data)};w.onerror=()=>{fim();aqui()};w.postMessage(u)}catch(e){aqui()}};
let ag=0;const agenda=()=>{if(!ag)ag=setTimeout(()=>{ag=0;PK.redraw()},0)};

// ---------- texturas ----------
const img=src=>{const t=new T3.Texture(),i=new Image();t.anisotropy=8;t.colorSpace=T3.NoColorSpace;t.flipY=true;i.onload=()=>{t.userData.img=i;veste1(t);agenda()};i.src=src;return t};
// no celular, 512 px bastam na Baixa e na Média (1024 a partir da Alta)
const veste1=t=>{const i=t.userData.img;if(!i)return;const m=CELU&&Q()<2,k=m?1:2;if(t.userData.k===k)return;t.userData.k=k;t.image&&t.dispose();if(m){const c=document.createElement('canvas');c.width=i.width/2;c.height=i.height/2;c.getContext('2d').drawImage(i,0,0,c.width,c.height);t.image=c}else t.image=i;t.needsUpdate=true};
const tMask=img(D.mask),tAlt=img(D.alt);D.mask=D.alt=null;tAlt.format=T3.RedFormat;tMask.name='kart_macacao_mascara';tAlt.name='kart_macacao_relevo'; // o relevo só usa um canal: 1/4 da memória
// camadas de detalhe: r = relevo, g = tom, b = aspereza extra (128 = neutro). Só a partir da Média.
let tDet=null;const DET=()=>tDet||(tDet=(()=>{const N=256,L=7,buf=new Uint8Array(N*N*4*L);let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const val=per=>{const g=Float32Array.from({length:per*per},rn),o=new Float32Array(N*N);for(let y=0;y<N;y++){const b=y/N*per,j=b|0,h=b-j,H=h*h*(3-2*h),r0=j*per,r1=(j+1)%per*per;for(let x=0;x<N;x++){const a=x/N*per,i=a|0,f=a-i,F=f*f*(3-2*f),i1=(i+1)%per;o[y*N+x]=(g[r0+i]*(1-F)+g[r0+i1]*F)*(1-H)+(g[r1+i]*(1-F)+g[r1+i1]*F)*H}}return(x,y)=>o[y*N+x]};
 const n8=val(8),n16=val(16),n32=val(32),n64=val(64),n128=val(128);
 const F=[()=>[128,128,128],
  (x,y)=>{const u=x>>3,w=y>>3,a=(u+w)%2,q=a?Math.sin((x%8+.5)/8*Math.PI):Math.sin((y%8+.5)/8*Math.PI),z=n64(x,y);return[60+q*110+z*30,112+q*14+z*14,140]},   // trama do macacão
  (x,y)=>{const a=n32(x,y),b=n64(x,y),c=Math.abs(a-.5)*2;return[70+c*120+b*40,104+c*30+b*14,128+b*20]},   // couro/camurça da luva e bota
  (x,y)=>{const b=n128(x,y),a=n64(x,y);return[90+b*80+a*20,122+b*10,128]},   // plástico granulado
  null,   // pneu
  (x,y)=>{const b=n64(x,y),a=n16(x,y);return[100+b*70+a*30,110+a*34,120+b*30]},   // alumínio fundido
  (x,y)=>{const a=n8(x,y),b=n32(x,y);return[128,118+a*14+b*8,118+a*20]}];
 const pn=(x,y)=>{const v=1-y/N;let h=150+n128(x,y)*14,t=120+n16(x,y)*12,r=128;
  if(v>.26&&v<.74){const e=Math.abs(v-.5)/.24;t=138+n32(x,y)*16-e*10;h+=n64(x,y)*24;r=140;for(const c of[.36,.5,.64]){const dx=((x/N*2+(c===.5?.5:0))%1-.5)*N/2,dy=(v-c)*N*.55;if(dx*dx+dy*dy<13){h=20;t=60}}}
  else{const s=v<.5?v/.26:(1-v)/.26;h+=(Math.abs(s-.80)<.035||Math.abs(s-.22)<.03)?60:0;t=112;if(s>.42&&s<.62){const k=(x/N*8)%1,m=(x>>5)%8;if(k>.18&&k<.82&&m!==3&&m!==7){const b=(s<.47||s>.57||k<.34||(m%2&&k>.66));if(b){h+=70;t=150}}}}return[h,t,r]};
 for(let l=0;l<L;l++){const f=F[l]||pn;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const c=f(x,y),o=(l*N*N+y*N+x)*4;buf[o]=cl(c[0],0,255);buf[o+1]=cl(c[1],0,255);buf[o+2]=cl(c[2],0,255);buf[o+3]=255}}
 const t=new T3.DataArrayTexture(buf,N,N,L);t.format=T3.RGBAFormat;t.wrapS=t.wrapT=T3.RepeatWrapping;t.minFilter=T3.LinearMipmapLinearFilter;t.magFilter=T3.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t})());
const dados=(w,h)=>{const t=new T3.DataTexture(new Float32Array(w*h*4),w,h,T3.RGBAFormat,T3.FloatType);t.minFilter=t.magFilter=T3.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t};
const NP=34,tOss=dados(NB*3,MAXK),OS=tOss.image.data;for(let r=0;r<MAXK;r++)for(let b=0;b<NB;b++)for(let k=0;k<3;k++)OS[(r*NB*3+b*3+k)*4+k]=1;

// ---------- cores ----------
// materiais 0 a 16, iguais em todos os karts: cor, metal, aspereza, verniz, camada de detalhe, repetição (os do kit são recoloridos pelo elokit no fragmento)
const tPal=dados(NP,1),MB=[
 ['#ffffff',.0,.34,1,0,1],['#ffffff',.0,.36,1,0,1],['#1b1c1f',0,.62,0,3,2.2],['#16171a',0,.48,0,2,1.2],['#8f959b',.82,.34,0,0,1],['#b4b8bd',.9,.36,0,0,1],['#232325',0,.84,0,4,1],['#9b9ea3',.85,.44,0,0,1],['#23252a',.15,.5,0,0,1],
 ['#ffffff',0,.82,0,1,26],['#1c1d21',0,.66,0,2,2],['#1a1a1d',0,.5,0,0,1],['#1c1c1f',0,.85,0,1,3],['#6d7075',.95,.3,0,0,1],['#141416',0,.55,0,0,1]];
MB.forEach((m,k)=>{const c=hex(m[0]),a=tPal.image.data;a.set([c.r,c.g,c.b,m[1],m[2],m[3],m[4],m[5]],k*8)});
const tKit=new T3.DataTexture(EK.tabela.dados,EK.tabela.w,EK.tabela.h,T3.RGBAFormat,T3.FloatType);tKit.minFilter=tKit.magFilter=T3.NearestFilter;tKit.generateMipmaps=false;tKit.needsUpdate=true;tKit.name='kart_kits';
const elo9=e=>Math.max(0,Math.min(9,e|0));
// os desenhos de capacete do HUD, do telão e das placas leem PK.ELOH: mesmas cores do kit
if(PK.ELOH)EK.elos.forEach((k,i)=>{const h=PK.ELOH[i];if(!h)return;h[1][0]=k.cores.base;if(i&&h[2])h[2]=[k.cores.segunda,h[2][1],h[2][2]]});

// ---------- materiais ----------
const HP=D.piv.capacete,gl3=a=>a.map(x=>(+x).toFixed(5)).join(',');
// pele no vértice: posição e normal saem já no espaço do kart; serve para o kart, os adesivos e o fantasma
const PELE=`attribute vec4 aS,aJ,aW,aK;uniform highp sampler2D uOss;
vec3 kP,kN;void kPele(){int r=int(aK.x+.5);ivec4 j=ivec4(aJ*3.+.5);vec4 w=aW*.03125;
vec4 a=texelFetch(uOss,ivec2(j.x,r),0),b=texelFetch(uOss,ivec2(j.x+1,r),0),c=texelFetch(uOss,ivec2(j.x+2,r),0);
if(w.x<.99){a=a*w.x+w.y*texelFetch(uOss,ivec2(j.y,r),0);b=b*w.x+w.y*texelFetch(uOss,ivec2(j.y+1,r),0);c=c*w.x+w.y*texelFetch(uOss,ivec2(j.y+2,r),0);
if(w.z>0.){a+=w.z*texelFetch(uOss,ivec2(j.z,r),0)+w.w*texelFetch(uOss,ivec2(j.w,r),0);b+=w.z*texelFetch(uOss,ivec2(j.z+1,r),0)+w.w*texelFetch(uOss,ivec2(j.w+1,r),0);c+=w.z*texelFetch(uOss,ivec2(j.z+2,r),0)+w.w*texelFetch(uOss,ivec2(j.w+2,r),0);}}
vec4 p=vec4(position/${QP}.,1.);if(aS.x>16.5&&aS.x<21.5)p.xyz=vec3(${gl3(HP)})+(p.xyz-vec3(${gl3(HP)}))*.95;kP=vec3(dot(a,p),dot(b,p),dot(c,p));
vec2 o=normal.xy/511.;vec3 n=vec3(o,1.-abs(o.x)-abs(o.y));float t=max(-n.z,0.);n.x+=n.x>=0.?-t:t;n.y+=n.y>=0.?-t:t;kN=normalize(vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n)));}
`;
const troca=(s,p)=>{for(let i=0;i<p.length;i+=2)s=s.replace(p[i],p[i+1]);return s};
const DS=new Array(17).fill(0);[2,3,6,9,10,12].forEach((k,i)=>DS[k]=[.0012,.0016,.0032,.0005,.0014,.0006][i]);
const VARS='varying vec4 vC;varying vec4 vR;varying vec4 vK;varying vec2 vUvK;varying vec4 vH;varying vec3 vP;varying float vMt;varying float vEl;\n';
// cor guardada já multiplicada pela opacidade (sem franja escura na borda das letras); volta a cor pura e passa de sRGB para linear
const ADL='vec4 kAd(mediump sampler2DArray s,vec3 u,vec2 gx,vec2 gy){vec4 t=textureGrad(s,u,gx,gy);vec3 c=t.rgb/max(t.a,.004);return vec4(c*c*(c*.305306011+.682171111)+c*.012522878,t.a);}\n';
const DEFF=VARS+ADL+`uniform mediump sampler2DArray uAd;uniform sampler2D uMask,uAlt,uKM;uniform float uKK;uniform highp sampler2D uPal;float kE=1.;
#define EK_AD(u,x,y) kAd(uAd,vec3(u,floor(vH.w+.5)),x,y)
${EK.GLSL}
#ifdef DETA
uniform highp sampler2DArray uDet;
#endif
#ifdef REL
float kHt(vec2 u,float suit){float h=textureGrad(uDet,vec3(u*vK.y,floor(vR.z+.5)),dFdx(vUvK*vK.y),dFdy(vUvK*vK.y)).r*vR.w;if(suit>.5)h+=texture2D(uAlt,u).r*.0065;return h;}
vec3 kBump(vec3 p,vec3 n,vec2 d,float fd){vec3 sx=dFdx(p),sy=dFdy(p),r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1)*fd;vec3 g=sign(det)*(d.x*r1+d.y*r2);return normalize(abs(det)*n-g);}
#endif
`;
const kart1=(m,rel,det)=>{m.defines={...(m.defines||{}),...(rel?{REL:1}:{}),...(det?{DETA:1}:{})};const capG=(rel?1.15:1.2)/m.envMapIntensity;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uOss:{value:tOss},uPal:{value:tPal},uKit:{value:tKit},uMask:{value:tMask},uAlt:{value:tAlt},uAd},NT8());if(det)s.uniforms.uDet={value:DET()};
 s.vertexShader=troca(s.vertexShader,['#include <common>','#include <common>\n'+PELE+VARS+'uniform highp sampler2D uPal;const float uDs[17]=float['+'](' +DS.map(x=>x.toFixed(5)).join(',')+');','#include <beginnormal_vertex>','kPele();vec3 objectNormal=kN;','#include <begin_vertex>',`vec3 transformed=kP;
{int k=int(aS.x+.5);float ao=aS.y/255.;vUvK=uv/2048.;vP=position/${QP}.;vMt=aS.x;vEl=aK.y;vH=vec4(vP,aK.x);if(k<17){vC=texelFetch(uPal,ivec2(k*2,0),0);vec4 q=texelFetch(uPal,ivec2(k*2+1,0),0);vR=vec4(q.xyz,uDs[k]);vK=vec4(ao,q.w,k==9?1.:0.,k<3||k==4?-1.:0.);}
else{vC=vec4(0.);vR=vec4(.5,0.,0.,0.);vK=vec4(ao,1.,0.,float(k-16));vH.xyz=(position/${QP}.-vec3(${gl3(HP)}))/${(+D.hs).toFixed(3)};}}`]);
 s.fragmentShader=troca(s.fragmentShader,['#include <common>','#include <common>\n'+DEFF,'#include <map_fragment>',`vec3 kc=vC.rgb;float kM=vC.a,kR=vR.x,kV=vR.y,kB=.5;bool cap=vK.w>.5;int kMt=int(vMt+.5);vec3 kS=vec3(0.);if(vK.z>.5)kS=texture2D(uMask,vUvK).rgb;
if(kMt!=2&&kMt!=3&&kMt!=6&&kMt!=7&&kMt!=8&&kMt!=13&&kMt!=14&&kMt!=19){EK k=ekPinta(kMt,vP,int(vEl+.5),kS);kc=k.c;kM=k.m;kR=k.r;kV=k.v;totalEmissiveRadiance+=ekLuz;}
if(cap){kE=${capG.toFixed(4)};if(vK.w>2.5&&vK.w<3.5){kc=vec3(.012,.012,.013);kM=0.;kR=.7;kV=0.;}}
else{
#ifdef DETA
vec4 kD=textureGrad(uDet,vec3(vUvK*vK.y,floor(vR.z+.5)),dFdx(vUvK*vK.y),dFdy(vUvK*vK.y));kB=kD.b;
#endif
if(vK.z>.5)kc*=(1.-kS.b*.5)*(.74+.36*texture2D(uAlt,vUvK).r);
#ifdef DETA
kc*=mix(1.,kD.g*2.,vR.z>.5?1.:0.);
#endif
if(vK.w<-.5){float sj=smoothstep(.25,.04,vP.y)*(1.3-.6*vK.x)*(.7+.6*kB);kc=mix(kc,vec3(.17,.135,.1),min(sj*.36,.34));kR=mix(kR,.95,min(sj,1.));kV*=1.-min(sj*1.1,1.);} // poeira e borracha subindo de baixo
}diffuseColor.rgb=kc;`,
 '#include <roughnessmap_fragment>','float roughnessFactor=cap?max(kR,.05):clamp(kR*(.5+kB),.04,1.);','#include <metalnessmap_fragment>','float metalnessFactor=kM;',
 '#include <normal_fragment_maps>',rel?`if(!cap){float s=vK.z;vec2 dx=dFdx(vUvK),dy=dFdy(vUvK);float h0=kHt(vUvK,s);vec2 dh=vec2(kHt(vUvK+dx,s)-h0,kHt(vUvK+dy,s)-h0);normal=kBump(-vViewPosition,normal,dh,faceDirection);}`:'',
 '#include <lights_physical_fragment>',`#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat*=kV;if(cap)material.clearcoatRoughness=max(material.clearcoatRoughness-.0075,.0525);
#endif`,'#include <lights_fragment_maps>',`#include <lights_fragment_maps>
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
iblIrradiance*=kE;radiance*=kE;
#ifdef USE_CLEARCOAT
clearcoatRadiance*=kE;
#endif
#endif`,'#include <aomap_fragment>',`{float a=vK.x;if(cap){reflectedLight.indirectDiffuse*=a;reflectedLight.indirectSpecular*=.35+.65*a;
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect*=.3+.7*a;
#endif
}else{float nv=saturate(dot(geometryNormal,geometryViewDir));reflectedLight.indirectDiffuse*=a;reflectedLight.directDiffuse*=.45+.55*a;reflectedLight.indirectSpecular*=saturate(pow(nv+a,exp2(-16.*material.roughness-1.))-1.+a)*(.25+.75*a);reflectedLight.directSpecular*=smoothstep(.0,.55,a);
if(vK.z>.5)reflectedLight.indirectDiffuse*=1.+.6*pow(1.-nv,3.);
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect*=saturate(a*1.35-.2);
#endif
}
if(uKK>0.)reflectedLight.directDiffuse+=diffuseColor.rgb*(uKK*(cap?.11:.05)*(1.-.5*kM)*vK.x); // luz mínima: o piloto não vira silhueta entre dois postes
#ifdef LVE
{vec3 kv=geometryViewDir,kr=inverseTransformDirection(reflect(-kv,geometryNormal),viewMatrix);float nv=saturate(dot(geometryNormal,kv)),f5=pow(1.-nv,5.),vz=kV*saturate(a*1.4-.25),
f=(.045+.955*f5)*vz;
#ifndef USE_CLEARCOAT
if(f>.004){float g=max(dot(kr,uLB),0.);g*=g;g*=g;g*=g;g*=g;g*=g;g*=g;vec3 sl=min(reflectedLight.directDiffuse*6.,vec3(1.));
reflectedLight.indirectSpecular+=lvRef(kr,.08,vec3(0.))*f*.9+sl*(g*g*1.6*vz);} // verniz: céu + ponto do sol
#endif
if(uKK>0.){vec3 nk=texture2D(uKM,vNW.xz/480.+.5).rgb;nk*=nk;float up=max(kr.y,0.);up*=up;up*=up;float lz=max(nk.r,max(nk.g,nk.b));
reflectedLight.directDiffuse+=diffuseColor.rgb*(uKK*.10*f5*(1.-.5*kM)*a);
reflectedLight.directSpecular+=mix(vec3(.75,.85,1.),diffuseColor.rgb*2.,kM*.8)*(uKK*(.12+lz)*(up*(.2*kM+.11*vz)+.24*vz*smoothstep(.80,.93,kr.y)*smoothstep(1.,.96,kr.y)));}}
#endif
}`])};const ch='kart3'+(rel?'R':'')+(det?'D':'');m.customProgramCacheKey=()=>ch;return m};
// adesivos: uma camada por kart numa pilha de texturas (tAd só carrega o nome: o objeto da placa é criado e preenchido aqui mesmo, kart a kart)
const tAd=new T3.DataArrayTexture(null,1,1,1),uAd={value:tAd};tAd.name='kart_adesivos';
const adesivo=m=>{m.onBeforeCompile=s=>{s.uniforms.uOss={value:tOss};s.uniforms.uAd=uAd;s.vertexShader=troca(s.vertexShader,['#include <common>','#include <common>\n'+PELE+'varying vec3 vAd;','#include <beginnormal_vertex>','kPele();vec3 objectNormal=kN;','#include <begin_vertex>','vec3 transformed=kP;vAd=vec3(uv/2048.,floor(aK.x+.5));']);
 s.fragmentShader=troca(s.fragmentShader,['#include <common>','#include <common>\nuniform mediump sampler2DArray uAd;varying vec3 vAd;\n'+ADL,'#include <map_fragment>','diffuseColor*=kAd(uAd,vAd,dFdx(vAd.xy),dFdy(vAd.xy));'])};m.customProgramCacheKey=()=>'kart3ad';return m};
const fisico=q=>q>=2,MT=[null,null,null];
// um jogo de materiais por faixa: 0 Baixa, 1 Média, 2 Alta e Ultra
const mats=q=>{const f=Math.min(q,2);if(MT[f])return MT[f];const v2=f===2&&!CELU;const o={transparent:true,depthWrite:false,roughness:.42,envMapIntensity:.8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2};
 const M=v2?{perto:kart1(new T3.MeshPhysicalMaterial({clearcoat:1,clearcoatRoughness:.06,envMapIntensity:.62}),1,1),longe:kart1(new T3.MeshStandardMaterial({envMapIntensity:.85}),0,1),ad:adesivo(new T3.MeshPhysicalMaterial({...o,clearcoat:.8,clearcoatRoughness:.08}))}:f===2?{perto:kart1(new T3.MeshStandardMaterial({envMapIntensity:.85}),1,1),longe:kart1(new T3.MeshStandardMaterial({envMapIntensity:.85}),0,1),ad:adesivo(new T3.MeshStandardMaterial({...o,roughness:.3}))}:{perto:kart1(new T3.MeshStandardMaterial({envMapIntensity:.85}),0,f),ad:adesivo(new T3.MeshStandardMaterial(o))};
 if(!M.longe)M.longe=M.perto;const ij=PK.noite&&PK.noite.injeta;if(ij)for(const k in M)ij(M[k]);return MT[f]=M};
// fantasma: só a casca, com brilho no contorno
const VF='#include <common>\n'+PELE+'varying vec3 n,v;varying float y;void main(){kPele();vec3 objectNormal=kN;\n#include <defaultnormal_vertex>\nvec3 transformed=kP;\n#include <project_vertex>\nn=normalize(transformedNormal);v=-mvPosition.xyz;y=(modelMatrix*instanceMatrix*vec4(transformed,1.)).y;}',uF={cor:{value:new T3.Color()},t:{value:0},uOss:{value:tOss}};
const mFan=new T3.ShaderMaterial({transparent:true,depthWrite:false,uniforms:uF,vertexShader:VF,
 fragmentShader:'uniform vec3 cor;uniform float t;varying vec3 n,v;varying float y;void main(){float f=1.-abs(dot(normalize(n),normalize(v)));float r=pow(f,2.2);float l=.5+.5*sin(y*70.-t*5.);gl_FragColor=vec4(cor*(.5+r*2.),.22+.75*r+.07*l);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
const mFundo=new T3.ShaderMaterial({colorWrite:false,transparent:true,uniforms:uF,vertexShader:VF,fragmentShader:'void main(){gl_FragColor=vec4(0.);}'});

// ---------- lotes ----------
const lote=(g,m,nome,ro)=>{const s=new T3.InstancedMesh(g,m,MAXK);s.instanceMatrix.setUsage(T3.DynamicDrawUsage);s.count=0;s.visible=false;s.frustumCulled=false;s.matrixAutoUpdate=false;s.receiveShadow=true;s.name=nome;s.renderOrder=ro||0;
 // passes com material próprio (mapa de altura do módulo de luz) não conhecem os ossos: o lote não entra neles
 let n=0;s.onBeforeRender=(r,c,k,ge,mt)=>{n=s.count;if(mt!==s.material)s.count=0};s.onAfterRender=()=>{s.count=n};S.add(s);return s};
const M0=mats(Q()),mL0=lote(G.l1,M0.perto,'kart_0'),mL1=lote(G.l1,M0.perto,'kart_1'),mLM=lote(G.lm,M0.longe,'kart_2'),mL2=lote(G.l2,M0.longe,'kart_longe'),mCab=lote(G.l1,M0.perto,'kart_cabine'),mAd=lote(G.d0,M0.ad,'kart_adesivos',1.5),mF1=lote(G.fan,mFundo,'kart_fantasma_fundo',2),mF2=lote(G.fan,mFan,'kart_fantasma',3);
// coroa do dono do app: uma malha pequena, com o material dos karts, presa ao osso da cabeça; só desenha quando ele está na tela e perto (+1 chamada)
const geoCo=v=>{const c=EK.coroa(v),n=c.mat.length,cab=D.ossos.indexOf('cabeca'),d={p:new Int16Array(n*4),n:new Int16Array(n*2),u:new Int16Array(n*2),s:new Uint8Array(n*4),j:new Uint8Array(n*4),w:new Uint8Array(n*4),i:c.ind};
 for(let i=0;i<n;i++){for(let k=0;k<3;k++)d.p[i*4+k]=Math.round(c.pos[i*3+k]*QP);let x=c.nor[i*3],y=c.nor[i*3+1];const z=c.nor[i*3+2],l=Math.abs(x)+Math.abs(y)+Math.abs(z)||1;x/=l;y/=l;if(z<0){const q=(1-Math.abs(y))*(x>=0?1:-1);y=(1-Math.abs(x))*(y>=0?1:-1);x=q}d.n[i*2]=Math.round(x*511);d.n[i*2+1]=Math.round(y*511);d.s[i*4]=c.mat[i];d.s[i*4+1]=255;d.j[i*4]=cab;d.w[i*4]=32}return vista(geo(d))};
// quem é o dono e a versão da skin: o app manda em kart:dados (PK.dono, PK.skindono); aberta sozinha, vale o elokit e a versão b
const nomeDono=()=>PK.dono||EK.DONO,verDono=()=>/^[abc]$/.test(PK.skindono||'')?PK.skindono:'b';let verCo=verDono();const mCo=lote(geoCo(verCo),M0.perto,'kart_coroa');
// adesivos em 1.5: depois da mancha de contato (1), que senão pinta por cima da chapa vazada
const LOTES=[mL0,mL1,mLM,mL2,mCab,mAd,mF1,mF2,mCo],DE=[mL0,mL1,mLM,mL2];mF1.receiveShadow=mF2.receiveShadow=false;

// ---------- adesivos e nomes: um atlas cada ----------
const FA='"Saira Condensed","Arial Narrow",Arial,sans-serif';
// imagens de patrocinador (só as que o núcleo já conferiu: data:, blob: ou mesma origem); ao chegar, a folha é refeita
const IMG=new Map(),imgDe=u=>{let i=IMG.get(u);if(!i){i=new Image();i.onload=()=>{adCh.length=0;atlasAd()};i.onerror=()=>{i.ruim=1};i.src=u;IMG.set(u,i)}return i.complete&&i.naturalWidth&&!i.ruim?i:null};
const pinta=(x,s,cf)=>EK.folha(x,s,{...cf,i1:cf.p1&&cf.p1.img?imgDe(cf.p1.img):null,i2:cf.p2&&cf.p2.img?imgDe(cf.p2.img):null});
// o que vale para todos os karts: placa amarela (padrão) ou branca, e os dois patrocinadores de cota mais alta (lateral e bico)
const cfg=()=>{const P=PK.patros?PK.patros()||[]:[],p1=P[0]||null,p2=P[1]||p1,br=(PK.opcao?PK.opcao('placa','amarela'):'amarela')==='branca',ch=p=>p?[p.texto,p.cor,p.fundo,p.img?p.img.length+p.img.slice(-24):''].join('~'):'';const camp=PK.campeonato||'Várzea Grande';return{p1,p2,campeonato:camp,placa:br?'#f4f3ee':'#f6c700',ch:(br?'b':'a')+'|'+ch(p1)+'|'+ch(p2)+'|'+camp}};
// ---- pilha na placa de vídeo: 1024x512 por kart só na Ultra do computador; metade na Alta e na Média; celular até 512x256 ----
const GL=PK.R.getContext(),ESC=CELU?[.25,.375,.5,.5]:[.25,.5,.5,1];let adGL=null,adW=0,adH=0,adN=0,adNv=0,adCh=[],adFila=[],adT=0,adC=null,adM=[];
const adLiga=()=>{const st=PK.R.state;st.activeTexture(GL.TEXTURE0);st.bindTexture(GL.TEXTURE_2D_ARRAY,adGL)};
const adCria=(w,h,n)=>{if(adGL)GL.deleteTexture(adGL);adGL=GL.createTexture();adW=w;adH=h;adN=n;adNv=Math.floor(Math.log2(Math.max(w,h)))+1;adCh.length=0;adLiga();const A=GL.TEXTURE_2D_ARRAY;
 GL.texStorage3D(A,adNv,GL.RGBA8,w,h,n);GL.texParameteri(A,GL.TEXTURE_MIN_FILTER,GL.LINEAR_MIPMAP_LINEAR);GL.texParameteri(A,GL.TEXTURE_MAG_FILTER,GL.LINEAR);GL.texParameteri(A,GL.TEXTURE_WRAP_S,GL.CLAMP_TO_EDGE);GL.texParameteri(A,GL.TEXTURE_WRAP_T,GL.CLAMP_TO_EDGE);
 const ex=PK.R.extensions.get('EXT_texture_filter_anisotropic');if(ex)GL.texParameterf(A,ex.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,PK.R.capabilities.getMaxAnisotropy()));PK.R.state.unbindTexture();PK.R.properties.get(tAd).__webglTexture=adGL};
// pinta e envia a camada de um kart, com os níveis de redução feitos aqui (nada de gerar mipmap da pilha inteira)
const adManda=(i,s,cf)=>{const c=adC||(adC=document.createElement('canvas'));if(c.width!==adW||c.height!==adH){c.width=adW;c.height=adH}const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,adW,adH);
 if(!s.fan){x.scale(adW/FW,adH/FH);(PK.kart3.pintor||pinta)(x,s,cf,LAD)}
 adLiga();GL.pixelStorei(GL.UNPACK_FLIP_Y_WEBGL,false);GL.pixelStorei(GL.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);GL.pixelStorei(GL.UNPACK_COLORSPACE_CONVERSION_WEBGL,GL.NONE);GL.pixelStorei(GL.UNPACK_ALIGNMENT,4);
 let o=c;for(let l=0;l<adNv;l++){const w=Math.max(1,adW>>l),h=Math.max(1,adH>>l);if(l){const m=adM[l]||(adM[l]=document.createElement('canvas'));if(m.width!==w||m.height!==h){m.width=w;m.height=h}const y=m.getContext('2d');y.clearRect(0,0,w,h);y.imageSmoothingQuality='high';y.drawImage(o,0,0,w,h);o=m}
  GL.texSubImage3D(GL.TEXTURE_2D_ARRAY,l,0,0,i,w,h,1,GL.RGBA,GL.UNSIGNED_BYTE,o)}
 GL.pixelStorei(GL.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);PK.R.state.unbindTexture()};
const adChave=(s,cf)=>s.fan?'f':[s.nome,s.nv,s.elo,s.dono,cf.ch].join('|');
// uma fatia: no máximo ~5 ms de pintura e envio por vez; o resto fica para a próxima folga
const adPasso=()=>{adT=0;if(GL.isContextLost())return;const t0=performance.now(),cf=cfg();while(adFila.length){const i=adFila.shift(),k=PK.ks[i],s=k&&k.g.userData.K;if(s&&i<adN){adManda(i,s,cf);adCh[i]=adChave(s,cf)}if(performance.now()-t0>5)break}
 if(adFila.length)adT=setTimeout(adPasso,0);else{if(adC){adC.width=adC.height=0;adC=null}for(const m of adM)if(m)m.width=m.height=0;adM.length=0;agenda()}};
// confere o que mudou (karts, números, cores, placa, patrocinador, nível) e põe na fila só as camadas que mudaram; a primeira sai já, as outras em fatias
const atlasAd=()=>{const n=Math.min(MAXK,PK.ks.length);if(!n||GL.isContextLost())return;const e=ESC[Q()],w=FW*e,h=FH*e;if(w!==adW||h!==adH||n!==adN)adCria(w,h,n);
 const cf=cfg();adFila.length=0;for(let i=0;i<n;i++){const s=PK.ks[i].g.userData.K;if(s&&adCh[i]!==adChave(s,cf))adFila.push(i)}if(adFila.length&&!adT)adPasso()};
adCria(4,2,1);PK.R.domElement.addEventListener('webglcontextrestored',()=>setTimeout(()=>{adGL=null;adW=0;adCria(4,2,1);if(PK.ks.length&&PK.ks[0].g.userData.K)atlasAd()},0));
// ---------- etiquetas: uma linha por kart no atlas, com duas artes: nome (número em caixa + nome) e só o número ----------
// Três formas na tela: 1 nome (22 px numa tela de 700), 2 número (19 px), 3 número pequeno (14 px, a mesma arte do 2). A escolha é por quadro, em `etiquetas`.
const ETW=384,ETH=48,ETA=288,ETB=ETW-ETA,tNo=PK.tex(cvs(ETW,ETH*MAXK,()=>{})),gNo=new T3.InstancedBufferGeometry(),aL=new T3.InstancedBufferAttribute(new Float32Array(MAXK*4),4),aT=new T3.InstancedBufferAttribute(new Float32Array(MAXK*4),4);tNo.name='kart_etiquetas';
gNo.setAttribute('position',new T3.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));gNo.setAttribute('uv',new T3.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));gNo.setIndex([0,1,2,0,2,3]);aL.setUsage(T3.DynamicDrawUsage);aT.setUsage(T3.DynamicDrawUsage);gNo.setAttribute('aL',aL);gNo.setAttribute('aT',aT);gNo.instanceCount=0;gNo.boundingSphere=ESF();
const mNo=new T3.SpriteMaterial({map:tNo,depthTest:false,depthWrite:false,sizeAttenuation:false,toneMapped:false,fog:false});
// aL = posição no mundo + linha do atlas · aT = largura e altura (frações da altura da tela já divididas pela projeção), início e largura em u
mNo.onBeforeCompile=s=>{s.vertexShader=troca(s.vertexShader,['#include <common>','#include <common>\nattribute vec4 aL,aT;','#include <uv_vertex>',`vMapUv=vec2(aT.z+uv.x*aT.w,1.-(mod(aL.w,16.)*${ETH}.+2.+(1.-uv.y)*${ETH-4}.)/${ETH*MAXK}.);`,'modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 )','viewMatrix*vec4(aL.xyz,1.)','#ifndef USE_SIZEATTENUATION','scale=aT.xy;\n#ifndef USE_SIZEATTENUATION','( position.xy - ( center - vec2( 0.5 ) ) )','( position.xy + vec2( 0., floor( aL.w / 16. ) * 1.16 ) - ( center - vec2( 0.5 ) ) )'])};mNo.customProgramCacheKey=()=>'kart3nome2';
const nomes=new T3.Sprite(mNo);nomes.geometry=gNo;nomes.frustumCulled=false;nomes.matrixAutoUpdate=false;nomes.renderOrder=5;nomes.name='kart_nomes';S.add(nomes);
// nome curto, a mesma regra da interface: primeiro nome; se repete na bateria, com a inicial do último; acima de 12 letras, reticências
const curto=(n,cheio)=>{const p=x=>String(x).trim().split(/\s+/),a=p(n);let c=a[0];if(a.length>1&&PK.ks.some(k=>k.n!==n&&p(k.n)[0]===c)){const u=a[a.length-1];c=/^[(\d]/.test(u)?String(n):c+' '+u[0].toUpperCase()+'.'}if(!cheio&&c.length>12)c=c.slice(0,11)+'…';return c};
// letra do nome: a itálica condensada do app quando a página a tem (família "h6ec", da interface); senão a Saira condensada reta
const fno=()=>{try{if(document.fonts.check('italic 800 30px "h6ec"')&&[...document.fonts].some(f=>/h6ec/.test(f.family)&&f.style==='italic'))return['italic 800','"h6ec",'+FA]}catch(e){}return['800',FA]};
const xNo=tNo.image.getContext('2d'),etq=(i,s)=>{const x=xNo,h=ETH-4,k=h*.21,num=s.nv!=null&&s.nv!==''?String(s.nv):'',ct=PK.light(s.ce)?'#14090a':'#ffffff',eu=!!PK.eu&&PK.eu===s.nome,F=fno();x.save();x.clearRect(0,i*ETH,ETW,ETH);x.translate(0,i*ETH+2);x.textBaseline='alphabetic';x.textAlign='center';
 const par=(X,w,c,m)=>{x.fillStyle=c;x.beginPath();x.moveTo(X+k+m*.6,m);x.lineTo(X+w-m*1.4,m);x.lineTo(X+w-k-m*.6,h-m);x.lineTo(X+m*1.4,h-m);x.closePath();x.fill()};
 x.font=`800 34px ${FA}`;const mn=x.measureText(num||'0'),an=mn.actualBoundingBoxAscent||24,wn=Math.min(ETB-k-16,mn.width),wB=Math.round(wn+k+18),fio=ct==='#ffffff'?'rgba(255,255,255,.95)':'rgba(20,9,10,.92)';
 const caixa=X=>{par(X,wB,fio,0);par(X,wB,s.ce,2.4);x.fillStyle=ct;x.font=`800 34px ${FA}`;x.save();x.translate(X+wB/2,(h+an)/2);x.scale(Math.min(1,wn/mn.width),1);x.fillText(num,0,0);x.restore()};
 // arte 1: nome em placa escura (amarela para o piloto de quem está vendo), com o número em caixa na cor do kart
 const t=curto(s.nome).toUpperCase();x.font=`${F[0]} 30px ${F[1]}`;const mt=x.measureText(t),at=mt.actualBoundingBoxAscent||22,wt=Math.min(ETA-wB-22,mt.width),wP=wt+k+20,X0=wB-k-2;
 par(X0,wP,eu?'#ffd500':'rgba(18,14,15,.93)',0);x.fillStyle=eu?'#14090a':'#ffffff';x.save();x.translate(X0+wP/2+1,(h+at)/2);x.scale(Math.min(1,wt/mt.width),1);x.fillText(t,0,0);x.restore();caixa(0);
 caixa(ETA);x.restore();s.wA=Math.ceil(X0+wP);s.wB=wB};
const rotula=()=>{PK.ks.forEach((k,i)=>{const s=k.g.userData.K;if(s&&i<MAXK)etq(i,s)});tNo.needsUpdate=true};
const blobT=PK.tex(cvs(128,192,(x,w,h)=>{x.filter='blur(11px)';x.fillStyle='rgba(0,0,0,.62)';x.beginPath();x.roundRect(28,26,w-56,h-52,18);x.fill();x.filter='blur(5px)';x.fillStyle='rgba(0,0,0,.35)';for(const [a,b] of[[26,44],[84,44],[24,134],[86,134]]){x.beginPath();x.roundRect(a,b,18,26,4);x.fill()}})),gBlob=new T3.PlaneGeometry(1.95,2.75).rotateX(-Math.PI/2).rotateY(Math.PI),mBlob=new T3.MeshBasicMaterial({map:blobT,transparent:true,depthWrite:false,opacity:.35});

// ---------- criação: cada kart é um grupo leve (posição e estado); o desenho é dos lotes ----------
// K.ce = cor própria do piloto (etiqueta, igual à torre e ao mapa: distingue dois do mesmo elo); K.a e K.b = cores do kit do elo
// l = nome (visible, scale, position e userData.s valem como no sprite antigo), h = capacete, blob = sombra falsa (só o fantasma desenha), K = estado
const NOMEW=new Map();
function kart(nome,num,fan,elo=3){elo=elo9(elo);const dono=!fan&&nome===nomeDono()?verDono():null,kit=dono?EK.dono(dono):EK.elos[elo],{base:a,segunda:b}=kit.cores,g=new T3.Group(),h=new T3.Object3D(),l=new T3.Object3D();
 let sh;if(fan){sh=new T3.Mesh(gBlob,mBlob.clone());sh.renderOrder=1}else sh=new T3.Object3D();sh.position.y=.022;l.position.y=1.95;l.scale.set(.1,.0266,1);l.userData.s=[.1,.0266];g.add(sh,l,h);
 for(const o of[sh,l,h]){o.updateMatrix();o.matrixAutoUpdate=false}
 const st={nome,num,elo,dono,lin:kit.i,a,b,ce:PK.cor(nome)[0],fan:!!fan,lod:-1,forca:-1,px:0,d2:0,vis:true,fria:true,ang:0,angF:0,sa:NaN,ax:0,ay:0,st:0,thr:0,brk:0,bump:0,v:0,i:0,nv:num,et:0,ea:0,wA:60,wB:30,ex:0,ey:0,hy:0,J:jeito(nome)};
 Object.assign(g.userData,{fantasma:!!fan,h,l,fw:null,blob:sh,anim,K:st,sombra:fan?null:G.som});S.add(g);return g}
function anim(){} // o laço dos karts é um só (HOOK.frame abaixo); fica pela interface
const monta=()=>{let fan=0;vesteDono();PK.ks.forEach((k,i)=>{const s=k.g.userData.K;if(!s||i>=MAXK)return;s.i=i;s.fria=true;s.nv=s.num;if(s.fan){fan=1;uF.cor.value.set(s.a).lerp(new T3.Color('#ffffff'),.12)}
  etq(i,s)});
 tNo.needsUpdate=true;atlasAd()};
PK.HOOK.setup.push(monta);
// a versão da skin pode mudar com os karts já na pista
const vesteDono=()=>{const v=verDono();if(v!==verCo){verCo=v;mCo.geometry.dispose();mCo.geometry=geoCo(v)}for(const k of PK.ks){const s=k.g.userData.K;if(!s||s.fan)continue;s.dono=s.nome===nomeDono()?v:null;const c=s.dono?EK.dono(v):EK.elos[s.elo];s.lin=c.i;s.a=c.cores.base;s.b=c.cores.segunda}};
const refaz=()=>{if(PK.ks.length&&PK.ks[0].g.userData.K){vesteDono();rotula();atlasAd()}};
if(document.fonts&&document.fonts.load)Promise.all([document.fonts.load(`800 40px ${FA}`),document.fonts.load('italic 800 30px "h6ec"')]).then(()=>{adCh.length=0;refaz();agenda()},()=>{});PK.HOOK.dados&&PK.HOOK.dados.push(refaz);PK.HOOK.opcao&&PK.HOOK.opcao.push(c=>{if(c==='placa')refaz()});
const veste=()=>{const q=Q(),M=mats(q);veste1(tMask);veste1(tAlt);mL0.material=mL1.material=mCab.material=mCo.material=M.perto;mLM.material=mL2.material=M.longe;mAd.material=M.ad;if(q>1)quer0()};
PK.qual&&PK.qual.aoMudar.push(()=>{if(PK.ks.length&&PK.ks[0].g.userData.K)atlasAd();veste();for(const k of PK.ks)if(k.g.userData.K)k.g.userData.K.lod=-1});

// ---------- nível de detalhe (tamanho na tela, com teto por qualidade e folga para não piscar) ----------
const TETO=[[0,2,7],[0,3,12],[3,12,12],[5,12,12]],LIM=[[1e9,74,20],[1e9,74,14],[190,48,13],[130,30,9]],ADE=[80,50,48,30],ORC=[0,0,56500,86500],CUS=[30700,8750,2700,937], // triângulos por kart, com os adesivos
 ord=new Array(MAXK),usa=[0,0,0],fr=new T3.Frustum(),mp=new T3.Matrix4(),esf=new T3.Sphere(new T3.Vector3(),1.9);let altura=0,largura=0;
PK.HOOK.resize.push((w,h)=>{altura=h;largura=w});
const nivel=(s,n)=>{s.lod=n};
function lods(ks,n,cab){const q=Q(),C=PK.C,f=(altura||(altura=PK.R.domElement.clientHeight||600))/(2*Math.tan(C.fov*Math.PI/360)),cp=C.position,L=LIM[q],T=TETO[q];C.updateMatrixWorld();fr.setFromProjectionMatrix(mp.multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse));
 for(let i=0;i<n;i++){const z=ks[i],s=z.g.userData.K,p=z.g.position,dx=p.x-cp.x,dy=.5-cp.y,dz=p.z-cp.z;s.px=1.6*f/Math.max(.3,Math.sqrt(dx*dx+dy*dy+dz*dz));if(z===cab)s.px=1e6;esf.center.set(p.x,.6,p.z);s.vis=z.g.visible&&(z===cab||fr.intersectsSphere(esf));
  let j=i;for(;j>0&&ord[j-1].g.userData.K.px<s.px;j--)ord[j]=ord[j-1];ord[j]=z}
 // celular, Alta e Ultra: o kart em foco vem primeiro e com malha completa; os outros dividem o que sobra do orçamento de triângulos
 if(CELU&&q>1){let orc=ORC[q],fi=-1;for(let i=0;i<n;i++){const z=ord[i],s=z.g.userData.K;if(!s.vis)continue;if(z.n===PK.foc&&!s.fan)fi=i;orc-=s.px>L[2]?2700:937}
  for(let v=-1;v<n;v++){const i=v<0?fi:v;if(i<0||v===fi)continue;const z=ord[i],s=z.g.userData.K;if(!s.vis)continue;const h=s.lod>=0?.88:1,min=s.px>L[2]*(s.lod<3?h:1)?2:3;let m=min;
   if(s.px>(v<0?84:L[0])*(s.lod===0?.88:1)&&orc>=CUS[0]-CUS[min]&&G.l0)m=0;else if(s.px>L[1]*(s.lod<=1?.88:1)&&orc>=CUS[1]-CUS[min])m=1;orc-=CUS[m]-CUS[min];if(s.forca>=0)m=s.forca;if(m===0&&!G.l0)m=1;nivel(s,m)}return}
 usa[0]=usa[1]=usa[2]=0;for(let i=0;i<n;i++){const s=ord[i].g.userData.K;if(!s.vis)continue;let m=3;for(let k=0;k<3;k++)if(s.px>L[k]*(s.lod>=0&&s.lod<=k?.88:1)&&usa[k]<T[k]){m=k;usa[k]++;break}if(s.forca>=0)m=s.forca;if(m===0&&!G.l0)m=1;nivel(s,m)}}

// ---------- pose: ossos direto na textura ----------
const Z3=()=>new T3.Vector3(),Q4=()=>new T3.Quaternion(),nW=v3(D.nW).normalize(),e1=new T3.Euler(),M1=new T3.Matrix4(),M2=new T3.Matrix4(),BI={};D.ossos.forEach((n,i)=>BI[n]=i);
const base=(p,q,n)=>{const d=q.clone().sub(p).normalize(),t=n.clone().cross(d).normalize();return new T3.Matrix4().makeBasis(d,n.clone(),t)};
const braco=s=>{const a=PV('braco'+s),b=PV('ant'+s),c=PV('mao'+s),r={a,b,c,l1:a.distanceTo(b),l2:b.distanceTo(c),w:c.clone().sub(PV('volante')),ab:b.clone().sub(a),bc:c.clone().sub(b),ia:BI['braco'+s],ib:BI['ant'+s],ic:BI['mao'+s]};
 r.n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();r.polo=b.clone().sub(a.clone().add(c).multiplyScalar(.5)).normalize();r.B1=base(a,b,r.n).invert();r.B2=base(b,c,r.n).invert();return r};
const BR=[braco('E'),braco('D')],PC=PV('coluna'),PP=PV('peito'),PH=PV('cabeca'),PW=PV('volante'),PE=PV('eixo'),ME=PV('mangaE'),MD=PV('mangaD'),RE=PV('rodaE'),RD=PV('rodaD'),FE=PV('peE'),FD=PV('peD'),dPC=PP.clone().sub(PC),dPH=PH.clone().sub(PP),XX=new T3.Vector3(1,0,0);
const q1=Q4(),q2=Q4(),qT=Q4(),qH=Q4(),qV=Q4(),qa=Q4(),qb=Q4(),qx=Q4(),p1=Z3(),p2=Z3(),d=Z3(),pl=Z3(),el=Z3(),nn=Z3(),tt=Z3(),bx=Z3(),bz=Z3(),cp=Z3(),ch=Z3();
const bas=(a,b,n)=>{bx.copy(b).sub(a).normalize();bz.copy(n).cross(bx).normalize();return M2.makeBasis(bx,n,bz)};
const A0=new Float64Array(12);A0[0]=A0[5]=A0[10]=1;let lin=0;
// osso b: gira q em torno do pivô p levado para c; dentro=true compõe com o chassi (A0)
function osso(b,q,p,c,dentro){const x=q.x,y=q.y,z=q.z,w=q.w,a=1-2*(y*y+z*z),e=2*(x*y-w*z),f=2*(x*z+w*y),g=2*(x*y+w*z),h=1-2*(x*x+z*z),i=2*(y*z-w*x),j=2*(x*z-w*y),k=2*(y*z+w*x),l=1-2*(x*x+y*y),tx=c.x-(a*p.x+e*p.y+f*p.z),ty=c.y-(g*p.x+h*p.y+i*p.z),tz=c.z-(j*p.x+k*p.y+l*p.z);let o=(lin+b*3)*4;
 if(!dentro){OS[o]=a;OS[o+1]=e;OS[o+2]=f;OS[o+3]=tx;OS[o+4]=g;OS[o+5]=h;OS[o+6]=i;OS[o+7]=ty;OS[o+8]=j;OS[o+9]=k;OS[o+10]=l;OS[o+11]=tz;return}
 for(let r=0;r<12;r+=4,o+=4){const u=A0[r],v=A0[r+1],m=A0[r+2];OS[o]=u*a+v*g+m*j;OS[o+1]=u*e+v*h+m*k;OS[o+2]=u*f+v*i+m*l;OS[o+3]=u*tx+v*ty+m*tz+A0[r+3]}}
function chassi(rx,rz,ty){e1.set(rx,0,rz,'XYZ');M1.makeRotationFromEuler(e1);const m=M1.elements;A0[0]=m[0];A0[1]=m[4];A0[2]=m[8];A0[4]=m[1];A0[5]=m[5];A0[6]=m[9];A0[7]=ty;A0[8]=m[2];A0[9]=m[6];A0[10]=m[10];const o=lin*4;for(let i=0;i<12;i++)OS[o+i]=A0[i]}
let relogio=0;const qG=Q4(),qM=Q4(),ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// jeito de cada piloto, tirado do nome (o mesmo nome dá sempre o mesmo jeito): tr tronco · cb cabeça · an antecipação do olhar (0,8 a 1,25 s) · pr pressa da reação ·
// rl cabeça inclinada · pg altura da pegada no volante (rad) · ct cotovelos abertos · po postura · ol quanto olha em volta parado · gs gesto na chegada · f1, f2 fases
const jeito=n=>{let h=2166136261;n=String(n);for(let i=0;i<n.length;i++){h^=n.charCodeAt(i);h=Math.imul(h,16777619)}const r=()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return(h>>>0)/4294967296};r();
 return{tr:.8+r()*.5,cb:.85+r()*.3,an:.8+r()*.45,pr:.75+r()*.6,rl:.7+r()*.6,pg:(r()-.45)*.36,ct:r(),po:(r()-.4)*.05,ol:.1+r()*.26,gs:r(),f1:r()*6.283,f2:r()*6.283}};
// Pose por código. Tudo sai do estado do kart no instante (q) e do tempo desde a chegada; a única memória é a suavização (1-exp(-k·dt)), que some com o tempo parado.
function pose(k,dt){const s=k.g.userData.K,q=k.g.userData.q,J=s.J;lin=s.i*NB*3;
 // valores da dinâmica (se faltarem, calcula daqui), suavizados no tempo com a pressa de cada piloto
 const fim=k.fim,v=q.kmh!=null?q.kmh/3.6:q.v*(PK.TT/Math.max(k.lt||55,1e-3))*(1000/PK.LEN);let ax=q.ax;if(ax==null)ax=0;const ay=cl(q.ay!=null?q.ay:v*v*q.k*PK.LEN/9810,-2.2,2.2),str=cl(q.steer!=null?q.steer:q.k*2.6,-.6,.6),thr=q.thr!=null?q.thr:v<.2?0:1,brk=q.brk!=null?q.brk:cl(-ax*1.4,0,1),bump=q.bump||0;ax=cl(ax,-1.6,.9);
 // olhar: o ponto da linha de corrida que o kart alcança em 0,8 a 1,25 s (a cabeça entra na curva antes do volante); devagar, parado ou depois da chegada, acompanha o volante
 let hy=-str*1.35-q.k*2.2;const DN=PK.DIN;if(DN&&DN.alvo&&v>2&&!fim&&q.X!=null){DN.alvo(q.X+cl(v*J.an,4,22),q.o||0);const dx=DN.aX-q.x,dz=DN.aZ-q.z,sa=Math.sin(q.a),ca=Math.cos(q.a);hy=Math.atan2(dx*ca-dz*sa,Math.max(dx*sa+dz*ca,.5))*J.cb}hy=cl(hy,-.66,.66);
 if(!dt||s.fria){s.ax=ax;s.ay=ay;s.st=str;s.thr=thr;s.brk=brk;s.bump=bump;s.hy=hy;s.fria=false}
 else{const pr=J.pr;s.ax+=(ax-s.ax)*(1-Math.exp(-dt*5.5*pr));s.ay+=(ay-s.ay)*(1-Math.exp(-dt*6*pr));s.st+=(str-s.st)*(1-Math.exp(-dt*14));const e=1-Math.exp(-dt*12);s.thr+=(thr-s.thr)*e;s.brk+=(brk-s.brk)*e;s.bump+=(bump-s.bump)*(1-Math.exp(-dt*16));s.hy+=(hy-s.hy)*(1-Math.exp(-dt*7.5*pr))}
 // rodas: giram pela distância andada, também depois da chegada (teto por segundo para não parecer girar ao contrário)
 const vt=q.X!=null?q.X:(k.s||0)*PK.LEN,ds=s.sa===s.sa?vt-s.sa:0;s.sa=vt;if(dt){const gi=cl(ds/.145,0,Math.min(.62,37*dt));s.ang=(s.ang+gi)%6.28318530718;s.angF=(s.angF+gi*1.03)%6.28318530718}
 if(s.lod===3){chassi(-s.ax*.012,-s.ay*.012,0);return}
 const t=relogio+s.i*1.7,par=v<.6,lenta=par?1:0,vib=cl(v/20,0,1),bu=s.bump,rep=PK.mode==='replay',tc=PK.t;
 // parado no grid cada um olha em volta do seu jeito; quando as luzes começam a acender, todos olham para a frente
 const olha=par&&!fim?(rep&&tc<1?1-ss(-3.2,-1.6,tc):.7):0,vago=olha*J.ol*(Math.sin(t*(.31+.22*J.ct)+J.f1)+.45*Math.sin(t*.83+J.f2));
 // chegada: 1 vencedor (os dois braços, depois o direito), 2 soco no ar com o direito, 3 aceno com o esquerdo. Peso só do tempo desde a bandeirada (vale com o tempo parado ou arrastado)
 let fe=0,fe2=0,tf=0,tp=0,so=0;if(fim&&rep&&k.d&&k.d.fin!=null&&!k.d.nc){tf=tc-k.d.fin;tp=k.d.pos===1?1:k.d.pos<=3||J.gs<.4?2:J.gs<.78?3:0;if(tp&&tf>.25){const du=tp===1?7.2:4.6;fe=ss(.25,.75,tf)*(1-ss(du-.7,du,tf));fe2=tp===1?fe*(1-ss(3,3.8,tf)):0;so=Math.max(0,Math.sin(tf*7.5))}}
 osso(BI.eixo,qx.setFromAxisAngle(XX,s.ang),PE,PE,false);
 const gE=-s.st*(s.st<0?1.12:1)*.5,gD=-s.st*(s.st>0?1.12:1)*.5;qa.set(0,Math.sin(gE),0,Math.cos(gE));qb.set(0,Math.sin(gD),0,Math.cos(gD));osso(BI.mangaE,qa,ME,ME,false);osso(BI.mangaD,qb,MD,MD,false);
 qx.setFromAxisAngle(XX,s.angF);qa.multiply(qx);qb.multiply(qx);rod(BI.rodaE,qa,RE,ME,gE);rod(BI.rodaD,qb,RD,MD,gD);
 // chassi
 const tr=lenta*.0011*Math.sin(t*61)+vib*.0009*Math.sin(t*83+1)+bu*.006*Math.sin(t*47),tr2=lenta*.0016*Math.sin(t*53+2)+vib*.0012*Math.sin(t*71)+bu*.012*Math.sin(t*39+.5);
 chassi(-s.ax*.020+tr2*.6,-s.ay*.0135+tr2,tr);
 // volante
 const vo=cl(s.st*2.6,-1.35,1.35)+bu*.05*Math.sin(t*44);qV.setFromAxisAngle(nW,-vo);osso(BI.volante,qV,PW,PW,true);
 // tronco: a inércia leva o corpo para fora da curva (até ~8°) e para a frente na freada; os ombros acompanham um pouco o olhar; a cabeça fica de pé e olha para dentro
 const lat=cl(-s.ay*.058*J.tr,-.15,.15)+olha*.012*Math.sin(t*.7+J.f2),fr_=-s.ax*.09+J.po-fe*.06,tor=-vo*.06+s.hy*.16+vago*.25;
 q1.setFromEuler(e1.set(fr_*.5+tr2*1.5,tor*.4,lat*.55,'XYZ'));q2.setFromEuler(e1.set(fr_*.5,tor*.6,lat*.45,'XYZ'));qT.copy(q1).multiply(q2);osso(BI.coluna,q1,PC,PC,true);cp.copy(dPC).applyQuaternion(q1).add(PC);osso(BI.peito,qT,PP,cp,true);
 qH.setFromEuler(e1.set(-s.ax*.05+.03+bu*.07*Math.sin(t*41)-fe*(.13+.05*so)-olha*.03,cl(s.hy+vago,-.7,.7),s.ay*.05*J.rl+tr2*2+bu*.035*Math.sin(t*33+1),'YXZ'));ch.copy(dPH).applyQuaternion(qT).add(cp);osso(BI.cabeca,qH,PH,ch,true);
 // pés nos pedais
 osso(BI.peD,qx.setFromAxisAngle(XX,(s.thr-.3)*.16),FD,FD,true);osso(BI.peE,qx.setFromAxisAngle(XX,s.brk*.18-.03),FE,FE,true);
 // braços: dois ossos do ombro até a mão. A mão segue o aro na altura em que cada piloto pega; o cotovelo abre com a força lateral; nos gestos a mão larga o volante e sobe
 for(let c=0;c<2;c++){const r=BR[c],sg=c?-1:1,w=c?(tp===1||tp===2?fe:0):(tp===1?fe2:tp===3?fe:0);p1.copy(r.a).sub(PP).applyQuaternion(qT).add(cp);
  qG.setFromAxisAngle(nW,sg*J.pg);qM.copy(qV).multiply(qG);p2.copy(r.w).applyQuaternion(qM).add(PW);
  if(w>0){if(tp===3)tt.set(r.a.x+.25+.07*Math.sin(tf*9),r.a.y+.2+.02*Math.sin(tf*18),r.a.z+.13);else tt.set(r.a.x+sg*(.12+.03*Math.sin(tf*5+c)),r.a.y+.3+.075*Math.max(0,Math.sin(tf*7.5+c*.7)),r.a.z+.15);p2.lerp(tt.sub(PP).applyQuaternion(qT).add(cp),w)}
  d.copy(p2).sub(p1);let L=d.length();const mx=(r.l1+r.l2)*.998;if(L>mx){d.multiplyScalar(mx/L);p2.copy(p1).add(d);L=mx}d.divideScalar(L);
  const xx=(r.l1*r.l1-r.l2*r.l2+L*L)/(2*L),hh=Math.sqrt(Math.max(0,r.l1*r.l1-xx*xx));pl.copy(r.polo).applyQuaternion(qT);pl.x+=sg*(J.ct*.2+Math.abs(s.ay)*.09+w*.5);pl.y-=w*.4;pl.addScaledVector(d,-pl.dot(d)).normalize();el.copy(p1).addScaledVector(d,xx).addScaledVector(pl,hh);
  nn.copy(el).sub(p1).cross(tt.copy(p2).sub(p1)).normalize();qa.setFromRotationMatrix(bas(p1,el,nn).multiply(r.B1));qb.setFromRotationMatrix(bas(el,p2,nn).multiply(r.B2));
  osso(r.ia,qa,r.a,p1,true);el.copy(r.ab).applyQuaternion(qa).add(p1);osso(r.ib,qb,r.b,el,true);p2.copy(r.bc).applyQuaternion(qb).add(el);if(w>0)qM.slerp(qb,w);osso(r.ic,qM,r.c,p2,true)}}
function rod(b,q,p,m,g){const c=Math.cos(2*g),s=Math.sin(2*g),x=p.x-m.x,z=p.z-m.z;tt.set(m.x+x*c+z*s,p.y,m.z-x*s+z*c);osso(b,q,p,tt,false)}

// ---------- etiquetas por quadro: quem ganha nome, quem ganha número, quem some ----------
// Regra (DESIGN 3.3 e 8.3): abertura e largada só número; na corrida, nome no kart seguido, nos dois vizinhos de posição e no piloto de quem vê, número nos outros;
// kart pequeno na tela vira número pequeno; no Fantasma, nome nos dois; na Pista, na chegada e no resultado, nada. Etiqueta que cobriria outra de mais prioridade
// desce de forma e, se nem assim couber, some (com folga para não piscar). Nada é alocado: retângulos aceitos em ER.
const ER=new Float32Array(MAXK*4),EE=[1,19/22,14/22];
function etiquetas(ks,n){const modo=PK.mode,seq=PK.seq||'corrida';if(modo==='pista'||seq==='chegada'||seq==='resultado'){for(let i=0;i<n;i++)ks[i].g.userData.K.et=0;return 0}
 const C=PK.C,e=mp.elements,H=altura||600,W=largura||H*C.aspect,U=C.projectionMatrix.elements[5]*H/2,hp=H*.03133,longe=H*.047,soNum=seq==='abertura'||seq==='largada'&&PK.t<6,todos=modo==='fantasma',eu=PK.eu,foc=PK.foc;
 let kf=null,ka=null,kb=null,da=1e9,db=-1e9;for(let i=0;i<n;i++)if(ks[i].n===foc){kf=ks[i];break}
 if(kf&&!soNum&&!todos)for(let i=0;i<n;i++){const z=ks[i];if(z===kf)continue;const d=(z.s||0)-(kf.s||0);if(d>0?d<da:false){da=d;ka=z}if(d<=0&&d>db){db=d;kb=z}}
 let na=0;
 for(let vez=0;vez<3;vez++)for(let i=0;i<n;i++){const k=ord[i],s=k.g.userData.K,l=k.g.userData.l,pri=k===kf?0:k===ka||k===kb||(eu&&k.n===eu)?1:2;if(pri!==vez)continue;
  if(!l.visible||!k.g.visible){s.et=0;continue}const p=k.g.position,x=p.x,y=p.y+l.position.y,z=p.z,w=e[3]*x+e[7]*y+e[11]*z+e[15];if(w<=.01){s.et=0;continue}
  const cx=((e[0]*x+e[4]*y+e[8]*z+e[12])/w*.5+.5)*W,cy=(.5-(e[1]*x+e[5]*y+e[9]*z+e[13])/w*.5)*H,peq=s.px<longe*(s.et===3?1.15:1);
  let f=todos?1:soNum?2:pri<2?1:2;if(peq&&k!==kf&&!todos)f=3;else if(peq&&f===2)f=3;
  // tenta a forma pedida; o nome de um vizinho (ou do fantasma) que cobriria outro sobe um andar antes de virar número
  let ok=0,an=0;for(;f<=3&&!ok;f++)for(let v=0;v<(f===1&&(pri===1||todos)?2:1)&&!ok;v++){const hh=hp*EE[f-1]*.5,ww=hh*(f===1?s.wA:s.wB)/(ETH-4),ja=s.et===f&&s.ea===v,m=ja?-2:3,yc=cy-v*hh*2.32,x0=cx-ww-m,x1=cx+ww+m,y0=yc-hh-m,y1=yc+hh+m;ok=f;an=v;
   if(pri||todos)for(let j=0;j<na;j++){const o=j*4;if(x0<ER[o+2]&&x1>ER[o]&&y0<ER[o+3]&&y1>ER[o+1]){ok=0;break}}
   if(ok){const o=na++*4;ER[o]=cx-ww;ER[o+1]=yc-hh;ER[o+2]=cx+ww;ER[o+3]=yc+hh;s.ex=ww*2/U;s.ey=hh*2/U}}
  s.et=ok;s.ea=an}
 // do mais longe ao mais perto (as de perto ficam por cima)
 let no=0;const A=aL.array,B=aT.array;for(let i=n-1;i>=0;i--){const k=ord[i],s=k.g.userData.K;if(!s.et)continue;const o=no++*4,p=k.g.position;A[o]=p.x;A[o+1]=p.y+k.g.userData.l.position.y;A[o+2]=p.z;A[o+3]=s.i+16*s.ea;B[o]=s.ex;B[o+1]=s.ey;
  if(s.et===1){B[o+2]=0;B[o+3]=s.wA/ETW}else{B[o+2]=ETA/ETW;B[o+3]=s.wB/ETW}}
 return no}

// ---------- câmera Cabine: olho do piloto (desligue com PK.kartOlho=false) ----------
PK.kartOlho=PK.kartOlho??{y:1.005,tras:.36,baixa:.07};
const poe=(l,k,s)=>{const i=l.count++,e=k.g.matrixWorld.elements,a=l.instanceMatrix.array,o=i*16;for(let c=0;c<12;c++)a[o+c]=e[c]*KS;a[o+12]=e[12];a[o+13]=e[13];a[o+14]=e[14];a[o+15]=1;const k4=l.geometry.attributes.aK.array;k4[i*4]=s.i;k4[i*4+1]=s.lin};
PK.HOOK.frame.push(dt=>{const ks=PK.ks,n=Math.min(MAXK,ks.length);if(!n||!ks[0].g.userData.K)return;const cabine=PK.cam==='cabine';let cab=null;
 if(cabine){const f=PK.foc;cab=ks[0];for(let i=0;i<n;i++)if(ks[i].n===f){cab=ks[i];break}const O=PK.kartOlho,q=cab.g.userData.q;if(O&&q){const C=PK.C;C.position.y+=O.y-1.1;C.position.x-=Math.sin(q.a)*(O.tras-.05);C.position.z-=Math.cos(q.a)*(O.tras-.05);C.rotateX(-(O.baixa||0));C.updateMatrixWorld()}}
 relogio+=dt;for(let i=0;i<n;i++){const g=ks[i].g;g.rotation.z=0;g.updateMatrix();g.matrixWorld.copy(g.matrix)} // a inclinação é do chassi, com as rodas no chão
 lods(ks,n,cab);for(let i=0;i<LOTES.length;i++)LOTES[i].count=0;
 const lim=ADE[Q()];let mexeu=false;const no=etiquetas(ks,n);
 for(let i=n-1;i>=0;i--){const k=ord[i],s=k.g.userData.K;
  if(!s.vis||!k.g.userData.q){s.fria=true;s.sa=NaN;continue}pose(k,dt);mexeu=true;
  if(s.fan){uF.t.value=relogio;const ge=s.lod===0?G.fan0:s.lod===1?G.fan:G.fanm;if(mF1.geometry!==ge)mF1.geometry=mF2.geometry=ge;poe(mF1,k,s);poe(mF2,k,s)}
  else if(k===cab){const ge=s.lod===0?G.cab0:cab1();if(mCab.geometry!==ge)mCab.geometry=ge;poe(mCab,k,s)}
  else poe(DE[s.lod],k,s);
  if(!s.fan&&s.lod<3&&s.px>lim)poe(mAd,k,s);if(s.dono&&k!==cab&&s.px>18)poe(mCo,k,s)}
 if(mexeu)tOss.needsUpdate=true;gNo.instanceCount=no;nomes.visible=no>0;if(no){aL.needsUpdate=true;aT.needsUpdate=true}
 for(let i=0;i<LOTES.length;i++){const l=LOTES[i];l.visible=l.count>0;if(l.visible){l.instanceMatrix.needsUpdate=true;l.geometry.attributes.aK.needsUpdate=true}}});

PK.kart3={G,LIM,TETO,LAD,lotes:LOTES,folha:{get pronta(){return!adFila.length&&!adT},get medida(){return[adW,adH,adN]},refaz:()=>{adCh.length=0;refaz()},tela:(i,e=1)=>cvs(FW*e,FH*e,x=>{const k=PK.ks[i];if(k){x.scale(e,e);pinta(x,k.g.userData.K,cfg())}})},forca:n=>{for(const k of PK.ks)k.g.userData.K.forca=n;PK.redraw()}}; // forca(0..3) prende o nível de detalhe; -1 solta
// crédito do macacão (CC BY) junto do crédito do kart, se a página ainda não o tiver
{const c=document.querySelector('footer a[href*="sketchfab.com/Chenchanchong"]');if(c&&!/Elvaerwyn/.test(document.body.textContent)){const s=document.createElement('span');s.innerHTML=' Macacão: “Race suit”, de Elvaerwyn (<a style="color:inherit" href="https://github.com/slyedoc/bevy_make_human" target="_blank" rel="noopener">fonte</a>), <a style="color:inherit" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY</a>, modificado.';c.parentNode.appendChild(s)}}
veste();PK.kartFn=kart;PK.resetar()})();
