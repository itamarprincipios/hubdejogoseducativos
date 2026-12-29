"use strict";
const POR_FASE = 6, CHAVE = "associacao-v2", CORES = ["#ffd23f","#ff9f8a","#8fd3f4","#9be3a8","#f7b2d9","#ffc078"];
const tela = document.getElementById("tela"), $ = s => tela.querySelector(s);
const sorteio = l => { l=[...l]; for (let i=l.length-1;i>0;i--) { const j=Math.random()*(i+1)|0; [l[i],l[j]]=[l[j],l[i]]; } return l; };
// melhores[nível] = { e: estrelas, p: pontos }. A primeira versão guardava só as estrelas.
let melhores = {}; try { melhores = JSON.parse(localStorage.getItem(CHAVE)) || Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem("associacao-v1")) || {}).map(([n,e])=>[n,{e,p:0}])); } catch {}
const relogioTexto = t => `${t/60|0}:${String(Math.floor(t)%60).padStart(2,"0")}`;
let ctx;
function nota(freqs, dur=.14) { try { ctx ||= new AudioContext(); ctx.resume(); freqs.forEach((f,i) => { const o=ctx.createOscillator(), g=ctx.createGain(), t=ctx.currentTime+i*.08; o.type="triangle"; o.frequency.value=f; g.gain.setValueAtTime(.12,t); g.gain.exponentialRampToValueAtTime(.001,t+dur); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t+dur); }); } catch {} }

