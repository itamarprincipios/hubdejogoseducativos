"use strict";
const DURACAO = 120, CHEFE_EM = 35, CHAVE = "prototipo-blocos-v2";
const tela = document.getElementById("tela"), $ = s => tela.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const sorteio = l => { l=[...l]; for (let i=l.length-1;i>0;i--) { const j=Math.random()*(i+1)|0; [l[i],l[j]]=[l[j],l[i]]; } return l; };

/* ---------- alunos (só neste navegador) ---------- */
function semanaAtual() { const d=new Date(); d.setDate(d.getDate()-(d.getDay()+6)%7); return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`; }
let banco;
function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(banco)); } catch {} }
function restaurar() { banco = { semana: semanaAtual(), alunos: alunosFicticios() }; salvar(); }
try { banco = JSON.parse(localStorage.getItem(CHAVE)); } catch {}
if (!banco?.alunos) restaurar();
function virarSemana() { if (banco.semana === semanaAtual()) return; banco.semana = semanaAtual(); banco.alunos.forEach(a => { a.anterior=a.melhor; a.melhor=0; a.partidas=0; }); salvar(); }
virarSemana();
const daTurma = t => banco.alunos.filter(a => a.turma === t);
const evolucao = a => a.anterior && a.melhor ? Math.round((a.melhor-a.anterior)/Math.max(a.anterior,50)*100) : 0;
const melhores = t => daTurma(t).filter(a => a.melhor).sort((x,y) => y.melhor-x.melhor);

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
let partida=null, aluno=null, turma="1º A", aba="melhores";
class Partida {
  constructor(aluno) {
    const ano=TURMAS[aluno.turma]; Object.assign(this,{aluno,ano,n:NIVEIS[ano],tempo:DURACAO,pontos:0,acertos:0,sequencia:0,blocos:[],saiu:0,espera:99,gelo:0,tempos:[],pausa:true,treino:[],erradas:{},fila:[],lido:{},chefe:null,chefeFeito:false,acabou:false});
  }
  novaEscuta() { this.lido={}; if (this.chefe) this.chefe.bases={}; }
  proxima() {
    const i=this.treino.findIndex(t=>t.em<=this.saiu); if (i>=0) return {...this.treino.splice(i,1)[0], volta:true};
    if (!this.fila.length) this.fila=sorteio(this.n.itens);
    const x=this.fila.pop(); return Array.isArray(x) ? {silabas:x[0].split("."),texto:x[0].replaceAll(".",""),fig:x[1]} : {texto:x};
  }
  soltar() {
    let item=this.proxima(); if (this.blocos.some(b=>b.texto===item.texto)) return;
    this.saiu++; this.espera=0;
    // Especiais em ordem fixa, para sorte não decidir o ranking.
    const tipo = this.n.especiais && this.saiu%5===0 ? ["ouro","gelo","bomba"][(this.saiu/5-1)%3] : "";
    const b={...item,tipo,p:0,idade:0,el:document.createElement("div")}, frase=item.texto.includes(" ");
    b.el.className=`bloco ${frase?"frase":""} ${tipo}`; b.el.style.setProperty("--c", CORES[this.saiu%6]);
    const caixa=t=>esc(this.n.maiusculas?t.toLocaleUpperCase("pt-BR"):t);
    const selo={ouro:"⭐ Vale o triplo",gelo:"❄️ Congela tudo",bomba:"💥 Limpa a tela"}[tipo] || (item.volta?"De novo, você consegue!":"");
    b.el.innerHTML=(selo?`<span class="selo">${selo}</span>`:"")+`<span>${item.silabas?item.silabas.map((s,i)=>`<span class="s${i%2}">${caixa(s)}</span>`).join(""):caixa(item.texto)}</span>`;
    $(".campo").append(b.el); const livre=$(".campo").clientWidth-b.el.offsetWidth; b.fx=livre>0?Math.random():0; this.blocos.push(b); this.posicionar(b);
  }
  posicionar(b) { const c=$(".campo"); if(!c) return; const h=b.el.offsetHeight; b.el.style.transform=`translate(${Math.max(0,c.clientWidth-b.el.offsetWidth)*b.fx}px,${-h+c.clientHeight*b.p}px)`; }
  somar(v, el, extra="") { this.pontos+=v; $("#pontos").textContent=this.pontos; const c=$(".campo").getBoundingClientRect(), r=el.getBoundingClientRect(), s=document.createElement("div"); s.className="sobe"; s.textContent=`${extra}+${v}`; s.style.left=`${Math.min(r.left-c.left+r.width/3,c.width-150)}px`; s.style.top=`${Math.max(4,r.top-c.top)}px`; $(".campo").append(s); s.animate([{opacity:1},{opacity:1,offset:.6},{translate:"0 -60px",opacity:0}],1000).onfinish=()=>s.remove(); setTimeout(()=>s.remove(),1200); }
  tirar(b) { b.fora=true; b.el.remove(); this.blocos=this.blocos.filter(x=>x!==b); }
  acertar(b) {
    if (b.fora || this.acabou) return; this.acertos++; this.sequencia++; this.tempos.push(b.idade);
    const q=partes(b.texto).length, base=q===1?10:q===2?15:20;
    // Quanto mais alto o bloco ainda está, mais vale: a leitura rápida pode dobrar os pontos.
    let v=base+Math.round(base*(1-b.p))+Math.min(this.sequencia-1,5)*2; if(b.tipo==="ouro") v*=3;
    this.somar(v,b.el,(b.fig?b.fig+" ":"")+(b.p<.3?"⚡ ":"")); this.cacos(b.el); this.tirar(b); this.tijolo();
    if(b.tipo==="gelo") { this.gelo=5; $(".campo").classList.add("congelado"); }
    if(b.tipo==="bomba") for(const o of [...this.blocos]) { this.somar(5,o.el); this.cacos(o.el); this.tirar(o); }
    nota([523,659,784].map(f=>f*(1+Math.min(this.sequencia,8)*.04))); this.mostrarSequencia();
  }
  mostrarSequencia() { $("#seq").textContent=this.sequencia>1?`🔥 ${this.sequencia} seguidas`:""; }
  cair(b) { this.sequencia=0; this.mostrarSequencia(); this.erradas[b.texto]=(this.erradas[b.texto]||0)+1; const {silabas,texto,fig}=b; this.treino.push({silabas,texto,fig,em:this.saiu+3}); this.tirar(b); nota([220,165],.2); $("#ouvi").textContent=`Caiu: ${b.texto}. Ela vai voltar!`; }
  tijolo() { const i=document.createElement("i"); i.style.background=CORES[this.acertos%6]; $(".muro").append(i); }
  cacos(el) { if(matchMedia("(prefers-reduced-motion:reduce)").matches) return; const c=$(".campo").getBoundingClientRect(), r=el.getBoundingClientRect(); for(let i=0;i<10;i++){ const d=document.createElement("i"); d.className="caco"; d.style.cssText=`left:${r.left-c.left+Math.random()*r.width}px;top:${r.top-c.top+r.height/2}px;background:${CORES[i%6]}`; $(".campo").append(d); d.animate([{},{translate:`${(Math.random()-.5)*220}px ${80+Math.random()*140}px`,rotate:"300deg",opacity:0}],{duration:700,easing:"cubic-bezier(.2,.6,.6,1)"}); setTimeout(()=>d.remove(),700); } }
  chamarChefe() {
    [...this.blocos].forEach(b=>this.tirar(b)); this.chefeFeito=true;
    const palavras=sorteio(this.n.textos)[0].split(" "), el=document.createElement("div"); el.className="bloco chefe";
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
    if (this.n.textos && !this.chefeFeito && t<=CHEFE_EM) this.chamarChefe();
    if (this.chefe) { const c=this.chefe, campo=$(".campo"); c.p=Math.min(1,c.p+dt/CHEFE_EM); c.el.style.transform=`translate(${(campo.clientWidth-c.el.offsetWidth)/2}px,${34+Math.max(0,campo.clientHeight-c.el.offsetHeight-34)*c.p}px)`; return; }
    this.espera+=dt; const ritmo=Math.min(1.5,1+Math.floor(this.acertos/6)*.07);
    for(const b of [...this.blocos]) { b.idade+=dt; b.p+=dt*ritmo/this.n.queda; this.posicionar(b); if(b.p>=1) this.cair(b); }
    const h=$(".campo").clientHeight, livre=this.blocos.every(b=>h*b.p>b.el.offsetHeight+34);
    if(livre && this.blocos.length<this.n.max && (this.espera>=this.n.intervalo/ritmo || !this.blocos.length&&this.espera>.5)) this.soltar();
  }
}
function ouvir(i, alts, final) { partida?.ouvir(i, alts, final); }
let ultimo=0; function quadro(agora) { if(!partida||partida.acabou) return; partida.passo(Math.min(.1,(agora-ultimo)/1000||0)); ultimo=agora; requestAnimationFrame(quadro); }
function comecar() {
  partida=new Partida(aluno);
  tela.innerHTML=`<div class="jogo"><div class="placar"><span class="quem">${aluno.avatar} ${esc(aluno.nome)}</span><span id="seq"></span><span id="relogio">2:00</span><b id="pontos" aria-label="Pontos">0</b></div><div class="tempo"><i></i></div><div class="campo"><div class="muro"></div></div><div class="ouvindo"><span class="luz"></span><span id="ouvi">Preparando o microfone…</span><button data-a="sair">Sair</button></div></div>`;
  if(SR) mic.ligar(); else semMicrofone("Abra no Chrome ou no Edge."); ultimo=performance.now(); requestAnimationFrame(quadro);
}
function parar() { if(partida) partida.acabou=true; mic.desligar(); }
function terminar() {
  const p=partida, a=p.aluno, antes=a.melhor; parar(); virarSemana();
  a.partidas++; const media=p.tempos.length?p.tempos.reduce((s,t)=>s+t,0)/p.tempos.length:0; if(media) a.ritmo=media; a.melhor=Math.max(a.melhor,p.pontos); for(const [k,v] of Object.entries(p.erradas)) a.erros[k]=(a.erros[k]||0)+v; salvar(); nota([523,659,784,1047],.3);
  const lista=melhores(a.turma), pos=lista.indexOf(a)+1, quinto=lista[4], evo=evolucao(a), dif=Object.keys(p.erradas);
  const linha = pos&&pos<=5 ? `Você está em ${pos}º lugar na turma!` : quinto ? `Faltam ${quinto.melhor-a.melhor+1} pontos para entrar no top 5.` : "Leia uma palavra para entrar no ranking!";
  tela.innerHTML=`<div class="pagina centro"><h2>${p.pontos>antes&&p.pontos>0?"Novo recorde da semana!":"Muito bem, "+esc(a.nome)+"!"}</h2><div class="pontao">${p.pontos}</div><p>${p.acertos} ${p.acertos===1?"bloco lido":"blocos lidos"}${media?`, em média ${media.toFixed(1).replace(".",",")} segundos cada`:""}. ${p.pontos>antes?"":`Seu melhor da semana é ${a.melhor}.`}</p><p>${linha}${evo>0&&p.pontos>antes?` Você evoluiu ${evo}% desde a semana passada.`:""}</p>${dif.length?`<div class="cartao"><p>Palavras que caíram. Treine a leitura delas:</p><div class="palavras" style="margin-top:12px">${dif.map(d=>`<span>${esc(d)}</span>`).join("")}</div></div>`:""}<div class="fila"><button class="botao principal" data-a="preparar">Jogar de novo</button><button class="botao" data-a="ranking">Ver ranking</button><button class="botao" data-a="inicio">Trocar aluno</button></div></div>`;
}

/* ---------- telas ---------- */
let senha=[];
const telas = {
  inicio() { aluno=null; partida=null; tela.innerHTML=`<div class="pagina inicio"><div><h1>Jogo dos Blocos</h1><p style="font-size:22px">Leia em voz alta antes que o bloco caia. Qual é a sua turma?</p></div><div class="grade">${Object.keys(TURMAS).map((t,i)=>`<button class="peca" style="--c:${CORES[i]}" data-a="turma" data-v="${t}"><span class="num">${t.split(" ")[0]}</span>${t.split(" ")[1]}</button>`).join("")}</div><div class="fila"><button class="botao" data-a="ranking">🏆 Ranking</button><button class="botao" data-a="professor">Área do professor</button><button class="botao" data-a="hub">Outros jogos</button></div></div>`; },
  alunos() { tela.innerHTML=`<div class="pagina"><div class="topo"><button class="botao" data-a="inicio">Voltar</button><h2>Quem é você? (${esc(turma)})</h2></div><div class="grade">${daTurma(turma).map(a=>`<button class="peca" style="--c:${a.cor}" data-a="aluno" data-v="${a.id}"><span class="bicho">${a.avatar}</span>${esc(a.nome)}</button>`).join("")}</div></div>`; },
  senha() { tela.innerHTML=`<div class="pagina"><div class="topo"><button class="botao" data-a="alunos">Voltar</button><h2>${aluno.avatar} Oi, ${esc(aluno.nome)}! Toque na sua senha</h2></div><div class="senha">${[0,1,2].map(i=>`<span>${senha[i]==null?"":FIGURAS[senha[i]]}</span>`).join("")}</div><div class="teclado">${FIGURAS.map((f,i)=>`<button data-a="figura" data-v="${i}">${f}</button>`).join("")}</div><p class="nota">Só no protótipo, a senha é: ${aluno.senha.map(i=>FIGURAS[i]).join(" ")}</p></div>`; },
  preparar() { const n=NIVEIS[TURMAS[aluno.turma]]; tela.innerHTML=`<div class="pagina centro"><div class="topo" style="align-self:flex-start"><button class="botao" data-a="alunos">Voltar</button></div><h2>Pronto, ${esc(aluno.nome)}? São 2 minutos!</h2><div class="cartao" style="max-width:680px;text-align:left"><p>Leia em voz alta antes que o bloco chegue ao chão.</p><p>⚡ Quanto mais rápido você ler, mais pontos ganha!</p>${n.especiais?"<p>⭐ vale o triplo, ❄️ congela tudo e 💥 limpa a tela. No final vem o bloco gigante, com um texto.</p>":""}<p>Se o bloco cair, a palavra volta para você treinar.</p></div><div class="fila"><button class="botao principal" data-a="jogar">🎤 Começar a ler</button></div></div>`; },
  ranking() {
    if(aluno) turma=aluno.turma; let itens, explica;
    const li=(a,pos,valor)=>`<li class="${a===aluno?"eu":""}"><span class="pos">${pos}</span><span class="bicho" style="background:${a.cor}">${a.avatar}</span><span>${esc(a.nome)}</span><b>${valor}</b></li>`;
    if(aba==="melhores") { explica="A melhor partida de cada aluno nesta semana."; itens=melhores(turma).slice(0,5).map((a,i)=>li(a,i+1,a.melhor)); }
    else if(aba==="evolucao") { explica="Quem mais melhorou em relação à semana passada."; itens=daTurma(turma).filter(a=>evolucao(a)>0).sort((a,b)=>evolucao(b)-evolucao(a)).slice(0,5).map((a,i)=>li(a,i+1,`+${evolucao(a)}%`)); }
    else { explica="Média da turma inteira. Quem ainda não jogou conta zero, então chame os colegas!"; itens=Object.keys(TURMAS).map(t=>{ const l=daTurma(t); return {t,m:Math.round(l.reduce((s,a)=>s+a.melhor,0)/l.length),j:l.filter(a=>a.partidas).length,n:l.length}; }).sort((a,b)=>b.m-a.m).map((x,i)=>`<li class="${x.t===turma&&aluno?"eu":""}"><span class="pos">${i+1}</span><span class="bicho">🏫</span><span>${x.t}<small>${x.j} de ${x.n} já jogaram</small></span><b>${x.m}</b></li>`); }
    tela.innerHTML=`<div class="pagina"><div class="topo"><button class="botao" data-a="${aluno?"preparar":"inicio"}">${aluno?"Jogar":"Voltar"}</button><h2>Ranking da semana</h2></div><div class="abas">${[["melhores","Melhores da turma"],["evolucao","Quem mais evoluiu"],["turmas","Turma contra turma"]].map(([v,t])=>`<button data-a="aba" data-v="${v}" aria-pressed="${aba===v}">${t}</button>`).join("")}</div>${aba!=="turmas"&&!aluno?`<div class="abas">${Object.keys(TURMAS).map(t=>`<button data-a="turmaRanking" data-v="${t}" aria-pressed="${turma===t}">${t}</button>`).join("")}</div>`:""}<p>${explica}</p><ol class="lista">${itens.join("")||`<li style="display:block">Ninguém por aqui ainda. Que tal ser o primeiro?</li>`}</ol></div>`;
  },
  professor() { tela.innerHTML=`<div class="pagina"><div class="topo"><button class="botao" data-a="inicio">Voltar</button><h2>Área do professor</h2></div><div class="abas">${Object.keys(TURMAS).map(t=>`<button data-a="turmaProf" data-v="${t}" aria-pressed="${turma===t}">${t}</button>`).join("")}</div><form class="fila"><input name="nome" maxlength="14" required placeholder="Primeiro nome ou apelido" aria-label="Primeiro nome ou apelido"><button class="botao">Adicionar aluno</button></form><div class="cartao tabela"><table><thead><tr><th>Aluno</th><th>Senha</th><th>Partidas</th><th>Melhor</th><th>Tempo por bloco</th><th>Palavras para treinar</th></tr></thead><tbody>${daTurma(turma).map(a=>`<tr><td>${a.avatar} ${esc(a.nome)}</td><td>${a.senha.map(i=>FIGURAS[i]).join("")}</td><td>${a.partidas}</td><td>${a.melhor}</td><td>${a.ritmo?a.ritmo.toFixed(1).replace(".",",")+" s":"–"}</td><td>${Object.entries(a.erros).sort((x,y)=>y[1]-x[1]).slice(0,4).map(([p,n])=>`${esc(p)} (${n})`).join(", ")||"Ainda sem registro"}</td></tr>`).join("")}</tbody></table></div><div class="fila"><button class="botao" data-a="restaurar">Voltar aos alunos fictícios iniciais</button></div></div>`; }
};
const abrir = nome => { tela.scrollTop=0; telas[nome](); };
const acoes = {
  hub(){ location.href="../jogos.html"; },
  turma(v){ turma=v; abrir("alunos"); }, aluno(v){ aluno=banco.alunos.find(a=>a.id===v); senha=[]; abrir("senha"); },
  figura(v){ if(senha.length>2) return; senha.push(+v); telas.senha(); if(senha.length<3) return; if(senha.every((s,i)=>s===aluno.senha[i])) return setTimeout(()=>abrir("preparar"),300); $(".senha").classList.add("treme"); recado("Essa não é a senha. Tente de novo!"); setTimeout(()=>{ if($(".senha")) { senha=[]; telas.senha(); } },600); },
  jogar(){ comecar(); }, ligarMic(){ mic.falhas=0; mic.ligar(); },
  sair(_,b){ if(b.dataset.certeza) { parar(); abrir("preparar"); } else { b.dataset.certeza=1; b.textContent="Sair mesmo?"; setTimeout(()=>{ delete b.dataset.certeza; b.textContent="Sair"; },2500); } },
  aba(v){ aba=v; telas.ranking(); }, turmaRanking(v){ turma=v; telas.ranking(); }, turmaProf(v){ turma=v; telas.professor(); },
  restaurar(_,b){ if(!b.dataset.certeza) { b.dataset.certeza=1; b.textContent="Apagar o que foi jogado? Toque de novo"; return; } restaurar(); telas.professor(); recado("Pronto, alunos iniciais de volta."); }
};
tela.addEventListener("click",e=>{ const b=e.target.closest("[data-a]"); if(!b) return; const a=b.dataset.a; acoes[a] ? acoes[a](b.dataset.v,b) : abrir(a); });
tela.addEventListener("submit",e=>{ e.preventDefault(); const nome=e.target.nome.value.trim(); if(!nome) return; const n=Date.now(); banco.alunos.push({id:"n"+n,turma,nome,avatar:["🐙","🦄","🐝","🦋","🐬","🦖"][n%6],cor:CORES[n%5],senha:[0,0,0].map(()=>Math.random()*9|0),melhor:0,anterior:0,partidas:0,erros:{}}); salvar(); telas.professor(); recado(`${nome} entrou na turma ${turma}.`); });
abrir("inicio");
