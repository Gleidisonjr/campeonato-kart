// m_render.js — pipeline de renderização, pós-processamento, níveis de qualidade e governador invisível (mira a tela real).
// Carregar por ÚLTIMO (depois de todos os módulos). m_qual.js vai logo depois do script principal.
//
// Caminho por nível
//   0 Baixa : direto na tela (R.render), nenhum passe de tela cheia. Pixel ratio até 1,5 x escala.
//   1 Média : igual ao 0 (mesmos shaders: trocar 0 <-> 1 não compila nada), pixel ratio até 2 x escala. O contraste e a
//             saturação que a composição faria já vêm na curva de cor do material (m_luz.js, "caminho leve").
//   2 Alta  : cena HDR (RGBA16F, MSAA 4x), oclusão de ambiente em 1/2 resolução, bloom, foco/borrão leves, FXAA + nitidez. Até 2.
//   3 Ultra : igual, com mais amostras; pixel ratio nativo (4K em monitor 4K).
//   CELULAR (PK.render.celular; `cel` no endereço força): os 4 níveis desenham direto na tela, com o antialias do canvas e o caminho leve
//             do m_luz.js. Nenhum alvo HDR, oclusão, bloom ou FXAA. Pixel ratio 1,5 / 1,75 / 2 / 2, com teto de megapixels.
//   A escala (100% a 50%) muda o tamanho do desenho: nos níveis 0/1 a própria tela, nos 2/3 só os alvos internos.
//
// PK.post — ajustável em tempo real, lido a cada quadro:
//   auto                       true: este módulo troca entre presets.dia e presets.noite. Quem quiser calibrar põe auto=false.
//   bloom:{forca,limiar,raio}  forca 0..1; limiar em luz já exposta (1 = branco da tela); raio 0..1 (espalhamento)
//   ao:{forca,raio}            forca 0..2; raio em metros (cresce sozinho com a distância)
//   cor:{contraste,saturacao,temperatura}   1, 1, 0 = neutro; temperatura + esquenta, - esfria (-1..1)
//   vinheta, nitidez           0..1
//   foco, borrao               0..1 (profundidade de campo na TV; borrão de movimento em Atrás/Cabine)
// Exposição: R.toneMappingExposure. Curva: R.toneMapping (ACES, AgX, Reinhard, Cineon, Linear). Neblina: S.fog (a cor é
// convertida para sair na tela com o brilho do desenho direto).
// PK.qual.modo('auto'|0..3) escolhe como o seletor; PK.qual.escala = escala atual (também em PK.perf.escala).
//
// Convenção: o canal alfa do alvo da cena é a fração de "luz de cena". Material opaco com toneMapped:false grava alfa 0 e
// sai com a cor exata (telão, placas). ShaderMaterial opaco próprio deve gravar alfa 1.
(function(){'use strict';
const PK=window.PK;if(!PK||PK.post)return;
const {T3,S,R,C,HOOK}=PK,Q=PK.qual,gl=R.getContext(),PARADO=location.hash.includes('parado');
const REDUZ=matchMedia('(prefers-reduced-motion:reduce)');
const info=Q.info||(Q.info={gpu:'',toque:false,inicial:2,teto:3,parado:PARADO});

// ================= parâmetros =================
const PRE={dia:{bloom:{forca:.22,limiar:1.35,raio:.6},ao:{forca:1,raio:.9},cor:{contraste:1.05,saturacao:1.07,temperatura:.04},vinheta:.16,nitidez:.35},
 noite:{bloom:{forca:.4,limiar:.85,raio:.75},ao:{forca:.8,raio:.9},cor:{contraste:1.03,saturacao:1.05,temperatura:-.03},vinheta:.22,nitidez:.3}};
const P=PK.post={auto:true,presets:PRE,bloom:{...PRE.dia.bloom},ao:{...PRE.dia.ao},cor:{...PRE.dia.cor},vinheta:.16,nitidez:.35,foco:.6,borrao:.6};
P.usar=n=>{const p=PRE[n];if(!p)return;Object.assign(P.bloom,p.bloom);Object.assign(P.ao,p.ao);Object.assign(P.cor,p.cor);P.vinheta=p.vinheta;P.nitidez=p.nitidez};
if(PK.noite){PK.noite.aoMudar.push(on=>{if(P.auto)P.usar(on?'noite':'dia');pula(1500)});if(PK.noite.on)P.usar('noite')}
const NIV=PK.render&&PK.render.celular?[{pr:1.5,pp:0,esc:.5},{pr:1.75,pp:0,esc:.6},{pr:2,pp:0,esc:.6},{pr:2,pp:0,esc:.6}]:[{pr:1.5,pp:0,esc:.5},{pr:2,pp:0,esc:.7},{pr:2,pp:1,ms:4,fundo:1,ao:10,taps:8,bdiv:2,bn:5,fx:1,esc:.6},{pr:9,pp:1,ms:4,fundo:1,ao:16,taps:14,bdiv:2,bn:6,fx:1,esc:.6}];
const CEL=!!(PK.render&&PK.render.celular);
const PXMAX=CEL?[.95e6,1.2e6,1.5e6,1.9e6]:[2.1e6,3.7e6,9e6,9e6]; // teto de pixels desenhados por nível (4K = 8,3 milhões)

// ================= suporte =================
let simples=!R.capabilities.isWebGL2,msMax=0;
if(!simples){if(!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')))simples=true;
 else try{const v=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES);msMax=v&&v.length?v[0]:0}catch(e){msMax=0}}

// ================= passes de tela cheia =================
const quad=new T3.Mesh(new T3.BufferGeometry(),null),qc=new T3.OrthographicCamera(-1,1,1,-1,0,1);
quad.geometry.setAttribute('position',new T3.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));quad.frustumCulled=false;quad.matrixAutoUpdate=false;
const passa=(m,rt)=>{quad.material=m;R.setRenderTarget(rt);R.render(quad,qc)};
const V2=T3.Vector2,V3=T3.Vector3,V4=T3.Vector4;
const VS='varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const mat=(nome,fs,u,def={},o={})=>new T3.ShaderMaterial({name:'pp_'+nome,vertexShader:VS,fragmentShader:'precision highp sampler2D;varying vec2 vUv;\n'+fs,uniforms:u,defines:def,depthTest:false,depthWrite:false,toneMapped:false,fog:false,blending:T3.NoBlending,...o});
const u=v=>({value:v});
// uniforms compartilhados
const G={tC:u(null),tD:u(null),tB:u(null),tA:u(null),uTx:u(new V2()),uTxA:u(new V2()),uPrj:u(new V4()),uInv:u(new V2()),uExp:u(1),uFog:u(new V2(1e5,2e5))};
const FUNDO=`uniform sampler2D tD;uniform vec4 uPrj;uniform vec2 uInv;
float lin(vec2 q){return uPrj.w/(texture2D(tD,q).x*2.-1.+uPrj.z);}
vec3 vpos(vec2 q,float z){return vec3((q*2.-1.)*uInv*z,-z);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
// --- oclusão de ambiente (estimador do SAO, McGuire 2012; normal pela profundidade), metade da resolução; guarda (ao, z)
const mAO=mat('ao',FUNDO+`uniform vec2 uTx,uFog;uniform float uR,uF;
vec2 sn(vec2 q){return (floor(q/uTx+.25)+.5)*uTx;}
void main(){vec2 c0=sn(vUv);float z=lin(c0);if(z>uFog.y){gl_FragColor=vec4(1.,z,0.,1.);return;}
vec3 p=vpos(c0,z);vec2 dx=vec2(uTx.x,0.),dy=vec2(0.,uTx.y);
vec3 a=vpos(c0+dx,lin(c0+dx))-p,b=p-vpos(c0-dx,lin(c0-dx)),c=vpos(c0+dy,lin(c0+dy))-p,d=p-vpos(c0-dy,lin(c0-dy));
vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
float r=max(uR,z*.014),k=uPrj.y*.5/z,rp=min(r*k,.13);r=rp/k;float r2=r*r,s=0.,g=ign(gl_FragCoord.xy),bi=.012+z*.0018;
vec2 asp=vec2(uPrj.y>0.?uPrj.x/uPrj.y:1.,1.);
for(int i=0;i<AMO;i++){float t=(float(i)+.3+g*.7)/float(AMO),an=t*TURN+g*6.2832;vec2 q=sn(c0+vec2(cos(an),sin(an))*asp*rp*t);
 vec3 v=vpos(q,lin(q))-p;float vv=dot(v,v),vn=dot(v,n),f=max(r2-vv,0.)/r2;s+=f*f*f*max((vn-bi)/(vv+.01*r2),0.);}
float ao=max(0.,1.-s*r*uF*3.4/float(AMO));
gl_FragColor=vec4(mix(ao,1.,smoothstep(uFog.x*.6,uFog.y*.8,z)),z,0.,1.);}`,{tD:G.tD,uPrj:G.uPrj,uInv:G.uInv,uTx:G.uTx,uFog:G.uFog,uR:u(1),uF:u(1)},{AMO:10,TURN:'21.99'});
const mAB=mat('ao_borra',`uniform sampler2D tA;uniform vec2 uDir;
void main(){vec2 c=texture2D(tA,vUv).xy;float s=c.x*.3,w=.3;for(int i=-3;i<=3;i++){if(i==0)continue;vec2 q=texture2D(tA,vUv+uDir*float(i)).xy;float k=(.3-.055*abs(float(i)))*max(0.,1.-abs(q.y-c.y)/(c.y*.025+.03));s+=q.x*k;w+=k;}gl_FragColor=vec4(s/w,c.y,0.,1.);}`,{tA:u(null),uDir:u(new V2())});
// --- bloom: filtro de brilho + cadeia dual (Kawase) para baixo e para cima
const mBF=mat('brilho',`uniform sampler2D tC;uniform vec2 uTx;uniform float uExp,uLim;
vec4 s(vec2 o){vec3 c=texture2D(tC,vUv+o*uTx).rgb;if(isnan(c.r+c.g+c.b))c=vec3(0.);c=min(max(c,0.)*uExp,vec3(24.));float b=max(c.r,max(c.g,c.b)),kn=uLim*.35,q=clamp(b-uLim+kn,0.,2.*kn);q=q*q/(4.*kn);c*=max(q,b-uLim)/max(b,1e-4);return vec4(c,1.)/(1.+max(c.r,max(c.g,c.b)));}
void main(){vec4 c=s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.));gl_FragColor=vec4(c.rgb/c.a,1.);}`,{tC:G.tC,uTx:G.uTx,uExp:G.uExp,uLim:u(1)});
const mBD=mat('bloom_desce',`uniform sampler2D t;uniform vec2 h;void main(){gl_FragColor=vec4((texture2D(t,vUv).rgb*4.+texture2D(t,vUv+h).rgb+texture2D(t,vUv-h).rgb+texture2D(t,vUv+vec2(h.x,-h.y)).rgb+texture2D(t,vUv-vec2(h.x,-h.y)).rgb)/8.,1.);}`,{t:u(null),h:u(new V2())});
const mBU=mat('bloom_sobe',`uniform sampler2D t;uniform vec2 h;uniform float k;void main(){vec2 d=h*.5;vec3 c=texture2D(t,vUv+vec2(-h.x,0.)).rgb+texture2D(t,vUv+vec2(h.x,0.)).rgb+texture2D(t,vUv+vec2(0.,h.y)).rgb+texture2D(t,vUv-vec2(0.,h.y)).rgb+2.*(texture2D(t,vUv+d).rgb+texture2D(t,vUv-d).rgb+texture2D(t,vUv+vec2(d.x,-d.y)).rgb+texture2D(t,vUv-vec2(d.x,-d.y)).rgb);gl_FragColor=vec4(c*k/12.,1.);}`,{t:u(null),h:u(new V2()),k:u(1)},{},{blending:T3.CustomBlending,blendSrc:T3.OneFactor,blendDst:T3.OneFactor,blendSrcAlpha:T3.ZeroFactor,blendDstAlpha:T3.OneFactor});
// --- composição: foco/borrão, AO, bloom, exposição, curva, cor, vinheta
const TOM={[T3.NoToneMapping]:'(',[T3.LinearToneMapping]:'LinearToneMapping(',[T3.ReinhardToneMapping]:'ReinhardToneMapping(',[T3.CineonToneMapping]:'OptimizedCineonToneMapping(',[T3.ACESFilmicToneMapping]:'ACESFilmicToneMapping(',[T3.AgXToneMapping]:'AgXToneMapping('};
const cu={tC:G.tC,tD:G.tD,tB:G.tB,tA:G.tA,uTx:G.uTx,uTxA:G.uTxA,uPrj:G.uPrj,uInv:G.uInv,toneMappingExposure:G.uExp,uBl:u(0),uCor:u(new V4(1,1,0,0)),uModo:u(0),uFoco:u(new V3()),uCW:u(new T3.Matrix4()),uPV:u(new T3.Matrix4()),uK:u([new V4(),new V4(),new V4(),new V4()]),uVel:u(0)};
const COMP=`#include <common>
#include <tonemapping_pars_fragment>
uniform sampler2D tC,tB;uniform vec2 uTx;uniform float uBl;uniform vec4 uCor;
#ifdef FUNDO
${FUNDO}uniform sampler2D tA;uniform vec2 uTxA;uniform int uModo;uniform vec3 uFoco;uniform mat4 uCW,uPV;uniform vec4 uK[4];uniform float uVel;
float coc(float z){return uFoco.y*min(max(abs(z-uFoco.x)/z-.1,0.)*1.3,1.);}
bool noKart(vec3 w){for(int i=0;i<4;i++){vec2 d=w.xz-uK[i].xy;if(dot(d,d)<uK[i].z&&w.y>.07&&w.y<2.2)return true;}return false;}
vec3 mundo(vec2 q){return (uCW*vec4(vpos(q,lin(q)),1.)).xyz;}
#endif
void main(){vec4 c=texture2D(tC,vUv);if(isnan(c.r+c.g+c.b))c=vec4(0.,0.,0.,1.);
#ifdef FUNDO
float z=lin(vUv);
if(uModo==1){float r=coc(z);if(r>.6){vec4 s=c;float w=1.;for(int i=0;i<TAPS;i++){float t=sqrt((float(i)+.6)/float(TAPS)),a=float(i)*2.39996;vec2 q=vUv+vec2(cos(a),sin(a))*t*r*uTx;float k=clamp(coc(lin(q))-t*r+1.,0.02,1.);s+=texture2D(tC,q)*k;w+=k;}c=s/w;}}
else if(uModo==2){vec3 w=(uCW*vec4(vpos(vUv,z),1.)).xyz;if(!noKart(w)){vec4 pc=uPV*vec4(w,1.);if(pc.w>.05){vec2 v=(vUv-(pc.xy/pc.w*.5+.5))*uVel;float l=length(v/uTx);v*=min(1.,.03/max(length(v),1e-6));
 if(l>1.2){vec4 s=c;float n=1.,g=ign(gl_FragCoord.xy)-.5;for(int i=0;i<TAPS;i++){vec2 q=vUv+v*((float(i)+.5+g)/float(TAPS)-.5);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||noKart(mundo(q)))continue;s+=texture2D(tC,q);n+=1.;}c=s/n;}}}}
