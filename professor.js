"use strict";
const tela = document.getElementById("tela"), $ = s => tela.querySelector(s);
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const voltar = `<a class="voltar" href="./">← Voltar</a>`;
const erro = `<p class="erro" role="alert"></p>`;
let d = null;

const anoLetra = (ano, letra) => `
  <fieldset><legend>Ano</legend><div class="opcoes">${[1,2,3,4,5].map(a=>`<label><input type="radio" name="ano" value="${a}" required ${a===ano?"checked":""}><span>${a}º</span></label>`).join("")}</div></fieldset>
  <fieldset><legend>Turma</legend><div class="opcoes">${[..."ABCDEFGH"].map(l=>`<label><input type="radio" name="letra" value="${l}" required ${l===letra?"checked":""}><span>${l}</span></label>`).join("")}</div></fieldset>`;
const campoSenha = (rotulo, auto) => `<label>${rotulo}<span class="campo-senha"><input name="senha" type="password" minlength="6" maxlength="72" required autocomplete="${auto}"><button type="button" data-a="ver">Mostrar</button></span></label>`;

const telas = {
  cadastro() { tela.innerHTML = `${voltar}<header><h1>Cadastro do professor</h1></header>
    <form class="ficha" data-f="cadastrar">
      <label>Seu nome<input name="nome" maxlength="40" required autocomplete="name"></label>
      <label>Login<input name="login" minlength="3" maxlength="60" required autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="exemplo: maria.silva"></label>
      ${campoSenha("Senha (6 caracteres ou mais)", "new-password")}
      ${anoLetra()}
      <p>Anote seu login e sua senha para abrir seu painel de novo.</p>${erro}
      <button class="jogar">Criar cadastro</button>
    </form><p class="troca">Já tem cadastro? <button data-a="entrar">Entrar</button></p>`; },
  entrar() { tela.innerHTML = `${voltar}<header><h1>Painel do professor</h1></header>
    <form class="ficha" data-f="entrar">
      <label>Login<input name="login" required autocomplete="username" autocapitalize="none" spellcheck="false"></label>
      ${campoSenha("Senha", "current-password")}${erro}
      <button class="jogar">Entrar</button>
    </form><p class="troca">Primeira vez aqui? <button data-a="cadastro">Criar cadastro</button></p>`; },
  turma() { const q = d.quem; tela.innerHTML = `${voltar}<header><h1>${q.ano}º ano ${esc(q.letra)}</h1><p>Turma de ${esc(q.nome)}</p></header>
    <form class="ficha incluir" data-f="aluno"><label>Nome do aluno<input name="nome" maxlength="20" required autocomplete="off" autocapitalize="words" placeholder="só o primeiro nome"></label>
      <div class="fila2"><button class="mais rosa" name="cor" value="rosa">+ Adicionar menina</button><button class="mais azul" name="cor" value="azul">+ Adicionar menino</button></div>${erro}</form>
    <p id="quantos"></p><ul class="alunos"></ul>
    <a class="jogar" href="jogos.html">Jogar</a>
    <details class="ficha"><summary>Mudar o ano ou a letra da turma</summary><form data-f="turma">${anoLetra(q.ano, q.letra)}${erro}<button class="mais">Salvar</button></form></details>
    <p class="troca"><button data-a="sair">Sair do painel</button></p>`; telas.lista(); },
  lista() {
    const n = d.alunos.length; $("#quantos").textContent = n ? `${n} ${n===1?"aluno":"alunos"}. O número é a senha: o aluno entra com o nome e ela.` : "O ícone e a senha de cada aluno aparecem aqui, sozinhos.";
    $(".alunos").innerHTML = d.alunos.map(a=>`<li><span class="bicho ${a.cor}" aria-hidden="true">${a.icone}</span><b>${esc(a.nome)}</b><span class="codigo" aria-label="Senha ${a.senha}">${a.senha}</span><button data-a="tirar" data-v="${a.id}" aria-label="Tirar ${esc(a.nome)}">✕</button></li>`).join("");
  }
};
const abrir = nome => { telas[nome](); scrollTo(0,0); };
function falhou(e, lugar) { if (e.entrar) return abrir("entrar"); if (lugar) lugar.textContent = e.message; else alert(e.message); }

tela.addEventListener("submit", async ev => {
  ev.preventDefault(); const f = ev.target, acao = f.dataset.f, aviso = f.querySelector(".erro"), b = ev.submitter || f.querySelector("button:not([type=button])");
  if (b.disabled) return; aviso.textContent = ""; b.disabled = true;
  try {
    d = await conta.pedir(acao, { ...Object.fromEntries(new FormData(f)), ...(b.name && { [b.name]:b.value }) });
    if (acao === "aluno") { telas.lista(); f.reset(); f.nome.focus(); $(".alunos").lastElementChild.scrollIntoView({ block:"nearest" }); }
    else abrir("turma");
  } catch (e) { falhou(e, aviso); } finally { b.disabled = false; }
});
const acoes = {
  cadastro: () => abrir("cadastro"), entrar: () => abrir("entrar"),
  ver(b) { const i = b.previousElementSibling, mostra = i.type === "password"; i.type = mostra ? "text" : "password"; b.textContent = mostra ? "Esconder" : "Mostrar"; },
  async tirar(b) {
    if (!b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = "Tirar?"; setTimeout(()=>{ delete b.dataset.certeza; b.textContent = "✕"; }, 3000); return; }
    d = await conta.pedir("tirarAluno", { id:b.dataset.v }); telas.lista();
  },
  sair: () => conta.sair()
};
// Enter não escolhe entre menina e menino: é preciso tocar no botão.
tela.addEventListener("keydown", ev => { if (ev.key === "Enter" && ev.target.closest(".incluir input")) ev.preventDefault(); });
tela.addEventListener("click", async ev => { const b = ev.target.closest("[data-a]"); if (!b) return; try { await acoes[b.dataset.a](b); } catch (e) { falhou(e, $(".erro")); } });

(async () => {
  try { d = await conta.pedir("eu"); } catch (e) { tela.innerHTML = `${voltar}<header><h1>Sem conexão</h1><p>${esc(e.message)}</p></header>`; return; }
  if (d.quem?.tipo === "professor") abrir("turma"); else abrir(location.hash === "#entrar" ? "entrar" : "cadastro");
})();
