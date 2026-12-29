"use strict";
// Fala com api.php e lembra no aparelho quem entrou, para o tablet abrir mesmo sem internet.
const conta = {
  async pedir(acao, dados = {}) {
    let r, d;
    try { r = await fetch("/api.php", { method:"POST", headers:{ "Content-Type":"application/json", "X-Jogos":"1" }, body:JSON.stringify({ acao, ...dados }) }); d = await r.json(); }
    catch { throw Object.assign(new Error("Sem conexão. Confira a internet e tente de novo."), { offline:true }); }
    if (!r.ok) throw Object.assign(new Error(d.erro || "Algo deu errado."), d);
    if ("quem" in d) this.guardar(d);
    return d;
  },
  guardar(d) { try { d.quem ? localStorage.setItem("quem-v1", JSON.stringify(d.quem)) : localStorage.removeItem("quem-v1"); } catch {} },
  lembrado() { try { return JSON.parse(localStorage.getItem("quem-v1")); } catch { return null; } },
  // Sem internet vale o que o aparelho lembra.
  // Enquanto o cadastro não estiver ligado, os jogos ficam abertos ("livre").
  async quem() { try { return (await this.pedir("eu")).quem; } catch (e) { return e.semBanco ? { tipo:"livre" } : this.lembrado(); } },
  async sair() { await this.pedir("sair"); this.guardar({}); location.href = "./"; }
};
