"use strict";
// Níveis e ranking, iguais em todos os jogos. Usa conta.js e a tela do jogo (#tela, .pagina, .abas, .lista).
// <script src="../progresso.js" data-jogo="leitura" data-chave="blocos-v1-">   (data-niveis="6" se não forem cinco)
const { jogo:JOGO, chave:INICIO_CHAVE, niveis:QUANTOS=5, unidade:UNIDADE="nível", unidades:UNIDADES="níveis" } = document.currentScript.dataset;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// O aluno é quem entrou no site (conta.js guarda em "quem-v1"); o progresso fica neste aparelho, separado por aluno.
let quem = null; try { quem = JSON.parse(localStorage.getItem("quem-v1")); } catch {}
if (!quem) location.replace("../");
const jogador = { nome:quem?.nome || "", icone:quem?.icone || "", turma:quem?.ano ? `${quem.ano}º ano ${quem.letra}` : "" };
const CHAVE = INICIO_CHAVE + [quem?.tipo, quem?.nome, quem?.ano, quem?.letra, quem?.icone].filter(Boolean).join("-");
// niveis[n] = { melhor, passou }
let niveis = {}; try { niveis = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch {}
function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(niveis)); } catch {} }
// Todos começam no nível 1, de qualquer ano. Um nível só abre depois de passar por todos os anteriores.
const TODOS = Array.from({length:+QUANTOS},(_,i)=>i+1), aberto = n => TODOS.every(i => i >= n || niveis[i]?.passou);
const avisoFechado = () => `Passe primeiro pelo nível ${TODOS.find(n=>!niveis[n]?.passou)}.`;
const saudacao = () => { const nome=[jogador.nome,jogador.turma].filter(Boolean).join(", "); return nome ? `${jogador.icone} ${esc(nome)}. ` : ""; };
const pecasDosNiveis = cores => TODOS.map((n,i)=>{ const ok=aberto(n), m=niveis[n]; return `<button class="peca ${ok?"":"fechado"}" style="--c:${cores[i]}" data-a="nivel" data-v="${n}"><span class="num">${ok?n:"🔒"}</span>Nível ${n}<small>${m?.passou?"✓ ":""}${m?.melhor?m.melhor+" pontos":"&nbsp;"}</small></button>`; }).join("");
const botaoRanking = () => quem?.tipo==="livre" ? "" : `<button class="botao" data-a="ranking">🏆 Ranking</button>`;
// Guarda o resultado e manda para o banco. Devolve como estava antes.
function registrar(n, pontos, passou) {
  const antes=niveis[n]||{melhor:0,passou:false};
  niveis[n]={...antes,melhor:Math.max(antes.melhor,pontos),passou:antes.passou||passou}; salvar(); sincronizar().catch(()=>{});
  return antes;
}
// Junta o que está no aparelho com o que está no banco: vale sempre o melhor. Sem internet, fica para a próxima vez.
async function sincronizar() {
  if (quem?.tipo !== "aluno") return;
  const r = await conta.pedir("pontuar", { jogo:JOGO, nome:quem.nome, icone:quem.icone, niveis });
  for (const [n,v] of Object.entries(r.niveis)) { const m=niveis[n]; niveis[n]={ ...m, melhor:Math.max(v.melhor,m?.melhor||0), passou:v.passou||!!m?.passou }; }
  salvar();
}

/* ---------- ranking ---------- */
let aba="alunos", dadosRanking=null;
const topoRanking = `<div class="topo"><button class="botao" data-a="inicio">← Voltar</button><h2>Ranking</h2></div>`;
async function abrirRanking() {
  const tela=document.getElementById("tela"); tela.innerHTML=`<div class="pagina" id="rank">${topoRanking}<p>Buscando os pontos…</p></div>`; dadosRanking=null;
  const aqui=tela.firstChild;
  try { await sincronizar(); dadosRanking=await conta.pedir("ranking",{jogo:JOGO}); }
  catch(e) { if(aqui.isConnected) aqui.querySelector("p").textContent=e.semBanco?"O ranking ainda não está ligado.":e.message; return; }
  if(aqui.isConnected) mostrarRanking();
}
function mostrarRanking(v) {
  if(v) aba=v; const d=dadosRanking, prof=quem.tipo==="professor";
  const linha=(eu,pos,figura,cor,nome,sub,valor)=>`<li class="${eu?"eu":""}"><span class="pos">${pos}</span><span class="bicho" style="background:${cor}">${figura}</span><span>${esc(nome)}<small>${sub}</small></span><b>${valor}</b></li>`;
  const itens=aba==="alunos"
    ? d.alunos.map(a=>linha(a.eu,a.pontos?a.pos:"–",a.icone,a.cor==="rosa"?"#f7b2d9":"#8fd3f4",a.nome,a.niveis?`${a.niveis} ${a.niveis===1?UNIDADE+" completo":UNIDADES+" completos"}`:UNIDADE==="nível"?"Ainda no nível 1":`Nenhum ${UNIDADE} completo ainda`,a.pontos))
    : d.turmas.map(t=>linha(t.minha,t.pos,"🏫","transparent",`${d.ano}º ${t.letra}, turma de ${t.professor}`,`${t.jogaram} de ${t.alunos} já jogaram`,t.media));
  const explica=aba==="alunos"?`Turma do ${d.ano}º ano ${d.letra}. Vale a soma do melhor de cada ${UNIDADE}.${prof?"":" Aqui aparecem os cinco primeiros e você."}`:`Turmas do ${d.ano}º ano. Vale a média da turma inteira: quem ainda não jogou conta zero, então chame os colegas!`;
  document.getElementById("rank").innerHTML=`${topoRanking}<div class="abas">${[["alunos",prof?"Alunos da turma":"Minha turma"],["turmas","Turma contra turma"]].map(([v,t])=>`<button data-a="aba" data-v="${v}" aria-pressed="${aba===v}">${t}</button>`).join("")}</div><p>${explica}</p><ol class="lista">${itens.join("")||`<li style="display:block">Ninguém jogou ainda. Que tal ser o primeiro?</li>`}</ol>`;
}
