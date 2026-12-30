// Biblioteca do app de kart: desenhos, conquistas, estatísticas e gráficos. Usada pelo app e pela proposta.
const K=(()=>{
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const FAM={gloria:['Glória','Fita vermelha: resultado na pista'],reg:['Constância','Fita azul: regularidade e presença'],evo:['Evolução','Fita verde: melhorar e se superar'],zoa:['Zoeira','Fita amarela: para a resenha do grupo']};
const B=[
['vitoria','Primeirão','gloria','Venceu a corrida','<path d="M14 6h20v5h8c0 9-4 13-10 14-2 3-4 4-6 5v6h7v5H15v-5h7v-6c-2-1-4-2-6-5C10 24 6 20 6 11h8zm-4 9c1 3 2 5 4 6v-6zm24 0v6c2-1 3-3 4-6z"/>'],
['podio','Pódio','gloria','Terminou entre os três primeiros','<path d="M17 14h14v28H17zM2 24h13v18H2zM33 29h13v13H33z"/><circle cx="24" cy="7" r="5"/>'],
['volta','Volta voadora','gloria','Fez a melhor volta da corrida','<path fill-rule="evenodd" d="M20 2h8v5a18 18 0 1 1-8 0zM24 12a12 12 0 1 0 .01 0zM22 15h4v9l6 4-2 3-8-5z"/>'],
['barba','Barba e cabelo','gloria','Venceu e fez a melhor volta na mesma corrida','<path d="M24 2l6 13 14 2-10 10 2 14-12-7-12 7 2-14L4 17l14-2z"/>'],
['campeao','Campeão do semestre','gloria','Terminou o semestre em 1º','<path d="M4 12l10 9L24 6l10 15 10-9-4 24H8zM8 38h32v5H8z"/>'],
['relogio','Reloginho','reg','Foi o mais regular da corrida','<path fill-rule="evenodd" d="M4 30a20 20 0 0 1 40 0v8H4zm18 0a3 3 0 1 0 5 0l8-13z"/>'],
['embalado','Embalado','reg','Três pódios seguidos','<path d="M4 8h9l11 16-11 16H4l11-16zM22 8h9l11 16-11 16h-9l11-16z"/>'],
['cativa','Cadeira cativa','reg','Correu todas as etapas do semestre','<path fill-rule="evenodd" d="M5 8h7V3h5v5h14V3h5v5h7v35H5zm5 10v20h28V18zm4 9l4-3 4 5 9-9 3 4-12 12z"/>'],
['recorde','Recorde pessoal','evo','Bateu a própria melhor volta','<path d="M4 34l13-13 8 7 11-13-5-5h14v14l-5-5-15 18-8-7-8 9z"/>'],
['escalador','Escalador','evo','Ganhou quatro ou mais posições desde a largada','<path d="M3 40L18 12l7 12 5-7 15 23zM18 2l11 4-11 4z"/>',1],
['chuva','Rei da chuva','evo','Venceu com a pista molhada','<path d="M12 26a9 9 0 0 1 1-18 12 12 0 0 1 22 3 8 8 0 0 1 0 15zM13 31h4l-4 11H9zM24 31h4l-4 11h-4zM35 31h4l-4 11h-4z"/>',1],
['lanterna','Lanterna','zoa','Foi o último a se classificar','<path fill-rule="evenodd" d="M17 3h14v5h-3v4h6l3 6v20l-4 6H15l-4-6V18l3-6h6V8h-3zm7 14c-6 7-7 10-7 13a7 7 0 0 0 14 0c0-3-1-6-7-13z"/>'],
['brita','Ficou na brita','zoa','Não completou 75% das voltas','<path d="M9 5l10 10L29 5l6 6-10 10 10 10-6 6-10-10L9 37l-6-6 10-10L3 11z"/><circle cx="40" cy="40" r="4"/><circle cx="30" cy="43" r="3"/><circle cx="43" cy="30" r="2.5"/>'],
['barbeiro','Barbeiro','zoa','Tomou punição por batida','<path fill-rule="evenodd" d="M6 4l19 21 4-3a8 8 0 1 1-2 9l-3-2-4 3a8 8 0 1 1-4-6l3-2zM42 4L30 18l-3-4zM36 25a4 4 0 1 0 .1 0zM12 30a4 4 0 1 0 .1 0z"/>'],
['azul','Olha a azul','zoa','Terminou três ou mais voltas atrás do líder','<path d="M8 3h5v42H8zM15 5c9-4 15 5 27 0v22c-12 5-18-4-27 0z"/>'],
['vice','Vice de carteirinha','zoa','Terminou em 2º','<path d="M12 16C12 7 18 3 25 3c8 0 13 5 13 12 0 9-9 14-13 20h14v9H10v-7c5-10 17-15 17-21 0-3-1-4-3-4s-3 2-3 4z"/>']
].map(b=>({id:b[0],name:b[1],f:b[2],d:b[3],ic:b[4],man:!!b[5]}));
const T=[1,2,3,4,5,6].map(n=>'Nível '+n);
// metas pensadas para 2 baterias por mês, 24 por ano
const REQ=[1,3,5,8,12,18],FACIL=[1,4,8,12,18,24],RARA=[1,2,3,5,7,10],SEM=[1,2,3,4,5,6];
const g=(id,a,b,c)=>`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
const DEFS=g('m0','#ffd3b0','#c77a45','#7a3f1a')+g('m1','#fff','#b9c0ca','#767f8c')+g('m2','#fff6b8','#f3bd1d','#b87900')+g('m3','#f2fffb','#8fdcd2','#2b807c')+g('m4','#f4fbff','#76bfff','#2458d3')+g('m5','#fff0a0','#ff7a1f','#c4001d')+g('gloria','#f0323a','#c30f18','#6d050b')+g('reg','#4b95f5','#1f63c4','#0d336f')+g('evo','#22b8a6','#0b8579','#06453f')+g('zoa','#ffe75c','#ffd61f','#e8a500');
// medalha: a fita diz a família, o aro o nível, a etiqueta quantas vezes
const svg=(b,t,c)=>{const y=b.f==='zoa',ink=y?'#1b1312':'#fff';return `<svg viewBox="-3 0 146 150" role="img" aria-label="${esc(b.name)}${c?`, ${c} ${c===1?'vez':'vezes'}, ${T[t].toLowerCase()} de 6`:''}"><path d="M42 4h22l14 44H58zM98 4H76L62 48h20z" fill="url(#${b.f})"/><path d="M42 4h7l15 44h-6zM98 4h-7L76 48h6z" fill="#fff" opacity=".28"/><circle cx="70" cy="85" r="57" fill="#000" opacity=".35"/><circle cx="70" cy="80" r="57" fill="url(#m${t})"/><circle cx="70" cy="80" r="50" fill="none" stroke="#0003" stroke-width="2"/><circle cx="70" cy="80" r="46" fill="url(#${b.f})" stroke="#0004" stroke-width="2"/><path d="M26 66a46 46 0 0 1 88 0z" fill="#fff" opacity=".14"/><g transform="translate(41 49) scale(1.210)"><g fill="#0005" transform="translate(1.500 2.200)">${b.ic}</g><g fill="${ink}">${b.ic}</g></g><g clip-path="url(#disc)"><path class="shine" d="M0-10H28L-4 160H-32Z" fill="#fff" opacity=".5"/></g>${c?`<rect x="82" y="106" width="${c>99?58:54}" height="36" rx="18" fill="#14060a" stroke="url(#m${t})" stroke-width="3.500"/><text x="${c>99?111:109}" y="132" text-anchor="middle" font-family="Saira Condensed,Arial Narrow,Arial" font-weight="800" font-size="${c>99?22:26}" fill="#fff">${c}×</text>`:''}</svg>`};
// carreira: só sobe. Vem do XP, que nunca diminui
const CAR=[['Kart indoor',0,'#8a8f98'],['Kart júnior',300,'#4aa3df'],['Kart sênior',700,'#2f8f3a'],['Shifter',1300,'#ff7a1a'],['Fórmula 4',2000,'#f0b400'],['Fórmula 3',2900,'#b06cff'],['Fórmula 2',3900,'#4f7dff'],['Fórmula 1',5000,'#e10600']];
const car=xp=>{let i=7;while(i&&xp<CAR[i][1])i--;const n=CAR[i+1];return{i,name:CAR[i][0],cor:CAR[i][2],lo:CAR[i][1],hi:n?n[1]:null,next:n?n[0]:''}};
const carpic=(i,mini)=>`<img class="${mini?'cmini':'cpic'}" src="img/${mini?'t':'c'}${i}.jpg" alt="${mini?'':CAR[i][0]}" width="${mini?400:1600}" height="${mini?120:720}"${mini?'':' loading="lazy"'}>`;
// elo: vem da força, sobe e desce. A moldura vai em volta do piloto; o emblema aparece no perfil e na página de elos
// todo mundo começa em 1000, no Ferro, e ninguém cai abaixo disso (pedido do dono, 30/12/2026). A escada antiga, com início no Ouro, só vale nos testes antigos
const FERRO=!(typeof window!=='undefined'&&window.KART_ELO_ANTIGO),ELO=FERRO?[['Ferro',1000,'o'],['Bronze',1020,'o'],['Prata',1045,'a'],['Ouro',1075,'o'],['Platina',1110,'a'],['Esmeralda',1150,'a'],['Diamante',1190,'o'],['Mestre',1230,'o'],['Grão-Mestre',1265,'o'],['Desafiante',1300,'o']]:[['Ferro',0,'o'],['Bronze',800,'o'],['Prata',875,'a'],['Ouro',950,'o'],['Platina',1020,'a'],['Esmeralda',1080,'a'],['Diamante',1140,'o'],['Mestre',1200,'o'],['Grão-Mestre',1250,'o'],['Desafiante',1300,'o']];
const elo=f=>{const v=Math.round(f);let i=9;while(i&&v<ELO[i][1])i--;const n=ELO[i+1];return{i,v,name:ELO[i][0],lo:ELO[i][1],hi:n?n[1]:null,next:n?n[2]+' '+n[0]:''}};
const emb=i=>`<img class="emb" src="img/h${i}.webp" alt="">`;
const frame=(p,alt)=>{const e=elo(p.elo);return`<span class="av"><span class="in">${helm(p.name,64)}</span><img src="img/f${e.i}.webp" width="610" height="551" alt="${alt?'Elo '+e.name:''}"></span>`};
// kit de cada elo em uma linha: reserva para quando pista/elokit.js não está na página (a frase de lá vence)
const KITS=["Grafite fosco e liso, do capacete ao kart: o ponto de partida", "Cobre com a primeira faixa creme no capacete, no macacão e no bico do kart", "Prata metálica com queixo, ombros e faixa do kart em preto", "Ouro e preto, com o primeiro friso metálico, cinto e gola no macacão", "Petróleo com corte branco na lateral e vivo prateado no macacão", "Verde com faixa tripla, setas tom sobre tom e patrocínio no peito", "Azul facetado, dois cortes brancos e patrocínio também nas mangas", "Roxo com viseira, frisos e rodas em ouro e saia de carbono", "Vermelho cromado com carbono, chassi e rodas dourados e dragonas no macacão", "Marinho e ouro com pintura de corrida completa, no estilo Fórmula 1"];
const N2=[
['soberano','Soberano','gloria','Venceu com uma volta ou mais de vantagem','<path d="M20 4h8v26h-8zM12 26h24v6H12zM21 32h6v10h-6zM24 0l5 6H19z"/><path d="M4 10h10v4H4zM34 10h10v4H34zM4 18h10v4H4zM34 18h10v4H34z"/>'],
['imparavel','Imparável','gloria','Duas vitórias seguidas','<path d="M26 2c3 9 14 13 14 26a16 16 0 0 1-32 0c0-7 4-11 7-15 0 5 2 7 4 8 2-6 1-12 7-19zm-1 24c-3 4-6 6-6 10a6 6 0 0 0 12 0c0-4-4-5-6-10z" fill-rule="evenodd"/>'],
['foto','No photochart','gloria','Chegou na frente por menos de 1 segundo','<path fill-rule="evenodd" d="M4 12h10l4-6h12l4 6h10v28H4zm20 4a10 10 0 1 0 .1 0zm0 5a5 5 0 1 1-.1 0z"/>'],
['ponta','De ponta a ponta','gloria','Largou em 1º e venceu','<path d="M2 20h26v-10l18 14-18 14v-10H2zM2 8h14v6H2zM2 34h14v6H2z"/>',1],
['slam','Grand slam','gloria','Pole, vitória e melhor volta juntas','<path d="M24 2l12 12-12 32-12-32zM8 8l6 6-6 16-6-16zM40 8l6 6-6 16-6-16z"/>',1],
['metronomo','Metrônomo','reg','Média a menos de 1,3 s da melhor volta','<path fill-rule="evenodd" d="M17 3h14l9 41H8zm3 6l-5 25h7L35 12l3 2-12 20h7L28 9z"/>'],
['zona','Sempre nos pontos','reg','Três corridas seguidas pontuando','<path d="M18 4h12v14h14v12H30v14H18V30H4V18h14z"/>'],
['aquecido','Pneu quente','reg','Melhor volta logo nas três primeiras','<path fill-rule="evenodd" d="M24 14a16 16 0 1 0 .1 0zm0 9a7 7 0 1 1-.1 0z"/><path d="M12 11c-4-4 3-5 0-10 6 4 4 7 0 10zM24 10c-4-4 3-5 0-10 6 4 4 7 0 10zM36 11c-4-4 3-5 0-10 6 4 4 7 0 10z"/>'],
['folego','Fôlego final','reg','Melhor volta nas três últimas','<path fill-rule="evenodd" d="M2 14h36v5h6v11h-6v5H2zm5 5v11h7V19zm10 0v11h7V19zm10 0v11h7V19z"/>'],
['veterano','Rodado','reg','Total de baterias disputadas','<path fill-rule="evenodd" d="M24 3a21 21 0 1 0 .1 0zm0 7a14 14 0 1 1-.1 0z"/><path d="M22 8h4v13l11 6-2 4-11-6-11 6-2-4 11-6z"/>'],
['pista','Dono da pista','evo','Bateu o recorde geral da pista','<path d="M6 44V8c10-6 20 6 36 0v22c-14 6-24-6-31-1v15z"/>'],
['gigante','Caça-líder','evo','Terminou na frente do líder do campeonato','<path fill-rule="evenodd" d="M22 1h4v6a17 17 0 0 1 15 15h6v4h-6a17 17 0 0 1-15 15v6h-4v-6A17 17 0 0 1 7 26H1v-4h6A17 17 0 0 1 22 7zm2 11a12 12 0 1 0 .1 0zm0 7a5 5 0 1 1-.1 0z"/>'],
['virada','Volta por cima','evo','Pódio logo depois de ser último ou não classificar','<path d="M24 6a18 18 0 1 1-17 24l6-2a12 12 0 1 0 11-16v8L10 11 24 1z"/>'],
['salto','Salto','evo','Subiu três ou mais posições sobre a corrida anterior','<path d="M24 2l17 17H31v10H17V19H7zM17 33h14v5H17zM17 41h14v5H17z"/>'],
['poliglota','Qualquer kart serve','evo','Pódio com um modelo diferente do pódio anterior','<path d="M10 14h16l6 9h10v9h-4a6 6 0 0 1-12 0H20a6 6 0 0 1-12 0H4v-9h6z"/><path d="M34 4h12v5H34zM30 12h10v4H30z"/>'],
['estreia','Estreia de gala','evo','Pódio na primeira corrida do ano','<path d="M24 24L10 14v20zM24 24l14-10v20zM19 18h10v12H19zM6 40h36v4H6z"/>'],
['trave','Bateu na trave','zoa','Terminou em 4º, colado no pódio','<path d="M3 8h42v34h-6V14H9v28H3z"/><circle cx="25" cy="30" r="8"/>'],
['azarado','Rápido e azarado','zoa','Fez a melhor volta e ficou fora do pódio','<path d="M28 2L10 27h11l-4 19 21-27H26z"/>'],
['ioio','Montanha-russa','zoa','Variou cinco ou mais posições de uma corrida para outra','<path d="M2 34C8 34 8 8 16 8s8 26 16 26S38 8 46 8v8c-6 0-6 26-14 26S24 16 16 16 10 42 2 42z"/>'],
['turista','Turista','zoa','Faltou a uma corrida e voltou na seguinte','<path fill-rule="evenodd" d="M16 4h16v8h12v30H4V12h12zm4 4v4h8V8zM12 12h4v30h-4zm20 0h4v30h-4z"/>']
].map(b=>({id:b[0],name:b[1],f:b[2],d:b[3],ic:b[4],man:!!b[5]}));
const num=t=>`<text x="24" y="37" text-anchor="middle" font-family="Saira Condensed,Arial Narrow,Arial" font-weight="800" font-size="36">${t}</text>`;
const N3=[
['dupla','Dono do dia','gloria','Venceu duas baterias no mesmo dia','<path d="M4 6h18v12c0 7-4 10-7 11v7h5v5H6v-5h5v-7C8 28 4 25 4 18zM26 6h18v12c0 7-4 10-7 11v7h5v5H28v-5h5v-7c-3-1-7-4-7-11z"/>'],
['reidia','Rei do dia','gloria','Somou mais pontos no dia de corrida','<path d="M24 12a12 12 0 1 1-.1 0zM22 0h4v8h-4zM22 40h4v8h-4zM0 22h8v4H0zM40 22h8v4h-8zM6 9l3-3 6 6-3 3zM33 36l3-3 6 6-3 3zM39 6l3 3-6 6-3-3zM12 33l3 3-6 6-3-3z"/>'],
['hat','Hat-trick','gloria','Três vitórias seguidas','<path d="M12 6h24l2 24h8v8H2v-8h8z"/>'],
['atropelo','Atropelo','gloria','Melhor volta do dia com 1 segundo ou mais de folga','<path d="M2 10h20l-4 6H2zM0 21h16l-4 6H0zM4 32h8l-4 6H4zM26 8h20L34 22h10L20 44l6-16H16z"/>'],
['lider','Líder','gloria','Saiu da corrida na liderança do campeonato','<path d="M16 4l8 5 8-5 14 9-6 11-5-3v23H13V21l-5 3L2 13z"/>'],
['raio','Relâmpago duplo','gloria','Melhor volta nas duas baterias do dia','<path d="M18 2L4 26h8L8 46l16-26h-8l6-18zM38 2L24 26h8l-4 20 16-26h-8l6-18z"/>'],
['diacheio','Dia cheio','reg','Correu todas as baterias do dia','<path fill-rule="evenodd" d="M4 6h40v38H4zm5 11v22h30V17z"/><path d="M13 21h9v14h-9zM26 21h9v14h-9z"/>'],
['gemeas','Gêmeas','reg','Mesma posição nas duas baterias do dia','<path d="M4 12h40v9H4zM4 28h40v9H4z"/>'],
['cirurgico','Cirúrgico','reg','Média a menos de 1 segundo da melhor volta','<path fill-rule="evenodd" d="M24 4a20 20 0 1 0 .1 0zm0 6a14 14 0 1 1-.1 0zm0 5a9 9 0 1 0 .1 0zm0 5a4 4 0 1 1-.1 0z"/>'],
['limpo','Ficha limpa','reg','Cinco baterias seguidas sem punição','<path fill-rule="evenodd" d="M8 3h32v42H8zm5 24l9 9 14-17-4-4-10 12-5-5z"/>'],
['top5','Top 5','reg','Terminou entre os cinco primeiros',num('5')],
['assinante','Assinante','reg','Três dias de corrida seguidos sem faltar','<path d="M4 16h11v11H4zM18 16h11v11H18zM32 16h12v11H32zM4 31h40v6H4z"/>'],
['maratona','Maratonista','reg','A cada 100 voltas completadas',num('100').replace('36"','25"')],
['reacao','Reação','evo','Chegou melhor na segunda bateria do dia','<path d="M4 38h14V26h12V14h14v8h-7v12H25v11H4zM34 2l12 9H22z"/>'],
['sub55','Barreira dos 55','evo','Virou abaixo de 55 segundos na pista de 1000 m',num('55')],
['sub54','Barreira dos 54','evo','Virou abaixo de 54 segundos na pista de 1000 m',num('54')],
['sub53','Barreira dos 53','evo','Virou abaixo de 53 segundos na pista de 1000 m',num('53')],
['meta','Meio segundo','evo','Baixou o próprio recorde em meio segundo ou mais',num('½')],
['degrau','Degrau por degrau','evo','Melhorou de posição em três baterias seguidas','<path d="M2 36h12V26h11V16h11V6h10v38H2z"/>'],
['cheiro','No cheirinho','evo','Ficou a menos de 0,3 s da melhor volta da corrida','<path d="M3 14h24a6 6 0 1 0-6-6h-5a11 11 0 1 1 11 11H3zM3 23h34a8 8 0 1 1-8 8h5a3 3 0 1 0 3-3H3zM3 32h18a6 6 0 1 1-6 6h5l1-1H3z"/>'],
['esfriou','Pneu careca','zoa','Caiu três ou mais posições na segunda bateria do dia','<path d="M4 10h14v12h12v12h14v-8l4 16-16 4 5-6H24V28H12V16H4z"/>'],
['meiuca','Meiuca','zoa','Terminou exatamente no meio do grid','<path d="M4 4h40v6H4zM4 38h40v6H4zM0 21h10v6H0zM38 21h10v6H38z"/><circle cx="24" cy="24" r="8"/>'],
['reincidente','Reincidente','zoa','Punido em duas baterias seguidas','<path fill-rule="evenodd" d="M12 8a12 12 0 0 1 11 8h2a12 12 0 1 1 0 9h-2A12 12 0 1 1 12 8zm0 6a6 6 0 1 0 .1 0zm24 0a6 6 0 1 0 .1 0z"/>'],
['lampiao','Lampião aceso','zoa','Último nas duas baterias do dia','<path d="M20 2h8v6h-8zM12 10h24l4 28H8zM6 41h36v5H6z"/>'],
['umavolta','Uma volta só','zoa','Média 4 segundos ou mais acima da melhor volta',num('1')],
['sumido','Sumido','zoa','Voltou depois de faltar a quatro baterias ou mais','<path fill-rule="evenodd" d="M24 3c10 0 16 7 16 17v25l-6-5-5 5-5-5-5 5-5-5-6 5V20C8 10 14 3 24 3zm-7 13v8h5v-8zm10 0v8h5v-8z"/>'],
['triz','Por um triz','zoa','Perdeu a posição por menos de 1 segundo','<path d="M20 3h8v28h-8zM20 36h8v9h-8zM4 12h9v5H4zM2 22h11v5H2zM35 12h9v5h-9zM35 22h11v5H35z"/>']
].map(b=>({id:b[0],name:b[1],f:b[2],d:b[3],ic:b[4]}));
// rodada 6: ligadas a kart, elo, copas, pódio e zoeira. As contas ficam em nucleo.js (precisam de copas, elo e votação).
// secreta: a tela esconde até ganhar
const cerq='M17 4h6l-1.500 10h9L32 4h6l-1.500 10H44v6h-8.400l-1.200 8H42v6h-8.500L32 44h-6l1.500-10h-9L17 44h-6l1.500-10H5v-6h8.400l1.200-8H7v-6h8.500zm3.600 16-1.200 8h9l1.200-8z',taca=(x,y,k,m='')=>`<path fill-rule="evenodd" transform="translate(${x} ${y}) scale(${k})" d="M12 4h24v5h8c0 10-4 14-10 15-2 4-4 5-7 6v6h8v6H13v-6h8v-6c-3-1-5-2-7-6C8 23 4 19 4 9h8zM8.500 13c.5 3 1.500 5 3.500 6v-6zM36 13v6c2-1 3-3 3.500-6z${m}"/>`;
const N4=[
['elonovo','Kit novo','evo','Chegou a um elo onde nunca tinha estado e ganhou o kit dele','<path fill-rule="evenodd" d="M3 34C2 21 12 13 23 13c12 0 19 8 19 19v7c0 4-2 6-6 6H13C6 45 4 41 3 34zM21 23l-2 10h23v-3c0-3-1-5-2-7z"/><path d="M38 0l9 10h-5v7h-8v-7h-5z"/>'],
['elofirme','Elo firme','reg','Doze baterias seguidas sem cair de elo','<path fill-rule="evenodd" d="M24 1l19 7v14c0 12-8 20-19 25C13 42 5 34 5 22V8zM13 22l-4 4 12 11 18-19-4-4-14 14z"/>'],
['kartvence','Domador de karts','gloria','Venceu com 3 karts diferentes (conta de 3 em 3)','<path d="M24 0l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1zM7 8l2 4 5 1-4 3 1 5-4-2-4 2 1-5-4-3 5-1zM41 8l2 4 5 1-4 3 1 5-4-2-4 2 1-5-4-3 5-1z"/><path fill-rule="evenodd" d="M9 33a6.500 6.500 0 1 0 .1 0zm0 4.500a2 2 0 1 1-.1 0zM38 33a6.500 6.500 0 1 0 .1 0zm0 4.500a2 2 0 1 1-.1 0z"/><path d="M17 37h13v7H17zM12 24h4l3 10h8l3-6 3 1-3 6h16v3H15zM22 20.500a4 4 0 1 0 .1 0zM19 29h7l5 1v3H20z"/>'],
['zebra','Zebra','evo','Chegou na frente de alguém com 4 elos ou mais acima','<path fill-rule="evenodd" d="M14 1l7 7c10 2 15 10 18 20l5 9c1 5-3 9-8 8l-11-5c-3 3-4 5-4 7H4C3 32 3 20 10 10zM19 13l-8 3-1 4 11-3zM9 24l-1 5 13-1 1-4zM8 33v5l10-2 3-4zM29 19a2.500 2.500 0 1 0 .1 0zM37 37a1.800 1.800 0 1 0 .1 0z"/>','s'],
['copavolta','Rei da volta','gloria','Saiu da bateria na frente da copa da volta rápida','<path fill-rule="evenodd" d="M3 10l11 9L24 4l10 15 11-9-4 25H7zm22.500 10L17 30h5.500L20 36l11-9h-6z"/><path d="M7 38h34v6H7z"/>'],
['coparegular','Relógio suíço','reg','Saiu da bateria na frente da copa do mais regular',taca(0,0,1,'M24 7a9 9 0 1 0 .1 0zM22.500 10h3v5.500l4 2.300-1.500 2.500-5.500-3.200z')],
['copanovato','Novato na frente','evo','Saiu da bateria na frente da copa dos estreantes','<path d="M26.500 26c0-12 7-18 19-18 0 12-7 18-16 18.500V36h-6V24C13 24 4 18 3 6c13 0 20 6 21 14z"/><path d="M8 37h32l-4 9H12z"/>'],
['copatoma','Tomou a copa','evo','Tirou outro piloto da frente de uma copa',taca(-2,10,.8)+'<path d="M26 0l12 0 0 12-4-4-9 9-4-4 9-9z" transform="translate(8 0)"/>'],
['copafirme','Copa trancada','reg','Cinco baterias seguidas na frente da mesma copa','<path fill-rule="evenodd" d="M24 1a12 12 0 0 1 12 12v7h5v26H7V20h5v-7A12 12 0 0 1 24 1zm0 6a6 6 0 0 0-6 6v7h12v-7a6 6 0 0 0-6-6zM17 25v3h-3.500c.2 3.500 1.500 5.300 4 6 1 1.800 2.200 2.600 4 3v2h-3v3h11v-3h-3v-2c1.800-.4 3-1.200 4-3 2.500-.7 3.800-2.500 4-6H31v-3z"/>'],
['copadupla','Duas copas','gloria','Passou a liderar duas copas ao mesmo tempo',taca(-2,0,.56)+taca(23,0,.56)+'<path d="M3 31h42v5H3zM3 39h42v5H3z"/>'],
['terceiro','Bronze','gloria','Terminou em 3º','<path fill-rule="evenodd" d="M10 0h10l4 9 4-9h10l-6.500 14.500a17 17 0 1 1-15 0z M17 21v4.500h6.500L19 31v3.500h4.500c2 0 3 .8 3 2s-1 2-3 2c-2 0-4-.6-6-1.700V42c2 1 4 1.500 6.500 1.500 4.500 0 7.500-2.500 7.500-6.500 0-3.300-2-5.500-5.300-6L31 25v-4z"/>'],
['podiodia','Pódio em dobro','gloria','Pódio nas duas baterias do dia','<path d="M10 2h8v19h-8zM1 9h8v12H1zM19 13h8v8h-8zM30 26h8v19h-8zM21 33h8v12h-8zM39 37h8v8h-8z"/>'],
['trinca','Trinca do pódio','reg','Juntou um 1º, um 2º e um 3º lugar',`<path fill-rule="evenodd" d="M13 1h22v20H13zM1 25h22v20H1zM25 25h22v20H25zM22 5v2.500l-2.500 1.500v3l2.500-1V18h4V5zM8 32h4.500c1 0 1.500.4 1.500 1 0 1-1 2-6 6.500V42h10v-3h-5c3.500-3 5-4.300 5-6.500C18 30 16 29 13 29c-2 0-3.500.3-5 1zM31 29v3h5l-3 3.500v2h3c1.300 0 1.800.4 1.800 1s-.5 1-1.800 1c-1.600 0-3-.4-5-1.200V42c2 .7 3.500 1 5.300 1 3.700 0 5.900-1.700 5.900-4.500 0-2-1.200-3.400-3.200-4l3-3.500v-2z"/>`],
['podiojunto','Pódio colado','gloria','Pódio com os três primeiros em menos de 10 segundos','<path d="M17 12h14v32H17zM10 22h6v22H4V22zM32 26h12v18H32z"/><path d="M2 2l9 6-9 6V10H-2V6h4zM46 2v4h4v4h-4v4l-9-6z"/><circle cx="24" cy="6" r="4.500"/>'],
['panelinha','Panelinha','zoa','O mesmo trio no pódio em duas baterias seguidas','<path d="M7 20h34v17a7 7 0 0 1-7 7H14a7 7 0 0 1-7-7zM0 23h6v6H0zM42 23h6v6h-6zM5 13h38v5H5z"/><circle cx="13" cy="6" r="4.500"/><circle cx="24" cy="6" r="4.500"/><circle cx="35" cy="6" r="4.500"/>','sz'],
['eleito','Piloto do dia','gloria','O grupo elegeu o piloto do dia','<path d="M24 0l5.500 11.500L42 13l-9 8.500 2.300 12.500L24 28l-11.300 6L15 21.500 6 13l12.500-1.500z"/><path d="M4 36h40v10H4z"/>'],
['eleitosem','Moral com a galera','gloria','Eleito piloto do dia sem vencer nenhuma bateria do dia','<path d="M2 21h9v23H2zM14 22l8-10V3c0-2 1.500-3 3.500-3C29 0 31 3 31 7c0 4-1 7-2 9h12a4 4 0 0 1 1.500 7.700A4 4 0 0 1 42 31a4 4 0 0 1-2 7 4 4 0 0 1-4 6H22c-3 0-5-1-8-3z"/>'],
['passeio','Passeio','gloria','Venceu com 20 segundos ou mais de folga','<path fill-rule="evenodd" d="M18 14h12l16 32H2zm4.500 4l-.6 5h4.200l-.6-5zm-1.200 9l-1 7h7.400l-1-7zm-1.800 11l-1 8h11l-1-8z"/><path d="M22 0h3v13h-3zM26 0h14l-3 4 3 4H26z"/>'],
['diaperfeito','Dia perfeito','gloria','Venceu as duas do dia com a melhor volta nas duas','<path d="M12 5h9l-6 11H2zM27 5h9l10 11H33zM24 5l6 11H18zM2 19h13l7 23zM46 19H33l-7 23zM18 19h12l-6 25z"/>','s'],
['malandro','Na malandragem','zoa','Venceu sem fazer a melhor volta','<path d="M1 14h46v7h-2c0 9-4 14-10 14-6 0-9-4-10-11h-2c-1 7-4 11-10 11C7 35 3 30 3 21H1z"/><path d="M14 39c6 4 14 4 20 0l2 4c-7 5-17 5-24 0z"/>','z'],
['atras','Come poeira','reg','A cada 100 pilotos deixados para trás','<path fill-rule="evenodd" d="M20 27h9l3-7h5v6h9v10h-3.300a5 5 0 0 1-9.400 0h-4.600a5 5 0 0 1-9.400 0H20z"/><circle cx="35" cy="14" r="4.500"/><circle cx="11" cy="35" r="6"/><circle cx="5" cy="25" r="5"/><circle cx="13" cy="21" r="4"/><circle cx="4" cy="13" r="3.500"/><circle cx="14" cy="10" r="2.500"/>'],
['karts','Rodou a garagem','reg','A cada 12 karts diferentes','<path fill-rule="evenodd" d="M24 2l22 13v31H2V15zM8 21v4h32v-4zm0 8v13h32V29z"/><path fill-rule="evenodd" d="M10 35h5l2-3h10l4 3h7v5h-2a3 3 0 0 1-6 0H18a3 3 0 0 1-6 0h-2z"/>'],
['troco','Troco dado','evo','Foi 2º e, na bateria seguinte, venceu quem tinha ganhado dele','<path d="M30 2l16 11-16 11v-7H4V9h26zM18 24v7h26v8H18v7L2 35z"/>'],
['jejum','Fim do jejum','evo','Voltou ao pódio depois de quatro baterias sem','<path d="M8 2h3v13h3V2h3v13h3V2h3v17c0 3-2 5-4.500 6v21h-6V25C10 24 8 22 8 19zM31 46V2c7 1 11 8 11 18 0 4-1 7-5 8v18z"/>'],
['maisrapido','Cada vez mais rápido','evo','Baixou a melhor volta em três baterias seguidas','<path d="M2 4h26v8H2zM2 18h19v8H2zM2 32h12v8H2zM33 4h8v26h6L37 45 27 30h6z"/>'],
['penultimo','Escapou da lanterna','zoa','Terminou em penúltimo','<path fill-rule="evenodd" d="M11 6h10v4h-3v3h5l3 6v18l-3 5H9l-3-5V19l3-6h5v-3h-3zm5 13c-4 5-5 7-5 9.500a5 5 0 0 0 10 0c0-2.500-1-4.500-5-9.500z"/><path d="M29 20h8v-7l11 11-11 11v-7h-8z"/>','z'],
['chiclete','Chiclete','zoa','Duas baterias seguidas a menos de 5 segundos do mesmo piloto','<path d="M12 12c6 0 7 7 12 7s6-7 12-7a12 12 0 0 1 0 24c-6 0-7-7-12-7s-6 7-12 7a12 12 0 0 1 0-24z"/><path d="M22 3h4v11h-4zM12.500 4.500l3.500-2 4 8-3.500 2zM35.500 4.500l-3.500-2-4 8 3.500 2zM22 34h4v11h-4zM12.500 43.500l3.500 2 4-8-3.500-2zM35.500 43.500l-3.500 2-4-8 3.500-2z"/>','z'],
['crime','O crime compensa','zoa','Tomou punição e mesmo assim foi ao pódio','<path fill-rule="evenodd" d="M0 15c8-5 16-5 24-1 8-4 16-4 24 1 0 14-6 21-14 21-5 0-7-3-10-6-3 3-5 6-10 6C6 36 0 29 0 15zm8 7c2 5 7 7 12 4-2-5-7-7-12-4zm32 0c-5-3-10-1-12 4 5 3 10 1 12-4z"/>','sz'],
['cacaniquel','Caça-níquel','zoa','Melhor volta com três números iguais no fim, como 52,777','<path fill-rule="evenodd" d="M1 8h40v32H1zM5 14v20h9V14zm11.500 0v20h9V14zM28 14v20h9V14z"/><path d="M6 17h7v3l-3.500 11H6.500L10 20H6zM17.500 17h7v3L21 31h-3l3.500-11h-4zM29 17h7v3l-3.500 11h-3L33 20h-4zM42.500 16h3v14h-3z"/><circle cx="44" cy="13" r="4"/>','sz'],
['gatopreto','Gato preto','zoa','Correu com o kart 13','<path fill-rule="evenodd" d="M6 2l11 9a30 30 0 0 1 14 0l11-9v26c0 10-8 17-18 17S6 38 6 28zm6 20c0 4 3 6 8 6 0-5-3-7-8-6zm24 0c-5-1-8 1-8 6 5 0 8-2 8-6zM21 32h6l-3 4z"/>','sz']
].map(b=>{const m=b[5]||'';return{id:b[0],name:b[1],f:b[2],d:b[3],ic:b[4],nova:true,secreta:m.includes('s'),zoeira:m.includes('z')}});
const META={veterano:[1,6,12,24,48,100],campeao:SEM,cativa:SEM,maratona:[1,2,4,6,9,15]};
'podio top5 zona diacheio aquecido folego azul meiuca'.split(' ').forEach(k=>META[k]=FACIL);META.estreia=SEM;
'barba imparavel hat slam ponta dupla raio atropelo pista chuva embalado sub53 meta degrau virada poliglota limpo assinante lampiao reincidente sumido ioio azarado'.split(' ').forEach(k=>META[k]=RARA);
// as da rodada 6: a primeira vez é notícia; daí em diante só de tempos em tempos (uma bateria comum solta poucas)
const LONGA=[1,8,16,24,36,48],MEDIA=[1,5,10,15,20,30],RARO=[1,3,5,7,9,12];
'copavolta coparegular copanovato penultimo'.split(' ').forEach(k=>META[k]=LONGA);
'terceiro podiodia eleito eleitosem passeio malandro chiclete gatopreto panelinha podiojunto trinca'.split(' ').forEach(k=>META[k]=MEDIA);
'elonovo elofirme kartvence zebra copatoma copafirme copadupla diaperfeito troco jejum maisrapido crime cacaniquel'.split(' ').forEach(k=>META[k]=RARO);
META.karts=META.atras=SEM;
[...B,...N2,...N3,...N4].forEach(b=>b.req=META[b.id]||REQ);
const ALL=[...B,...N2,...N3,...N4],lv=(b,c)=>b.req.filter(q=>c>=q).length-1;

const CORES=[['#d1121b','#ffd61f'],['#1f6fd6','#ffffff'],['#ff7a1a','#1b1312'],['#0b8f8a','#ffd61f'],['#3b3f46','#ff7a1a'],['#b8602a','#ffffff'],['#f0b400','#1f3f8f'],['#7d1030','#f3d9c4'],['#2f8f3a','#ffffff'],['#e9e4dc','#d1121b'],['#4aa3df','#ffd61f'],['#5b3a8c','#8be0c0']];
let look={};
const hex=v=>/^#[0-9a-f]{6}$/i.test(v)?v:null,cor=n=>{let h=5381;for(const c of n)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;h=(h^h>>>13)>>>0;const d=CORES[h%CORES.length],l=look[n]||{};return[hex(l.a)||d[0],hex(l.b)||d[1],'']}; // o terceiro era o número do capacete: saiu na rodada 7, fica vazio
const helm=(name,w)=>{const[a,b,n]=cor(name);return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 60" width="${w}" height="${Math.round(w*.94)}" role="img" aria-label="Capacete de ${esc(name)}"><path d="M6 36C4 14 20 4 35 4c17 0 26 13 26 29v13c0 5-3 9-8 9H20C10 55 7 47 6 36Z" fill="${a}" stroke="#fff" stroke-width="2.5"/><path d="M22 6c9-4 20-3 27 3L30 26H8C10 16 15 9 22 6Z" fill="${b}"/><path d="M32 23h29v14H36c-6 0-9-14-4-14Z" fill="#17202b"/><path d="M37 26h20v3H38Z" fill="#8fb4d8"/><path d="M8 44h53v3c0 5-3 8-8 8H20C13 55 10 51 8 44Z" fill="#000" opacity=".2"/>${n?`<circle cx="20" cy="37" r="9" fill="#fff"/><text x="20" y="41" text-anchor="middle" font-family="Arial Narrow,Arial" font-weight="700" font-size="${n.length>2?9:11}" fill="#1b1312">${esc(n)}</text>`:''}</svg>`};
const med=(k,n)=>`<span><i class="pz p${k+1}">${k+1}º</i>${n}</span>`;

// ---------- estatísticas ----------
const pace=x=>x.total&&x.laps?x.total/(x.laps+(x.pen||0)):null; // a volta punida foi corrida, então conta no ritmo
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null,half=d=>d.slice(0,4)+(+d.slice(5,7)>6?'-2':'-1');
function build(races,who,pts,o={}){
  const P={},R=races.map((r,i)=>{const xs=[...r.results].sort((a,b)=>(a.pos??99)-(b.pos??99)).map(x=>({...x,who:who(x.name),gap:x.best&&pace(x)?pace(x)-x.best:null}));
    const cl=xs.filter(x=>x.pos),f=cl.filter(x=>x.best).sort((a,b)=>a.best-b.best)[0],bs=xs.filter(x=>x.best).map(x=>x.best).sort((a,b)=>a-b);
    const reg=cl.filter(x=>x.gap!=null&&x.laps>=5).sort((a,b)=>a.gap-b.gap)[0];
    xs.forEach(x=>{x.p=pts(r,r.results.find(q=>q.name===x.name),f&&f.name===x.name);x.delta=f&&x.best?x.best-f.best:null});
    return{...r,i,xs,cl,f,reg,med:bs[bs.length>>1]}});
  const rec={};let cum={},sea=null,dias=[...new Set(R.map(r=>r.date))];
  R.forEach(r=>{if(r.season!==sea){sea=r.season;cum={}}const{xs,cl,f,reg}=r,lead=cl[0],ld=Object.entries(cum).sort((a,b)=>b[1]-a[1])[0]?.[0],old=rec[r.track],n=xs.length;
    const e0={};xs.forEach(x=>{const p=P[x.who]??={name:x.who,runs:[],got:{},elo:1000,eh:{},cum:{}};e0[x.who]=p.elo});
    const rk=x=>x.pos??99;
    xs.forEach(x=>{const p=P[x.who];if(n>1){let d=0;xs.forEach(y=>{if(y!==x)d+=(rk(x)<rk(y)?1:rk(x)>rk(y)?0:.5)-1/(1+10**((e0[y.who]-e0[x.who])/400))});p.elo+=60*d/(n-1);if(FERRO&&p.elo<1000)p.elo=1000}p.eh[r.id]=p.elo});const f2nd=cl.filter(x=>x.best&&x!==f).sort((a,b)=>a.best-b.best)[0];
    xs.forEach(x=>{const p=P[x.who],h=p.runs,pr=h[h.length-1],g=(k,ok)=>{if(ok)(p.got[k]??=[]).push(r.id)},ix=cl.indexOf(x),nx=cl[ix+1],lastC=cl.length>3&&x===cl[cl.length-1],same=h.filter(u=>u.r.track===r.track&&u.x.best).map(u=>u.x.best);
      const streak=t=>{let c=t({x})?1:0;if(c)for(let k=h.length-1;k>=0&&t(h[k]);k--)c++;return c},W=x.pos===1,F=f===x,D=x.pos&&x.pos<4;
      g('vitoria',W);g('podio',D);g('volta',F);g('barba',W&&F);g('relogio',reg===x);const s3=streak(u=>u.x.pos&&u.x.pos<4);g('embalado',s3&&s3%3===0);
      g('recorde',same.length&&x.best&&x.best<Math.min(...same));g('escalador',x.grid&&x.pos&&x.grid-x.pos>=4);g('chuva',W&&r.cond==='molhada');
      g('lanterna',lastC);g('brita',!x.pos);g('barbeiro',x.pen>0);g('azul',lead&&x!==lead&&lead.laps-x.laps>=3);g('vice',x.pos===2);
      g('soberano',W&&nx&&nx.laps&&x.laps>nx.laps);const s2=streak(u=>u.x.pos===1);g('imparavel',s2&&s2%2===0);g('foto',ix>=0&&nx&&nx.laps===x.laps&&x.total&&nx.total>x.total&&nx.total-x.total<1000);
      g('ponta',W&&x.grid===1);g('slam',W&&F&&x.grid===1);g('metronomo',x.gap!=null&&x.gap<1300&&x.laps>=10);const sz=streak(u=>u.x.pos&&u.x.p>0);g('zona',sz&&sz%3===0);
      g('aquecido',x.bestLap&&x.bestLap<=3);g('folego',x.bestLap&&x.laps>6&&x.bestLap>=x.laps-2);g('veterano',true);g('pista',F&&old&&x.best<old);
      const lx=ld&&xs.find(y=>y.who===ld);g('gigante',lx&&lx!==x&&x.pos&&x.pos<rk(lx));g('virada',D&&pr&&(!pr.x.pos||pr.last));g('salto',pr&&pr.x.pos&&x.pos&&pr.x.pos-x.pos>=3);
      const lp=[...h].reverse().find(u=>u.x.pos&&u.x.pos<4&&u.x.model);g('poliglota',D&&x.model&&lp&&lp.x.model!==x.model);g('estreia',D&&(!pr||pr.r.season!==r.season));
      g('trave',x.pos===4);g('azarado',F&&x.pos>3);g('ioio',pr&&pr.x.pos&&x.pos&&Math.abs(pr.x.pos-x.pos)>=5);g('turista',pr&&r.i-pr.r.i>1);
      
      const dp=pr&&pr.r.date===r.date?pr:null,pv=cl[ix-1];g('dupla',W&&dp&&dp.x.pos===1);g('raio',F&&dp&&dp.fast);const s3w=streak(u=>u.x.pos===1);g('hat',s3w&&s3w%3===0);g('atropelo',F&&f2nd&&f2nd.best-x.best>=1000);
      g('gemeas',dp&&x.pos&&dp.x.pos===x.pos);g('cirurgico',x.gap!=null&&x.gap<1000&&x.laps>=10);const sl=streak(u=>!u.x.pen);g('limpo',sl&&sl%5===0);g('top5',x.pos&&x.pos<6);
      const di=dias.indexOf(r.date);if(!dp){p.seq=pr&&dias.indexOf(pr.r.date)===di-1?(p.seq||1)+1:1;g('assinante',p.seq%3===0)}
      const v0=p.voltas||0;p.voltas=v0+(x.laps||0);g('maratona',Math.floor(p.voltas/100)>Math.floor(v0/100));
      g('reacao',dp&&x.pos&&dp.x.pos&&x.pos<dp.x.pos);const mil=/1000/.test(r.track||'')&&x.best>40000;g('sub55',mil&&x.best<55000);g('sub54',mil&&x.best<54000);g('sub53',mil&&x.best<53000);
      g('meta',same.length&&x.best&&Math.min(...same)-x.best>=500);p.sobe=pr&&pr.x.pos&&x.pos&&x.pos<pr.x.pos?(p.sobe||0)+1:0;g('degrau',p.sobe&&p.sobe%3===0);g('cheiro',!F&&x.delta!=null&&x.delta<300);
      g('esfriou',dp&&x.pos&&dp.x.pos&&x.pos-dp.x.pos>=3);g('meiuca',x.pos&&n>=5&&n%2===1&&x.pos===(n+1)/2);g('reincidente',x.pen>0&&pr&&pr.x.pen>0);g('lampiao',lastC&&dp&&dp.last);g('umavolta',x.gap>=4000);g('sumido',pr&&r.i-pr.r.i>4);
      g('triz',pv&&pv.laps===x.laps&&pv.total&&x.total>pv.total&&x.total-pv.total<1000);
      h.push({r,x,last:lastC,fast:F});cum[x.who]=(cum[x.who]||0)+x.p});
    // conquistas que dependem do dia inteiro ou do campeonato
    {const top=Object.entries(cum).sort((a,b)=>b[1]-a[1]);if(top[0]&&(!top[1]||top[0][1]>top[1][1])&&xs.some(x=>x.who===top[0][0]))(P[top[0][0]].got.lider??=[]).push(r.id);
     const dia=R.filter(q=>q.date===r.date);if(dia.length>1&&dia[dia.length-1]===r){const t={};dia.forEach(q=>q.xs.forEach(x=>{(t[x.who]??=[0,0])[0]+=x.p;t[x.who][1]++}));const o=Object.entries(t).sort((a,b)=>b[1][0]-a[1][0]);if(!o[1]||o[0][1][0]>o[1][1][0])(P[o[0][0]].got.reidia??=[]).push(r.id);o.forEach(([k,v])=>{if(v[1]===dia.length)(P[k].got.diacheio??=[]).push(r.id)})}}
    if(f&&(!old||f.best<old))rec[r.track]=f.best;
    for(const n in cum)P[n].cum[r.i]=cum[n]});
  // descartes por semestre
  const S={};R.forEach(r=>(S[half(r.date)]??=[]).push(r));const L=Object.values(P);
  L.forEach(p=>{p.drop=0;p.half={};for(const s in S){const v=S[s].map(r=>p.runs.find(u=>u.r===r)?.x.p||0),d=v.length>=(o.min??4)?[...v].sort((a,b)=>a-b).slice(0,o.discard??0).reduce((a,b)=>a+b,0):0;p.drop+=d;p.half[s]=v.reduce((a,b)=>a+b,0)-d}
    p.tot=p.runs.reduce((a,u)=>a+u.x.p,0)-p.drop;p.at=k=>p.runs.filter(u=>u.x.pos===k).length;p.pod=p.at(1)+p.at(2)+p.at(3)});
  const cmp=k=>(a,b)=>{let d=k(b)-k(a);for(let i=1;!d&&i<21;i++)d=b.at(i)-a.at(i);return d||a.name.localeCompare(b.name)};
  L.sort(cmp(p=>p.tot));L.forEach((p,i)=>p.rank=i+1);
  const champs=[];for(const s in S)if(S[s].length>2&&o.closed?.(s)){const c=[...L].sort(cmp(p=>p.half[s]))[0],z=S[s][S[s].length-1].id;champs.push({s,name:c.name,pts:c.half[s],races:S[s].length});(c.got.campeao??=[]).push(z);L.forEach(p=>{if(S[s].every(r=>p.runs.some(u=>u.r===r)))(p.got.cativa??=[]).push(z)})}
  L.forEach(p=>{p.c={};ALL.forEach(b=>p.c[b.id]=(p.got[b.id]||[]).length);const b=p.runs.filter(u=>u.x.best);p.best=b.length?Math.min(...b.map(u=>u.x.best)):null;p.gap=avg(p.runs.filter(u=>u.x.gap!=null).map(u=>u.x.gap));p.delta=avg(p.runs.filter(u=>u.x.delta!=null).map(u=>u.x.delta))});
  return{R,L,P,champs}}
// XP usa tabela fixa: mudar as regras do campeonato não rebaixa ninguém na carreira
const XPT=[25,18,15,12,10,8,6,4,2,1];
const xp=p=>p.runs.length*50+p.runs.reduce((a,u)=>a+(u.x.pos?(XPT[u.x.pos-1]||0)+(u.x.delta===0?1:0):0),0)*3+ALL.reduce((a,b)=>a+(lv(b,p.c[b.id])+1)*20,0);
// a temporada mostra pontos e corridas dela; conquistas, força e XP somam todas as temporadas
function career(D,C){D.L.forEach(p=>{const c=C.P[p.name];if(!c)return;p.got=c.got;p.c=c.c;p.elo=c.elo;p.eh=c.eh;p.xp=xp(c)});return D}
const gained=(D,id)=>D.L.flatMap(p=>ALL.filter(b=>p.got[b.id]?.includes(id)).map(b=>{const c=p.got[b.id].indexOf(id)+1;return{p,b,c,t:Math.max(0,lv(b,c)),up:b.req.includes(c)}})).filter(g=>g.up).sort((a,b)=>b.t-a.t);
function rival(D,p){return D.L.filter(q=>q!==p).map(q=>{const d=[];let w=0;p.runs.forEach(u=>{const v=q.runs.find(k=>k.r===u.r);if(v){const a=u.x.pos??v.r.xs.length,b=v.x.pos??v.r.xs.length;d.push(Math.abs(a-b));if((u.x.pos??99)<(v.x.pos??99))w++}});return{q,n:d.length,m:avg(d),w}}).filter(x=>x.n>=Math.min(2,p.runs.length)).sort((a,b)=>a.m-b.m||b.n-a.n)[0]}
function karts(D,key){const it=D.R.flatMap(r=>r.xs.filter(x=>x.best&&key(x)).map(x=>({p:x.who,k:key(x),y:x.best-r.med}))),pe={},ke={};for(let t=0;t<60;t++){for(const[M,O,a,b,l]of[[pe,ke,'p','k',.5],[ke,pe,'k','p',2]]){const s={};it.forEach(q=>{const z=s[q[a]]??=[0,0];z[0]+=q.y-(O[q[b]]||0);z[1]++});for(const k in s)M[k]=s[k][0]/(s[k][1]+l)}}
  return Object.keys(ke).map(k=>({k,eff:ke[k],uses:it.filter(q=>q.k===k).length,pil:new Set(it.filter(q=>q.k===k).map(q=>q.p)).size})).sort((a,b)=>a.eff-b.eff)}
function sim(D,left,table,n=3000){let s=20270115;const rnd=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};const L=D.L,m=D.R.length,ch=L.map(()=>0),w=L.map(()=>0),pd=L.map(()=>0),pr=L.map(p=>(p.runs.length+1)/(m+1.5));
  const race=()=>L.map((p,i)=>rnd()<pr[i]?[i,p.elo/173.7-Math.log(-Math.log(rnd()||1e-9))]:null).filter(Boolean).sort((a,b)=>b[1]-a[1]);
  for(let t=0;t<n;t++){const pt=L.map(p=>p.tot);for(let k=0;k<left;k++)race().forEach(([i],q)=>pt[i]+=table[q]||0);let b=0;pt.forEach((v,i)=>{if(v>pt[b])b=i});ch[b]++;L.map((p,i)=>[i,p.elo/173.7-Math.log(-Math.log(rnd()||1e-9))]).sort((a,b)=>b[1]-a[1]).slice(0,3).forEach(([i],q)=>{pd[i]++;if(!q)w[i]++})}
  return L.map((p,i)=>({p,champ:ch[i]/n,win:w[i]/n,pod:pd[i]/n}))}

