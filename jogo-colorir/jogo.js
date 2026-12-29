"use strict";
const CHAVE = "colorir-v1", tela = document.getElementById("tela"), $ = s => tela.querySelector(s);
const PALETA = [["Vermelho","#e53935"],["Laranja","#fb8c00"],["Amarelo","#fdd835"],["Verde-claro","#9ccc65"],["Verde","#2e9e4f"],["Verde-água","#26c6b0"],["Azul-claro","#7fd0f5"],["Azul","#1e73d8"],["Azul-escuro","#283a8f"],["Roxo","#8e44c9"],["Lilás","#cda4f0"],["Rosa-claro","#f9b4d8"],["Rosa","#ec4899"],["Marrom","#8d5a3b"],["Bege","#f0c9a0"],["Cinza","#9aa5b1"],["Preto","#3a3f47"],["Branco (apagar)","#ffffff"]];
const tema = TEMAS[new URLSearchParams(location.search).get("tema")] || TEMAS.dinos;
document.title = tema.titulo;
let obras = {}; try { obras = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch {}
let id = null, cor = PALETA[0][1], passos = [];
const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(obras)); } catch {} };
let ctx; function nota(f) { try { ctx ||= new AudioContext(); ctx.resume(); f.forEach((h,i)=>{ const o=ctx.createOscillator(), g=ctx.createGain(), t=ctx.currentTime+i*.08; o.type="triangle"; o.frequency.value=h; g.gain.setValueAtTime(.09,t); g.gain.exponentialRampToValueAtTime(.001,t+.16); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t+.16); }); } catch {} }

const svg = nome => `<svg viewBox="0 0 800 600" role="img" aria-label="${tema.desenhos[nome][0]}" data-id="${nome}">${tema.desenhos[nome][1]}</svg>`;
function pintar(el, nome) { const o = obras[nome] || {}; el.querySelectorAll(".r").forEach((r,i) => { r.dataset.i = i; r.style.fill = o[i] || ""; }); }

const telas = {
  escolher() {
    id = null; tela.innerHTML = `<div class="escolha"><div class="topo"><button class="botao" data-a="hub">← Voltar</button><h1>${tema.titulo}</h1></div><div class="grade">${Object.entries(tema.desenhos).map(([n,[t]])=>`<button class="quadro" data-a="abrir" data-v="${n}">${svg(n)}${t}</button>`).join("")}</div></div>`;
    tela.querySelectorAll("svg").forEach(s => pintar(s, s.dataset.id));
  },
  atelie() {
    tela.innerHTML = `<div class="atelie"><div class="barra"><button class="botao" data-a="escolher">← Voltar</button><button class="botao" data-a="desfazer">↩ Desfazer</button><button class="botao" data-a="limpar">Limpar</button><button class="botao principal fim" data-a="pronto">Pronto!</button></div><div class="folha">${svg(id)}</div><div class="cores">${PALETA.map(([n,c])=>`<button style="--c:${c}" data-cor="${c}" aria-label="${n}" aria-pressed="${c===cor}"></button>`).join("")}</div></div>`;
    pintar($("svg"), id);
  },
  pronto() {
    tela.innerHTML = `<div class="pronto"><h2>Que lindo!</h2><div class="moldura">${svg(id)}</div><div class="fila"><button class="botao" data-a="continuar">Continuar pintando</button><button class="botao principal" data-a="escolher">Colorir outro</button></div></div>`;
    pintar($("svg"), id); nota([523,659,784,1047]);
    if (!matchMedia("(prefers-reduced-motion:reduce)").matches) for (let i=0;i<36;i++) { const c=document.createElement("i"); c.className="confete"; c.style.cssText=`left:${Math.random()*100}%;background:${PALETA[i%13][1]}`; $(".pronto").append(c); c.animate([{},{transform:`translate(${(Math.random()-.5)*160}px,110vh) rotate(${Math.random()*900}deg)`}],{duration:1600+Math.random()*1400,easing:"ease-in"}).onfinish=()=>c.remove(); }
  }
};
function por(i, c) { const o = obras[id] ||= {}; if (c === "#ffffff" || !c) delete o[i]; else o[i] = c; $(`.r[data-i="${i}"]`).style.fill = o[i] || ""; }

const acoes = {
  hub: () => location.href = "../jogos.html", escolher: () => telas.escolher(), continuar: () => telas.atelie(), pronto: () => telas.pronto(),
  abrir(b) { id = b.dataset.v; passos = []; telas.atelie(); },
  desfazer() { const p = passos.pop(); if (!p) return; for (const [i,c] of p) por(i,c); salvar(); },
  limpar(b) {
    if (!Object.keys(obras[id] || {}).length) return;
    if (!b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = "Limpar tudo?"; setTimeout(()=>{ delete b.dataset.certeza; b.textContent = "Limpar"; },3000); return; }
    passos.push(Object.entries(obras[id])); obras[id] = {}; salvar(); pintar($("svg"), id); delete b.dataset.certeza; b.textContent = "Limpar";
  }
};
tela.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b) acoes[b.dataset.a](b); });
// O navegador só dá "click" ao primeiro dedo; o segundo aciona o botão ao levantar.
let segundo = null;
tela.addEventListener("pointerdown", e => { if (!e.isPrimary) segundo = e.target.closest("[data-a]"); });
tela.addEventListener("pointerup", e => { if (e.isPrimary || !segundo) return; const b = e.target.closest("[data-a]"); if (b === segundo) acoes[b.dataset.a](b); segundo = null; });
// pointerdown: cada dedo pinta na hora, mesmo com outro na tela.
tela.addEventListener("pointerdown", e => {
  const c = e.target.closest("[data-cor]"), r = e.target.closest(".folha .r");
  if (c) { cor = c.dataset.cor; tela.querySelectorAll("[data-cor]").forEach(x => x.setAttribute("aria-pressed", x === c)); return; }
  if (!r) return; e.preventDefault();
  const i = r.dataset.i, antes = obras[id]?.[i] || ""; if (antes === (cor === "#ffffff" ? "" : cor)) return;
  passos.push([[i, antes]]); por(i, cor); salvar(); nota([440 + 40 * PALETA.findIndex(p => p[1] === cor)]);
});
// Teclado: escolher a cor com Enter ou espaço.
tela.addEventListener("keydown", e => { const c = e.target.closest("[data-cor]"); if (c && (e.key === "Enter" || e.key === " ")) { cor = c.dataset.cor; tela.querySelectorAll("[data-cor]").forEach(x => x.setAttribute("aria-pressed", x === c)); } });
tela.addEventListener("contextmenu", e => { if (id) e.preventDefault(); });
telas.escolher();