const filas = {};   // palavras que ainda não saíram em cada nível, para não repetir logo
let fase = null, relogio = 0;
const semAcento = p => p.normalize("NFD").replace(/[\u0300-\u036f]/g,"");
// Embaralha sem deixar as peças já na ordem certa (com palavras de uma letra repetida só, desiste após algumas tentativas).
function embaralhar(pecas, certas) { let o; for (let k=0;k<20;k++) { o=sorteio(pecas); if (o.slice(0,certas.length).join("|")!==certas.join("|")) break; } return o; }
function sortearPalavras(n) {
  const lista=[]; while (lista.length<POR_FASE) { if (!filas[n]?.length) filas[n]=sorteio(NIVEIS[n].itens.filter(i=>!lista.includes(i))); lista.push(filas[n].pop()); }
  return lista;
}
// Cada nível: liga 3 figuras aos nomes e depois monta esses mesmos nomes; repete com outras 3.
const PASSOS = [[0,1,2],0,1,2,[3,4,5],3,4,5];
const INTRUSAS = [0,0,2,2,3,3];   // letras a mais, que não fazem parte da palavra, em cada nível
// Um nível só abre depois de completar todos os anteriores.
const aberto = n => { for (let i=0;i<n;i++) if (!melhores[i]?.e) return false; return true; };
function comecar(n) { if (!aberto(n)) return; clearTimeout(relogio); fase={ n, lista:sortearPalavras(n), i:0, limpas:[], pontos:0, tempo:0, tempoPasso:0 }; passo(); }
const imagem = ([p,f]) => f==="*" ? `<img src="${arquivo(p)}" alt="Figura" draggable="false">` : f;
function passo() {
  const qual=PASSOS[fase.i], ligar=Array.isArray(qual), itens=(ligar?qual:[qual]).map(i=>fase.lista[i]);
  // "certas" é o que vai em cada vaga; "pecas" é o que aparece embaralhado embaixo.
  const certas=ligar?itens.map(i=>i[0]):[...itens[0][0]]; let pecas=[...certas];
  if (!ligar) { const outras=sorteio([..."ABCDEFGILMNOPRSTUV"].filter(l=>!semAcento(itens[0][0]).includes(l))); pecas.push(...outras.slice(0,INTRUSAS[fase.n])); }
  const ordem=embaralhar(pecas,certas); Object.assign(fase,{ faltam:certas.length, total:certas.length, erros:0, errosSeguidos:0, tempoPasso:0, ligar });
  const vaga=(l,i)=>`<div class="vaga ${ligar?"nome":""}" data-l="${l}" style="--i:${i}"></div>`;
  tela.innerHTML=`<div class="montar"><div class="placar"><button class="botao" data-a="niveis">Níveis</button><span class="quem">${ligar?"Ligue cada nome à figura":"Monte o nome da figura"}</span><span id="relogio">${relogioTexto(fase.tempo)}</span><b id="pontos" aria-label="Pontos">${fase.pontos}</b><span class="bolinhas" aria-label="Passo ${fase.i+1} de ${PASSOS.length}">${PASSOS.map((_,i)=>`<i class="${i===fase.i?"agora":i<fase.i?(fase.limpas[i]?"limpa":"feita"):""}">${fase.limpas[i]?"★":""}</i>`).join("")}</span></div>
    <div class="mesa ${ligar?"ligar":""}" style="--n:${ligar?Math.max(...certas.map(c=>c.length)):certas.length};--m:${pecas.length}">${ligar
      ?`<div class="pares">${itens.map((it,i)=>`<div class="par"><div class="figura">${imagem(it)}</div>${vaga(it[0],i)}</div>`).join("")}</div>`
      :`<div class="figura">${imagem(itens[0])}</div><div class="vagas">${certas.map(vaga).join("")}</div>`}
    <div class="letras">${ordem.map((l,i)=>`<div class="letra ${ligar?"nome":""}" data-l="${l}" style="--c:${CORES[i%6]}">${l}</div>`).join("")}</div></div></div>`;
  for (const it of fase.lista) if (it[1]==="*") new Image().src=arquivo(it[0]);
}
// O relógio só anda enquanto o aluno está montando: para na comemoração e com a tela do tablet apagada.
let antes = performance.now();
setInterval(()=>{ const agora=performance.now(), dt=Math.min(.5,(agora-antes)/1000); antes=agora; if (!fase || !fase.faltam || document.hidden) return; fase.tempo+=dt; fase.tempoPasso+=dt; const r=$("#relogio"); if (r) r.textContent=relogioTexto(fase.tempo); },200);
// Cada peça certa vale 10. Quem termina rápido pode dobrar; cada erro tira 5, para chutar não compensar.
function pontosDoPasso() {
  const base=fase.total*10, folga=4+fase.total*(fase.ligar?5:4), rapidez=Math.max(0,1-Math.max(0,fase.tempoPasso-folga*.25)/(folga*.75));
  return Math.max(fase.total*2, base+Math.round(base*rapidez)-fase.erros*5);
}
const vagasLivres = () => [...tela.querySelectorAll(".vaga:not(.cheia)")];
function vagaPerto(letra) {
  const r=letra.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2; let melhor=null, dist=Infinity;
  // Todas as vagas entram na conta: soltar em cima de uma já cheia não pode valer para a vizinha.
  for (const v of tela.querySelectorAll(".vaga")) { const q=(v.closest(".par")||v).getBoundingClientRect(), dx=Math.abs(x-q.left-q.width/2), dy=Math.abs(y-q.top-q.height/2); if (dx<q.width*(v.closest(".par")?.6:.9)+8 && dy<q.height*(v.closest(".par")?.6:.75) && Math.hypot(dx,dy)<dist) { dist=Math.hypot(dx,dy); melhor=v; } }
  return melhor?.classList.contains("cheia") ? null : melhor;
}
function colocar(letra, vaga) {
  letra.classList.remove("escolhida");
  if (letra.dataset.l!==vaga.dataset.l) {
    fase.erros++; fase.errosSeguidos++; nota([220,175],.18); vaga.classList.add("treme"); setTimeout(()=>vaga.classList.remove("treme"),400);
    if (fase.errosSeguidos>=3) dica(); return false;
  }
  fase.errosSeguidos=0; vaga.textContent=letra.dataset.l; vaga.classList.add("cheia"); vaga.classList.remove("dica"); letra.classList.add("usada"); letra.classList.remove("dica");
  nota([523+60*(fase.total-fase.faltam)]); if (--fase.faltam===0) completar(); return true;
}
// Depois de 3 erros seguidos, mostra uma peça e o lugar dela.
function dica() { fase.errosSeguidos=0; const v=vagasLivres()[0], l=tela.querySelector(`.letra:not(.usada)[data-l="${v.dataset.l}"]`); for (const e of [v,l]) { e.classList.remove("dica"); void e.offsetWidth; e.classList.add("dica"); setTimeout(()=>e.classList.remove("dica"),3000); } }
function completar() {
  const v=pontosDoPasso(), s=document.createElement("div"); fase.pontos+=v; $("#pontos").textContent=fase.pontos;
  s.className="sobe ganho"; s.textContent=`${v>=fase.total*18?"⚡ ":""}+${v}`; $(".mesa").append(s);
  fase.limpas.push(fase.erros===0); $(".mesa").classList.add("pronta"); setTimeout(()=>nota([523,659,784,1047],.25),150);
  const desta=fase; relogio=setTimeout(()=>{ if (fase!==desta) return; if (++fase.i<PASSOS.length) passo(); else terminar(); },1700);
}
function terminar() {
  const n=fase.n, c=fase.limpas.filter(Boolean).length, e=c===PASSOS.length?3:c>=5?2:1, antigo=melhores[n]||{e:0,p:0}, recorde=fase.pontos>antigo.p;
  melhores[n]={e:Math.max(e,antigo.e),p:Math.max(fase.pontos,antigo.p)}; try { localStorage.setItem(CHAVE,JSON.stringify(melhores)); } catch {}
  const ultimo=n===NIVEIS.length-1;
  tela.innerHTML=`<div class="pagina centro"><h2>${ultimo?"Você chegou ao último nível!":`Nível ${n+1} completo!`}</h2><div style="font-size:clamp(34px,8vmin,60px)">${"⭐".repeat(e)}</div><div class="pontao">${fase.pontos}</div><p>${recorde&&antigo.p?"Novo recorde! ":""}Tempo: ${relogioTexto(fase.tempo)}. Seu melhor neste nível: ${melhores[n].p}</p><p>${e===3?"Tudo certo, sem nenhum erro!":"Você montou todas as palavras! Sem errar, ganha 3 estrelas."}</p>
    <div class="palavras">${fase.lista.map(([p])=>`<span>${p}</span>`).join("")}</div>
    <div class="fila">${ultimo?"":`<button class="botao principal" data-a="jogar" data-v="${n+1}">Ir para o nível ${n+2}</button>`}<button class="botao" data-a="jogar" data-v="${n}">Jogar de novo</button><button class="botao" data-a="niveis">Níveis</button></div></div>`;
  fase=null;
}

