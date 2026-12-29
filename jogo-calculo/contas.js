"use strict";
// Contas de cada nível. f vai de 0 (começo da partida, mais fácil) a 1 (fim, mais difícil).
const NIVEIS = {
  1: { queda: 15, intervalo: 5.5, max: 2, ops: ["+","−"] },
  2: { queda: 14, intervalo: 5, max: 2, ops: ["+","−"] },
  3: { queda: 14, intervalo: 4.5, max: 3, ops: ["+","−","×","÷"] },
  4: { queda: 14, intervalo: 4.5, max: 3, ops: ["+","−","×","÷"] },
  5: { queda: 15, intervalo: 4.5, max: 3, ops: ["+","−","×","÷"] }
};
const NOMES_OP = { "":"Misturado", "+":"Somar", "−":"Subtrair", "×":"Multiplicar", "÷":"Dividir" };
const inteiro = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const umDe = l => l[Math.floor(Math.random() * l.length)];
const GERAR = {
  1: { "+": f => { const t=inteiro(3, 5+Math.round(5*f)), a=inteiro(1,t-1); return [a,t-a]; },
       "−": f => { const a=inteiro(3, 5+Math.round(5*f)); return [a,inteiro(1,a-1)]; } },
  2: { "+": f => { if (Math.random()<f*.6) { const a=inteiro(1,8); return Math.random()<.5 ? [a*10,inteiro(1,9)] : [a*10,inteiro(1,9-a)*10]; } const t=inteiro(8,20), a=inteiro(Math.max(2,t-10),Math.min(10,t-2)); return [a,t-a]; },
       "−": f => { if (Math.random()<f*.6) { const a=inteiro(2,9); return [a*10,inteiro(1,a-1)*10]; } const a=inteiro(8,20); return [a,inteiro(2,Math.min(10,a-1))]; } },
  3: { "+": f => { const b=f<.5?inteiro(2,9):inteiro(11,40); return [inteiro(11,99-b),b]; },
       "−": f => { const b=f<.5?inteiro(2,9):inteiro(10,40); return [inteiro(b+5,99),b]; },
       "×": () => [umDe([2,3,4,5,10]),inteiro(2,10)],
       "÷": () => { const b=umDe([2,3,4,5,10]); return [b*inteiro(2,10),b]; } },
  4: { "+": f => { const b=f<.5?inteiro(5,30):inteiro(3,12)*10; return [inteiro(25,150),b]; },
       "−": f => { const b=f<.5?inteiro(5,30):inteiro(3,9)*10; return [inteiro(b+10,190),b]; },
       "×": f => Math.random()<f*.4 ? [inteiro(2,9)*10,inteiro(2,9)] : [inteiro(3,9),inteiro(3,10)],
       "÷": () => { const b=inteiro(2,9); return [b*inteiro(3,10),b]; } },
  5: { "+": f => f<.5 ? [inteiro(100,600),inteiro(2,30)*10] : [inteiro(20,120)*5,inteiro(5,70)*5],
       "−": f => { if (f>=.5) { const b=inteiro(5,70); return [inteiro(b+5,180)*5,b*5]; } const b=inteiro(2,30)*10; return [inteiro(b+20,900),b]; },
       "×": f => Math.random()<.3+f*.5 ? (Math.random()<.5 ? [inteiro(11,25),inteiro(2,5)] : [inteiro(2,9)*10,inteiro(3,9)]) : [inteiro(4,9),inteiro(4,9)],
       "÷": f => { const b=inteiro(3,9); return [b*(Math.random()<.2+f*.5 ? (Math.random()<.5?inteiro(11,20):inteiro(2,9)*10) : inteiro(4,10)),b]; } }
};
const CALCULAR = { "+":(a,b)=>a+b, "−":(a,b)=>a-b, "×":(a,b)=>a*b, "÷":(a,b)=>a/b };
function novaConta(nivel, op, f, evitar = () => false) {
  let c;
  for (let i=0; i<60; i++) {
    const o = op || umDe(NIVEIS[nivel].ops), [a,b] = GERAR[nivel][o](f);
    c = { texto:`${a} ${o} ${b}`, resposta:CALCULAR[o](a,b) };
    if (!evitar(c)) return c;
  }
  return c;
}
