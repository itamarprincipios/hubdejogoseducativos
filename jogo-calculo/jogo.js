"use strict";
const DURACAO = 120, PASSOS = 4, META = 10;
const CORES = ["#ffd23f","#ff9f8a","#8fd3f4","#9be3a8","#f7b2d9","#ffc078"];
const tela = document.getElementById("tela"), $ = s => tela.querySelector(s);
const relogio = t => { const s=Math.ceil(Math.max(0,t)); return `${s/60|0}:${String(s%60).padStart(2,"0")}`; };
const calmo = () => matchMedia("(prefers-reduced-motion:reduce)").matches;

// Só as contas misturadas passam de nível e valem no ranking. Um tipo só é treino, com recorde guardado neste aparelho.
const CHAVE_TREINO = CHAVE + "-treino"; let recordes = {}; try { recordes = JSON.parse(localStorage.getItem(CHAVE_TREINO)) || {}; localStorage.removeItem("prototipo-calculo-v1"); } catch {}
let ctx;
function nota(freqs, dur=.12) { try { ctx ||= new AudioContext(); ctx.resume(); freqs.forEach((f,i) => { const o=ctx.createOscillator(), g=ctx.createGain(), t=ctx.currentTime+i*.07; o.type="triangle"; o.frequency.value=f; g.gain.setValueAtTime(.12,t); g.gain.exponentialRampToValueAtTime(.001,t+dur); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t+dur); }); } catch {} }

/* ---------- um jogador: campo onde a conta cai + teclado ---------- */
const TECLAS = ["1","2","3","4","5","6","7","8","9","⌫","0","✔"];
class Lado {
  constructor(cor, aoResponder) {
    Object.assign(this, { cor, aoResponder, entrada:"", trava:0, acertos:0 });
    const el=this.el=document.createElement("section"); el.className=`lado ${cor}`;
    el.innerHTML=`<div class="dentro"><div class="campo"><div class="muro"></div></div><div class="painel"><div class="info"></div><div class="visor"></div><div class="teclas">${TECLAS.map(t=>`<button data-t="${t}" class="${t==="✔"?"ok":t==="⌫"?"apaga":""}" aria-label="${t==="✔"?"Responder":t==="⌫"?"Apagar":t}">${t}</button>`).join("")}</div></div></div><div class="fala" role="status"></div>`;
    this.campo=el.querySelector(".campo"); this.visor=el.querySelector(".visor"); this.fala=el.querySelector(".fala"); this.info=el.querySelector(".info");
    // pointerdown em cada tecla: dois alunos podem tocar ao mesmo tempo.
    el.querySelector(".teclas").addEventListener("pointerdown", e => { const b=e.target.closest("button"); if(!b) return; e.preventDefault(); this.tecla(b.dataset.t); });
  }
  tecla(t) {
    const b=this.el.querySelector(`[data-t="${t}"]`); b.classList.add("aperta"); setTimeout(()=>b.classList.remove("aperta"),110);
    if (this.trava>0 || !jogo || jogo.acabou || jogo.pausa>0) return;
    if (t==="✔") { if (this.entrada) { const n=Number(this.entrada); this.limpar(); this.aoResponder(this,n); } return; }
    this.entrada = t==="⌫" ? this.entrada.slice(0,-1) : (this.entrada+t).slice(0,4); this.visor.textContent=this.entrada;
  }
  limpar() { this.entrada=""; this.visor.textContent=""; }
  errar(n, segundos) { this.trava=segundos; this.visor.textContent=n; this.el.classList.add("travado"); nota([220,165],.18); }
  passo(dt) { if (this.trava>0 && (this.trava-=dt)<=0) { this.el.classList.remove("travado"); this.limpar(); } }
  criar(conta, cor) { const b={...conta,p:0,idade:0,el:document.createElement("div")}; b.el.className="bloco"; b.el.style.setProperty("--c",cor); b.el.textContent=conta.texto; this.campo.append(b.el); return b; }
  posicionar(b, fx) { const c=this.campo; b.el.style.transform=`translate(${Math.max(0,c.clientWidth-b.el.offsetWidth)*fx}px,${c.clientHeight*b.p-b.el.offsetHeight}px)`; }
  sobe(txt, b) { const s=document.createElement("div"); s.className="sobe"; s.textContent=txt; s.style.left="50%"; s.style.translate="-50%"; s.style.top=`${Math.max(4,this.campo.clientHeight*b.p-60)}px`; this.campo.append(s); setTimeout(()=>s.remove(),900); if(!calmo()) s.animate([{opacity:1},{opacity:1,offset:.6},{translate:"-50% -50px",opacity:0}],900); }
  cacos(b) { if(calmo()) return; for(let i=0;i<10;i++){ const d=document.createElement("i"), y=Math.max(0,this.campo.clientHeight*b.p-30); d.className="caco"; d.style.cssText=`left:${this.campo.clientWidth*(.2+.6*Math.random())}px;top:${y}px;background:${CORES[i%6]}`; this.campo.append(d); d.animate([{},{translate:`${(Math.random()-.5)*200}px ${60+Math.random()*120}px`,rotate:"300deg",opacity:0}],700); setTimeout(()=>d.remove(),700); } }
  tijolo(cor) { const i=document.createElement("i"); i.style.background=cor; this.campo.querySelector(".muro").append(i); }
}

