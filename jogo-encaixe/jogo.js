"use strict";
// Dois jogos com o mesmo motor de arrastar e encaixar: ?jogo=desenhos e ?jogo=mapa.
const tela = document.getElementById("tela"), recado = document.getElementById("recado"), $ = s => tela.querySelector(s);
const CORES = ["#ffd23f","#ff9f8a","#8fd3f4","#9be3a8","#f7b2d9","#ffc078","#cdb4f0"];
const ler = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } };
const aluno = ler("quem-v1", null), CHAVE = "encaixe-v1" + (aluno?.tipo === "aluno" ? "-" + (aluno.id ?? aluno.nome) : "");
const feito = ler(CHAVE, {}), concluir = k => { feito[k] = 1; try { localStorage.setItem(CHAVE, JSON.stringify(feito)); } catch {} };
const misturar = l => { l = [...l]; for (let i = l.length; i-- > 1;) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
let ctx; function nota(f) { try { ctx ||= new AudioContext(); ctx.resume(); f.forEach((h,i)=>{ const o=ctx.createOscillator(), g=ctx.createGain(), t=ctx.currentTime+i*.09; o.type="triangle"; o.frequency.value=h; g.gain.setValueAtTime(.09,t); g.gain.exponentialRampToValueAtTime(.001,t+.17); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t+.18); }); } catch {} }
let relogio; function avisar(t, ms = 2600) { recado.textContent = t; recado.classList.add("ver"); clearTimeout(relogio); relogio = setTimeout(() => recado.classList.remove("ver"), ms); }

/* ---------- quebra-cabeça dos desenhos ---------- */
const ceu="#aee3fb", chao="#a5d66f", sol="#fdd835", nuvem="#ffffff", rep=(n,c)=>Array(n).fill(c);
const TINTAS = {
  pescocudo:[ceu,chao,sol,nuvem,"#a9714b","#2e9e4f","#3d9c86","#3d9c86","#4fc3a1","#d7f3c8","#4fc3a1","#4fc3a1",...rep(5,"#fb8c00")],
  tirano:[ceu,"#f0c9a0","#9a7b6b","#e53935",sol,nuvem,"#6cbf4b","#fb8c00","#4d9a35","#4d9a35","#6cbf4b","#f6eeb0","#58a83c","#6cbf4b","#6cbf4b","#6cbf4b","#6cbf4b",...rep(3,"#2e7d32")],
  triceratops:[ceu,chao,sol,nuvem,"#5b8fe0","#3f6fbd","#3f6fbd","#5b8fe0","#cfe2ff","#5b8fe0","#5b8fe0",...rep(3,"#283a8f"),"#fb8c00","#fdd835","#fff3d6","#fff3d6","#5b8fe0","#fff3d6","#f9b4d8"],
  estegossauro:[ceu,chao,sol,nuvem,"#e53935","#fb8c00","#e53935","#fb8c00","#e53935","#fb8c00","#fff3d6","#fff3d6","#7d4fb3","#7d4fb3","#a478d8","#eadcf9","#a478d8","#a478d8",...rep(5,"#fdd835")],
  flor:[ceu,chao,sol,nuvem,"#2e9e4f","#5cb85c","#5cb85c",...rep(8,"#ec4899"),"#fdd835","#fdd835","#eaf7ff","#eaf7ff",...rep(5,"#8e44c9"),"#fdd835",...rep(5,"#fb8c00"),"#fdd835"],
  borboleta:[ceu,chao,sol,nuvem,"#ec4899","#ec4899","#8e44c9","#8e44c9","#fdd835","#fdd835","#7fd0f5","#7fd0f5","#f9b4d8","#f9b4d8","#fb8c00","#fb8c00","#e53935","#e53935","#8d5a3b","#f0c9a0"],
  vaso:["#fde8c8","#c98f5e","#aee3fb",sol,chao,"#2e9e4f","#2e9e4f",...rep(7,"#e53935"),"#fdd835","#f9b4d8","#ec4899",...rep(5,"#8e44c9"),"#fb8c00","#1e73d8","#7fd0f5","#fdd835","#e53935","#4a4f57","#3a3f47","#3a3f47"],
  praia:[ceu,sol,nuvem,"#1e73d8","#7fd0f5","#f6dca0","#e53935","#ffffff","#fdd835","#8d5a3b","#e53935","#fdd835","#e53935","#fdd835","#1e73d8","#fdd835","#e53935","#e0a45e","#f9b4d8","#f9b4d8","#8d5a3b","#fff3d6","#e53935","#fb8c00"]
};
const DESENHOS = Object.assign({}, ...Object.values(TEMAS).map(t => t.desenhos)), pinturas = ler("colorir-v1", {});
// A pintura que a criança fez no jogo de colorir entra por cima das cores prontas.
const arte = n => { let i = -1; return `<clipPath id="quadro"><rect width="800" height="600"/></clipPath><g clip-path="url(#quadro)">` + DESENHOS[n][1].replace(/class="r"/g, m => { i++; return `${m} style="fill:${pinturas[n]?.[i] || TINTAS[n][i]}"`; }) + "</g>"; };
const TAMANHOS = { 6:[3,2], 12:[4,3], 24:[6,4] }, anterior = { 12:6, 24:12 };
let tamanho = 6; const aberto = n => !anterior[n] || feito["p" + anterior[n]];