/* ---------- arrastar: dedo, caneta ou mouse ---------- */
const arrastos = new Map();
tela.addEventListener("pointerdown",e=>{
  const l=e.target.closest(".letra"); if (!l || l.classList.contains("usada") || l.classList.contains("pega") || (e.pointerType==="mouse"&&e.button)) return;
  e.preventDefault(); l.setPointerCapture(e.pointerId);
  // Se a letra ainda está voltando para o lugar, continua de onde ela está.
  const [tx=0,ty=0]=(getComputedStyle(l).translate.match(/-?[\d.]+/g)||[]).map(Number); l.classList.add("pega"); l.style.translate=`${tx}px ${ty}px`;
  arrastos.set(e.pointerId,{l,x:e.clientX,y:e.clientY,tx,ty,andou:false});
});
tela.addEventListener("pointermove",e=>{
  const a=arrastos.get(e.pointerId); if (!a) return; const dx=e.clientX-a.x, dy=e.clientY-a.y; if (Math.hypot(dx,dy)>10) a.andou=true;
  a.l.style.translate=`${a.tx+dx}px ${a.ty+dy}px`; a.alvo?.classList.remove("perto"); a.alvo=a.andou?vagaPerto(a.l):null; a.alvo?.classList.add("perto");
});
function soltar(e, cancelado) {
  const a=arrastos.get(e.pointerId); if (!a) return; arrastos.delete(e.pointerId); a.alvo?.classList.remove("perto");
  if (!a.l.isConnected) return;
  const vaga=!cancelado&&a.andou?vagaPerto(a.l):null; if (vaga) colocar(a.l,vaga);
  a.l.classList.remove("pega"); a.l.style.translate="";
  // Só um toque, sem arrastar: escolhe a letra; o toque seguinte numa vaga a coloca.
  if (!cancelado&&!a.andou) { const ja=a.l.classList.contains("escolhida"); $(".escolhida")?.classList.remove("escolhida"); a.l.classList.toggle("escolhida",!ja); }
}
tela.addEventListener("pointerup",e=>soltar(e,false)); tela.addEventListener("pointercancel",e=>soltar(e,true));
tela.addEventListener("contextmenu",e=>{ if (fase) e.preventDefault(); });

const acoes = {
  trancado(_,b){ nota([220,175],.18); b.classList.remove("treme"); void b.offsetWidth; b.classList.add("treme"); $("#aviso").textContent="Complete o nível anterior para abrir este."; },
  // Sem cadastro, o tablet não sabe quem está jogando: isto recomeça do nível 1 para o próximo aluno.
  outroAluno(_,b){ if (!b.dataset.certeza) { b.dataset.certeza=1; b.textContent="Recomeçar do nível 1? Toque de novo"; setTimeout(()=>{ if (b.isConnected) { delete b.dataset.certeza; b.textContent="Outro aluno vai jogar"; } },4000); return; } melhores={}; try { localStorage.setItem(CHAVE,"{}"); } catch {} acoes.niveis(); },
  hub(){ location.href="../jogos.html"; }, jogar(v){ comecar(+v); },
  niveis(){ clearTimeout(relogio); fase=null; tela.innerHTML=`<div class="pagina inicio"><div><h1>Mestre da Associação</h1><p style="font-size:22px">Ligue cada nome à figura e depois monte o nome, letra por letra. Quanto mais rápido, mais pontos!</p><p id="aviso" role="status"></p></div><div class="grade niveis">${NIVEIS.map((n,i)=>aberto(i)
    ?`<button class="peca" style="--c:${CORES[i]}" data-a="jogar" data-v="${i}"><span class="num">${i+1}</span><small>${n.nome}</small><span class="estrelas">${"⭐".repeat(melhores[i]?.e||0)}${melhores[i]?.p?` ${melhores[i].p}`:""}</span></button>`
    :`<button class="peca trancada" data-a="trancado" aria-label="Nível ${i+1}, trancado"><span class="num">🔒</span><small>Nível ${i+1}</small><span class="estrelas"></span></button>`).join("")}</div><div class="fila"><button class="botao" data-a="hub">Outros jogos</button>${melhores[0]?.e?`<button class="botao" data-a="outroAluno">Outro aluno vai jogar</button>`:""}</div></div>`; }
};
tela.addEventListener("click",e=>{
  const b=e.target.closest("[data-a]"); if (b) { tela.scrollTop=0; return acoes[b.dataset.a](b.dataset.v,b); }
  const v=e.target.closest(".vaga:not(.cheia)"), l=$(".escolhida"); if (v&&l&&fase) colocar(l,v);
});
acoes.niveis();
