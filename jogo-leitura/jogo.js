"use strict";
const DURACAO = 120, CHEFE_EM = 35, META = 10;
// Pares e frases demoram mais para ler: caem mais devagar e valem mais.
const PESO = { palavras:1, pares:1.2, frases:1.4 }, VALE = { palavras:10, pares:15, frases:25 };
const tela = document.getElementById("tela"), $ = s => tela.querySelector(s);
const sorteio = l => { l=[...l]; for (let i=l.length-1;i>0;i--) { const j=Math.random()*(i+1)|0; [l[i],l[j]]=[l[j],l[i]]; } return l; };

try { localStorage.removeItem("prototipo-blocos-v2"); } catch {}   // apaga os alunos inventados do protótipo

/* ---------- som e voz ---------- */
let ctx;
function nota(freqs, dur=.12, tipo="triangle") { try { ctx ||= new AudioContext(); ctx.resume(); freqs.forEach((f,i) => { const o=ctx.createOscillator(), g=ctx.createGain(), t=ctx.currentTime+i*.07; o.type=tipo; o.frequency.value=f; g.gain.setValueAtTime(.12,t); g.gain.exponentialRampToValueAtTime(.001,t+dur); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t+dur); }); } catch {} }
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const mic = {
  querLigado:false, rec:null, falhas:0,
  ligar() {
    this.querLigado=true; if (this.rec || !SR) return;
    const r=this.rec=new SR(); r.lang="pt-BR"; r.continuous=true; r.interimResults=true; r.maxAlternatives=3;
    r.onstart=()=>{ if(this.rec===r){ partida?.novaEscuta(); luz(true); } };
    r.onresult=e=>{ if(this.rec!==r) return; this.falhas=0; for(let i=e.resultIndex;i<e.results.length;i++) ouvir(i, Array.from(e.results[i], a=>a.transcript), e.results[i].isFinal); };
    r.onerror=e=>{ if(this.rec!==r) return; if(["not-allowed","service-not-allowed","audio-capture"].includes(e.error)) { this.querLigado=false; semMicrofone("O microfone não foi liberado."); } else if(e.error==="network" && ++this.falhas>=3) { this.querLigado=false; semMicrofone("O reconhecimento de voz está sem internet."); } };
    r.onend=()=>{ if(this.rec!==r) return; this.rec=null; luz(false); if(this.querLigado) setTimeout(()=>this.querLigado&&this.ligar(),200); };
    try { r.start(); } catch { this.rec=null; }
  },
  desligar() { this.querLigado=false; const r=this.rec; this.rec=null; try { r?.abort(); } catch {} luz(false); }
};
function luz(on) { $(".luz")?.classList.toggle("on", on); if (on && partida?.pausa) { partida.pausa=false; $(".espera")?.remove(); $("#ouvi").textContent="Pode ler!"; } }
// Sem microfone não há jogo: tudo para (inclusive o relógio) até ele voltar.
function semMicrofone(motivo) { if (!partida||partida.acabou) return; partida.pausa=true; $(".espera")?.remove(); const d=document.createElement("div"); d.className="espera"; d.innerHTML=`<div class="cartao"><h2>${motivo}</h2><p>Este jogo é de leitura em voz alta e precisa do microfone.</p>${SR?`<button class="botao principal" data-a="ligarMic">🎤 Tentar de novo</button>`:""}</div>`; $(".campo").append(d); }
let tRecado; function recado(t) { const r=document.getElementById("recado"); r.textContent=t; r.classList.add("ver"); clearTimeout(tRecado); tRecado=setTimeout(()=>r.classList.remove("ver"),2600); }

