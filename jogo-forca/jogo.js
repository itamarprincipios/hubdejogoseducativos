"use strict";
const POR_PARTIDA = 6, META = 4;   // palavras por partida e quantas acertar para passar de nível
const CORES = ["#ffd23f","#ff9f8a","#8fd3f4","#9be3a8","#f7b2d9","#ffc078"], LETRAS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const tela = document.getElementById("tela"), $ = s => tela.querySelector(s);
const sorteio = l => { l=[...l]; for (let i=l.length-1;i>0;i--) { const j=Math.random()*(i+1)|0; [l[i],l[j]]=[l[j],l[i]]; } return l; };
let ctx;
function nota(freqs, dur=.14) { try { ctx ||= new AudioContext(); ctx.resume(); freqs.forEach((f,i) => { const o=ctx.createOscillator(), g=ctx.createGain(), t=ctx.currentTime+i*.08; o.type="triangle"; o.frequency.value=f; g.gain.setValueAtTime(.12,t); g.gain.exponentialRampToValueAtTime(.001,t+dur); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t+dur); }); } catch {} }
let tRecado; function recado(t) { const r=document.getElementById("recado"); r.textContent=t; r.classList.add("ver"); clearTimeout(tRecado); tRecado=setTimeout(()=>r.classList.remove("ver"),2600); }
// "Ã" vale "A" e "Ç" vale "C".
const simples = l => l.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase();
const ehLetra = l => /[A-Z]/.test(simples(l));