/* ---------- sozinho ---------- */
class Solo {
  constructor(nivel, op) {
    Object.assign(this, { nivel, op, n:NIVEIS[nivel], tempo:DURACAO, pausa:0, pontos:0, acertos:0, sequencia:0, blocos:[], saiu:0, espera:99, tempos:[], treino:[], erradas:new Map(), ultimas:[], acabou:false });
    tela.innerHTML=`<div class="jogo solo"><div class="placar"><span class="quem">${jogador.icone} ${esc(jogador.nome)} Nível ${nivel}${op?`, treino de ${NOMES_OP[op].toLowerCase()}`:""}</span><span id="seq"></span><span id="relogio">2:00</span><b id="pontos" aria-label="Pontos">0</b><button data-a="sair">Sair</button></div><div class="tempo"><i></i></div></div>`;
    this.lado=new Lado("azul",(l,n)=>this.responder(n)); $(".jogo").append(this.lado.el); this.lado.info.textContent="Digite o resultado e toque no ✔";
  }
  get lados() { return [this.lado]; }
  soltar() {
    const i=this.treino.findIndex(t=>t.em<=this.saiu), usada=c=>this.blocos.some(b=>b.resposta===c.resposta);
    let c; if (i>=0 && !usada(this.treino[i])) c=this.treino.splice(i,1)[0];
    else c=novaConta(this.nivel,this.op,1-this.tempo/DURACAO,c=>usada(c)||this.ultimas.includes(c.texto));
    // Duas contas com o mesmo resultado na tela confundiriam qual foi respondida.
    if (usada(c)) return;
    this.saiu++; this.espera=0; this.ultimas=[...this.ultimas,c.texto].slice(-6);
    const b=this.lado.criar({texto:c.texto,resposta:c.resposta},CORES[this.saiu%6]); b.fx=Math.random(); this.blocos.push(b); this.lado.posicionar(b,b.fx);
  }
  tirar(b) { b.el.remove(); this.blocos=this.blocos.filter(x=>x!==b); }
  mostrar() { $("#pontos").textContent=this.pontos; $("#seq").textContent=this.sequencia>1?`🔥 ${this.sequencia} seguidas`:""; }
  responder(n) {
    const b=this.blocos.find(x=>x.resposta===n);
    if (!b) { this.sequencia=0; this.mostrar(); this.lado.errar(n,.7); return; }
    this.acertos++; this.sequencia++; this.tempos.push(b.idade);
    // Mesma regra do jogo de leitura: responder com o bloco ainda no alto pode dobrar os pontos.
    const v=10+Math.round(10*(1-b.p))+Math.min(this.sequencia-1,5)*2; this.pontos+=v;
    this.lado.sobe(`${b.p<.3?"⚡ ":""}+${v}`,b); this.lado.cacos(b); this.tirar(b); this.lado.tijolo(CORES[this.acertos%6]); this.mostrar();
    nota([523,659,784].map(f=>f*(1+Math.min(this.sequencia,8)*.04)));
  }
  cair(b) { this.sequencia=0; this.mostrar(); this.erradas.set(b.texto,b.resposta); this.treino.push({texto:b.texto,resposta:b.resposta,em:this.saiu+3}); this.tirar(b); nota([220,165],.2); this.lado.fala.textContent=`${b.texto} = ${b.resposta}`; clearTimeout(this.tFala); this.tFala=setTimeout(()=>this.lado.fala.textContent="",1800); }
  passo(dt) {
    this.tempo-=dt; $(".tempo i").style.transform=`scaleX(${Math.max(0,this.tempo)/DURACAO})`; $(".tempo").classList.toggle("fim",this.tempo<15); $("#relogio").textContent=relogio(this.tempo);
    if (this.tempo<=0) return this.terminar();
    this.lado.passo(dt); this.espera+=dt; const ritmo=Math.min(1.5,1+Math.floor(this.acertos/6)*.07);
    for (const b of [...this.blocos]) { b.idade+=dt; b.p+=dt*ritmo/this.n.queda; this.lado.posicionar(b,b.fx); if(b.p>=1) this.cair(b); }
    const h=this.lado.campo.clientHeight, livre=this.blocos.every(b=>h*b.p>b.el.offsetHeight+10);
    if (livre && this.blocos.length<this.n.max && (this.espera>=this.n.intervalo/ritmo || !this.blocos.length&&this.espera>.5)) this.soltar();
  }
  terminar() {
    this.acabou=true; clearTimeout(this.tFala); nota([523,659,784,1047],.3); const n=this.nivel;
    const media=this.tempos.length ? this.tempos.reduce((s,t)=>s+t,0)/this.tempos.length : 0, feito=`${this.acertos} ${this.acertos===1?"conta certa":"contas certas"}${media?`, em média ${media.toFixed(1).replace(".",",")} s cada`:""}.`;
    const fim=(titulo,linha,prox)=>telaFim(`<h2>${titulo}</h2><div class="pontao">${this.pontos}</div><p>${feito} ${linha}</p>`, this.erradas, prox);
    if (this.op) {
      const chave=`${n}${this.op}`, antes=recordes[chave]||0, novo=this.pontos>antes;
      if (novo) { recordes[chave]=this.pontos; try { localStorage.setItem(CHAVE_TREINO,JSON.stringify(recordes)); } catch {} }
      return fim(novo?"Novo recorde no treino!":this.acertos?"Bom treino!":"Vamos tentar de novo?",`Seu recorde neste treino é ${Math.max(antes,this.pontos)}.`);
    }
    const passou=this.acertos>=META, antes=registrar(n,this.pontos,passou), recorde=this.pontos>antes.melhor, ultimo=n===TODOS.at(-1), falta=META-this.acertos;
    fim(passou&&!antes.passou?(ultimo?"Você passou por todos os níveis!":`Nível ${n} completo!`):recorde?"Novo recorde!":this.acertos?"Muito bem!":"Vamos tentar de novo?",
      niveis[n].passou?(recorde?"":`Seu melhor neste nível é ${niveis[n].melhor}.`):`${falta===1?"Faltou 1 conta certa":`Faltaram ${falta} contas certas`} para passar de nível.`, niveis[n].passou&&!ultimo?n+1:0);
  }
}