/* ---------- partida ---------- */
// Lembra o que este aluno leu nas últimas partidas (até metade do banco do nível), para a próxima trazer itens diferentes.
let recentes={}; try { recentes=JSON.parse(localStorage.getItem(CHAVE+"-vistas"))||{}; } catch {}
function lembrar(n, texto) { const l=(recentes[n]||[]).filter(t=>t!==texto); l.push(texto); recentes[n]=l.slice(-(NIVEIS[n].itens.length>>1)); }
const guardarVistas = () => { try { localStorage.setItem(CHAVE+"-vistas",JSON.stringify(recentes)); } catch {} };
// Sorteia com o que ele não viu na frente; o que viu há mais tempo vem antes do que acabou de ver.
const ineditos = (n, l) => { const r=recentes[n]||[], quando=x=>r.indexOf(x.texto??x); return sorteio(l).sort((a,b)=>quando(a)-quando(b)); };
let partida=null, nivel=1;
class Partida {
  constructor(nivel) {
    Object.assign(this,{nivel,n:NIVEIS[nivel],tempo:DURACAO,pontos:0,acertos:0,sequencia:0,blocos:[],saiu:0,espera:99,gelo:0,tempos:[],pausa:true,treino:[],erradas:{},filas:Object.fromEntries(FASES.map(f=>[f,ineditos(nivel,NIVEIS[nivel][f])])),lidas:new Set(),vistas:new Set(),dourada:false,lido:{},chefe:null,chefeFeito:false,acabou:false});
  }
  novaEscuta() { this.lido={}; if (this.chefe) this.chefe.bases={}; }
  // A partida cresce: palavras, depois pares, depois frases. A última é a frase dourada, antes do bloco gigante (ou do fim).
  get resta() { return this.tempo-(this.n.textos?CHEFE_EM:0); }
  get horaDourada() { return this.resta<=this.n.queda*PESO.frases+1; }
  get fase() { const total=DURACAO-(this.n.textos?CHEFE_EM:0), f=1-this.resta/total; return f<.38?"palavras":f<.6?"pares":"frases"; }
  // Dois blocos com a mesma palavra confundiriam: ao ler a frase, o jogo daria a palavra solta como lida.
  livre(item) { const na=new Set(this.blocos.flatMap(b=>partes(b.texto))); return !partes(item.texto).some(p=>p.length>2&&na.has(p)); }
  proxima() {
    if (this.horaDourada && !this.dourada) {
      // De preferência, uma frase com palavras que o aluno acabou de ler, e que ainda não caiu nesta partida.
      const novas=ineditos(this.nivel,this.n.frases).filter(x=>!this.vistas.has(x.texto)&&this.livre(x)), quantas=x=>partes(x.texto).filter(p=>p.length>2&&this.lidas.has(p)).length;
      if (!novas.length) return null;
      const ouro=novas.reduce((m,x)=>quantas(x)>quantas(m)?x:m); this.filas.frases=this.filas.frases.filter(x=>x!==ouro);
      this.dourada=true; return {...ouro, tipo:"ouro"};
    }
    const i=this.treino.findIndex(t=>t.em<=this.saiu&&this.livre(t)); if (i>=0) return {...this.treino.splice(i,1)[0], volta:true};
    const fila=this.filas[this.fase], k=fila.findIndex(x=>this.livre(x)); return k<0 ? null : fila.splice(k,1)[0];
  }
  soltar() {
    const item=this.proxima(); if (!item) return;
    this.vistas.add(item.texto); lembrar(this.nivel,item.texto);
    this.saiu++; this.espera=0;
    // Especiais em ordem fixa, para sorte não decidir o ranking.
    const tipo = item.tipo || (this.n.especiais && this.saiu%5===0 ? ["gelo","bomba"][(this.saiu/5-1)%2] : "");
    const b={...item,tipo,p:0,idade:0,el:document.createElement("div")}, frase=item.texto.includes(" ");
    b.el.className=`bloco ${frase?"frase":""} ${tipo}`; b.el.style.setProperty("--c", tipo==="ouro" ? "#ffd23f" : CORES[this.saiu%6]);
    const caixa=t=>esc(this.n.maiusculas?t.toLocaleUpperCase("pt-BR"):t);
    const selo={ouro:"⭐ Frase dourada: vale o triplo!",gelo:"❄️ Congela tudo",bomba:"💥 Limpa a tela"}[tipo] || (item.volta?"De novo, você consegue!":"");
    b.el.innerHTML=(selo?`<span class="selo">${selo}</span>`:"")+`<span>${item.silabas?item.silabas.map((s,i)=>`<span class="s${i%2}">${caixa(s)}</span>`).join(""):caixa(item.texto)}</span>`;
    if(tipo==="ouro") nota([523,659,784,1047],.2);
    $(".campo").append(b.el); const livre=$(".campo").clientWidth-b.el.offsetWidth; b.fx=livre>0?Math.random():0; this.blocos.push(b); this.posicionar(b);
  }
  posicionar(b) { const c=$(".campo"); if(!c) return; const h=b.el.offsetHeight; b.el.style.transform=`translate(${Math.max(0,c.clientWidth-b.el.offsetWidth)*b.fx}px,${-h+c.clientHeight*b.p}px)`; }
  somar(v, el, extra="") { this.pontos+=v; $("#pontos").textContent=this.pontos; const c=$(".campo").getBoundingClientRect(), r=el.getBoundingClientRect(), s=document.createElement("div"); s.className="sobe"; s.textContent=`${extra}+${v}`; s.style.left=`${Math.min(r.left-c.left+r.width/3,c.width-150)}px`; s.style.top=`${Math.max(4,r.top-c.top)}px`; $(".campo").append(s); s.animate([{opacity:1},{opacity:1,offset:.6},{translate:"0 -60px",opacity:0}],1000).onfinish=()=>s.remove(); setTimeout(()=>s.remove(),1200); }
  tirar(b) { b.fora=true; b.el.remove(); this.blocos=this.blocos.filter(x=>x!==b); }
  acertar(b) {
    if (b.fora || this.acabou) return; this.acertos++; this.sequencia++; this.tempos.push(b.idade); for(const p of partes(b.texto)) this.lidas.add(p);
    const base=VALE[b.fase];
    // Quanto mais alto o bloco ainda está, mais vale: a leitura rápida pode dobrar os pontos.
    let v=base+Math.round(base*(1-b.p))+Math.min(this.sequencia-1,5)*2; if(b.tipo==="ouro") v*=3;
    this.somar(v,b.el,(b.fig?b.fig+" ":"")+(b.p<.3?"⚡ ":"")); this.cacos(b.el); this.tirar(b); this.tijolo();
    if(b.tipo==="gelo") { this.gelo=5; $(".campo").classList.add("congelado"); }
    if(b.tipo==="bomba") for(const o of this.blocos.filter(o=>o.tipo!=="ouro")) { this.somar(5,o.el); this.cacos(o.el); this.tirar(o); }
    nota([523,659,784].map(f=>f*(1+Math.min(this.sequencia,8)*.04))); this.mostrarSequencia();
  }
  mostrarSequencia() { $("#seq").textContent=this.sequencia>1?`🔥 ${this.sequencia} seguidas`:""; }
  cair(b) { this.sequencia=0; this.mostrarSequencia(); this.erradas[b.texto]=(this.erradas[b.texto]||0)+1; if(b.tipo!=="ouro") { const {silabas,texto,fig,fase}=b; this.treino.push({silabas,texto,fig,fase,em:this.saiu+3}); } this.tirar(b); nota([220,165],.2); $("#ouvi").textContent=`Caiu: ${b.texto}.${b.tipo==="ouro"?"":" Ela vai voltar!"}`; }
  tijolo() { const i=document.createElement("i"); i.style.background=CORES[this.acertos%6]; $(".muro").append(i); }
  cacos(el) { if(matchMedia("(prefers-reduced-motion:reduce)").matches) return; const c=$(".campo").getBoundingClientRect(), r=el.getBoundingClientRect(); for(let i=0;i<10;i++){ const d=document.createElement("i"); d.className="caco"; d.style.cssText=`left:${r.left-c.left+Math.random()*r.width}px;top:${r.top-c.top+r.height/2}px;background:${CORES[i%6]}`; $(".campo").append(d); d.animate([{},{translate:`${(Math.random()-.5)*220}px ${80+Math.random()*140}px`,rotate:"300deg",opacity:0}],{duration:700,easing:"cubic-bezier(.2,.6,.6,1)"}); setTimeout(()=>d.remove(),700); } }
  chamarChefe() {
    [...this.blocos].forEach(b=>this.tirar(b)); this.chefeFeito=true;
    const texto=ineditos(this.nivel,this.n.textos)[0]; lembrar(this.nivel,texto); const palavras=texto.split(" "), el=document.createElement("div"); el.className="bloco chefe";
    el.innerHTML=`<span class="selo">🏗️ Bloco gigante: leia o texto!</span>`+palavras.map(p=>`<span class="p">${esc(p)}</span>`).join(" ");
    this.chefe={el,palavras:palavras.map(p=>partes(p)[0]),lidas:new Set(),pos:0,bases:{},p:0};
    $(".campo").append(el); nota([392,392,523],.25);
  }
  lerChefe(ids) {
    const c=this.chefe; if(!c) return; let novas=0;
    for(const i of ids) if(i<c.palavras.length&&!c.lidas.has(i)) { c.lidas.add(i); novas++; c.el.querySelectorAll(".p")[i].classList.add("lida"); c.pos=Math.max(c.pos,i+1); }
    if(novas) { this.pontos+=novas*5; $("#pontos").textContent=this.pontos; }
    if(c.pos>=c.palavras.length) { if(c.lidas.size>=c.palavras.length*.8) { this.somar(30,c.el,"🏆 "); nota([523,659,784,1047],.25); } this.cacos(c.el); c.el.remove(); this.chefe=null; this.espera=99; }
  }
  ouvir(i, alts, final) {
    if (this.acabou || this.pausa) return;
    const o=$("#ouvi"); if(o) o.textContent=`Ouvi: ${alts[0].trim()}`;
    if (this.chefe) { const c=this.chefe; c.bases[i]??=c.pos; this.lerChefe(acompanharTexto(partes(alts[0]),c.palavras,c.bases[i]).lidas); return; }
    // Só a 1ª hipótese vale: as outras deixariam "mão" passar por "pão".
    const ouvido=partes(alts[0]); let achou=true, algum=false;
    while(achou) { achou=false; for(const b of [...this.blocos].sort((x,y)=>y.p-x.p)) { const fim=acharLeitura(ouvido,b.texto,this.lido[i]||0); if(fim>0) { this.lido[i]=fim; this.acertar(b); achou=algum=true; break; } } }
    if(final && !algum && ouvido.length>(this.lido[i]||0)) this.blocos.forEach(b=>{ b.el.classList.remove("treme"); void b.el.offsetWidth; b.el.classList.add("treme"); });
  }
  passo(dt) {
    if (this.acabou || this.pausa) return;
    this.tempo-=dt; const t=Math.max(0,this.tempo); $(".tempo i").style.transform=`scaleX(${t/DURACAO})`; $(".tempo").classList.toggle("fim",t<15); $("#relogio").textContent=`${Math.ceil(t)/60|0}:${String(Math.ceil(t)%60).padStart(2,"0")}`;
    if (t<=0) return terminar();
    if (this.gelo>0) { this.gelo-=dt; if(this.gelo<=0) $(".campo").classList.remove("congelado"); return; }
    if (this.n.textos && !this.chefeFeito && t<=CHEFE_EM && !this.blocos.some(b=>b.tipo==="ouro")) this.chamarChefe();
    if (this.chefe) { const c=this.chefe, campo=$(".campo"); c.p=Math.min(1,c.p+dt/CHEFE_EM); c.el.style.transform=`translate(${(campo.clientWidth-c.el.offsetWidth)/2}px,${34+Math.max(0,campo.clientHeight-c.el.offsetHeight-34)*c.p}px)`; return; }
    this.espera+=dt; const ritmo=Math.min(1.5,1+Math.floor(this.acertos/6)*.07);
    for(const b of [...this.blocos]) { b.idade+=dt; b.p+=dt*ritmo/(this.n.queda*PESO[b.fase]); this.posicionar(b); if(b.p>=1) this.cair(b); }
    const h=$(".campo").clientHeight, livre=this.blocos.every(b=>h*b.p>b.el.offsetHeight+34);
    const dourada=this.horaDourada&&!this.dourada, peso=PESO[this.fase], max=this.fase==="palavras"?this.n.max:Math.min(2,this.n.max);
    if(livre && (dourada || this.blocos.length<max && (this.espera>=this.n.intervalo*peso/ritmo || !this.blocos.length&&this.espera>.5))) this.soltar();
  }
}
function ouvir(i, alts, final) { partida?.ouvir(i, alts, final); }
let ultimo=0; function quadro(agora) { if(!partida||partida.acabou) return; partida.passo(Math.min(.1,(agora-ultimo)/1000||0)); ultimo=agora; requestAnimationFrame(quadro); }
function comecar() {
  partida=new Partida(nivel);
  tela.innerHTML=`<div class="jogo"><div class="placar"><span class="quem">${jogador.icone} ${esc(jogador.nome)} · Nível ${nivel}</span><span id="seq"></span><span id="relogio">2:00</span><b id="pontos" aria-label="Pontos">0</b></div><div class="tempo"><i></i></div><div class="campo"><div class="muro"></div></div><div class="ouvindo"><span class="luz"></span><span id="ouvi">Preparando o microfone…</span><button data-a="sair">Sair</button></div></div>`;
  if(SR) mic.ligar(); else semMicrofone("Abra no Chrome ou no Edge."); ultimo=performance.now(); requestAnimationFrame(quadro);
}
function parar() { if(partida) partida.acabou=true; guardarVistas(); mic.desligar(); }
function terminar() {
  const p=partida, n=p.nivel, passou=p.acertos>=META; parar();
  const media=p.tempos.length?p.tempos.reduce((s,t)=>s+t,0)/p.tempos.length:0, antes=registrar(n,p.pontos,passou), recorde=p.pontos>antes.melhor;
  nota([523,659,784,1047],.3);
  const dif=Object.keys(p.erradas), ultimo=n===TODOS.at(-1), abriu=niveis[n].passou&&!ultimo;
  const titulo=passou&&!antes.passou?(ultimo?"Você passou por todos os níveis!":`Nível ${n} completo!`):recorde?"Novo recorde!":`Muito bem${jogador.nome?", "+esc(jogador.nome):""}!`;
  const linha=niveis[n].passou?(recorde?"":`Seu melhor neste nível é ${niveis[n].melhor}.`):`Faltou ler ${META-p.acertos} ${META-p.acertos===1?"bloco":"blocos"} para passar de nível. Tente de novo!`;
  tela.innerHTML=`<div class="pagina centro"><h2>${titulo}</h2><div class="pontao">${p.pontos}</div><p>${p.acertos} ${p.acertos===1?"bloco lido":"blocos lidos"}${media?`, em média ${media.toFixed(1).replace(".",",")} segundos cada`:""}.</p><p>${linha}</p>${dif.length?`<div class="cartao"><p>Palavras que caíram. Treine a leitura delas:</p><div class="palavras" style="margin-top:12px">${dif.map(d=>`<span>${esc(d)}</span>`).join("")}</div></div>`:""}<div class="fila">${abriu?`<button class="botao principal" data-a="nivel" data-v="${n+1}">Ir para o nível ${n+1}</button>`:""}<button class="botao ${abriu?"":"principal"}" data-a="preparar">Jogar de novo</button>${botaoRanking()}<button class="botao" data-a="inicio">Níveis</button></div></div>`;
}