function pecasDoDesenho(nome, n) {
  const [C,L] = TAMANHOS[n], w = 800/C, h = 600/L, m = .24*Math.max(w,h), sinal = () => Math.random() < .5 ? 1 : -1;
  const PONTOS = [[0,0],[.13,0],[.25,0],[.38,0],[.44,0],[.42,.1],[.37,.14],[.30,.26],[.70,.26],[.63,.14],[.58,.1],[.56,0],[.62,0],[.75,0],[.87,0],[1,0]];
  const borda = (x,y,dx,dy,s) => PONTOS.map(([a,b]) => dx ? [x+a*dx, y+b*s*dx] : [x+b*s*dy, y+a*dy]);
  const H = Array.from({length:L+1},(_,j)=>Array.from({length:C},(_,i)=>borda(i*w,j*h,w,0,j%L?sinal():0)));
  const V = Array.from({length:L},(_,j)=>Array.from({length:C+1},(_,i)=>borda(i*w,j*h,0,h,i%C?sinal():0)));
  const lista = [];
  for (let j=0;j<L;j++) for (let i=0;i<C;i++) {
    const lados = [H[j][i], V[j][i+1], [...H[j+1][i]].reverse(), [...V[j][i]].reverse()], f = p => p.map(v=>v.toFixed(1)).join(" ");
    const d = `M${f(lados[0][0])}C` + lados.map(l => l.slice(1).map(f).join(" ")).join(" ") + "Z", id = "c" + (j*C+i);
    lista.push({ id, d, caixa:[i*w-m, j*h-m, w+2*m, h+2*m], folga:Math.min(w,h)*.42, svg:`<use href="#arte" clip-path="url(#${id})"/><path class="corte" d="${d}"/>` });
  }
  return { titulo:DESENHOS[nome][0], vista:[-6,-6,812,612], pecas:lista,
    defs:`<g id="arte">${arte(nome)}</g>` + lista.map(p=>`<clipPath id="${p.id}"><path d="${p.d}"/></clipPath>`).join(""),
    fundo:`<rect width="800" height="600" fill="#fffaf0" stroke="#17324d" stroke-width="4"/><use href="#arte" opacity=".16"/>` + lista.map(p=>`<path class="guia" d="${p.d}"/>`).join(""),
    fim() {
      concluir("p" + n); const mais = { 6:12, 12:24 }[n];
      pronto("Muito bem!", `<svg viewBox="0 0 800 600">${arte(nome)}</svg>`, "", `<button class="botao" data-a="escolher">Montar outro</button>${mais ? `<button class="botao principal" data-a="montar" data-v="${nome}" data-n="${mais}">Agora com ${mais} peças</button>` : ""}`);
    } };
}