// ---------- gráficos ----------
const f1=v=>v.toFixed(1).replace('.',','),f2=v=>v.toFixed(2).replace('.',','),pct=v=>v>0&&v<.01?'<1%':Math.round(v*100)+'%';
const tm=v=>{if(v==null)return'';const m=Math.floor(v/60000),s=((v%60000)/1000).toFixed(3);return m?m+':'+s.padStart(6,'0'):s};
function line(el,o){const S=o.series.filter(s=>s.v.some(v=>v!=null)),N=o.labels.length;el.classList.add('ch');
  if(!S.length){el.innerHTML=`<h3>${o.title}</h3><p class="s">Ainda não há tempos para mostrar.</p>`;return}
  const named=S.filter(s=>s.name);el.innerHTML=`<h3>${o.title}</h3>${named.length>1||S.length>1?`<div class="leg">${named.map(s=>`<span><i style="background:${s.c}"></i>${esc(s.name)}</span>`).join('')}${S.length>named.length?'<span><i style="background:var(--line)"></i>outros</span>':''}</div>`:''}<svg role="img" aria-label="${o.title}"></svg><div class="tip" hidden></div>`;
  const s=el.querySelector('svg'),W=s.clientWidth||340,H=250,al=S.flatMap(q=>q.v).filter(v=>v!=null);let lo=Math.min(...al),hi=Math.max(...al);if(o.zero)lo=0;const sp=(hi-lo)||1,mg=10**Math.floor(Math.log10(sp/4)),st=[1,2,5,10].map(k=>k*mg).find(k=>sp/k<=5);lo=Math.floor(lo/st+1e-9)*st;hi=Math.ceil(hi/st-1e-9)*st;if(hi===lo)hi+=st;
  const X=i=>N<2?W/2+12:44+i*(W-60)/(N-1),Y=v=>H-26-(v-lo)/(hi-lo)*(H-42),dg=st<1?1:0;let h='';for(let v=lo;v<=hi+st/9;v+=st)h+=`<path d="M44 ${Y(v)}H${W}" stroke="var(--line)"/><text x="36" y="${Y(v)+4}" text-anchor="end">${v.toFixed(dg).replace('.',',')}</text>`;
  const ev=Math.ceil(N/10);o.labels.forEach((l,i)=>{if(i%ev===0)h+=`<text x="${X(i)}" y="${H-4}" text-anchor="middle">${esc(l)}</text>`});
  h+=[...S].sort((a,b)=>!!a.name-!!b.name).reverse().sort((a,b)=>!!a.name-!!b.name).map(q=>{const p=q.v.map((v,i)=>v==null?null:[X(i),Y(v)]).filter(Boolean);return`<path d="M${p.map(a=>a.join(' ')).join('L')}" fill="none" stroke="${q.c||'var(--line)'}" stroke-width="${q.name?2.5:2}" stroke-linejoin="round"/>`+(q.name?p.map(a=>`<circle cx="${a[0]}" cy="${a[1]}" r="4.500" fill="${q.c}" stroke="var(--bg)" stroke-width="2"/>`).join(''):'')}).join('')+'<path class="x" stroke="var(--soft)" d=""/>';s.innerHTML=h;
  const tip=el.querySelector('.tip'),mv=e=>{const x=e.clientX-s.getBoundingClientRect().left,i=N<2?0:Math.max(0,Math.min(N-1,Math.round((x-44)/((W-60)/(N-1)))));s.querySelector('.x').setAttribute('d',`M${X(i)} 8V${H-24}`);tip.hidden=false;tip.textContent=[o.tips?.[i]||o.labels[i],...named.map(q=>(named.length>1?q.name+': ':'')+(q.v[i]==null?'não correu':o.fmt(q.v[i])))].join('\n');tip.style.left=Math.min(Math.max(0,X(i)+10),W-170)+'px'};s.onpointermove=mv;s.onpointerdown=mv;s.onpointerleave=()=>{tip.hidden=true;s.querySelector('.x').setAttribute('d','')}}
