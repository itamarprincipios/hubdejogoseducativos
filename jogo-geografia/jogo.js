"use strict";
const QUANTAS = 10, META = 7, FOLGA = 3, PRAZO = 15;   // perguntas por viagem, acertos para completar, segundos para ler e até zerar o bônus
const CORES = ["#ffd23f","#8fd3f4","#f7b2d9","#ffc078"];
const tela = document.getElementById("tela"), $ = s => tela.querySelector(s);
const sorteio = l => { l=[...l]; for (let i=l.length-1;i>0;i--) { const j=Math.random()*(i+1)|0; [l[i],l[j]]=[l[j],l[i]]; } return l; };
let ctx;
function nota(freqs, dur=.14) { try { ctx ||= new AudioContext(); ctx.resume(); freqs.forEach((f,i) => { const o=ctx.createOscillator(), g=ctx.createGain(), t=ctx.currentTime+i*.08; o.type="triangle"; o.frequency.value=f; g.gain.setValueAtTime(.12,t); g.gain.exponentialRampToValueAtTime(.001,t+dur); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t+dur); }); } catch {} }

/* ---------- mapas ---------- */
MAPAS[0] = { tam:[1000,1000], fundo:"", itens:Object.fromEntries(ESTADOS.map(e=>[e.id,e])) };
{ const c=ESTADOS.map(e=>e.caixa); MAPAS[0].tam=[Math.max(...c.map(c=>c[0]+c[2])),Math.max(...c.map(c=>c[1]+c[3]))]; }
const uniao = l => { const x=Math.min(...l.map(c=>c[0])), y=Math.min(...l.map(c=>c[1])); return [x,y,Math.max(...l.map(c=>c[0]+c[2]))-x,Math.max(...l.map(c=>c[1]+c[3]))-y]; };
// Mostra o mapa inteiro, ou aproxima quando o país é pequeno, deixando os vizinhos à vista.
function vista(lugar, caixas) {
  const [W,H]=MAPAS[lugar].tam, [x,y,w,h]=uniao(caixas), lado=Math.max(420,Math.max(w,h)*(caixas.length>1?1.3:3.2));
  if (caixas.length<2&&Math.max(w,h)>=Math.max(W,H)*.06 || lado>=Math.min(W,H)*.8) return [-15,-15,W+30,H+30];
  return [x+w/2-lado/2,y+h/2-lado/2,lado,lado];
}
const tamanho = (lugar, id) => { const c=MAPAS[lugar].itens[id].caixa; return Math.max(c[2],c[3]); };
// marcas: { id: classe }; rotulos: ids que recebem os números 1 a 4
function desenhar(lugar, v, marcas={}, rotulos=[]) {
  const m=MAPAS[lugar], ids=Object.keys(m.itens).sort((a,b)=>!!marcas[a]-!!marcas[b]), r=v[2]/22;
  const aro=id=>{ const c=m.itens[id].caixa; return Math.max(c[2],c[3])<v[2]/14 ? `<circle class="aro" cx="${c[0]+c[2]/2}" cy="${c[1]+c[3]/2}" r="${v[2]/18}"/>` : ""; };
  return `<svg viewBox="${v.join(" ")}" role="img" aria-label="Mapa: ${LUGARES[lugar].nome}">${m.fundo?`<path class="fundo" d="${m.fundo}"/>`:""}${ids.map(id=>`<path class="${marcas[id]||""}" ${rotulos.includes(id)?`data-a="responder" data-v="${id}" style="--c:${CORES[rotulos.indexOf(id)]}"`:""} d="${m.itens[id].d}"/>`).join("")}${ids.filter(id=>marcas[id]&&marcas[id]!=="op").map(aro).join("")}${rotulos.map((id,i)=>`<text transform="translate(${m.itens[id].meio.join(" ")}) scale(${r*1.5})">${i+1}</text>`).join("")}</svg>`;
}

