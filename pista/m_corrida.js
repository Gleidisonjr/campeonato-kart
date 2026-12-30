// corrida: lista de momentos da bateria (PK.momentos), lida da mesma tabela que move os karts. Dono: `corrida`.
// Tudo aqui é reconstituição: a folha não traz volta a volta. Calculado uma vez por bateria e guardado; nada roda por quadro.
(()=>{'use strict';const P=window.PK,D=P.DIN,H=.1,L=P.LEN;
 const nomeCurva=x=>{const c=P.curva(x/L);return c?c.name.toLowerCase():'reta'};
 // posição na corrida do kart a no passo i (1 = líder)
 const lugar=(K,a,i)=>{let p=1;const x=K[a].x[i];for(let b=0;b<K.length;b++)if(b!==a&&(K[b].x[i]>x||K[b].x[i]===x&&b<a))p++;return p};
 // ultrapassagens (a ordem muda e fica mudada por 2 s) e trechos lado a lado que não viraram ultrapassagem
 const varre=B=>{const K=B.K,n=K.length,O=[],J=[];
  for(let a=0;a<n;a++)for(let b=a+1;b<n;b++){const x=K[a].x,y=K[b].x,u=K[a].o,w=K[b].o,F=Math.min(K[a].d.fin,K[b].d.fin)/H-2|0;let s=0,ct=-1,l0=-1,ul=-99;
   const fecha=i=>{if(l0>=0&&ul-l0>=14)J.push({a,b,i0:l0,i1:ul});l0=-1};
   for(let i=50;i<F;i++){const g=x[i]-y[i],q=g>0?1:-1,ag=g<0?-g:g;if(!s)s=q;if(q!==s){if(ct<0)ct=i;if(i-ct>=20){O.push({i:ct,a:q>0?a:b,b:q>0?b:a});s=q;ct=-1}}else ct=-1;
    if(ag<2.7&&Math.abs(u[i]-w[i])>1.15){if(l0<0)l0=i;ul=i}else if(l0>=0&&i-ul>12)fecha(i)}fecha(F)}
  O.sort((p,q)=>p.i-q.i);return{O,J:J.filter(j=>!O.some(o=>(o.a===j.a&&o.b===j.b||o.a===j.b&&o.b===j.a)&&o.i>j.i0-40&&o.i<j.i1+40))}};
 const calcula=(B,ht)=>{const K=B.K,v=varre(B),M=[],nm=a=>K[a].d.name,vt=(a,t)=>Math.max(1,Math.min(K[a].d.laps,Math.floor(K[a].x[Math.round(t/H)]/L)+1)),poe=(t,tipo,a,b,peso,texto,m)=>M.push({t:Math.round(t*10)/10,tipo,a:a==null?null:nm(a),b:b==null?null:nm(b),volta:a==null?1:vt(a,t),texto,peso,...m});
  poe(0,'largada',null,null,60,'Largada',{});
  for(const o of v.O){const p=lugar(K,o.a,Math.min(K[0].x.length-1,o.i+20)),x=K[o.a].x[o.i],er=(K[o.b].d.pl?K[o.b].d.pl.inc:[]).some(e=>o.i*H>e.t0-.5&&o.i*H<e.t1+2.5);poe(o.i*H,p===1?'lider':'ultrapassagem',o.a,o.b,p===1?70:p<=5?50:40,p===1?`${nm(o.a)} passa ${nm(o.b)} e assume a ponta`:`${nm(o.a)} passa ${nm(o.b)} · agora é P${p}`,{pos:p,onde:nomeCurva(x),noErro:er})}
  for(const j of v.J){const i=(j.i0+j.i1)>>1,fr=K[j.a].x[j.i0]<K[j.b].x[j.i0]?j.a:j.b,tr=fr===j.a?j.b:j.a,p=Math.min(lugar(K,j.a,i),lugar(K,j.b,i));poe(i*H,'lado',fr,tr,p<=5?30:24,`${nm(fr)} põe de lado em ${nm(tr)}`,{pos:p,t0:j.i0*H,t1:j.i1*H,onde:nomeCurva(K[fr].x[i])})}
  K.forEach((k,a)=>{for(const e of k.d.pl?k.d.pl.inc:[]){const t=e.t0+.9;poe(t,'erro',a,null,e.esc?35:22,e.esc?`${nm(a)} escapou na ${nomeCurva(e.cv*P.DS)}`:`${nm(a)} abriu demais na ${nomeCurva(e.cv*P.DS)}`,{pos:lugar(K,a,Math.round(t/H)),fora:!!e.esc})}});
  const bt=ht[2],mb=K.findIndex(k=>k.d.best===bt);if(mb>=0&&K[mb].d.pl)poe(K[mb].d.pl.C[K[mb].d.pl.bl],'melhor',mb,null,20,`Melhor volta da bateria · ${P.f3(bt)}`,{volta:K[mb].d.bl});
  const w=K[0];if(w.d.pl&&w.d.laps>1)poe(w.d.pl.C[w.d.laps-1]+.1,'ultima',0,null,18,'Última volta',{});
  poe(w.d.fin,'chegada',0,null,100,`${w.d.name} vence`,{volta:w.d.laps});
  return M.sort((p,q)=>p.t-q.t||q.peso-p.peso)};
 const G=new Map();
 P.momentos=(h=P.heat)=>{if(!P.HEAT[h]||P.HEAT[h][3].vazia||!D.pronta(h))return[];const B=D.bateria(h);let m=G.get(h);if(!m||m.B!==B){m={B,L:calcula(B,P.HEAT[h])};G.set(h,m)}return m.L};
 P.corrida={calcula,lugar};
})();