/* ---------- partida ---------- */
let memoria={}; try { memoria=JSON.parse(localStorage.getItem(CHAVE+"-memoria"))||{}; } catch {}   // por nível: { errou:[palavras], viu:[palavras] }
function escolher(n) {
  const m=memoria[n]||{errou:[],viu:[]}, l=NIVEIS[n].itens;
  // Até 2 que ele errou voltam; o resto começa pelas que ainda não viu.
  const volta=sorteio(l.filter(i=>m.errou.includes(i.palavra))).slice(0,2), resto=sorteio(l.filter(i=>!volta.includes(i))).sort((a,b)=>m.viu.indexOf(a.palavra)-m.viu.indexOf(b.palavra));
  return sorteio([...volta,...resto].slice(0,POR_PARTIDA));
}
let jogo=null;
function comecar(n) { jogo={ n, lista:escolher(n), k:0, pontos:0, seguidas:0, feitas:[], presente:true }; novaPalavra(); }
function novaPalavra() { const g=jogo, item=g.lista[g.k]; Object.assign(g,{ item, letras:[...item.palavra], ditas:new Set(), abertas:new Set(), vidas:NIVEIS[g.n].vidas, erros:0, dica:g.n<3, usouDica:false, palpite:null, acabou:false, ouro:g.k===POR_PARTIDA-1 }); g.letras.forEach((l,i)=>{ if (!ehLetra(l)) g.abertas.add(i); }); montar(); }
const escondidas = () => jogo.letras.map((_,i)=>i).filter(i=>!jogo.abertas.has(i));
function montar() {
  const g=jogo, maior=Math.max(...g.item.palavra.split(/ |(?<=-)/).map(p=>p.length));
  tela.innerHTML=`<div class="forca ${g.ouro?"dourada":""}" style="--maior:${maior}"><div class="placar"><button class="botao" data-a="sair">Sair</button><span class="quem">Nível ${g.n}</span><span id="seq"></span><span class="passos" role="img" aria-label="Palavra ${g.k+1} de ${POR_PARTIDA}">${g.lista.map((_,i)=>`<i class="${i<g.k?(g.feitas[i].ok?"certa":"errada"):i===POR_PARTIDA-1?"ouro":""} ${i===g.k?"agora":""}"></i>`).join("")}</span><b id="pontos" aria-label="Pontos">${g.pontos}</b></div>
    <div class="meio"><div class="cena"><div class="balao"></div><div class="torre"><span class="bichinho">${jogador.icone||"🐵"}</span>${CORES.concat(CORES).slice(0,g.vidas).map(c=>`<i style="--c:${c}"></i>`).join("")}</div><div class="agua"></div></div>
    <div class="lado"><div class="dica"></div><div class="palavra"></div><div class="ajudas"></div></div></div><div class="teclas"></div></div>`;
  if (g.ouro) { $(".balao").textContent="⭐ Palavra dourada: vale o dobro!"; nota([523,659,784,1047],.2); }
  mostrar(); teclado(); medir();
}
function mostrar(novas=[]) {
  const g=jogo, faltam=escondidas(), vez=g.palpite?faltam[g.palpite.length]:-1; let i=0;
  $(".dica").innerHTML=`<b>${g.ouro?"⭐ ":""}${g.item.tema}</b>${g.dica?g.item.dica:"Descubra a palavra!"}`;
  $(".palavra").innerHTML=g.item.palavra.split(/ |(?<=-)/).map(p=>{ const h=[...p].map(l=>{ const k=i++; if (!ehLetra(l)) return `<b class="casa traco">${l}</b>`; const chute=g.palpite?.[faltam.indexOf(k)]; return g.abertas.has(k)?`<b class="casa aberta ${novas.includes(k)?"nova":""}">${l}</b>`:`<b class="casa ${chute&&!g.abertas.has(k)?"palpite":""} ${k===vez?"vez":""}">${chute||""}</b>`; }).join(""); if (g.letras[i]===" ") i++; return `<span>${h}</span>`; }).join("");
  $(".palavra").setAttribute("aria-label",g.letras.map((l,k)=>g.abertas.has(k)?l:"vazio").join(" "));
  $(".ajudas").innerHTML=g.palpite?`<button class="botao" data-a="apagar">⌫ Apagar</button><button class="botao" data-a="desistir">Voltar às letras</button>`
    :`${g.dica?"":`<button class="botao" data-a="dica">💡 Dica (−10)</button>`}<button class="botao" data-a="presente" ${g.presente&&faltam.length>1?"":"disabled"}>🎁 Ganhar letra</button><button class="botao" data-a="jaSei" ${faltam.length>1?"":"disabled"}>🙋 Já sei!</button>`;
  $("#seq").textContent=g.seguidas>1?`🔥 ${g.seguidas} seguidas`:"";
}
function teclado() { const g=jogo; $(".teclas").innerHTML=LETRAS.map(l=>{ const dita=!g.palpite&&g.ditas.has(l), boa=dita&&g.letras.some(x=>simples(x)===l); return `<button class="${"AEIOU".includes(l)?"vogal":""} ${dita?(boa?"boa":"ruim"):""}" data-a="letra" data-v="${l}" ${dita?"disabled":""}>${l}</button>`; }).join(""); }
// O tamanho das casas vem da largura e da altura que sobraram, para a palavra inteira caber.
function medir() { const c=$(".palavra"); if (!c) return; const lado=$(".lado"), maior=+$(".forca").style.getPropertyValue("--maior"); let t=Math.min(76,(lado.clientWidth-8)/maior-5); const cabe=()=>lado.scrollHeight<=lado.clientHeight+1; c.style.setProperty("--t",`${t}px`); const alto=matchMedia("(orientation:portrait)").matches; while (t>18 && (alto?c.offsetHeight>innerHeight*.2:!cabe())) c.style.setProperty("--t",`${--t}px`); }
addEventListener("resize",medir);
function tirarBlocos(q) {
  const g=jogo; q=Math.min(q,g.vidas); g.vidas-=q; [...tela.querySelectorAll(".torre i:not(.sai)")].slice(0,q).forEach(b=>{ b.classList.add("sai"); setTimeout(()=>b.remove(),500); });
  $(".balao").textContent=g.vidas>2?"":g.vidas===1?"Cuidado! Só mais um bloco!":g.vidas?"A torre está baixinha!":""; nota([220,175],.18); if (!g.vidas) fim(false);
}
function abrir(is) { is.forEach(i=>jogo.abertas.add(i)); if (!escondidas().length) return fim(true); mostrar(is); teclado(); nota([523,659]); }
function dizer(l) {
  const g=jogo; if (!g||g.acabou) return;
  if (g.palpite) { const f=escondidas(); if (g.palpite.length<f.length) g.palpite.push(l); if (g.palpite.length===f.length) conferir(f); else mostrar(); return; }
  if (g.ditas.has(l)) return; g.ditas.add(l); const is=escondidas().filter(i=>simples(g.letras[i])===l);
  if (is.length) return abrir(is); g.erros++; teclado(); tirarBlocos(1);
}
// "Já sei!": cada letra que ainda faltava vale mais pontos, mas errar o palpite custa dois blocos.
function conferir(f) {
  const g=jogo; if (f.every((i,k)=>simples(g.letras[i])===g.palpite[k])) { g.coragem=f.length; g.palpite=null; return fim(true); }
  g.palpite=null; g.erros++; mostrar(); teclado(); tirarBlocos(2); if (g.vidas) recado("Não é essa. A torre perdeu dois blocos!");
}
function fim(ok) {
  const g=jogo; g.acabou=true; g.palpite=null; let v=0;
  if (ok) { g.seguidas++; v=Math.max(10,20+g.vidas*5+(g.coragem||0)*5+(g.erros?0:10)-(g.usouDica?10:0))+Math.min(g.seguidas-1,5)*2; if (g.ouro) v*=2; g.pontos+=v; } else g.seguidas=0;
  const faltou=escondidas(); g.letras.forEach((_,i)=>g.abertas.add(i)); g.coragem=0; g.dica=true; g.feitas[g.k]={palavra:g.item.palavra,ok}; mostrar();
  if (!ok) { const casas=[...tela.querySelectorAll(".casa")], semEspaco=g.letras.map((l,i)=>l===" "?-1:i).filter(i=>i>=0); faltou.forEach(i=>casas[semEspaco.indexOf(i)].classList.add("faltou")); }
  $(".ajudas").innerHTML=""; $("#pontos").textContent=g.pontos; $(".cena").classList.add(ok?"viva":"tibum"); $(".balao").textContent=ok?"":"Tibum! 💦"; $(".passos").children[g.k].classList.add(ok?"certa":"errada");
  if (ok) { const s=document.createElement("div"); s.className="sobe"; s.textContent=`+${v}`; $(".cena").append(s); nota([523,659,784,1047],.22); }
  const t=$(".teclas"); t.className="fim-palavra"; t.innerHTML=`<span>${ok?(g.erros?"Muito bem!":"Perfeito, sem nenhum erro!"):"Ele caiu na água, mas sabe nadar! Leia a palavra para lembrar depois."}</span><button class="botao principal" data-a="proxima">${g.k===POR_PARTIDA-1?"Ver o resultado":"Próxima palavra"}</button>`; medir();
}
function terminar() {
  const g=jogo, n=g.n, c=g.feitas.filter(f=>f.ok).length, passou=c>=META, ultimo=n===TODOS.at(-1); jogo=null;
  const m=memoria[n]||{errou:[],viu:[]}, ps=g.lista.map(i=>i.palavra), ficam=l=>l.filter(p=>!ps.includes(p));
  memoria[n]={ errou:[...ficam(m.errou),...g.feitas.filter(f=>!f.ok).map(f=>f.palavra)], viu:[...ficam(m.viu),...ps].slice(-(NIVEIS[n].itens.length*.7|0)) }; try { localStorage.setItem(CHAVE+"-memoria",JSON.stringify(memoria)); } catch {}
  const antes=registrar(n,g.pontos,passou), recorde=g.pontos>antes.melhor, abriu=niveis[n].passou&&!ultimo;
  const titulo=passou&&!antes.passou?(ultimo?"Você passou por todos os níveis!":`Nível ${n} completo!`):recorde&&antes.melhor?"Novo recorde!":`Muito bem${jogador.nome?", "+esc(jogador.nome):""}!`;
  const linha=!niveis[n].passou?`Acerte ${META} palavras para passar de nível. Tente de novo!`:recorde?"":`Seu melhor neste nível é ${niveis[n].melhor}.`;
  tela.scrollTop=0; tela.innerHTML=`<div class="pagina centro"><h2>${titulo}</h2><div class="pontao">${g.pontos}</div><p>Você descobriu ${c} de ${POR_PARTIDA} palavras. ${linha}</p><div class="palavras">${g.feitas.map(f=>`<span class="${f.ok?"":"errou"}">${f.ok?"✓":"💦"} ${f.palavra}</span>`).join("")}</div><div class="fila">${abriu?`<button class="botao principal" data-a="nivel" data-v="${n+1}">Ir para o nível ${n+1}</button>`:""}<button class="botao ${abriu?"":"principal"}" data-a="nivel" data-v="${n}">Jogar de novo</button>${botaoRanking()}<button class="botao" data-a="inicio">Níveis</button></div></div>`;
}

