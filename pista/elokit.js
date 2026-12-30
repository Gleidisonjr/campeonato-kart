// elokit.js — kit por elo (rodada 7; dono: artekart). Fonte única de cores e pintura de kart, macacão, capacete e luva dos 10 elos,
// lida pela pista (m_kart.js) e pelo app (src/cena): os dois pintam IGUAL. Não depende de nada da página (nem de PK, nem do three).
//   ELOKIT.elos[i]            {i, nome, frase, nivel, cores:{base, segunda, detalhe, escura, viseira, luva, roda, chassi}} (cores em '#rrggbb')
//   ELOKIT.tabela             {dados: Float32Array, w, h}: textura RGBA float, sem filtro, uma linha por elo (uniform uKit)
//   ELOKIT.GLSL               shader: EK ekPinta(int material, vec3 p, int elo, vec3 costura) → cor linear, metal, aspereza, verniz
//   ELOKIT.materiais         números de material que ekPinta pinta; os outros (plástico 2, banco 3, pneu 6, motor 7 e 8, disco 13, preto 14, borracha 19) são de quem usa
//   ELOKIT.uvAdesivos(...)    leva os uv da malha de adesivos (d0) de kart3d.js para a folha nova
//   ELOKIT.folha(x, s, cf)    pinta a folha de adesivos de um kart num contexto 2D (quadro de 1024 x 512)
//   ELOKIT.emblema(x, i, cx, cy, h)  desenha o emblema do elo num contexto 2D
// Skin do dono do app (só o piloto DONO veste; não muda elo, nota nem corrida):
//   ELOKIT.DONO, ELOKIT.donos  nome do piloto dono · as três versões
//   ELOKIT.dono(versao)        'a' | 'b' | 'c' → mesmo formato de elos[i]: {i: 10 a 12 (linha da tabela, é o `elo` que vai para ekPinta), v, nome, frase, nivel, cores}
//   ELOKIT.coroa(versao)       a coroa de metal presa ao capacete: {pos, nor, uv (x, z), mat (20 metal, 21 pedra), ind, tris}, em metros, na posição de repouso da cabeça
//   folha: s.dono = versão (s.elo continua sendo o elo de verdade: é o emblema que aparece) · shader: some ekLuz (luz própria da brasa) à cor final
(()=>{'use strict';
const N='Ferro,Bronze,Prata,Ouro,Platina,Esmeralda,Diamante,Mestre,Grão-Mestre,Desafiante'.split(',');
const FRASE=['Grafite fosco e liso, do capacete ao kart: o ponto de partida',
 'Cobre com a primeira faixa creme no capacete, no macacão e no bico do kart',
 'Prata metálica com queixo, ombros e faixa do kart em preto',
 'Ouro e preto, com o primeiro friso metálico, cinto e gola no macacão',
 'Petróleo com corte branco na lateral e vivo prateado no macacão',
 'Verde com faixa tripla, setas tom sobre tom e patrocínio no peito',
 'Azul facetado, dois cortes brancos e patrocínio também nas mangas',
 'Roxo com viseira, frisos e rodas em ouro e saia de carbono',
 'Vermelho cromado com carbono, chassi e rodas dourados e dragonas no macacão',
 'Marinho e ouro com pintura de corrida completa, no estilo Fórmula 1'];
// por elo: [base,metal] [segunda,metal] [detalhe,metal] [escura,metal] [viseira,metal,aspereza] luva [roda,metal] [chassi,metal] · aspereza e verniz da tinta, aspereza do detalhe
const C=[
 [['#5b5f66',.25],['#43464c',.1],['#7d8289',.4],['#2b2d31',0],['#17181b',0,.14],'#26272a',['#74787e',.8],['#6d7177',.75],.56,.12,.5],
 [['#96502c',.3],['#f2d8b4',0],['#e0a468',.85],['#4a2616',.1],['#1f1916',0,.09],'#3a2219',['#8d9096',.85],['#7d8086',.8],.38,.6,.34],
 [['#bcc3cd',.55],['#1e2126',0],['#eef1f5',.7],['#17191d',.05],['#14171c',0,.06],'#23262b',['#a9aeb5',.9],['#8f959b',.82],.32,.85,.28],
 [['#e2a01a',.5],['#1a191b',0],['#ffe39a',.95],['#151416',.05],['#211b10',.2,.06],'#1b1a1c',['#b9bdc3',.9],['#8f959b',.82],.28,1.,.22],
 [['#127982',.4],['#f1f6f6',0],['#d8eeee',.95],['#0a3a42',.1],['#12343a',.3,.05],'#eef3f3',['#c4c9cf',.92],['#a9afb5',.85],.27,1.,.2],
 [['#0f9c4c',.4],['#f3f7f2',0],['#dbe8e2',.95],['#053a1f',.1],['#103324',.35,.05],'#0e5a30',['#cfd4d9',.93],['#c3c8cd',.88],.26,1.,.18],
 [['#1546dc',.45],['#f4f7fc',0],['#bfe2ff',.95],['#081a62',.15],['#16306a',.45,.04],'#f0f4fa',['#d9dee4',.94],['#e8ebef',.2],.24,1.,.16],
 [['#7f22b8',.45],['#f4f0fa',0],['#f5bb3a',1],['#1f0a3e',.15],['#c1902f',.95,.05],'#45146a',['#f4ba3c',.72],['#d9dce1',.7],.22,1.,.18],
 [['#db1322',.38],['#ffffff',0],['#f7bd3c',1],['#1c1012',.1],['#d8a336',1,.04],'#1c1416',['#f6bd3e',.72],['#f3b93c',.72],.18,1.,.15],
 [['#14205a',.4],['#f4b52e',.72],['#ffffff',0],['#090c1a',.15],['#e0a32c',1,.035],'#10193c',['#f8c03e',.72],['#f3b93c',.72],.16,1.,.14],
 // dono: a coroa negra (laca preta e ouro), b manto real (roxo, arminho e ouro), c ouro em brasa (ouro derretido e pedra acesa)
 [['#0b0908',0],['#ffc040',.70],['#ffecb0',.75],['#0c0a09',.1],['#e8a828',1,.03],'#0f0f11',['#fcc044',.72],['#f0b038',.72],.20,.26,.12],
 [['#5a12a0',.42],['#e9e4d8',0],['#ffc044',.70],['#2a0750',.1],['#d8902a',1,.035],'#efeae0',['#f4ba3e',.76],['#efeae0',.1],.17,1.,.14],
 [['#141011',.15],['#ffb42c',.66],['#ffe69a',.7],['#0d0b0b',.2],['#ff7a1c',.8,.05],'#171213',['#ffb030',.72],['#1b1718',.7],.30,.8,.14]];
const lin=v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4),rgb=h=>[1,3,5].map(i=>lin(parseInt(h.slice(i,i+2),16)/255));
const NC=9,NL=C.length,TB=new Float32Array(NC*NL*4);
C.forEach((c,e)=>{const p=(k,h,w)=>{const r=rgb(h),o=(e*NC+k)*4;TB[o]=r[0];TB[o+1]=r[1];TB[o+2]=r[2];TB[o+3]=w};
 for(let k=0;k<4;k++)p(k,c[k][0],c[k][1]);p(4,c[4][0],c[4][1]);p(5,c[5],0);p(6,c[6][0],c[6][1]);p(7,c[7][0],c[7][1]);const o=(e*NC+8)*4;TB[o]=c[8];TB[o+1]=c[9];TB[o+2]=c[10];TB[o+3]=c[4][2]});
const kitDe=(i,nome,frase,nivel)=>{const c=C[i];return{i,nome,frase,nivel,cores:{base:c[0][0],segunda:c[1][0],detalhe:c[2][0],escura:c[3][0],viseira:c[4][0],luva:c[5],roda:c[6][0],chassi:c[7][0]}}},elos=N.map((nome,i)=>kitDe(i,nome,FRASE[i],i));
// ---------- skin do dono ----------
const VD=['a','b','c'],donos=[['Coroa Negra','Laca preta com faísca de ouro, a frente do kart é uma coroa, túnica de gala e coroa de lanças no capacete'],
 ['Manto Real','Roxo real adamascado, manto de arminho com galão de ouro, colar de medalhão e coroa imperial no capacete'],
 ['Ouro em Brasa','Ouro derretido escorrendo sobre pedra em brasa, viseira de fogo e coroa de labaredas no capacete']].map((d,k)=>({...kitDe(10+k,d[0],d[1],10),v:VD[k]}));
const dono=v=>donos[Math.max(0,VD.indexOf(String(v)))],DONO='Junior';
// raio do casco na altura da base da coroa, da frente para trás, a cada 15 graus (medido na malha do capacete)
const RC=[.1323,.1308,.1285,.1248,.1195,.1150,.1140,.1185,.1262,.1351,.1430,.1475,.1495],ZC=-.372,YC=.957;
const raio=a=>{a=Math.abs(((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI)/(Math.PI/12);const i=Math.min(11,a|0),f=a-i,u=f*f*(3-2*f)*.4+f*.6;return RC[i]+(RC[i+1]-RC[i])*u+.004};
const coroa=v=>{const k=dono(v).i-10,P=[],Nn=[],M=[],I=[],LADO=8,PT=8,N0=LADO*PT,lista=[];
 const junta=(p,n,m)=>{P.push(p[0],p[1],p[2]);const l=Math.hypot(n[0],n[1],n[2])||1;Nn.push(n[0]/l,n[1]/l,n[2]/l);M.push(m);return M.length-1};
 // perfil do alto: ponta j (0 = frente), u de 0 (ponta) a 1 (vale) → altura
 const ALT=[[.112,.066,.092,.066,.084],[.074,.060,.070,.060,.074],[.122,.078,.106,.070,.104]][k],topo=i=>{const j=Math.round(i/LADO),u=Math.abs(i/LADO-j)*2,q=Math.min(j%PT,PT-j%PT),h=ALT[q],b=.030;return b+(h-b)*(k===0?Math.pow(1-u,1.35):k===1?(Math.pow(1-u,.9)*.62+.38*Math.pow(Math.max(0,Math.cos(u*Math.PI/2)),6)):Math.pow(1-u,1.5))};
 // labaredas: a ponta se inclina
 const tor=(i,t)=>k===2?(Math.round(i/LADO)%2?-1:1)*(26*Math.pow(Math.max(0,t-.028),1.7)):0;
 const pt=(i,t,off)=>{const a=i/N0*Math.PI*2+tor(i,t),r=raio(i/N0*Math.PI*2)+off+(k===1?.10*t+1.1*t*t:k===0?.10*t:.02*t);return[Math.sin(a)*r,YC+t,ZC+Math.cos(a)*r]},nr=(i,y)=>{const a=i/N0*Math.PI*2;return[Math.sin(a),y,Math.cos(a)]};
 const L=[[i=>-.004,.0005,-.7],[i=>0,.0042,-.25],[i=>.0045,.0052,.5],[i=>.0055,.0030,0],[i=>.0185,.0030,0],[i=>.0195,.0052,-.5],[i=>.0240,.0048,.6],[i=>.0265,.0020,.15],[i=>.0265+(topo(i)-.0265)*.35,.0020,-.05],[i=>.0265+(topo(i)-.0265)*.7,.0018,-.05],[i=>topo(i),.0012,.1],[i=>topo(i),-.0014,.1],[i=>.0265,-.0030,.1],[i=>.0,-.0030,.1]]; // de fora para dentro
 const base=L.map(([f,o,y],q)=>{const r=[];for(let i=0;i<=N0;i++){const n=nr(i,y),d=q>10?-1:1;r.push(junta(pt(i,f(i),o),[n[0]*d,q===10||q===11?.5:n[1],n[2]*d],20))}return r});
 for(let q=0;q<L.length-1;q++)for(let i=0;i<N0;i++){const a=base[q][i],b=base[q][i+1],c=base[q+1][i],d=base[q+1][i+1];I.push(a,b,c,b,d,c)}
 const bola=(c,r,m)=>{const s=[],A=8,B=5;for(let j=0;j<=B;j++){const l=[];for(let i=0;i<=A;i++){const t=j/B*Math.PI,a=i/A*Math.PI*2,n=[Math.sin(t)*Math.sin(a),Math.cos(t),Math.sin(t)*Math.cos(a)];l.push(junta([c[0]+n[0]*r,c[1]+n[1]*r,c[2]+n[2]*r],n,m))}s.push(l)}for(let j=0;j<B;j++)for(let i=0;i<A;i++){if(j)I.push(s[j][i],s[j+1][i],s[j][i+1]);if(j<B-1)I.push(s[j][i+1],s[j+1][i],s[j+1][i+1])}};
 if(k<2)for(let j=0;j<PT;j++){const h=topo(j*LADO),q=j%2;bola(pt(j*LADO,h+(k?.003:.002),0),k?(q?.0058:.0075):(j?.0042:.0060),21)}
 if(k===1){ // coroa imperial: quatro hastes que se fecham em cima, com um globo
  const ap=[0,YC+.128,ZC-.006];for(const j of[0,2,4,6]){const a=j/PT*Math.PI*2,r0=raio(a)+.006,sx=Math.sin(a),cz=Math.cos(a),R=[],H=9;for(let i=0;i<=H;i++){const t=i/H,ra=r0*Math.pow(Math.cos(t*Math.PI/2),.72)+.004,y=YC+.052+(.128-.052)*Math.sin(t*Math.PI/2)*(1-.10*Math.pow(t,6)),c=[sx*ra,y,ZC+cz*ra],w=.0088-.0030*t,l=[],ny=Math.sin(t*Math.PI/2),nr2=Math.cos(t*Math.PI/2);
    for(let s=0;s<=5;s++){const b=s/5*Math.PI*2,x=Math.cos(b)*w,o=Math.sin(b)*.0046,n=[cz*Math.cos(b)+sx*nr2*Math.sin(b),ny*Math.sin(b),-sx*Math.cos(b)+cz*nr2*Math.sin(b)];l.push(junta([c[0]+cz*x+sx*nr2*o,c[1]+ny*o,c[2]-sx*x+cz*nr2*o],n,20))}R.push(l);if(i>1&&i<8&&i%2)bola([c[0]+sx*nr2*.004,c[1]+ny*.004,c[2]+cz*nr2*.004],.0040,21)}
   for(let i=0;i<H;i++)for(let s=0;s<5;s++)I.push(R[i][s],R[i][s+1],R[i+1][s],R[i][s+1],R[i+1][s+1],R[i+1][s])}
  bola([ap[0],ap[1]+.006,ap[2]],.0125,20);bola([ap[0],ap[1]+.0225,ap[2]],.0058,21)}
 const uv=new Float32Array(M.length*2);for(let i=0;i<M.length;i++){uv[i*2]=P[i*3];uv[i*2+1]=P[i*3+2]}
 return{pos:new Float32Array(P),nor:new Float32Array(Nn),uv,mat:new Float32Array(M),ind:new Uint16Array(I),tris:I.length/3}};

// ---------- folha de adesivos: 1024 x 512 por kart, em ladrilhos [x, y, largura, altura] ----------
// le/ld laterais · fr placa da frente · tr placa de trás · bi bico · no nome (costas) · pe patrocínio do peito e das coxas · ma patrocínio das mangas · em emblema do elo · ca campeonato
const FW=1024,FH=512,LAD={le:[0,0,768,176],ld:[0,176,768,176],fr:[768,0,256,256],tr:[768,256,256,192],bi:[0,352,512,72],no:[0,424,400,88],pe:[516,352,252,72],em:[408,428,88,80],ma:[500,428,268,80],ca:[768,450,256,62]};
// as cinco ilhas da malha d0 (desenhadas para a folha antiga de 1024 x 832) vão para os ladrilhos, com 2 px de folga.
// n vértices; pos(i) → [x,z] em metros; uv(i) → [u,v] em pontos da folha antiga; grava(i,u,v) recebe de 0 a 1
const uvAdesivos=(n,pos,uv,grava)=>{const V=[['le',0,256,1024,224],['ld',0,480,1024,224],['fr',0,0,256,256],['tr',256,0,256,192],['bi',128,704,768,113]],f=2;
 for(let i=0;i<n;i++){const[x,z]=pos(i),o=V[Math.abs(x)>.5?(x>0?0:1):z<-.9?3:z>.8?4:2],L=LAD[o[0]],t=uv(i),u=(t[0]-o[1])/o[3],v=(t[1]-o[2])/o[4];grava(i,(L[0]+f+u*(L[2]-2*f))/FW,(L[1]+f+v*(L[3]-2*f))/FH)}};
const FA='"Saira Condensed","Arial Narrow",Arial,sans-serif',PRETO='#0d0d0e',mai=t=>String(t==null?'':t).toUpperCase(),claro=c=>{const k=rgb(c);return .299*k[0]+.587*k[1]+.114*k[2]>.3},rr=(x,X,Y,W,H,r)=>{x.beginPath();x.roundRect(X,Y,W,H,r);x.fill()};
// escreve t centrado em (cx,cy) dentro de mw x mh: cresce até a altura; se passar da largura aperta até k0 e só depois diminui
const cabe=(x,t,cx,cy,mw,mh,o)=>{o=o||{};x.font=`${o.peso||800} 100px ${FA}`;x.textAlign='center';x.textBaseline='alphabetic';const m=x.measureText(t),a=m.actualBoundingBoxAscent||72,d=m.actualBoundingBoxDescent||0,w=Math.max(1,m.width),k0=o.k0||.7;let e=mh/(a+d),k=mw/(w*e);if(k>1)k=1;else if(k<k0){e=mw/(w*k0);k=k0}
 x.save();x.translate(cx,cy+(a-d)/2*e);if(o.inc)x.transform(1,0,-o.inc,1,0,0);x.scale(e*k,e);if(o.borda){x.lineJoin='round';x.lineWidth=o.borda/e;x.strokeStyle=o.corBorda;x.strokeText(t,0,0)}x.fillStyle=o.cor||PRETO;x.fillText(t,0,0);x.restore();return w*e*k};
// placa de número: fundo amarelo (ou branco), borda preta, algarismo preto reto
const placa=(x,X,Y,W,H,num,fundo)=>{const b=Math.round(H*.05);x.fillStyle=PRETO;rr(x,X+1,Y+1,W-2,H-2,H*.13);x.fillStyle=fundo;rr(x,X+1+b,Y+1+b,W-2-2*b,H-2-2*b,H*.09);if(num)cabe(x,num,X+W/2,Y+H/2,W-2*b-W*.15,H*.7,{k0:.58})};
// adesivo do patrocinador nas cores dele. img = imagem já carregada (ou nada)
const patro=(x,p,img,X,Y,W,H)=>{const f=p.fundo||'#ffffff',c=p.cor||(claro(f)?'#141414':'#ffffff'),r=H*.2,b=Math.max(2,H*.04);
 x.fillStyle='rgba(255,255,255,.92)';rr(x,X,Y,W,H,r);x.fillStyle=f;rr(x,X+b,Y+b,W-2*b,H-2*b,r-b);
 if(img){const k=Math.min((W-H*.3)/img.naturalWidth,(H-12)/img.naturalHeight),w=img.naturalWidth*k,h=img.naturalHeight*k;x.drawImage(img,X+(W-w)/2,Y+(H-h)/2,w,h)}else cabe(x,mai(p.texto),X+W/2,Y+H/2,W-H*.36,H*.66,{cor:c})};
// emblema do elo (desenho próprio): capacete na cor do elo, estrelas embaixo a partir da Prata, coroa a partir do Mestre
const estrela=(x,cx,cy,r)=>{x.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;x.lineTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q)}x.closePath();x.fill()};
const emblema=(x,i,cx,cy,h)=>{const c=elos[i].cores,s=h/80,det=i>=7?'#f5bb3a':i?'#f4f1ea':'#9a9fa6';x.save();x.translate(cx,cy);x.scale(s,s);x.lineJoin='round';
 x.beginPath();x.moveTo(-26,12);x.bezierCurveTo(-31,-16,-14,-27,3,-27);x.bezierCurveTo(22,-27,29,-13,29,2);x.lineTo(29,14);x.bezierCurveTo(29,20,24,22,18,22);x.lineTo(-14,22);x.bezierCurveTo(-22,22,-25,18,-26,12);x.closePath();
 x.lineWidth=7;x.strokeStyle=det;x.stroke();x.fillStyle=c.base;x.fill();x.save();x.clip();if(i>1){x.fillStyle=i===9?c.segunda:c.escura;x.fillRect(-40,12,80,20)}if(i){x.fillStyle=c.segunda;x.beginPath();x.moveTo(-3,-30);x.lineTo(8,-30);x.quadraticCurveTo(-8,-18,-14,24);x.lineTo(-24,24);x.quadraticCurveTo(-18,-20,-3,-30);x.fill()}x.restore();
 x.fillStyle=i>=7?'#8a5f14':'#101216';x.beginPath();x.moveTo(1,-9);x.lineTo(30,-9);x.lineTo(30,7);x.lineTo(5,7);x.quadraticCurveTo(-4,0,1,-9);x.fill();
 const n=Math.min(5,Math.max(0,i-1));x.fillStyle=det;for(let k=0;k<n;k++)estrela(x,(k-(n-1)/2)*13,33,6.5);
 if(i>=7){x.beginPath();x.moveTo(-14,-29);x.lineTo(-17,-40);x.lineTo(-8,-34);x.lineTo(1,-41);x.lineTo(10,-34);x.lineTo(19,-40);x.lineTo(16,-29);x.closePath();x.fill()}x.restore()};
// s = {nome, nv: número do KART, elo} · cf = {p1, p2: patrocinadores {texto,cor,fundo} ou null, i1, i2: imagens deles, placa: cor de fundo da placa, campeonato: texto}
// selo de coroa (canvas): cx, cy = centro, w = meia largura
const coroinha=(x,cx,cy,w,cor)=>{x.save();x.translate(cx,cy);x.scale(w,w);x.fillStyle=cor;x.beginPath();x.moveTo(-.8,.36);x.lineTo(-1,-.42);x.lineTo(-.5,.06);x.lineTo(0,-.64);x.lineTo(.5,.06);x.lineTo(1,-.42);x.lineTo(.8,.36);x.closePath();x.fill();x.fillRect(-.8,.45,1.6,.24);for(const[a,b,r]of[[0,-.76,.13],[-1,-.52,.11],[1,-.52,.11]]){x.beginPath();x.arc(a,b,r,0,7);x.fill()}x.restore()};
// degradê vertical para as letras de cabe() (que desenha com a linha de base em 0 e a maiúscula em -72)
const grad=(x,L)=>{const g=x.createLinearGradient(0,-74,0,2);L.forEach((c,i)=>g.addColorStop(i/(L.length-1),c));return g};
const FD=[{p:['#17171b','#050506'],n:['#fff3c4','#f3b73a','#a86a10','#ffdf8c'],b:['#ffe9a8','#c98a1e'],t:['#fff6d6','#f6c04a','#b87818','#ffe39a'],r:'#0a0a0c'},
 {p:['#fffaf0','#e9dfca'],n:['#7a25c4','#3a0a70'],b:['#ffe08a','#c98a1e'],t:['#fff6d6','#f8c654','#c08420','#ffe39a'],r:'#3c0a72'},
 {p:['#1c1413','#070505'],n:['#fff2a8','#ffb21c','#ff5a08','#ff8a1c'],b:['#ffd873','#c9741a'],t:['#fff4c0','#ffb01e','#f04a06','#ffc24a'],r:'#120c0b'}];
const placaD=(x,X,Y,W,H,num,k)=>{const F=FD[k],b=H*.045,v=(c,y0,y1)=>{const g=x.createLinearGradient(0,y0,0,y1);g.addColorStop(0,c[0]);g.addColorStop(1,c[1]);return g};x.fillStyle=PRETO;rr(x,X+1,Y+1,W-2,H-2,H*.13);x.fillStyle=v(F.b,Y,Y+H);rr(x,X+b*.7,Y+b*.7,W-b*1.4,H-b*1.4,H*.11);x.fillStyle=v(F.p,Y,Y+H);rr(x,X+b*2,Y+b*2,W-b*4,H-b*4,H*.075);
 coroinha(x,X+W/2,Y+H*.185,H*.092,v(F.b,-1,1));if(num)cabe(x,num,X+W/2,Y+H*.605,W*.74,H*.58,{k0:.58,cor:grad(x,F.n)})};
const folhaD=(x,s,cf,k)=>{const F=FD[k],num=s.nv==null||s.nv===''?'':String(s.nv),nome=mai(s.nome),c1=cf.p1,c2=cf.p2||cf.p1,i2=cf.p2?cf.i2:cf.i1;
 for(const L of[LAD.fr,LAD.tr])placaD(x,L[0],L[1],L[2],L[3],num,k);
 for(let g=0;g<2;g++){const L=g?LAD.ld:LAD.le,X=L[0],Y=L[1],W=L[2],H=L[3],cx=g?X+W-300:X+300;x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();
  if(nome){if(k===2){x.fillStyle=F.b[1];rr(x,cx-236,Y+10,472,c1?84:120,20);x.fillStyle=F.r;rr(x,cx-231,Y+15,462,c1?74:110,16)}const w=cabe(x,nome,cx+36,Y+(c1?58:72),k===2?330:400,k===2?52:c1?62:74,{cor:grad(x,F.t),inc:.18,borda:c1?7:8,corBorda:F.r});coroinha(x,cx+36-w/2-50,Y+(c1?60:74),34,F.t[1])}
  if(c1)patro(x,c1,cf.i1,cx-150,Y+104,300,46);placaD(x,g?X+6:X+W-184,Y+6,178,164,num,k);x.restore()}
 {const L=LAD.bi;if(c2)patro(x,c2,i2,L[0]+70,L[1]+7,L[2]-140,L[3]-14)}
 if(nome){const L=LAD.no;x.fillStyle=F.b[1];rr(x,L[0]+38,L[1]+10,L[2]-76,L[3]-20,16);x.fillStyle=F.r;rr(x,L[0]+42,L[1]+14,L[2]-84,L[3]-28,13);cabe(x,nome,L[0]+L[2]/2,L[1]+L[3]/2,L[2]-110,L[3]*.52,{cor:grad(x,F.t),k0:.62})}
 {const L=LAD.pe;if(c1)patro(x,c1,cf.i1,L[0]+3,L[1]+3,L[2]-6,L[3]-6)}
 {const L=LAD.ma;if(c2)patro(x,c2,i2,L[0]+3,L[1]+4,L[2]-6,L[3]-8)}
 {const L=LAD.em;emblema(x,Math.max(0,Math.min(9,s.elo|0)),L[0]+L[2]/2,L[1]+L[3]/2,L[3]-(s.elo>=7?0:6))}};
const folha=(x,s,cf)=>{if(s.dono)return folhaD(x,s,cf,dono(s.dono).i-10);const e=Math.max(0,Math.min(9,s.elo|0)),k=elos[e].cores,num=s.nv==null||s.nv===''?'':String(s.nv),fundo=cf.placa||'#f6c700',camp=mai(cf.campeonato||''),nome=mai(s.nome);
 // cor das letras direto na tinta: na lateral elas ficam sobre a base; no macacão, sobre a base escurecida
 const tl=claro(k.base)?'#141414':'#ffffff',c1=cf.p1,c2=cf.p2||cf.p1;
 {const L=LAD.fr;placa(x,L[0],L[1],L[2],L[3],num,fundo)}{const L=LAD.tr;placa(x,L[0],L[1],L[2],L[3],num,fundo)}
 for(let g=0;g<2;g++){const L=g?LAD.ld:LAD.le,X=L[0],Y=L[1],W=L[2],H=L[3];x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();
  const cx=g?X+W-290:X+290; // centro do espaço livre à frente da placa
  if(e===9){cabe(x,nome,cx,Y+66,450,42,{cor:'#ffffff',inc:.2});if(c1)patro(x,c1,cf.i1,cx-190,Y+94,380,56);else cabe(x,camp,cx,Y+113,480,44,{cor:'#ffffff'})}
  else if(c1)patro(x,c1,cf.i1,cx-(e<3?200:240),Y+(e<3?56:44),e<3?400:480,e<3?62:76);else cabe(x,camp,cx,Y+82,500,54,{cor:tl});
  placa(x,g?X+6:X+W-184,Y+6,178,164,num,fundo);x.restore()}
 {const L=LAD.bi;if(c2)patro(x,c2,cf.p2?cf.i2:cf.i1,L[0]+10,L[1]+5,L[2]-20,L[3]-10);else cabe(x,camp,L[0]+L[2]/2,L[1]+L[3]/2,L[2]-20,50,{cor:tl})}
 {const L=LAD.no,cl=e===2||e===3,ombro=e===2||e===3||e>=7?'#ffffff':e===4||e===5||e===6?k.escura:'#ffffff';cabe(x,nome,L[0]+L[2]/2,L[1]+L[3]/2,L[2]-28,L[3]*.66,{cor:e===9?'#ffffff':ombro,k0:.62})}
 {const L=LAD.pe;if(c1)patro(x,c1,cf.i1,L[0]+3,L[1]+3,L[2]-6,L[3]-6);else cabe(x,camp,L[0]+L[2]/2,L[1]+L[3]/2,L[2]-10,46,{cor:tl})}
 {const L=LAD.ma;if(c2)patro(x,c2,cf.p2?cf.i2:cf.i1,L[0]+3,L[1]+4,L[2]-6,L[3]-8);else cabe(x,camp,L[0]+L[2]/2,L[1]+L[3]/2,L[2]-10,46,{cor:tl})}
 {const L=LAD.em;emblema(x,e,L[0]+L[2]/2,L[1]+L[3]/2,L[3]-(e>=7?0:6))}
 if(camp){const L=LAD.ca;cabe(x,camp,L[0]+L[2]/2,L[1]+L[3]/2,L[2]-10,42,{cor:tl})}};

// ---------- pintura no shader ----------
// p = posição de repouso da malha de kart3d.js em metros (x esquerda do piloto, y para cima, z para a frente); material = número da malha (0 carenagem, 9 macacão, 10 luva, 17 casco, 18 viseira…)
// costura = máscara do macacão (D.mask: r faixas, g peças escuras). Chame sempre fora de desvios que dependam do pixel (usa fwidth).
// Letras e emblemas: defina antes EK_AD(uv,dx,dy) devolvendo a folha de adesivos do kart (rgb linear puro, a); sem ela saem só as cores.
const lad=L=>`vec4(${[(L[0]+2)/FW,(L[1]+2)/FH,(L[2]-4)/FW,(L[3]-4)/FH].map(v=>v.toFixed(6)).join(',')})`;
const GLSL=`
uniform highp sampler2D uKit;
struct EK{vec3 c;float m;float r;float v;};
vec3 ekLuz=vec3(0.);  // luz própria (só a skin em brasa do dono acende): some à cor final
float ekTronco=1.;    // 0 onde o ponto é da perna: de pé, o alto das coxas não ganha cinto
vec4 ekT(int c,int e){return texelFetch(uKit,ivec2(c,e),0);}
float ekI(float d,float f){return clamp(.5-d/f,0.,1.);}
float ekF(float x,float a,float b,float f){return clamp((min(x+f*.5,b)-max(x-f*.5,a))/f,0.,1.);}
void ekM(inout EK k,vec4 t,float r,float a){k.c=mix(k.c,t.rgb,a);k.m=mix(k.m,t.a,a);k.r=mix(k.r,r,a);}
// carbono: trama 2x2 (some na média quando a célula fica menor que o pixel)
float ekCarb(vec2 q,float f){const float c=.0075;vec2 i=floor(q/c),u=fract(q/c);float t=mod(i.x+i.y*2.,4.)<2.?sin(u.x*3.1416):sin(u.y*3.1416)*.45;return mix(.35+t*.9,.85,smoothstep(.25,.8,f/c));}
void ekCarbono(inout EK k,vec3 base,vec2 q,float f,float a){float t=ekCarb(q,f);k.c=mix(k.c,base*.35+vec3(.034,.036,.04)*t,a);k.m=mix(k.m,.25,a);k.r=mix(k.r,.34,a);}
// facetas: malha de triângulos com tons sorteados · setas: chevrons repetidos
float ekFac(vec2 q,float c,float f){q/=c;vec2 a=vec2(q.x-q.y*.577,q.y*1.155),i=floor(a),u=fract(a);float s=step(u.x+u.y,1.),h=fract(sin(dot(i+s*.37,vec2(12.99,78.23)))*4375.5);return mix(h*2.-1.,0.,smoothstep(.25,.9,f/c));}
float ekSet(float u,float w,float c,float f){float t=abs(fract((u+abs(w))/c)-.5)*2.;return mix(smoothstep(.5-f/c*2.,.5+f/c*2.,t)*2.-1.,0.,smoothstep(.3,.8,f/c));}
// retícula: pontos que encolhem com g (0 a 1)
float ekRet(vec2 q,float c,float g,float f){vec2 u=(fract(vec2(q.x+q.y,q.x-q.y)/c)-.5);return ekI(length(u)*c-g*c*.72,f)*mix(1.,.0,smoothstep(.5,1.4,f/c));}

void ekCar(inout EK k,vec3 p,vec3 w,int e,vec4 A,vec4 B,vec4 X,vec4 L,vec4 q){float ax=abs(p.x),y=p.y,z=p.z,rx=q.z;
 bool pod=ax>.39&&z<.3&&z>-.47,tras=z<-.66;float f=w.y+w.z*.4,pat=0.,sh=1e3,di=1e3;vec2 g=pod?vec2(z,y+ax*.9):tras?vec2(p.x,y):vec2(p.x,z*.9+y*.45);float fg=pod?w.z+w.y:w.x+w.z;
 if(pod)sh=y-((e<4?.108:.088)+(e==9?-.004+.030*smoothstep(.17,-.36,z):e>3?.075*smoothstep(.12,-.36,z):0.));else if(tras)sh=y-.1;else sh=y-(z>.55?.098+.05*smoothstep(.2,.5,ax):0.);
 if(e==5)pat=ekSet(pod?z:tras?ax:-z*.9,pod?(y-.16)*.9:tras?0.:ax*.8,.075,fg)*.13;
 else if(e==6)pat=ekFac(g,.085,fg)*.24;else if(e==7)pat=ekFac(g,.11,fg)*.12;else if(e==8)pat=ekSet(pod?z:tras?ax:-z*.9,pod?(y-.16)*.9:tras?0.:ax*.8,.11,fg)*.08;
 k.c*=1.+pat;
 // corte diagonal na lateral, pontas do bico e do para-choque
 if(pod)di=z+.9*(y-.16)+.20;else if(tras)di=.36-ax;else di=.37-ax-(z-.62)*.45+(z<.55?1.:0.);
 float fd=w.x+w.y+w.z;
 if(e==1){if(pod)ekM(k,B,q.x,ekF(y,.092,.106,w.y));else if(!tras)ekM(k,B,q.x,ekF(p.x,-.045,.045,w.x));else ekM(k,B,q.x,ekF(y,.092,.106,w.y));}
 if(e==2&&pod)ekM(k,B,q.x,ekF(di,-.012,.030,fd));if(e==2&&!pod&&!tras)ekM(k,B,q.x,ekF(ax,.0,.045,w.x));
 if(e>=3&&e<9){vec4 T=e==3?L:B;if(!pod||e>3)ekM(k,T,q.x,ekI(di,fd));if(e>=6&&!tras){ekM(k,T,q.x,ekF(di,.03,.052,fd));}if(e>=7)ekM(k,X,rx,ekF(di,e==8?.0:.004,e==8?.03:.016,fd));}
 if(e==9){ // onda dourada: atravessa o bico, sobe pelo painel e fecha a lateral atrás da placa; a borda se desfaz em retícula; fio branco
  float d=pod?z+.9*(y-.16)+.20:tras?.30-ax:z<.55?(.150-.25*(.6-z))-ax:(.245-.32*(z-.60))-ax;
  float ret=ekRet(g,.017,clamp(1.-d/(pod?.10:.075),0.,1.)*.85,fg);ekM(k,B,rx,max(ekI(d,fd),ret*step(0.,d)));ekM(k,X,q.x,ekF(d,-.020,-.010,fd));
  if(pod)ekM(k,B,rx,ekF(y,.05,.088+.05*smoothstep(.17,-.36,z),f));}
 // saia
 if(e>=2){float a=ekI(sh,f);if(e>=7)ekCarbono(k,L.rgb,pod?vec2(z,y):vec2(p.x,y+z),fg*.6,a);else ekM(k,L,.42,a);if(e>=3&&!(tras&&e<4))ekM(k,X,rx,ekF(sh,-.001,e>=8?.009:.007,f));if(e==8||e==6)ekM(k,e==6?B:X,rx,ekF(sh,.014,.018,f));}
}
void ekCap(inout EK k,vec3 h,vec3 w,int e,vec4 B,vec4 X,vec4 L,vec4 q){float ax=abs(h.x),fx=w.x,fs=w.y+w.z*.3,rx=q.z,s=h.y-(.088+.26*h.z),pat=0.;vec2 g=vec2(h.z,h.y+ax*.4);float fg=w.y+w.z;
 if(e==5)pat=ekSet(-h.z,h.y*.9-.13,.05,fg)*.12;else if(e==6)pat=ekFac(g,.05,fg)*.26;else if(e==7)pat=ekFac(g,.065,fg)*.13;else if(e==8)pat=ekSet(-h.z,h.y*.9-.13,.07,fg)*.08;k.c*=1.+pat;
 float rp=q.x*.8;
 // asa lateral (Grão-Mestre) e flecha (Desafiante)
 if(e==8){float d=max(.052-ax,abs(h.y-(.178+.30*h.z))-.036*clamp((.085-h.z)/.22,0.,1.));float a=ekI(d,fg);ekM(k,B,rp,a);ekM(k,X,rx,ekF(d,-.006,0.,fg));}
 if(e==9){float d=max(.046-ax,h.y-(.150-.55*h.z));d=max(d,-(h.y-(.095+.12*h.z)));float r=ekRet(g,.011,clamp(1.-d/.05,0.,1.)*.9,fg);ekM(k,B,rx,max(ekI(d,fg),d>0.&&ax>.05?r:0.));ekM(k,X,rp,ekF(d,-.011,-.005,fg));}
 // queixo
 if(e>=2){float a=ekI(s,fs);if(e==9)ekM(k,B,rx,a);else if(e==8)ekCarbono(k,L.rgb,vec2(h.z+h.x,h.y),fg*.6,a);else ekM(k,L,.38,a);if(e<9)k.v=mix(k.v,.35,a);if(e>=3)ekM(k,e==9?X:X,rx,ekF(s,-.002,.004,fs));if(e>=4)ekM(k,e>=7?X:B,rx,ekF(s,.010,e>=6?.017:.015,fs));if(e>=6)ekM(k,B,rp,ekF(s,.022,.026,fs));}
 // faixas do alto
 if(e>=1){float a=0.;if(e<4)a=ekF(ax,-1.,.019,fx);else if(e==4)a=max(ekF(ax,-1.,.017,fx),ekF(ax,.026,.031,fx));else if(e<9)a=max(ekF(ax,-1.,.008,fx),ekF(ax,.016,.028,fx));else a=ekF(ax,-1.,.024,fx);ekM(k,B,e==9?rx:rp,a);
  if(e==3)ekM(k,X,rx,ekF(ax,.025,.029,fx));if(e>=7&&e<9)ekM(k,X,rx,ekF(ax,.034,.039,fx));if(e==9){ekM(k,X,rp,ekF(ax,.030,.034,fx));ekM(k,L,rp,ekF(ax,-1.,.004,fx));}}
}
void ekSuit(inout EK k,vec3 p,vec3 w,int e,vec3 ms,vec4 A,vec4 B,vec4 X,vec4 L,vec4 q){float ax=abs(p.x),T=p.y*.857-p.z*.515,fT=w.y*.86+w.z*.52+1e-5,fa=w.x+w.y+w.z;vec3 a=vec3(ax,p.yz);
 // braço: t1 do ombro ao cotovelo, t2 do cotovelo ao punho (0 a 1); perna: só frente e coxas
 bool bra=(ax>.205&&p.y>.44)||(p.z>-.12&&p.y>.47),per=!bra&&(p.z>-.10||p.y<.30);float t1=dot(a-vec3(.1902,.6541,-.3464),vec3(1.739,-2.242,2.656)),t2=dot(a-vec3(.3052,.5059,-.1708),vec3(-1.154,1.074,3.067));
 float f1=(w.x*1.7+w.y*2.2+w.z*2.7)*.6,f2=(w.x*1.2+w.y*1.1+w.z*3.1)*.6;
 float yo=(e>=8?.70:.735)+(bra?0.:.30*max(.10-ax,0.));bool cor=!bra&&!per;vec4 Y=e==2||e==3?L:e==4||e==5||e==6?B:L;
 float s=yo-T;if(bra)s=max(s,t1-.30);
 float m1=smoothstep(.35,.65,ms.r),m2=smoothstep(.35,.65,ms.g);
 vec4 F=e==0?B:e==9?vec4(B.rgb,.55):e==2?vec4(B.rgb,0.):B;ekM(k,vec4(F.rgb*(e==9?1.:.92),F.a),e==9?.45:.82,m1);
 if(e>=2&&!per){float o=ekI(s,fT);if(e==8){ekM(k,vec4(L.rgb,0.),.7,o);k.c*=1.+o*(ekCarb(vec2(p.x,p.z+p.y),fa*.6)-.85)*.9;}else ekM(k,vec4(Y.rgb*.9,0.),.82,o);
  if(e==5)k.c*=1.-o*.22*max(0.,ekSet(T,ax*.6,.045,fa));if(e==6)k.c*=1.-o*.2*(ekFac(vec2(p.x,T),.05,fa)*.5+.5);
  if(e>=3)ekM(k,vec4(X.rgb*(e==9?.95:.9),X.a*.6),.45,ekF(s,e>=7?-.002:0.,e>=7?.010:.007,fT));if(e>=8)ekM(k,vec4(e==9?B.rgb:B.rgb,e==9?.6:0.),.5,ekF(s,.017,e==9?.032:.022,fT));}
 // flanco dourado do Desafiante: abre do cinto para o ombro, com fio branco
 if(e==9&&cor&&p.z>-.36){float d=(.075+.55*max(T-.40,0.)-.0)-ax;d=max(d,s<0.?1.:-1.);ekM(k,vec4(B.rgb,.55),.45,(ekI(d,fa)*ekTronco));ekM(k,vec4(X.rgb,0.),.7,(ekF(d,.008,.015,fa)*ekTronco));}
 if(cor&&e>=3){ekM(k,vec4(L.rgb,.1),.6,(ekF(T,.372,.408,fT)*ekTronco));ekM(k,vec4(X.rgb*.9,X.a*.7),.42,(ekF(T,.408,.413,fT)*ekTronco)+(ekF(T,.367,.372,fT)*ekTronco));if(p.z>-.33)ekM(k,vec4(X.rgb*.9,X.a*.7),.35,ekF(ax,-1.,.022,w.x)*(ekF(T,.378,.402,fT)*ekTronco));}
 // punhos e canelas
 if(e>=2&&bra){float r=ekF(t2,.80,9.,f2);ekM(k,vec4((e==2||e==3||e>=7?L.rgb:B.rgb)*.92,0.),.82,r);if(e>=3)ekM(k,vec4(X.rgb*.9,X.a*.6),.45,ekF(t2,.765,.80,f2));if(e>=6)ekM(k,vec4(B.rgb,e==9?.55:0.),.6,ekF(t2,.69,.735,f2));}
 if(per&&e>=4){float z=p.z;ekM(k,vec4(L.rgb,0.),.82,ekF(z,.47,9.,w.z));ekM(k,vec4(X.rgb*.9,X.a*.6),.45,ekF(z,.458,.47,w.z));if(e>=8)ekM(k,vec4(B.rgb,e==9?.55:0.),.6,ekF(z,.425,.446,w.z));}
 k.c=mix(k.c,e>=7?X.rgb*.8:vec3(.012,.012,.014),m2);k.m*=.55; // fio metálico é tecido: brilha menos que tinta
}
// ───── skins do dono (linhas 10, 11 e 12 da tabela): A coroa negra, B manto real, C ouro em brasa. ekLuz = luz própria (brasa), somada por quem usa
float ekRn(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float ekNo(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ekRn(i),ekRn(i+vec2(1.,0.)),f.x),mix(ekRn(i+vec2(0.,1.)),ekRn(i+1.),f.x),f.y);}
// rachas: distância até a fresta entre placas sorteadas (0 na fresta), em unidades da célula
float ekRa(vec2 p){p+=.35*vec2(ekNo(p*1.7),ekNo(p*1.7+9.));vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),r=g+vec2(ekRn(i+g),ekRn(i+g+37.))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
// coroa de cinco pontas: distância com sinal, desenho de -1 a 1 na largura e de -.75 a .85 na altura
float ekCor(vec2 q){q.x=abs(q.x);float t=q.x<.5?mix(.62,-.06,q.x/.5):mix(-.06,.40,(q.x-.5)/.5);float d=max(max((q.y-t)*.58,-.36-q.y),(q.x-(.80+.24*(q.y+.36)))*.95);d=min(d,max(abs(q.y+.58)-.13,q.x-.80));d=min(d,min(length(q-vec2(0.,.74))-.12,length(q-vec2(1.,.50))-.11));return d;}
// arminho: rabinhos pretos em fileiras desencontradas sobre pelo branco. Devolve quanto é preto; c = tamanho da célula
float ekArm(vec2 q,float c,float f){vec2 u=q/c;float l=floor(u.y);u.x+=mod(l,2.)*.5;vec2 g=fract(u)-.5;g.x+=(ekRn(floor(u))-.5)*.14;float y=g.y+.05,h=clamp((y+.30)/.42,0.,1.),w=.10*sin(3.1416*pow(h,.7))*(1.2-.5*h);float d=max(abs(g.x)-w,abs(y+.09)-.22);d=min(d,length(vec2(abs(g.x)-.085,g.y-.17))-.045);d=min(d,length(vec2(g.x,g.y-.25))-.045);return ekI(d*c,f)*(1.-smoothstep(.12,.4,f/c));}
// adamascado: ogivas entrelaçadas com uma coroinha em cada vão. De -1 a 1
float ekDam(vec2 q,float c,float f){vec2 u=q/c;float s=.5*abs(sin(u.y*3.1416)),a=abs(fract(u.x+.5)-.5),b=.5-a;float l=min(abs(a-s),abs(b-s))*.62;float d=l-.035;float m=mod(floor(u.y+.5),2.);vec2 g=vec2(fract(u.x+.5*m+.5+.5)-.5,fract(u.y+.5)-.5);g.x=fract(u.x+.5)-.5;vec2 h=vec2(fract(u.x)-.5,fract(u.y)-.5);d=min(d,ekCor(vec2(fract(u.x)-.5,fract(u.y+.5)-.5)/.20)*.20);return mix(ekI(d*c,f)*2.-1.,-.4,smoothstep(.06,.25,f/c));}
// ouro derretido escorrendo: x = de lado, s = quanto desce; positivo fora. c = largura do pingo, l = comprimento máximo
float ekPin(float x,float s,float c,float l){float d=s,k=c*.16;for(int j=-1;j<2;j++){float i=floor(x/c)+float(j),r=c*(.20+.20*ekRn(vec2(i,3.))),L=l*(.12+.88*ekRn(vec2(i,7.)));float X=x-(i+.5+.22*(ekRn(vec2(i,5.))-.5))*c;float e=length(vec2(X,s-clamp(s,-c,L)))-r*(s>L-.01?1.12:.82);float h=clamp(.5+.5*(e-d)/k,0.,1.);d=mix(e,d,h)-k*h*(1.-h);}return d;}
// brasa: pedra queimada com frestas acesas; g = calor (0 a 1)
void ekBrasa(inout EK k,vec2 q,float c,float g,float f){float n=ekNo(q/c*.55+3.),a=ekRa(q/c),r=ekRa(q/c*2.6+5.),w=f/c;g*=g;float t=mix(.010,.066,g)*(.35+1.3*n);float fr=max((1.-smoothstep(t*.3,t+w,a))*smoothstep(.02,.20,g*(.4+1.2*n)),(1.-smoothstep(.0,.05+w*2.6,r))*.30*g*step(.45,n));float ha=exp(-a*9.)*g;float p=ekNo(q/c*5.);
 k.c=mix(vec3(.010,.009,.010),vec3(.034,.028,.026),p);k.m=.15;k.r=.62-.2*p;k.v=.35;float H=fr*(.25+.75*g)*(.45+.9*n);k.c=mix(k.c,vec3(.9,.17,.015),clamp(H,0.,1.)*.8);ekLuz+=(mix(vec3(1.,.10,.004),vec3(1.,.52,.10),clamp(H*H*.95,0.,1.))*H*1.7+vec3(.55,.05,.003)*ha*.40)*mix(1.,.55,smoothstep(.3,1.2,w));}
// ouro líquido: d = distância até a borda (negativa dentro)
void ekOuro(inout EK k,vec3 B,vec3 X,float d,vec2 q,float a){float n=ekNo(q*3.0+1.5*vec2(ekNo(q*2.2+3.),ekNo(q*2.2+8.))),z=.5+.5*sin(n*12.),b=smoothstep(0.,.0075,-d);vec3 c=mix(B*vec3(.80,.62,.40),B*1.08,smoothstep(.0,.40,z));c=mix(c,X*1.08,smoothstep(.74,1.,z)*.70);c=mix(B*.22,c,b)+X*.55*smoothstep(.0035,.001,abs(d+.0085));k.c=mix(k.c,c,a);k.m=mix(k.m,.62,a);k.r=mix(k.r,.10+.10*n,a);k.v=mix(k.v,1.,a);ekLuz*=1.-a;}
void ekFaisca(inout EK k,vec3 c,vec2 q,float f,float a){vec2 i=floor(q/.0021);float r=ekRn(i);k.c+=c*step(.965,r)*(r-.95)*14.*a*(1.-smoothstep(.0008,.0026,f));}
float ekZig(float x,float p){return 1.-2.*abs(fract(x/p+.5)-.5);} // 1 na ponta (x = 0, p, 2p…), 0 no vale
// folha de louro em volta de um centro: q em metros, R = raio
float ekLou(vec2 q,float R){float a=atan(q.x,-q.y),r=length(q),n=.34;float A=abs(a);if(A<.30||A>2.72)return 1.;float i=floor(A/n)+.5;vec2 u=vec2((A-i*n)*R,abs(r-R));u=mat2(.80,-.60,.60,.80)*(u-vec2(-.002,.0055));float d=length(vec2(u.x,abs(u.y)+.0075))-.0118;return min(d,abs(r-R)-.0009);}
void ekCarD(inout EK k,vec3 p,vec3 w,int v,vec4 A,vec4 B,vec4 X,vec4 L){float ax=abs(p.x),y=p.y,z=p.z;bool pod=ax>.39&&z<.3&&z>-.47,tras=z<-.66,nar=z>.55;float f=w.x+w.y+w.z,s=(.98-.8*ax*ax-z)*.9+(y-.05)*.9;vec2 g=pod?vec2(z,y+ax*.9):tras?vec2(p.x,y):vec2(p.x,z*.9-y*.45);
 vec2 cp=vec2(p.x/.088,((.352-z)*1.28)/.080);float dc=!pod&&!tras&&!nar?ekCor(cp)*.084:1.;
 if(v==0){ekFaisca(k,B.rgb,g,f,.55);
  if(pod){float h=.080+.034*pow(ekZig(z+.02,.052),1.25);ekCarbono(k,L.rgb,vec2(z,y),f*.6,ekI(y-.070,w.y));ekM(k,B,.16,ekI(y-h,f)*ekI(.070-y,w.y));ekM(k,X,.12,ekF(y,.066,.0705,w.y));ekM(k,X,.14,ekF(y-h,.007,.0095,f));if(y>.15)ekM(k,B,.16,ekF(ax,.455,.461,w.x)+ekF(ax,.466,.468,w.x));}
  else if(tras){ekCarbono(k,L.rgb,vec2(p.x,y),f*.6,ekI(y-.1,w.y));float h=.115+.095*pow(ekZig(p.x,.102),1.6);ekM(k,B,.16,ekI(y-h,f)*ekI(.1-y,w.y));ekM(k,X,.14,ekF(y-h,.009,.0125,f));}
  else{float i=floor(ax/.19+.5),pe=i<.5?1.30:i<1.5?.66:i<2.5?.52:.40,t=pow(ekZig(ax,.19),i<.5?2.6:2.1),h=.172+(pe-.172)*t;float d=(s-h)*.42;ekM(k,B,.16,ekI(d,f*.6)*(1.-ekI(s-.112,f*.7)));ekM(k,X,.12,ekF(d,.010,.0145,f*.6));ekM(k,B,.2,ekF(d,.0215,.0235,f*.6));
   if(nar){ekM(k,vec4(L.rgb,.2),.2,ekF(s,.112,.155,f));ekM(k,B,.14,ekF(s,.100,.112,f));ekM(k,X,.12,ekF(s,.109,.112,f)+ekF(s,.155,.159,f));ekM(k,B,.2,ekF(s,.086,.089,f));vec2 j=vec2((fract(ax/.095+.5)-.5)*.095,s-.1335);ekM(k,X,.08,ekI(abs(j.x)+abs(j.y)*1.3-.014,f*.7));}
   ekCarbono(k,L.rgb,vec2(p.x,y+z),f*.6,ekI(s-.055,f*.7));}
 }else if(v==1){float da=ekDam(g+vec2(.0,.02),.105,f);k.c*=1.+.55*da;k.r+=.10*max(-da,0.);
  float d,e2=0.;vec2 q2=g;if(pod){d=y-(.088+.020*abs(cos(z*3.1416/.075)));q2=vec2(z,y);}else if(tras){d=y-(.115+.026*abs(cos(p.x*3.1416/.095)));q2=vec2(p.x,y);}else{d=(s-(.225+.075*abs(cos(p.x*3.1416/.19))+.20*ax*ax))*.8;q2=vec2(p.x,-s);}
  float a=ekI(d,f*.7);ekM(k,B,.42,a);float pe=ekNo(q2*vec2(420.,150.));k.c*=1.-a*.14*pe;k.v=mix(k.v,.25,a);ekM(k,vec4(.008,.007,.01,0.),.5,a*ekArm(q2,pod||tras?.052:.062,f));
  ekM(k,X,.16,ekF(d,-.003,.009,f*.7));ekM(k,X,.16,ekF(d,.016,.0185,f*.7));{float u=pod?z/.0125:p.x/.0158;vec2 j=vec2((fract(u)-.5)*(pod?.0125:.0158),d-.0128);ekM(k,vec4(X.rgb*1.15,X.a),.1,ekI(length(j)-.0042,f*.7));}
  if(!pod&&!tras){ekM(k,X,.15,ekI(dc-.010,f)*(1.-ekI(dc-.006,f)));ekM(k,X,.15,ekI(dc,f*.8));}
 }else{float d;vec2 q2=g;float cal;if(pod){d=ekPin(z*1.+.4,.205-y+.02*sin(z*17.),.050,.105);cal=smoothstep(.20,.05,y);}else if(tras){d=ekPin(p.x+3.,.185-y,.055,.09);cal=smoothstep(.2,.08,y);}else{d=ekPin(p.x+2.03,(.50-.10*sin(p.x*9.+1.)-s+.75*ax*ax)*.9,.100,.40);q2=vec2(p.x,s);cal=smoothstep(.75,.12,s);}
  ekBrasa(k,q2,.105,.34+.60*cal,f*.8);ekLuz+=vec3(1.,.20,.01)*exp(-max(d,0.)*95.)*.32;ekOuro(k,B.rgb,X.rgb,d,q2*2.,ekI(d,f*.6));
  if(!pod&&!tras){ekM(k,vec4(.012,.010,.010,.2),.35,ekI(dc,f*.8));ekLuz+=vec3(1.,.20,.012)*ekF(dc,-.0015,.0045,f*.8)*1.6;}}
}
void ekCapD(inout EK k,vec3 h,vec3 w,int v,vec4 A,vec4 B,vec4 X,vec4 L){float ax=abs(h.x),f=w.x+w.y+w.z,an=atan(h.x,h.z+.005);vec2 g=vec2(an*.115,h.y);float fg=f*1.05,s=h.y-(.088+.26*h.z);vec2 la=vec2(h.z+.053,h.y-.162);bool lado=ax>.07&&h.z<.045;
 if(v==0){ekFaisca(k,B.rgb,g,f,.5);
  // raios finos que descem da coroa; pontas no queixo; louro em volta do emblema do elo
  float u=an/6.28318*24.;float r=abs(fract(u)-.5)/24.*6.28318*.115;float al=mod(floor(u),2.);if(!lado||length(la)>.068)ekM(k,B,.2,ekI(r-.0052*clamp((h.y-(al>.5?.150:.166))/.05,0.,1.),fg*.7)*step(al>.5?.150:.166,h.y)*step(h.y,.200));
  float c=h.y-(.028-.16*h.z)-(.009+.043*pow(ekZig(mix(an,acos(clamp(h.z/.150,-1.,1.)),smoothstep(.112,.098,h.z)*smoothstep(-.02,.0,h.z)),.42),1.5)*smoothstep(-.105,-.06,h.z));ekM(k,B,.15,ekI(c,f));ekM(k,X,.12,ekF(c,.005,.0075,f));ekM(k,B,.2,ekF(c,.0105,.0117,f));
  ekM(k,X,.14,ekF(h.y,.1795,.1845,w.y));
  if(lado){ekM(k,B,.16,ekI(ekLou(la,.044),f*.7));}
  if(ax<.075&&h.z<-.05){vec2 q=vec2(h.x/.047,(h.y-.112)/.047);float d=ekCor(q)*.047;ekM(k,B,.15,ekI(d,f*.8));ekM(k,X,.12,ekF(d,.005,.0068,f*.8));}
 }else if(v==1){float da=ekDam(g*1.+vec2(0.,.012),.0605,fg);k.c*=1.+.55*da;k.r+=.10*max(-da,0.);
  float d=s-(.018+.012*abs(cos(an*3.5)));float a=ekI(d,f);vec2 q=vec2(g.x,h.y);ekM(k,B,.42,a);k.c*=1.-a*.13*ekNo(q*vec2(520.,190.));k.v=mix(k.v,.25,a);ekM(k,vec4(.008,.007,.01,0.),.5,a*ekArm(q+vec2(0.,.006),.036,fg));
  ekM(k,X,.15,ekF(d,-.001,.0055,f));{vec2 j=vec2((fract(an*.115/.0088)-.5)*.0088,d-.0105);ekM(k,vec4(X.rgb*1.12,X.a),.1,ekI(length(j)-.0031,f*.8));}
  if(lado){float r=length(la);ekM(k,vec4(.03,.006,.05,.2),.2,ekI(r-.040,f));ekM(k,X,.14,ekF(r,.040,.0465,f));vec2 j=vec2((fract(atan(la.y,la.x)/6.28318*28.)-.5)/28.*6.28318*.052,r-.052);ekM(k,vec4(X.rgb*1.12,X.a),.1,ekI(length(j)-.0030,f*.8));}
  if(ax<.075&&h.z<-.05){vec2 q3=vec2(h.x/.052,(h.y-.118)/.052);float dd=ekCor(q3)*.052;ekM(k,X,.15,ekI(dd,f*.8));}
 }else{float d=ekPin(g.x+1.,.186-h.y+.010*sin(an*3.),.034,.095);ekBrasa(k,g,.040,.40+.52*smoothstep(.17,.04,h.y),fg);ekLuz+=vec3(1.,.20,.01)*exp(-max(d,0.)*190.)*.28;ekOuro(k,B.rgb,X.rgb,d*1.6,g*4.,ekI(d,fg*.7));if(h.z<-.04){float e=ax-.008-.004*ekNo(vec2(h.y*60.,sign(h.x)*4.));ekOuro(k,B.rgb,X.rgb,e*1.4,vec2(h.x,h.y)*4.,ekI(e,f));}
  if(lado){float r=length(la);float a=ekI(r-.044,f);ekM(k,vec4(.010,.008,.008,.2),.25,a);ekLuz*=1.-a;ekLuz+=vec3(1.,.24,.015)*ekF(r,.041,.0445,f)*1.8;}}
}
void ekMacD(inout EK k,vec3 p,vec3 w,int v,vec3 ms,vec4 A,vec4 B,vec4 X,vec4 L){float ax=abs(p.x),T=p.y*.857-p.z*.515,fT=w.y*.86+w.z*.52+1e-5,fa=w.x+w.y+w.z;vec3 a=vec3(ax,p.yz);bool bra=(ax>.205&&p.y>.44)||(p.z>-.12&&p.y>.47),per=!bra&&(p.z>-.10||p.y<.30||T<.366||ekTronco<.5),cor=!bra&&!per,fre=p.z>-.345;
 float t1=dot(a-vec3(.1902,.6541,-.3464),vec3(1.739,-2.242,2.656)),t2=dot(a-vec3(.3052,.5059,-.1708),vec3(-1.154,1.074,3.067)),f1=(w.x*1.7+w.y*2.2+w.z*2.7)*.6,f2=(w.x*1.2+w.y*1.1+w.z*3.1)*.6,m1=smoothstep(.35,.65,ms.r),m2=smoothstep(.35,.65,ms.g);
 vec4 O=vec4((v==1?X.rgb:B.rgb)*.95,.6),P=vec4(X.rgb*.95,.6);float an1=atan(dot(a-vec3(.1902,.6541,-.3464),vec3(-.837,0.,.548)),dot(a-vec3(.1902,.6541,-.3464),vec3(-.316,-.817,-.482))),an2=atan(dot(a-vec3(.3052,.5059,-.1708),vec3(-.936,0.,-.352)),dot(a-vec3(.3052,.5059,-.1708),vec3(-.109,-.950,.291)));float kz=clamp((p.z+.19)/.38,0.,1.);
 float an3=atan(ax-(.095+.07*kz),p.y-(p.z<.19?.21+.165*kz:.375-.55*(p.z-.19)));vec2 q=cor?vec2(p.x,T):bra?(t2>0.?vec2(an2*.045,.30+t2*.29):vec2(an1*.055,t1*.26)):vec2(an3*.075,p.z*1.1);
 float om=T-.705;if(bra)om=max(-(t1-.16)*.24,-1.); // ombro: positivo para cima
 float cin=ekF(T,.368,.412,fT)*(cor?ekTronco:0.);
 if(v==0){ // jaqueta de gala: alamares dourados no peito, dragonas com franja, listra dupla na perna
  ekM(k,O,.4,m1*(per?1.:.0));if(per)ekM(k,vec4(L.rgb,0.),.8,0.);
  if(cor&&fre){float i=floor((T-.440)/.044),l=(fract((T-.440)/.044)-.5)*.044,W=.058+.0125*i;if(i>=0.&&i<5.5){float b=max(abs(abs(l)-.0052)-.0023,ax-W);vec2 e=vec2(ax-W-.006,l);b=min(b,abs(length(e)-.0095)-.0025);b=min(b,length(vec2(ax-.020,l))-.0072);ekM(k,O,.36,ekI(b,fa*.7)*ekTronco);}
   ekM(k,O,.4,ekF(ax,-1.,.0035,w.x)*step(.412,T)*ekTronco);float bo=max(T-.712,0.);}
  if(cor){float g=T-(.716-.25*max(.085-ax,0.));ekM(k,O,.36,ekF(g,0.,.0055,fT)+ekF(g,.010,.0125,fT));}
  if(bra||(cor&&ax>.115&&T>.60)){float r=length(vec2((ax-.190)*1.0,(p.z+.352)*.80));float to=step(.64,p.y);float d=max(r-.066,.655-p.y);ekM(k,O,.34,ekI(d,fa*.6)*to);ekM(k,P,.3,ekF(d,-.006,-.002,fa*.6)*to);k.c*=1.-.45*to*ekF(d,-.0085,-.006,fa*.6);
   if(bra){float fr=ekF(t1,.02,.21,f1)*step(.0,ax-.2);float st=.5+.5*sin(atan(p.y-.6-(ax-.2)*.4,p.z+.33)*70.);ekM(k,vec4(B.rgb*mix(.35,1.05,st),.6),.4,fr*step(.0,t1));ekM(k,P,.34,ekF(t1,.0,.03,f1));}}
  if(bra){float h=t2-(.66-.12*pow(ekZig(atan(p.x>0.?p.x-.25:p.x+.25,p.y-.52),1.047),1.2));ekM(k,O,.38,ekI(-h,f2));ekM(k,P,.36,ekF(h,-.075,-.045,f2));ekM(k,vec4(L.rgb,.1),.7,ekI(.86-t2,f2));}
  if(per){float z=p.z,h=z-.44;ekM(k,O,.38,ekF(h,0.,.010,w.z)+ekF(h,.018,.022,w.z));}
  ekM(k,O,.3,cin);if(cor&&fre&&cin>0.){float d=ekCor(vec2(p.x/.021,(T-.390)/.021))*.021;ekM(k,vec4(L.rgb,.1),.5,cin*ekI(ax-.030,w.x));ekM(k,P,.25,cin*ekI(d,fa*.7));}
 }else if(v==1){ // manto de arminho nos ombros, veludo adamascado, colar real com medalhão
  float da=ekDam(q,per?.095:.082,fa);k.c*=1.+.46*da;ekM(k,O,.4,cor?0.:m1);if(m1<.5&&per)k.c*=.95;
  float y0=.640+.016*abs(cos(p.x*3.1416/.062))-(fre?.0:.02);float d=cor?y0-T:bra?(t1-.33-.03*abs(cos(p.z*42.)))*.22:1.;float e=per?0.:ekI(d,fa*.8);vec2 qa=cor?vec2(p.x,T):vec2(p.z*1.1+ax*.3,-t1*.30);ekM(k,vec4(vec3(.80,.77,.70),0.),.85,e);k.c*=1.-e*.16*ekNo(qa*vec2(380.,140.));ekM(k,vec4(.010,.008,.012,0.),.8,e*ekArm(qa,.046,fa));
  if(!per){ekM(k,P,.36,ekF(d,-.0015,.006,fa*.8));ekM(k,O,.4,ekF(d,.011,.0135,fa*.8));}
  if(cor&&fre){float hy=.585-.0*ax;float cur=T-(.560+2.4*ax*ax);vec2 j=vec2((fract(ax/.0165)-.5)*.0165,cur*.8);if(T<.70){ekM(k,P,.28,ekI(length(j)-.0062,fa*.7)*ekTronco*step(.016,ax));}
   vec2 c=vec2(p.x,T-.528);float r=length(c);ekM(k,P,.28,ekI(r-.040,fa*.7));ekM(k,vec4(A.rgb*.30,0.),.5,ekI(r-.0345,fa*.7));ekM(k,P,.25,ekI(ekCor(c/.0235)*.0235,fa*.7));ekM(k,vec4(.93,.90,.82,0.),.3,ekI(abs(r-.0373)-.0013,fa)*step(.5,fract(atan(c.x,c.y)*3.82)));}
  if(bra){float e2=ekI(.76-t2,f2);vec2 qb=vec2(atan(ax-.25,p.y-.52)*.045,t2*.30);ekM(k,vec4(vec3(.80,.77,.70),0.),.85,e2);ekM(k,vec4(.010,.008,.012,0.),.8,e2*ekArm(qb,.036,fa*1.4));ekM(k,P,.36,ekF(t2,.725,.765,f2));}
  if(per){float z=p.z;float e2=ekI(.435-z,w.z);ekM(k,vec4(vec3(.80,.77,.70),0.),.85,e2);ekM(k,vec4(.010,.008,.012,0.),.8,e2*ekArm(vec2(ax+p.y,z),.044,fa));ekM(k,P,.36,ekF(z,.425,.435,w.z));}
  ekM(k,O,.3,cin);if(cor&&fre)ekM(k,vec4(A.rgb*.3,0.),.5,cin*ekF(abs(T-.390),.010,.0125,fT));
 }else{ // ouro derretido que desce dos ombros sobre tecido em brasa
  float d=cor?ekPin(p.x+3.,(.645-T),.056,fre?.15:.12):bra?ekPin(atan(ax-.25,p.y-.54)*.07+2.,(t1-.42)*.24,.036,.12):1.;float cal=cor?smoothstep(.66,.42,T):bra?smoothstep(.2,.9,max(t1*.4,t2)):smoothstep(.0,.52,p.z);
  float m=k.m;ekBrasa(k,q,per?.080:.066,.16+.68*cal,fa);k.r=.8;k.m=0.;ekLuz*=.8;ekLuz+=vec3(1.,.2,.01)*exp(-max(d,0.)*150.)*.07*(per?0.:1.);float o=per?0.:ekI(d,fa*.7);ekOuro(k,B.rgb,X.rgb,d,q*1.3+2.,o);k.r=mix(k.r,.34,o);k.m=mix(k.m,.62,o);
  ekM(k,O,.4,m1*(per?1.:0.));ekLuz*=1.-m1*(per?1.:0.);
  ekM(k,O,.28,cin);ekLuz*=1.-cin;if(cor&&fre){float c2=ekCor(vec2(p.x/.052,(T-.505)/.052))*.052;ekM(k,vec4(.010,.008,.008,0.),.7,ekI(c2-.016,fa*.7)*.9);ekLuz*=1.-ekI(c2-.016,fa*.7)*.95;ekM(k,O,.3,ekI(c2,fa*.7));ekLuz+=vec3(1.,.2,.012)*ekF(c2,.0025,.0065,fa*.7)*1.3;}
  if(cor&&fre){float c=ekCor(vec2(p.x/.021,(T-.390)/.021))*.021;ekM(k,vec4(.01,.01,.01,0.),.5,cin*ekI(ax-.030,w.x));ekLuz+=vec3(1.,.24,.015)*cin*ekI(c,fa*.7)*1.6;}}
 k.c=mix(k.c,X.rgb*.75,m2*(v==2?.5:.8));if(v==2)ekLuz*=1.-m2*.7;k.m*=1.-m2*.5;
}
EK ekDono(int mt,vec3 p,vec3 w,int v,vec3 ms,vec4 A,vec4 B,vec4 X,vec4 L,vec4 q){EK k=EK(A.rgb,A.a,q.x,q.y);float f=w.x+w.y+w.z;
 if(mt==0)ekCarD(k,p,w,v,A,B,X,L);
 else if(mt==1){k=EK(X.rgb,X.a,.16,1.);if(v==2)k=EK(L.rgb,.4,.3,1.);}
 else if(mt==5){vec4 t=ekT(6,v+10);k=EK(t.rgb,t.a,.20,.6);}
 else if(mt==4){vec4 t=ekT(7,v+10);k=EK(t.rgb,t.a,.28,.6);}
 else if(mt==9){k=EK(A.rgb*.9,0.,.82,0.);ekMacD(k,p,w,v,ms,A,B,X,L);}
 else if(mt==10){vec4 g=ekT(5,v+10);k=EK(g.rgb,0.,.7,0.);vec4 O=vec4((v==1?X.rgb:B.rgb)*.95,.6);float pu=p.z-.030;
  if(v==0){ekM(k,O,.38,ekI(pu+.012*(1.-ekZig(p.x+p.y,.03)),f));ekM(k,O,.4,ekF(p.z,.062,.066,w.z)+ekF(p.z,.070,.080,w.z)+ekF(p.z,.084,.088,w.z));}
  else if(v==1){ekM(k,O,.38,ekI(pu,f)+ekF(pu,.006,.0085,f));ekM(k,vec4(ekT(0,11).rgb,0.),.7,ekF(p.z,.060,.090,w.z));ekM(k,O,.38,ekF(p.z,.0585,.0615,w.z)+ekF(p.z,.0885,.0915,w.z));}
  else{ekBrasa(k,vec2(p.x+p.y*.5,p.z),.024,.55,f);k.r=.7;ekLuz*=.7;float d=ekPin(p.x+p.y+1.,pu,.020,.045);ekOuro(k,B.rgb,X.rgb,d*1.5,p.xz*4.,ekI(d,f));k.r=max(k.r,.3);}}
 else if(mt==11){k=EK(L.rgb,0.,.45,.3);vec4 O=vec4((v==1?X.rgb:B.rgb)*.9,.65);if(v==1)k.c=vec3(.72,.69,.64);ekM(k,O,.38,ekF(p.y,.17,.188,w.y)+ekF(p.y,.198,.203,w.y));if(v==2){ekBrasa(k,p.xz+p.y,.040,.7,f);ekM(k,O,.38,ekF(p.y,.17,.188,w.y));}}
 else if(mt==12)k=EK((v==1?X.rgb:B.rgb)*.7,.3,.6,0.);
 else if(mt==17){k.r=q.x;k.v=1.;ekCapD(k,(p-vec3(0.,.7431,-.366))/1.12,w/1.12,v,A,B,X,L);}
 else if(mt==18){vec4 t=ekT(4,v+10);float y=(p.y-.7431)/1.12;k=EK(t.rgb*(.55+.9*smoothstep(.10,.18,y)),max(t.a,.55),q.w+.03,.6);if(v==1)k.c=mix(vec3(.42,.02,.20),k.c,smoothstep(.095,.165,y));if(v==2){float g=smoothstep(.17,.075,y);k.c=mix(vec3(.05,.012,.006),vec3(1.,.20,.012),g);k.m=.6;ekLuz+=mix(vec3(.10,.008,0.),vec3(1.,.26,.02),g*g)*(.25+.9*g);}ekM(k,vec4((v==2?L.rgb:X.rgb),v==2?.2:.8),.2,ekI(.1755-y,w.y));}
 else if(mt==20){float an=atan(p.x,p.z+.377),t=p.y-.957;k=EK(B.rgb,.85,.17,.6);if(v==1)k.c=X.rgb;k.m=.72;
  if(v==0){float i=fract(an/.7854+.5)-.5;ekM(k,vec4(L.rgb,.1),.12,ekF(t,.0055,.0185,w.y));vec2 j=vec2(i*.7854*.133,t-.012);ekM(k,X,.08,ekI(abs(j.x)*.6+abs(j.y)-.0062,f*.7));vec2 j2=vec2((abs(i)-.5)*.7854*.133,t-.012);ekM(k,X,.1,ekI(length(j2)-.0028,f*.7));k.c*=.72+.5*smoothstep(.02,.09,t);}
  else if(v==1){float i=fract(an/.7854+.5)-.5;vec2 j=vec2(i*.7854*.133,t-.012);float d=length(j*vec2(.8,1.))-.0068;ekM(k,vec4(floor(mod(an/.7854+.5,2.))<.5?vec3(.55,.004,.02):vec3(.02,.05,.42),.35),.05,ekI(d,f*.7));vec2 j2=vec2((abs(fract(an/.19635+.5)-.5)-.5)*.19635*.133,t-.012);ekM(k,vec4(.9,.87,.80,0.),.2,ekI(length(j2)-.0030,f*.7)*ekF(t,-.01,.022,w.y));}
  else{float g=smoothstep(.018,.10,t);float n=ekNo(vec2(an*9.,t*60.));k.c=mix(k.c,vec3(1.,.30,.03),g*.9);k.m=mix(.85,.2,g);ekLuz+=mix(vec3(1.,.10,.003),vec3(1.,.55,.12),g)*g*(1.0+.7*n);vec2 j=vec2((fract(an/.3927+.5)-.5)*.3927*.133,t-.012);float d=length(j)-.0052;ekM(k,vec4(.2,.02,.0,.2),.1,ekI(d,f*.7));ekLuz+=vec3(1.,.22,.01)*ekI(d,f*.7)*1.5;}}
 else if(mt==21){if(v==0)k=EK(X.rgb,.8,.10,1.);else if(v==1)k=EK(vec3(.92,.89,.82),.0,.16,1.);else{k=EK(vec3(1.,.4,.05),0.,.3,0.);ekLuz+=vec3(1.,.50,.10)*1.6;}}
 return k;}
// material e adesivos num passo só. Devolve cor linear, metal, aspereza e verniz (0 a 1)
EK ekPinta(int mt,vec3 p,int e,vec3 costura){vec3 w=fwidth(p)+1e-6,dx=dFdx(p),dy=dFdy(p);vec4 A=ekT(0,e),B=ekT(1,e),X=ekT(2,e),L=ekT(3,e),q=ekT(8,e);EK k=EK(A.rgb,A.a,q.x,q.y);vec2 u=vec2(-1.),ex=vec2(0.),ey=vec2(0.);vec4 r=vec4(0.);float ax=abs(p.x),luzA=1.;
 ekLuz=vec3(0.);
 if(e>9)k=ekDono(mt,p,w,e-10,costura,A,B,X,L,q);
 else if(mt==0)ekCar(k,p,w,e,A,B,X,L,q);
 else if(mt==1){k=EK(e<2?A.rgb:B.rgb,B.a,q.x,q.y);}
 else if(mt==5){vec4 t=ekT(6,e);k=EK(t.rgb,t.a,.36-.012*float(e),0.);}
 else if(mt==4){vec4 t=ekT(7,e);k=EK(t.rgb,t.a,e==6?.4:.36,e>5?.5:0.);}
 else if(mt==9){k=EK(A.rgb*(e==0?.95:e==9?.95:.86),0.,.82,0.);ekSuit(k,p,w,e,costura,A,B,X,L,q);}
 if(mt==9){
  float sg=p.x>0.?1.:-1.;
  if(p.z<(e>9?-.40:-.36)&&ax<.15&&p.y>.66){u=vec2((.15-p.x)/.3,((e>9?.724:.737)-p.y)/.066);ex=vec2(-dx.x/.3,-dx.y/.066);ey=vec2(-dy.x/.3,-dy.y/.066);r=${lad(LAD.no)};}
  else if(ax>.215&&p.z<-.215&&e>=1){vec2 s=vec2(.055,.050);u=vec2(.5-sg*(p.z+.300)/s.x,.5-(p.y-.628)/s.y);ex=vec2(-sg*dx.z/s.x,-dx.y/s.y);ey=vec2(-sg*dy.z/s.x,-dy.y/s.y);r=${lad(LAD.em)};}
  else if(ax>.225&&p.z>-.17&&p.z<.02&&e>=6){vec2 s=vec2(.128,.040);float a=p.z+.080,b=p.y-.540;u=vec2(.5-sg*(a*.944+b*.330)/s.x,.5-(b*.944-a*.330)/s.y);
   ex=vec2(-sg*(dx.z*.944+dx.y*.330)/s.x,-(dx.y*.944-dx.z*.330)/s.y);ey=vec2(-sg*(dy.z*.944+dy.y*.330)/s.x,-(dy.y*.944-dy.z*.330)/s.y);r=${lad(LAD.ma)};}
  else if(e<10&&ax<.2&&p.z>-.335&&p.z<-.10&&p.y>.42){float T=p.y*.857-p.z*.515,dTx=dx.y*.857-dx.z*.515,dTy=dy.y*.857-dy.z*.515;vec2 s,o;
   if(e>=5&&T>.61){s=vec2(.170,.049);o=vec2(0.,.668);r=${lad(LAD.pe)};}else if(e>=1&&e<5){s=vec2(.050,.045);o=vec2(.085,.655);r=${lad(LAD.em)};}else if(e>=5&&p.x>.0&&T>.5){s=vec2(.050,.045);o=vec2(.085,.555);r=${lad(LAD.em)};}else{s=vec2(.15,.036);o=vec2(e>=7?0.:9.,.47);r=${lad(LAD.ca)};}
   u=vec2((p.x-o.x)/s.x+.5,.5-(T-o.y)/s.y);ex=vec2(dx.x/s.x,-dTx/s.y);ey=vec2(dy.x/s.x,-dTy/s.y);}
  else if(e>=8&&p.z>.03&&p.z<.27&&p.y>.33&&p.y<.50){vec2 s=vec2(.20,.054);float v=ax-(.125+.12*(p.z-.05)),dvx=(sg*dx.x-.12*dx.z),dvy=(sg*dy.x-.12*dy.z);u=vec2(.5-sg*(p.z-.15)/s.x,.5-v/s.y);ex=vec2(-sg*dx.z/s.x,-dvx/s.y);ey=vec2(-sg*dy.z/s.x,-dvy/s.y);r=${lad(LAD.pe)};}}
 else if(e<10&&mt==10){vec4 g=ekT(5,e);k=EK(g.rgb,0.,.7,0.);float f=w.z,pu=p.z-.022;bool c2=e==4||e==5||e==6;if(e==6)k.c*=1.-.2*(ekFac(p.xz,.022,w.x+w.z)*.5+.5);if(e==8)ekCarbono(k,g.rgb,p.xz,(w.x+w.z)*.6,1.);
  if(e>=1)ekM(k,vec4((c2?A.rgb:e==1?A.rgb:e==2?A.rgb:e==3?A.rgb:e==9?B.rgb:A.rgb)*.9,e==9?.55:0.),e==9?.45:.7,ekI(pu,f));if(e>=3)ekM(k,vec4(X.rgb*.9,X.a*.6),.42,ekF(pu,0.,.006,f));if(e>=7)ekM(k,vec4(e==9?X.rgb:B.rgb,0.),.6,ekF(pu,.012,.017,f));if(e>=2)ekM(k,vec4((e==5?B.rgb:e==9?B.rgb:A.rgb)*.9,e==9?.5:0.),.6,ekF(p.z,.066,.079,f));}
 else if(e<10&&mt==11){k=EK(e<4?vec3(.013):e<7?B.rgb*.8:L.rgb,0.,.5,0.);if(e>=1)ekM(k,vec4((e<4?A.rgb:X.rgb)*.85,e<4?0.:X.a*.6),.45,ekF(p.y,.20,.216,w.y));}
 else if(e<10&&mt==12){k=EK(e<3?vec3(.012):e<7?L.rgb*.8:X.rgb*.7,0.,.85,0.);}
 else if(e<10&&mt==17){vec3 c=vec3(0.,.7431,-.366);k=EK(A.rgb*(e==0?.40:1.),e==0?.1:min(A.a*1.35,.85),q.x*.8,e==0?.25:1.);ekCap(k,(p-c)/1.12,w/1.12,e,B,X,L,q);
  }
 if(mt==17){if(e>=7&&ax>.05&&p.z<-.33&&p.y>.86){float sg=p.x>0.?1.:-1.;u=vec2(.5-sg*(p.z+.425)/.066,.5-(p.y-.925)/.060);ex=vec2(-sg*dx.z/.066,-dx.y/.060);ey=vec2(-sg*dy.z/.066,-dy.y/.060);r=${lad(LAD.em)};}}
 else if(e<10&&mt==18){vec4 t=ekT(4,e);float y=(p.y-.7431)/1.12;k=EK(t.rgb*(.55+.9*smoothstep(.10,.18,y)),max(t.a,.55),q.w+.03,.6);ekM(k,e<1?vec4(k.c,k.m):e>=7?L:e==3||e==2?L:B,.35,(e<2?0.:1.)*ekI(.172-y,w.y));}
#ifdef EK_AD
 if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 t=EK_AD(r.xy+u*r.zw,ex*r.zw,ey*r.zw);k.c=mix(k.c,t.rgb*(mt==9?.92:1.),t.a);k.m*=1.-t.a;ekLuz*=1.-t.a;}
#endif
 return k;}
`;
window.ELOKIT={v:1,materiais:[0,1,4,5,9,10,11,12,17,18],elos,DONO,donos,dono,coroa,coroinha,tabela:{dados:TB,w:NC,h:NL},GLSL,FW,FH,LAD,folha,emblema,uvAdesivos,placa,cabe,claro};
})();