/* ---------- mapa do Brasil ---------- */
const REGIOES = { 1:"Norte", 2:"Nordeste", 5:"Centro-Oeste", 3:"Sudeste", 4:"Sul" };
const daRegiao = r => r === "br" ? ESTADOS : ESTADOS.filter(e => e.regiao == r);
// Vizinhos dividem pontos do contorno: cada estado recebe uma cor que nenhum vizinho usa.
const pontos = new Map(ESTADOS.map(e => [e, new Set(e.d.match(/[\d.]+ [\d.]+/g))])), cores = new Map();
ESTADOS.forEach((e, i) => { const usadas = ESTADOS.filter(v => cores.has(v) && [...pontos.get(e)].filter(x => pontos.get(v).has(x)).length > 1).map(v => cores.get(v)); cores.set(e, [...CORES.keys()].map(k => CORES[(k + i) % 7]).find(c => !usadas.includes(c))); });
const corDe = e => cores.get(e), brasilAberto = () => Object.keys(REGIOES).every(r => feito["m" + r]);
const moldura = (l, f = .04) => { const x=Math.min(...l.map(e=>e.caixa[0])), y=Math.min(...l.map(e=>e.caixa[1])), X=Math.max(...l.map(e=>e.caixa[0]+e.caixa[2])), Y=Math.max(...l.map(e=>e.caixa[1]+e.caixa[3])), m=Math.max(X-x,Y-y)*f; return [x-m,y-m,X-x+2*m,Y-y+2*m]; };
const estado = (e, base) => { const t = Math.min(base, e.caixa[2]*.42, e.caixa[3]*.6); return `<g data-uf="${e.id}"><path class="estado" d="${e.d}" fill="${corDe(e)}"/>${t > base*.5 ? `<text class="sigla" x="${e.meio[0]}" y="${e.meio[1]}" font-size="${t.toFixed(1)}">${e.id}</text>` : ""}</g>`; };
const frase = e => e.id === "DF" ? "Distrito Federal: Brasília, a capital do Brasil" : `${e.nome}: a capital é ${e.capital}`;
function pecasDoMapa(r) {
  const l = daRegiao(r), v = moldura(l), base = Math.max(v[2],v[3]) / 21, nome = r === "br" ? "Mapa do Brasil" : "Região " + REGIOES[r];
  const mapa = `<svg viewBox="${v.join(" ")}">${l.map(e=>estado(e,base)).join("")}</svg>`;
  return { titulo:nome, vista:v, defs:"", fundo:l.map(e=>`<path class="vaga" id="v-${e.id}" d="${e.d}"/>`).join(""),
    pecas:l.map(e => ({ id:e.id, nome:e.nome, caixa:e.caixa, folga:Math.min(e.caixa[2],e.caixa[3])*.35, svg:`<path class="estado" d="${e.d}" fill="${corDe(e)}"/>`, posto:estado(e,base), certo:frase(e) })),
    fim() {
      const abriuAntes = brasilAberto(); concluir("m" + r);
      const prox = r === "br" ? null : !abriuAntes && brasilAberto() ? "br" : Object.keys(REGIOES).find(k => !feito["m"+k]);
      pronto(r === "br" ? "Você montou o Brasil inteiro!" : `${nome} completa!`, mapa,
        `<ul class="capitais ${l.length > 9 ? "muitos" : ""}">${[...l].sort((a,b)=>a.nome.localeCompare(b.nome)).map(e=>`<li><b>${e.nome}</b>: ${e.capital}</li>`).join("")}</ul>`,
        `<button class="botao" data-a="escolher">Escolher região</button>${BOTAO_QUIZ}${prox ? `<button class="botao principal" data-a="montar" data-v="${prox}">${prox === "br" ? "Montar o Brasil inteiro" : "Ir para o " + REGIOES[prox]}</button>` : ""}`);
    } };
}

