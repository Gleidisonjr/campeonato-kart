// m_luz.js — iluminação da pista: hora do dia (Dia, Fim de tarde, Noite), céu com nuvens, sombra dinâmica
// dos karts, oclusão de ambiente do cenário e reflexo dos refletores. Script clássico; carregar DEPOIS de m_noite.js.
//
// Interface:
//   PK.luz.hora              'dia' | 'tarde' | 'noite'
//   PK.luz.set(h, jaFoi)     troca a hora em ~1,5 s (na hora se jaFoi, com #parado na URL ou movimento reduzido)
//   PK.luz.aoMudar           lista de fn(h), chamada no meio da troca
//   PK.luz.tudo()            injeta a luz em materiais criados depois (já é feito em cada setup e a cada ~2 s)
//   PK.luz.refazer()         refaz sombra estática e oclusão (já é feito quando alguém chama PK.refresh())
//   PK.luz.refletor         ganho da luz dos refletores (vale no lugar de PK.noite.forca, que só é usado sem este módulo)
//   PK.luz.custo             {chamadas, tri} gastos no último quadro pelos passes de sombra dos karts
//   PK.luz.sombraDin         a sombra dinâmica está ativa?
//   PK.luz.leve              true nos níveis 0 e 1: shader barato (ver "caminho leve"), desenhado direto na tela
// O módulo do kart pode dar a própria silhueta de sombra em g.userData.sombra (BufferGeometry no espaço de g).
(function(){'use strict';
const PK=window.PK;if(!PK||PK.luz||!PK.noite)return;
const {T3,S,R,C,V}=PK,NT=PK.noite,sun=PK.sun,SUN=PK.SUN,sky=PK.skyMat,cl=PK.cl;
const SPAN=480,ALT=16; // metros do mapa de oclusão (centro na origem) e altura máxima guardada
const CEL=!!(PK.render&&PK.render.celular),ehLeve=n=>n<2||CEL; // no celular os 4 níveis usam o caminho leve; 2 e 3 somam o "leve+" (LVQ)
const PARADO=/parado/.test(location.hash),CALMO=matchMedia('(prefers-reduced-motion:reduce)').matches;
const hemi=S.children.find(o=>o.isHemisphereLight),lin=c=>new T3.Color(c).toArray();
const lum=c=>.21*c[0]+.72*c[1]+.07*c[2];

// ---------- as três horas ----------
// sol = direção da luz principal (de noite, a lua); ceu/hor/chao = zênite, horizonte e chão do céu; po = claridade em volta do sol
const H={
 dia:{sol:[.6,.74,-.4],cor:lin('#fff0da'),i:3.7,hs:lin('#cfe2ff'),hc:lin('#80694a'),hi:.62,exp:.9,fog:lin('#bfd3e2'),fn:240,ff:1200,
  ceu:lin('#1b5cb4'),hor:lin('#b9d6ec'),chao:lin('#8a8f6c'),po:[.36,.33,.26],nv:[1,1,1],ns:[.62,.69,.79],cob:.5,nt:0,k:0,som:1,ao:.85,bg:'#9fc4dc',w:0},
 tarde:{sol:[-.93,.25,-.27],cor:lin('#ffb473'),i:3.7,hs:lin('#9db4ee'),hc:lin('#7d5f48'),hi:.85,exp:1.1,fog:lin('#cfa794'),fn:190,ff:1050,
  ceu:lin('#2a64a8'),hor:lin('#df9a69'),chao:lin('#6f5a48'),po:[1.15,.46,.13],nv:[1.15,.72,.5],ns:[.34,.32,.42],cob:.46,nt:0,k:.3,som:1,ao:.8,bg:'#c99a7d',w:1},
 noite:{sol:[.42,.72,.38],cor:lin('#9fb6ea'),i:.3,hs:lin('#31466f'),hc:lin('#15181f'),hi:.6,exp:1.05,fog:[.02,.0215,.034],fn:150,ff:900,
  ceu:lin('#050a18'),hor:lin('#0c1220'),chao:lin('#080a0c'),po:[0,0,0],nv:[.05,.06,.09],ns:[.02,.025,.04],cob:.5,nt:1,k:1,som:0,ao:.9,bg:'#0b0f1a',w:0}};
for(const h in H){const s=H[h].sol,l=Math.hypot(...s);H[h].sol=s.map(v=>v/l)}

// ---------- ruído das nuvens (512 px, repete sem emenda) ----------
const tNuv=(()=>{const n=512,d=new Uint8Array(n*n),f=new Float32Array(n*n);let a=.5,mn=9,mx=-9,sd=7;const rnd=()=>{sd=sd*16807%2147483647;return sd/2147483647};
 for(let o=4;o<=128;o*=2,a*=.52){const g=Float32Array.from({length:o*o},rnd),st=n/o;for(let y=0;y<n;y++){let v=y/st,j=v|0;v-=j;v=v*v*(3-2*v);const r0=j*o,r1=(j+1)%o*o;for(let x=0;x<n;x++){let u=x/st,i=u|0;u-=i;u=u*u*(3-2*u);const i1=(i+1)%o;f[y*n+x]+=a*((g[r0+i]*(1-u)+g[r0+i1]*u)*(1-v)+(g[r1+i]*(1-u)+g[r1+i1]*u)*v)}}}
 for(const v of f){if(v<mn)mn=v;if(v>mx)mx=v}for(let i=0;i<f.length;i++)d[i]=(f[i]-mn)/(mx-mn)*255;
 const t=new T3.DataTexture(d,n,n,T3.RedFormat);t.wrapS=t.wrapT=T3.RepeatWrapping;t.magFilter=T3.LinearFilter;t.minFilter=T3.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();

// ---------- céu ----------
const cu=(n,v)=>{sky.uniforms[n]?sky.uniforms[n].value=v:sky.uniforms[n]={value:v}};
cu('sun',V(...H.dia.sol));cu('top',new T3.Color());cu('hor',new T3.Color());for(const n of['chao','po','nv','ns'])cu(n,new T3.Color());cu('cob',.5);cu('nt',0);cu('env',0);cu('vento',new T3.Vector2());cu('uN',tNuv);
const CEU=`uniform vec3 top,hor,sun,chao,po,nv,ns;uniform float cob,nt,env;uniform vec2 vento;uniform sampler2D uN;varying vec3 d;
float nH(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float den(vec2 q){return texture2D(uN,q).r*.62+texture2D(uN,q*2.9+.31).r*.26+texture2D(uN,q*8.3+.7).r*.12;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=clamp(dot(v,sun),0.,1.);
 vec2 vh=normalize(v.xz+1e-5),sh=normalize(sun.xz+1e-5);float az=clamp(dot(vh,sh)*.5+.5,0.,1.);
 vec3 c=mix(hor,top,1.-exp(-y*3.4));c=mix(c,hor*1.06,exp(-y*13.)*.75);
 c*=mix(1.,.72+.4*az,(1.-nt)*smoothstep(.6,.1,sun.y)); // ao entardecer o lado oposto ao sol é mais escuro
 c+=po*(pow(s,7.)*.2+pow(s,42.)*.5+exp(-y*7.)*pow(az,5.)*.42*smoothstep(.62,.12,sun.y));
 float disco=smoothstep(.99985,.99993,s);
 if(nt<1.)c+=(vec3(1.,.86,.6)*disco*30.+mix(po,vec3(1.,.8,.5),.5)*(pow(s,260.)*.7+pow(s,2600.)*4.))*(1.-env)*(1.-nt);
 if(nt>0.){vec3 p=v*170.,id=floor(p),f=fract(p)-.5+(vec3(nH(id+1.3),nH(id+2.7),nH(id+4.1))-.5)*.5;
  vec3 e=vec3(.8,.86,1.)*step(.989,nH(id))*smoothstep(.2,0.,length(f))*(.25+.75*nH(id+7.))*smoothstep(.03,.3,v.y);
#ifdef ASSADO
  e*=0.; // no céu assado do celular as estrelas são pontos à parte (nítidos em qualquer resolução)
#endif
  // clarão e prédios do centro no horizonte (direção estimada): silhueta um pouco mais clara que o céu e janelas acesas
  float ci=dot(vh,vec2(-.55,-.835)),cg=smoothstep(.55,1.,ci);e+=vec3(.026,.019,.013)*exp(-y*10.)*(.7+2.2*cg*cg);
  if(cg>0.&&v.y>0.&&v.y<.09){float az=atan(v.z,v.x)*52.,ib=floor(az),hb=nH(vec3(ib,3.,1.)),hp=.012+.062*hb*hb*cg;if(v.y<hp){vec2 jw=vec2(fract(az)*3.,v.y*150.);vec2 ij=floor(jw),fj=fract(jw)-.5;float on=step(.72,nH(vec3(ij,ib)));
   c=mix(c,vec3(.011,.012,.018),.8);e*=.35;e+=mix(vec3(1.,.66,.3),vec3(.75,.85,1.),step(.8,nH(vec3(ij.y,ib,5.))))*(on*.30*smoothstep(.5,.2,max(abs(fj.x),abs(fj.y))));}}
  e+=vec3(.78,.85,1.)*(smoothstep(.99988,.99994,s)*1.6*(1.-env)+pow(s,900.)*.1+pow(s,14.)*.02);c+=e*nt;}
 if(v.y>.012){vec2 q=v.xz/(v.y+.13)*.115+vento;float n=den(q),a=smoothstep(cob,cob+.2,n);
  if(a>0.){float n2=den(q+sh*.018*(1.2-sun.y)),l=clamp(.55+(n-n2)*4.2,0.,1.),g=smoothstep(cob+.05,cob+.42,n); // lado do sol claro, miolo e base sombreados
   vec3 k=mix(ns,nv,clamp(l*1.15-g*.38,0.,1.));k+=po*(pow(s,9.)*.55*(1.-g));
   k=mix(k,c,exp(-v.y*9.)*.55);c=mix(c,k,a*.93*smoothstep(.012,.13,v.y));}}
 if(v.y<0.)c=mix(c,chao,min(1.,-v.y*6.));
 gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;sky.fragmentShader=CEU;sky.needsUpdate=true;
// o céu é desenhado depois de tudo o que é opaco: só gasta onde ele aparece
const mCeuMalha=S.children.find(o=>o.material===sky);if(mCeuMalha)mCeuMalha.renderOrder=900;

// ---------- uniforms e trechos de shader somados a todo material iluminado ----------
const v4=(...a)=>({value:new T3.Vector4(...a)}),tNada=(()=>{const t=new T3.DataTexture(new Uint8Array([255,0,0,255]),1,1);t.needsUpdate=true;return t})();
const U={uLD:{value:null},uLM0:{value:new T3.Matrix4()},uLM1:{value:new T3.Matrix4()},uLP:v4(0,.5,1/1024,.03),uLS:v4(1,0,.35,1),uLA:{value:tNada},uLO:v4(0,1,0,0),uLC:{value:tNuv},uLV:v4(0,0,0,0),
 uLG:{value:new T3.Vector3()},uLL:{value:[new T3.Vector4(),new T3.Vector4()]},uLB:{value:V(...H.dia.sol)}};
// uLP = cascatas ligadas, escala x do atlas, 1/lado, m por texel · uLS = força no sol, força na luz da noite, m por texel da 2ª, amostras extras
// uLO = força da oclusão, ganho do ambiente · uLV = deslocamento e força da sombra de nuvem · uLL = refletores com brilho especular (xyz, força)
const PARS=`
#define LZ
uniform highp sampler2DShadow uLD;uniform mat4 uLM0,uLM1;uniform vec4 uLP,uLS,uLO,uLV,uLL[2];uniform sampler2D uLA,uLC;uniform vec3 uLG,uLB;
float lzT(vec3 c,float o,float r){vec2 e=vec2(uLP.y,1.)*uLP.z*r;vec3 p=vec3((c.x+o)*uLP.y,c.y,c.z);
 float s=texture(uLD,p)*2.+texture(uLD,p+vec3(e.x,e.y*.4,0.))+texture(uLD,p+vec3(-e.x*.4,e.y,0.))+texture(uLD,p+vec3(-e.x,-e.y*.4,0.))+texture(uLD,p+vec3(e.x*.4,-e.y,0.));
 if(uLS.w<.5)return s/6.;e*=1.9;
 s+=texture(uLD,p+vec3(e.x*.9,e.y*.6,0.))+texture(uLD,p+vec3(-e.x*.6,e.y*.9,0.))+texture(uLD,p+vec3(-e.x*.9,-e.y*.6,0.))+texture(uLD,p+vec3(e.x*.6,-e.y*.9,0.));return s*.1;}
float lzKart(vec3 n){if(uLP.x<.5)return 1.;float s=1.;
 vec3 a=(uLM0*vec4(vNW+n*uLP.w*1.5,1.)).xyz,b=abs(a-.5);float m=max(b.x,b.y),f=1.-smoothstep(.43,.485,m);
 if(uLP.x>1.5&&f<1.){vec3 q=(uLM1*vec4(vNW+n*uLS.z*1.2,1.)).xyz,h=abs(q-.5);if(max(h.x,h.y)<.495&&q.z>0.&&q.z<1.)s=lzT(q,1.,.8);}
 if(f>0.&&a.z>0.&&a.z<1.)s=mix(s,lzT(a,0.,1.2),f);return s;}
float lzSom=-1.;float lzS(vec3 n){if(lzSom<0.)lzSom=lzKart(n);return lzSom;}
float lzSol(vec3 nv){vec3 n=inverseTransformDirection(nv,viewMatrix);float s=1.;if(uLS.x>0.)s=mix(1.,lzS(n),uLS.x);
 if(uLV.w>0.){float k=texture2D(uLC,(vNW.xz+vNW.y*uLB.xz)*.00135+uLV.xy).r*.7+texture2D(uLC,(vNW.xz)*.0043+uLV.xy*2.).r*.3;s*=1.-uLV.w*smoothstep(uLV.z,uLV.z+.16,k);}return s;}
vec2 lzOc(){vec2 u=vec2(vNW.x,-vNW.z)/${SPAN.toFixed(1)}+.5;if(uLO.w<.5||u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec2(1.,0.);return texture2D(uLA,u).rg*vec2(1.,${ALT.toFixed(1)});}
float lzNoite(vec3 n){float h=lzOc().y,t=smoothstep(2.5,3.5,vNW.y)*smoothstep(-.7,-.25,vNW.y-h)*smoothstep(.35,.75,n.y);return (1.-t)*mix(1.,lzS(n),uLS.y);}
`;
const FIM=`{vec2 o=lzOc();float k=1.-smoothstep(.3,4.5,vNW.y);k*=1.-smoothstep(-.4,-.1,vNW.y-o.y)*step(.35,o.y);k=max(k,smoothstep(.5,1.2,o.y-vNW.y)*.75);
float oc=mix(1.,o.x,k*uLO.x);reflectedLight.indirectDiffuse*=oc*uLO.y;reflectedLight.indirectSpecular*=oc*uLO.y;
#ifdef STANDARD
if(uNK>0.&&uLL[0].w+uLL[1].w>0.)for(int i=0;i<2;i++){vec3 L=uLL[i].xyz-vNW;float q=dot(L,L);vec3 l=normalize((viewMatrix*vec4(L,0.)).xyz);
reflectedLight.directSpecular+=vec3(.9,.95,1.)*(uLL[i].w*uNK*saturate(dot(normal,l))/(1.+q*.012))*min(BRDF_GGX(l,normalize(vViewPosition),normal,material),vec3(14.));}
#endif
}`;
const FOG=`#ifdef USE_FOG
{float fz=smoothstep(fogNear,fogFar,vFogDepth);vec3 vd=normalize(vNW-cameraPosition);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor+uLG*pow(max(dot(vd,uLB),0.),5.),fz);}
#endif`;
const LFB=T3.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );\n\t\tdirectLight.color *= lzSol( normal );');
NT.ext={U,pars:PARS,fim:FIM,troca:s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',LFB).replace('#include <fog_fragment>',FOG)}};

// ---------- caminho leve (níveis 0 e 1): mesma aparência geral com muito menos conta por pixel ----------
// - sombra estática: 1 leitura com comparação pela placa (mapa de profundidade próprio) no lugar das ~25 do PCFSoft do three;
// - reflexo/luz do céu: harmônico esférico de 1ª ordem + degradê do céu por roteiro, sem ler o PMREM (4 a 6 leituras por pixel);
// - refletores da noite: 1 leitura do mapa de luz (o completo faz 3); sem sombra de nuvem nem brilho dos postes;
// - brilho do sol com a visibilidade aproximada de Hammon (sem raiz quadrada);
// - curva de cor + contraste/saturação embutidos na curva do material (T3.CustomToneMapping), então não há passe de tela cheia.
const sh4=()=>new T3.Vector3(),SH=[sh4(),sh4(),sh4(),sh4()];
const UL={uCub:{value:null},uSD:{value:null},uSM:{value:new T3.Matrix4()},uSB:v4(.2,.0008,1,0),uLD:U.uLD,uLM0:U.uLM0,uLP:U.uLP,uLS:U.uLS,uLA:U.uLA,uLO:U.uLO,uLG:U.uLG,uLB:U.uLB,uA:{value:SH},uCT:{value:new T3.Color()},uCH:{value:new T3.Color()},uCC:{value:new T3.Color()}};
const PARS_L=`
#define LVE
uniform highp sampler2DShadow uSD;uniform highp mat4 uSM;uniform vec4 uSB,uLO;uniform sampler2D uLA;uniform vec3 uLG,uLB,uA[4],uCT,uCH,uCC;uniform float uEI;
#ifdef LVQ
uniform highp sampler2DShadow uLD;uniform highp mat4 uLM0;uniform highp vec4 uLP,uLS;uniform samplerCube uCub;
float lvK=1.;
float lvKart(vec3 n){if(uLP.x<.5||vNW.y>3.)return 1.;highp vec3 a=(uLM0*vec4(vNW+n*uLP.w*1.5,1.)).xyz;vec2 b=abs(a.xy-.5);float f=1.-smoothstep(.42,.49,max(b.x,b.y));if(f<=0.||a.z>=1.)return 1.;float e=uLP.z*.85;
return mix(1.,(texture(uLD,a+vec3(e,e*.4,0.))+texture(uLD,a+vec3(-e*.4,e,0.))+texture(uLD,a+vec3(-e,-e*.4,0.))+texture(uLD,a+vec3(e*.4,-e,0.)))*.25,f);}
float lvSom(vec3 n){highp vec3 p=(uSM*vec4(vNW+n*uSB.x,1.)).xyz;vec2 b=abs(p.xy-.5);p.z=min(p.z-uSB.y,1.);if(max(b.x,b.y)>.497)return 1.;float e=uSB.w*.8;
return (texture(uSD,p+vec3(e,e*.4,0.))+texture(uSD,p+vec3(-e*.4,e,0.))+texture(uSD,p+vec3(-e,-e*.4,0.))+texture(uSD,p+vec3(e*.4,-e,0.)))*.25;}
#else
float lvSom(vec3 n){highp vec3 p=(uSM*vec4(vNW+n*uSB.x,1.)).xyz;vec2 b=abs(p.xy-.5);p.z=min(p.z-uSB.y,1.);float s=texture(uSD,p);return max(b.x,b.y)>.498?1.:s;}
#endif
vec3 lvIrr(vec3 n){return max(uA[0]+uA[1]*n.x+uA[2]*n.y+uA[3]*n.z,0.);}
vec3 lvRef(vec3 d,float r,vec3 irr){float w=.04+r*.9;vec3 c=mix(uCC,mix(uCH,uCT,clamp(d.y*(1.9-r),0.,1.)),smoothstep(-w,w,d.y));float s=max(dot(d,uLB),0.);s*=s;s*=s;c+=uLG*(s*s);
#ifdef LVQ
if(r<.5&&d.y>-.05){vec3 k=textureCube(uCub,d).rgb;k*=k;k=k/(1.12-k)*.55;c=mix(c,k,smoothstep(.5,.25,r)*smoothstep(-.05,.02,d.y));} // superfícies lisas (carenagem, capacete) refletem as nuvens do céu assado
#endif
return mix(c,irr*RECIPROCAL_PI,r*r);}
`;
const LFB_L='vec3 lvN=inverseTransformDirection(normal,viewMatrix);\n#ifdef LVQ\nif(receiveShadow)lvK=lvKart(lvN);\n#endif\n'+T3.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );\n\t\tif(receiveShadow)directLight.color *= lvSom( lvN )\n#ifdef LVQ\n*mix(1.,lvK,uLS.x)\n#endif\n;');
const LFM_L=`#include <lights_fragment_maps>
#if defined(STANDARD)&&!defined(USE_ENVMAP)
{vec3 ir=lvIrr(lvN);iblIrradiance+=ir*uEI;radiance+=lvRef(inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix),material.roughness,ir)*uEI;
#ifdef USE_CLEARCOAT
clearcoatRadiance+=lvRef(inverseTransformDirection(reflect(-geometryViewDir,geometryClearcoatNormal),viewMatrix),material.clearcoatRoughness,ir)*uEI;
#endif
}
#endif`;
const LFE_L=`#include <lights_fragment_end>
{vec2 q=vec2(vNW.x,-vNW.z)/${SPAN.toFixed(1)}+.5,o=mix(vec2(1.,0.),texture2D(uLA,q).rg*vec2(1.,${ALT.toFixed(1)}),step(max(abs(q.x-.5),abs(q.y-.5)),.5)*uLO.w);
if(uNK>0.){vec3 nc=texture2D(uNM,vec2(q.x,1.-q.y)).rgb;nc*=nc;nc/=1.+.45*max(nc.r,max(nc.g,nc.b));
#ifdef LVQ
nc*=mix(1.,lvK,uLS.y);
#endif
float t=smoothstep(2.5,3.5,vNW.y)*smoothstep(-.7,-.25,vNW.y-o.y)*smoothstep(.35,.75,lvN.y);
reflectedLight.directDiffuse+=nc*(uNK*1.18*max(lvN.y*.62+.38,0.)*(1.-t)*(1.-smoothstep(9.,17.,vNW.y)))*material.diffuseColor;}
float k=1.-smoothstep(.3,4.5,vNW.y);k*=1.-smoothstep(-.4,-.1,vNW.y-o.y)*step(.35,o.y);k=max(k,smoothstep(.5,1.2,o.y-vNW.y)*.75);
float oc=mix(1.,o.x,k*uLO.x);reflectedLight.indirectDiffuse*=oc;reflectedLight.indirectSpecular*=oc;}`;
const FOG_L=`#ifdef USE_FOG
{float fz=smoothstep(fogNear,fogFar,vFogDepth),g=max(dot(normalize(vNW-cameraPosition),uLB),0.),g2=g*g;gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor+uLG*(g2*g2*g),fz);}
#endif`;
// curva + ajuste de cor + sRGB numa conta só (uma raiz no lugar de três potências); erro < 1% do sRGB exato acima do quase preto
const TOM_L=`#ifdef TONE_MAPPING
{vec3 q=sqrt(ACESFilmicToneMapping(gl_FragColor.rgb));q=mix(vec3(dot(q,vec3(.299,.587,.114))),q,1.07);q=clamp((q-.4)*1.05+.4,0.,1.);vec3 i=1.-q;gl_FragColor.rgb=max(q*(1.17-.17*q)-.014*i*i,0.);}
#endif`;
const LPP_L=T3.ShaderChunk.lights_physical_pars_fragment.replace(/float V_GGX_SmithCorrelated\([^{]*\{[^}]*\}/,'float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {\n\treturn 0.5 / max( mix( 2.0 * dotNL * dotNV, dotNL + dotNV, alpha ), EPSILON );\n}');
NT.ext.leve={U:UL,pars:PARS_L,troca:s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_pars_fragment>',LPP_L).replace('#include <lights_fragment_begin>',LFB_L).replace('#include <lights_fragment_maps>',LFM_L).replace('#include <lights_fragment_end>',LFE_L).replace('#include <fog_fragment>',FOG_L).replace('#include <tonemapping_fragment>',TOM_L).replace('#include <colorspace_fragment>','#ifndef TONE_MAPPING\n#include <colorspace_fragment>\n#endif')}};
// curva do caminho leve = ACES do three + o ajuste de cor que a composição dos níveis 2/3 faz (em raiz quadrada, que imita o sRGB)
const CURVA='vec3 CustomToneMapping( vec3 color ) { vec3 q=sqrt(ACESFilmicToneMapping(color));q=mix(vec3(dot(q,vec3(.299,.587,.114))),q,1.07);q=clamp((q-.4)*1.05+.4,0.,1.);return q*q; }';
T3.ShaderChunk.tonemapping_pars_fragment=T3.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',CURVA);
let leve=false,ceuSujo=true,sombraSuja=true;
// sombra estática do caminho leve: o próprio three desenha o mapa (respeita alphaTest das folhas) num alvo que tem textura de
// profundidade; depois a luz deixa de "ter sombra" para o three, e os materiais não carregam o código nem as coordenadas dele
let rt1=null;const camN=new T3.OrthographicCamera(-.01,.01,.01,-.01,.1,.2);camN.position.y=5000;camN.updateMatrixWorld();
function assaSombra(){sombra();sombraSuja=false;const h=sun.shadow,l=h.mapSize.x;if(h.map&&!h.map.depthTexture){h.map.dispose();h.map=null}
 if(!h.map){const d=new T3.DepthTexture(l,l,T3.UnsignedShortType);d.minFilter=d.magFilter=T3.LinearFilter;d.compareFunction=T3.LessEqualCompare;h.map=new T3.WebGLRenderTarget(l,l,{format:T3.RedFormat,minFilter:T3.NearestFilter,magFilter:T3.NearestFilter,generateMipmaps:false,depthTexture:d});h.map.texture.name='sombra_leve'}
 rt1=rt1||new T3.WebGLRenderTarget(1,1);const a=R.getRenderTarget(),ov=S.overrideMaterial,bg=S.background;
 sun.castShadow=true;R.shadowMap.needsUpdate=true;S.overrideMaterial=mProf;S.background=null;R.setRenderTarget(rt1);try{R.render(S,camN)}finally{S.overrideMaterial=ov;S.background=bg;R.setRenderTarget(a);sun.castShadow=false;R.shadowMap.needsUpdate=meu=false}mProf.dispose();
 UL.uSD.value=h.map.depthTexture;UL.uSM.value.copy(h.matrix);UL.uSB.value.x=SUN.y<.4?.28:.16;UL.uSB.value.w=1/l}
// céu do caminho leve: assado uma vez por hora num cubo (as nuvens ficam paradas), já com exposição e curva
const FACE=CEL?512:640;let rtC=null;const camCubo=new T3.CubeCamera(1,3000,null),cenaCeu=new T3.Scene();
const mAssa=new T3.ShaderMaterial({side:T3.BackSide,depthWrite:false,depthTest:false,fog:false,toneMapped:false,uniforms:{...sky.uniforms,toneMappingExposure:{value:1}},vertexShader:sky.vertexShader,
 defines:CEL?{ASSADO:1}:{},
 fragmentShader:T3.ShaderChunk.tonemapping_pars_fragment+'\n'+CEU.replace('#include <tonemapping_fragment>','gl_FragColor.rgb=CustomToneMapping(gl_FragColor.rgb);').replace('#include <colorspace_fragment>','gl_FragColor=sRGBTransferOETF(gl_FragColor);gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;')});
const mCubo=new T3.ShaderMaterial({name:'ceu_leve',side:T3.BackSide,depthWrite:false,fog:false,toneMapped:false,uniforms:{uC:{value:null}},vertexShader:sky.vertexShader,fragmentShader:'uniform samplerCube uC;varying vec3 d;void main(){gl_FragColor=vec4(textureCube(uC,d).rgb,1.);}'});
function assaCeu(){ceuSujo=false;if(!mCeuMalha)return;if(!rtC){rtC=new T3.WebGLCubeRenderTarget(FACE,{generateMipmaps:false,minFilter:T3.LinearFilter,magFilter:T3.LinearFilter,depthBuffer:false});mCubo.uniforms.uC.value=UL.uCub.value=rtC.texture;const m=new T3.Mesh(new T3.SphereGeometry(100,32,16),mAssa);m.frustumCulled=false;cenaCeu.add(m)}
 mAssa.uniforms.toneMappingExposure.value=R.toneMappingExposure;const a=R.getRenderTarget(),f=R.getActiveCubeFace(),m=R.getActiveMipmapLevel();camCubo.renderTarget=rtC;camCubo.update(R,cenaCeu);R.setRenderTarget(a,f,m);mAssa.dispose();mCeuMalha.material=mCubo}
// estrelas do celular: ~420 pontos numa chamada, só à noite; a cintilação seria trabalho por quadro sem ganho
let estr=null;function estrelas(){if(!CEL||estr)return;const P=[],K=[];let sd=11;const rn=()=>{sd=sd*16807%2147483647;return sd/2147483647};while(P.length<420*3){const y=.09+.9*rn()*rn()+.01,a=rn()*6.2832,q=Math.sqrt(Math.max(0,1-y*y)),b=rn();P.push(Math.cos(a)*q*1500,y*1500,Math.sin(a)*q*1500);K.push(.16+.84*b*b*b*b,rn())}
 const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.setAttribute('k',new T3.Float32BufferAttribute(K,2));
 estr=new T3.Points(g,new T3.ShaderMaterial({name:'estrelas',transparent:true,depthWrite:false,fog:false,toneMapped:false,blending:T3.AdditiveBlending,uniforms:{f:{value:1},e:{value:1}},vertexShader:'attribute vec2 k;uniform float f,e;varying vec3 c;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=e*(1.3+1.5*k.x);c=mix(vec3(1.,.86,.7),vec3(.75,.85,1.),k.y)*(k.x*f*smoothstep(90.,420.,position.y)+.0);}',fragmentShader:'varying vec3 c;void main(){vec2 q=gl_PointCoord-.5;gl_FragColor=vec4(c*smoothstep(.5,.15,length(q)),1.);}'}));
 estr.name='estrelas';estr.renderOrder=901;estr.frustumCulled=false;estr.visible=false;S.add(estr)}
// luz do céu (sem nuvem desenhada, com a cor média delas) integrada em 1ª ordem; 160 direções bastam para um degradê liso
const DIR=[];for(let i=0;i<160;i++){const y=1-2*(i+.5)/160,q=Math.sqrt(1-y*y),a=i*2.399963;DIR.push([Math.cos(a)*q,y,Math.sin(a)*q])}
const ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const cs=[0,0,0];function ceuEm(v,e){const y=Math.max(v[1],0),o=e.sol,s=cl(v[0]*o[0]+v[1]*o[1]+v[2]*o[2],0,1),az=cl((v[0]*o[0]+v[2]*o[2])/(Math.hypot(v[0],v[2])*Math.hypot(o[0],o[2])+1e-5)*.5+.5,0,1),t=1-Math.exp(-y*3.4),h=Math.exp(-y*13)*.75,L=1+(.72+.4*az-1)*(1-e.nt)*(1-ss(.1,.6,o[1])),
 g=Math.pow(s,7)*.2+Math.pow(s,42)*.5+Math.exp(-y*7)*Math.pow(az,5)*.42*(1-ss(.12,.62,o[1])),nu=.36*ss(.012,.13,v[1]),fu=Math.exp(-y*9)*.55,ch=v[1]<0?Math.min(1,-v[1]*6):0;
 for(let i=0;i<3;i++){let c=e.hor[i]+(e.ceu[i]-e.hor[i])*t;c+=(e.hor[i]*1.06-c)*h;c=c*L+e.po[i]*g;let k=e.ns[i]+(e.nv[i]-e.ns[i])*.55;k+=(c-k)*fu;c+=(k-c)*nu;cs[i]=c+(e.chao[i]-c)*ch}return cs}
function luzCeu(e){for(const v of SH)v.set(0,0,0);const n=DIR.length;for(const v of DIR){const c=ceuEm(v,e);SH[0].x+=c[0];SH[0].y+=c[1];SH[0].z+=c[2];for(let i=0;i<3;i++){SH[i+1].x+=c[0]*v[i];SH[i+1].y+=c[1]*v[i];SH[i+1].z+=c[2]*v[i]}}
 SH[0].multiplyScalar(Math.PI/n);for(let i=1;i<4;i++)SH[i].multiplyScalar(2*Math.PI/n);
 if(e.nt>0){SH[0].x+=.1*e.nt;SH[0].y+=.11*e.nt;SH[0].z+=.12*e.nt} // os refletores também estão no mapa de reflexo da noite dos níveis 2/3
 const m=(c,a)=>c.setRGB(a[0],a[1],a[2]);m(UL.uCT.value,e.ceu);m(UL.uCH.value,e.hor);m(UL.uCC.value,e.chao)}

// ---------- sombra dinâmica dos karts: 1 malha instanciada desenhada do ponto de vista do sol, 2 cascatas num atlas ----------
const MAXK=16,cam0=new T3.OrthographicCamera(),cam1=new T3.OrthographicCamera(),SD=new T3.Scene();SD.matrixWorldAutoUpdate=false;
const mProf=new T3.MeshBasicMaterial({side:T3.DoubleSide,colorWrite:false,fog:false});
let rt=null,lado=0,casc=0,simples=null;const malha=[null,null],LADO=CEL?[0,0,1024,1536]:[0,1024,1536,2048];
function alvo(n){const l=LADO[n],c=!l?0:CEL||n===1?1:2;if(l===lado&&c===casc)return;if(rt){rt.depthTexture.dispose();rt.dispose();rt=null}lado=l;casc=c;U.uLP.value.x=0;if(!c){U.uLD.value=simples;return}
 const d=new T3.DepthTexture(l*c,l,CEL?T3.UnsignedShortType:T3.UnsignedIntType);d.format=T3.DepthFormat;d.minFilter=d.magFilter=T3.LinearFilter;d.compareFunction=T3.LessEqualCompare;
 rt=new T3.WebGLRenderTarget(l*c,l,{format:T3.RedFormat,minFilter:T3.NearestFilter,magFilter:T3.NearestFilter,depthTexture:d,generateMipmaps:false});rt.scissorTest=true;U.uLP.value.y=1/c;U.uLP.value.z=1/l;const q=R.getRenderTarget();R.setRenderTarget(rt);R.clear();R.setRenderTarget(q);U.uLD.value=d}
// alvo 1x1 usado quando a sombra dinâmica está desligada (o shader sempre precisa de uma textura de comparação válida)
{const d=new T3.DepthTexture(1,1,T3.UnsignedIntType);d.compareFunction=T3.LessEqualCompare;simples=d;const r=new T3.WebGLRenderTarget(1,1,{depthTexture:d}),a=R.getRenderTarget();R.setRenderTarget(r);R.clear();R.setRenderTarget(a);U.uLD.value=d}
// silhueta: junta as malhas opacas de um kart e simplifica por agrupamento de vértices numa grade
const grade=(P,I,q)=>{const key=new Map(),acc=[],id=new Int32Array(P.length/3);for(let i=0;i<id.length;i++){const a=Math.round(P[i*3]/q),b=Math.round(P[i*3+1]/q),c=Math.round(P[i*3+2]/q),k=(a+500)*1e6+(b+500)*1e3+c+500;let j=key.get(k);if(j===undefined){key.set(k,j=acc.length);acc.push([0,0,0,0])}const s=acc[j];s[0]+=P[i*3];s[1]+=P[i*3+1];s[2]+=P[i*3+2];s[3]++;id[i]=j}
 const T=[],vis=new Set();for(let i=0;i<I.length;i+=3){const a=id[I[i]],b=id[I[i+1]],c=id[I[i+2]];if(a===b||b===c||a===c)continue;const s=[a,b,c].sort((x,y)=>x-y),k=s[0]*4e9+s[1]*65536+s[2];if(vis.has(k))continue;vis.add(k);T.push(a,b,c)}
 const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(acc.flatMap(s=>[s[0]/s[3],s[1]/s[3],s[2]/s[3]]),3));g.setIndex(T);return g};
let forma=null; // {tri, perto:bool}
function silhueta(k,perto){const g=k.g,u=g.userData,P=[],I=[],inv=new T3.Matrix4(),M=new T3.Matrix4(),v=V();if(u.fantasma)return false;g.updateMatrixWorld(true);inv.copy(g.matrixWorld).invert();
 const junta=(geo,m,ob)=>{const p=geo.attributes.position,b=P.length/3;for(let i=0;i<p.count;i++){(ob&&ob.isSkinnedMesh?ob.getVertexPosition(i,v):v.fromBufferAttribute(p,i)).applyMatrix4(m);P.push(v.x,v.y,v.z)}if(geo.index)for(let i=0;i<geo.index.count;i++)I.push(b+geo.index.getX(i));else for(let i=0;i<p.count;i++)I.push(b+i)};
 if(u.sombra)junta(u.sombra,M.identity());
 else{const anda=o=>{if(!o.visible&&o!==u.h||o===u.lod||o===u.blob||o.isSprite)return;const m=Array.isArray(o.material)?o.material[0]:o.material;if(o.isMesh&&o.geometry&&m&&!m.transparent&&o.renderOrder!==1){M.multiplyMatrices(inv,o.matrixWorld);if(o.isInstancedMesh){const q=new T3.Matrix4();for(let i=0;i<o.count;i++){o.getMatrixAt(i,q);junta(o.geometry,q.premultiply(M))}}else junta(o.geometry,M,o)}o.children.forEach(anda)};
  g.children.forEach(anda)}
 if(I.length<300)return false;
 [.035,.09].forEach((q,i)=>{let geo;if(!i&&I.length<15000){geo=new T3.BufferGeometry();geo.setAttribute('position',new T3.Float32BufferAttribute(P,3));geo.setIndex(I)}else geo=grade(P,I,q);if(!malha[i]){malha[i]=new T3.InstancedMesh(geo,mProf,MAXK);malha[i].frustumCulled=false;malha[i].matrixAutoUpdate=false}else{malha[i].geometry.dispose();malha[i].geometry=geo}});
 forma={tri:malha.map(m=>m.geometry.index.count/3),perto:perto||!!u.sombra};return true}
const fantasma=k=>{const u=k.g.userData;if(u.sombra===null)return u.fantasma=true;if(u.fantasma===undefined){let t=0,n=0;k.g.traverse(o=>{if(o.isMesh&&o!==u.blob&&o!==u.lod&&o.renderOrder!==1&&o.material&&!Array.isArray(o.material)){n++;if(o.material.transparent)t++}});u.fantasma=n>0&&t>=n*.5}return u.fantasma};
const BI=new T3.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),dirS=V(),cen=V(),foco=V(),cx=V(),cy=V(),tmp=V(),CIMA=V(0,1,0);
function enquadra(cam,c,r,U4,texels){ // câmera ortográfica do sol, presa à grade de texels para a borda não tremer
 cx.crossVectors(CIMA,dirS).normalize();cy.crossVectors(dirS,cx);const t=2*r/texels,a=Math.round(c.dot(cx)/t)*t,b=Math.round(c.dot(cy)/t)*t,z=c.dot(dirS);
 tmp.set(0,0,0).addScaledVector(cx,a).addScaledVector(cy,b).addScaledVector(dirS,z);cam.position.copy(tmp).addScaledVector(dirS,60);cam.up.copy(CIMA);cam.lookAt(tmp);cam.left=-r;cam.right=r;cam.top=r;cam.bottom=-r;cam.near=0;cam.far=60+r*1.6+20;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
 U4.value.copy(BI).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);return t}
const custo={chamadas:0,tri:0};let dyn=false,raio=0;
function passe(){custo.chamadas=custo.tri=0;dyn=false;raio=0;const ks=PK.ks;U.uLP.value.x=0;if(!casc||!ks.length)return;
 let melhor=null,dm=1e9;for(const k of ks){k.g.updateMatrixWorld(true);if(fantasma(k))continue;const d=k.g.position.distanceTo(C.position);if(d<dm){dm=d;melhor=k}}
 if(!melhor)return;if(!forma||!forma.perto&&dm<40){if(!silhueta(melhor,dm<40)&&!forma)return}
 // foco da cascata próxima
 const f=ks.find(k=>k.n===PK.foc)||ks[0],cam=PK.cam;let r;
 if(cam==='livre'||cam==='cima'){foco.copy(PK.look);foco.y=0;const d=C.position.distanceTo(foco);r=cl(d*.55,7,60);if(cam==='cima')foco.copy(f.g.position)}
 else{foco.copy(f.g.position);r=cam==='tv'?13:16;if(cam!=='tv'){C.getWorldDirection(tmp);tmp.y=0;foco.addScaledVector(tmp.normalize(),7)}}
 dirS.copy(luzDin);const cab=[];malha[0].count=0;for(const k of ks)if(!fantasma(k)&&k.g.visible&&malha[0].count<MAXK&&Math.hypot(k.g.position.x-foco.x,k.g.position.z-foco.z)<r*1.5+8)malha[0].setMatrixAt(malha[0].count++,k.g.matrixWorld),cab.push(k);
 malha[0].instanceMatrix.needsUpdate=true;U.uLP.value.w=enquadra(cam0,foco,r,U.uLM0,lado);
 const rt0=R.getRenderTarget(),af=R.getActiveCubeFace(),am=R.getActiveMipmapLevel(),ar=R.info.autoReset,sm=R.shadowMap.enabled;R.info.autoReset=false;R.shadowMap.enabled=false;const c0=R.info.render.calls,t0=R.info.render.triangles;
 const des=(i,cam)=>{rt.viewport.set(i*lado,0,lado,lado);rt.scissor.set(i*lado,0,lado,lado);R.setRenderTarget(rt);R.clear(true,true,false);if(!malha[i].count)return;SD.children.length=0;SD.children.push(malha[i]);const ac=R.autoClear;R.autoClear=false;R.render(SD,cam);R.autoClear=ac};
 des(0,cam0);
 if(casc>1){const m=malha[1];m.count=0;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const k of ks)if(!fantasma(k)&&k.g.visible&&m.count<MAXK){const p=k.g.position;m.setMatrixAt(m.count++,k.g.matrixWorld);x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z)}
  m.instanceMatrix.needsUpdate=true;cen.set((x0+x1)/2,0,(z0+z1)/2);const q=Math.ceil((Math.hypot(x1-x0,z1-z0)/2+10)/20)*20;U.uLS.value.z=enquadra(cam1,cen,q,U.uLM1,lado);des(1,cam1)}
 R.setRenderTarget(rt0,af,am);custo.chamadas=R.info.render.calls-c0;custo.tri=R.info.render.triangles-t0;R.info.autoReset=ar;R.shadowMap.enabled=sm;
 U.uLP.value.x=casc;dyn=true;raio=r;return cab}