#endif
float a=clamp(c.a,0.,1.);c.rgb=min(max(c.rgb,0.),vec3(4e3));
#ifdef FUNDO
{vec2 g=vUv/uTxA-.5,f=fract(g),b=(floor(g)+.5)*uTxA;vec4 bw=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y);float s=0.,w=0.;
vec2 q;float k;
q=texture2D(tA,b).xy;k=(bw.x+.01)/(1e-3+abs(q.y-z)/z);s+=q.x*k;w+=k;q=texture2D(tA,b+vec2(uTxA.x,0.)).xy;k=(bw.y+.01)/(1e-3+abs(q.y-z)/z);s+=q.x*k;w+=k;
q=texture2D(tA,b+vec2(0.,uTxA.y)).xy;k=(bw.z+.01)/(1e-3+abs(q.y-z)/z);s+=q.x*k;w+=k;q=texture2D(tA,b+uTxA).xy;k=(bw.w+.01)/(1e-3+abs(q.y-z)/z);s+=q.x*k;w+=k;
float ao=s/w,l=dot(c.rgb,vec3(.2126,.7152,.0722))*toneMappingExposure;
#ifdef VERAO
gl_FragColor=vec4(vec3(ao),1.);return;
#endif
ao=mix(ao,1.,.4*smoothstep(.5,1.8,l));c.rgb*=mix(1.,ao,a);}
#endif
vec3 bl=texture2D(tB,vUv).rgb*uBl;
vec3 t=TOM c.rgb+bl/max(toneMappingExposure,1e-3));
t*=vec3(1.+.1*uCor.z,1.,1.-.1*uCor.z);
vec3 cru=min(c.rgb+bl*.5,vec3(1.));t=mix(cru,t,a);
t=sRGBTransferOETF(vec4(clamp(t,0.,1.),1.)).rgb;
vec3 y=vec3(dot(t,vec3(.299,.587,.114)));t=mix(t,mix(y,t,uCor.y),a);t=mix(t,(t-.4)*uCor.x+.4,a);
vec2 e=vUv-.5;t*=1.-uCor.w*smoothstep(.12,.62,dot(e,e)*1.25);
t=clamp(t,0.,1.);
#ifdef DITHER
t+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
#endif
#ifdef DITHER
gl_FragColor=vec4(t,1.);
#else
gl_FragColor=vec4(t,dot(t,vec3(.299,.587,.114)));
#endif
}`;
const OETF='vec4 sRGBTransferOETF(vec4 v){return vec4(mix(pow(v.rgb,vec3(.41666))*1.055-.055,v.rgb*12.92,vec3(lessThanEqual(v.rgb,vec3(.0031308)))),v.a);}\n';
let mCO=null,coCh='';
const compoe=n=>{const tm=TOM[R.toneMapping]||TOM[T3.ACESFilmicToneMapping],ch=n+tm+(P.verAO?1:0);if(ch===coCh)return mCO;coCh=ch;mCO&&mCO.dispose();const L=NIV[n],d={TOM:tm};if(L.fundo){d.FUNDO=1;d.TAPS=L.taps;if(P.verAO)d.VERAO=1}if(!L.fx)d.DITHER=1;
 // o three já declara sRGBTransferOETF no prefixo dos fragmentos (r160); só declara aqui se faltar
 return mCO=mat('comp',(T3.ShaderChunk.colorspace_pars_fragment.includes('sRGBTransferOETF')?'':OETF)+COMP,cu,d)};
// --- saída: FXAA nas bordas, nitidez no resto, ampliação para a tela e pontilhado contra faixas no céu
const mFX=mat('saida',`uniform sampler2D t;uniform vec2 h;uniform float uN;
void main(){vec4 m=texture2D(t,vUv),n=texture2D(t,vUv+vec2(0.,h.y)),s=texture2D(t,vUv-vec2(0.,h.y)),e=texture2D(t,vUv+vec2(h.x,0.)),o=texture2D(t,vUv-vec2(h.x,0.));
float ne=texture2D(t,vUv+h*.5).a,so=texture2D(t,vUv-h*.5).a,no=texture2D(t,vUv+vec2(-h.x,h.y)*.5).a,se=texture2D(t,vUv+vec2(h.x,-h.y)*.5).a;
float mn=min(m.a,min(min(n.a,s.a),min(e.a,o.a))),mx=max(m.a,max(max(n.a,s.a),max(e.a,o.a))),am=mx-mn;
vec3 mi=min(m.rgb,min(min(n.rgb,s.rgb),min(e.rgb,o.rgb))),ma=max(m.rgb,max(max(n.rgb,s.rgb),max(e.rgb,o.rgb)));
vec3 sh=clamp(m.rgb+(m.rgb*4.-n.rgb-s.rgb-e.rgb-o.rgb)*uN*.28,mi-.04,ma+.04);
vec2 d=vec2((so+se)-(no+ne),(ne+se)-(no+so));float r=max((ne+no+so+se)*.03125,.0078);d=clamp(d/(min(abs(d.x),abs(d.y))+r),-6.,6.)*h;
vec4 A=.5*(texture2D(t,vUv+d*(1./3.-.5))+texture2D(t,vUv+d*(2./3.-.5))),B=A*.5+.25*(texture2D(t,vUv-d*.5)+texture2D(t,vUv+d*.5));
vec3 f=B.a<mn||B.a>mx?A.rgb:B.rgb;
vec3 c=mix(sh,f,smoothstep(.1,.28,am/max(mx,.12)));
c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(c,1.);}`,{t:u(null),h:u(new V2()),uN:u(.3)});

// ================= alvos =================
const A={cena:null,ao:null,ao2:null,b:[],ldr:null,w:0,h:0,n:-1};
const alvo=(w,h,o={})=>new T3.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:T3.HalfFloatType,format:T3.RGBAFormat,minFilter:T3.LinearFilter,magFilter:T3.LinearFilter,depthBuffer:false,generateMipmaps:false,...o});
const solta=()=>{R.setRenderTarget(null);for(const k of['cena','ao','ao2','ldr'])if(A[k]){A[k].depthTexture&&A[k].depthTexture.dispose();A[k].dispose();A[k]=null}A.b.forEach(t=>t.dispose());A.b.length=0;A.n=-1;G.tC.value=G.tD.value=G.tB.value=G.tA.value=null};
function aloca(n,w,h){solta();const L=NIV[n];A.n=n;A.w=w;A.h=h;
 A.aa=aa;let ms=Math.min(msMax,L.ms>>aa);if(ms<2)ms=0;if(w*h>6e6)ms=Math.min(ms,2); // em 4K a densidade já ajuda: 2x + FXAA poupa ~200 MB
 const o={depthBuffer:true,samples:ms};if(L.fundo){const d=new T3.DepthTexture(w,h,T3.UnsignedIntType);d.minFilter=d.magFilter=T3.NearestFilter;o.depthTexture=d}
 A.cena=alvo(w,h,o);A.ms=ms;
 if(L.fundo){const a=Math.ceil(w/2),b=Math.ceil(h/2),q={format:T3.RGFormat,minFilter:T3.NearestFilter,magFilter:T3.NearestFilter};A.ao=alvo(a,b,q);A.ao2=alvo(a,b,q)}
 let a=w/L.bdiv,b=h/L.bdiv;for(let i=0;i<L.bn&&Math.min(a,b)>=4;i++){A.b.push(alvo(Math.ceil(a),Math.ceil(b)));a/=2;b/=2}
 if(L.fx)A.ldr=alvo(w,h,{type:T3.UnsignedByteType});
 R.setRenderTarget(A.cena);const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;R.setRenderTarget(null);
 if(!ok&&!gl.isContextLost()){console.warn('m_render: alvo HDR não suportado; usando o caminho simples');simples=true;solta()}
 mAO.defines.AMO=L.ao||10;mAO.needsUpdate=true}

// ================= cena: rótulos à parte, máscara de cor exata, neblina =================
const LS=new T3.Scene();LS.matrixWorldAutoUpdate=false;const rot=[],visto=new WeakSet(),uPP={value:0};
const INV=`vec3 invACES(vec3 c,float e){c=clamp(c,0.,.9);c=mat3(.64304,.05927,.00596,.31119,.93144,.06393,.04578,.00929,.93012)*c;
vec3 a=.983729*c-1.,b=.432951*c-.0245786,d=.238081*c+.000090537;vec3 v=(-b-sqrt(max(b*b-4.*a*d,0.)))/(2.*a);
return max(mat3(1.76474,-.14703,-.03634,-.67578,1.16025,-.16244,-.08896,-.01322,1.19877)*v,0.)*.6/e;}`;
// (as duas matrizes acima são recalculadas aqui para não depender de digitação)
const mI=new T3.Matrix3().set(.59719,.35458,.04823,.076,.90834,.01566,.0284,.13383,.83777).invert(),mO=new T3.Matrix3().set(1.60475,-.53108,-.07367,-.10208,1.10813,-.00605,-.00327,-.07276,1.07602).invert();
const glm=m=>'mat3('+m.elements.map(v=>v.toFixed(6)).join(',')+')';
const INVG=INV.replace(/mat3\([^)]*\)(?=\*c)/,glm(mO)).replace(/mat3\([^)]*\)(?=\*v)/,glm(mI));
const k0=T3.Material.prototype.customProgramCacheKey;
function prepara(m){if(!m||visto.has(m))return;visto.add(m);const soma=m.blending===T3.AdditiveBlending;
 // transparente de dois lados: o three desenhava duas vezes e recalculava o programa duas vezes por quadro (needsUpdate)
 if(m.transparent&&m.side===T3.DoubleSide)m.forceSinglePass=true;
 // ShaderMaterial misturado: NaN/negativo sumia ao gravar em 8 bits, mas no alvo HDR vira ponto preto; e luz somada em
 // espaço linear sai mais fraca do que somada direto na tela, daí o ganho de 1,6
 if(m.isShaderMaterial&&(soma||m.transparent)&&!/^pp_/.test(m.name)&&m.toneMapped!==false){const v=m.onBeforeCompile,ch=m.customProgramCacheKey;
  m.onBeforeCompile=function(s,r){v&&v.call(this,s,r);s.uniforms.uPP=uPP;s.fragmentShader='uniform float uPP;\n'+s.fragmentShader.replace('#include <colorspace_fragment>','if(isnan(gl_FragColor.r+gl_FragColor.g+gl_FragColor.b+gl_FragColor.a))gl_FragColor=vec4(0.);\ngl_FragColor=max(gl_FragColor,0.);'+(soma?'gl_FragColor.rgb*=1.+.6*uPP;':'')+'\n#include <colorspace_fragment>')};
  m.customProgramCacheKey=function(){return(ch===k0?String(v):ch.call(this))+'|limpo'+(soma?1:0)};m.needsUpdate=true}
 if(soma){m.blending=T3.CustomBlending;m.blendSrc=m.premultipliedAlpha?T3.OneFactor:T3.SrcAlphaFactor;m.blendDst=T3.OneFactor;m.blendSrcAlpha=T3.ZeroFactor;m.blendDstAlpha=T3.OneFactor}
 else if(m.blending===T3.MultiplyBlending){m.blending=T3.CustomBlending;m.blendSrc=T3.ZeroFactor;m.blendDst=T3.SrcColorFactor;m.blendSrcAlpha=T3.ZeroFactor;m.blendDstAlpha=T3.OneFactor}
 if(m.toneMapped===false&&!/^pp_/.test(m.name)){const v=m.onBeforeCompile,ch=m.customProgramCacheKey,tr=m.transparent;
  m.onBeforeCompile=function(s,r){v&&v.call(this,s,r);s.uniforms.uPP=uPP;s.uniforms.uPE=G.uExp;
   s.fragmentShader='uniform float uPP,uPE;\n'+(tr?INVG+'\n':'')+s.fragmentShader.replace('#include <colorspace_fragment>',tr?'if(uPP>0.)gl_FragColor.rgb=invACES(gl_FragColor.rgb,uPE);\n#include <colorspace_fragment>':'#include <colorspace_fragment>\ngl_FragColor.a*=1.-uPP;')};
  m.customProgramCacheKey=function(){return(ch===k0?String(v):ch.call(this))+'|cru'+(tr?1:0)};m.needsUpdate=true}}
const ehRot=o=>o.isSprite&&o.material&&o.material.depthTest===false&&o.material.toneMapped===false;
const visita=o=>{if(ehRot(o)){o.layers.set(1);rot.push(o);return}const m=o.material;if(m){if(Array.isArray(m))m.forEach(prepara);else prepara(m)}};
const varre=()=>{rot.length=0;S.traverse(visita)};
const juntaRot=()=>{const l=LS.children;l.length=0;for(let i=0;i<rot.length;i++){let o=rot[i],v=true;for(;o&&o!==S;o=o.parent)if(!o.visible){v=false;break}if(v&&o===S)l.push(rot[i])}return l.length};
// cor de neblina que, depois da exposição e da curva ACES, sai com o mesmo brilho do desenho direto (o matiz é mantido;
// inverter canal a canal azulava as árvores a meia distância)
const fc=new T3.Color(),_=0;let fr=-1,fg=-1,fb=-1,fe=-1;const fo=new T3.Color();
const invN=y=>{y=Math.min(y,.97);const a=.983729*y-1,b=.432951*y-.0245786,d=.238081*y+.000090537;return(-b-Math.sqrt(Math.max(b*b-4*a*d,0)))/(2*a)};
function neblina(c,e){if(c.r===fr&&c.g===fg&&c.b===fb&&e===fe)return;fr=c.r;fg=c.g;fb=c.b;fe=e;
 if(R.toneMapping!==T3.ACESFilmicToneMapping){fc.copy(c);return}
 const y=Math.max(1e-4,.2126*c.r+.7152*c.g+.0722*c.b);fc.copy(c).multiplyScalar(invN(y)*.6/Math.max(e,1e-3)/y)}

// ================= resolução =================
let escala=1,dprV=0,aa=0;const tam=new V2();
const prDe=n=>{const st=PK.$('st'),d=window.devicePixelRatio||1,a=Math.max(1,st.clientWidth*st.clientHeight);return Math.min(d,NIV[n].pr,Math.sqrt(PXMAX[n]/a))};
function ajusta(){dprV=window.devicePixelRatio;const pp=NIV[Q.n].pp&&!simples,p=prDe(Q.n)*(pp?1:escala);if(Math.abs(R.getPixelRatio()-p)>1e-4)R.setPixelRatio(p);Q.escala=escala;if(PK.perf)PK.perf.escala=escala}

// ================= quadro =================
const vpA=new T3.Matrix4(),vpP=new T3.Matrix4(),posP=new V3();let temP=false,nq=0,nf=-1,pEsc=0,perdido=false,conferido=0;
const ordena=(a,b)=>a._dq-b._dq,perto=[];
function kartsPerto(){perto.length=0;const ks=PK.ks,c=C.position;for(let i=0;i<ks.length;i++){const g=ks[i].g;ks[i]._dq=(g.position.x-c.x)**2+(g.position.z-c.z)**2;perto.push(ks[i])}perto.sort(ordena);for(let i=0;i<4;i++){const v=cu.uK.value[i],k=perto[i];if(k)v.set(k.g.position.x,k.g.position.z,1.7,0);else v.set(1e6,1e6,0,0)}}
function direto(){uPP.value=0;C.layers.enable(1);R.setRenderTarget(null);R.render(S,C);C.layers.disable(1)}
function pos(n,dt){const L=NIV[n];R.getDrawingBufferSize(tam);const w=Math.max(8,Math.round(tam.x*escala)),h=Math.max(8,Math.round(tam.y*escala));
 if(A.n!==n||A.w!==w||A.h!==h||A.aa!==aa){aloca(n,w,h);if(simples)return direto()}
 const e=R.toneMappingExposure,f=S.fog;G.uExp.value=e;G.uTx.value.set(1/w,1/h);
 // 1. cena em HDR
 uPP.value=1;if(f){fo.copy(f.color);neblina(fo,e);f.color.copy(fc)}
 R.setRenderTarget(A.cena);R.render(S,C);if(f)f.color.copy(fo);uPP.value=0;G.tC.value=A.cena.texture;
 const ac=R.autoClear;R.autoClear=false;
 // 2. oclusão de ambiente
 if(L.fundo){G.tD.value=A.cena.depthTexture;const p=C.projectionMatrix.elements;G.uPrj.value.set(p[0],p[5],p[10],p[14]);G.uInv.value.set(1/p[0],1/p[5]);G.uFog.value.set(f?f.near:1e3,f?Math.min(f.far,2500):2500);
  G.uTxA.value.set(1/A.ao.width,1/A.ao.height);
  mAO.uniforms.uR.value=P.ao.raio;mAO.uniforms.uF.value=P.ao.forca;passa(mAO,A.ao);
  mAB.uniforms.tA.value=A.ao.texture;mAB.uniforms.uDir.value.set(1/A.ao.width,0);passa(mAB,A.ao2);mAB.uniforms.tA.value=A.ao2.texture;mAB.uniforms.uDir.value.set(0,1/A.ao.height);passa(mAB,A.ao);G.tA.value=A.ao.texture}
 // 3. bloom
 const B=A.b,nb=B.length,r=.35+.6*P.bloom.raio;mBF.uniforms.uLim.value=Math.max(.05,P.bloom.limiar);passa(mBF,B[0]);
 for(let i=1;i<nb;i++){mBD.uniforms.t.value=B[i-1].texture;mBD.uniforms.h.value.set(1/B[i-1].width,1/B[i-1].height);passa(mBD,B[i])}
 let so=1;for(let i=nb-1;i>0;i--){mBU.uniforms.t.value=B[i].texture;mBU.uniforms.h.value.set(1/B[i].width,1/B[i].height);mBU.uniforms.k.value=r;passa(mBU,B[i-1]);so=1+so*r}
 G.tB.value=B[0].texture;cu.uBl.value=P.bloom.forca*2/so;
 // 4. foco e borrão
 cu.uModo.value=0;
 if(L.fundo){const cam=PK.cam;C.updateMatrixWorld();vpA.multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse);
  if(cam==='tv'&&P.foco>0){const k=PK.ks.find(ehFoco)||PK.ks[0];if(k){cu.uModo.value=1;cu.uFoco.value.set(C.position.distanceTo(k.g.position),h*.009*P.foco*Math.min(1,Math.max(.25,(32-C.fov)/18)),0)}}
  else if((cam==='atras'||cam==='cabine')&&P.borrao>0&&!REDUZ.matches&&dt>0&&PK.play&&temP&&posP.distanceToSquared(C.position)<9){cu.uModo.value=2;cu.uCW.value.copy(C.matrixWorld);cu.uPV.value.copy(vpP);cu.uVel.value=P.borrao*Math.min(1.5,.0167/dt);kartsPerto()}
  if(dt>0){vpP.copy(vpA);posP.copy(C.position);temP=true}}
 // 5. composição e saída
 const c=P.cor;cu.uCor.value.set(c.contraste,c.saturacao,c.temperatura,P.vinheta);passa(compoe(n),L.fx?A.ldr:null);
 if(L.fx){mFX.uniforms.t.value=A.ldr.texture;mFX.uniforms.h.value.set(1/w,1/h);mFX.uniforms.uN.value=P.nitidez*(escala<.95?1.35:1);passa(mFX,null)}
 // 6. nomes por cima, na resolução da tela
 if(juntaRot()){C.layers.set(1);R.setRenderTarget(null);R.render(LS,C);C.layers.set(0)}
 R.autoClear=ac;
 if(conferido<2&&++conferido===2&&R.info.programs.some(p=>/^pp_/.test(p.name)&&p.diagnostics&&p.diagnostics.runnable===false)){console.warn('m_render: shader recusado; usando o caminho simples');simples=true;solta();direto()}}
const ehFoco=k=>k.n===PK.foc;
function quadro(s,c,dt){if(perdido)return;if(dprV!==window.devicePixelRatio){ajusta();}
 if(pEsc){escala=pEsc;pEsc=0;ajusta()} // aqui, antes de desenhar: mudar o tamanho da tela apaga o que estava nela
 if(nq++%300===0||nf!==S.children.length){nf=S.children.length;varre()}if(posPerda)refazAmbiente();
 const q=iniciaGPU();if(NIV[Q.n].pp&&!simples)pos(Q.n,dt);else direto();if(q)terminaGPU();
 mede(dt)}

// ================= tempo de GPU (quando o navegador deixa) =================
const xt=R.capabilities.isWebGL2?gl.getExtension('EXT_disjoint_timer_query_webgl2'):null;let qy=null,qe=0,gpu=0; // qe: 0 livre, 1 medindo, 2 esperando
function iniciaGPU(){if(!xt||PARADO)return false;if(qe===2){if(gl.getQueryParameter(qy,gl.QUERY_RESULT_AVAILABLE)){if(!gl.getParameter(xt.GPU_DISJOINT_EXT)){const v=gl.getQueryParameter(qy,gl.QUERY_RESULT)/1e6;if(v>0&&v<500)gpu=gpu?gpu*.8+v*.2:v}qe=0}else return false}
 if(nq%6)return false;qy=qy||gl.createQuery();gl.beginQuery(xt.TIME_ELAPSED_EXT,qy);qe=1;return true}
function terminaGPU(){gl.endQuery(xt.TIME_ELAPSED_EXT);qe=2}

// ================= governador invisível =================
// Alvo (T, ms): na Automática do computador, a própria tela: o menor múltiplo do período que seja ≥ 6 ms (144 e 165 Hz ficam; 240 mira 120). Se nem o nível 1 a 80% segura,
// mira a metade (72 em 144) com imagem melhor. Celular, Economia e nível escolhido à mão: 60. Quem mede a tela é a sonda do núcleo (PK.perf.tela), sem o peso da cena.
// PK.perf.pula = avisos por desenho, para o ritmo sair igual (nunca 144-72-144).
// Uma decisão por segundo. A medida vem de PK.perf (motor); sem ele, do intervalo entre quadros medido aqui.
//   ruim  : média > 1,09 T em 2 janelas seguidas, ou > 1,56 T em 1, ou engasgo (p95 alto) em 4 seguidas.  bom: média < 1,04 T e p95 < 1,26 T por 8 janelas
//   (no celular a primeira tentativa de subir espera 45 s; no computador, 20 s)
// Antes de cortar qualquer coisa refaz a sonda (no máximo a cada 25 s): se a tela é que mudou (outro monitor, economia de bateria a 30), muda o alvo, não a imagem.
// Ordem de corte no computador: antialias 4x -> 2x -> sem; depois resolução; depois nível. Se o JavaScript sozinho já passa do limite, ou se duas reduções seguidas
// não melhoraram nada, troca o nível direto (resolução não resolve). Sobe na ordem inversa, com espera que dobra a cada subida que não coube.
// Subida de nível que compila shader (para 2 ou 3) só na abertura, em pausa, no resultado ou logo após trocar de modo: nunca no meio da corrida nem num corte do diretor.
let tA=0,jS=0,jN=0,jT=0,jP=0,mudo=0,camV='',modoV='',seqV=-1;
function pula(ms){mudo=Math.max(mudo,performance.now()+ms);jS=jN=jT=jP=0;tA=0}
function mede(dt){if(!(dt>0)||document.hidden||PARADO)return;const t=performance.now();
 if(PK.mode!==modoV){modoV=PK.mode;camV=PK.cam;gv.modo=t;pula(700)}
 else if(PK.cam!==camV){camV=PK.cam;if(!(PK.dir&&PK.dir.ligado)&&!(gv.quer&&janela(t))){pula(700);return}} // corte do diretor não reinicia a medição
 if(gv.quer&&Q.auto&&t>gv.bloq&&janela(t)){gv.de=[Q.n,escala,aa];if(sobe()){gv.subiu=t;gv.bloq=t+8e3}return}
 const f=PK.perf;if(f&&f.seq!==undefined){if(f.seq===seqV)return;seqV=f.seq;if(t<mudo+1000||!(f.fps>0))return;governa(1000/f.fps,f.p95||0,f.ms||0,t);return}
 const d=t-tA;if(!tA||d>1500){tA=t;return}tA=t;if(t<mudo)return;
 jS+=d;jN++;jT+=d;if(d>30)jP++;if(jT>=1000&&jN>=8){const m=jS/jN,p=jP>jN*.05?31:m;jS=jN=jT=jP=0;governa(m,p,0,t)}}
const ESP0=CEL?45e3:20e3,ESC=[1,.9,.8,.7,.6,.5];
let metade=1,T=16.67,img='auto',t0Vis=0,avisou=false;
const passoTela=V=>Math.max(1,Math.ceil(6/V-.02));
// alvo e avisos por desenho a partir da tela medida
function mira(){const f=PK.perf;let V=f&&f.tela>0?f.tela:16.67;const k=passoTela(V);
 if(CEL||img==='eco'){f.pula=Math.max(1,Math.floor(17.2/V));T=Math.max(16.67,V*f.pula)}else if(!Q.auto){f.pula=k;T=Math.max(16.67,V)}else{f.pula=k*metade;T=V*k*metade}
 if(V>30&&!tocou&&PK.relogio!=='app')T=16.67;return T} // 30 Hz antes do toque é limite do Safari, não da tela
let tocou=false;for(const e of['pointerup','touchend','keydown'])addEventListener(e,()=>{if(!tocou){tocou=true;if(PK.perf&&PK.perf.tela>25&&PK.sonda)PK.sonda(6);pula(1200)}},{capture:true,passive:true});
// momentos em que um engasgo de compilação não aparece: primeiros segundos, abertura, resultado, pausa e troca de modo
const janela=t=>!PK.play||PK.seq==='abertura'||PK.seq==='resultado'||t0Vis&&t-t0Vis<12e3||gv.modo&&t-gv.modo<2500;
const gv={ruim:0,eng:0,bom:0,antes:0,semGanho:0,bloq:0,espera:ESP0,subiu:0,ini:null,pausa:0,dorme:60e3,de:null,falhas:{},ok:0,quer:0,modo:0,sonda:0};
const escDe=(n,e)=>{for(let i=0;i<ESC.length;i++)if(ESC[i]<=e+1e-3||ESC[i]<=NIV[n].esc+1e-3)return ESC[i];return ESC[ESC.length-1]};
const poeEsc=e=>{pEsc=e;pula(1100)};
const poeAA=v=>{aa=v;pula(1100)};
// fora do quadro atual (Q.set desenha um quadro por conta própria)
const vai=(n,e,a)=>{if(n===Q.n||!Q.auto){if(a!==undefined)aa=a;poeEsc(e);return}pula(3000);setTimeout(()=>{if(!Q.auto)return;Q._gov=true;try{escala=e;aa=a||0;Q.set(n)}finally{Q._gov=false}pula(2500)},0)};
function desce(m,js){const i=ESC.indexOf(escDe(Q.n,escala)),pode=ESC[i]>NIV[Q.n].esc+1e-3,geo=Q.auto&&(gv.semGanho>=2||js>T*.66);
 if(!geo&&NIV[Q.n].pp&&!simples&&aa<2&&msMax>1){poeAA(m>T*1.56?2:aa+1);gv.aa=1;return true}
 if(!geo&&pode){vai(Q.n,escDe(Q.n,ESC[Math.min(ESC.length-1,i+(m>T*1.56?2:1))]));return true}
 if(Q.auto&&Q.n>0){if(geo)trava(Q.n);const p=prDe(Q.n)*escala;vai(Q.n-1,geo?1:escDe(Q.n-1,Math.min(1,p*.95/prDe(Q.n-1))));return true}
 if(pode){vai(Q.n,ESC[i+1]);return true}
 return false}
// nível que caiu por causa do JavaScript/geometria não é tentado de novo nesta visita
function trava(n){gv.falhas[n+'n']=1}
const falhou=(n,e)=>(gv.falhas[n+'@'+e]||0)>1||n!==Q.n&&gv.falhas[n+'n']>0;
function sobe(){const i=ESC.indexOf(escDe(Q.n,escala));if(img==='eco'&&escala<=TETOECO)return false;if(i>0){const e=ESC[i-1],a=ESC[i]/e;if(gpu&&gpu>.84*T*a*a||falhou(Q.n,e))return false;vai(Q.n,e);return true}
 if(aa>0&&NIV[Q.n].pp){if(gpu&&gpu>.72*T||(gv.falhas[Q.n+'a'+(aa-1)]||0)>1)return false;poeAA(aa-1);return true}
 if(Q.auto&&Q.n<info.teto){const n=Q.n+1,e=n===1?escDe(1,prDe(0)/prDe(1)):CEL?.9:.8;if(gpu>T*(n===1?.66:.45)||falhou(n,e))return false;
  if(n>1&&!janela(performance.now())){gv.quer=1;return false}gv.quer=0;
  vai(n,e);return true}return false}
function governa(m,p95,js,t){if(t<gv.pausa)return;if(img==='max')return;mira();
 // Safari segura em 30 Hz o iframe que ainda não foi tocado: não é falta de desempenho
 if(!tocou&&m>32&&m<34.5&&p95<36)return;
 if(gv.antes){const g=1-m/gv.antes;gv.semGanho=g<.05?gv.semGanho+1:0;gv.antes=0;
  // quatro reduções sem ganho nenhum: o limite é do aparelho (ex.: economia de bateria a 30 Hz); volta ao que era e descansa
  // (com nível fixado à mão bastam duas, já no mínimo da escala)
  if((gv.semGanho>=4||!Q.auto&&gv.semGanho>=2&&escala<=NIV[Q.n].esc+1e-3)&&gv.ini){const n=gv.ini[0],e=gv.ini[1],a=gv.ini[2];gv.ini=null;gv.semGanho=gv.ruim=0;gv.pausa=t+gv.dorme;gv.dorme=1200e3;vai(n,e,a);return}}
 gv.eng=p95>Math.max(T*1.8,T+9)?gv.eng+1:0;
 if(m>T*1.09||gv.eng>=4){gv.bom=gv.ok=gv.quer=0;if(++gv.ruim>=(m>T*1.56||gv.eng>=4?1:2)){
   if(PK.sonda&&t-gv.sonda>25e3){gv.sonda=t;gv.ruim=1;PK.sonda(6);pula(300);return} // confere a tela antes de cortar
   gv.ruim=gv.eng=0;
   if(gv.subiu&&t-gv.subiu<12e3){ // a última subida não coube: volta direto ao estado anterior; depois de duas falhas não tenta mais aquele passo
     const c=gv.de[2]>aa&&gv.de[0]===Q.n?Q.n+'a'+aa:Q.n+'@'+escala;gv.falhas[c]=(gv.falhas[c]||0)+1;lembra(gv.de);if(CEL&&gv.de[0]!==Q.n)trava(Q.n);gv.espera=Math.min(gv.espera*2,600e3);gv.subiu=0;gv.bloq=t+gv.espera;vai(gv.de[0],gv.de[1],gv.de[2]);return}
   gv.subiu=0;gv.bloq=t+gv.espera;
   gv.ini=gv.ini||[Q.n,escala,aa];
   if(!CEL&&Q.auto&&metade===1&&T<12&&(Q.n<1||Q.n===1&&escala<=.81)){metade=2;mira();const a=gv.ini;gv.ini=null;gv.falhas={};gv.antes=gv.semGanho=0;gv.bloq=t+gv.espera;vai(Math.max(1,a[0]),1,0);return}
   gv.aa=0;if(desce(m,js))gv.antes=gv.aa?0:m;else{gv.pausa=t+30e3;if(!avisou&&m>T*1.4&&window.HUD&&HUD.avisa){avisou=true;HUD.avisa('Deixei a imagem mais leve para não travar.')}}}}
 else{gv.ruim=0;if(m<T*1.04&&p95<T*1.26){gv.semGanho=0;gv.ini=null;if(++gv.ok===15)lembra();if(++gv.bom>=8&&t>gv.bloq){gv.bom=0;gv.de=[Q.n,escala,aa];if(sobe())gv.subiu=t;gv.bloq=t+8e3}}else gv.bom=0}}
// guarda o ponto que ficou liso por 15 s: a próxima visita já começa nele (m_qual.js lê o nível; a escala é lida aqui)
// Guarda também as subidas que não couberam (falhas) e o alvo: a visita seguinte não repete a tentativa. Vale 10 dias e só para a mesma tela.
const CHG='kart.gov10',CHM='kart.esc9';const lembra=de=>{try{const a=de||[Q.n,escala,aa];if(!Q.auto){if(!de)localStorage.setItem(CHM,Q.n+'@'+escala);return}
 const f={};for(const k in gv.falhas)f[k]=2;localStorage.setItem(CHG,JSON.stringify({n:a[0],e:a[1],a:a[2]||0,m:metade,v:Math.round(PK.perf.tela*10),f,d:Date.now()}))}catch(e){}};try{localStorage.removeItem('kart.gov');localStorage.removeItem('kart.gov9')}catch(e){}
const lembrado=k=>{try{if(k===CHM){const a=/^([0-3])@(\d(?:\.\d+)?)$/.exec(localStorage.getItem(CHM)||'');return a?[+a[1],+a[2]]:null}const o=JSON.parse(localStorage.getItem(CHG)||'null');if(!o||!(o.n>=0&&o.n<=3)||Date.now()-o.d>864e6)return null;return Object.assign([o.n,o.e],{o})}catch(e){return null}};
// depois da primeira sonda: se a tela é outra, o que foi lembrado não vale
const recorda=()=>{const l=lembrado();if(!l)return;const o=l.o;if(Math.abs(o.v-Math.round(PK.perf.tela*10))>3)return;gv.falhas=o.f&&typeof o.f==='object'?o.f:{};if(Q.auto){metade=o.m===2&&!CEL?2:1;aa=o.a===1||o.a===2?o.a:0}mira()};
const TETOECO=.8,escIni=()=>{const l=lembrado(Q.auto?CHG:CHM);if(img==='eco')return escDe(Q.n,Math.min(TETOECO,l&&l[0]===Q.n?l[1]:1));return escDe(Q.n,l&&l[0]===Q.n?l[1]:Q.auto&&info.escala||1)};
document.addEventListener('visibilitychange',()=>pula(800));

// ================= níveis e interface =================
const zeraGov=()=>{gv.pausa=gv.bloq=gv.ruim=gv.eng=gv.bom=gv.semGanho=gv.antes=gv.subiu=gv.ok=gv.quer=0;gv.ini=null;gv.espera=ESP0;gv.dorme=60e3;gv.falhas={};metade=1;aa=0};
Q.modo=v=>{pEsc=0;zeraGov();if(!daImagem)img=v==='auto'?'auto':+v<2?'eco':'bonita';if(v==='auto'){Q.auto=true;escala=1;Q.set(PARADO?Q.n:info.inicial);escala=PARADO?1:escIni()}else{Q.auto=false;escala=1;Q.set(+v);escala=PARADO?1:escIni()}Q.guarda&&Q.guarda();try{localStorage.setItem('kart.imagem',img)}catch(e){}mira();ajusta();pula(1500);PK.redraw()};
Q.aoMudar.push(()=>{if(!Q._gov){escala=1;aa=0}temP=false;ajusta();if(!NIV[Q.n].pp)solta();pula(1500)});
// ---------- "Imagem" em palavras (PK.imagem): o que a pessoa escolhe; os níveis 0 a 3 ficam por dentro ----------
let daImagem=false;const IMGS=[{id:'auto',nome:'Automática',texto:'Ajusta sozinha para não travar nem esquentar o '+(CEL?'celular':'computador')+'.'},{id:'eco',nome:'Economia',texto:'Gasta menos '+(CEL?'bateria':'energia')+'. Imagem mais simples.'},{id:'bonita',nome:'Bonita',texto:'O melhor que este aparelho aguenta.'+(CEL?' Gasta mais bateria.':'')}];
if(!CEL)IMGS.push({id:'max',nome:'Máxima',texto:'Tudo no máximo, sem ajuste. Só para computador forte.'});
const imagem=v=>{if(v===undefined)return img;if(!IMGS.some(i=>i.id===v))return img;img=v;daImagem=true;try{Q.modo(v==='auto'?'auto':v==='eco'?Math.min(1,info.inicial):v==='bonita'?Math.min(3,info.teto+(CEL?1:0)):3)}finally{daImagem=false}
 for(const f of imagem.aoMudar)f(v);return v};imagem.aoMudar=[];PK.imagem=imagem;PK.imagens=IMGS;

// ================= perda de contexto =================
let posPerda=false,ambV=null,ambN=null;// o aviso na tela é do HUD, pelos mesmos eventos do canvas
R.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();perdido=true;qy=null;qe=0},false);
R.domElement.addEventListener('webglcontextrestored',()=>{setTimeout(()=>{perdido=false;posPerda=true;ambV=S.environment;for(const k of['cena','ao','ao2','ldr'])A[k]=null;A.b.length=0;A.n=-1;qy=null;qe=0;S.traverse(o=>{if(o.isLight&&o.shadow)o.shadow.map=null});varre();R.shadowMap.needsUpdate=true;pula(3000);PK.redraw()},0)},false);
// o mapa de reflexo (PMREM) mora na placa e se perde: refaz a partir do céu atual sempre que alguém repuser um mapa antigo
function refazAmbiente(){if(!S.environment||S.environment===ambN)return;const e=new T3.Scene(),g=new T3.SphereGeometry(50,24,12);e.add(new T3.Mesh(g,PK.skyMat));const pm=new T3.PMREMGenerator(R);S.environment=ambN=pm.fromScene(e,0,.1,100).texture;pm.dispose();g.dispose()}

// ================= liga =================
R.info.autoReset=false;const zera=()=>R.info.reset();HOOK.frame.unshift(zera);
// o núcleo tira os karts da cena sem liberar a placa: solta o que só os antigos usavam (o que voltar a ser usado é reenviado sozinho)
let velhos=PK.ks.map(k=>k.g);const usos=(o,X)=>o.traverse(q=>{if(q.geometry)X.add(q.geometry);if(q.material)for(const m of Array.isArray(q.material)?q.material:[q.material]){X.add(m);for(const k in m){const t=m[k];if(t&&t.isTexture)X.add(t)}}});
const libera=()=>{const v=velhos.filter(g=>!g.parent);velhos=PK.ks.map(k=>k.g);if(!v.length)return;const X=new Set(),Y=new Set();usos(S,X);v.forEach(g=>usos(g,Y));Y.forEach(o=>{if(!X.has(o)&&!(o.isTexture&&o.isRenderTargetTexture))o.dispose()})};
HOOK.setup.push(()=>{varre();temP=false;libera()});HOOK.resize.push(()=>{ajusta();pula(500)});
PK.render={celular:CEL,passes:()=>NIV[Q.n].pp&&!simples?'completo':0,memoria:PK.render&&PK.render.memoria,usaAlvo:()=>!!NIV[Q.n].pp&&!simples,palpite,alvos:A,solta,varre,get simples(){return simples},set simples(v){simples=!!v;solta();ajusta();PK.redraw()},gov:gv,_governa:governa,get alvo(){return T},get aa(){return A.n<0?0:A.ms||0},get corteAA(){return aa},set corteAA(v){aa=v;PK.redraw()},get gpuMs(){return gpu},get escala(){return escala},set escala(v){escala=v;ajusta();PK.redraw()}};
// ---------- nível inicial pelo aparelho, sem benchmark (só no Automática; URL #q0..#q3, #parado e escolha manual mandam) ----------
// [nível, teto do automático, escala da resolução]. Celular começa em 0 ou 1. Aparelho forte (Apple com tela de 800 pontos ou mais, Adreno 7xx
// ou mais novo, Mali-G7xx, Immortalis) pode subir sozinho até 2 com folga sustentada; nunca até 3. O que ficou liso na visita anterior (kart.gov) vale mais do que o palpite.
function palpite(){const g=info.gpu||'',mem=info.memoria||(CEL?4:8),nuc=info.nucleos||4;let e;
 if(/swiftshader|llvmpipe|software|basic render/i.test(g))e=[0,1,1];
 else if(CEL){let n=0,s=1,tt=1;const a=/adreno\D*(\d{3})/i.exec(g),m=/mali-([tg]?)(\d{2,3})/i.exec(g);
  if(a){const v=+a[1];if(v>=700)tt=2;if(v>=730||v>=650&&v<700||v===640)n=1;else s=v>=640?1:v>=616?.9:v>=600?.7:.6}
  else if(/immortalis|xclipse/i.test(g)){n=1;tt=2}
  else if(m){const v=+m[2],G=/g/i.test(m[1]);if(G&&v>=710)tt=2;if(G&&(v>=71&&v<=79||v>=610))n=1;else s=G?v>=57&&v<100?.9:.7:.6}
  else if(/apple/i.test(g)){n=Math.max(screen.width,screen.height)>=800?1:0;tt=1+n} // o Safari não diz o chip; 800+ pontos = iPhone X em diante
  else if(/powervr/i.test(g))s=.7;
  else if(mem<6||nuc<8)s=.8;
  if(mem<=3){n=0;tt=1}if(!n)tt=1;
  e=[n,tt,s]}
 else if(/RTX|GTX|GeForce|Quadro|NVIDIA|Radeon(\(TM\))? (RX|Pro)|Arc\(TM\) [AB]\d|Apple M\d/i.test(g))e=[2,3,1];
 else e=[1,2,1]; // vídeo integrado ou desconhecido
 const l=lembrado();if(l)e[0]=Math.min(l[0],e[1]);return e}
{const e=palpite();info.inicial=e[0];info.teto=e[1];info.escala=e[2];if(Q.auto&&!PARADO&&Q.n!==e[0])Q.set(e[0])}
if(!Q.auto){let v=null;try{v=localStorage.getItem('kart.imagem')}catch(e){}img=v&&v!=='auto'&&IMGS.some(i=>i.id===v)?v:Q.n<2?'eco':'bonita'} // quem tinha nível à mão da versão anterior cai em Economia (0, 1) ou Bonita (2, 3)
if(!PARADO){escala=escIni();HOOK.pronto.push(()=>{t0Vis=performance.now();const z=setInterval(()=>{if(PK.perf.tela>0){clearInterval(z);recorda();mira()}},60)})}
HOOK.render=quadro;varre();ajusta();pula(3000);PK.redraw();
})();