const bar=(l,v,t,c='var(--c1)')=>`<div class="hb"><span>${l}</span><div><i style="width:${Math.max(0,Math.min(1,v))*100}%;background:${c}"></i></div><b>${t}</b></div>`;
const lab=D=>({labels:D.R.map((r,i)=>i+1+'ª'),tips:D.R.map(r=>r.title)});
function evo(el,D,a,b,novas){const T=D.R.length,V=p=>D.R.map(r=>p.runs.find(u=>u.r===r)?.x),sh=a.runs.filter(u=>b.runs.some(v=>v.r===u.r)).map(u=>[u.x,b.runs.find(v=>v.r===u.r).x]),rk=x=>x.pos??99,both=sh.filter(q=>q[0].best&&q[1].best),fb=a.runs.find(u=>u.x.best)?.x.best;
  el.innerHTML=`<div class="wine kp">${[[a.best?tm(a.best):'sem tempo','melhor volta'],[a.gap!=null?f2(a.gap/1000)+' s':'sem tempo','da média para a melhor volta'],[a.rank+'º','no campeonato'],[f1(a.tot/a.runs.length),'pontos por corrida'],[elo(a.elo).v.toLocaleString('pt-BR'),'de força, elo '+elo(a.elo).name]].map(k=>`<div><b>${k[0]}</b><span class="s">${k[1]}</span></div>`).join('')}</div><div class="two"><div id="g1"></div><div id="g2"></div></div><div class="two"><div id="g3"></div><div id="g4"></div></div><div id="g5"></div>`;
  const q=i=>el.querySelector(i),two=f=>[{name:a.name,c:'var(--c1)',v:f(a)},{name:b.name,c:'var(--c2)',v:f(b)}];
  line(q('#g1'),{title:'Melhor volta por corrida, em segundos',...lab(D),series:two(p=>V(p).map(x=>x?.best?x.best/1000:null)),fmt:v=>v.toFixed(3)+' s'});
  line(q('#g2'),{title:'Pontos acumulados, sem descartes',...lab(D),zero:1,series:[...two(p=>D.R.map(r=>p.cum[r.i]??null)),...D.L.filter(p=>p!==a&&p!==b).map(p=>({v:D.R.map(r=>p.cum[r.i]??null)}))],fmt:v=>v+' pontos'});
  line(q('#g3'),{title:'Força do piloto ao longo das corridas',...lab(D),series:two(p=>{let k=null;return D.R.map(r=>k=p.eh[r.id]??k)}),fmt:v=>Math.round(v)+''});
  const aw=sh.filter(z=>rk(z[0])<rk(z[1])).length,bw=sh.filter(z=>rk(z[0])>rk(z[1])).length,af=both.filter(z=>z[0].best<z[1].best).length;
  q('#g4').innerHTML=`<h3>Confronto direto</h3><p class="s">${esc(a.name)} à esquerda, ${esc(b.name)} à direita. ${sh.length===1?'Correram juntos 1 vez.':`Correram juntos ${sh.length} vezes.`}</p>`+[['Chegou na frente',aw,bw],['Volta mais rápida',af,both.length-af],['Vitórias',a.at(1),b.at(1)],['Pódios',a.pod,b.pod]].map(([t,x,y])=>`<div class="h2h"><b>${x}</b><i class="l" style="width:${x/T*100}%;background:var(--c1)"></i><span>${t}</span><i style="width:${y/T*100}%;background:var(--c2)"></i><b>${y}</b></div>`).join('');
  const up=D.L[a.rank-2],lb=a.runs.filter(u=>u.x.best).slice(-1)[0]?.x.best;
  q('#g5').innerHTML=`<h3>O que os dados dizem</h3><ul class="ins">${both.length?`<li>Nas corridas em comum, a melhor volta de ${esc(a.name)} foi em média ${(d=>f2(Math.abs(d)/1000)+' s '+(d>0?'mais lenta':'mais rápida'))(avg(both.map(z=>z[0].best-z[1].best)))} que a de ${esc(b.name)}.</li>`:''}${a.runs.length>1&&lb&&fb?`<li>Da primeira para a última corrida, a melhor volta ${lb<fb?'caiu':'subiu'} ${f2(Math.abs(lb-fb)/1000)} s.</li>`:''}<li>${up?(up.tot===a.tot?`Está empatado em pontos com ${esc(up.name)}, que leva no desempate.`:`${up.tot-a.tot===1?'Falta 1 ponto':`Faltam ${up.tot-a.tot} pontos`} para alcançar ${esc(up.name)}, o ${a.rank-1}º.`):'Lidera o campeonato.'}</li></ul>`;
  if(novas)more(el,D,a,novas)}