/* ---------- perguntas ---------- */
const semAcento = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
// "Cidade do México" entrega a resposta: nesses casos só se pergunta pelo mapa.
const entrega = i => ` ${semAcento(i.capital)} `.includes(` ${semAcento(i.nome)} `);
const plural = i => i.artigo==="os"||i.artigo==="as";
let memoria={}; try { memoria=JSON.parse(localStorage.getItem(CHAVE+"-memoria"))||{}; } catch {}   // por lugar: { errou:[ids], viu:[ids] }
function escolherItens(l) {
  const m=memoria[l]||{errou:[],viu:[]}, facil=!niveis[l+1]?.passou, todos=LUGARES[l].itens.filter(i=>!facil||i.dif<3);
  // Primeiro até 3 que ele errou na última vez, depois os que ainda não viu.
  const volta=sorteio(todos.filter(i=>m.errou.includes(i.id))).slice(0,3), resto=sorteio(todos.filter(i=>!volta.includes(i))).sort((a,b)=>m.viu.indexOf(a.id)-m.viu.indexOf(b.id));
  return sorteio([...volta,...resto].slice(0,QUANTAS)).sort((a,b)=>a.dif-b.dif);
}
function montar(l, item, k) {
  const {tipo,itens}=LUGARES[l], df=item.id==="DF", outros=itens.filter(i=>i!==item&&i.id!=="DF"), quantas=item.dif===1?2:3;
  const perto=[...outros].sort((a,b)=>dist(l,item.id,a.id)-dist(l,item.id,b.id)), grande=i=>tamanho(l,i.id)>=24;
  const formas=[]; if (!entrega(item)) { formas.push("capital"); if (!df) formas.push("dono"); } if (!df) formas.push("qual"); if (!df&&grande(item)) formas.push("onde");
  const forma=formas[k%formas.length], p={item,forma,tipo};
  // Metade das opções erradas vem de vizinhos, para ele precisar pensar.
  const erradas=(f=()=>true)=>{ const v=sorteio(perto.filter(f).slice(0,7)).slice(0,forma==="onde"?quantas:Math.ceil(quantas/2)); return [...v,...sorteio(outros.filter(i=>f(i)&&!v.includes(i)))].slice(0,quantas); };
  if (forma==="capital") { p.texto=df?"Qual é a capital do Brasil?":`Qual é a capital ${item.de}?`; p.opcoes=erradas().map(i=>[i.id,i.capital]); p.opcoes.push([item.id,item.capital]); }
  if (forma==="dono") { p.texto=`${item.capital} é a capital de qual ${tipo}?`; p.opcoes=[...erradas(),item].map(i=>[i.id,i.nome]); }
  if (forma==="qual") { p.texto=`Que ${tipo} é este?`; p.opcoes=[...erradas(),item].map(i=>[i.id,i.nome]); }
  if (forma==="onde") { p.texto=`Onde ${plural(item)?"ficam":"fica"} ${item.completo}?`; p.opcoes=[...erradas(grande),item].map(i=>[i.id,""]); }
  p.opcoes=sorteio(p.opcoes); return p;
}
const dist = (l,a,b) => { const p=MAPAS[l].itens[a].meio, q=MAPAS[l].itens[b].meio; return Math.hypot(p[0]-q[0],p[1]-q[1]); };
const frase = i => i.id==="DF" ? "Brasília é a capital do Brasil." : `${i.capital} é a capital ${i.de}.`;