/* ---------- duelo: a mesma conta cai para os dois ---------- */
class Duelo {
  constructor(nivel, op, juntos) {
    Object.assign(this, { nivel, op, n:NIVEIS[nivel], tempo:DURACAO, pausa:3.4, corda:0, conta:null, entre:0, erradas:new Map(), ultimas:[], rodada:0, ouro:false, acabou:false });
    this.a=new Lado("azul",(l,n)=>this.responder(l,n)); this.v=new Lado("vermelho",(l,n)=>this.responder(l,n)); this.lados=[this.a,this.v];
    const marcas=Array.from({length:PASSOS*2+1},(_,i)=>`<i class="marca" style="--m:${14+72*i/(PASSOS*2)}%"></i>`).join("");
    tela.innerHTML=`<div class="jogo duelo ${juntos?"juntos":""}"><div class="faixa"><div class="corda"></div>${marcas}<div class="no">🚩</div><button class="sair" data-a="sair">Sair</button></div></div>`;
    this.sentido=juntos?-1:1; $(".jogo").append(this.a.el,this.v.el); this.mostrar();
  }
  // corda > 0: vantagem do azul (embaixo na mesa, à esquerda quando lado a lado)
  mostrar() { $(".no").style.setProperty("--pos",`${50+this.sentido*this.corda*36/PASSOS}%`); const nomes={azul:"Azul",vermelho:"Vermelho"}; for(const l of this.lados) l.info.innerHTML=`<span><b>${nomes[l.cor]}</b> · ${l.acertos} ${l.acertos===1?"ponto":"pontos"}</span><span class="rel"></span>`; }
  dizer(f) { for(const l of this.lados) l.fala.textContent=f(l); }
  soltar() {
    const c=novaConta(this.nivel,this.op,Math.min(1,1-this.tempo/DURACAO),x=>this.ultimas.includes(x.texto)); this.ultimas=[...this.ultimas,c.texto].slice(-6);
    this.dizer(()=>""); this.rodada++; const cor=CORES[this.rodada%6];
    this.conta={...c,p:0}; for(const l of this.lados) { l.el.classList.remove("certo"); l.limpar(); l.trava=0; l.el.classList.remove("travado"); l.bloco=l.criar(c,cor); l.posicionar(l.bloco,.5); }
  }
  fechar(espera) { for(const l of this.lados) { l.bloco.el.remove(); l.limpar(); l.trava=0; l.el.classList.remove("travado"); } this.conta=null; this.entre=espera; }
  responder(l, n) {
    const c=this.conta; if (!c) return;
    if (n!==c.resposta) { l.errar(n,1.5); return; }
    l.acertos++; this.corda+=l===this.a?1:-1; l.el.classList.add("certo"); l.cacos(l.bloco); this.mostrar(); nota([523,659,784]);
    this.fechar(1.6); this.dizer(x=>x===l?`Certo! ${c.texto} = ${c.resposta}`:`O outro foi mais rápido: ${c.texto} = ${c.resposta}`);
    if (Math.abs(this.corda)>=PASSOS || this.ouro) this.fim=1.6;
  }
  passo(dt) {
    if (this.pausa>0) { this.pausa-=dt; const n=Math.ceil(this.pausa-.4); this.dizer(()=>this.pausa<=0?"":n>0?`Preparar… ${n}`:"Já!"); return; }
    if (this.fim!==undefined) { this.fim-=dt; if(this.fim<=0) this.terminar(); return; }
    this.tempo-=dt; for(const l of this.lados) { l.passo(dt); l.info.querySelector(".rel").textContent=this.ouro?"Conta de ouro!":relogio(this.tempo); }
    // Acabou o tempo: a conta em jogo termina. Empatado, a próxima certa decide.
    if (this.tempo<=0 && !this.conta && !this.ouro) { if (this.corda) return this.terminar(); this.ouro=true; this.entre=Math.max(this.entre,1.8); this.dizer(()=>"Empate! Conta de ouro: quem acertar vence"); }
    if (!this.conta) { this.entre-=dt; if(this.entre<=0) this.soltar(); return; }
    const c=this.conta; c.p+=dt/this.n.queda; for(const l of this.lados) { l.bloco.p=c.p; l.posicionar(l.bloco,.5); }
    if (c.p>=1) { this.erradas.set(c.texto,c.resposta); this.fechar(2); this.dizer(()=>`${c.texto} = ${c.resposta}`); nota([220,165],.2); }
  }
  terminar() {
    this.acabou=true; const azul=this.corda>0; nota([523,659,784,1047],.3);
    telaFim(`<h2 style="color:var(--${azul?"azul":"verm"})">🏆 ${azul?"Azul":"Vermelho"} venceu!</h2><p style="font-size:26px">Azul ${this.a.acertos} × ${this.v.acertos} Vermelho</p>`, this.erradas);
  }
}