// análises da segunda rodada: cada uma é [id, título, para que serve, desenho]
const ANA=[
['raiox','Raio-X do piloto','Cinco notas, comparando você com o grupo. 100 é o melhor da turma.',(D,p)=>{const L=D.L,sc=(f)=>{const v=f(p);if(v==null||L.length<2)return 0;const o=L.filter(q=>q!==p&&f(q)!=null);return o.length?o.filter(q=>f(q)<v).length/o.length+o.filter(q=>f(q)===v).length/o.length/2:0},tr=q=>{const d=q.runs.filter(u=>u.x.delta!=null).map(u=>u.x.delta),h=d.length>>1;return h?avg(d.slice(0,h))-avg(d.slice(-h)):null};return[['Velocidade',sc(q=>q.delta==null?null:-q.delta)],['Constância',sc(q=>q.gap==null?null:-q.gap)],['Resultado',sc(q=>q.tot/q.runs.length)],['Presença',p.runs.length/D.R.length],['Evolução',sc(tr)]].map(x=>bar(x[0],x[1],Math.round(x[1]*100))).join('')}],
['distancia','Distância para o mais rápido','Quantos segundos faltaram para a melhor volta do dia. Compara corridas mesmo com pista molhada.',(D,p,el)=>{line(el,{title:'Segundos até a melhor volta do dia',...lab(D),zero:1,series:[{name:p.name,c:'var(--c1)',v:D.R.map(r=>{const x=p.runs.find(u=>u.r===r)?.x;return x?.delta==null?null:x.delta/1000})}],fmt:v=>f2(v)+' s'})}],
['potencial','Onde você poderia ter chegado','Últimas oito corridas. Usa sua melhor volta com a constância do piloto mais regular do dia.',(D,p)=>p.runs.filter(u=>u.x.best&&u.r.reg&&u.x.pos).slice(-8).map(u=>{const h=u.x.best+u.r.reg.gap,k=Math.min(u.x.pos,1+u.r.cl.filter(y=>y.who!==p.name&&pace(y)&&pace(y)<h).length);return`<div class="rw"><span>${esc(u.r.title)}</span><span>foi <b>${u.x.pos}º</b></span><span>${k<u.x.pos?`podia ser <b class="hi">${k}º</b>`:'mesma posição'}</span></div>`}).join('')],
['chegadas','Onde você costuma chegar','Quantas vezes terminou em cada posição.',(D,p)=>{const m=Math.max(...D.R.map(r=>r.xs.length)),v=[];for(let k=1;k<=m;k++)if(p.at(k))v.push([k+'º lugar',p.at(k)]);const nc=p.runs.filter(u=>!u.x.pos).length;if(nc)v.push(['Não classificou',nc]);const M=Math.max(...v.map(x=>x[1]));return v.map(x=>bar(x[0],x[1]/M,x[1]+'×')).join('')}],
['ritmo','Melhor volta contra média','Últimas oito corridas. Quanto menor a barra, mais constante você foi.',(D,p)=>{const u=p.runs.filter(u=>u.x.gap!=null).slice(-8),M=Math.max(...u.map(u=>u.x.gap));return u.map(u=>bar(esc(u.r.title),u.x.gap/M,f2(u.x.gap/1000)+' s')).join('')}],
['momento','Quando sai sua melhor volta','Mostra se você já começa rápido ou se cresce durante a corrida.',(D,p)=>{const c=[0,0,0],u=p.runs.filter(u=>u.x.bestLap&&u.x.laps);u.forEach(u=>c[Math.min(2,Math.floor((u.x.bestLap-1)/u.x.laps*3))]++);return u.length?['Começo','Meio','Fim'].map((t,i)=>bar(t,c[i]/u.length,c[i]+'×')).join(''):'<p class="s">Sem dados.</p>'}],
['todos','Você contra cada um','Em quantas corridas juntos você chegou na frente.',(D,p)=>D.L.filter(q=>q!==p).map(q=>{const s=p.runs.map(u=>[u.x,q.runs.find(v=>v.r===u.r)?.x]).filter(z=>z[1]),w=s.filter(z=>(z[0].pos??99)<(z[1].pos??99)).length;return[q,s.length,w]}).filter(z=>z[1]).sort((a,b)=>b[2]/b[1]-a[2]/a[1]).map(z=>bar(esc(z[0].name),z[2]/z[1],`${z[2]} de ${z[1]}`)).join('')],
['chance','Chance na próxima etapa','Calculada pela força de cada piloto, se todos forem.',(D,p)=>{const s=sim(D,0,[]).find(q=>q.p===p);return bar('Vencer',s.win,pct(s.win))+bar('Ir ao pódio',s.pod,pct(s.pod))}],
['modelo','Mega ou Sigma','Em qual modelo você anda mais perto do mais rápido.',(D,p)=>{const g={};p.runs.forEach(u=>{if(u.x.model&&u.x.delta!=null)(g[u.x.model]??=[]).push(u.x)});const v=Object.entries(g);const M=Math.max(...v.map(x=>avg(x[1].map(y=>y.delta))),1);return v.map(([m,x])=>bar(esc(m)+` (${x.length}×)`,avg(x.map(y=>y.delta))/M,'+'+f2(avg(x.map(y=>y.delta))/1000)+' s')).join('')}],
['clima','Seco ou molhado','Sua posição média em cada condição. Precisa anotar a pista.',(D,p)=>['seca','molhada'].map(c=>{const u=p.runs.filter(u=>u.r.cond===c&&u.x.pos);return u.length?`<div class="rw"><span>Pista ${c}</span><span>${u.length}×</span><span>média <b>${f1(avg(u.map(u=>u.x.pos)))}º</b></span></div>`:''}).join('')||'<p class="s">Nenhuma corrida com a condição da pista anotada.</p>'],
['fase','Fase atual','Média de pontos das três últimas corridas contra as anteriores.',(D,p)=>{const v=p.runs.map(u=>u.x.p),z=avg(v.slice(-3)),a=avg(v.slice(0,-3)),M=Math.max(z,a||0,1);return(a==null?'':bar('Antes',a/M,f1(a),'var(--c2)'))+bar('Últimas três',z/M,f1(z))}],
['recordes','Escada dos recordes pessoais','Cada vez que você baixou o próprio tempo.',(D,p)=>{let m=Infinity;return p.runs.filter(u=>u.x.best&&u.x.best<m&&((u.old=m),m=u.x.best)).map(u=>`<div class="rw"><span>${esc(u.r.title)}</span><b>${tm(u.x.best)}</b><span class="hi">${u.old===Infinity?'primeira marca':'−'+f2((u.old-u.x.best)/1000)+' s'}</span></div>`).join('')}]];
function ana(el,D,p,id){const a=ANA.find(q=>q[0]===id);const h=a[3](D,p,el);if(h!==undefined)el.innerHTML=h}
function more(el,D,p,ids){const w=document.createElement('div');w.className='two';el.append(w);ANA.filter(a=>ids===true||ids.includes(a[0])).forEach(a=>{const d=document.createElement('div');d.innerHTML=`${a[0]==='distancia'?'':`<h3>${a[1]}</h3>`}<p class="s">${a[2]}</p><div></div>`;w.append(d);ana(d.lastElementChild,D,p,a[0])})}

