"use strict";
// Versão com Vosk: troca só o "ouvido" do jogo. Tudo roda no aparelho; o áudio não é enviado nem gravado.
const ouvidoVosk = {
  modelo:null, carregando:null, aberto:null,
  // createModel da biblioteca pode esperar para sempre se o download falhar; aqui há erro e prazo.
  carregar() {
    const tentar=n=>this.baixar().catch(e=>{ if(n>1) return tentar(n-1); this.carregando=null; throw e; });
    return this.carregando ||= tentar(3);
  },
  baixar() {
    return new Promise((ok, falha) => {
      const m=new Vosk.Model(new URL("vosk/modelo-pt.tar.gz", location.href).href, -1);
      const erro=e=>{ clearTimeout(prazo); m.terminate(); falha(e); }, prazo=setTimeout(()=>erro(new Error("demorou demais")),120000);
      m.on("load",e=>{ if(!e.result) return erro(new Error("modelo inválido")); clearTimeout(prazo); ok(this.modelo=m); });
      m.on("error",e=>erro(new Error(e.error)));
    });
  },
  // O Vosk só pode responder com o que está nesta lista: palavras do ano, rivais parecidas ou "[unk]" (nenhuma delas).
  lista(ano) {
    const n=NIVEIS[ano], limpa=t=>t.toLowerCase().replace(/-/g," ").replace(/[^\p{L} ]/gu,"").trim(), s=new Set();
    for (const i of n.itens) { const t=limpa((Array.isArray(i)?i[0]:i).replaceAll(".","")); s.add(t); t.split(" ").forEach(p=>s.add(p)); (RIVAIS[t]||"").split(" ").filter(Boolean).forEach(r=>s.add(r)); }
    for (const t of n.textos||[]) limpa(t).split(/ +/).forEach(p=>s.add(p));
    return [...s, "[unk]"];
  },
  async abrirMicrofone() {
    const midia=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1}});
    const ctx=new AudioContext({sampleRate:16000}); await ctx.resume();
    const no=ctx.createScriptProcessor(2048,1,1); ctx.createMediaStreamSource(midia).connect(no); no.connect(ctx.destination);
    return {midia,ctx,no};
  },
  fecharMicrofone(a) { if(!a) return; a.no.onaudioprocess=null; a.midia.getTracks().forEach(t=>t.stop()); a.ctx.close().catch(()=>{}); },
  // aoOuvir(texto, final). Uma resposta parcial só vale se vier igual duas vezes seguidas.
  escutar(ano, aoOuvir) {
    const r=new this.modelo.KaldiRecognizer(16000, JSON.stringify(this.lista(ano))); let anterior="";
    const texto=t=>(t||"").replaceAll("[unk]","…").trim();
    r.on("partialresult",m=>{ const t=texto(m.result.partial); if(t && t===anterior) aoOuvir(t,false); anterior=t; });
    r.on("result",m=>{ anterior=""; const t=texto(m.result.text); if(t) aoOuvir(t,true); });
    return r;
  }
};

// Liga o Vosk no lugar do reconhecimento do navegador, com os mesmos nomes que o jogo já usa.
let escutaAtual=null, tentativa=0;
mic.ligar = async function() {
  if (!partida || this.querLigado) return;
  this.querLigado=true; const vez=++tentativa, p=partida, cancelado=()=>vez!==tentativa||p!==partida||p.acabou;
  const aviso=t=>{ const o=$("#ouvi"); if(o) o.textContent=t; };
  try {
    if (!ouvidoVosk.modelo) aviso("Carregando o ouvido do jogo… só demora na primeira vez.");
    try { await ouvidoVosk.carregar(); } catch { if(!cancelado()) { this.querLigado=false; semMicrofone("Não consegui carregar o Vosk."); } return; }
    if (cancelado()) return;
    aviso("Preparando o microfone…"); const a=await ouvidoVosk.abrirMicrofone();
    if (cancelado()) return ouvidoVosk.fecharMicrofone(a);
    ouvidoVosk.aberto=a;
    let i=0; const r=escutaAtual=ouvidoVosk.escutar(p.nivel,(texto,final)=>{ if(r===escutaAtual) ouvir(i,[texto],final); if(final) i++; });
    a.no.onaudioprocess=e=>{ if(r===escutaAtual) r.acceptWaveformFloat(new Float32Array(e.inputBuffer.getChannelData(0)), a.ctx.sampleRate); };
    p.novaEscuta(); luz(true);
  } catch (e) { console.error(e); if(!cancelado()) { this.desligar(); semMicrofone("O microfone não foi liberado."); } }
};
mic.desligar = function() { tentativa++; this.querLigado=false; const r=escutaAtual; escutaAtual=null; ouvidoVosk.fecharMicrofone(ouvidoVosk.aberto); ouvidoVosk.aberto=null; try { r?.remove(); } catch {} luz(false); };
// Já começa a carregar enquanto o aluno escolhe o nível.
ouvidoVosk.carregar().catch(()=>{});