/* ---------- telas ---------- */
const acoes = {
  hub(){ location.href="../jogos.html"; }, nivel(v){ if (!aberto(+v)) return recado(avisoFechado()); comecar(+v); }, ranking(){ abrirRanking(); }, aba: mostrarRanking,
  letra: dizer, proxima(){ if (!jogo?.acabou) return; if (++jogo.k<POR_PARTIDA) novaPalavra(); else terminar(); },
  dica(){ jogo.dica=jogo.usouDica=true; mostrar(); medir(); },
  presente(){ const f=escondidas(); if (!jogo.presente||f.length<2) return; jogo.presente=false; const l=simples(jogo.letras[sorteio(f)[0]]); jogo.ditas.add(l); abrir(f.filter(i=>simples(jogo.letras[i])===l)); },
  jaSei(){ jogo.palpite=[]; mostrar(); teclado(); $(".balao").textContent="Complete a palavra!"; }, apagar(){ jogo.palpite.pop(); mostrar(); }, desistir(){ jogo.palpite=null; $(".balao").textContent=""; mostrar(); teclado(); },
  sair(_,b){ if (b.dataset.certeza) return acoes.inicio(); b.dataset.certeza=1; b.textContent="Sair mesmo?"; setTimeout(()=>{ delete b.dataset.certeza; b.textContent="Sair"; },2500); },
  inicio(){ jogo=null; tela.innerHTML=`<div class="pagina inicio"><div><h1>Jogo da Forca</h1><p style="font-size:22px">${saudacao()}Descubra a palavra antes que a torre acabe!</p></div><div class="grade">${pecasDosNiveis(CORES)}</div><div class="fila">${botaoRanking()}<button class="botao" data-a="hub">← Outros jogos</button></div></div>`; }
};
tela.addEventListener("click",e=>{ const b=e.target.closest("[data-a]"); if (b) acoes[b.dataset.a](b.dataset.v,b); });
addEventListener("keydown",e=>{ if (!jogo||e.ctrlKey||e.metaKey||e.altKey) return; const l=simples(e.key); if (/^[A-Z]$/.test(l)) dizer(l); else if (e.key==="Backspace"&&jogo.palpite) acoes.apagar(); });
acoes.inicio();
sincronizar().then(()=>{ if (!jogo && $(".inicio")) acoes.inicio(); }).catch(()=>{});