// ---------- animações ----------
const calm=matchMedia('(prefers-reduced-motion:reduce)'),wait=t=>new Promise(r=>setTimeout(r,t));let run=0;
function confetti(st){const c=document.createElement('canvas');st.append(c);c.width=st.clientWidth;c.height=st.clientHeight;const x=c.getContext('2d'),q=Array.from({length:110},()=>({x:c.width/2,y:c.height*.45,u:(Math.random()-.5)*15,v:-Math.random()*13-2,r:Math.random()*6,c:['#ffd61f','#fff','#ff2b2b'][Math.random()*3|0]}));let n=0;(function f(){if(!c.isConnected)return;x.clearRect(0,0,c.width,c.height);q.forEach(o=>{o.x+=o.u;o.y+=o.v;o.v+=.42;o.u*=.985;o.r+=.2;x.save();x.translate(o.x,o.y);x.rotate(o.r);x.fillStyle=o.c;x.fillRect(-5,-3,10,6);x.restore()});if(++n<130)requestAnimationFrame(f);else c.remove()})()}
async function play(st,b,t,kind,txt,c){const me=++run;st.classList.add('stage');st.innerHTML='<div class="sb"></div>';const sb=st.firstChild,put=k=>{sb.innerHTML=svg(b,t,c)+`<b>${b.name}</b>${txt}`;void sb.offsetWidth;sb.className='sb '+k};
  if(calm.matches)return put('');
  if(kind==='giro')return put('spin rise go-shine');if(kind==='placa')return put('drop rise');
  const l=document.createElement('div');l.className='lights';l.innerHTML='<i></i>'.repeat(5);st.append(l);for(const i of l.children){await wait(260);if(me!==run)return;i.className='on'}await wait(600);if(me!==run)return;l.remove();put('slam rise go-shine');confetti(st)}