/* ---------- telas ---------- */
const MAPA = new URLSearchParams(location.search).get("jogo") === "mapa";
document.title = MAPA ? "Mapa do Brasil" : "Quebra-cabeça";
let jogo = null;
// O quiz dos estados e capitais é o "Brasil" da Viagem pelo Mapa, com os mesmos pontos e ranking.
const BOTAO_QUIZ = `<button class="botao quiz" data-a="quiz">❓ Quiz dos estados e capitais</button>`;
function escolher() {
  soltarTudo(); jogo = null;
  const topo = `<div class="topo"><button class="botao" data-a="hub">← Voltar</button><h1>${document.title}</h1>`;
  if (!MAPA) {
    tela.innerHTML = `<div class="escolha">${topo}<div class="tamanhos">${[6,12,24].map(n=>`<button class="botao ${aberto(n)?"":"fechado"}" data-a="tamanho" data-n="${n}" aria-pressed="${n===tamanho}">${aberto(n)?"":"🔒 "}${n} peças</button>`).join("")}</div></div><div class="grade" style="--n:4">${Object.keys(DESENHOS).map(n=>`<button class="quadro" data-a="montar" data-v="${n}"><svg viewBox="0 0 800 600">${arte(n)}</svg>${DESENHOS[n][0]}</button>`).join("")}</div></div>`;
    return;
  }
  const ok = brasilAberto();
  tela.innerHTML = `<div class="escolha">${topo}${BOTAO_QUIZ}</div><div class="grade" style="--n:3">${[...["1","2","5","3","4"],"br"].map(r => { const l = daRegiao(r), trava = r === "br" && !ok;
    return `<button class="quadro ${trava?"fechado":""}" data-a="montar" data-v="${r}">${feito["m"+r]?'<span class="feito">✓</span>':""}<svg viewBox="${moldura(l).join(" ")}">${l.map(e=>`<path class="estado" d="${e.d}" fill="${corDe(e)}"/>`).join("")}</svg>${trava?"🔒 ":""}${r==="br"?"Brasil inteiro":REGIOES[r]}<small>${trava ? "Complete as 5 regiões para abrir" : l.length + " peças"}</small></button>`; }).join("")}</div></div>`;
}
function montar(v, n) {
  if (MAPA && v === "br" && !brasilAberto()) return avisar("Complete as 5 regiões primeiro");
  if (n) tamanho = n;
  jogo = { ...(MAPA ? pecasDoMapa(v) : pecasDoDesenho(v, tamanho)), postas:0, fichas:[], erros:{} }; jogo.monte = misturar(jogo.pecas);
  tela.innerHTML = `<div class="mesa"><div class="barra"><button class="botao" data-a="escolher">← Voltar</button><b>${jogo.titulo}</b><span id="conta"></span></div><div class="folha"><svg id="base" viewBox="${jogo.vista.join(" ")}"><defs>${jogo.defs}</defs>${jogo.fundo}<g id="postas"></g></svg></div><div class="bandeja"></div></div>`;
  for (let i=0;i<6;i++) { const p = jogo.monte.pop(); if (p) repor(p); } contar();
}
const miniatura = p => `<svg viewBox="${p.caixa.join(" ")}">${p.svg}</svg>`;
function repor(p, no) { const f = document.createElement("div"); f.className = "ficha"; f.dataset.peca = p.id; f.innerHTML = miniatura(p) + (p.nome ? `<span>${p.nome}</span>` : ""); no ? no.replaceWith(f) : $(".bandeja").append(f); }
const contar = () => $("#conta").textContent = `${jogo.postas} de ${jogo.pecas.length}`;