/* ---------- viagem ---------- */
let viagem=null, espera=0;
function comecar(l) { clearTimeout(espera); const sorte=Math.random()*4|0; viagem={ l, perguntas:escolherItens(l).map((i,k)=>montar(l,i,k+sorte)), k:0, pontos:0, seguidas:0, certas:[], tempo:0, aberta:false }; perguntar(); }
function perguntar() {
  const g=viagem, p=g.perguntas[g.k], {l}=g, onde=p.forma==="onde", ids=p.opcoes.map(o=>o[0]);
  const v=onde?vista(l,ids.map(id=>MAPAS[l].itens[id].caixa)):p.forma==="dono"?vista(l,[[0,0,...MAPAS[l].tam]]):vista(l,[MAPAS[l].itens[p.item.id].caixa]);
  g.v=v; g.tempo=0; g.aberta=true;
  tela.innerHTML=`<div class="quiz"><div class="placar"><button class="botao" data-a="sair">Sair</button><span class="quem">${LUGARES[l].nome}</span><span id="seq">${g.seguidas>1?`🔥 ${g.seguidas} seguidas`:""}</span><b id="pontos" aria-label="Pontos">${g.pontos}</b></div>
    <div class="rota" role="img" aria-label="Pergunta ${g.k+1} de ${g.perguntas.length}" style="--p:${g.k/(g.perguntas.length-1)}">${g.perguntas.map((_,i)=>`<i class="${i<g.k?(g.certas[i]?"certa":"errada"):""}"></i>`).join("")}<span>✈️</span></div>
    <div class="palco"><div class="mapa">${desenhar(l,v,onde?Object.fromEntries(ids.map(id=>[id,"op"])):p.forma==="dono"?{}:{[p.item.id]:"alvo"},onde?ids:[])}</div>
    <div class="lado"><div class="pergunta">${p.texto}</div><div class="rapidez"><i></i></div><div class="opcoes">${p.opcoes.map(([id,t],i)=>`<button class="opcao" style="--c:${CORES[i]}" data-a="responder" data-v="${id}">${onde?`<span class="n">${i+1}</span>`:t}</button>`).join("")}</div></div></div></div>`;
}
// O bônus de rapidez só começa a cair depois do tempo de ler, e para com a tela apagada.
const rapidez = t => Math.max(0,1-Math.max(0,t-FOLGA)/(PRAZO-FOLGA));
let antes=performance.now();
setInterval(()=>{ const agora=performance.now(), dt=Math.min(.5,(agora-antes)/1000); antes=agora; if (!viagem?.aberta||document.hidden) return; viagem.tempo+=dt; const b=$(".rapidez i"); if (b) b.style.transform=`scaleX(${rapidez(viagem.tempo)})`; },100);
function responder(id) {
  const g=viagem; if (!g?.aberta) return; g.aberta=false;
  const p=g.perguntas[g.k], {l}=g, certo=id===p.item.id; g.certas[g.k]=certo;
  $(".palco").classList.add("respondida"); tela.querySelectorAll(".opcao").forEach(b=>{ if (b.dataset.v===p.item.id) b.classList.add("sim"); else if (b.dataset.v===id) b.classList.add("nao"); if (p.forma==="onde") b.innerHTML+=` ${LUGARES[l].itens.find(i=>i.id===b.dataset.v).nome}`; });
  // Depois da resposta, o mapa mostra onde fica o lugar certo.
  if (p.forma==="dono") g.v=vista(l,[MAPAS[l].itens[p.item.id].caixa]);
  $(".mapa").innerHTML=desenhar(l,g.v,{[p.item.id]:"sim"}); $(".rota").children[g.k].className=certo?"certa":"errada";
  const r=document.createElement("div"); r.className=`resposta ${certo?"bem":""}`; r.innerHTML=`<p>${certo?"":`${p.forma==="qual"||p.forma==="onde"?`Este é o lugar certo: ${p.item.nome}. `:"Quase! "}`}${frase(p.item)} ${p.item.obs}</p>${certo?"":`<button class="botao principal" data-a="seguir">Continuar</button>`}`; $(".lado").append(r); r.scrollIntoView({block:"end"});
  if (certo) {
    g.seguidas++; const v=10+Math.round(10*rapidez(g.tempo))+Math.min(g.seguidas-1,5)*2; g.pontos+=v; $("#pontos").textContent=g.pontos; $("#seq").textContent=g.seguidas>1?`🔥 ${g.seguidas} seguidas`:"";
    const s=document.createElement("div"); s.className="sobe"; s.textContent=`+${v}`; $(".mapa").append(s); nota([523,659,784].map(f=>f*(1+Math.min(g.seguidas,8)*.04)));
    espera=setTimeout(()=>{ if (viagem===g) seguir(); },p.item.obs?3600:2300);
  } else { g.seguidas=0; $("#seq").textContent=""; nota([220,175],.18); }
}
function seguir() { const g=viagem; if (!g||g.aberta) return; clearTimeout(espera); if (++g.k<g.perguntas.length) perguntar(); else terminar(); }
function terminar() {
  const g=viagem, n=g.l+1, c=g.certas.filter(Boolean).length, passou=c>=META, erradas=g.perguntas.filter((_,i)=>!g.certas[i]).map(p=>p.item), {nome}=LUGARES[g.l]; viagem=null;
  const m=memoria[g.l]||{errou:[],viu:[]}, ids=g.perguntas.map(p=>p.item.id);
  memoria[g.l]={ errou:[...m.errou.filter(i=>!ids.includes(i)),...erradas.map(i=>i.id)], viu:[...m.viu.filter(i=>!ids.includes(i)),...ids].slice(-(LUGARES[g.l].itens.length>>1)) }; try { localStorage.setItem(CHAVE+"-memoria",JSON.stringify(memoria)); } catch {}
  const antigo=registrar(n,g.pontos,passou), recorde=g.pontos>antigo.melhor; nota(passou?[523,659,784,1047]:[523,587,659],.3);
  const titulo=passou&&!antigo.passou?`${nome}: viagem completa!`:recorde&&antigo.melhor?"Novo recorde!":`Boa viagem${jogador.nome?", "+esc(jogador.nome):""}!`;
  const linha=!niveis[n].passou?`Acerte ${META} para completar este lugar. Tente de novo!`:passou&&!antigo.passou?"Agora aparecem lugares mais difíceis por aqui.":recorde?"":`Seu melhor aqui é ${niveis[n].melhor}.`;
  tela.scrollTop=0; tela.innerHTML=`<div class="pagina centro"><h2>${titulo}</h2><div class="pontao">${g.pontos}</div><p>Você acertou ${c} de ${g.perguntas.length}. ${linha}</p>${erradas.length?`<div class="cartao treinar"><b>Para lembrar na próxima:</b>${erradas.map(i=>`<p>${frase(i)}</p>`).join("")}</div>`:""}<div class="fila"><button class="botao principal" data-a="viajar" data-v="${g.l}">Viajar de novo</button>${botaoRanking()}<button class="botao" data-a="inicio">${DO_MAPA?"← Mapa do Brasil":"Outros lugares"}</button></div></div>`;
}