// ---------- contato: mancha suave sob cada kart (a luz do céu que o assoalho tapa); 1 draw call ----------
const mCont=new T3.MeshBasicMaterial({color:'#000',transparent:true,depthWrite:false,opacity:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
 alphaMap:(()=>{const t=new T3.CanvasTexture(PK.cvs(64,96,(x,w,h)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);x.filter='blur(7px)';x.fillStyle='#fff';x.beginPath();x.roundRect(13,13,w-26,h-26,8);x.fill();x.filter='none'}));return t})()});
const cont=(()=>{const g=new T3.PlaneGeometry(1.95,2.75);g.rotateX(-Math.PI/2);g.translate(0,.02,0);const m=new T3.InstancedMesh(g,mCont,MAXK);m.count=0;m.frustumCulled=false;m.renderOrder=1;m.name='luz_contato';S.add(m);return m})();

// ---------- oclusão de ambiente do cenário: altura vista de cima -> horizonte em 8 direções -> textura (R oclusão, G altura) ----------
const mAlt=new T3.ShaderMaterial({side:T3.DoubleSide,vertexShader:`varying float vY;
#include <common>
void main(){
#include <begin_vertex>
#include <project_vertex>
vec4 w=vec4(transformed,1.);
#ifdef USE_INSTANCING
w=instanceMatrix*w;
#endif
vY=(modelMatrix*w).y;}`,fragmentShader:`varying float vY;void main(){gl_FragColor=vec4(clamp(vY/${ALT.toFixed(1)},0.,1.),0.,0.,1.);}`});
const mOcl=new T3.ShaderMaterial({uniforms:{h:{value:null}},depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D h;varying vec2 u;void main(){float a=0.,cob=0.,pc=0.;
 for(int i=0;i<12;i++){float t=float(i)*.5236+.2;vec2 d=vec2(cos(t),sin(t));float s=0.;
  for(int j=0;j<5;j++){float r=j==0?.35:j==1?.9:j==2?1.9:j==3?3.8:7.5;float y=texture2D(h,u+d*r/${SPAN.toFixed(1)}).r*${ALT.toFixed(1)};if(y>.12)s=max(s,y*y/(y*y+r*r));if(j<4){float p=1./(1.+r);cob+=step(1.7,y)*p;pc+=p;}}
  a+=1.-s;}
 a/=12.;cob/=pc;float o=mix(a,max(a,.42),smoothstep(.45,.95,cob));gl_FragColor=vec4(clamp(o,.2,1.),texture2D(h,u).r,0.,1.);}`});
let rA=null,rL=0,aoSujo=true;
function oclusao(){const l=PK.qual.n>1&&!CEL?2048:1024;if(!rA||rL!==l){rA&&rA.dispose();rL=l;rA=new T3.WebGLRenderTarget(l,l,{format:T3.RGFormat,depthBuffer:false,generateMipmaps:false});U.uLA.value=rA.texture}
 const rH=new T3.WebGLRenderTarget(l,l,{format:T3.RedFormat,minFilter:T3.LinearFilter,magFilter:T3.LinearFilter,generateMipmaps:false}),cam=new T3.OrthographicCamera(-SPAN/2,SPAN/2,SPAN/2,-SPAN/2,0,64);cam.position.set(0,60,0);cam.up.set(0,0,-1);cam.lookAt(0,0,0);cam.updateMatrixWorld();
 const some=[];S.traverse(o=>{if(!o.visible)return;const m=Array.isArray(o.material)?o.material[0]:o.material;if(o.isSprite||o===NT.grupo||o===cont||o===som||PK.ks.some(k=>k.g===o)||m&&m.transparent&&!(m.alphaTest>0)||m===sky||o===PK.flag){some.push(o);o.visible=false}});
 const rt0=R.getRenderTarget(),ov=S.overrideMaterial,bg=S.background,sm=R.shadowMap.enabled,cc=R.getClearColor(new T3.Color()),ca=R.getClearAlpha();S.overrideMaterial=mAlt;S.background=null;R.shadowMap.enabled=false;R.setClearColor(0,1);
 R.setRenderTarget(rH);R.clear();R.render(S,cam);S.overrideMaterial=ov;S.background=bg;some.forEach(o=>{o.visible=true});
 const q=new T3.Mesh(new T3.PlaneGeometry(2,2),mOcl),e=new T3.Scene();q.frustumCulled=false;e.add(q);mOcl.uniforms.h.value=rH.texture;R.setRenderTarget(rA);R.render(e,cam);
 R.setRenderTarget(rt0);R.setClearColor(cc,ca);R.shadowMap.enabled=sm;q.geometry.dispose();rH.dispose();mOcl.uniforms.h.value=null;U.uLO.value.w=1;aoSujo=false;mAlt.dispose();mOcl.dispose()} // só rodam de vez em quando: soltam os programas

// ---------- sombra estática: enquadra o terreno visto do sol (sombras longas inteiras) ----------
let meu=false;const SMAP=CEL?[2048,2048,2048,2048]:[2048,2048,4096,4096];
function sombra(){sun.position.copy(SUN).multiplyScalar(300);sun.target.position.set(0,0,0);sun.updateMatrixWorld();sun.target.updateMatrixWorld();const c=sun.shadow.camera;c.position.copy(sun.position);c.up.set(0,1,0);c.lookAt(0,0,0);c.updateMatrixWorld(true);const m=c.matrixWorldInverse;let a=1e9,b=-1e9,d=1e9,e=-1e9,n=1e9,f=-1e9;
 for(const x of[-200,200])for(const z of[-195,165])for(const y of[-1,15]){tmp.set(x,y,z).applyMatrix4(m);a=Math.min(a,tmp.x);b=Math.max(b,tmp.x);d=Math.min(d,tmp.y);e=Math.max(e,tmp.y);n=Math.min(n,-tmp.z);f=Math.max(f,-tmp.z)}
 c.left=a;c.right=b;c.bottom=d;c.top=e;c.near=Math.max(1,n-10);c.far=f+10;c.updateProjectionMatrix();const q=SMAP[PK.qual.n];if(sun.shadow.mapSize.x!==q){sun.shadow.mapSize.set(q,q);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
 sun.shadow.bias=-.0004;sun.shadow.normalBias=SUN.y<.4?.2:.1;sun.shadow.radius=1;R.shadowMap.needsUpdate=true;meu=true;sombraSuja=true}

// ---------- reflexo do ambiente (PMREM do céu de cada hora, feito uma vez e guardado) ----------
const envs={};
function ambiente(h){if(envs[h])return envs[h].texture;const g=copia(EST);aplicaCeu(H[h]);sky.uniforms.env.value=1;const e=new T3.Scene(),gs=new T3.SphereGeometry(50,32,20),gp=new T3.SphereGeometry(1,8,6),mm=new T3.MeshBasicMaterial({color:new T3.Color(24,26,29)});e.add(new T3.Mesh(gs,sky));
 if(h==='noite')for(let k=0;k<9;k++){const a=k*2.4+.4,el=.35+((k*5)%4)*.15,q=new T3.Mesh(gp,mm);q.position.set(Math.cos(a)*Math.cos(el)*40,Math.sin(el)*40,Math.sin(a)*Math.cos(el)*40);q.scale.setScalar(k%3?1.2:1.8);e.add(q)}
 const pm=new T3.PMREMGenerator(R),rt0=R.getRenderTarget();envs[h]=pm.fromScene(e,0,.1,100);R.setRenderTarget(rt0);pm.dispose();gs.dispose();gp.dispose();mm.dispose();sky.uniforms.env.value=0;aplicaCeu(g);return envs[h].texture}

// ---------- aplicação de um estado (interpolável) ----------
const copia=o=>{const r={};for(const k in o)r[k]=Array.isArray(o[k])?o[k].slice():o[k];return r};
const mistura=(a,b,k)=>{const r={};for(const c in b)r[c]=Array.isArray(b[c])?b[c].map((v,i)=>a[c][i]+(v-a[c][i])*k):typeof b[c]==='number'?a[c]+(b[c]-a[c])*k:k<.5?a[c]:b[c];const l=Math.hypot(...r.sol);r.sol=r.sol.map(v=>v/l);return r};
function aplicaCeu(e){const u=sky.uniforms;u.sun.value.set(...e.sol);u.top.value.setRGB(...e.ceu);u.hor.value.setRGB(...e.hor);u.chao.value.setRGB(...e.chao);u.po.value.setRGB(...e.po);u.nv.value.setRGB(...e.nv);u.ns.value.setRGB(...e.ns);u.cob.value=e.cob;u.nt.value=e.nt}
const nivelAmb=e=>lum(e.ceu)*.5+lum(e.hor)*.5+.004;
let EST=copia(H.dia),envH='dia',postBase=null;const luzDin=V(...H.dia.sol);
function aplica(e,q){EST=e;aplicaCeu(e);sun.color.setRGB(...e.cor);sun.intensity=e.i*q;if(hemi){hemi.color.setRGB(...e.hs);hemi.groundColor.setRGB(...e.hc);hemi.intensity=e.hi}
 R.toneMappingExposure=e.exp;if(S.fog){S.fog.color.setRGB(...e.fog);S.fog.near=e.fn;S.fog.far=e.ff}PK.$('st').style.background=e.bg;
 U.uLG.value.set(...e.po).multiplyScalar(.45);U.uLB.value.set(...e.sol);U.uLO.value.x=e.ao;U.uLO.value.y=cl(nivelAmb(e)/nivelAmb(H[envH]),.15,4);if(leve)luzCeu(e);NT._k(e.k);U.uLS.value.x=e.som;U.uLS.value.y=(1-e.som)*.8;posto(e)}
// pós-processamento (módulo render, se existir): ganho do bloom, temperatura e saturação por hora, em cima do ajuste dele
function posto(e){const p=PK.post;if(!p)return;const w=e.w;if(p.presets&&p.presets.dia&&p.presets.noite){p.auto=false;const D=p.presets.dia,N=p.presets.noite;
  for(const g of['bloom','ao','cor'])for(const k in D[g])p[g][k]=D[g][k]+(N[g][k]-D[g][k])*e.nt;for(const k of['vinheta','nitidez'])if(D[k]!=null)p[k]=D[k]+(N[k]-D[k])*e.nt;
  p.bloom.forca*=1+.35*w;p.bloom.limiar-=.12*w;p.cor.temperatura+=.03*w;postBase=1;return}
 if(!postBase)postBase={b:p.bloom&&p.bloom.forca,t:p.cor&&p.cor.temperatura};if(p.bloom&&postBase.b!=null)p.bloom.forca=postBase.b*(1+.35*w+.6*e.nt);if(p.cor&&postBase.t!=null)p.cor.temperatura=postBase.t+.1*w-.06*e.nt}

const LZ={hora:'dia',get leve(){return leve},refletor:.95,aoMudar:[],custo,get sombraDin(){return dyn},horas:H};
let tr=null;
function vira(h){SUN.set(...H[h].sol);S.environment=leve?null:ambiente(h);envH=h;sombra();NT._avisa(h==='noite');LZ.aoMudar.forEach(f=>{try{f(h)}catch(e){console.error('PK.luz.aoMudar',e)}})}
LZ.set=(h,ja)=>{if(!H[h]||h===LZ.hora)return;LZ.hora=h;if(!PARADO)try{localStorage.setItem('kart.hora',h)}catch(e){}botoes();ceuSujo=true;if(ja||PARADO||CALMO){tr=null;vira(h);aplica(copia(H[h]),1);PK.redraw()}else tr={de:copia(EST),h,t:0,virou:false}};
LZ.tudo=()=>NT._tudo();LZ.refazer=()=>{aoSujo=true;sombra();PK.redraw()};

// ---------- botões ----------
const bs={};{const g=document.createElement('span');g.id='hora';g.setAttribute('role','group');g.setAttribute('aria-label','Hora do dia');g.style.cssText='display:inline-flex;gap:2px;border-radius:6px;overflow:hidden;flex:none';
 for(const[h,t]of[['dia','Dia'],['tarde','Fim de tarde'],['noite','Noite']]){const b=bs[h]=document.createElement('button');b.type='button';b.textContent=t;b.style.borderRadius='0';b.style.whiteSpace='nowrap';b.onclick=()=>LZ.set(h);g.appendChild(b)}PK.$('ext').prepend(g)}
const botoes=()=>{for(const h in bs)bs[h].setAttribute('aria-pressed',h===LZ.hora)};botoes();

// ---------- quadro ----------
const M=new T3.Matrix4(),lamp=V();let rel=0,conta=0,nf=-1;
const pD=[],pO=[],porD=(a,b)=>pD[a]-pD[b]; // distâncias e ordem dos postes, reaproveitadas
const doFoco=()=>{const ks=PK.ks,n=PK.foc;for(let i=0;i<ks.length;i++)if(ks[i].n===n)return ks[i];return ks[0]};
function refletores(dt){ // direção média dos refletores (sombra da noite) e os dois mais próximos (brilho especular)
 const f=doFoco(),L=NT.postes;if(!f||!L.length)return;const p=PK.cam==='livre'?PK.look:f.g.position;if(pO.length!==L.length){pO.length=pD.length=0;for(let i=0;i<L.length;i++)pO.push(i)}
 for(let i=0;i<L.length;i++)pD[i]=Math.hypot(L[i][0]-p.x,L[i][1]-p.z);pO.sort(porD);lamp.set(0,0,0);
 for(let i=0;i<5&&i<L.length;i++){const q=L[pO[i]],d=pD[pO[i]],w=1/(d*d+40);lamp.x+=(q[0]-p.x)*w;lamp.z+=(q[1]-p.z)*w;lamp.y+=9*w}
 lamp.y=Math.max(lamp.y,Math.hypot(lamp.x,lamp.z)*.42);lamp.normalize();dt&&luzDin.dot(lamp)>.2?luzDin.lerp(lamp,Math.min(1,dt*5)).normalize():luzDin.copy(lamp);
 const on=PK.qual.n>1,d3=L.length>2?pD[pO[2]]:60;for(let i=0;i<2;i++){const q=L[pO[i]];U.uLL.value[i].set(q?q[0]:0,8.8,q?q[1]:0,on&&q?2.1*Math.min(1,Math.max(0,1-pD[pO[i]]/d3)*3):0)}}
const provisorio=()=>{const h=PK.HOOK.render;return !!(h&&h.provisorio)}; // carregando: nada de assar sombra/oclusão a cada PK.refresh()
const achaBlob=g=>{g.userData.blob=g.children.find(c=>c.renderOrder===1&&c.isMesh)||null};
// sombra falsa dos karts no caminho leve (1 chamada a mais): silhueta vista de cima, deslocada para o lado oposto ao sol conforme a
// altura do que faz a sombra: uma para o chassi (0,22 m) e outra menor para o piloto (0,8 m), esticada quando o sol está baixo
const mSom=new T3.MeshBasicMaterial({color:'#000',transparent:true,depthWrite:false,opacity:.72,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
 alphaMap:new T3.CanvasTexture(PK.cvs(64,96,(x,w,h)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);x.filter='blur(1.6px)';x.fillStyle='#fff';const b=(a,c,d,e,q)=>{x.beginPath();x.roundRect(a,c,d,e,q);x.fill()};b(13,10,38,13,6);b(20,10,24,76,6);b(11,34,42,28,6);b(10,66,44,18,5)}))});
const som=(()=>{const g=new T3.PlaneGeometry(1.95,2.75);g.rotateX(-Math.PI/2);const m=new T3.InstancedMesh(g,mSom,MAXK*2);m.count=0;m.visible=false;m.frustumCulled=false;m.renderOrder=1;m.name='luz_sombra';S.add(m);return m})();
const mS=new T3.Matrix4();function projeta(g,h,ex,ez){const p=g.position,o=EST.sol,l=Math.hypot(o[0],o[2])||1,c=Math.min(3.4,l/Math.max(o[1],.1)),dx=-o[0]/l,dz=-o[2]/l,m=mS.elements,e=g.matrixWorld.elements,q=h*c,es=q*.55;
 for(let i=0;i<9;i+=8){const k=i?ez:ex,X=e[i]*k,Z=e[i+2]*k,d=(X*dx+Z*dz)*es;m[i]=X+dx*d;m[i+1]=0;m[i+2]=Z+dz*d}m[4]=0;m[5]=1;m[6]=0;m[12]=p.x+dx*q;m[13]=p.y+.024;m[14]=p.z+dz*q;return mS}
function hora(){const ag=performance.now();tr.t+=Math.min(.12,(ag-(tr.ag||ag))/1500);tr.ag=ag;const x=Math.min(1,tr.t),k=x*x*(3-2*x);if(!tr.virou&&x>=.5){tr.virou=true;vira(tr.h)}aplica(x>=1?copia(H[tr.h]):mistura(tr.de,H[tr.h],k),x>=1?1:Math.pow(Math.abs(2*x-1),.8));if(leve&&mCeuMalha.material!==sky)mCeuMalha.material=sky;if(x>=1){tr=null;ceuSujo=true}}
PK.HOOK.frame.push(dt=>{
 if(tr)hora();
 if(R.shadowMap.needsUpdate){if(!meu)aoSujo=true;sombraSuja=true}meu=false;
 if(!postBase&&PK.post)posto(EST);
 if(S.fog){const a=Math.max(0,Math.sqrt(C.position.x*C.position.x+C.position.y*C.position.y+C.position.z*C.position.z)-150);S.fog.near=EST.fn+a;S.fog.far=EST.ff+a} // câmera longe (Livre): a névoa recua junto e não lava o kartódromo
 if(provisorio())return;
 if(conta++%300===0||nf!==S.children.length){nf=S.children.length;NT._tudo()}
 NT._U.uNK.value=LZ.refletor*NT.k;
 if(aoSujo)oclusao();
 const ks=PK.ks,cab=PK.cam==='cabine',foc=PK.foc;let n=0,j=0;
 if(leve){ // níveis 0 e 1
  if(sombraSuja)assaSombra();if(ceuSujo&&!tr)assaCeu();
  const ds=EST.nt<.5&&sun.intensity>.5;
  if(casc){if(EST.som<.5)refletores(dt);else luzDin.copy(SUN);passe()}else dyn=false; // leve+: sombra de verdade perto do kart em foco; os outros ficam com a falsa
  for(let i=0;i<ks.length;i++){const k=ks[i],g=k.g,u=g.userData,pr=cab&&k.n===foc,fa=fantasma(k);if(u.blob===undefined)achaBlob(g);if(u.blob)u.blob.visible=!pr&&fa;if(!fa&&!pr&&g.visible&&n<MAXK){cont.setMatrixAt(n++,g.matrixWorld);if(ds&&(!dyn||Math.abs(g.position.x-foco.x)+Math.abs(g.position.z-foco.z)>raio)){som.setMatrixAt(j++,projeta(g,.22,1,1));som.setMatrixAt(j++,projeta(g,.8,.42,.36))}}}
  mCont.opacity=dyn?.62:ds?.7:.8}
 else{
  rel+=dt;sky.uniforms.vento.value.set(rel*.0011,rel*.0004);U.uLV.value.set(rel*.0016,rel*.0006,.5,EST.som>.5?(LZ.hora==='dia'?.42:.25)*(tr?Math.abs(2*Math.min(1,tr.t)-1):1):0);
  if(EST.som<.5)refletores(dt);else{luzDin.copy(SUN);if(EST.k>0)refSpec();else U.uLL.value[0].w=U.uLL.value[1].w=0}
  const perto=passe();U.uLS.value.w=1;
  for(let i=0;i<ks.length;i++){const k=ks[i],g=k.g,u=g.userData,pr=cab&&k.n===foc,fa=fantasma(k);if(u.blob===undefined)achaBlob(g);if(u.blob)u.blob.visible=!pr&&fa;if(!fa&&!pr&&g.visible&&n<MAXK)cont.setMatrixAt(n++,g.matrixWorld)}
  mCont.opacity=!dyn?.85:EST.som>.5?.62:.74}
 if(estr){estr.visible=leve&&EST.nt>.02;if(estr.visible){const w=estr.material.uniforms;w.f.value=EST.nt;w.e.value=R.getPixelRatio()}}
 cont.count=n;cont.visible=n>0;if(n)cont.instanceMatrix.needsUpdate=true;som.count=j;som.visible=j>0;if(j)som.instanceMatrix.needsUpdate=true});
const gLuz=V(),refSpec=()=>{gLuz.copy(luzDin);refletores(0);luzDin.copy(gLuz)};
PK.HOOK.setup.push(()=>{for(const k of PK.ks){k.g.updateMatrixWorld(true);if(!fantasma(k))k.g.traverse(o=>{if(o.isMesh&&o.material&&!o.material.isMeshBasicMaterial){o.castShadow=false;o.receiveShadow=true}})}});
// anisotropia: leitura de textura é o que mais pesa no celular; nos níveis 0/1 limita a 2 e 4 (o que já foi enviado é ajustado no lugar)
const gl=R.getContext(),exA=gl.getExtension('EXT_texture_filter_anisotropic'),anMax=R.capabilities.getMaxAnisotropy();let anLim=anMax;const anV=new Set();
R.capabilities.getMaxAnisotropy=()=>anLim;
const anT=t=>{if(!t||!t.isTexture||!(t.anisotropy>1)||anV.has(t)||t.isRenderTargetTexture)return;anV.add(t);const w=R.properties.get(t).__webglTexture;if(!w)return;R.state.bindTexture(gl.TEXTURE_2D,w);gl.texParameterf(gl.TEXTURE_2D,exA.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(t.anisotropy,anLim))};
function aniso(n){const l=Math.min(anMax,n<1?2:n<2?4:CEL?n<3?4:8:anMax);if(!exA||l===anLim)return;anLim=l;anV.clear();S.traverse(o=>{if(!o.material)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){for(const k in m)anT(m[k])}});anV.clear();R.state.unbindTexture()}
// entra/sai do caminho leve: troca shaders, reflexo, curva e sombra de uma vez (0 <-> 1 não muda nada disso: troca sem compilar)
function modo(v,q){if(v===leve){if(NT.leveQ!==q){NT.leveQ=q;NT._remarca()}return}leve=NT.leve=v;NT.leveQ=q;const h=sun.shadow;if(h.map){h.map.depthTexture&&h.map.depthTexture.dispose();h.map.dispose();h.map=null}
 sun.castShadow=!v;R.toneMapping=v?T3.CustomToneMapping:T3.ACESFilmicToneMapping;S.environment=v?null:ambiente(LZ.hora);if(v){luzCeu(EST);ceuSujo=true}else if(mCeuMalha)mCeuMalha.material=sky;NT._remarca();
 // entrando no leve, solta da placa os programas do caminho completo (memória); voltar os recompila
 if(v)S.traverse(o=>{if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose()})}
PK.qual.aoMudar.push(n=>{const v=leve,m=sun.shadow.mapSize.x,q0=!!NT.leveQ;alvo(n);aniso(n);modo(ehLeve(n),CEL&&n>1);if(v&&leve&&m===SMAP[n]&&q0===!!NT.leveQ)return;aoSujo=true;sombra()});
R.domElement.addEventListener('webglcontextrestored',()=>{aoSujo=true;for(const h in envs){envs[h].dispose();delete envs[h]}S.environment=leve?null:ambiente(LZ.hora);ceuSujo=true;if(rtC)mCeuMalha.material=sky;sombra()});

PK.luz=LZ;estrelas();
// noite e fim de tarde preparados nas folgas: grupo da noite, mapa de luz, programas e (níveis completos) o reflexo de cada hora
PK.HOOK.folga.push(ms=>NT._folga(ms));for(const h of['noite','tarde'])PK.HOOK.folga.push(()=>{if(!leve&&!envs[h])ambiente(h)});
alvo(PK.qual.n);PK.HOOK.setup[PK.HOOK.setup.length-1]();aniso(PK.qual.n);if(ehLeve(PK.qual.n))modo(true,CEL&&PK.qual.n>1);else S.environment=ambiente('dia');SUN.set(...H.dia.sol);aplica(copia(H.dia),1);sombra();aoSujo=true;NT._tudo();PK.redraw();
let gh='';if(!PARADO)try{gh=localStorage.getItem('kart.hora')||''}catch(e){}const hh=(location.hash.match(/tarde|noite/)||[])[0]||(H[gh]&&gh!=='dia'?gh:'');if(hh)setTimeout(()=>LZ.set(hh,true),0);
})();
