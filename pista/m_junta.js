// integração: pequenos acertos por quadro (sem alocar e sem relógio próprio)
(()=>{const PK=window.PK;
 let gr0=false;PK.HOOK.setup.push(()=>{gr0=true});
 PK.HOOK.frame.push(()=>{const ks=PK.ks,rep=PK.mode==='replay',t=PK.t,cab=PK.cam==='cabine',foc=PK.foc;
  // nomes no grid em três alturas para não se empilharem (passada a largada, um último acerto e não mexe mais)
  const gr=rep&&t<7;if(gr||gr0){gr0=gr;const w=gr?Math.min(1,(7-t)/2):0;for(let i=0;i<ks.length;i++){const k=ks[i],l=k.g.userData.l;if(!l)continue;if(l.userData.y0===undefined)l.userData.y0=l.position.y;l.position.y=l.userData.y0+w*(((k.d?k.d.pos:1)-1)%3)*.55}}
  // na câmera Cabine, esconde a sombra do próprio kart (aparecia como um trapézio escuro à frente)
  if(cab)for(let i=0;i<ks.length;i++){const s=ks[i].g.userData.blob;if(s&&ks[i].n===foc)s.visible=false}})})();