document.head.insertAdjacentHTML('beforeend',`<style>
.stage{position:relative;min-height:400px;overflow:hidden;display:grid;place-items:center}.stage canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.sb{display:grid;justify-items:center;gap:8px;text-align:center;perspective:900px}.sb svg{width:210px}.sb>b{font:800 34px/1 "Saira Condensed","Arial Narrow",sans-serif}
.lights{position:absolute;top:34px;display:flex;gap:10px;background:#120304;padding:12px 16px;border-radius:10px}.lights i{width:36px;height:36px;border-radius:50%;background:#4b1a1c}.lights i.on{background:#ff2b2b;box-shadow:0 0 0 5px #ff2b2b44}
.slam svg{animation:slam .55s cubic-bezier(.2,1.6,.4,1)}@keyframes slam{from{transform:scale(3);opacity:0}}
.spin svg{animation:spin 1.3s cubic-bezier(.2,.8,.3,1)}@keyframes spin{from{transform:rotateY(-720deg) scale(.4);opacity:0}}
.drop svg{transform-origin:50% 0;animation:drop 1.7s ease-out}@keyframes drop{0%{transform:translateY(-420px)}30%{transform:translateY(0) rotate(0)}42%{transform:rotate(16deg)}56%{transform:rotate(-12deg)}70%{transform:rotate(7deg)}84%{transform:rotate(-3deg)}}
.shine{transform:translateX(-150px)}.go-shine .shine{animation:shine .9s .5s ease-in-out}@keyframes shine{to{transform:translateX(210px)}}
.rise b,.rise span{animation:rise .5s .25s both}@keyframes rise{from{transform:translateY(18px);opacity:0}}
.ch{display:grid;gap:8px;position:relative;align-content:start}.ch svg{width:100%;height:250px;overflow:visible;touch-action:pan-y}.ch text{font-size:13px;fill:var(--soft)}
.leg{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:14px}.leg i{display:inline-block;width:18px;height:3px;vertical-align:middle;margin-right:6px}
.tip{position:absolute;background:#1b1312;color:#fff;padding:8px 12px;border-radius:6px;font-size:14px;pointer-events:none;top:64px;white-space:pre-line}
.h2h{display:grid;grid-template-columns:28px 1fr 122px 1fr 28px;gap:8px;align-items:center;padding-block:8px;font-size:14px;text-align:center}.h2h i{height:12px;display:block;border-radius:0 4px 4px 0}.h2h .l{justify-self:end;border-radius:4px 0 0 4px}
.hb{display:grid;grid-template-columns:minmax(90px,130px) minmax(0,1fr) 68px;gap:10px;align-items:center;padding-block:6px;font-size:15px}.hb div{background:var(--zone);height:14px}.hb i{display:block;height:100%;border-radius:0 4px 4px 0}.hb b{text-align:right;font-variant-numeric:tabular-nums}
.rw{display:grid;grid-template-columns:1.2fr 1fr 1.3fr;gap:8px;padding-block:8px;border-bottom:1px solid var(--line);font-size:15px}.hi{color:var(--mark)}
.kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:14px}.kp b{display:block;font:800 30px/1.1 "Saira Condensed","Arial Narrow",sans-serif}
.two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:32px;align-items:start}ul.ins{margin:8px 0 0;padding-left:20px;display:grid;gap:8px}
.meds{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center}.meds span{display:flex;gap:4px;align-items:center;font-size:15px}.pz{font:800 15px/1 "Saira Condensed","Arial Narrow",sans-serif;padding:3px 5px;border-radius:3px;background:#ffd61f;color:#1b1312}.pz.p2{background:#d5d9df}.pz.p3{background:#d99a68}.mini{gap:2px!important}.mini svg{width:34px}
.av{position:relative;display:block;width:100%;aspect-ratio:610/551}.av .in{position:absolute;left:26.31%;top:17.97%;width:47.21%;aspect-ratio:1;border-radius:50%;overflow:hidden;background:#f4eeec;display:grid;place-items:center}.av .in svg{width:74%;height:auto}.av>img{position:absolute;inset:0;width:100%;height:100%}.emb{width:100%;height:100%;object-fit:contain;display:block}
.wall{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:18px 10px}.b{display:grid;justify-items:center;align-content:start;text-align:center;gap:4px;font-size:14px;line-height:1.2}.b button.open{background:none;border:0;padding:0;border-radius:12px;color:inherit}.b svg{width:104px;transition:transform .25s}.b button.open:hover svg{transform:translateY(-5px) rotate(-3deg)}.lock svg{opacity:.3}
</style>`);
document.body.insertAdjacentHTML('afterbegin',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${DEFS}<clipPath id="disc"><circle cx="70" cy="80" r="57"/></clipPath></defs></svg>`);
return{stop:()=>run++,esc,svg,helm,med,cor,B,N2,N4,ALL,FAM,T,lv,career,CAR,car,carpic,ELO,KITS,elo,emb,frame,xp,build,gained,rival,karts,sim,line,bar,evo,ANA,ana,play,pace,avg,f1,f2,tm,pct,half,look:v=>look=v,CORES}
})();
