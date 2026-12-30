// m_qual.js — escolha inicial do nível de qualidade. Carregar LOGO DEPOIS do script principal (antes dos outros módulos),
// para que todos já leiam o PK.qual.n certo. (Quem segura o desenho enquanto os módulos carregam é o núcleo, em PK.carga.)
// Também publica PK.render = {celular, memoria()} já aqui, no começo da carga, para os outros módulos lerem ao montar.
// Na URL: `cel` (ex.: #parado,cel) força o caminho de celular mesmo com GPU por software.
// Na URL: #q0 … #q3 força um nível (ex.: index.html#parado,q3). Com #parado o padrão é 2 (Alta), sem governador.
(function(){'use strict';
const PK=window.PK;if(!PK||!PK.qual||PK.qual.info)return;
const Q=PK.qual,R=PK.R,CH='kart.qualidade',h=location.hash;
// contexto perdido: o navegador devolve null nos registros de erro e o three chama .trim() neles (era o erro `reading 'trim'` do revisor)
{const g=R.getContext();for(const n of['getProgramInfoLog','getShaderInfoLog','getShaderSource']){const v=g[n];if(v)g[n]=function(x){return v.call(g,x)||''}}}
let nome='';try{const gl=R.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');nome=String(gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER)||'')}catch(e){}
const toque=(navigator.maxTouchPoints||0)>0&&matchMedia('(pointer:coarse)').matches,nuc=navigator.hardwareConcurrency||4,mem=navigator.deviceMemory||(toque?4:8);
const CEL=/(?:^|[#,&])cel(?:$|[,&])/.test(h)||toque||!!(navigator.userAgentData&&navigator.userAgentData.mobile)||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
// ---------- medidor de memória da placa (só com #parado, cel ou mem no endereço: no uso normal nada é interceptado) ----------
// Conta pelos próprios comandos de alocação (texStorage, texImage, renderbufferStorage) e libera nos delete: é o que a página pediu à placa.
const MEM=new Map(),medindo=/parado|mem/.test(h)||/(?:^|[#,&])cel(?:$|[,&])/.test(h);
if(medindo){const g=R.getContext(),bpp=f=>({0x8229:1,0x822B:2,0x822D:2,0x822F:4,0x881A:8,0x8814:16,0x8058:4,0x8C43:4,0x8051:3,0x8C41:3,0x8D62:2,0x81A5:2,0x81A6:4,0x8CAC:4,0x88F0:4,0x8CAD:8,0x8C3A:4,0x1908:4,0x1907:3,0x1903:1,0x1902:4,0x84F9:4}[f]||4),
  LIG={0x0DE1:0x8069,0x8513:0x8514,0x806F:0x806A,0x8C1A:0x8C1D},alvoT=t=>t>=0x8515&&t<=0x851A?0x8513:t,atual=t=>g.getParameter(LIG[alvoT(t)]),poe=(o,b,i)=>{if(o)MEM.set(o,{mb:b/1048576,...i})};
 const emb=(n,f)=>{const v=g[n];if(v)g[n]=function(){const r=v.apply(g,arguments);try{f(arguments)}catch(e){}return r}};
 const pilha=(w,h2,d,n)=>{let s=0;for(let i=0;i<n;i++)s+=Math.max(1,w>>i)*Math.max(1,h2>>i)*d;return s};
 emb('texStorage2D',a=>poe(atual(a[0]),pilha(a[3],a[4],a[0]===0x8513?6:1,a[1])*bpp(a[2]),{l:a[3],a:a[4],tipo:a[0]===0x8513?'cubo':'textura',mip:a[1]}));
 emb('texStorage3D',a=>poe(atual(a[0]),pilha(a[3],a[4],a[5],a[1])*bpp(a[2]),{l:a[3],a:a[4],tipo:'pilha'+a[5],mip:a[1]}));
 // texImage2D com medidas (alvos de render) ou com imagem
 emb('texImage2D',a=>{if(a[1]!==0&&MEM.has(atual(a[0])))return;const m=a.length>6,q=a[5],w=m?a[3]:q.width,k=m?a[4]:q.height;if(a[1]===0)poe(atual(a[0]),w*k*bpp(a[2])*(a[0]>=0x8515&&a[0]<=0x851A?6:1),{l:w,a:k,tipo:m?'alvo':'textura',mip:1})});
 emb('generateMipmap',a=>{const i=MEM.get(atual(a[0]));if(i&&i.mip===1){i.mb*=1.333;i.mip=9}});
 emb('renderbufferStorage',a=>poe(g.getParameter(0x8CA7),a[2]*a[3]*bpp(a[1]),{l:a[2],a:a[3],tipo:'buffer',mip:1}));
 emb('renderbufferStorageMultisample',a=>poe(g.getParameter(0x8CA7),a[3]*a[4]*bpp(a[2])*Math.max(1,a[1]),{l:a[3],a:a[4],tipo:'msaa'+a[1],mip:1}));
 R.domElement.addEventListener('webglcontextlost',()=>MEM.clear());
 emb('deleteTexture',a=>MEM.delete(a[0]));emb('deleteRenderbuffer',a=>MEM.delete(a[0]))}
// {total, texturas, alvos, tela} em MB. total = texturas + alvos (o que a meta do BRIEF4 conta); tela = o próprio canvas (com antialias e profundidade), à parte.
// memoria(true) acrescenta `maiores`: as 25 maiores, com o nome da textura quando dá para achar na cena.
const memoria=lista=>{const o={total:0,texturas:0,alvos:0,tela:0,n:MEM.size,medido:medindo},c=R.domElement,T=PK.T3,nome=new Map();
 if(lista){const vis=t=>{if(t&&t.isTexture){const w=R.properties.get(t).__webglTexture;if(w)nome.set(w,(t.name||'')+(nome.get(w)||''))}};
  PK.S.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){const em=k=>t=>{if(t&&t.isTexture){const w=R.properties.get(t).__webglTexture;if(w&&!nome.has(w))nome.set(w,(t.name||k)+' de '+(o.name||m.name||m.type))}};for(const k in m)em(k)(m[k]);const u=R.properties.get(m).uniforms;if(u)for(const k in u)em(k)(u[k]&&u[k].value)}})}
 const L=[];for(const[t,i]of MEM){o[i.tipo==='textura'||/^pilha/.test(i.tipo)?'texturas':'alvos']+=i.mb;if(lista)L.push({mb:+i.mb.toFixed(2),t:i.l+'x'+i.a+' '+i.tipo+(i.mip>1?' mip':''),nome:nome.get(t)||''})}
 o.total=o.texturas+o.alvos;o.tela=c.width*c.height*4*(R.getContextAttributes&&R.getContextAttributes().antialias||R.getContext().getContextAttributes()?.antialias?9:3)/1048576;for(const k of['total','texturas','alvos','tela'])o[k]=+o[k].toFixed(1);
 if(lista)o.maiores=L.sort((a,b)=>b.mb-a.mb).slice(0,25);return o};
PK.render={celular:CEL,memoria};PK.celular=CEL;
// perguntar à placa se cada programa compilou obriga a esperar por ele; no celular isso só fica ligado no laboratório (#parado)
if(CEL&&!/parado/.test(h))R.debug.checkShaderErrors=false;
// [nível inicial, teto do automático]
const estima=()=>{const g=nome;
 if(/swiftshader|llvmpipe|software|basic render/i.test(g))return[0,1];
 if(toque){const a=/adreno\D*(\d{3})/i.exec(g);if(a)return +a[1]>=730?[1,2]:+a[1]>=640?[1,1]:[0,1];
  if(/apple/i.test(g))return[1,2];if(/immortalis|mali-g(7[1-9]|6[15]\d|7\d\d)|xclipse/i.test(g))return[1,2];return mem<=3||nuc<=4?[0,1]:[1,1]}
 if(/RTX|Radeon(\(TM\))? RX [5-9]\d{3}|Apple M\d+ (Pro|Max|Ultra)|Arc\(TM\) [AB]\d/i.test(g))return[3,3];
 if(/GTX|GeForce|Quadro|Radeon (RX|Pro)/i.test(g))return[2,3];
 if(/Apple M\d/i.test(g))return[2,3];
 if(/Intel|UHD|Iris|Vega|Radeon\(TM\) Graphics/i.test(g))return nuc>=8&&mem>=8?[2,2]:[1,2];
 return nuc>=8?[2,3]:[1,2]};
let sv=null;try{sv=localStorage.getItem(CH)}catch(e){}
const est=estima(),hq=/(?:^|[#,&])q([0-3])\b/.exec(h),parado=h.includes('parado');
Q.info={gpu:nome,toque,nucleos:nuc,memoria:mem,inicial:est[0],teto:est[1],parado,celular:CEL};
Q.auto=!(hq||parado||/^[0-3]$/.test(sv||''));
const n=hq?+hq[1]:parado?2:Q.auto?est[0]:+sv;
Q.guarda=()=>{try{localStorage.setItem(CH,Q.auto?'auto':String(Q.n))}catch(e){}};
Q.set(n);
})();