/* ---------- telas ---------- */
// Quem vem do jogo Mapa do Brasil começa direto no quiz dos estados e, ao sair, volta para lá.
const DO_MAPA = new URLSearchParams(location.search).get("lugar")==="brasil";
const acoes = {
  hub(){ location.href="../jogos.html"; }, viajar(v){ comecar(+v); }, responder, seguir, ranking(){ abrirRanking(); }, aba: mostrarRanking,
  sair(_,b){ if (b.dataset.certeza) return acoes.inicio(); b.dataset.certeza=1; b.textContent="Sair mesmo?"; setTimeout(()=>{ delete b.dataset.certeza; b.textContent="Sair"; },2500); },
  inicio(){ clearTimeout(espera); viagem=null; if (DO_MAPA) return location.href="../jogo-encaixe/?jogo=mapa"; tela.innerHTML=`<div class="pagina inicio"><div><h1>Viagem pelo Mapa</h1><p style="font-size:22px">${saudacao()}Escolha um lugar e descubra as capitais!</p></div><div class="lugares">${LUGARES.map((l,i)=>{ const m=niveis[i+1], [w,h]=MAPAS[i].tam; return `<button class="peca" style="--c:${l.cor}" data-a="viajar" data-v="${i}"><svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${Object.values(MAPAS[i].itens).map(e=>e.d).join("")}"/></svg>${l.nome}<small>${m?.passou?"✓ ":""}${m?.melhor?m.melhor+" pontos":"&nbsp;"}</small></button>`; }).join("")}</div><div class="fila">${botaoRanking()}<button class="botao" data-a="hub">← Outros jogos</button></div></div>`; }
};
tela.addEventListener("click",e=>{ const b=e.target.closest("[data-a]"); if (b) acoes[b.dataset.a](b.dataset.v,b); });
if (DO_MAPA) comecar(0); else acoes.inicio();
sincronizar().then(()=>{ if (!viagem && $(".inicio")) acoes.inicio(); }).catch(()=>{});