/* ---------- arrastar: cada dedo leva a sua peça ---------- */
const dedos = new Map();
const mover = (a, x, y) => { a.x = x; a.y = y - a.sobe; a.el.style.transform = `translate(${a.x - a.w/2}px,${a.y - a.h/2}px)`; };
tela.addEventListener("pointerdown", e => {
  const f = e.target.closest(".ficha"); if (!f || !jogo || f.classList.contains("pega") || dedos.has(e.pointerId)) return;
  e.preventDefault(); try { e.target.releasePointerCapture(e.pointerId); } catch {}
  const p = jogo.pecas.find(q => q.id === f.dataset.peca), z = $("#base").getScreenCTM().a, w = p.caixa[2]*z, h = p.caixa[3]*z;
  const molde = document.createElement("div"); molde.innerHTML = miniatura(p); const el = molde.firstChild;
  el.classList.add("voando"); el.style.width = w + "px"; el.style.height = h + "px"; tela.append(el); f.classList.add("pega");
  const a = { p, f, el, w, h, sobe:e.pointerType === "touch" && h < 110 ? 34 : 0 }; dedos.set(e.pointerId, a); mover(a, e.clientX, e.clientY);
});
addEventListener("pointermove", e => { const a = dedos.get(e.pointerId); if (a) mover(a, e.clientX, e.clientY); });
addEventListener("pointerup", e => soltar(e, true));
addEventListener("pointercancel", e => soltar(e, false));
function soltar(e, valeu) {
  const a = dedos.get(e.pointerId); if (!a) return; dedos.delete(e.pointerId);
  if (valeu) mover(a, e.clientX, e.clientY);
  const { p, f, el } = a, c = $("#base").getScreenCTM(), alvo = { x:(p.caixa[0]+p.caixa[2]/2)*c.a+c.e, y:(p.caixa[1]+p.caixa[3]/2)*c.d+c.f };
  if (valeu && Math.hypot(a.x-alvo.x, a.y-alvo.y) <= Math.max(34, p.folga*c.a)) {
    el.remove(); $("#postas").insertAdjacentHTML("beforeend", p.posto || p.svg); jogo.postas++; contar();
    document.getElementById("v-" + p.id)?.classList.remove("dica");
    // o DF fica dentro de Goiás: sempre por cima
    const df = $('#postas [data-uf="DF"]'); if (df) df.parentNode.append(df);
    nota([523,784]); if (p.certo) avisar(p.certo, 3200);
    const nova = jogo.monte.pop(); nova ? repor(nova, f) : f.remove();
    if (jogo.postas === jogo.pecas.length) { const j = jogo; setTimeout(() => { if (jogo === j) j.fim(); }, p.certo ? 1800 : 700); }
    return;
  }
  const r = f.getBoundingClientRect(), noQuadro = valeu && !(a.x > r.left && a.x < r.right && a.y > r.top && a.y < r.bottom);
  const volta = el.animate([{ transform:el.style.transform },{ transform:`translate(${r.x+r.width/2-a.w/2}px,${r.y+r.height/2-a.h/2}px) scale(.6)` }],{ duration:220, easing:"ease-out" });
  volta.onfinish = volta.oncancel = () => { el.remove(); f.classList.remove("pega"); };
  if (noQuadro) { nota([220]); if ((jogo.erros[p.id] = (jogo.erros[p.id] || 0) + 1) >= 2) { const v = document.getElementById("v-" + p.id); if (v) { v.classList.remove("dica"); void v.getBoundingClientRect(); v.classList.add("dica"); } } }
}
function soltarTudo() { dedos.forEach(a => a.el.remove()); dedos.clear(); }

function pronto(titulo, figura, extra, botoes) {
  soltarTudo(); jogo = null; recado.classList.remove("ver");
  tela.innerHTML = `<div class="pronto"><h2>${titulo}</h2><div class="fim"><div class="moldura">${figura}</div>${extra}</div><div class="fila">${botoes}</div></div>`;
  nota([523,659,784,1047]);
  if (!matchMedia("(prefers-reduced-motion:reduce)").matches) for (let i=0;i<36;i++) { const c=document.createElement("i"); c.className="confete"; c.style.cssText=`left:${Math.random()*100}%;background:${CORES[i%7]}`; $(".pronto").append(c); c.animate([{},{transform:`translate(${(Math.random()-.5)*160}px,110vh) rotate(${Math.random()*900}deg)`}],{duration:1600+Math.random()*1400,easing:"ease-in"}).onfinish=()=>c.remove(); }
}

const acoes = {
  hub: () => location.href = "../jogos.html", quiz: () => location.href = "../jogo-geografia/?lugar=brasil", escolher,
  montar: b => montar(b.dataset.v, +b.dataset.n || 0),
  tamanho(b) { const n = +b.dataset.n; if (!aberto(n)) return avisar(`Monte um de ${anterior[n]} peças para abrir`); tamanho = n; escolher(); }
};
tela.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b) acoes[b.dataset.a](b); });
// O navegador só dá "click" ao primeiro dedo; o segundo aciona o botão ao levantar.
let segundo = null;
tela.addEventListener("pointerdown", e => { if (!e.isPrimary) segundo = e.target.closest("[data-a]"); });
tela.addEventListener("pointerup", e => { if (e.isPrimary || !segundo) return; const b = e.target.closest("[data-a]"); if (b === segundo) acoes[b.dataset.a](b); segundo = null; });
// Tocar num estado já colocado repete o nome e a capital.
tela.addEventListener("pointerdown", e => { const g = e.target.closest("[data-uf]"); if (g) avisar(frase(ESTADOS.find(x => x.id === g.dataset.uf)), 3200); });
tela.addEventListener("contextmenu", e => e.preventDefault());
escolher();