let tRecado; function recado(t) { const r=document.getElementById("recado"); r.textContent=t; r.classList.add("ver"); clearTimeout(tRecado); tRecado=setTimeout(()=>r.classList.remove("ver"),2600); }

/* ---------- laço, teclado e telas ---------- */
let jogo=null, nivel=1, op="", juntos=false, modo="solo", ultimo=0;
function quadro(agora) { if(!jogo||jogo.acabou) return; const dt=Math.min(.1,(agora-ultimo)/1000||0); ultimo=agora; jogo.passo(dt); requestAnimationFrame(quadro); }
function comecar() { nota([523],.08); jogo = modo==="solo" ? new Solo(nivel,op) : new Duelo(nivel,op,juntos); ultimo=performance.now(); requestAnimationFrame(quadro); }
function telaFim(topo, erradas, proximo=0) { tela.innerHTML=`<div class="pagina centro">${topo}${erradas.size?`<div class="cartao"><p style="margin-bottom:10px">Para treinar:</p><div class="palavras">${[...erradas].slice(-6).map(([t,r])=>`<span>${t} = ${r}</span>`).join("")}</div></div>`:""}<div class="fila">${proximo?`<button class="botao principal" data-a="nivel" data-v="${proximo}">Ir para o nível ${proximo}</button>`:""}<button class="botao ${proximo?"":"principal"}" data-a="jogar">Jogar de novo</button><button class="botao" data-a="preparar">Mudar as contas</button>${modo==="solo"?botaoRanking():""}<button class="botao" data-a="inicio">Níveis</button></div></div>`; }
const abas = (acao, lista, atual) => `<div class="abas">${lista.map(([v,t])=>`<button data-a="${acao}" data-v="${v}" aria-pressed="${String(atual)===String(v)}">${t}</button>`).join("")}</div>`;
const telas = {
  inicio() { tela.innerHTML=`<div class="pagina inicio"><div><h1>Contas Caindo</h1><p style="font-size:22px">${saudacao()}Resolva a conta antes que ela chegue ao chão.</p></div><div class="grade">${pecasDosNiveis(CORES)}</div><div class="fila">${botaoRanking()}<button class="botao" data-a="hub">← Outros jogos</button></div></div>`; },
  preparar() {
    const solo=modo==="solo", rec=op?recordes[`${nivel}${op}`]:niveis[nivel]?.melhor;
    tela.innerHTML=`<div class="pagina"><div class="topo"><button class="botao" data-a="inicio">← Voltar</button><h2>Nível ${nivel}</h2></div>
    <div class="escolha"><p>Como vocês vão jogar?</p>${abas("modo",[["solo","🙂 Um aluno"],["duelo","⚔️ Duelo no mesmo tablet"]],modo)}</div>
    <div class="escolha"><p>Quais contas?</p>${abas("op",["",...NIVEIS[nivel].ops].map(o=>[o,o?`${o} ${NOMES_OP[o]}`:NOMES_OP[o]]),op)}</div>
    ${solo?"":`<div class="escolha"><p>Onde cada um fica?</p>${abas("lugar",[["0","Frente a frente, tablet na mesa"],["1","Lado a lado, computador ou tela grande"]],juntos?"1":"0")}</div>`}
    <div class="cartao"><p>${solo?`São 2 minutos. Digite o resultado e toque no ✔. Quanto mais alto o bloco, mais pontos.${op?" Este é um treino: para passar de nível e ganhar pontos no ranking, escolha Misturado.":niveis[nivel]?.passou?"":` Acerte ${META} contas para passar de nível.`}${rec?` Seu recorde: <b>${rec}</b>.`:""}`:`A mesma conta cai para os dois. Quem acertar primeiro puxa a corda. Errou? O teclado trava por um instante. Vence quem puxar a corda até o fim ou estiver na frente depois de 2 minutos. O duelo não conta para o ranking.`}</p></div>
    <div class="fila"><button class="botao principal" data-a="jogar">Começar</button></div></div>`;
  }
};
const acoes = {
  hub(){ location.href="../jogos.html"; },
  inicio(){ jogo=null; telas.inicio(); }, preparar(){ jogo=null; telas.preparar(); },
  nivel(v){ if(!aberto(+v)) return recado(avisoFechado()); nivel=+v; if(!NIVEIS[nivel].ops.includes(op)) op=""; acoes.preparar(); }, ranking(){ jogo=null; abrirRanking(); }, aba: mostrarRanking, op(v){ op=v; telas.preparar(); }, modo(v){ modo=v; telas.preparar(); }, lugar(v){ juntos=v==="1"; telas.preparar(); },
  jogar(){ comecar(); },
  sair(_,b){ if(b.dataset.certeza) { if(jogo) jogo.acabou=true; clearTimeout(jogo?.tFala); acoes.preparar(); } else { b.dataset.certeza=1; b.textContent="Sair mesmo?"; setTimeout(()=>{ delete b.dataset.certeza; b.textContent="Sair"; },2500); } }
};
const acionar = b => { tela.scrollTop=0; acoes[b.dataset.a](b.dataset.v,b); };
tela.addEventListener("click",e=>{ const b=e.target.closest("[data-a]"); if(b) acionar(b); });
// O navegador só gera "click" para o primeiro dedo. Os outros dedos acionam os botões aqui,
// para que uma criança com o dedo na tela não trave a outra.
const dedos = new Map();
tela.addEventListener("pointerdown",e=>{ const b=e.target.closest("[data-a]"); if(b && !e.isPrimary) dedos.set(e.pointerId,b); });
tela.addEventListener("pointerup",e=>{ const b=dedos.get(e.pointerId); dedos.delete(e.pointerId); if(b?.isConnected && b.contains(document.elementFromPoint(e.clientX,e.clientY))) acionar(b); });
tela.addEventListener("pointercancel",e=>dedos.delete(e.pointerId));
tela.addEventListener("contextmenu",e=>{ if(jogo&&!jogo.acabou) e.preventDefault(); });
// Teclado físico. No duelo: azul usa os números de cima; vermelho usa o teclado numérico da direita.
document.addEventListener("keydown",e=>{
  if (!jogo || jogo.acabou || e.ctrlKey || e.altKey || e.metaKey) return;
  const num=e.code.startsWith("Numpad"), d=e.code.match(/^(?:Digit|Numpad)(\d)$/)?.[1];
  const t = d ?? (e.code==="Enter"||e.code==="NumpadEnter" ? "✔" : e.code==="Backspace"||e.code==="NumpadDecimal" ? "⌫" : null);
  if (t===null) return; e.preventDefault(); if(e.repeat) return; (num && jogo.v || jogo.lados[0]).tecla(t);
});
telas.inicio();
sincronizar().then(()=>{ if(!jogo && $(".inicio")) telas.inicio(); }).catch(()=>{});
