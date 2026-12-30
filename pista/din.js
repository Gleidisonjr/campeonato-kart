// din.js: a corrida. Tabela de posição de cada kart por bateria (posição e lateral a cada 0,1 s), estado do kart em qualquer instante, ritmo da folha.
// Saiu do index.html na rodada 6 sem mudar comportamento. Dono: `corrida`. Carrega ANTES do núcleo (index.html), que chama criaDIN(amb) uma vez; depois está em PK.DIN.
// amb = constantes do traçado (LEN, N, W, DS, PT, CURV, OFF, KL, LD, vel, TT), funções (at, cl, posOf, side) e o que muda: amb.HEAT (baterias), amb.heat (a que está aberta), amb.PIT.
// ================= dinâmica: tudo pré-calculado por bateria, sem estado por quadro (arrastar o tempo dá sempre a mesma cena) =================
// Física: perfil quase-estático (aderência, potência, freio, arrasto), arrancada, bicicleta simples (volante, deriva, g). Encenação: onde se ultrapassa, erros de linha, volta de desaceleração.
// Desempenho: nada aqui aloca por quadro nem por passo; funções que devolvem mais de um valor escrevem nas variáveis de rascunho anotadas ao lado.
window.criaDIN=amb=>{'use strict';const{LEN,N,W,DS,PT,CURV,OFF,KL,LD,vel,TT,at,cl,posOf}=amb;
 const SC=1000/LEN,G=9.81,H=.1,LH=LEN/2,md=i=>{i%=N;return i<0?i+N:i},ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)},mix=(a,b,w)=>a+(b-a)*w;
 const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;return(h>>>0)/4294967296};
 const h1=(a,b)=>{let h=Math.imul(a|0,374761393)^Math.imul((b|0)+7919,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
 const ru=(x,sd)=>{const i=Math.floor(x),f=x-i,u=f*f*f*(f*(f*6-15)+10);return mix(h1(i,sd),h1(i+1,sd),u)*2-1}; // ruído suave -1..1, fixo por piloto e lugar
 const cr=(a,b,c,d,f)=>b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a))); // Catmull-Rom
 // ---------- família de perfis: quem é mais lento perde em curva e freada, quase nada na reta ----------
 const sim=m=>{const ds=LD.map(d=>d*SC),k=KL.map(x=>Math.abs(x)/SC),M=235,mu=1.6*m*G,bk=.85*G*(.4+.6*m),v=k.map(c=>Math.min(78/3.6,Math.sqrt(mu/Math.max(c,1e-6)))),el=(u,c)=>{const l=Math.min(1,u*u*c/mu);return Math.sqrt(1-l*l)};
  for(let r=0;r<2;r++){for(let i=0;i<N;i++){const j=(i+1)%N,u=v[i],F=Math.min(520,8200/Math.max(u,1))-.336*u*u-.028*M*G-.06*M*u*u*k[i];v[j]=Math.min(v[j],Math.sqrt(Math.max(1,u*u+2*Math.min(F/M,.6*G*el(u,k[i]))*ds[i])))}
   for(let i=N-1;i>=0;i--){const j=(i+1)%N,u=v[j];v[i]=Math.min(v[i],Math.sqrt(u*u+2*(bk*el(u,k[j])+(.336*u*u+.028*M*G)/M)*ds[i]))}}return v};
 const v0=sim(1),FAM=[1,.9,.8,.7,.6,.5,.42,.35].map(m=>{const s=sim(m),v=vel.map((x,i)=>x*Math.min(1,s[i]/v0[i])),u=[0];for(let i=0;i<N;i++)u.push(u[i]+LD[i]/((v[i]+v[(i+1)%N])/2));const T=u[N];return{T,v,u:Float64Array.from(u,x=>x/T)}});
 const $_=new Float64Array(36); // rascunho numérico (variável solta com número quebrado aloca memória a cada escrita)
 let mA=FAM[0].u,mB=FAM[1].u;$_[1]=NaN; // $_[0] = peso da mistura, $_[1] = último ritmo; perfil do ritmo lt: mistura de duas famílias
 const memb=lt=>{if(lt===$_[1])return;$_[1]=lt;let j=0;while(j<FAM.length-2&&FAM[j+1].T<lt)j++;mA=FAM[j].u;mB=FAM[j+1].u;$_[0]=cl((lt-FAM[j].T)/(FAM[j+1].T-FAM[j].T),0,1)};
 const posR=(f,lt)=>{memb(lt);const A=mA,B=mB,w=$_[0];let a=0,b=N;while(b-a>1){const c=a+b>>1;mix(A[c],B[c],w)<=f?a=c:b=c}const u=mix(A[a],B[a],w);return(a+(f-u)/(mix(A[a+1],B[a+1],w)-u))/N}; // fração do tempo de volta -> fração da pista
 const fasR=(x,lt)=>{memb(lt);const A=mA,B=mB,w=$_[0],p=x/LEN,n=Math.floor(p),q=(p-n)*N,i=Math.min(N-1,q|0),u=mix(A[i],B[i],w);return n+u+(mix(A[i+1],B[i+1],w)-u)*(q-i)};
 const vR=(x,lt)=>{memb(lt);const A=mA,B=mB,i=md(Math.floor(x/DS));return DS/(mix(A[i+1]-A[i],B[i+1]-B[i],$_[0])*lt)};
 const xF=(F,lt)=>{const n=Math.floor(F);return(n+posR(F-n,lt))*LEN};
 // ---------- geometria contínua ----------
 const c4=(a,x)=>{const i=Math.floor(x),f=x-i,j=md(i);return j>0&&j<N-2?cr(a[j-1],a[j],a[j+1],a[j+2],f):cr(a[md(i-1)],a[j],a[md(i+1)],a[md(i+2)],f)};
 const PX_=Float64Array.from(PT,p=>p[0]),PZ_=Float64Array.from(PT,p=>p[1]),bord=()=>{const S_=window.PK&&PK.pistasup,l=S_&&S_.tL,r=S_&&S_.tR,m=.5;return[OFF.map((o,i)=>Math.min(o,(l?l[i]:-W)+m)),OFF.map((o,i)=>Math.max(o,(r?r[i]:W)-m)),l||OFF.map(()=>-W),r||OFF.map(()=>W)]};
 let BO=bord();
 // lê a (tabela fechada no traçado) em x, x+e e x-e e escreve em $_[d], $_[d+1], $_[d+2]; escrever no rascunho em vez de devolver evita alocar número a cada chamada
 const trio=(a,x,e,d)=>{for(let k=0;k<3;k++){const y=k?k===1?x+e:x-e:x,i=Math.floor(y),f=y-i,j=md(i),p=a[j>0?j-1:N-1],q=a[j],r=a[j+1<N?j+1:j+1-N],s=a[j+2<N?j+2:j+2-N];$_[d+k]=q+.5*f*(r-p+f*(2*p-5*q+4*r-s+f*(3*(q-r)+s-p)))}};
 // eixo(): ponto em $_[2..3] e tangente em $_[4..5]
 const eixo=x=>{const u=x/DS;trio(PX_,u,.35,24);trio(PZ_,u,.35,27);$_[2]=$_[24];$_[3]=$_[27];const tx=$_[25]-$_[26],tz=$_[28]-$_[29],l=Math.sqrt(tx*tx+tz*tz);$_[4]=tx/l;$_[5]=tz/l};
 // ---------- volta de desaceleração: sai da pista em i≈422, entra na faixa dos boxes e estaciona em fila ----------
 let ENT=null;const entrada=()=>{const i0=398,P=[];for(let i=i0;i<=420;i+=2)P.push(amb.side(i,mix(OFF[i],2,ss(400,416,i))));for(let k=amb.PIT.length-2;k>=2;k--)P.push([amb.PIT[k][0],amb.PIT[k][1]]);let p=P;
  for(let n=0;n<3;n++){const q=[p[0]];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];q.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}q.push(p[p.length-1]);p=q}
  const L=[0];for(let i=1;i<p.length;i++)L.push(L[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const T=L[L.length-1],R_=[];let j=0;for(let s=0;s<=T;s+=1){while(j<L.length-2&&L[j+1]<s)j++;const f=(s-L[j])/(L[j+1]-L[j]);R_.push([mix(p[j][0],p[j+1][0],f),mix(p[j][1],p[j+1][1],f)])}
  return{d0:i0*DS,T,p:R_,X:R_.map(q=>q[0]),Z:R_.map(q=>q[1])}};
 // leitura cúbica de uma tabela aberta (as pontas se repetem)
 const c4o=(a,x)=>{const n=a.length-1;x=x<0?0:x>n-.001?n-.001:x;const i=x|0;return cr(a[i>0?i-1:0],a[i],a[i+1],a[i+2<=n?i+2:n],x-i)};
 // viaBox(): ponto em $_[6..7] e tangente em $_[8..9]
 const viaBox=s=>{const e=.7,X=ENT.X,Z=ENT.Z,tx=c4o(X,s+e)-c4o(X,s-e),tz=c4o(Z,s+e)-c4o(Z,s-e),l=Math.sqrt(tx*tx+tz*tz)||1;$_[6]=c4o(X,s);$_[7]=c4o(Z,s);$_[8]=tx/l;$_[9]=tz/l};
 // ---------- interpolação das tabelas ----------
 // cúbica no tempo contínuo: lê a tabela a em t, t+h e t-h e escreve em $_[d..d+2]
 const lerT=(a,t,h,d)=>{const n=a.length-1;for(let k=0;k<3;k++){let u=(k?k===1?t+h:t-h:t)/H;u=u<0?0:u>n-.001?n-.001:u;const i=u|0,f=u-i,p=a[i>0?i-1:0],q=a[i],r=a[i+1],s=a[i+2<=n?i+2:n];$_[d+k]=q+.5*f*(r-p+f*(2*p-5*q+4*r-s+f*(3*(q-r)+s-p)))}};
 const gauss=(a,sg)=>{const r=Math.ceil(sg*3/H),K=2*r+1,w=new Float64Array(K);let s=0;for(let k=-r;k<=r;k++){w[k+r]=Math.exp(-.5*(k*H/sg)**2);s+=w[k+r]}const o=new Float64Array(a.length),n=a.length-1;
  for(let i=0;i<=n;i++){let q=0;if(i>=r&&i+r<=n){const b=i-r;for(let k=0;k<K;k++)q+=w[k]*a[b+k]}else for(let k=-r;k<=r;k++)q+=w[k+r]*(i+k<0?2*a[0]-a[-i-k]:i+k>n?a[n]:a[i+k]);o[i]=q/s}return o};
 // linha de cada piloto: a ideal + imprecisão própria (maior em quem é mais lento), fixa por volta e lugar
 const linha=(x,sd,am)=>c4(OFF,x/DS)+am*(.62*ru(x/47,sd)+.38*ru(x/19,sd+77))+(h1(sd,3)-.5)*.3;
 const lim=(x,o)=>{const u=x/DS,i=Math.floor(u),f=u-i,a=md(i),b=a+1<N?a+1:0,L=BO[0],R=BO[1],lo=mix(L[a],L[b],f),hi=mix(R[a],R[b],f);return o<lo?lo:o>hi?hi:o};
 const amp=lt=>.16+.42*cl((lt/52.949-1)/.22,0,1);
 // ---------- bateria inteira ----------
 // folga mínima entre centros na mesma linha; cresce um pouco com a velocidade
 const FG=v=>2.5+.045*v; // ALC (em base()): até quando se devolve o tempo perdido na largada parada (as folhas já o incluem no tempo total; as melhores voltas vêm depois)
 const bom=(()=>{const a=CURV.map(Math.abs);return a.map((_,i)=>{let s=0;for(let k=8;k<=32;k++)s+=a[md(i+k)];return s/25})})(),qs=[...bom].sort((a,b)=>a-b),B1=qs[N*.45|0],B2=qs[N*.75|0];
 const zeb=CURV.map((_,i)=>{for(let k=-7;k<=7;k++)if(Math.abs(CURV[md(i+k)])>.016)return 1;return 0}); // onde há zebra na beira
 const dentro=x=>{const i=Math.floor(x/DS);for(let k=10;k<70;k++){const c=CURV[md(i+k)];if(Math.abs(c)>.03)return Math.sign(c)}return 1}; // lado de dentro da próxima curva
 const wrap=x=>x>=-LH&&x<LH?x:((x%LEN)+LEN*1.5)%LEN-LH;
 // fase(): $_[10] = voltas completas (fração), $_[11] = tempo da volta em curso (sem o que se perde num erro). Lê o plano (d.pl): C[n] = hora em que completa a volta n
 const fase=(d,t)=>{const p=d.pl,C=p.C,L=d.laps;if(t>=C[L]){$_[10]=L;$_[11]=p.R[L];return}let n=1;if(t>=C[1]){let b=L;while(b-n>1){const c=n+b>>1;C[c]<=t?n=c:b=c}n++}
  const lt=p.R[n];let u=t-C[n];if(n===1){$_[10]=1+u/lt;$_[11]=lt;return}u=t-C[n-1];const e=p.em[n];if(e){let q=(u-e.u0)/(e.t1-e.t0);q=q<0?0:q>1?1:q;u-=e.perda*q*q*q*(q*(q*6-15)+10)}$_[10]=n-1+u/lt;$_[11]=lt};
 // ---------- plano da corrida: em que instante cada um completa cada volta ----------
 // A folha dá posição, voltas, tempo total e melhor volta; o resto é reconstituição. O plano procura tempos de volta que respeitem a folha ao milésimo e ponham as trocas de posição
 // espalhadas pela corrida, mais entre quem terminou perto. Contas em milissegundos inteiros e sorteio próprio com semente da bateria: a mesma bateria dá sempre a mesma corrida.
 // arranque parado até alcançar o ritmo lt: $_[21] = hora, $_[22] = posição (a mesma conta de base())
 const arranca=(g,re,lt)=>{let x=g,v=0;for(let i=0;i<400;i++)for(let q=0,f=0;q<5;q++){const tt=i*H+q*H/5;if(tt>=re){v+=(Math.min(3.5,32/Math.max(v,1))*Math.min(1,.45+(tt-re)*1.4)-.3-.003*v*v)*H/5;const vp=vR(x,lt);if(v>=vp&&tt>2){v=vp;f=1}x+=v*H/5}if(q===4&&f||f&&(f=2)){if(q===4){$_[21]=i*H+H;$_[22]=x;return}}}$_[21]=40;$_[22]=x};
 const volta1=(p,lt)=>{arranca(p.g,p.re,lt/1000);return Math.round($_[21]*1000+(1-fasR($_[22],lt/1000))*lt)}; // ms em que completa a 1ª volta andando no ritmo lt (ms)
 const curvas=(()=>{const o=[];let i0=CURV.findIndex(k=>Math.abs(k)<.012);for(let j=0;j<N;j++){const i=(i0+j)%N,c=Math.abs(CURV[i]);if(c<.03)continue;let mx=true;for(let k=-9;k<=9;k++)if(Math.abs(CURV[md(i+k)])>c||Math.abs(CURV[md(i+k)])===c&&k<0)mx=false;if(mx&&i*DS>60&&i*DS<LEN-70)o.push({i,s:CURV[i]>0?-1:1,c})}return o})(); // onde se erra: o miolo das curvas mais fechadas, saindo para fora
 const LARGO=curvas.map((c,q)=>[79,134,316,365].includes(c.i)?q:-1).filter(q=>q>=0); // curvas com área de escape: o pneu mais próximo fica a mais de 1,5 m de quem sai (conferido por lab/corr/pneus.mjs)
 const plano=function*(ds){const n=ds.length;let sx=Math.floor(hash(ds.map(d=>d.name+d.laps+':'+Math.round(d.fin*1000)).join())*2147483646)+1;
  const rd=m=>{sx=Math.imul(sx^sx>>>15,sx|1);sx=sx+0x6D2B79F5|0;let x=sx;x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);return((x^x>>>14)>>>0)%m};
  // grid: a folha não traz a largada; vale a ordem das melhores voltas (como numa tomada de tempo)
  const chave=d=>Math.round((isFinite(d.best)?d.best:d.bs*1.004)*1000),grid=ds.map((d,i)=>i).sort((a,b)=>chave(ds[a])-chave(ds[b])||a-b);
  const P=ds.map((d,i)=>{const sd=Math.floor(hash(d.name)*1e6)+d.n*131,L=d.laps,p={i,L,nc:!!d.nc,vaga:grid.indexOf(i),re:.16+.34*h1(sd,11),fin:Math.round(d.fin*1000),bs:Math.round(d.bs*d.sc*1000),bl:L>1?Math.max(2,Math.min(d.bls,L)):1,ts:d.ts,C:new Float64Array(L+1),R:new Float64Array(L+1),pe:new Float64Array(L+1),em:[],inc:[],l1:0,m:0,min:0};p.g=-(2.2+p.vaga*2.6);
   const acha=alvo=>{let a=p.bs*.7,b=p.bs*2.2;for(let q=0;q<26;q++){const c=(a+b)/2;volta1(p,c)<alvo?a=c:b=c}return(a+b)/2};
   if(L<=2){p.l1=acha(L===1?p.fin:p.fin-p.bs);p.C[1]=L===1?p.fin:p.fin-p.bs;p.m=p.bs;p.min=p.bs}
   else{let l1=Math.max(p.bs*1.012,p.fin/L*.985)+p.vaga*110,c1=0,m=0;for(let q=0;q<9;q++){c1=volta1(p,l1);m=(p.fin-c1-p.bs)/(L-2);if(m<p.bs+90){l1=Math.max(p.bs*.94,l1-p.bs*.012)}else break}
    if(m<p.bs+15){p.bs=Math.floor((p.fin-c1)/(L-1))-15;m=(p.fin-c1-p.bs)/(L-2)} // folha apertada demais para a largada parada: a melhor volta da cena cede o mínimo
    p.l1=l1;p.C[1]=c1;p.m=m;p.min=p.bs+Math.min(90,(m-p.bs)*.5)}
   return p});
  // erros e escapadas: poucos, em quem tem folga na folha, longe da melhor volta, um por terço
  {const cab=P.filter(p=>p.L>=6&&!p.nc).map(p=>({p,f:(p.m-p.min)*(p.L-2)})).filter(q=>q.f>3500),Lm=Math.max(...P.map(p=>p.L)),nE=cl(Math.round(cab.length*Lm/70),1,4),nW=cl(Math.round(cab.length*Lm/34),2,9);let z=rd(997);
   for(let q=0,ta=0;q<nE+nW&&cab.length&&ta<120;ta++){const c=cab[rd(cab.length)],p=c.p,esc=q<nE,pe=esc?1700+rd(1300):450+rd(500),t3=q%3,vv=Math.max(2,Math.floor(p.L*(t3/3))+1+rd(Math.max(1,Math.ceil(p.L/3))));
    if(vv>p.L-2||vv<3||p.pe[vv]||Math.abs(vv-p.bl)<1||pe>c.f*.3||p.inc.length>=(esc?1:2)||vv===p.bl-1&&esc)continue;c.f-=pe;z+=1+rd(3);p.pe[vv]=pe;p.inc.push({v:vv,perda:pe,esc,q:z,f:esc?1.65:-.1});q++}
   for(const p of P)if(p.inc.length){let s=0;for(const c of p.inc)s+=c.perda;p.m=(p.fin-p.C[1]-p.bs-s)/(p.L-2);p.min=Math.min(p.min,p.bs+(p.m-p.bs)*.6)}}
  yield;
  for(const p of P){let a=p.C[1];for(let v=2;v<p.L;v++){a+=v===p.bl?p.bs:p.m+p.pe[v];p.C[v]=Math.round(a)}if(p.L>1){p.C[p.L]=p.fin;}}
  // grupos com o mesmo número de voltas: só eles trocam de posição para valer. af = o quanto brigam (diferença de tempo total na folha)
  const G=[];for(const p of P){if(p.nc||p.L<3){p.gr=-1;continue}let g=G.find(q=>q.L===p.L);if(!g)G.push(g={L:p.L,k:[],S:[0,0,0],alvo:0});p.gr=G.indexOf(g);g.k.push(p.i)}
  const AF=[],TS=[];for(let a=0;a<n;a++){AF.push([]);TS.push([]);for(let b=0;b<n;b++){const r=Math.abs(P[a].ts-P[b].ts)/Math.max(P[a].ts,P[b].ts);AF[a].push(P[a].gr<0||P[a].gr!==P[b].gr?0:r<.004?1:r<.009?.8:r<.018?.5:.2);TS[a].push(Math.min(3500,Math.abs(P[a].ts-P[b].ts)*260))}}
  for(const g of G){let s=0;for(let q=1;q<g.k.length;q++)s+=AF[g.k[q-1]][g.k[q]];g.alvo=Math.min(g.L*.95,s*g.L*.5)/3;g.max=Math.ceil(g.L*.4)}
  const T3=new Float64Array(3),ter=(v,L)=>v*3<=L?0:v*3<=2*L?1:2;
  // custo de tudo o que envolve o piloto a; conta em T3 as trocas dele por terço
  const custo=a=>{const p=P[a],C=p.C,L=p.L;let c=0;T3[0]=T3[1]=T3[2]=0;
   for(let v=2;v<=L;v++)if(v!==p.bl){const r=(C[v]-C[v-1]-p.pe[v]-p.m)/520;c+=r*r*(v>=L-1?.045:.16)}
   for(let b=0;b<n;b++){if(b===a)continue;const q=P[b],D=q.C;
    if(p.gr>=0&&q.gr===p.gr){const s=a<b?1:-1,af=AF[a][b],viz=Math.abs(a-b)===1;let pv=0,tr=0;for(let v=1;v<=L;v++){const g=(D[v]-C[v])*s,ag=g<0?-g:g;
      if(ag<270)c+=(270-ag)/270*3;else if(viz&&ag>800)c+=af*Math.min(1.2,(ag-800)/2200)*.55;
      if(af<=.5&&v>2&&v<L-1){const w=TS[a][b]*(af<.3?1:.45);if(g<w)c+=(w-g)/1000*(af<.3?.55:.25)}
      if(v>=L-1&&g<300)c+=3+(300-g)/200;
      const sg=g<0?-1:1;if(v>1&&sg!==pv){T3[ter(v,L)]++;tr++}pv=sg}
     if(tr>G[p.gr].max)c+=(tr-G[p.gr].max)*1.2}
    else{const d=q.fin-p.fin;if(d<3000&&d>-3000&&!p.nc&&!q.nc)for(let r=1;r<3;r++){if(L-r<1||q.L-r<1)break;const g=(D[q.L-r]-C[L-r])*(d<0?-1:1);if(g<450)c+=(450-g)/130}}
    // melhor volta limpa: ninguém logo à frente nem no meio de uma troca quando ela começa e quando termina
    for(let r=0;r<2;r++){const x=r?p:q,y=r?q:p,X=x.C,Y=y.C;for(let e=x.bl-1;e<=x.bl;e++){const t=X[e];if(e<1)continue;let v=Math.round(e*y.L/x.L);v=v<1?1:v>y.L?y.L:v;while(v>1&&Y[v]>t+650)v--;while(v<y.L&&Y[v+1]<=t+650)v++;const g=t-Y[v],w0=x.gr===y.gr&&x.gr>=0?350:650,w1=x.gr===y.gr&&x.gr>=0?900:1700;if(g>-w0&&g<w1)c+=g<0?(g+w0)/220:(w1-g)/400}}}
   return c};
  const alvoC=(g,d,e)=>{let c=0;for(let k=0;k<3;k++){const x=g.S[k]+d*(e?1:0)*0+(e?e[k]:0)-g.alvo;c+=x<0?x*x*.55:x*x*.3}return c};
  // conta inicial das trocas de cada grupo
  for(const g of G)for(let x=0;x<g.k.length;x++)for(let y=x+1;y<g.k.length;y++){let pv=0;for(let v=1;v<=g.L;v++){const s=P[g.k[y]].C[v]<P[g.k[x]].C[v]?-1:1;if(v>1&&s!==pv)g.S[ter(v,g.L)]++;pv=s}}
  const mex=P.filter(p=>p.L>=4),Lx=Math.max(...P.map(p=>p.L)),MOV=mex.length?Math.max(1500,Math.min(9000,Math.round(2.4e6/(n*Lx)))):0,A0=new Float64Array(3),dT=new Float64Array(3);
  for(let it=0;it<MOV;it++){if(it%120===119)yield;const p=mex[rd(mex.length)],L=p.L;let u=2+rd(L-1),w=2+rd(L-1);if(u===w||u===p.bl||w===p.bl)continue;if(rd(3)&&Math.abs(u-w)>3)w=u+(w>u?1+rd(3):-1-rd(3));if(w<2||w>L||w===p.bl||w===u)continue;
   const q=1-it/MOV,de=(20+rd(Math.round(60+640*q))),C=p.C,ru_=C[u]-C[u-1]-p.pe[u]+de,rw=C[w]-C[w-1]-p.pe[w]-de;if(rw<p.min||ru_>p.m+(u>=L-1?3900:1500))continue;
   const g=p.gr<0?null:G[p.gr],c0=custo(p.i);A0.set(T3);const lo=Math.min(u,w),hi=Math.max(u,w),dd=u<w?de:-de;for(let v=lo;v<hi;v++)C[v]+=dd;const c1=custo(p.i);let d=c1-c0;
   if(g){for(let k=0;k<3;k++)dT[k]=T3[k]-A0[k];d+=alvoC(g,1,dT)-alvoC(g,0,null)}
   if(d<=.5*q*q*(rd(1000)/1000)){if(g)for(let k=0;k<3;k++)g.S[k]+=dT[k]}else for(let v=lo;v<hi;v++)C[v]-=dd}
  // para segundos; onde e quando acontece cada erro
  const feitos=[];for(const p of P){const c=ds[p.i];for(let v=1;v<=p.L;v++)p.R[v]=((v===1?0:p.C[v]-p.C[v-1])-p.pe[v])/1000;p.R[1]=p.l1/1000;for(let v=1;v<=p.L;v++)p.C[v]/=1000;p.C[p.L]=c.fin;if(p.L===1)p.C[1]=c.fin;
   for(const e of p.inc){const lt=p.R[e.v],du=e.perda/1000*2.3+(e.esc?1.2:1.5);e.perda/=1000;for(let q=0;q<curvas.length;q++){const cv=curvas[e.esc?LARGO[(e.q+q)%LARGO.length]:(e.q+q)%curvas.length];e.s=cv.s;e.cv=cv.i;e.u0=fasR(cv.i*DS-5,lt)*lt-du*.18;e.t0=p.C[e.v-1]+e.u0;if(!feitos.some(y=>Math.abs(y-e.t0)<16))break}feitos.push(e.t0);e.t1=e.t0+du;p.em[e.v]=e}p.inc.sort((x,y)=>x.t0-y.t0);p.pe=null;c.pl=p}
  return{grid,P,G}};
 const encena=function*(ds,PL){const n=ds.length,fT=Math.max(...ds.map(d=>d.fin))+2,NS=Math.ceil((fT+150)/H),arr=()=>new Float64Array(NS+1),K=ds.map(d=>({d,sd:Math.floor(hash(d.name)*1e6)+d.n*131,g:-(2.2+d.pl.vaga*2.6),oG:d.pl.vaga%2?1.5:-1.5,p:d.pl,ex:0,ei:0,cx:null,fx:0,b:arr(),F:arr(),x:arr(),e:arr(),o:arr(),nf:Math.ceil(d.fin/H),D:-1,v:0,bi:0,ol:0,re:0,sx:0,sv:0,tj:-1,dl:0}));for(const k of K){k.re=k.p.re;k.sx=k.g};
  BO=bord();ENT=entrada();
  // vagas: por ordem de chegada aos boxes (quem parou antes ocupa a primeira)
  [...K].sort((a,b)=>a.d.fin-b.d.fin).forEach((k,i)=>{k.vg=ENT.d0+ENT.T-1.5-i*2.7});K.forEach((k,i)=>{k.pre=!k.d.nc&&i?K[i-1]:null});
  // 1) base de cada um: arrancada -> ritmo da folha -> volta de desaceleração
  const cool=[];{const L=Math.ceil(ENT.d0+ENT.T)+2;for(let D=0;D<L;D++)cool.push(D<ENT.d0-6?Math.min(11.5,.66*vel[md(Math.floor(D/DS))]):D<ENT.d0+45?6.5:4.6);for(let D=L-2;D>=0;D--)cool[D]=Math.min(cool[D],Math.sqrt(cool[D+1]**2+2*1.5))}
  const base=(k,i0,i1)=>{const d=k.d,lt=k.p.R[1],re=k.re;let x=k.sx,v=k.sv,tj=k.tj;
   for(let i=i0;i<i1;i++){const t=i*H;
    if(t<d.fin){if(tj<0){k.b[i]=x;k.F[i]=fasR(x,lt);for(let q=0;q<5;q++){const tt=t+q*H/5;if(tt<re)continue;v+=(Math.min(3.5,32/Math.max(v,1))*Math.min(1,.45+(tt-re)*1.4)-.3-.003*v*v)*H/5;const vp=vR(x,lt);if(v>=vp&&tt>2){v=vp;tj=t+H}x+=v*H/5}}
     else{fase(d,t);k.F[i]=$_[10];k.b[i]=xF($_[10],$_[11])}}
    else{if(k.D<0){k.v=(k.b[i-1]-k.b[i-2])/H;k.D=(t-d.fin)*k.v}
     k.b[i]=d.laps*LEN+k.D;k.F[i]=d.laps+k.D/LEN;const r=k.vg-ENT.d0>0?k.vg-k.D:1e9,al=Math.min(cool[cl(Math.round(k.D),0,cool.length-1)],Math.sqrt(2*1.1*Math.max(0,r-.02)));k.v=k.v>al?Math.max(al,k.v-(r<14?4:2.2)*H):Math.min(al,k.v+1.4*H);const D0=k.D;k.D=Math.min(k.vg,D0+k.v*H);if(k.pre){const lim=k.pre.b[Math.min(NS,i+1)]-k.pre.d.laps*LEN-2.7;if(k.D>lim){k.D=Math.max(D0,lim);k.v=(k.D-D0)/H}}}}
   k.sx=x;k.sv=v;k.tj=tj};
  for(const k of K){for(let i=0;i<=NS;i+=600){base(k,i,Math.min(NS+1,i+600));yield}k.b=gauss(k.b,.25);k.b0=k.g;for(let i=0;i<=NS;i++){k.b[i]=Math.round(k.b[i]*1e6)/1e6;k.F[i]=Math.round(k.F[i]*1e9)/1e9}const m=Math.ceil(k.re/H);for(let i=0;i<Math.min(m,4);i++)k.b[i]=k.g}
  // 2) disputa: fila com folga, ultrapassagem encenada no trecho certo, retardatário abre
  const xe=Float64Array.from(K,k=>k.g),ee=new Float64Array(n),ve=new Float64Array(n),wk=new Float64Array(n),A=new Int32Array(n),A2=new Int32Array(n),lug=new Int32Array(n),ps=K.map(()=>null),PASS=[],TN={},marca=(k,t,w)=>{const C=k.p.C,b=k.p.bl,L=k.p.L;return t>C[b-1]-w&&t<C[b-1]||t>C[b]-w&&t<C[b]||t>C[L]-w},lim9=(k,t)=>{const a=k.p.bl>1?k.p.C[k.p.bl-1]:-9,b=k.p.C[k.p.bl];return t>a-12&&t<a+1||t>b-12&&t<b+1},lv=new Uint8Array(n),fe=new Int32Array(n).fill(-1),ab=K.map(()=>({w:0,s:1,n:0,r:0}));
  const Dd=(p,q,j)=>j*H<K[p].d.fin&&j*H<K[q].d.fin?wrap((K[p].F[j]-K[q].F[j])*LEN):wrap(K[p].b[j]-K[q].b[j]);
  const instante=i=>{const t=i*H,J=Math.min(NS,i+1);let m=0;for(let a=0;a<n;a++){const k=K[a];lug[a]=-1;if(k.b[i]-k.d.laps*LEN<ENT.d0-2){ve[a]=(k.b[J]-k.b[J>0?J-1:0])/H;A[m++]=a}else{ee[a]=0;xe[a]=k.b[i];ve[a]=(k.b[J]-k.b[J>0?J-1:0])/H;for(let c=0;c<n;c++){const p=ps[c];if(p&&(p.P===a||p.Q===a)){ps[p.P]=null;if(!p.volta)ps[p.Q]=null;p.t1=t}}}}
   for(let a=0;a<n;a++){const y=ab[a];y.n=0;y.r=0}for(let a=0;a<n;a++){const p=ps[a];if(p&&p.volta&&p.P===a){const y=ab[p.Q];if(p.f<2||p.w>.5)y.n++;y.r=Math.max(y.r,p.r)}}for(let a=0;a<n;a++){const y=ab[a];y.w=cl(y.w+(y.n?H/1.4:-H/1.8),0,1)}
   // erros e escapadas: ex = quanto o kart está fora da linha (0 a 1); só volta quando não há ninguém ao lado
   for(let q=0;q<m;q++){const a=A[q],k=K[a],I=k.p.inc;if(!I.length)continue;while(k.ei<I.length&&t>=I[k.ei].t0){k.cx=I[k.ei];k.ei++}const c=k.cx;if(!c)continue;let al=t>=c.t0+.25&&t<c.t0+.25+(c.t1-c.t0)*.6?1:0;
    if(!al&&k.ex>.25&&t>c.t0&&t<c.t1+5)for(let z=0;z<m;z++){const f=A[z];if(f!==a&&K[f].ex<.3&&Math.abs(wrap(xe[f]-xe[a]))<4.2){al=1;break}}
    k.ex=cl(k.ex+(al?H/1.1:-H/1.7),0,1);const p=ps[a];if(al&&p&&p.f<2&&(p.P===a||p.tent)){p.f=2;p.w=Math.min(p.w,1)}}
   // ordem na pista (circular), cortada no maior vão
   for(let q=0;q<m;q++){const a=A[q],w=wk[a]=wrap(xe[a]);let z=q-1;for(;z>=0&&wk[A[z]]<w;z--)A[z+1]=A[z];A[z+1]=a}
   if(m>1){let bi=0,bg=-1;for(let q=0;q<m;q++){const g=((xe[A[(q+m-1)%m]]-xe[A[q]])%LEN+LEN)%LEN;if(g>bg){bg=g;bi=q}}if(bi){for(let q=0;q<m;q++)A2[q]=A[(q+bi)%m];for(let q=0;q<m;q++)A[q]=A2[q]}}
   // retardatário ou kart já recolhendo logo adiante: ninguém começa disputa; tentativa em curso recolhe
   for(let q=0;q<m;q++){const a=A[q];lv[a]=0;for(let z=q-1;z>=0&&z>=q-5;z--){const f=A[z],df=wrap(xe[f]-xe[a]);if(df>90)break;if(df>-1&&Math.abs(K[a].F[i]-K[f].F[i])>.5&&df<14+Math.max(0,ve[a]-ve[f])*7){lv[a]=1;break}}
    const p=ps[a];if(lv[a]&&p&&p.tent&&p.f<2&&p.P===a){if(p.f<1)p.f=2;else if(!p.rec){p.rec=t;p.lg=wrap(xe[p.P]-xe[p.Q])}}}
   for(let q=0;q<m;q++){const a=A[q],k=K[a],p=ps[a],v=ve[a];lug[a]=q;let e=ee[a];
    e+=(p&&((p.P===a&&(e>0||p.tent&&p.rec&&p.f===1))||(p.Q===a&&e<0&&!p.tent))?0:(marca(k,t,8)?cl(-e*1.1,-3,3.4):cl(-e*.3,-1.1,1.6+cl(-e*.03-.3,0,.7))*(e<0?1.5-ss(9,17,v)*.95:1)))*H;
    if(p&&p.f===1&&!p.volta){const s=.95*ss(0,.7,t-p.t1a);if(p.tent){if(p.P===a)e+=(p.rec?-1.15*ss(0,.8,t-p.rec):s*(1-ss(p.ate-1.2,p.ate,p.g)))*H}else if(p.P===a)e+=s*H;else e-=s*H}
    if(p&&p.f===1&&p.volta&&e<3)e+=Math.max(0,1.7-Math.max(0,v-ve[p.Q]))*ss(0,.7,t-p.t1a)*H;
    let x=k.b[i]+e;
    for(let z=q-1;z>=0&&z>=q-3;z--){const f=A[z],pz=p&&(p.P===f||p.Q===f)?p:ps[f]&&ps[f].Q===a?ps[f]:null,pf=!!pz;if(pf&&pz.f===1||K[f].ex>.55||k.ex>.55)continue;const df=wrap(xe[f]-x);if(Math.abs(df)>70)continue;const gp=(t>K[a].d.fin-22?1.95+.03*v:FG(v))/cl(1-c4(CURV,x/DS)*c4(OFF,x/DS),.62,1);let r=gp;if(!pf)r+=gp*(p&&p.Q===a?p.r:ab[a].r);if(df<r)x+=K[f].ex>0||k.ex>0||k.fx>t?Math.max(df-r,-5*H):df-r}if(k.ex>0)k.fx=t+3;if(p&&p.f===1&&!p.volta&&p.lg!==undefined&&(p.tent?p.P===a:p.Q===a)){const o=p.tent?p.Q:p.P,y=xe[o]+(fe[o]===i?0:ve[o]*H)+(p.tent?p.lg:-p.lg);if(x>y&&x-y<12)x=Math.max(y,x-3*H)}fe[a]=i;
    ee[a]=x-k.b[i];xe[a]=x;k.e[i]=ee[a]}
   // fases das ultrapassagens
   for(let q=0;q<m;q++){const a=A[q],p=ps[a];if(!p||p.P!==a)continue;const g=wrap(xe[p.P]-xe[p.Q]);
    if(p.f===0){p.w=p.volta?ab[p.Q].w:Math.min(1,p.w+H/1.5);if(p.w>=1){p.f=1;p.t1a=t}}
    else if(p.f===1&&(p.volta?g<-6.5&&t-p.t1a>1.5||t-p.t1a>25:g<-11||t-p.t1a>16))p.f=2;else if(p.f===1){p.g=g;if(p.tent){if(!p.rec&&(t-p.t1a>4.6||g>0)){p.rec=t;p.lg=g}if(p.rec)p.lg-=1.15*ss(0,.8,t-p.rec)*H;if(p.rec&&g<=-FG(ve[a])-.1)p.f=2}else{p.r=ss(-2.8,1.5,g);if(t-p.t1a>1.2&&g>-4.5)p.lg=Math.max(p.lg===undefined?g-.3:p.lg,g-1.5)+1.2*H;if(p.tx===undefined&&g>=0)p.tx=t;if(g>=FG(ve[a])){p.f=2;p.r=1}}}
    else{p.w-=H/1.6;if(p.w<=0||p.volta&&p.w<.4){p.t1=t;ps[p.P]=null;if(!p.volta)ps[p.Q]=null}}}
   // novas ultrapassagens
   if(t>9)for(let q=1;q<=m;q++){if(q===m&&m<3)break;const P=A[q%m],Q=A[q-1];if(P===Q||ps[P]||ps[Q]||ab[P].n||K[P].ex>0||K[Q].ex>.2)continue;if(!(t<K[P].d.fin))continue;const g=wrap(xe[Q]-xe[P]),rel=ve[P]-ve[Q];if(g<0||g>Math.max(5,FG(ve[P])+rel*1.7+.6))continue;
     const D=Dd(P,Q,i),D2=Dd(P,Q,Math.min(NS,i+400)),rr_=t<K[Q].d.fin;const passa=D>-1.6&&(D2>2||D2<-LEN*.2||D>4)||(!rr_&&rel>1.5);let tent=false;if(!passa){if(!rr_||t<20||!(D<=0&&D>-9)||g>FG(ve[P])+1.8||Math.abs(K[P].F[i]-K[Q].F[i])>.5||t>K[P].d.fin-15||t>K[Q].d.fin-15||lim9(K[P],t)||lim9(K[Q],t)||t<(TN[P*16+Q]||0)||t<(TN[Q*16+P]||0))continue;tent=true}
     const ix=md(Math.floor(xe[P]/DS)),b=bom[ix];if(rr_&&b>(tent||D<3?B1:D<8?B2:9)&&!(D>2.5&&!tent&&(marca(K[P],t,16)||marca(K[Q],t,16))))continue;if(tent){TN[P*16+Q]=t+16+34*h1(Math.floor(t),K[P].sd);if(h1(Math.floor(t)+5,K[Q].sd)<.3)continue}
     const volta=!rr_||Math.floor(K[P].F[i]+.02)>Math.floor(K[Q].F[i]+.02)&&K[P].F[i]-K[Q].F[i]>.5,u=xe[P]+30,oL=c4(OFF,u/DS);let sP=dentro(xe[P]+12);if(volta)sP=ab[Q].w>0?ab[Q].s:oL<0?-1:1;else if(ab[Q].w>0)continue;if(tent&&volta||!volta&&(lv[P]||lv[Q]))continue;
     const p={P,Q,f:0,w:0,r:0,s:sP,volta,t0:t,t1:null,t1a:0,x0:xe[P],tent,rec:0,g:-9,ate:-.3-1.2*h1(Math.floor(t)+11,K[P].sd)};ps[P]=p;if(volta){ab[Q].s=sP;ab[Q].n++}else ps[Q]=p;PASS.push(p)}
   // lateral
   for(let a=0;a<n;a++){const k=K[a],x=xe[a];fase(k.d,t);const nl=linha(x,k.sd,amp($_[11])),p=ps[a];k.on=nl;let o=nl;
    if(x<60&&k.d.laps>0){const w=ss(k.g+7,k.g+62,x);o=mix(k.oG,nl,w)}
    // mostra o bico: colado no da frente, na freada, sem pôr roda ao lado
    if(!p&&t>8&&t<k.d.fin){const q=lug[a];if(q>0){const f=A[q-1],g=wrap(xe[f]-x),want=g<4.2&&h1(Math.floor(x/90),k.sd)>.45;k.bi=mix(k.bi,want?ss(.5,2.2,-(k.b[Math.min(NS,i+3)]-2*k.b[i]+k.b[Math.max(0,i-3)])/(9*H*H))*dentro(x)*.95:0,.12)}else k.bi*=.88;o+=k.bi}else k.bi*=.88;
    k.o[i]=lim(x,o)}
   const SEP=2;for(let a=0;a<n;a++){const y=ab[a];if(y.w>0){const x=xe[a],k=K[a];k.ol=lim(x,c4(OFF,x/DS)-y.s*SEP);k.o[i]=mix(k.o[i],k.ol,ss(0,1,y.w))}}
   for(let a=0;a<n;a++){const p=ps[a];if(!p||p.P!==a)continue;const kp=K[p.P],kq=K[p.Q],s=p.s;
    if(p.volta){const w=ss(0,1,Math.min(ab[p.Q].w,p.f===2?p.w:1));if(w<=0)continue;const l=kq.ol+s*SEP;kp.o[i]=mix(kp.o[i],lim(xe[p.P],s>0?Math.max(kp.o[i],l):Math.min(kp.o[i],l)),w)}
    else{const w=ss(0,1,p.w);let oq=lim(xe[p.Q],kq.o[i]);const op=lim(xe[p.P],oq+s*SEP);oq=lim(xe[p.Q],op-s*SEP);kp.o[i]=mix(kp.o[i],op,w);kq.o[i]=mix(kq.o[i],oq,w)}}
   for(let a=0;a<n;a++){const k=K[a];if(k.ex>0){const c=k.cx,x=xe[a],u=x/DS,j=md(Math.floor(u)),b=c.s>0?BO[3][j]:BO[2][j];k.o[i]=mix(k.o[i],b+c.s*c.f,ss(0,1,k.ex));if(k.ex>.15)for(let z=0;z<n;z++){if(z===a||K[z].ex>=k.ex||lug[z]<0)continue;const w=ss(7,3.6,Math.abs(wrap(xe[z]-x)));if(w>0){const y=k.o[i]-c.s*2;K[z].o[i]=mix(K[z].o[i],lim(xe[z],c.s>0?Math.min(K[z].o[i],y):Math.max(K[z].o[i],y)),w)}}}}};
  for(let i=0;i<=NS;i++){if(i%80===79)yield;instante(i)}
  // 3) alisamento (jerk humano)
  // e a melhor volta e a bandeirada caem na hora exata: o que o tráfego ainda deve nesses três cruzamentos (centímetros a poucos metros) sai espalhado em ~10 s
  for(const k of K){yield;const e=gauss(k.e,.35),x=k.x;for(let i=0;i<=NS;i++)x[i]=k.b[i]+e[i];k.o=gauss(k.o,.28);k.xf=k.d.laps*LEN;k.e=k.b=k.F=null}
  const JAN=[[14,14],[14,6],[6,14],[8,8],[14,3.5],[3.5,14],[5,5]];
  // empurra o kart k em er metros no instante T, espalhado: dos jeitos de espalhar, o que menos encosta nos vizinhos
  const acerta=(k,T,er,fim)=>{const x=k.x;let mj=null,mc=1e9;for(const J of JAN){const W0=Math.min(J[0],T*.6),W1=fim?Math.min(5,J[1]):J[1];let c=J===JAN[0]?0:Math.abs(er)*1.2/Math.min(W0,W1);if(Math.abs(er)>.25)for(let i=Math.max(1,Math.ceil((T-W0)/H));i<=NS&&i*H<T+W1;i++){const d_=i*H-T,w=d_<0?1+d_/W0:1-d_/W1,y=x[i]+er*w*w*(3-2*w);for(let z=0;z<n;z++){const q=K[z];if(q===k||i*H>q.d.fin)continue;const g=wrap(q.x[i]-y);if(g<1.9&&g>-1.9&&Math.abs(q.o[i]-k.o[i])<1.05)c+=1}}if(c<mc){mc=c;mj=[W0,W1]}if(c===0)break}
    for(let i=Math.max(1,Math.ceil((T-mj[0])/H));i<=NS&&i*H<T+mj[1];i++){const d_=i*H-T,w=d_<0?1+d_/mj[0]:1-d_/mj[1];x[i]+=er*w*w*(3-2*w)}};
  const falta=(k,v)=>{const T=k.p.C[v],i0=Math.floor(T/H);return v*LEN-mix(k.x[i0],k.x[i0+1],T/H-i0)},passaEm=(k,v)=>{const x=k.x,s=v*LEN;let i=Math.max(1,Math.floor(k.p.C[v]/H)-60);while(i>1&&x[i]>s)i-=20;i=Math.max(1,i);while(i<NS&&x[i]<s)i++;return(i-1+(s-x[i-1])/(x[i]-x[i-1]))*H};
  for(const k of K){yield;const L=k.d.laps,C=k.p.C,bl=k.p.bl;k.aj=0;k.er=[0,0,0];
   [bl-1,bl,L].forEach((v,j)=>{if(v<1||j===2&&bl===L)return;const er=falta(k,v);k.aj=Math.max(k.aj,Math.abs(er));k.er[j]=er;if(Math.abs(er)>=.002)acerta(k,C[v],er,v===L)});
   // nenhuma outra volta pode sair mais rápida que a melhor (o tráfego às vezes devolve tempo demais numa volta)
   if(L>2){const mv=C[bl]-(bl>1?C[bl-1]:0);for(let r=0;r<6;r++){let mex=false;const X_=[0];for(let v=1;v<=L;v++)X_.push(v===L?C[L]:passaEm(k,v));const du=v=>v<1||v>L||v===bl?-9:X_[v]-X_[v-1]-mv;for(let v=2;v<=L;v++){if(v===bl)continue;const f=.03-du(v);if(f<=0)continue;mex=true;const pre=v>2||bl!==1?du(v-1):-9,pos=v===L?-9:du(v+1);
      if(pre>pos)acerta(k,X_[v-1],(f+.015)*16.6,false);else acerta(k,X_[v],-(f+.015)*16.6,false);break}
     for(const v of[bl-1,bl,L])if(v>0){const er=falta(k,v);if(Math.abs(er)>.002)acerta(k,C[v],er,v===L)}if(!mex)break}}
   const x=k.x;for(let i=1;i<=NS;i++)if(x[i]<x[i-1])x[i]=x[i-1]}
  // rodas com rodas: se o acerto deixou dois karts perto demais, cada um abre um pouco para o seu lado
  for(let r=0;r<2;r++){yield;const mexe=new Uint8Array(n);for(let a=0;a<n;a++){yield;for(let b=a+1;b<n;b++){const x=K[a].x,y=K[b].x,u=K[a].o,w=K[b].o,T=Math.min(K[a].d.fin,K[b].d.fin)/H|0;let sg=0;for(let i=20;i<T;i++){const g=wrap(x[i]-y[i]);if(g>4||g<-4){sg=0;continue}const ne=1.32*ss(4,1.95,g<0?-g:g),df=u[i]-w[i];if((df<0?-df:df)>=ne){if(df>.3||df<-.3)sg=df<0?-1:1;continue}if(!sg)sg=df<0?-1:1;const m=(sg*ne-df)/2;u[i]=lim(x[i],u[i]+m);w[i]=lim(y[i],w[i]-m);mexe[a]=mexe[b]=1}}}for(let a=0;a<n;a++)if(mexe[a])K[a].o=gauss(K[a].o,.12)}
  return{K,PASS:PASS.map(p=>({...p,iP:p.P,iQ:p.Q,P:K[p.P].d.name,Q:K[p.Q].d.name})),fT,TE:NS*H,grid:PL.grid}};
 // quanto os karts se atravessam (s) e o maior acerto (m): a nota de uma encenação
 const nota=function*(B){const K=B.K,n=K.length;let s=0,aj=0;for(let a=0;a<n;a++){if(a%3===2)yield;aj=Math.max(aj,K[a].aj);for(let b=a+1;b<n;b++){const x=K[a].x,y=K[b].x,u=K[a].o,w=K[b].o,T=Math.min(K[a].d.fin,K[b].d.fin)/H|0;for(let i=20;i<T;i++){const d=wrap(x[i]-y[i]);if(d<1.8&&d>-1.8&&Math.abs(u[i]-w[i])<1)s+=H}}}return{s,aj,v:s+aj*.12}};
 // o tráfego atrasou alguém no começo ou no fim da melhor volta: o plano aceita o atraso (a volta inteira anda junto) e a corrida é encenada de novo
 const conserta=B=>{for(const k of B.K){const p=k.p,L=p.L,bl=p.bl;if(bl<3||bl>=L)continue;const e=Math.abs(k.er[0])>Math.abs(k.er[1])?k.er[0]:k.er[1];if(Math.abs(e)<1.2)continue;const d=Math.round(cl(e/16.5,-.7,.7)*1000)/1000;
   for(let v=2;v<L;v++)p.C[v]+=d*(v<bl-1?(v-1)/(bl-2):v>bl?(L-v)/(L-bl):1);for(let v=2;v<=L;v++)p.R[v]=p.C[v]-p.C[v-1]-(p.em[v]?p.em[v].perda:0);for(const c of p.inc){const du=c.t1-c.t0;c.t0=p.C[c.v-1]+c.u0;c.t1=c.t0+du}}};
 const copia=p=>({C:p.C.slice(),R:p.R.slice(),t:p.inc.map(c=>[c.t0,c.t1])}),volta_=(p,q)=>{p.C=q.C;p.R=q.R;p.inc.forEach((c,i)=>{c.t0=q.t[i][0];c.t1=q.t[i][1]})};
 const assarG=function*(ds){const PL=yield*plano(ds);let M=yield*encena(ds,PL),m=yield*nota(M),g=PL.P.map(copia);for(let r=0;r<2&&(m.s>.5||m.aj>9);r++){conserta(M);yield;const B=yield*encena(ds,PL),q=yield*nota(B);if(q.v<m.v){M=B;m=q;g=PL.P.map(copia)}else{B.K.forEach((k,i)=>{k.er=k.er.map(e=>e*.5)});M.K.forEach((k,i)=>{k.er=B.K[i].er})}yield}
  PL.P.forEach((p,i)=>volta_(p,g[i]));for(const k of M.K)delete k.er;M.nota=m;return M};
 // ---------- modos Pista e Fantasma: uma volta lançada ----------
 const solo=(lt,n,sd,lat,loop)=>{const NS=Math.ceil((lt+12)/H),pre=20,x=new Float64Array(NS+pre+1),o=new Float64Array(NS+pre+1);for(let i=0;i<x.length;i++)x[i]=xF((i-pre)*H/lt,lt);const y=gauss(x,.25);for(let i=0;i<x.length;i++){const q=y[i],j=md(Math.round(q/DS)),L=Math.abs(lat);o[i]=lim(q,cl(loop?c4(OFF,q/DS):linha(q,sd,amp(lt)*.25),BO[0][j]+L,BO[1][j]-L)+lat)}return{x:y,o,off:pre*H,xf:1e9}};
 // ---------- estado no instante: posição, rumo, volante, deriva, g (interpolação cúbica no tempo contínuo) ----------
 const PI=Math.PI,dA=(a,b)=>{let d=a-b;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;return d};
 // pos(): $_[12..18] = x, z, rumo, velocidade, distância, lateral, peso da via dos boxes
 const pos=(k,t)=>{const h=.05,u=t+(k.off||0),x=(lerT(k.x,u,h,30),lerT(k.o,u,h,33),$_[30]),o=$_[33],s=x-k.xf-(ENT?ENT.d0:0),vx=($_[31]-$_[32])/(2*h),vo=($_[34]-$_[35])/(2*h),w=k.xf<1e8?ss(-12,8,s):0;
  if(w<1){eixo(x);const vl=vx*(1-c4(CURV,x/DS)*o);$_[12]=$_[2]-$_[5]*o;$_[13]=$_[3]+$_[4]*o;$_[14]=Math.atan2($_[4],$_[5])-Math.atan2(vo,Math.max(vl,1.2));$_[15]=Math.sqrt(vl*vl+vo*vo)}
  if(w>0){viaBox(s);const ab=Math.atan2($_[8],$_[9]);if(w<1){$_[12]=mix($_[12],$_[6],w);$_[13]=mix($_[13],$_[7],w);$_[14]+=dA(ab,$_[14])*w;$_[15]=mix($_[15],vx,w)}else{$_[12]=$_[6];$_[13]=$_[7];$_[14]=ab;$_[15]=vx}}
  $_[16]=x;$_[17]=o;$_[18]=w};
 const novoQ=()=>({x:0,z:0,a:0,v:0,k:0,steer:0,slip:0,ax:0,ay:0,thr:0,brk:0,bump:0,off:0,kmh:0,o:0,X:0});
 // escreve o estado em r (um objeto por kart, reaproveitado todo quadro)
 const estado=(k,t,lt,r=novoQ())=>{const h=.12;pos(k,t-h);const ma=$_[14],mv=$_[15];pos(k,t+h);const na=$_[14],nv=$_[15];pos(k,t);
  const v=Math.max(0,$_[15]),kv=v>.8?-dA(na,ma)/(2*h)/Math.max(v,2):0,ax=(nv-mv)/(2*h)*SC/G,ay=v*v*kv*SC/G,vr=v*SC,ar=(.336*vr*vr+65)/235/G*ss(0,2,vr),av=Math.min(.36,8200/Math.max(vr,1)/235/G);
  const sg=ay<0?-1:1,lA=Math.min(1.2,Math.abs(ay)/1.6),brk=cl((-ax-ar-.04)/.7,0,1),thr=v<.3&&ax<.02?0:cl((ax+ar*.9)/av,0,1),lenta=ss(.045,.1,Math.abs(kv))*ss(2,6,v),sd=k.sd||5;
  const slip=sg*(.035*lA+lenta*(.05+.05*brk+.04*thr)*lA),corrg=lA*lA*ss(4,9,v)*(.028*ru($_[16]/4.3,sd)+.014*ru($_[16]/1.9,sd+9));
  const i=md(Math.round($_[16]/DS)),bd=$_[18]>.5?9:$_[17]>0?BO[3][i]:-BO[2][i],ao=Math.abs($_[17])+.66,z=$_[18]>.5?0:zeb[i]*ss(bd-.2,bd+.35,ao);
  const fo=$_[18]>.5?0:ss(bd+.9,bd+2.2,ao); // na grama a traseira escapa um pouco para fora
  r.x=$_[12];r.z=$_[13];r.a=$_[14];r.v=v*lt/TT;r.k=kv;r.slip=slip+(fo>0&&k.xf<1e8?($_[17]<0?1:-1)*.17*fo*ss(4,9,v):0);r.ax=ax;r.ay=ay;r.thr=thr;r.brk=brk;r.kmh=vr*3.6;r.o=$_[17];r.X=$_[16];
  r.steer=cl(Math.atan(1.05*kv*(v>.8?1:0))+sg*.1*Math.min(lA,1)-slip*.55+corrg,-.5,.5);r.off=$_[18]>.5?0:ss(bd+1.4,bd+2.2,ao);r.bump=cl(z*ss(1,7,v)+(.05+.07*Math.max(0,ru($_[16]/2.7,31)))*v/19.5,0,1);return r};
 // ponto da linha de corrida (suave, sem quina nos pontos do traçado): alvo do olhar das câmeras. Sai em DIN.aX/DIN.aZ
 const alvo=(x,oK)=>{eixo(x);const w=x<70?ss(8,70,x):1,o=mix(oK,lim(x,c4(OFF,x/DS)),w); // no grid olha reto, pela fila do kart (oK), e entra na linha de corrida aos poucos
  $_[19]=$_[2]-$_[5]*o;$_[20]=$_[3]+$_[4]*o};
 // ---------- ritmo da folha em cada instante (melhor volta no lugar dela, as outras todas iguais) ----------
 // as três leituras do ritmo (fase, dist, lapNow) saem da mesma lista de tempos de volta (d.pl); antes de a bateria ser calculada valem as voltas iguais
 const dist=(d,t)=>{if(t<=0)return 0;if(!d.pl){const f=t/d.fin*d.laps;return f>=d.laps?d.laps:f}fase(d,t);const F=$_[10],n=Math.floor(F);return F>=d.laps?d.laps:F<0?0:n+posOf(F-n)};
 const lapNow=(d,t)=>{if(!d.pl)return d.oth;fase(d,t);return $_[11]/d.sc};
 const tempoVolta=(d,n)=>d.pl&&n>0&&n<=d.laps?(d.pl.C[n]-d.pl.C[n-1])/d.sc:n===d.bl?d.best:d.oth; // tempo (s) da volta n na cena, já na escala da folha
 // PK.gancho.bateria(fn): troca o gerador da tabela. fn(pilotos, ferramentas) é um gerador (function*) que devolve {K:[{x,o,xf,sd}…], PASS, fT, TE}, um K por piloto, na mesma ordem
 let gerador=null;const FER={H,LEN,DS,N,assarG,fase,xF,fasR,posR,vR,lim,gauss,linha,amp,c4,ss,mix,cl,h1,hash,ru,wrap,dentro,bom,zeb,FG,OFF,CURV,get ENT(){return ENT},get BO(){return BO}};
 const cache={},meio={};let ps0=null;
 const muda=()=>{const P=!!(window.PK&&PK.pistasup);if(P!==ps0){ps0=P;for(const c in cache)delete cache[c];for(const c in meio)delete meio[c]}},assar=ds=>{const g=assarG(ds);let r;while(!(r=g.next()).done);return r.value};
 const passo=h=>{const m=meio[h]??={g:(gerador||assarG)(amb.HEAT[h][1],FER),n:0,tot:(()=>{const D=amb.HEAT[h][1],NS=(Math.max(...D.map(d=>d.fin))+152)/H;return(D.length*(Math.ceil(NS/600)+5.5)+NS/80+50)*1.35})()},r=m.g.next();m.n++;if(r.done){cache[h]=r.value;delete meio[h];const v=Object.keys(cache).filter(c=>/^\d+$/.test(c)&&+c!==h&&+c!==amb.heat);if(v.length>2)delete cache[v[0]]}}; // um pedaço por vez
 return{H,FAM,dist,lapNow,tempoVolta,pontoEm:(k,t)=>{pos(k,t);return[$_[12],$_[13],$_[14],$_[15]]},plano:ds=>{const g=plano(ds);let r;while(!(r=g.next()).done);return r.value},fer:FER,troca:f=>{gerador=f||null;for(const o of[cache,meio])for(const c in o)delete o[c]},posR,vR,estado,novoQ,assar,alvo,get aX(){return $_[19]},get aZ(){return $_[20]},bateria:h=>{muda();while(!cache[h])passo(h);return cache[h]},
  // prepara as baterias nas folgas do navegador, por no máximo ms milissegundos; devolve true quando acabou
  aquece:ms=>{muda();let h=-1;for(let i=0;i<Math.min(2,amb.HEAT.length);i++)if(!cache[i]){h=i;break}if(h<0)return true;const c=performance.now();do passo(h);while(!cache[h]&&performance.now()-c<ms);return false},
  pronta:h=>{muda();return !!cache[h]},
  // prepara UMA bateria por até ms milissegundos; devolve quanto já foi (0 a 1)
  prepara:(h,ms)=>{muda();const c=performance.now();while(!cache[h]&&performance.now()-c<ms)passo(h);return cache[h]?1:Math.min(.99,meio[h].n/meio[h].tot)},
  limpa:()=>{for(const o of[cache,meio])for(const c in o)delete o[c]},
  volta:(n,lt,lat,loop)=>{muda();const id=n+lt+'|'+lat+loop;if(!cache[id]){BO=bord();cache[id]=solo(lt,n,Math.floor(hash(n)*1e6),lat,loop);cache[id].sd=Math.floor(hash(n)*1e6)}return cache[id]},
  lim,bordas:()=>BO,get ent(){return ENT}}};