/* ---------- telas ---------- */
const telas = {
  inicio() { partida=null; tela.innerHTML=`<div class="pagina inicio"><div><h1>Jogo dos Blocos</h1><p style="font-size:22px">${saudacao()}Leia em voz alta antes que o bloco caia.</p></div><div class="grade">${pecasDosNiveis(CORES)}</div><div class="fila">${botaoRanking()}<button class="botao" data-a="hub">← Outros jogos</button></div></div>`; },
  preparar() { const n=NIVEIS[nivel]; tela.innerHTML=`<div class="pagina centro"><div class="topo" style="align-self:flex-start"><button class="botao" data-a="inicio">← Voltar</button></div><h2>Nível ${nivel}: são 2 minutos!</h2><div class="cartao" style="max-width:680px;text-align:left"><p>Leia em voz alta antes que o bloco chegue ao chão.</p><p>⚡ Quanto mais rápido você ler, mais pontos ganha!</p><p>Começa com palavras, depois vêm pares e frases. ⭐ Perto do final vem a frase dourada, que vale o triplo!</p>${n.especiais?"<p>❄️ congela tudo e 💥 limpa a tela. Por último vem o bloco gigante, com um texto.</p>":""}<p>Se o bloco cair, a palavra volta para você treinar.</p>${niveis[nivel]?.passou?"":`<p>Leia ${META} blocos para passar de nível.</p>`}</div><div class="fila"><button class="botao principal" data-a="jogar">🎤 Começar a ler</button></div></div>`; },
  ranking: abrirRanking
};
const abrir = nome => { tela.scrollTop=0; telas[nome](); };
const acoes = {
  hub(){ location.href="../jogos.html"; },
  nivel(v){ if(!aberto(+v)) return recado(avisoFechado()); nivel=+v; abrir("preparar"); },
  aba: mostrarRanking,
  jogar(){ comecar(); }, ligarMic(){ mic.falhas=0; mic.ligar(); },
  sair(_,b){ if(b.dataset.certeza) { parar(); abrir("preparar"); } else { b.dataset.certeza=1; b.textContent="Sair mesmo?"; setTimeout(()=>{ delete b.dataset.certeza; b.textContent="Sair"; },2500); } }
};
tela.addEventListener("click",e=>{ const b=e.target.closest("[data-a]"); if(!b) return; const a=b.dataset.a; acoes[a] ? acoes[a](b.dataset.v,b) : abrir(a); });
abrir("inicio");
sincronizar().then(()=>{ if(!partida && $(".inicio")) abrir("inicio"); }).catch(()=>{});
