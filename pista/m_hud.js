// Interface da pista 3D (rodada 6). Pista em tela cheia com duas camadas: grafismo "no ar" (só leitura) e doca de 5 botões que aparece ao toque.
// Peles do grafismo: A Transmissão (padrão), B Cabine, C Faixa: classe hud-a|hud-b|hud-c no <html>. Doca, folhas, sequências e estados são os mesmos nas três.
// Regras de custo: texto só no gancho PK.HOOK.dom (10 vezes por segundo, no máximo) ou em resposta a toque; nenhuma leitura de leiaute por quadro
// (só em toque e em mudança de tamanho); animação só em transform e opacity. Carregar por último.
// Passeio de primeira vez (PAS) e folha "Ajuda": os textos ficam juntos, na seção "passeio e ajuda". Piloto não tem número: todo número mostrado é o do kart.
(()=>{'use strict';
const D=document,H=D.documentElement,W=window;if(W.HUD)return;
const PK=W.PK;
const SV=(d,c)=>`<svg class="ic${c?' '+c:''}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I={play:SV('<path d="M7 4.5v15l12.5-7.5z"/>','ch'),pausa:SV('<path d="M6 4.5h4.4v15H6zM13.6 4.5H18v15h-4.4z"/>','ch'),
 dir:SV('<path d="M3.5 10h17v9.500h-17z"/><path d="M3.500 10L5 5.500l15.300 2.300.200 2.200M9 6.200l1.500 3.600M14 7l1.500 2.900"/>'),
 cam:SV('<rect x="2.500" y="7" width="12.500" height="10" rx="1"/><path d="M15 10.500l6.500-3v9l-6.500-3z"/>'),
 mais:SV('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.600"/><circle cx="8" cy="17" r="2.600"/>'),
 pil:SV('<path d="M4 6.500h2M4 12h2M4 17.500h2M9.500 6.500H20M9.500 12H20M9.500 17.500H20"/>'),
 ant:SV('<path d="M6 5v14"/><path d="M19 5.500L9.500 12l9.500 6.500z" fill="currentColor"/>'),prox:SV('<path d="M18 5v14"/><path d="M5 5.500l9.500 6.500L5 18.500z" fill="currentColor"/>'),
 seta:SV('<path d="M9 5l7 7-7 7"/>'),volta:SV('<path d="M15 5l-7 7 7 7"/>'),pil2:SV('<circle cx="12" cy="8" r="3.600"/><path d="M5 20c.500-4 3.200-6 7-6s6.500 2 7 6"/>'),de_novo:SV('<path d="M4 12a8 8 0 1 0 2.600-5.900M4 4v5h5"/>'),
 sol:SV('<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>'),
 tarde:SV('<path d="M5 17a7 7 0 0 1 14 0M2.500 17h19M12 5v2.500M4.500 9.500l1.600 1.600M19.500 9.500l-1.600 1.600M7 21h10"/>'),lua:SV('<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>'),

 ajuda:SV('<circle cx="12" cy="12" r="9"/><path d="M9.300 9.300a2.800 2.800 0 1 1 4.200 2.500c-1 .600-1.500 1.100-1.500 2.200M12 16.900v.200"/>'),
 lista:SV('<path d="M3 5h18v14H3zM3 10h18M8 10v9"/>'),mapa:SV('<path d="M6 19c-3-2-3-6 0-8s1-6 5-6 4 4 7 5 4 7 0 9-9 2-12 0z"/><circle cx="16" cy="10" r="1.600" fill="currentColor"/>'),
 linha:SV('<path d="M2.500 15h19"/><path d="M8 5l3 3-3 3-3-3zM16.500 5l3 3-3 3-3-3z" fill="currentColor"/>'),fant:SV('<path d="M5 20V11a7 7 0 0 1 14 0v9l-2.300-2-2.400 2-2.300-2-2.300 2-2.400-2z"/><path d="M9.500 11v.500M14.500 11v.500"/>'),bandeira:SV('<path d="M5 21V4h14l-3 4.500 3 4.500H5"/>'),
 img:SV('<rect x="3" y="5" width="18" height="14"/><path d="M3 16l5-5 4 4 3-3 6 5"/><circle cx="15.500" cy="9" r="1.200"/>'),tela:SV('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'),selo:SV('<rect x="3" y="8" width="18" height="8"/><circle cx="7.500" cy="12" r="1.400" fill="currentColor"/><path d="M11 12h7"/>'),
 curva:SV('<path d="M6 21v-8a5 5 0 0 1 5-5h8M14 3l5 5-5 5"/>'),
 toque:SV('<path d="M9 11V5.500a1.500 1.500 0 0 1 3 0V11l5.500 1.200a2 2 0 0 1 1.500 2.300l-.800 4.500a2 2 0 0 1-2 1.700H11a3 3 0 0 1-2.400-1.200L5 15l1-1a1.500 1.500 0 0 1 2 0z"/>'),
 som:SV('<path d="M4 9.500v5h3.500L12 18.500V5.500L7.500 9.500z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'),
 tv:SV('<rect x="3" y="6" width="18" height="12"/><path d="M8 21h8M9 3l3 3 3-3"/>'),atras:SV('<path d="M7 15l1.500-5h7L17 15M5 15h14v4H5zM9 10V7h6v3"/>'),
 cabine:SV('<circle cx="12" cy="13" r="7.500"/><circle cx="12" cy="13" r="2"/><path d="M4.800 11.500L10 12.500M19.200 11.500L14 12.500M12 15v5.500"/>'),cima:SV('<path d="M12 3v10M8 9l4 4 4-4M4 17l8 4 8-4"/>'),
 livre:SV('<path d="M12 3v18M3 12h18M12 3l-2.500 2.500M12 3l2.500 2.500M12 21l-2.500-2.500M12 21l2.500-2.500M3 12l2.500-2.500M3 12l2.500 2.500M21 12l-2.500-2.500M21 12l-2.500 2.500"/>')};

// ================= formato da tela (vale também para as telas de estado, que funcionam sem o núcleo) =================
let FMT='emp',LW=0,LH=0;const aoMudarFmt=[];
function leiaute(){const w=innerWidth,h=innerHeight,c=H.classList,emp=w<h&&w<620,bx=!emp&&h<520;LW=w;LH=h;FMT=emp?'emp':bx?'bx':'pc';
 c.toggle('emp',emp);c.toggle('bx',bx);c.toggle('pc',!emp&&!bx);c.toggle('baixa',emp&&h<640);c.toggle('mini',emp&&h<560);c.toggle('estr',emp&&w<350);for(const f of aoMudarFmt)f()}
leiaute();addEventListener('resize',leiaute);

// ================= telas de estado em tela cheia: sem 3D e erro de carga =================
const DENTRO=parent!==W&&/(^|[#,&])embutida\b/.test(location.hash);
const sair=()=>{try{if(PK&&PK.api&&PK.api.sair)PK.api.sair();else parent.postMessage({tipo:'kart:sair'},location.protocol==='file:'?'*':location.origin)}catch(e){}};
const temGL=()=>{if(PK&&PK.R)return true;try{const c=D.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}};
let telaE=null;
function estado(k){if(telaE){telaE.remove();telaE=null}if(!k)return null;
 const T=k==='semgl'?['Sem 3D','Sem 3D neste aparelho','Este aparelho não conseguiu abrir o 3D agora. Fechar outros apps e abas costuma resolver.']
  :['Não abriu','A pista não carregou',(navigator.onLine===false?'A internet caiu no meio do caminho.':'Alguma parte da pista não chegou inteira.')+' Seus dados do campeonato estão a salvo.'];
 const e=D.createElement('div');e.className='cheio';e.setAttribute('role','alert');
 e.innerHTML=`<span class="alerta">${T[0]}</span><h1>${T[1]}</h1><p>${T[2]}</p><div class="bts2"><button type="button" data-a="de">${I.de_novo}Tentar de novo</button>${DENTRO?`<button type="button" data-a="vo">${I.volta}Voltar ao app</button>`:''}</div>`;
 const f=D.querySelector('#carga .cgf');if(f&&f.src)e.style.backgroundImage=`url("${f.src}")`;
 e.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.a==='de')location.reload();else sair()});
 D.body.appendChild(e);telaE=e;try{e.querySelector('button').focus({preventScroll:true})}catch(x){}return e}
// o carregador antigo escreve o erro dentro de #carga: troca pela tela de estado
{const cg=D.getElementById('carga');if(cg&&W.MutationObserver)new MutationObserver(()=>{if(!telaE&&cg.querySelector('button'))estado(temGL()?'erro':'semgl')}).observe(cg,{childList:true})}
if(!PK||!PK.HOOK){W.HUD={estado,avisa(){}};estado(temGL()?'erro':'semgl');return}

// ================= ferramentas =================
const q=(s,r=D)=>r.querySelector(s),qa=(s,r=D)=>[...r.querySelectorAll(s)],esc=PK.esc;
const el=(tag,cls,html,par)=>{const e=D.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;if(par)par.appendChild(e);return e};
const pt=(e,t)=>{if(e._t!==t){e._t=t;e.textContent=t}};                       // texto: só escreve se mudou (não lê a página)
const tg=(e,c,on)=>{on=!!on;const k='_c'+c;if(e[k]!==on){e[k]=on;e.classList.toggle(c,on)}}; // classe: idem
const ve=(e,on)=>tg(e,'x',!on);                                               // em cena ou fora de cena
const tf=(e,v)=>{if(e._f!==v){e._f=v;e.style.transform=v}};
const G={le:k=>{try{return localStorage.getItem('kart.'+k)}catch(e){return null}},poe:(k,v)=>{try{localStorage.setItem('kart.'+k,v)}catch(e){}}};
const calmo=matchMedia('(prefers-reduced-motion:reduce)'),agora=()=>performance.now();
const EMB=!!(PK.api&&PK.api.embutida),PARADO=location.hash.includes('parado'),FALSO=/(^|[#,&])falso\b/.test(location.hash);
const cl=(v,a,b)=>v<a?a:v>b?b:v,mmss=s=>{s=Math.max(0,s);return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')};
const dec1=x=>x.toFixed(1).replace('.',','),vz=n=>n+(n===1?' volta':' voltas');
const FORA='cubic-bezier(.16,.84,.24,1)';
const temDir=()=>!!(PK.dir&&PK.dir.pronto);
// em que parte do programa estamos: quem diz é o núcleo (PK.seq), com ou sem diretor
let SEQF=null;
const seq=()=>SEQF||(PK.mode!=='replay'?PK.mode:PK.seq||'corrida');
const dirOn=()=>PK.mode==='replay'&&temDir()&&!!PK.dir.ligado&&PK.dir.modo!=='manual';
const perto=()=>{if(dirOn()){const c=PK.dir.cam;if(c)return c==='tv'||c==='cola'||c==='cabine'||c==='linha'||c==='vencedor'}const c=PK.cam;return c==='tv'||c==='atras'||c==='cabine'};
const CAMS=[['tv','TV'],['atras','Na cola'],['cabine','Cabine'],['cima','De cima'],['livre','Livre']];
const heatD=()=>PK.HEAT[PK.heat]||PK.HEAT[0];
// nome curto: primeiro nome; se repete, com a inicial do sobrenome; acima de 12 letras, reticências
const CURTO=new Map();
const curto=n=>{let c=CURTO.get(n);if(c)return c;const p=x=>String(x).trim().split(/\s+/),a=p(n);c=a[0];
 if(PK.ks.some(k=>k.n!==n&&p(k.n)[0]===c)&&a.length>1){const u=a[a.length-1];c=/^[(\d]/.test(u)?n:c+' '+u[0].toUpperCase()+'.'}if(c.length>12)c=c.slice(0,11)+'…';CURTO.set(n,c);return c};
const numDe=(n,kart)=>{const v=kart!=null&&kart!==''?kart:PK.NUM&&PK.NUM[n];return v==null||v===''?'–':String(v)}; // número do KART (piloto não tem número)
const kartTx=(n,kart)=>{const v=numDe(n,kart);return v==='–'?'':'kart '+v};
const COR=new Map(),corDe=n=>{let c=COR.get(n);if(!c){const a=PK.cor(n)[0];c=`--c:${a};--ct:${PK.light(a)?'#000':'#fff'}`;COR.set(n,c)}return c};
const casco=e=>{const E=PK.ELOH&&PK.ELOH[e];if(!E)return'';return`<svg class="casco" viewBox="0 0 30 26" aria-hidden="true"><path d="M3 15C3 6 9 1.500 16 1.500c7.500 0 12 5 12 11.500 0 2-.300 3.500-.800 5L25 24H9c-4 0-6-3.500-6-9z" fill="${E[1][0]}" stroke="#fff" stroke-width="1.600"/>${E[2]?`<path d="M5 8.500C8 4 12 2.300 17 2.300" stroke="${E[2][0]}" stroke-width="2.600" fill="none"/>`:''}<path d="M15 10.500h12.700c.500 2.300.200 4.700-.500 6.500H17c-2 0-3-1.500-3-3.300 0-1.500.300-2.700 1-3.200z" fill="#14171c"/></svg>`};
const eloNome=e=>PK.ELOH&&PK.ELOH[e]?PK.ELOH[e][0]:'';
const kDe=n=>{const ks=PK.ks;for(let i=0;i<ks.length;i++)if(ks[i].n===n)return ks[i];return null};

// ================= peles =================
const PELES=['a','b','c'];  // as que estão prontas; o seletor "Proposta: escolha a versão" só aparece com mais de uma
const NOMEP={a:'Transmissão',b:'Cabine',c:'Faixa'};
let PELE='a';{const v=PK.opcao?PK.opcao('hud','a'):G.le('op.hud')||'a';if(PELES.includes(v))PELE=v}
const poePele=(v,quieto)=>{if(!PELES.includes(v))return;const mudou=v!==PELE;PELE=v;for(const p of'abc')H.classList.toggle('hud-'+p,p===v);if(!quieto){if(PK.setOpcao)PK.setOpcao('hud',v);else G.poe('op.hud',v)}if(mudou){varre();enquadra();SUJO=true;ctl()}};

// ================= montagem =================
H.classList.add('h6');if(EMB)H.classList.add('emb');
const R=el('div','carg');R.id='h6';
R.innerHTML=`<div class="ar">
<div class="te x"><div class="chip"><div class="cv"><small>VOLTA</small><b></b><i></i></div><div class="cb"><b></b><span></span></div></div><div class="prog"><i></i></div><div class="torre" role="list" aria-label="Ordem da corrida"></div><div class="rod">intervalo para o da frente</div></div>
<div class="td x"><button type="button" class="mapa" aria-label="Mini mapa. Toque num ponto para a câmera seguir aquele piloto."><svg aria-hidden="true"></svg><div class="lg"><span></span><b></b></div></button><div class="dirchip x"></div></div>
<div class="selo x"><div class="rw">Replay</div><div class="l">câmera lenta</div></div>
<div class="f-topo x"><div class="k">Fantasma · melhor volta</div><div class="f-duo"><div><span class="nu"></span><span class="nm"></span><span class="tp"></span></div><div class="gh"><span class="nu"></span><span class="nm"></span><span class="tp"></span></div></div></div>
<div class="f-delta x"><div class="n"></div><small></small><div class="gr"><svg viewBox="0 0 300 34" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30L300 4" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2" stroke-dasharray="3 4"/><path class="pf" d="M0 30L300 4" fill="none" stroke="#ffd500" stroke-width="3"/></svg></div><em>diferença estimada ao longo da volta</em></div>
<div class="bl"><div class="evt x" aria-live="polite"><div class="k"></div><div class="t"></div></div><button type="button" class="l3 x" aria-label="Piloto seguido. Toque para ver todos os pilotos."><div class="pl"></div><div class="tx"><div class="no"></div><div class="sub"></div></div></button></div>
<div class="semaf x" role="img"><i></i><i></i><i></i><i></i><i></i></div>
<div class="largou x" aria-hidden="true"><b>Largou!</b></div>
<div class="salto x" aria-hidden="true"></div>
</div>
<div class="seq">
<div class="sombra-b x"></div>
<div class="titulo x"><span class="et"></span><h1></h1><p></p></div>
<div class="grade x"><h2>Grid de largada<small></small></h2><div class="g"></div></div>
<div class="conf"></div>
<div class="venc x"><div class="fx"><div class="k"><i class="xad"></i><span>Vencedor</span></div></div><div class="nome"><div class="pl"></div><h1></h1><p></p></div></div>
<div class="res x" role="region" aria-label="Resultado"><div class="cab"><div class="k">Resultado</div><div class="t"><b></b><span></span></div></div><div class="cb"><span></span><span class="ck">kart</span><span></span><span>voltas</span><span>melhor</span></div><div class="l pai"></div></div>
<div class="pis x"><div class="titulo"><span class="et">Pista · passeio</span><h1>Kartódromo de<br>Várzea Grande</h1><p></p></div></div>
<div class="acoes x"></div>
<div class="pulo x"></div>
</div>
<div class="tira t-cam x" role="group" aria-label="Câmera"></div><div class="tira t-rit x" role="group" aria-label="Ritmo"></div>
<div class="doca x"></div>
<div class="veu x"></div><div class="folha x" role="dialog" aria-modal="true" tabindex="-1"></div>
<div class="pfoco x" aria-hidden="true"></div><div class="pass x" role="region" aria-label="Passeio pela pista"></div>
<div class="aviso x" role="status"></div>
<div class="perdido x" role="status"><div><b>Retomando o 3D…</b> um instante</div></div>
<div class="varre" aria-hidden="true"><i class="v1"></i><i class="v2"></i><i class="v3"></i></div>`;
D.body.appendChild(R);
for(const e of qa('.x',R))e._cx=true;
const E={ar:q('.ar',R),tl:q('.te',R),cv:q('.chip .cv',R),cvB:q('.chip .cv b',R),cvI:q('.chip .cv i',R),cbB:q('.chip .cb b',R),cbS:q('.chip .cb span',R),prog:q('.prog i',R),progW:q('.prog',R),torre:q('.torre',R),rod:q('.rod',R),
 tr:q('.td',R),mapa:q('.mapa',R),svg:q('.mapa svg',R),lgC:q('.mapa .lg span',R),lgV:q('.mapa .lg b',R),dirchip:q('.dirchip',R),selo:q('.selo',R),seloR:q('.selo .rw',R),
 fT:q('.f-topo',R),fD:q('.f-delta',R),bl:q('.bl',R),evt:q('.evt',R),evK:q('.evt .k',R),evT:q('.evt .t',R),l3:q('.l3',R),l3n:q('.l3 .pl',R),l3o:q('.l3 .no',R),l3s:q('.l3 .sub',R),
 semaf:q('.semaf',R),largou:q('.largou',R),salto:q('.salto',R),sombra:q('.sombra-b',R),titulo:q('.seq>.titulo',R),grade:q('.grade',R),conf:q('.conf',R),venc:q('.venc',R),res:q('.res',R),resL:q('.res .l',R),pis:q('.pis',R),
 acoes:q('.acoes',R),pulo:q('.pulo',R),tCam:q('.t-cam',R),tRit:q('.t-rit',R),doca:q('.doca',R),veu:q('.veu',R),folha:q('.folha',R),aviso:q('.aviso',R),foco:q('.pfoco',R),pass:q('.pass',R),perdido:q('.perdido',R),varre:q('.varre',R)};
// ---------- pele B (Cabine): painel de um piloto; pele C (Faixa): uma faixa no topo com a ordem em páginas ----------
const PB=el('div','pb x',`<div class="b-som"></div><div class="b-pos"><span class="g"></span><span class="o">º</span><span class="de"></span></div><div class="b-nome"><b></b><span></span></div><div class="b-dir dirchip"></div>
<div class="b-volta"><small>VOLTA</small><b><span></span><i></i></b><div class="bar"><i></i></div></div>
<div class="b-rel"><div class="fr"><span class="p"></span><span class="nm"></span><span class="gp"></span></div><div class="eu"><span class="p"></span><span class="nm"></span><span class="gp"></span></div><div class="tr"><span class="p"></span><span class="nm"></span><span class="gp"></span></div></div>
<div class="pbb"><div class="b-cv">${I.curva}<span></span></div><div class="b-vel"><svg viewBox="0 0 128 108" aria-hidden="true"><path d="M16 96A56 56 0 1 1 112 96" fill="none" stroke="#000" stroke-opacity=".78" stroke-width="13"/><path d="M16 96A56 56 0 1 1 112 96" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="7"/><path class="arc" d="M16 96A56 56 0 1 1 112 96" fill="none" stroke="#ffd500" stroke-width="7" pathLength="100" stroke-dasharray="0 100"/></svg><div class="v"></div><div class="u">≈ KM/H</div></div><div class="b-delta"><small></small><b></b></div></div>`);
PB._cx=true;E.ar.insertBefore(PB,E.ar.firstChild);
const PF=el('div','fxa x',`<div class="c-som"></div><div class="c-fx"><div class="v"><small>VOLTA</small><b></b></div><div class="rol" role="list" aria-label="Ordem da corrida"></div></div><div class="c-pg"><i></i></div>`);
PF._cx=true;E.ar.insertBefore(PF,E.ar.firstChild);
const B={pos:q('.b-pos .g',PB),de:q('.b-pos .de',PB),num:q('.b-nome b',PB),nome:q('.b-nome span',PB),dir:q('.b-dir',PB),vol:q('.b-volta b span',PB),volI:q('.b-volta b i',PB),bar:q('.b-volta .bar i',PB),
 fr:q('.b-rel .fr',PB),eu:q('.b-rel .eu',PB),tr:q('.b-rel .tr',PB),cv:q('.b-cv span',PB),cvW:q('.b-cv',PB),v:q('.b-vel .v',PB),arc:q('.b-vel .arc',PB),delta:q('.b-delta',PB),dS:q('.b-delta small',PB),dB:q('.b-delta b',PB)};
const FA={vB:q('.c-fx .v b',PF),rol:q('.rol',PF),pg:q('.c-pg i',PF),its:[],n:0,p:-1};
{const v=PK.$('volta');if(v)v.innerHTML=SV('<path d="M15 5l-7 7 7 7"/>')+'<span class="so">Voltar ao app</span>'}

// ---------- vinheta de corte, aviso curto ----------
function varre(xadrez){if(calmo.matches||!E.varre.animate||R.classList.contains('carg'))return;const a=-(110+LH*.3),b=LW+110+LH*.3,k=[{transform:`translateX(${a}px) skewX(-14deg)`},{transform:`translateX(${b}px) skewX(-14deg)`}];
 const L=E.varre.children;for(let i=0;i<3;i++)if(i<2!==!!xadrez||(xadrez&&i===1))L[i].animate(k,{duration:450,easing:FORA,delay:i===1?40:0})}
let tAvi=0;const avisa=(t,ms,html)=>{const a=E.aviso;tg(a,'dica',false);if(html)a.innerHTML=t,a._t=null;else pt(a,String(t));ve(a,true);clearTimeout(tAvi);tAvi=setTimeout(()=>ve(a,false),ms||2600)};

// ================= mini mapa =================
const MB=(()=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of PK.PT){a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1])}const m=Math.max(c-a,d-b)*.07;return[a-m,b-m,c-a+2*m,d-b+2*m]})();
const MU=Math.max(MB[2],MB[3])/100;let PTS=[],anel=null;
{const dd='M'+PK.PT.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z',s=PK.side(0,0),t0=PK.TG[0],u=MU;E.svg.setAttribute('viewBox',MB.map(x=>x.toFixed(1)).join(' '));
 E.svg.innerHTML=`<path d="${dd}" fill="none" stroke="#000" stroke-opacity=".6" stroke-width="${(7*u).toFixed(2)}" stroke-linejoin="round"/><path d="${dd}" fill="none" stroke="#f2f3f5" stroke-width="${(3.4*u).toFixed(2)}" stroke-linejoin="round"/><path d="M${(s[0]-t0[1]*4.5*u).toFixed(1)} ${(s[1]+t0[0]*4.5*u).toFixed(1)}L${(s[0]+t0[1]*4.5*u).toFixed(1)} ${(s[1]-t0[0]*4.5*u).toFixed(1)}" stroke="#ffd500" stroke-width="${(2.6*u).toFixed(2)}"/><g class="pts"></g><circle class="anel" r="${(9.6*u).toFixed(2)}" fill="none" stroke="#ffd500" stroke-width="${(2*u).toFixed(2)}" style="display:none"/>`;
 anel=q('.anel',E.svg)}
function montaMapa(){const g=q('.pts',E.svg),u=MU;g.innerHTML=PK.ks.map(k=>`<circle r="${(4.6*u).toFixed(2)}" fill="${PK.cor(k.n)[0]}" stroke="#fff" stroke-width="${(1.3*u).toFixed(2)}"/>`).join('');PTS=[...g.children].map(e=>({e,x:1e9,z:1e9,on:true}));anel._x=1e9}
function mapa(foco){const ks=PK.ks;for(let i=0;i<PTS.length&&i<ks.length;i++){const p=PTS[i],k=ks[i],g=k.g.position,on=!k.fim;if(p.on!==on){p.on=on;p.e.style.display=on?'':'none'}
  if(on&&Math.abs(p.x-g.x)+Math.abs(p.z-g.z)>.35){p.x=g.x;p.z=g.z;p.e.setAttribute('cx',g.x.toFixed(1));p.e.setAttribute('cy',g.z.toFixed(1))}}
 const k=foco&&!foco.fim?foco:null,v=k?'':'none';if(anel._d!==v)anel.style.display=anel._d=v;if(k){const g=k.g.position;if(Math.abs(anel._x-g.x)+Math.abs(anel._z-g.z)>.35){anel._x=g.x;anel._z=g.z;anel.setAttribute('cx',g.x.toFixed(1));anel.setAttribute('cy',g.z.toFixed(1))}}}
const ping=()=>{if(calmo.matches||!anel.animate||anel._d==='none')return;anel.animate([{transform:'scale(1)',opacity:1},{transform:'scale(1.9)',opacity:0}],{duration:600,easing:'ease-out'})};
E.mapa.addEventListener('click',e=>{if(e.clientX||e.clientY){const r=E.svg.getBoundingClientRect(),x=MB[0]+(e.clientX-r.left)/r.width*MB[2],z=MB[1]+(e.clientY-r.top)/r.height*MB[3],lim=22/r.width*MB[2];let b=null,bd=lim;
  for(const k of PK.ks){if(k.fim)continue;const d=Math.hypot(k.g.position.x-x,k.g.position.z-z);if(d<bd){bd=d;b=k}}if(b){segue(b.n);return}}abre('pil',E.mapa)});

// ================= torre (pele A) =================
const TW={rows:new Map(),sep:null,brg:null,cap:6,lh:29,alt:-1,era:false,saltos:-1};
function medeTorre(){const h=LH;TW.lh=FMT==='pc'?32:FMT==='bx'?26:LW<350?27:29;TW.cap=FMT==='pc'?cl(Math.floor((h-190)/32),5,16):FMT==='bx'?cl(Math.floor((h-150)/26),3,7):h<560?3:h<640?5:6;TW.alt=-1;for(const r of TW.rows.values())r.slot=-2}
function montaTorre(){const t=E.torre;t.textContent='';TW.rows.clear();
 for(const k of PK.ks){const e=el('div','lin fo','<b class="p"></b><span class="nu"></span><span class="nm"></span><span class="gp"><i class="mv">MV</i><i class="sd"></i><i class="fl"></i><u></u></span>',t);e.setAttribute('role','listitem');e._cfo=true;
  const c=curto(k.n),nu=e.children[1],nm=e.children[2];nu.textContent=numDe(k.n,k.d&&k.d.n);nu.setAttribute('style',corDe(k.n));nm.textContent=c;if(c.length>9)nm.classList.add('lg');
  TW.rows.set(k.n,{e,p:e.children[0],gp:e.children[3],sd:e.children[3].children[1],u:e.children[3].children[3],slot:-2,pos:0,sdAte:0})}
 TW.sep=el('div','sep fo','<i></i><i></i><i></i>',t);TW.sep._cfo=true;TW.brg=el('span','brg fo',null,t);TW.brg._cfo=true;
 const b=el('button','tt',null,t);b.type='button';b.setAttribute('aria-label','Ver todos os pilotos');b.onclick=()=>abre('pil',b);TW.alt=-1}
const SL=new Int8Array(20);
// quais posições aparecem: todas se couber; senão as primeiras, um separador e o seguido com um vizinho de cada lado
function janela(n,fi){const cap=TW.cap;let sep=-1;SL.fill(-1);
 if(n<=cap){for(let i=0;i<n;i++)SL[i]=i;return sep}
 if(cap<=3){let a=fi<0?0:cl(fi-1,0,n-cap);for(let i=0;i<cap;i++)SL[a+i]=i;return sep}
 if(fi<cap-1){for(let i=0;i<cap;i++)SL[i]=i;return sep}
 const topo=cap-3;let a=fi-1;if(a+2>n-1)a=n-3;for(let i=0;i<topo;i++)SL[i]=i;sep=topo;for(let i=0;i<3;i++)SL[a+i]=topo+i;return sep}
function torre(tab,comFoco,t3){const L=tab.linhas,n=L.length,lh=TW.lh,ag=agora(),seco=PK.saltos!==TW.saltos||!PK.play;TW.saltos=PK.saltos;
 let fi=-1;if(comFoco)for(let i=0;i<n;i++)if(L[i].foco){fi=i;break}
 const sep=janela(n,fi),ySep=sep<0?0:7;let vis=0,g0=-1,g1=-1,ga=-1,gb=-1,ant=null;
 tg(E.torre,'seco',seco&&TW.era);
 for(let i=0;i<n&&i<20;i++){const l=L[i],r=TW.rows.get(l.nome),k=kDe(l.nome);if(!r||!k){ant=k;continue}
  const slot=t3?SL[i]:-1;if(slot>=0)vis++;
  if(r.slot!==slot){if(slot>=0){tf(r.e,`translateY(${slot*lh+(sep>=0&&slot>=sep?ySep:0)}px)`);if(!TW.era&&!calmo.matches)r.e.style.transitionDelay=slot*30+'ms'}r.slot=slot;tg(r.e,'fo',slot<0)}
  pt(r.p,String(l.pos));
  let txt='',li=false,pe=false;
  if(l.estado==='parou')txt='parou';else if(l.estado==='pista'){if(i===0){txt='líder';li=true}else if(ant){const d=ant.s-k.s;if(d>=1)txt='+'+vz(Math.floor(d));else{const s=Math.max(0,d)*(k.lt||55);txt='+'+dec1(s);pe=s<=.4}}}
  pt(r.u,txt);tg(r.gp,'li',li);tg(r.e,'perto',pe);tg(r.e,'fim',l.estado==='chegou');tg(r.e,'foco',i===fi);tg(r.e,'mv',l.mv&&k.d&&isFinite(k.d.bl)&&k.s>=k.d.bl);
  // quem ganhou ou perdeu posição: ▲1 ▼1 por 3 s (nunca só pela cor)
  if(r.pos&&r.pos!==l.pos&&!seco&&l.estado==='pista'){r.sdAte=ag+3000;const up=l.pos<r.pos;pt(r.sd,(up?'▲':'▼')+Math.abs(l.pos-r.pos));tg(r.e,'sobe',up);tg(r.e,'cai',!up)}else if(r.sdAte&&ag>r.sdAte){r.sdAte=0;tg(r.e,'sobe',false);tg(r.e,'cai',false)}
  r.pos=l.pos;
  // barra que junta quem está em briga: o grupo do seguido, ou o primeiro que houver
  if(pe&&slot>0&&SL[i-1]===slot-1){if(g0<0||g1!==slot-1){if(g0>=0&&(ga<0||(fi>=0&&SL[fi]>=g0&&SL[fi]<=g1))){ga=g0;gb=g1}g0=slot-1}g1=slot}
  ant=k}
 if(g0>=0&&(ga<0||(fi>=0&&SL[fi]>=g0&&SL[fi]<=g1))){ga=g0;gb=g1}
 const alt=vis?vis*lh+ySep-2:0;if(TW.alt!==alt){TW.alt=alt;E.torre.style.height=alt+'px'}
 tg(TW.sep,'fo',sep<0||!t3);if(sep>=0)tf(TW.sep,`translateY(${sep*lh-1}px)`);
 tg(TW.brg,'fo',ga<0);if(ga>=0)tf(TW.brg,`translateY(${ga*lh+(sep>=0&&ga>=sep?ySep:0)}px) scaleY(${((gb-ga+1)*lh-2)/100})`);
 if(t3&&!TW.era)setTimeout(()=>{for(const r of TW.rows.values())r.e.style.transitionDelay=''},700);TW.era=t3;return fi}

// ================= doca: linha do tempo e 5 botões =================
E.doca.innerHTML=`<div class="tempo-w"><div class="tempo"><button type="button" class="mom" data-a="ant" aria-label="Momento anterior">${I.ant}</button><div class="barra" role="slider" tabindex="0" aria-label="Tempo da corrida" aria-valuemin="0"><div class="tri"></div><div class="fe"></div><div class="mks"></div><div class="lv"><i class="po"></i></div><div class="bolha x"><b></b><span></span></div></div><button type="button" class="mom" data-a="prox" aria-label="Próximo momento">${I.prox}</button></div><div class="rot"><span><b></b><u></u></span><span class="tot"></span></div></div>
<button type="button" class="cl b-dir" data-a="dir"></button><button type="button" class="cl b-cam" data-a="cam" aria-expanded="false">${I.cam}Câmera</button>
<button type="button" class="play" data-a="play"><i></i></button>
<div class="camrow" role="group" aria-label="Câmera">${CAMS.map(c=>`<button type="button" data-c="${c[0]}">${c[1]}</button>`).join('')}</div>
<button type="button" class="cl b-rit" data-a="rit" aria-expanded="false"><b></b><span>Ritmo</span></button><button type="button" class="cl b-mais" data-a="mais" aria-haspopup="dialog">${I.mais}Mais</button>`;
const C={barra:q('.barra',E.doca),fe:q('.barra .fe',E.doca),mks:q('.barra .mks',E.doca),lv:q('.barra .lv',E.doca),bolha:q('.bolha',E.doca),boB:q('.bolha b',E.doca),boS:q('.bolha span',E.doca),
 rotB:q('.rot b',E.doca),rotU:q('.rot u',E.doca),rotT:q('.rot .tot',E.doca),dir:q('.b-dir',E.doca),cam:q('.b-cam',E.doca),play:q('.play',E.doca),playI:q('.play i',E.doca),camrow:q('.camrow',E.doca),rit:q('.b-rit',E.doca),ritB:q('.b-rit b',E.doca),ritS:q('.b-rit span',E.doca),mais:q('.b-mais',E.doca),ant:q('[data-a=ant]',E.doca),prox:q('[data-a=prox]',E.doca)};
C.bolha._cx=true;
E.tCam.innerHTML=`<h4>Câmera <em></em></h4>`+CAMS.map(c=>`<button type="button" data-c="${c[0]}">${I[c[0]]}${c[1]}</button>`).join('');
const RITS=[['auto','Auto','sozinho'],[.5,'½x','lento'],[1,'1x','normal'],[4,'4x','rápido'],[16,'16x','voando']];
const ritTxt=r=>r==='auto'?'Auto':r>=.95?Math.round(r)+'x':r>=.42?'½x':'lento';

// ---------- linha do tempo ----------
const TL={fim:1,voltas:[],mom:[],nav:[],arr:false,x0:0,w:1,alvo:0,raf:0,era:false,p:-1,mi:0,uB:0,foco:null};
const tDaVolta=(d,n)=>{let a=0,b=d.fin;for(let i=0;i<36;i++){const m=(a+b)/2;PK.dist(d,m)<n?a=m:b=m}return b};
// momentos: da corrida (PK.momentos) quando existir; senão, só o que sai da folha (melhor volta, última volta, chegada)
function momentos(){let L=null;try{L=PK.momentos?PK.momentos(PK.heat):null}catch(e){L=null}
 if(!Array.isArray(L)||!L.length){L=[];try{const P=heatD()[1],ld=P[0],mb=heatD()[2];
   const mv=P.find(d=>d.best===mb&&isFinite(d.bl));if(mv)L.push({t:tDaVolta(mv,mv.bl),tipo:'melhor',a:mv.name,volta:mv.bl,peso:20,texto:`${curto(mv.name)} · ${PK.f3(mv.best)} · volta ${mv.bl}`});
   if(ld.laps>1)L.push({t:tDaVolta(ld,ld.laps-1),tipo:'ultima',a:ld.name,volta:ld.laps,peso:10,texto:`${curto(ld.name)} abre a última volta`});
   L.push({t:ld.fin,tipo:'chegada',a:ld.name,volta:ld.laps,peso:100,texto:`${curto(ld.name)} recebe a bandeira`})}catch(e){}
  if(FALSO){const P=heatD()[1],f=TL.fim;[[.07,2,1],[.13,4,3],[.29,5,4],[.335,2,3],[.47,3,2],[.63,6,5],[.74,1,2],[.9,4,3]].forEach((x,i)=>{const a=P[x[1]%P.length],b=P[x[2]%P.length];L.push({t:x[0]*f,tipo:'ultrapassagem',a:a.name,b:b.name,volta:1+Math.floor(x[0]*P[0].laps),peso:50,texto:`${curto(a.name)} passa ${curto(b.name)} · agora é P${x[2]+1}`})});
   L.push({t:.55*f,tipo:'erro',a:P[P.length-1].name,volta:9,peso:35,texto:`${curto(P[P.length-1].name)} escapa na curva 8`})}}
 return L.filter(m=>m&&isFinite(m.t)).sort((a,b)=>a.t-b.t)}
const CLM={ultrapassagem:'',lider:'',melhor:'mv',erro:'er',chegada:'ch'};
const meuP=()=>temDir()&&PK.dir.modo==='segue'&&PK.dir.alvoSegue?PK.dir.alvoSegue:PK.eu||(temDir()?null:perto()?PK.foc:null);
function montaTL(){const mode=PK.mode;let h='';TL.voltas=[];TL.mom=[];TL.nav=[];TL.p=-1;TL.foco=null;
 if(mode==='replay'){const P=heatD()[1],ld=P[0];TL.fim=PK.fim||Math.max(...P.map(d=>d.fin))+2;
  try{for(let n=1;n<ld.laps;n++){const t=tDaVolta(ld,n);TL.voltas.push(t);h+=`<i class="vt" style="left:${(t/TL.fim*100).toFixed(2)}%"></i>`}TL.voltas.push(ld.fin)}catch(e){}
  TL.mom=momentos();const meu=m=>{const a=meuP();return !!a&&(m.a===a||m.b===a)},pz=m=>(m.tipo==='chegada'?1e3:m.tipo==='melhor'?500:0)+(meu(m)?200:0)+(m.peso||0);
  const larg=Math.max(120,FMT==='emp'?LW-114:FMT==='bx'?LW-470:LW-760),min=11/larg*TL.fim,cand=TL.mom.filter(m=>m.tipo in CLM&&((m.peso||0)>=35||m.tipo==='chegada'||m.tipo==='melhor'||meu(m))).sort((a,b)=>pz(b)-pz(a)),nav=[];
  for(const m of cand)if(nav.every(x=>Math.abs(x.t-m.t)>=min))nav.push(m);nav.sort((a,b)=>a.t-b.t);TL.nav=nav;TL.meu=meuP();TL.larg=larg;
  nav.forEach((m,i)=>{h+=`<i class="mk ${CLM[m.tipo]}${meu(m)&&m.tipo!=='chegada'&&m.tipo!=='melhor'?' eu':''}" data-i="${i}" style="left:${(cl(m.t/TL.fim,0,1)*100).toFixed(2)}%"></i>`})}
 else{let mx=0;for(const k of PK.ks)mx=Math.max(mx,k.lt||55);TL.fim=mx;if(mode==='fantasma')h='<i class="vt g" style="left:33.33%"></i><i class="vt g" style="left:66.67%"></i>'}
 C.mks.innerHTML=h;TL.mkE=qa('.mk',C.mks);C.barra.setAttribute('aria-valuemax',Math.round(TL.fim));pt(C.rotT,mode==='replay'?mmss(TL.fim):PK.f3(TL.fim));
 const temNav=TL.nav.length>0;C.ant.setAttribute('aria-label',temNav?'Momento anterior':'Voltar ao começo');C.prox.style.visibility=temNav?'':'hidden';TL.mi=0;while(TL.mi<TL.mom.length&&TL.mom[TL.mi].t<=PK.t)TL.mi++}
const voltaEm=t=>{let n=1;for(const v of TL.voltas)if(t>=v)n++;return Math.min(n,Math.max(1,TL.voltas.length))};
function tempo(){const t=Math.max(0,PK.t),p=Math.round(cl(t/TL.fim,0,1)*2000)/2000;if(p!==TL.p){TL.p=p;C.fe.style.transform=`scaleX(${p})`;C.lv.style.transform=`translateX(${p*100}%)`}
 const rep=PK.mode==='replay';pt(C.rotB,rep?(PK.t<0?'Largada':'Volta '+voltaEm(t)):PK.mode==='fantasma'?mmss(t):'Volta de apresentação');pt(C.rotU,rep&&PK.t>=0?' · '+mmss(t):'');
 const vt=rep?(PK.t<0?'largada':'volta '+voltaEm(t)+', '+mmss(t)):mmss(t);if(C.barra._v!==vt){C.barra._v=vt;C.barra.setAttribute('aria-valuetext',vt);C.barra.setAttribute('aria-valuenow',Math.round(t))}
 // losangos do piloto seguido (amarelos e maiores): se o seguido mudou, ou a largura da barra, refaz as marcas
 if(rep&&(meuP()!==TL.meu||(docaOn&&Math.abs((FMT==='emp'?LW-114:FMT==='bx'?LW-470:LW-760)-TL.larg)>40)))montaTL()}
const momPerto=(t,lim)=>{let b=null,bd=lim;for(const m of TL.nav){const d=Math.abs(m.t-t);if(d<bd){bd=d;b=m}}return b};
function arrasta(e,fim){const px=cl(e.clientX-TL.x0,0,TL.w);let t=px/TL.w*TL.fim;const m=momPerto(t,6/TL.w*TL.fim);if(m)t=m.t;t=Math.round(t*10)/10;TL.alvo=t;
 const p=cl(t/TL.fim,0,1);C.fe.style.transform=`scaleX(${p})`;C.lv.style.transform=`translateX(${p*100}%)`;TL.p=p;
 {const lo=84-TL.xb,hi=TL.w-84+TL.xb;tf(C.bolha,`translateX(${lo>hi?TL.w/2:cl(p*TL.w,lo,hi)}px) translateX(-50%)`)}
 const ag=agora();if(ag-TL.uB>100||fim){TL.uB=ag;const mm=m||momPerto(t,10/TL.w*TL.fim);pt(C.boB,PK.mode==='replay'?`Volta ${voltaEm(t)} · ${mmss(t)}`:mmss(t));pt(C.boS,mm?mm.texto||'':'')}
 if(!TL.raf)TL.raf=requestAnimationFrame(()=>{TL.raf=0;if(TL.arr)vaiPara(TL.alvo)})}
C.barra.addEventListener('pointerdown',e=>{if(e.button>0)return;const r=C.barra.getBoundingClientRect();TL.x0=r.left;TL.w=Math.max(1,r.width);TL.xb=Math.min(r.left,LW-r.right)-6;TL.arr=true;TL.era=PK.play;try{C.barra.setPointerCapture(e.pointerId)}catch(x){}
 C.barra.classList.add('pega');if(TL.era)PK.cmd.toca(false);TL.uB=0;arrasta(e,true);ve(C.bolha,true);e.preventDefault()});
C.barra.addEventListener('pointermove',e=>{if(TL.arr)arrasta(e)});
const solta=e=>{if(!TL.arr)return;TL.arr=false;C.barra.classList.remove('pega');ve(C.bolha,false);vaiPara(TL.alvo);if(TL.era)PK.cmd.toca(true);reMom();agenda()};
C.barra.addEventListener('pointerup',solta);C.barra.addEventListener('pointercancel',solta);
C.barra.addEventListener('keydown',e=>{const k=e.key;if(k==='Home'){ir(0);e.preventDefault()}else if(k==='End'){ir(TL.fim-1);e.preventDefault()}else if(k==='PageUp'||k==='PageDown'){ir(PK.t+(k==='PageUp'?60:-60));e.preventDefault()}});
const reMom=()=>{TL.mi=0;while(TL.mi<TL.mom.length&&TL.mom[TL.mi].t<=PK.t)TL.mi++};
const vaiPara=t=>{PK.cmd.ir(t)};
const ir=t=>{vaiPara(PK.mode==='replay'?cl(t,-5,TL.fim):Math.max(0,t));reMom()};
// ⏮ ⏭: a cena cai 4 s antes do momento e toca em 1×
function pulaMom(s){const L=TL.nav,t=PK.t;let m=null;if(s>0){for(const x of L)if(x.t-4>t+.5){m=x;break}}else for(let i=L.length-1;i>=0;i--)if(L[i].t-4<t-2){m=L[i];break}
 if(!m){if(s<0){ir(PK.mode==='replay'?-5:0);PK.cmd.toca(true)}return}
 ir(Math.max(0,m.t-4));if(PK.ritmo()!=='auto'&&PK.ritmo()>1)PK.ritmo(1);PK.cmd.toca(true);avisa(m.tipo==='chegada'?'Chegada':m.texto||'Momento',1800)}

// ---------- estado dos botões da doca (em resposta a toque e a avisos do núcleo, e conferido no tique) ----------
let TIRA=null,FOL=null,SUJO=true,docaOn=false,tDoca=0,sobD=false,tecla=false;
function ctl(){const rep=PK.mode==='replay',dir=temDir()&&rep,lig=dir&&PK.dir.ligado,fim=rep&&seq()==='resultado';
 const kd=dir?'d':'p';if(C.dir._k!==kd){C.dir._k=kd;C.dir.innerHTML=dir?I.dir+'Diretor':I.pil+'Pilotos';if(dir)C.dir.setAttribute('aria-pressed','false');else{C.dir.removeAttribute('aria-pressed');C.dir.setAttribute('aria-haspopup','dialog')}}
 tg(C.dir,'on',lig);if(dir&&C.dir._a!==lig){C.dir._a=lig;C.dir.setAttribute('aria-pressed',lig)}{const off=PK.mode==='pista';if(C.dir._d!==off){C.dir._d=off;C.dir.disabled=off}}
 const pk=PK.play?'pausa':fim||(rep&&PK.t>=TL.fim-.05)?'de_novo':'play';if(C.play._k!==pk){C.play._k=pk;C.playI.innerHTML=pk==='de_novo'?I.de_novo.replace('class="ic"','class="ic" style="fill:none;stroke:currentColor;stroke-width:2.6"'):I[pk];C.play.setAttribute('aria-label',pk==='pausa'?'Pausar':pk==='play'?'Continuar':'Ver de novo')}
 const cam=PK.cam;for(const b of C.camrow.children)tg(b,'on',b.dataset.c===cam&&!lig);for(const b of qa('button',E.tCam))tg(b,'on',b.dataset.c===cam&&!lig);
 tg(C.cam,'on',TIRA==='cam');tg(C.rit,'on',TIRA==='rit');
 ritmoTxt()}
function ritmoTxt(){const e=PK.ritmo(),ef=PK.rate,k=(e==='auto'?'a':'')+ritTxt(e==='auto'?ef:e);if(C.ritB._k===k)return;C.ritB._k=k;const s=ritTxt(e==='auto'?ef:e),m=/^(\d+|½)x$/.exec(s);C.ritB.innerHTML=m?`${m[1]}<small>x</small>`:s;tg(C.ritB,'au',!m);pt(C.ritS,e==='auto'?'Ritmo · auto':'Ritmo');C.rit.setAttribute('aria-label','Ritmo: '+(e==='auto'?'automático, agora '+s:s).replace('x',' vez'))}
function montaRit(){const rep=PK.mode==='replay',L=rep?RITS:RITS.slice(1,3),at=PK.ritmo();E.tRit.style.gridTemplateColumns=`repeat(${L.length},1fr)`;
 E.tRit.innerHTML=`<h4>Ritmo <em>${rep?'Auto acelera o trecho calmo e volta a 1× no lance':''}</em></h4>`+L.map(r=>`<button type="button" data-r="${r[0]}" class="${at===r[0]?'on':''}" aria-pressed="${at===r[0]}"><b>${r[1].replace(/x$/,'<small>x</small>')}</b>${r[2]}</button>`).join('')}
function tira(n,de){if(TIRA===n)n=null;TIRA=n;if(n==='rit')montaRit();if(n==='cam')pt(q('h4 em',E.tCam),temDir()&&PK.dir.ligado?'escolher uma desliga o diretor':'');ve(E.tCam,n==='cam');ve(E.tRit,n==='rit');tg(R,'tcam',n==='cam');tg(R,'trit',n==='rit');
 C.cam.setAttribute('aria-expanded',n==='cam');C.rit.setAttribute('aria-expanded',n==='rit');ctl();if(n){const b=q('button.on',n==='cam'?E.tCam:E.tRit)||q('button',n==='cam'?E.tCam:E.tRit);if(tecla&&b)b.focus({preventScroll:true})}else if(de&&tecla)de.focus({preventScroll:true});agenda();miraPasso()}
const camera=c=>{const lig=temDir()&&PK.dir.ligado;PK.cmd.camera(c);if(lig)avisa('Diretor desligado. Toque em Diretor para voltar.');if(PK.mode==='pista')GUIA=false;ctl()};
const segue=n=>{PK.cmd.piloto(n);L3.ate=agora()+5000;ctl()};
const deNovo=()=>{RES.h=null;W.pista.go({t:-5,cam:'tv',play:true,foc:PK.ks[0]&&PK.ks[0].n});PK.ritmo('auto');if(temDir())PK.dir.liga();reMom();ctl()};
const toca=()=>{const rep=PK.mode==='replay';if(!PK.play&&rep&&(seq()==='resultado'||PK.t>=TL.fim-.05))deNovo();else PK.cmd.toca();ctl();agenda()};
E.doca.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
 if(b.dataset.c){camera(b.dataset.c);return}
 if(a==='play')toca();else if(a==='ant')pulaMom(-1);else if(a==='prox')pulaMom(1);else if(a==='cam')tira('cam',b);else if(a==='rit')tira('rit',b);else if(a==='mais'){tira(null);abre('mais',b)}
 else if(a==='dir'){if(!temDir()||PK.mode!=='replay'){tira(null);abre('pil',b)}else if(PK.dir.ligado){PK.dir.manual(PK.cam);avisa('Câmera manual. Toque em Diretor para ele voltar a escolher.')}else{PK.dir.liga();avisa('Diretor de TV ligado.',1600)}ctl()}agenda()});
E.tCam.addEventListener('click',e=>{const b=e.target.closest('button');if(b){camera(b.dataset.c);tira(null,C.cam)}});
E.tRit.addEventListener('click',e=>{const b=e.target.closest('button');if(b){const v=b.dataset.r;PK.ritmo(v==='auto'?v:+v);tira(null,C.rit);ctl()}});

// ---------- a doca aparece ao toque e some sozinha em 4 s (3 s com mouse) ----------
const podeDoca=()=>{const s=seq();return s!=='abertura'&&s!=='resultado'&&!(s==='pista'&&!perto())};
const segura=()=>PAS.on||FOL||TIRA||TL.arr||!PK.play||sobD||(tecla&&(E.doca.contains(D.activeElement)||E.tCam.contains(D.activeElement)||E.tRit.contains(D.activeElement)));
function doca(on){on=(!!on||PAS.on)&&podeDoca();if(on!==docaOn){docaOn=on;ve(E.doca,on);tg(R,'dk',on);if(!on&&TIRA)tira(null);if(on)ctl()}}
function agenda(ms){clearTimeout(tDoca);if(!podeDoca()){doca(false);return}doca(true);if(!PARADO)tDoca=setTimeout(some,ms||4000)}
function some(){if(segura()){clearTimeout(tDoca);tDoca=setTimeout(some,1500);return}doca(false)}
E.doca.addEventListener('pointerenter',e=>{sobD=e.pointerType==='mouse'});E.doca.addEventListener('pointerleave',()=>{sobD=false});
if(W.ResizeObserver)new ResizeObserver(a=>{const h=Math.round(a[0].borderBoxSize?a[0].borderBoxSize[0].blockSize:a[0].contentRect.height);R.style.setProperty('--doca',h+'px')}).observe(E.doca);

// ================= folhas =================
let folDe=null,tFol=0;
// som: quem liga, guarda a escolha e diz o estado é o m_som.js ('desligado'|'ligando'|'ligado'|'toque'|'indisponivel'); liga() tem de ser chamado dentro do toque
const somEst=()=>{const s=PK.som;return s?s.estado||(s.on?'ligado':'desligado'):q('#ext [aria-label=Som]')?'desligado':'indisponivel'},somTem=()=>somEst()!=='indisponivel',somOn=()=>PK.som?!!PK.som.on:q('#ext [aria-label=Som]')?.getAttribute('aria-pressed')==='true';
const somLiga=v=>{v=!!v;try{if(PK.som&&PK.som.liga)PK.som.liga(v);else if(somOn()!==v)q('#ext [aria-label=Som]')?.click()}catch(e){console.error(e)}pulo()};
const horaDe=()=>PK.luz&&PK.luz.hora||'dia',horaSet=h=>{if(PK.luz&&PK.luz.set)PK.luz.set(h)};
const Q=PK.qual||{};
const IMG={auto:['Automática','Ajusta sozinha para não travar nem esquentar o celular.'],eco:['Economia','Gasta menos bateria. Imagem mais simples.'],bonita:['Bonita','O melhor que este aparelho aguenta. Gasta mais bateria.'],max:['Máxima','Tudo ligado. Para computador com placa de vídeo.']};
const imgL=()=>PK.imagens&&PK.imagens.length?PK.imagens:(FMT==='pc'&&!(PK.render&&PK.render.celular)?['auto','eco','bonita','max']:['auto','eco','bonita']).map(id=>({id,nome:IMG[id][0],texto:IMG[id][1]})),imgOps=()=>imgL().map(i=>i.id);
const nEco=()=>Math.min(1,Q.info?Q.info.inicial:1),nBon=()=>imgOps().includes('max')?2:Math.min(3,(Q.info?Q.info.teto:2)+1);
const imgDe=()=>{if(typeof PK.imagem==='function'){try{const v=PK.imagem();if(v)return v}catch(e){}}return Q.auto?'auto':Q.n<=nEco()?'eco':Q.n>=3&&imgOps().includes('max')?'max':'bonita'};
const imgSet=v=>{try{if(typeof PK.imagem==='function')PK.imagem(v);else if(Q.modo)Q.modo(v==='auto'?'auto':v==='eco'?nEco():v==='max'?3:nBon())}catch(e){console.error(e)}};
const TCH=!!((H.requestFullscreen&&D.fullscreenEnabled||H.webkitRequestFullscreen&&D.webkitFullscreenEnabled)&&!EMB),fsE=()=>D.fullscreenElement||D.webkitFullscreenElement;
const tela=async()=>{if(!TCH)return;if(fsE()){(D.exitFullscreen||D.webkitExitFullscreen).call(D);return}const f=H.requestFullscreen||H.webkitRequestFullscreen;try{await f.call(H,{navigationUI:'hide'})}catch(e){avisa('O navegador não liberou a tela cheia aqui.')}};
const CRED=[];
const seg=(nome,ops,at)=>`<div class="seg" role="group" data-g="${nome}">${ops.map(o=>`<button type="button" data-v="${o[0]}" aria-pressed="${o[0]===at}" class="${o[0]===at?'on':''}">${o[2]||''}${o[1]}</button>`).join('')}</div>`;
const venceu=h=>{const d=h[1].find(x=>!x.nc)||h[1][0];return d?'venceu '+curto(d.name):''};
const ARCOS={trelica:'Treliça',inflavel:'Inflável'};
const FOLHAS={
 mais(){const m=PK.mode,h=heatD(),bs=PK.api.baterias?PK.api.baterias():[],img=imgDe(),tab=m==='fantasma'?PK.tabela().fantasma:null;
  return{t:'Mais',s:`<button type="button" class="bj" data-a="ajuda">${I.ajuda}Ajuda</button>`,base:'Fechar',h:
   (PELES.length>1?`<h3 class="pp">Proposta: escolha a versão</h3>`+seg('pele',PELES.map(p=>[p,NOMEP[p]]),PELE):'')+
   `<h3>O que assistir</h3>`+seg('modo',[['replay','Corrida'],['fantasma','Fantasma'],['pista','Pista']],m)+
   (m==='replay'&&bs.length?`<button type="button" class="lk cx" data-a="bat"${bs.length<2?' disabled style="opacity:1"':''}><span>${esc(h[0])}</span><em>${esc([h[3].data,venceu(h)].filter(Boolean).join(' · '))}</em>${bs.length>1?I.seta:''}</button>`:'')+
   (tab?`<button type="button" class="lk cx" data-a="fa"><span>Piloto</span><em>${esc(tab.a)} · ${PK.f3(tab.melhorA)}</em>${I.seta}</button><button type="button" class="lk cx" data-a="fb"><span>Fantasma</span><em>${esc(tab.b)} · ${PK.f3(tab.melhorB)}</em>${I.seta}</button>`:'')+
   (PK.luz?`<h3>Hora</h3>`+seg('hora',[['dia','Dia',I.sol],['tarde','Tarde',I.tarde],['noite','Noite',I.lua]],horaDe()):'')+
   (Q.modo||PK.imagem?`<h3>Imagem</h3>`+seg('img',imgL().map(o=>[o.id,o.nome]),img)+`<p class="dica">${esc((imgL().find(o=>o.id===img)||{texto:''}).texto)}</p>`:'')+
   (PK.arco&&PK.arco.tipos&&PK.arco.tipos.length>1&&PK.setOpcao?`<h3 class="pp">Proposta: escolha a versão do arco da largada</h3>`+seg('arco',PK.arco.tipos.map(v=>[v,ARCOS[v]||PK.arco.nomes[v]||v]),PK.arco.tipo):'')+
   (somTem()?`<button type="button" class="lk" role="switch" aria-checked="${somOn()}" data-a="som"><span>Som</span><em>motores e ambiente</em><i class="liga"></i></button>`:'')+
   (TCH?`<button type="button" class="lk" data-a="tela"><span>Tela cheia</span><em>${fsE()?'sair':'tecla F'}</em></button>`:'')+
   `<button type="button" class="lk" data-a="sobre"><span>Sobre e créditos</span>${I.seta}</button>`}},
 pil(){const rep=PK.mode==='replay',tab=rep?PK.tabela():null,dir=temDir();let h='';
  if(tab){let ant=null;tab.linhas.forEach((l,i)=>{const k=kDe(l.nome);let g='';if(l.estado==='chegou')g='chegou';else if(l.estado==='parou')g='parou';else if(l.estado==='largada')g='no grid';else if(i===0)g='líder';else if(ant&&k){const d=ant.s-k.s;g=d>=1?'+'+vz(Math.floor(d)):'+'+dec1(Math.max(0,d)*(k.lt||55))}ant=k;
    const sg=l.foco&&perto();h+=`<button type="button" class="rw${sg?' eu':''}" data-n="${esc(l.nome)}"${sg?' aria-current="true"':''}><b class="p">${tab.final&&l.nc?'NC':l.pos}</b><span class="nu" style="${corDe(l.nome)}">${esc(numDe(l.nome,l.kart))}</span><span class="nm"><span>${esc(l.nome)}</span>${casco(l.elo)}<small>${[eloNome(l.elo),kartTx(l.nome,l.kart)].filter(Boolean).join(' · ')}</small>${sg?'<i class="seg1">SEGUINDO</i>':''}</span><span class="gp">${g}<small>melhor ${l.melhorTxt}</small></span></button>`})}
  else h=PK.ks.map((k,i)=>`<button type="button" class="rw${k.n===PK.foc?' eu':''}" data-n="${esc(k.n)}"><b class="p">${i+1}</b><span class="nu" style="${corDe(k.n)}">${esc(numDe(k.n))}</span><span class="nm"><span>${esc(k.n)}</span></span><span class="gp">${i&&PK.mode==='fantasma'?'fantasma':''}<small>melhor ${PK.f3(PK.BEST[k.n])}</small></span></button>`).join('');
  return{t:'Pilotos',s:'toque para a câmera seguir',h:`<div class="pl-l">${h}</div>`,base:dir&&!(PK.dir.ligado&&PK.dir.modo==='livre')?'Voltar ao diretor de TV':'Fechar',baseA:dir?'dirliga':''}},
 ajuda(){return ajuda()},
 bat(){const bs=PK.api.baterias(),at=heatD()[3].id;return{t:'Baterias',s:'toque para assistir',volta:'mais',base:'Voltar',h:`<div class="pl-l">`+bs.map(b=>{const h=PK.HEAT.find(x=>x[3].id===b.id);return`<button type="button" class="rw b${b.id===at?' eu':''}" data-b="${esc(b.id)}"><span class="nm"><span>${esc(b.titulo)}</span></span><span class="gp">${esc(b.data||'')}${b.teste?' · exemplo':''}<small>${h?esc(venceu(h))+' · '+h[1].length+' pilotos':''}</small></span></button>`}).join('')+`</div>`}},
 fa(){return listaF('a')},fb(){return listaF('b')},
 sobre(){const cd=q('footer .cd'),tx=PK.$('tx');let cr=cd?cd.innerHTML:'Kart: “Go-kart”, de <a href="https://sketchfab.com/Chenchanchong" target="_blank" rel="noopener">Chenchanchong</a>, licença <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, modificado. Piloto e capacete: MakeHuman, CC0. Macacão: “Race suit”, de Elvaerwyn, CC BY, modificado.';
  const lk=[['colaboradores do OpenStreetMap','https://www.openstreetmap.org/copyright']],tmp=D.createElement('div');tmp.innerHTML=cr+CRED.map(c=>`<p>${c}</p>`).join('');
  for(const a of qa('a',tmp)){if(/^https?:/.test(a.href)&&!lk.some(x=>x[1]===a.href))lk.push([a.textContent.trim(),a.href]);const b=D.createElement('b');b.textContent=a.textContent;a.replaceWith(b)}for(const e of qa('[style]',tmp))e.removeAttribute('style');cr=tmp.innerHTML;
  const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return''}};
  return{t:'Sobre e créditos',s:'',volta:'mais',base:'Voltar',h:`<div class="sobre"><h3>O que você está vendo</h3><p>${esc(tx?tx.textContent:'')}</p>
<h3>O que é aproximado</h3><ul><li>A corrida é uma reconstituição a partir do resultado: posição final, voltas e tempos são os da folha; distâncias e ultrapassagens ao longo das voltas são estimadas.</li><li>Velocidade, curvas e acelerações são calculadas sobre o traçado, com a pista contada como 1.000 m. O número de km/h é estimativa, não medição.</li><li>Nas baterias de exemplo, os elos são exemplos.</li><li>Cenário reconstruído a partir de mapa e foto aérea, com partes estimadas.</li></ul>
<h3>Créditos</h3><p>Traçado: © <b>colaboradores do OpenStreetMap</b>, licença ODbL.</p><p>${cr}</p><p>Letras: Sofia Sans e Sofia Sans Extra Condensed (The Sofia Sans Project Authors) e Saira (Omnibus-Type), licença SIL Open Font 1.1.</p>
<h3>Endereços</h3>${lk.map(x=>`<a class="lk" href="${esc(x[1])}" target="_blank" rel="noopener"><span>${esc(x[0])}</span><em>${esc(host(x[1]))}</em>${I.seta}</a>`).join('')}
<div class="tecl"><h3>Atalhos do teclado</h3><dl>${[[['Espaço'],'pausar ou continuar'],[['1','2','3','4','5'],'câmeras'],[['←','→'],'voltar ou avançar 10 s'],[['Shift','←','→'],'momento anterior ou próximo'],[['D'],'diretor de TV'],[['R'],'ritmo'],[['N'],'noite'],[['M'],'som'],...(TCH?[[['F'],'tela cheia']]:[]),[['Esc'],'fechar']].map(a=>`<dt>${a[0].map(k=>`<kbd>${k}</kbd>`).join('')}</dt><dd>${a[1]}</dd>`).join('')}</dl></div></div>`}}};
function listaF(qual){const f=PK.tabela().fantasma||{a:'',b:''},ns=PK.cmd.nomes,at=qual==='a'?f.a:f.b,ou=qual==='a'?f.b:f.a;
 return{t:qual==='a'?'Piloto':'Fantasma',s:'melhor volta de cada um',volta:'mais',base:'Voltar',h:`<div class="pl-l">`+ns.filter(n=>n!==ou).map((n,i)=>`<button type="button" class="rw b${n===at?' eu':''}" data-f${qual}="${esc(n)}"><span class="nm"><span>${esc(n)}</span></span><span class="gp">${PK.f3(PK.BEST[n])}</span></button>`).join('')+`</div>`}}
function abre(n,de){const f=FOLHAS[n];if(!f)return;const o=f(),F=E.folha,mesma=FOL===n,st=mesma&&q('.pai',F)?q('.pai',F).scrollTop:0,fa=mesma&&D.activeElement&&F.contains(D.activeElement)?[D.activeElement.dataset.v,D.activeElement.dataset.a]:null;if(!FOL){folDe=de||D.activeElement;clearTimeout(tAvi);ve(E.aviso,false)}FOL=n;F._volta=o.volta||null;F._baseA=o.baseA||'';
 F.innerHTML=`<div class="alca" aria-hidden="true"></div><h2 id="h6ft">${o.t}<small>${o.s||''}</small></h2><div class="pai">${o.h}</div><button type="button" class="fecha" data-a="base">${o.base||'Fechar'}</button>`;F.setAttribute('aria-labelledby','h6ft');F.style.transform='';
 R.dataset.fol=n;ve(E.veu,true);ve(F,true);if(TIRA)tira(null);if(mesma){q('.pai',F).scrollTop=st;const b=fa&&(fa[0]!=null?q(`[data-v="${fa[0]}"]`,F):fa[1]?q(`[data-a="${fa[1]}"]`,F):null);if(b)try{b.focus({preventScroll:true})}catch(e){}}else{clearTimeout(tFol);tFol=setTimeout(()=>{try{F.focus({preventScroll:true})}catch(e){}},30)}agenda();miraPasso()}
function fecha(){if(!FOL)return;FOL=null;delete R.dataset.fol;ve(E.veu,false);ve(E.folha,false);E.folha.style.transform='';const d=folDe;folDe=null;if(d&&d.isConnected&&tecla)try{d.focus({preventScroll:true})}catch(e){}agenda();miraPasso()}
E.veu.addEventListener('click',fecha);
E.folha.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const a=b.dataset.a,g=b.parentNode.dataset&&b.parentNode.dataset.g,v=b.dataset.v;
 if(g==='pele'){poePele(v);abre('mais')}else if(g==='modo'){if(v!==PK.mode){fecha();varre();PK.cmd.modo(v)}}else if(g==='hora'){horaSet(v);abre('mais')}else if(g==='img'){imgSet(v);abre('mais')}else if(g==='arco'){PK.setOpcao('arco',v);PK.redraw();abre('mais')}
 else if(a==='som'){somLiga(!somOn());b.setAttribute('aria-checked',somOn())}else if(a==='tela'){tela();fecha()}
 else if(a==='bat'||a==='sobre'||a==='fa'||a==='fb'||a==='ajuda')abre(a)
 else if(a==='passeio')reve()
 else if(a==='base'){if(E.folha._baseA==='dirliga'&&temDir()){PK.dir.liga();ctl()}if(E.folha._volta)abre(E.folha._volta);else fecha()}
 else if(b.dataset.n){segue(b.dataset.n);fecha()}else if(b.dataset.b!=null){fecha();varre();PK.api.abrir(b.dataset.b)}
 else if(b.dataset.fa){PK.cmd.fantasma(b.dataset.fa,(PK.tabela().fantasma||{}).b);abre('mais')}else if(b.dataset.fb){PK.cmd.fantasma((PK.tabela().fantasma||{}).a,b.dataset.fb);abre('mais')}});
// deslizar para baixo fecha (pela alça ou pelo título)
{let y0=null,dy=0;E.folha.addEventListener('pointerdown',e=>{if(!e.target.closest('.alca,h2')||e.target.closest('button')||FMT==='bx')return;y0=e.clientY;dy=0;try{E.folha.setPointerCapture(e.pointerId)}catch(x){}});
 E.folha.addEventListener('pointermove',e=>{if(y0==null)return;dy=Math.max(0,e.clientY-y0);E.folha.style.transition='none';E.folha.style.transform=`translateY(${dy}px)`});
 const fim=()=>{if(y0==null)return;y0=null;E.folha.style.transition='';if(dy>60)fecha();else E.folha.style.transform=''};E.folha.addEventListener('pointerup',fim);E.folha.addEventListener('pointercancel',fim)}
// foco fica dentro da folha
E.folha.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const L=qa('button:not(:disabled),a[href],summary',E.folha);if(!L.length)return;const a=L[0],b=L[L.length-1];if(e.shiftKey&&(D.activeElement===a||D.activeElement===E.folha)){b.focus();e.preventDefault()}else if(!e.shiftKey&&D.activeElement===b){a.focus();e.preventDefault()}});

// ================= passeio e ajuda =================
// Passeio de primeira vez: um cartão pequeno acima da doca e um anel em volta de uma peça por vez. A corrida continua e tudo segue tocável.
// Começa sozinho na primeira corrida, depois da largada; nunca em teste automático (#parado ou navegador dirigido por programa). Marca: PK.opcao('passeio').
// Na Pista livre há uma versão curta, com o que existe ali (marca própria: 'passeio_pista'); o da corrida continua valendo para a primeira corrida.
const PAS={on:false,i:0,L:[],quer:false,querP:false,livre:false,tP:0,uM:0,k:''};
const naLivre=()=>PK.mode==='pista'&&!perto();
const passeioVisto=ch=>{try{return(PK.opcao?PK.opcao(ch,null):G.le('op.'+ch))==='1'}catch(e){return true}};
const semMapa=()=>PELE==='c'||PELE==='b'&&H.classList.contains('baixa'); // a pele B tira o mapa em tela baixa
const passos=()=>{if(PAS.livre)return[
 ['Pista livre',matchMedia('(pointer:coarse)').matches?'Arraste para girar em volta da pista e use dois dedos para aproximar.':'Arraste para girar em volta da pista e use a roda do mouse para aproximar.',null],
 ['Volta guiada','Uma volta inteira pela pista, com o nome de cada curva.',()=>q('[data-a=guia]',E.acoes)],
 ['Ver da cabine','A mesma volta, vista pelos olhos do piloto.',()=>q('[data-a=cab]',E.acoes)],
 ['Mais','Aqui você abre uma corrida ou o fantasma, muda a hora, a imagem e o som, e encontra a Ajuda.',()=>q('[data-a=mais]',E.acoes)]];
 const c=PELE==='c',b=PELE==='b';return[
 temDir()?['Diretor','Ligado, ele escolhe sozinho o piloto, a câmera e a velocidade, como na TV.',C.dir]:['Pilotos','Mostra todos os pilotos; toque num deles para a câmera seguir.',C.dir],
 ['Câmera','Escolha de onde assistir: TV, Na cola, Cabine, De cima ou Livre.',FMT==='pc'?C.camrow:C.cam],
 ['Pausa','Para a corrida e continua de onde parou.',C.play],
 ['Ritmo','Deixa a corrida mais lenta ou mais rápida; no Auto, ela corre nos trechos calmos e desacelera nos lances.',C.rit],
 ['Mais','Aqui ficam a bateria, o fantasma, a pista livre, a hora, a imagem, o som e a Ajuda.',C.mais],
 ['Linha do tempo','Arraste para ir a qualquer volta; cada losango é um momento, como uma ultrapassagem.',q('.tempo-w',E.doca)],
 b?['Frente e atrás','Quem está logo à frente e logo atrás do piloto, e a distância em segundos.',q('.b-rel',PB)]
 :c?['Ordem da corrida','A posição de cada um, do primeiro ao último; a faixa troca de página sozinha.',q('.c-fx',PF)]
 :['Torre','A ordem da corrida e o número do kart de cada um; toque para ver todos.',E.torre],
 semMapa()?null:['Mapa','Cada ponto é um kart; toque num ponto para a câmera seguir aquele piloto.',E.mapa]].filter(Boolean)};
E.pass.innerHTML='<div class="cp"><h3></h3><span class="ct"></span><p aria-live="polite"></p></div><div class="bp"><button type="button" class="bt g" data-a="pula">Pular</button><button type="button" class="bt a" data-a="prox">Próximo</button></div>';
const PE={h:q('h3',E.pass),c:q('.ct',E.pass),p:q('p',E.pass),pula:q('[data-a=pula]',E.pass),prox:q('[data-a=prox]',E.pass)};
function passo(i){PAS.i=i;const L=PAS.L,p=L[i],ul=i===L.length-1;pt(PE.h,p[0]);pt(PE.c,(i+1)+' de '+L.length);PE.c.setAttribute('aria-label','passo '+(i+1)+' de '+L.length);pt(PE.p,p[1]);pt(PE.prox,ul?'Entendi':'Próximo');
 R.dataset.pas=PAS.livre?'livre':p[2]===E.mapa?'mapa':p[2]===C.dir||E.doca.contains(p[2])?'doca':'ar';PAS.k='';miraPasso();
 if(!calmo.matches&&E.foco.animate)E.foco.animate([{opacity:0,transform:'scale(1.18)'},{opacity:1,transform:'none'}],{duration:260,easing:FORA})}
// o anel segue a peça: mede ao trocar de passo, ao mudar o tamanho da tela e, só enquanto o passeio está aberto, duas vezes por segundo
function miraPasso(){if(!PAS.on)return;PAS.uM=agora();const p2=PAS.L[PAS.i][2],e=typeof p2==='function'?p2():p2,s=seq(),cabe=!FOL&&!TIRA&&s!=='chegada';ve(E.pass,cabe);
 const r=cabe&&!(s==='replay'&&R.dataset.pas!=='doca')&&e&&e.isConnected&&getComputedStyle(e).visibility!=='hidden'?e.getBoundingClientRect():null;if(!r||r.width<4||r.height<4){ve(E.foco,false);return}
 const z=FMT==='pc'?(R.getBoundingClientRect().width/(R.clientWidth||1)||1):1,m=e===C.play?-2:3,x0=Math.max(2,r.left/z-m),y0=Math.max(2,r.top/z-m),x1=Math.min(LW/z-2,r.right/z+m),y1=Math.min(LH/z-2,r.bottom/z+m),k=[x0,y0,x1-x0,y1-y0].map(Math.round).join();
 if(PAS.k!==k){PAS.k=k;const f=E.foco.style;f.left=Math.round(x0)+'px';f.top=Math.round(y0)+'px';f.width=Math.round(x1-x0)+'px';f.height=Math.round(y1-y0)+'px'}ve(E.foco,true)}
function comeca(i){if(TIRA)tira(null);if(FOL)fecha();PAS.livre=naLivre();PAS[PAS.livre?'querP':'quer']=false;PAS.on=true;PAS.L=passos();clearTimeout(tAvi);ve(E.aviso,false);tg(R,'pas',true);doca(true);passo(cl(i||0,0,PAS.L.length-1));if(tecla)setTimeout(()=>{if(PAS.on)PE.prox.focus({preventScroll:true})},60)}
function encerra(fim,meio){ // meio = saiu sozinho antes de andar: não conta como visto
 if(!PAS.on)return;PAS.on=false;ve(E.pass,false);ve(E.foco,false);tg(R,'pas',false);delete R.dataset.pas;const ch=PAS.livre?'passeio_pista':'passeio';if(meio&&!PAS.i)PAS[PAS.livre?'querP':'quer']=!PARADO&&!navigator.webdriver;else if(!PARADO){try{if(PK.setOpcao)PK.setOpcao(ch,'1',true);else G.poe('op.'+ch,'1')}catch(e){}G.poe('dica1','1')}
 if(tecla&&E.pass.contains(D.activeElement))C.mais.focus({preventScroll:true});if(fim)avisa((PAS.livre?'':'Toque na tela para ver os <b>controles</b>. ')+'A Ajuda fica em <b>Mais</b>.',3800,true);PAS.livre=false;agenda()}
// "Rever o passeio": na Pista, a versão da Pista; se não estiver numa corrida, abre a corrida já andando; começa assim que as peças estiverem na tela
function reve(){fecha();const s=seq();if(PK.mode==='pista'){if(!naLivre())PK.cmd.camera('livre');GUIA=false;comeca(0);return}if(s==='corrida'||s==='replay'){comeca(0);return}PAS.quer=true;W.pista.go({mode:'replay',t:20,play:true});if(temDir())PK.dir.liga();ctl()}
E.pass.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.a==='pula')encerra(true);else if(PAS.i+1<PAS.L.length)passo(PAS.i+1);else encerra(true)});
aoMudarFmt.push(()=>{if(PAS.on){PAS.L=passos();PAS.i=Math.min(PAS.i,PAS.L.length-1);setTimeout(()=>{if(PAS.on)passo(PAS.i)},60)}});
if(!PARADO&&!navigator.webdriver&&!passeioVisto('passeio')){PAS.quer=true;PAS.querP=!passeioVisto('passeio_pista')}
function tiquePasseio(s,t){if(PAS.quer&&!PAS.on&&PK.mode==='replay'&&s==='corrida'&&t>=4.5&&!FOL&&!TIRA&&!TL.arr&&!R.classList.contains('carg'))comeca(0);
 else if(PAS.querP&&!PAS.on&&naLivre()&&!FOL&&!R.classList.contains('carg')){if(!PAS.tP)PAS.tP=agora();else if(agora()-PAS.tP>2500)comeca(0)} // espera: o app pode mandar abrir uma bateria logo depois da carga
 else if(PAS.on){if(PAS.livre?!naLivre():PK.mode!=='replay'||s==='resultado'||s==='abertura')encerra(false,true);else if(PAS.pele!==PELE){PAS.pele=PELE;PAS.L=passos();passo(Math.min(PAS.i,PAS.L.length-1))}else if(PAS.s!==s||agora()-PAS.uM>450){PAS.s=s;miraPasso()}}else{PAS.pele=PELE;PAS.tP=0}}

// Ajuda: o que cada botão e cada parte faz, em seções que abrem ao toque
const lin=(ic,n,tx)=>`<div class="aj"><i>${ic}</i><p><b>${n}</b> ${tx}</p></div>`;
function ajuda(){const b=PELE==='b',c=PELE==='c',dir=temDir(),sec=(t,L)=>`<details class="ajs"${t==='Botões de baixo'?' open':''}><summary><span>${t}</span>${I.seta}</summary>${L.filter(Boolean).join('')}</details>`;
 return{t:'Ajuda',s:'',volta:'mais',base:'Voltar',h:`<button type="button" class="bt a rev" data-a="passeio">${I.dir}Rever o passeio</button>`+
 sec('Botões de baixo',[
  dir?lin(I.dir,'Diretor','Ligado, escolhe sozinho o piloto, a câmera e a velocidade, e repete os lances em câmera lenta. Desligado, quem escolhe é você.'):lin(I.pil,'Pilotos','Mostra todos os pilotos. Toque num deles para a câmera seguir.'),
  lin(I.cam,'Câmera','Troca o lugar de onde você assiste.'+(dir?' Escolher uma câmera desliga o Diretor.':'')),
  lin(I.pausa,'Pausa','Para a corrida e continua de onde parou. No fim, o mesmo botão mostra a corrida de novo.'),
  lin('<em>1x</em>','Ritmo','A velocidade da corrida na tela. O número é a velocidade de agora.'),
  lin(I.mais,'Mais','Todo o resto: bateria, fantasma, pista livre, hora, imagem, som e esta ajuda.')])+
 sec('Linha do tempo',[
  lin(I.linha,'Arrastar','Leva a corrida para qualquer volta. Os tracinhos marcam as voltas do líder.'),
  lin('<u class="lo"></u>','Losango branco','Uma ultrapassagem.'),
  lin('<u class="lo am"></u>','Losango amarelo','Um momento do piloto que a câmera está seguindo.'),
  lin('<u class="lo rx"></u>','Losango roxo','A melhor volta da bateria.'),
  lin('<u class="lo er"></u>','Bolinha laranja','Um erro, como uma escapada da pista.'),
  lin('<u class="lo xa"></u>','Quadriculado','A chegada do vencedor.'),
  lin(I.prox,'Setas das pontas','Pulam para o momento anterior ou para o próximo.')])+
 sec('Câmeras',[lin(I.tv,'TV','Câmeras na beira da pista, como numa transmissão.'),lin(I.atras,'Na cola','Logo atrás do kart.'),lin(I.cabine,'Cabine','Os olhos do piloto.'),lin(I.cima,'De cima','A pista inteira vista do alto.'),lin(I.livre,'Livre','Você gira com um dedo e aproxima com dois.')])+
 sec('Ritmo',[lin('<em>Auto</em>','Auto','Corre nos trechos calmos e volta ao normal nos lances.'),lin('<em>½x</em>','Meia velocidade','Para ver um lance com calma.'),lin('<em>1x</em>','Normal','O tempo passa como na corrida de verdade.'),lin('<em>4x</em>','4x e 16x','Para adiantar a corrida.')])+
 sec('O que aparece na tela',[
  b?lin('<em>P3</em>','Posição','O número grande é a posição do piloto que você acompanha; embaixo, o número do kart e o nome.'):c?lin(I.lista,'Faixa do topo','A volta e a ordem da corrida. Ela troca de página sozinha até mostrar todos.'):lin(I.lista,'Torre','A ordem da corrida: posição, número do kart, nome e a distância para quem vem na frente. Toque para ver todos.'),
  b?lin(I.pil,'Frente e atrás','Quem está perto do piloto. Verde: ele está chegando no da frente. Vermelho: o de trás está chegando nele.'):'',
  semMapa()?'':lin(I.mapa,'Mapa','Cada ponto é um kart. Toque num ponto para seguir aquele piloto.'),
  dir?lin(I.selo,'Selo do diretor','Diz quem está escolhendo a imagem: o Diretor ou você (Câmera manual).'):'',
  b?'':lin(I.pil2,'Piloto na tela','Embaixo, o número do kart e o nome de quem a câmera segue. Toque para trocar de piloto.'),
  lin('<em>≈</em>','Reconstituição','Posição final, voltas e tempos são os da folha. O resto da corrida é estimado a partir deles.')])+
 sec('O que assistir',[lin(I.bandeira,'Corrida','A bateria inteira, da largada à chegada. Se houver mais de uma, troque logo abaixo, em Mais.'),lin(I.fant,'Fantasma','A melhor volta de dois pilotos, lado a lado. Você escolhe os dois em Mais.'),lin(I.curva,'Pista','A pista livre, sem corrida: olhe por todos os lados, faça a volta guiada ou veja da cabine.')])+
 sec('Hora, imagem e som',[lin(I.sol,'Hora','Dia, tarde ou noite, com os refletores acesos.'),lin(I.img,'Imagem','Automática se ajusta ao aparelho. Economia gasta menos bateria. Bonita mostra mais detalhe.'),somTem()?lin(I.som,'Som','Liga e desliga os motores e o ambiente.'):'',TCH?lin(I.tela,'Tela cheia','Esconde a barra do navegador.'):'',PELES.length>1?lin(I.dir,'Proposta','Três desenhos das informações na tela, para escolher um. A corrida é a mesma nos três.'):''])+
 sec('Toques na tela',[lin(I.toque,'Um toque','Mostra ou esconde os botões. Eles somem sozinhos.'),lin(I.ant,'Dois toques','Na esquerda, volta 10 segundos; na direita, avança 10.'),lin(I.pil2,'Toque num kart','A câmera passa a seguir aquele piloto.'),lin(I.pausa,'Segurar o dedo','Câmera lenta enquanto segura'+(dir?', com o Diretor desligado.':'.'))])}}

// ================= sequências: largada, tarjas, chegada, resultado, abertura =================
const L3={n:null,ate:0,sub:''},EV={ate:0},SEM={n:-2},LARG={ate:-1},VENC={ate:-1,de:-1,n:null},RES={h:null},AB={on:false,t0:0,dur:12,passo:-1,h:null},VISTAS=new Set();
let RESUMO=0,GUIA=false,tAnt=0,saltosA=-1,seqA='',liderFim=false,chegou=0,uPil=0;
const viu=id=>{if(id)VISTAS.add(id)};
function evento(k,html,cls,ms){pt(E.evK,k);if(E.evT._h!==html){E.evT._h=html;E.evT.innerHTML=html}E.evt.className='evt'+(cls?' '+cls:'')+(E.evt._cx?' x':'');ve(E.evt,true);EV.ate=agora()+(ms||4000)}
const ROT={ultrapassagem:'Ultrapassagem',lider:'Novo líder',melhor:'Melhor volta',ultima:'Última volta',erro:'Escapou',lado:'Lado a lado'};
function dispara(m){if(m.tipo==='largada'||m.tipo==='chegada'||m.tipo==='lado')return;const k=ROT[m.tipo];if(!k)return;const meu=m.a===PK.foc||m.b===PK.foc||(PK.eu&&(m.a===PK.eu||m.b===PK.eu));
 if(m.tipo==='ultrapassagem'&&!((m.peso||0)>=50||meu))return;if(m.tipo==='erro'&&!(m.fora||meu))return;evento(m.tipo==='erro'&&!m.fora?'Abriu demais':k,esc(m.texto||''),m.tipo==='melhor'?'rx':m.tipo==='erro'?'la':'');
 const i=TL.nav.indexOf(m),e=i>=0&&TL.mkE&&TL.mkE[i];if(e&&e.animate&&!calmo.matches)e.animate([{opacity:1},{opacity:.15},{opacity:1}],{duration:300})}
// papel picado: 60 peças, 2,5 s, só transform e opacity
function confete(){if(calmo.matches||!E.conf.animate)return;const c=E.conf;c.textContent='';let s=7;const r=()=>(s=s*16807%2147483647)/2147483647;
 for(let i=0;i<60;i++){const p=el('i','',null,c),x=r()*100,dx=(r()-.5)*120,rot=(r()*720-360)|0;p.style.left=x.toFixed(1)+'%';p.style.background=['#ffd500','#fff','#000','#ffd500'][i%4];
  p.animate([{transform:'translate3d(0,0,0) rotate(0deg)',opacity:1},{transform:`translate3d(${dx*.8}px,${LH*(.45+r()*.4)}px,0) rotate(${rot}deg)`,opacity:1,offset:.82},{transform:`translate3d(${dx}px,${LH*(.6+r()*.4)}px,0) rotate(${rot}deg)`,opacity:0}],{duration:2500,delay:r()*450,easing:'cubic-bezier(.2,.5,.6,1)',fill:'both'})}
 setTimeout(()=>{c.textContent=''},3200)}
function vencedor(){const h=heatD(),P=h[1],w=P[0],s=P[1],e=PK.eloDe(w.name),num=numDe(w.name,w.n),c=curto(w.name);
 const pl=q('.pl',E.venc),h1=q('h1',E.venc);pl.textContent=num;pl.className='pl'+(num.length>2?' n3':'');h1.textContent=c;h1.className=c.length>10?'xl':c.length>7?'lg':'';
 const dif=s&&!s.nc&&s.laps===w.laps&&isFinite(s.tot)&&isFinite(w.tot)?s.tot-w.tot:NaN;pt(q('.k span',E.venc),dif<.5?'Vencedor por '+dec1(Math.max(.1,dif))+' s':'Vencedor');
 q('p',E.venc).innerHTML=`${casco(e)}${[eloNome(e),kartTx(w.name,w.n)].filter(Boolean).join(' · ')} · <b>${vz(w.of)}</b><br>${w.best===h[2]?'melhor volta da bateria':'melhor volta'}: <b>${PK.f3(w.best)}</b>`;
 VENC.n=w.name;VENC.de=PK.tela+.4;VENC.ate=PK.tela+4.4;varre(true);setTimeout(confete,400)}
function resultado(){const tab=PK.tabela(),h=heatD();if(RES.h===tab.id+tab.linhas.length)return;RES.h=tab.id+tab.linhas.length;
 pt(q('.cab .t b',E.res),tab.titulo);pt(q('.cab .t span',E.res),[tab.data,vz(tab.voltas)].filter(Boolean).join(' · ')+(tab.teste?' · exemplo':''));
 const L=tab.linhas.slice().sort((a,b)=>a.pos-b.pos),w=L[0],cas=!calmo.matches;
 E.resL.innerHTML=L.map((l,i)=>{const dv=w.voltas-l.voltas,dt=!i||l.nc?NaN:l.total-w.total;const a=!i||l.nc?vz(l.voltas):dv>0?'+'+vz(dv):isFinite(dt)?'+'+PK.f3(dt)+' s':vz(l.voltas);
   return`<div class="rw${i?'':' v'}${l.nc?' nc':''}${cas?' cas':''}"${cas?` style="animation-delay:${i*40}ms"`:''}><b class="p">${l.nc?'NC':l.pos}</b><span class="nu" style="${corDe(l.nome)}">${esc(numDe(l.nome,l.kart))}</span><span class="nm${l.nome.length>14?' lg':''}"><span>${esc(l.nome)}</span>${casco(l.elo)}</span><span class="a">${a}${l.pen?`<small>−${l.pen} punição</small>`:''}</span><span class="m${l.mv?' mv':''}">${l.melhorTxt}</span></div>`}).join('')+
  tab.fora.map(f=>`<div class="rw nc fo"><b class="p">${f.pos||'NC'}</b><span class="nu" style="${corDe(f.nome)}"></span><span class="nm"><span>${esc(f.nome)}</span></span><span class="a">${esc(f.motivo||'')}</span></div>`).join('');
 E.resL.scrollTop=0;viu(tab.id)}
function acoes(tipo){if(E.acoes._k===tipo)return;E.acoes._k=tipo;const bs=PK.api.baterias?PK.api.baterias():[];
 E.acoes.innerHTML=tipo==='res'?(temDir()&&PK.dir.resumo?`<button type="button" class="bt a lg" data-a="resumo">${I.play}Melhores momentos · 1 min</button>`:'')+`<button type="button" class="bt${temDir()&&PK.dir.resumo?'':' a'}" data-a="denovo">${I.de_novo}Ver de novo</button>`+(EMB?`<button type="button" class="bt g" data-a="podio">Pódio 3D no app${I.seta}</button>`:bs.length>1?`<button type="button" class="bt g" data-a="bat">Outra bateria${I.seta}</button>`:`<button type="button" class="bt g" data-a="mais">${I.mais}Mais</button>`)
  :tipo==='pis'?`<button type="button" class="bt a lg" data-a="guia">${I.play}Volta guiada pela pista</button><button type="button" class="bt" data-a="cab">${I.cabine}Ver da cabine</button><button type="button" class="bt g" data-a="mais">${I.mais}Mais</button>`:''}
E.acoes.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
 if(a==='denovo'){RESUMO=0;deNovo()}else if(a==='resumo'){RES.h=null;if(PK.dir.resumo()){RESUMO=1;varre()}}else if(a==='podio'){if(PK.abreNoApp)PK.abreNoApp('podio:'+heatD()[3].id)}else if(a==='bat')abre('bat',b);else if(a==='mais')abre('mais',b)
 else if(a==='guia'){GUIA=true;W.pista.go({t:0,cam:'atras',play:true});PK.ritmo(1);avisa('Volta guiada: uma volta inteira, com o nome de cada curva.')}else if(a==='cab')camera('cabine')});
// "Pular" (abertura) e "Ligar o som" (até a pessoa escolher uma vez)
function pulo(){const s=seq(),ab=s==='abertura',se=somEst(),somP=se!=='indisponivel'&&!FOL&&(se==='toque'||(!(PK.som?PK.som.escolheu:G.le('som')!=null)&&!somOn()&&(ab||s==='largada'))),k=(ab?'p':'')+(somP?'s':'');
 if(E.pulo._k!==k){E.pulo._k=k;E.pulo.innerHTML=(somP?`<button type="button" class="som" data-a="som">${I.som}Ligar o som</button>`:'')+(ab?`<button type="button" data-a="pular">Pular${I.seta}</button>`:'')}ve(E.pulo,!!k)}
E.pulo.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.a==='som'){somLiga(true);avisa('Som ligado. A chave fica em Mais.',2200)}else{try{if(PK.dir.pula)PK.dir.pula();else PK.setSeq('largada')}catch(x){}}});
// abertura: cartão de título, grid fila por fila, piloto de quem está vendo
const vagaDe=d=>d.pl&&d.pl.vaga!=null?d.pl.vaga:d.pos-1;
function abertura(on){if(on&&!AB.on){const h=heatD(),id=h[3].id,P=h[1];AB.on=true;AB.t0=PK.tela;AB.passo=-1;AB.dur=PK.dir&&PK.dir.abertura&&PK.dir.abertura.dur||(VISTAS.has(id)?4:12);
  pt(q('.et',E.titulo),h[0]+(h[3].teste?' · exemplo':'')+' · reconstituição');q('h1',E.titulo).innerHTML='Kartódromo de<br>Várzea Grande';q('p',E.titulo).innerHTML=`<b>${P.length} pilotos</b> · ${vz(P[0].laps)}${h[3].data?' · '+esc(h[3].data):''}`;
  const eu=PK.eu,Gd=P.slice().sort((a,b)=>vagaDe(a)-vagaDe(b));tg(E.grade,'muitos',P.length>12);q('.g',E.grade).innerHTML=Gd.map((d,i)=>{const c=curto(d.name);return`<div class="c vz${d.name===eu?' eu':''}"><b class="p">${i+1}</b><span class="nu" style="${corDe(d.name)}">${esc(numDe(d.name,d.n))}</span><span class="nm${c.length>8?' lg':''}">${esc(c)}</span>${casco(PK.eloDe(d.name))}</div>`}).join('');AB.c=qa('.c',E.grade)}
 if(!on){if(AB.on){AB.on=false;ve(E.titulo,false);ve(E.grade,false);ve(E.sombra,false);viu(heatD()[3].id)}return}
 const t=PK.tela-AB.t0,curta=AB.dur<8,P=heatD()[1],filas=Math.ceil(P.length/2),tG=curta?2.6:4,tP=curta?99:9.5,pf=P.length>12?.6:.8;
 ve(E.sombra,t<(curta?4:tP));ve(E.titulo,t>=(curta?.6:.9)&&t<(curta?2.6:3.7));ve(E.grade,t>=tG&&t<tP);
 if(t>=tG&&t<tP){const f=curta?filas:Math.min(filas,1+Math.floor((t-tG)/pf));if(f!==AB.passo){AB.passo=f;AB.c.forEach((c,i)=>c.classList.toggle('vz',Math.floor(i/2)>=f));pt(q('small',E.grade),curta?'':f+'ª fila')}}
 return t>=tP}

// ================= peles B e C: mesmos dados, outro desenho =================
const kmhDe=k=>{const u=k.g.userData.q;if(!u)return 0;return Math.max(0,Math.round(u.kmh!=null&&isFinite(u.kmh)?u.kmh:u.v*(PK.TT/(k.lt||55))*(1000/PK.LEN)*3.6))};
const difK=(fr,tr)=>{const d=fr.s-tr.s;return d>=1?-Math.floor(d):Math.max(0,d)*(tr.lt||55)},difT=g=>g<0?vz(-g):dec1(g); // negativo = voltas inteiras
const BX={n:null,gF:null,gT:null,tS:0,trF:0,trT:0};
function linB(e,l,g,sinal){const c=e.children;pt(c[0],String(l.pos));pt(c[1],curto(l.nome));if(g!=null)pt(c[2],sinal+difT(g))}
function atualB(tab,foco,on,prog,dirTx,dirMan,ag){ve(PB,on);if(!on||!tab||!foco)return;const L=tab.linhas;let i=-1;for(let j=0;j<L.length;j++)if(L[j].nome===foco.n){i=j;break}if(i<0)return;
 const l=L[i],fr=i>0?kDe(L[i-1].nome):null,tr=i<L.length-1?kDe(L[i+1].nome):null,t=PK.t;
 pt(B.pos,String(l.pos));pt(B.de,'de '+L.length);tg(PB,'p2',l.pos>9);
 if(BX.n!==foco.n){BX.n=foco.n;BX.gF=BX.gT=null;BX.trF=BX.trT=0;BX.tS=ag;pt(B.num,numDe(foco.n,foco.d&&foco.d.n));pt(B.nome,curto(foco.n));B.eu.children[2].innerHTML=casco(PK.eloDe(foco.n));B.eu.children[2]._t=null}
 pt(B.vol,String(Math.max(1,tab.volta)));pt(B.volI,'/'+tab.voltas);if(B.bar._p!==prog){B.bar._p=prog;B.bar.style.transform=`scaleX(${prog})`}
 const gF=fr&&!foco.fim?difK(fr,foco):null,gT=tr&&!tr.fim?difK(foco,tr):null;
 // tendência: contra a amostra de 1 s atrás (verde = chegando no da frente; vermelho = o de trás chegando)
 if(ag-BX.tS>1000){BX.trF=gF!=null&&BX.gF!=null&&gF>=0&&BX.gF>=0?gF-BX.gF:0;BX.trT=gT!=null&&BX.gT!=null&&gT>=0&&BX.gT>=0?gT-BX.gT:0;BX.gF=gF;BX.gT=gT;BX.tS=ag}
 const vd=BX.trF<-.02&&t>0,vm=BX.trT<-.02&&t>0;
 tg(B.fr,'vz',!fr);if(fr){linB(B.fr,L[i-1],t<=0?null:gF,'−');if(t<=0||gF==null)pt(B.fr.children[2],'');tg(B.fr,'vd',vd)}
 pt(B.eu.children[0],String(l.pos));pt(B.eu.children[1],curto(l.nome));
 tg(B.tr,'vz',!tr);if(tr){linB(B.tr,L[i+1],t<=0?null:gT,'+');if(t<=0||gT==null)pt(B.tr.children[2],'');tg(B.tr,'vm',vm)}
 // diferença em destaque: para o da frente; o líder vê quem vem atrás
 if(foco.fim){pt(B.dS,'CHEGADA');pt(B.dB,l.pos+'º');tg(B.delta,'vd',false);tg(B.delta,'vm',false)}
 else if(t<=0){pt(B.dS,'LARGADA');pt(B.dB,'P'+l.pos);tg(B.delta,'vd',false);tg(B.delta,'vm',false)}
 else if(fr&&gF!=null){pt(B.dS,'PARA '+curto(fr.n).toUpperCase());pt(B.dB,'−'+difT(gF)+(gF>=0?' s':''));tg(B.delta,'vd',vd);tg(B.delta,'vm',false)}
 else if(tr&&gT!=null){pt(B.dS,'À FRENTE DE '+curto(tr.n).toUpperCase());pt(B.dB,'+'+difT(gT)+(gT>=0?' s':''));tg(B.delta,'vd',false);tg(B.delta,'vm',vm)}
 else{pt(B.dS,'LÍDER');pt(B.dB,'P1')}
 const v=foco.fim?0:t<0?0:kmhDe(foco),a=Math.round(cl(v/80,0,1)*50)*2;pt(B.v,String(v));if(B.arc._a!==a){B.arc._a=a;B.arc.setAttribute('stroke-dasharray',a+' 100')}
 const c=PK.curva(((foco.s%1)+1)%1);pt(B.cv,c?c.name:'Reta');tg(B.cvW,'reta',!c);
 pt(B.dir,dirTx||'');tg(B.dir,'man',dirMan);tg(B.dir,'vz',!dirTx)}
function medeFaixa(){const n=cl(Math.floor((LW-(FMT==='emp'?112:150))/(FMT==='pc'?136:FMT==='emp'?125:116)),2,9);if(n===FA.n)return;FA.n=n;FA.rol.innerHTML='<div class="it" role="listitem"><u></u><b></b><em></em></div>'.repeat(n);FA.its=[...FA.rol.children];FA.p=-1}
function atualC(tab,on,prog){ve(PF,on);if(!on||!tab)return;const L=tab.linhas,n=L.length,N=FA.n||2,pgs=Math.max(1,Math.ceil(n/N)),p=Math.floor(PK.tela/4)%pgs;
 if(p!==FA.p){const era=FA.p;FA.p=p;if(era>=0&&!calmo.matches&&FA.rol.animate)FA.rol.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:260,easing:FORA})}
 pt(FA.vB,PK.t<0?'Largada':Math.max(1,tab.volta)+'/'+tab.voltas);if(FA.pg._p!==prog){FA.pg._p=prog;FA.pg.style.transform=`scaleX(${prog})`}
 for(let j=0;j<N;j++){const e=FA.its[j],i=p*N+j;if(!e)break;if(i>=n){tg(e,'vz',true);continue}tg(e,'vz',false);const l=L[i],k=kDe(l.nome),ant=i>0?kDe(L[i-1].nome):null,c=e.children;
  let g='';if(l.estado==='chegou')g='chegou';else if(l.estado==='parou')g='parou';else if(l.estado==='pista'&&i>0&&k&&ant){const d=difK(ant,k);g='+'+difT(d)}
  pt(c[0],String(l.pos));pt(c[1],curto(l.nome));pt(c[2],g);tg(e,'eu',l.foco)}}

// ================= o tique: 10 vezes por segundo, no máximo (PK.HOOK.dom) =================
let nT=0;
function atual(){const ks=PK.ks;if(!ks.length)return;const mode=PK.mode,s=seq(),t=PK.t,ag=agora(),rep=mode==='replay',pe=perto(),dir=temDir();nT++;
 if(SUJO){SUJO=false;CURTO.clear();COR.clear();montaMapa();montaTorre();formato();montaTL();L3.n=null;RES.h=null;E.acoes._k=null;liderFim=false;chegou=0;saltosA=PK.saltos;tAnt=t;ctl();TW.era=false}
 const salto=PK.saltos!==saltosA,cont=PK.play&&!salto&&t>=tAnt&&t-tAnt<3;saltosA=PK.saltos;
 if(RESUMO){if(s==='resultado'){if(RESUMO===2)RESUMO=0}else{RESUMO=2;if(!PK.play||!dirOn())RESUMO=0;else if(salto&&t>12&&t-tAnt>8&&s==='corrida'){varre();avisa('Volta '+voltaEm(t),900)}}}
 if(s!==seqA){if(seqA==='resultado'||s==='resultado'||s==='replay'||seqA==='replay')varre();seqA=s;R.dataset.seq=s;if(!podeDoca())doca(false);else if(!PK.play)agenda();ctl()}
 const foco=kDe(PK.foc)||ks[0],emVenc=VENC.ate>PK.tela,abP=s==='abertura'?abertura(true):(abertura(false),false);
 // ---------- o que está em cena ----------
 const t3=rep&&(s==='corrida'||(s==='largada'&&t>=3)||(s==='chegada'&&!emVenc&&liderFim&&PK.tela>VENC.ate)),chip=rep&&(s==='corrida'||s==='largada'||(s==='chegada'&&t3))||(mode==='pista'&&pe);
 ve(E.tl,chip&&!emVenc&&(PELE==='a'||!t3||s==='chegada'&&PELE==='b'));ve(E.tr,(t3&&!emVenc&&s!=='chegada')||mode==='fantasma');tg(E.tl,'semt',!t3);
 const lento=rep&&(s==='replay'||(dir&&PK.dir.lento)||(s==='chegada'&&PK.rate<.9));if(lento)pt(E.seloR,s==='chegada'?'Chegada':'Replay');ve(E.selo,lento);
 ve(E.fT,mode==='fantasma');ve(E.fD,mode==='fantasma');
 // ---------- torre, chip e progresso ----------
 if(rep){const tab=(nT&1)||SEM.n>=0||salto?PK.tabela():null;
  if(tab){const ult=tab.volta>=tab.voltas&&tab.voltas>1&&s==='corrida';
   if(t<0){tg(E.cv,'tx',true);pt(E.cvB,'Largada')}else if(liderFim){tg(E.cv,'tx',true);pt(E.cvB,'Chegada')}else if(ult){tg(E.cv,'tx',true);pt(E.cvB,'Última volta')}else{tg(E.cv,'tx',false);pt(E.cvB,String(Math.max(1,tab.volta)));pt(E.cvI,'/'+tab.voltas)}
   pt(E.cbB,tab.titulo);pt(E.cbS,(tab.teste?'exemplo · ':'')+'reconstituição');
   if(PELE==='a')torre(tab,pe||dir,t3)}
  let p=0;for(let i=0;i<ks.length;i++){const k=ks[i];if(k.d&&k.d.laps)p=Math.max(p,k.s/k.d.laps)}p=Math.round(cl(p,0,1)*500)/500;if(E.prog._p!==p){E.prog._p=p;E.prog.style.transform=`scaleX(${p})`}
  if(PELE==='b'){const d=PK.dir,on=dir&&s==='corrida',man=on&&(!d.ligado||d.modo==='manual'),ro=on&&d.rotulo?d.rotulo():'';atualB(tab,foco,t3&&!emVenc&&s!=='chegada',p,!on?'':man?'Câmera manual':d.modo==='segue'?'Diretor · seguindo':'Diretor'+(ro?' · '+ro:''),man,ag)}
  else if(PELE==='c')atualC(tab,t3&&!emVenc,p)}
 else if(PELE!=='a'){ve(PB,false);ve(PF,false)}
 else if(mode==='pista'&&pe){tg(E.cv,'tx',true);pt(E.cvB,'Pista');pt(E.cbS,GUIA?'volta guiada':'passeio')}
 // ---------- curva e velocidade (só nas câmeras de perto) ----------
 let cuN='',kmh='';if(pe&&foco&&!foco.fim&&foco.g.userData.q){const u=foco.g.userData.q,p=((foco.s%1)+1)%1,v=t<0&&rep?0:Math.round(u.kmh!=null&&isFinite(u.kmh)?u.kmh:u.v*(PK.TT/(foco.lt||55))*(1000/PK.LEN)*3.6);kmh='≈'+Math.max(0,v)+' km/h';const c=PK.curva(p);cuN=c?c.name:'Reta'}
 pt(E.lgC,cuN);pt(E.lgV,kmh);if(mode==='pista'&&pe)pt(E.cbB,cuN);
 mapa(pe||dir?foco:null);
 // ---------- selo do diretor ----------
 if(dir&&rep&&s==='corrida'){const d=PK.dir,man=!d.ligado||d.modo==='manual',ro=d.rotulo?d.rotulo():'',tx=man?'Câmera manual':d.modo==='segue'?'Diretor · seguindo '+curto(d.alvo||PK.foc):'Diretor'+(ro?' · '+ro:'');pt(E.dirchip,tx);tg(E.dirchip,'man',man);ve(E.dirchip,true)}else ve(E.dirchip,false);
 // ---------- tarja do piloto ----------
 const l3on=rep&&s==='corrida'&&(pe||dir)&&foco&&!emVenc&&!TIRA||(s==='abertura'&&abP);
 if(l3on){const n=foco.n,d=foco.d;if(L3.n!==n){L3.n=n;L3.ate=Math.max(L3.ate,ag+5000);const num=numDe(n,d&&d.n),c=curto(n);pt(E.l3n,num);tg(E.l3n,'n3',num.length>2);pt(E.l3o,c);tg(E.l3o,'lg',c.length>9);L3.sub='';E.l3.setAttribute('aria-label',['Seguindo '+n,kartTx(n,d&&d.n)].filter(Boolean).join(', ')+'. Toque para ver todos os pilotos.')}
  let pos=1,gap='';for(let i=0;i<ks.length;i++)if(ks[i]!==foco&&(ks[i].s>foco.s+1e-6||(Math.abs(ks[i].s-foco.s)<=1e-6&&ks[i].d.pos<d.pos)))pos++;
  if(s==='abertura')gap=[kartTx(n,d.n),`larga em ${vagaDe(d)+1}º`,LW<350?'':'melhor '+PK.f3(d.best)].filter(Boolean).join(' · ');
  else if(foco.fim)gap='recebeu a bandeira';else if(t<=0)gap='no grid';else if(pos===1)gap='líder';else{let fr=null;for(let i=0;i<ks.length;i++){const z=ks[i];if(z!==foco&&z.s>foco.s&&(!fr||z.s<fr.s))fr=z}if(fr){const dd=fr.s-foco.s;const de=PELE==='c'?' de ':' atrás de ';gap=dd>=1?`${vz(Math.floor(dd))}${de}${curto(fr.n)}`:`${dec1(dd*(foco.lt||55))} s${de}${curto(fr.n)}`}}
  const e=PK.eloDe(n),sub=e+'|'+pos+'|'+gap;if(L3.sub!==sub){L3.sub=sub;E.l3s.innerHTML=`<i class="el">${casco(e)}${PK.dono&&n===PK.dono?'Majestade':eloNome(e)}<u>·</u></i>${s==='abertura'?'':`<b>P${pos}</b><u>·</u>`}<span>${esc(gap)}</span>`}
  tg(E.l3,'cp',s!=='abertura'&&(PELE==='c'||ag>L3.ate||(FMT==='emp'&&LH<640)))}
 ve(E.l3,!!l3on);
 // ---------- momentos: faixa de evento ----------
 if(rep&&cont&&s==='corrida'){while(TL.mi<TL.mom.length&&TL.mom[TL.mi].t<=t){dispara(TL.mom[TL.mi]);TL.mi++}}else if(salto||!cont)reMom();
 if(s==='replay'&&dir&&PK.dir.motivo&&PK.dir.motivo!=='Replay'){evento('Replay',esc(PK.dir.motivo),'',600)}
 if(mode==='pista'&&GUIA){const c=PK.curva(((foco.s%1)+1)%1);if(c){if(EV.c!==c.name){EV.c=c.name;evento(c.name,c.s>0?'à direita':'à esquerda','',2600)}}else EV.c='';if(t<tAnt-5||!pe){GUIA=false;if(pe)PK.cmd.camera('livre');avisa('Fim da volta guiada.',1800)}}
 if(EV.ate&&ag>EV.ate){EV.ate=0;ve(E.evt,false)}
 // ---------- largada: luzes e "Largou!" ----------
 {if(rep&&cont&&tAnt<0&&t>=0)LARG.ate=PK.tela+.9;const n=rep&&(s==='largada'||s==='corrida')?(t<0?cl(Math.floor(t+5)+1,0,5):t<1.2&&LARG.ate>PK.tela?0:-1):-1;if(n!==SEM.n){SEM.n=n;ve(E.semaf,n>=0);if(n>=0){const L=E.semaf.children;for(let i=0;i<5;i++)L[i].classList.toggle('on',i<n);E.semaf.setAttribute('aria-label',t<0?'Luzes de largada: '+n+' de 5':'Luzes apagadas: largou')}}
  ve(E.largou,LARG.ate>PK.tela&&rep&&t>=0&&t<4)}
 // ---------- chegada: vencedor, depois quem cruza ----------
 if(rep){const P=heatD()[1],w=kDe(P[0].name),f=!!(w&&w.fim);if(f&&!liderFim&&cont&&s!=='resultado')vencedor();else if(!f&&VENC.ate>0)VENC.ate=-1;liderFim=f;
  let c=0;for(let i=0;i<ks.length;i++)if(ks[i].fim)c++;if(c>chegou&&cont&&c>=2&&c<=3&&PK.tela>VENC.ate-1.5){const d=P[c-1],dif=d&&!d.nc&&d.laps===P[0].laps&&isFinite(d.tot)&&isFinite(P[0].tot)?'+'+PK.f3(d.tot-P[0].tot)+' s':d&&!d.nc?'+'+vz(P[0].of-d.of):'';if(d&&!d.nc)evento(c+'º',`<b>${esc(curto(d.name))}</b>${dif?' · '+dif:''}`,'',2000)}chegou=c}
 const vOn=VENC.ate>PK.tela&&PK.tela>=VENC.de&&rep&&s!=='resultado';ve(E.venc,vOn);
 // ---------- resultado, pista livre ----------
 const rOn=rep&&s==='resultado';if(rOn)resultado();ve(E.res,rOn);
 const pOn=mode==='pista'&&!pe;if(pOn)pt(q('p',E.pis),`${PK.CV.length} curvas · no sentido em que vocês correm`);ve(E.pis,pOn&&!FOL);
 if(rOn)acoes('res');else if(pOn)acoes('pis');ve(E.acoes,(rOn||pOn)&&!FOL);
 // ---------- fantasma ----------
 if(mode==='fantasma'&&(nT&1)){const f=PK.tabela().fantasma;if(f){const k=f.a+'|'+f.b;if(E.fT._k!==k){E.fT._k=k;const L=qa('.f-duo>div',E.fT);[[f.a,f.melhorA],[f.b,f.melhorB]].forEach((x,i)=>{const c=L[i].children;c[0].textContent=numDe(x[0]);c[0].setAttribute('style',corDe(x[0]));c[1].textContent=curto(x[0]);c[2].textContent=PK.f3(x[1])})}
   pt(q('.n',E.fD),f.dif.toFixed(2).replace('.',',')+' s');pt(q('small',E.fD),f.frente?`${curto(f.frente)} na frente${pe?' · você vê do kart de '+curto(PK.foc):''}`:'lado a lado');
   const p=Math.round(cl(t/TL.fim,0,1)*200)/200,pf=q('.pf',E.fD);if(pf._p!==p){pf._p=p;pf.setAttribute('d',`M0 30L${(300*p).toFixed(1)} ${(30-26*p).toFixed(1)}`)}}}
 enquadra();pulo();tempo();tiquePasseio(s,t);if(docaOn){ritmoTxt();if((nT&3)===0)ctl()}
 if(FOL==='pil'&&rep&&ag-uPil>1500&&!E.folha.contains(D.activeElement?.closest?.('.rw')||null)){uPil=ag;const st=q('.pai',E.folha).scrollTop;abreQuieto('pil',st)}
 tAnt=t}
function abreQuieto(n,st){const o=FOLHAS[n](),p=q('.pai',E.folha);if(p&&p._h!==o.h){p._h=o.h;p.innerHTML=o.h;p.scrollTop=st}}

// ================= ligações com o núcleo =================
// onde o assunto fica na tela (fração da largura e da altura; y positivo = mais para baixo). TV: abaixo da torre. Na cola o kart já nasce embaixo: sobe para não ficar atrás da tarja, e mais um pouco com a doca aberta. Cabine: sem desvio vertical.
let ENQK='';
const enquadra=()=>{const c=dirOn()&&PK.dir.cam||PK.cam,cola=c==='cola'||c==='atras',vn=c==='vencedor'||VENC.ate>PK.tela,k=(vn?'v':'')+PELE+FMT+(cola?'c':c==='cabine'?'b':'')+(cola&&docaOn?'d':'');if(ENQK===k)return;ENQK=k;
 const x=PELE!=='a'?0:FMT==='bx'?.07:FMT==='pc'?.05:0;let y=PELE==='a'?(FMT==='emp'?.08:FMT==='bx'?0:.02):PELE==='b'?(FMT==='emp'?.02:0):.03;
 if(vn)y=-.1;else if(c==='cabine')y=0;else if(cola)y=FMT==='pc'?0:(FMT==='emp'?-.03:-.04)-(docaOn?(PELE==='b'?.07:.055):0);
 try{PK.enquadre={x,y}}catch(e){}};
function formato(){medeTorre();medeFaixa();enquadra();H.classList.toggle('lado',FMT==='pc'&&PK.ks.length*32+90>LH-270);ctl()}
aoMudarFmt.push(formato);
PK.HOOK.setup.push(()=>{SUJO=true;GUIA=false;VENC.ate=-1;LARG.ate=-1;EV.ate=1;AB.on&&abertura(false);
 // fantasma: a câmera vai no kart de quem está atrás, para o rival aparecer na frente
 if(PK.mode==='fantasma'&&PK.filma){const ks=PK.ks;if(ks.length>1){const a=ks[0].n,b=ks[1].n;setTimeout(()=>{if(PK.mode==='fantasma'){PK.filma(0,PK.BEST[a]>PK.BEST[b]?a:b);PK.redraw()}},0)}}});
if(PK.HOOK.dados)PK.HOOK.dados.push(()=>{SUJO=true});
PK.HOOK.ui.push(()=>{ctl()});
if(PK.HOOK.corte)PK.HOOK.corte.push(c=>{enquadra();if(c.origem==='tv'||c.origem==='tempo')return;L3.ate=agora()+5000;ping()});
if(PK.HOOK.opcao)PK.HOOK.opcao.push((c,v)=>{if(c==='hud'&&v!==PELE)poePele(v,true)});
if(PK.luz&&PK.luz.aoMudar)PK.luz.aoMudar.push(()=>{H.classList.toggle('noite',horaDe()==='noite')});
PK.HOOK.dom.push(atual);
// contexto 3D perdido: véu e aviso curto; volta sozinho
{const c=PK.$('c');if(c){c.addEventListener('webglcontextlost',()=>ve(E.perdido,true));c.addEventListener('webglcontextrestored',()=>setTimeout(()=>ve(E.perdido,false),300))}}
for(const n of['fullscreenchange','webkitfullscreenchange'])D.addEventListener(n,()=>H.classList.toggle('exp',!!fsE()));

// ================= gestos no palco =================
{const cn=PK.$('c');let p0=null,ult=0,ux=0,uy=0,n=0,tSeg=0,lento=null,eraDoca=false,dupDoca=false;
 const soltaLento=()=>{clearTimeout(tSeg);if(lento!=null){PK.ritmo(lento);lento=null;ctl()}};
 cn.addEventListener('pointerdown',e=>{tecla=false;n++;if(n>1){p0=null;soltaLento();return}p0=[e.clientX,e.clientY,agora()];eraDoca=docaOn;if(D.activeElement&&D.activeElement!==D.body)try{D.activeElement.blur()}catch(x){}
  // segurar: câmera lenta enquanto o dedo está na tela (só com câmera manual: com o diretor no ar, segurar já impede o corte, e trocar o ritmo o faria refazer o roteiro)
  clearTimeout(tSeg);if(PK.mode==='replay'&&PK.play&&seq()==='corrida'&&!dirOn())tSeg=setTimeout(()=>{if(p0&&lento==null){lento=PK.ritmo();PK.ritmo(.35);p0[3]=1;ctl()}},350)});
 cn.addEventListener('pointermove',e=>{if(p0&&Math.hypot(e.clientX-p0[0],e.clientY-p0[1])>10&&lento==null)clearTimeout(tSeg)});
 const fim=()=>{n=Math.max(0,n-1)};cn.addEventListener('pointercancel',()=>{fim();p0=null;soltaLento()});
 cn.addEventListener('pointerup',e=>{fim();const p=p0;p0=null;const era=lento!=null;soltaLento();const a=agora();if(!p||era||a-p[2]>350||Math.hypot(e.clientX-p[0],e.clientY-p[1])>10||e.button>0)return;
  const rato=e.pointerType==='mouse',dup=a-ult<300&&Math.hypot(e.clientX-ux,e.clientY-uy)<30;
  if(dup){ult=0;if(rato&&TCH){tela();return}
   // dois toques: volta ou avança 10 s; desfaz o mostrar/esconder do primeiro toque
   const d=e.clientX<LW/2?-10:10;ir(PK.t+d);const s=E.salto;pt(s,(d<0?'−':'+')+'10 s');s.className='salto '+(d<0?'e':'d')+(s._cx?' x':'');ve(s,true);clearTimeout(s._tm);s._tm=setTimeout(()=>ve(s,false),500);if(dupDoca)agenda();else doca(false);return}
  ult=a;ux=e.clientX;uy=e.clientY;dupDoca=eraDoca;
  if(FOL||TIRA){tira(null);return}
  // toque num kart (ou na etiqueta dele): a câmera segue
  if(PK.mode==='replay'&&seq()==='corrida'&&PK.naTela){let b=-1,bd=1e9;for(let i=0;i<PK.ks.length;i++){if(PK.ks[i].fim)continue;const s=PK.naTela(i);if(!s||!s.dentro)continue;const dx=Math.abs(e.clientX-s.x),dy=e.clientY-s.y;if(dx<=22&&dy>=-46&&dy<=18){const dd=dx+Math.abs(dy+10);if(dd<bd){bd=dd;b=i}}}
   if(b>=0&&PK.ks[b].n!==PK.foc){segue(PK.ks[b].n);avisa('Seguindo '+curto(PK.ks[b].n),1400);agenda();return}}
  if(rato||!eraDoca)agenda();else doca(false)});
 let mx=-1,my=-1;D.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.clientX===mx&&e.clientY===my)return;mx=e.clientX;my=e.clientY;if(!docaOn||!segura())agenda(3000)},{passive:true})}
R.addEventListener('pointerdown',()=>{tecla=false;agenda()},true);
E.l3.addEventListener('click',()=>abre('pil',E.l3));
{let y0=null;E.l3.addEventListener('pointerdown',e=>{y0=e.clientY});E.l3.addEventListener('pointerup',e=>{if(y0!=null&&y0-e.clientY>24)abre('pil',E.l3);y0=null})}

// ================= teclado =================
let sp=false;
D.addEventListener('keydown',e=>{if(e.key==='Tab'){tecla=true;agenda()}if(e.ctrlKey||e.metaKey||e.altKey)return;const a=D.activeElement,tgn=a&&a.tagName,k=e.key;
 if(k==='Escape'){if(FOL){if(E.folha._volta)abre(E.folha._volta);else fecha();e.preventDefault()}else if(TIRA)tira(null,TIRA==='cam'?C.cam:C.rit);else if(PAS.on)encerra(true);else doca(false);return}
 if(tgn==='SELECT'||tgn==='TEXTAREA'||tgn==='INPUT')return;if(FOL)return;
 if(k===' '){if(tecla&&(tgn==='BUTTON'||tgn==='A'))return;e.preventDefault();if(e.repeat)return;sp=true;toca()}
 else if(/^[1-5]$/.test(k)){camera(CAMS[k-1][0]);agenda()}
 else if(k==='ArrowLeft'||k==='ArrowRight'){e.preventDefault();const s=k==='ArrowLeft'?-1:1;if(e.shiftKey)pulaMom(s);else ir(PK.t+s*10);agenda()}
 else if(e.repeat)return;
 else if(/^d$/i.test(k)){if(temDir()&&PK.mode==='replay'){PK.dir.ligado?PK.dir.manual(PK.cam):PK.dir.liga();avisa(PK.dir.ligado?'Diretor de TV ligado.':'Câmera manual.',1600);ctl()}}
 else if(/^r$/i.test(k)){const L=(PK.mode==='replay'?RITS:RITS.slice(1,3)).map(x=>x[0]),i=L.indexOf(PK.ritmo());PK.ritmo(L[(i+1)%L.length]);ctl();avisa('Ritmo: '+ritTxt(PK.ritmo()),1200)}
 else if(/^n$/i.test(k)){horaSet(horaDe()==='noite'?'dia':'noite')}else if(/^m$/i.test(k)){if(somTem())somLiga(!somOn())}else if(/^f$/i.test(k))tela()});
D.addEventListener('keyup',e=>{if(e.key===' '&&sp){sp=false;e.preventDefault()}});

// ================= partida =================
poePele(PELE,true);ENQK='';enquadra();ctl();
if(PK.som&&PK.som.aoMudar&&PK.som.aoMudar.push)PK.som.aoMudar.push(()=>{pulo();const b=FOL==='mais'&&q('[data-a=som]',E.folha);if(b)b.setAttribute('aria-checked',somOn())});
const pronto=()=>{R.classList.remove('carg');varre();atual();if(!PK.play||PARADO)agenda();
 if(!G.le('dica1')&&!PARADO&&!PAS.quer){setTimeout(()=>{if(docaOn||FOL||PAS.on)return;const a=E.aviso;a.innerHTML=`${I.toque}<span>Toque na tela para ver os <b>controles</b></span>`;a._t=null;tg(a,'dica',true);ve(a,true);clearTimeout(tAvi);tAvi=setTimeout(()=>ve(a,false),3000);G.poe('dica1','1')},1400)}};
if(PK.HOOK.pronto)PK.HOOK.pronto.push(pronto);else pronto();
W.HUD={avisa,estado,tela,credito:h=>{if(h&&!CRED.includes(h))CRED.push(String(h))},abrirAjustes:()=>abre('mais'),abrirSobre:()=>abre('sobre'),expandir(){},get expandido(){return !!fsE()},atual,
 // só para o laboratório (fotos e testes): forçar estados sem mexer no núcleo
 lab:{limpa:()=>{clearTimeout(tAvi);ve(E.aviso,false);EV.ate=1;VENC.ate=-1;E.conf.textContent=''},doca:v=>{clearTimeout(tDoca);doca(v)},abre,fecha,tira,ir,pulaMom,seq:v=>{SEQF=v||null},evento,vencedor,confete,varre,pele:poePele,peles:PELES,estado:()=>({pele:PELE,doca:docaOn,folha:FOL,tira:TIRA,seq:seq(),fmt:FMT,passeio:PAS.on?PAS.i:-1,quer:PAS.quer}),passeio:i=>{i==null||i<0?encerra(false):PAS.on?passo(Math.min(i,PAS.L.length-1)):(PAS.pele=PELE,comeca(i))},passos:()=>passos().map(p=>p[0]),
  primeira:()=>{const a=E.aviso;a.innerHTML=`${I.toque}<span>Toque na tela para ver os <b>controles</b></span>`;a._t=null;tg(a,'dica',true);ve(a,true)},perdido:v=>ve(E.perdido,v),abertura:(t,dur)=>{SEQF='abertura';AB.on=false;abertura(true);AB.dur=dur||12;AB.t0=PK.tela-t;return abertura(true)}}};
})();
