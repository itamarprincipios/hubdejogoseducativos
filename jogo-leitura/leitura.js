// Correção da leitura: sem DOM, para poder ser testada à parte.
const NUMEROS = {"0":"zero","1":"um","2":"dois","3":"tres","4":"quatro","5":"cinco","6":"seis","7":"sete","8":"oito","9":"nove","10":"dez"};
const limpar = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
const partes = t => limpar(t).split(" ").filter(Boolean).map(p => NUMEROS[p] || p);
const vocabulario = new Set(Object.values(NIVEIS).flatMap(n => n.itens.flatMap(i => partes(i.texto))));
function distancia(a, b) {
  let ant = Array.from({length:b.length+1}, (_, i) => i);
  for (let i=1;i<=a.length;i++) { const l=[i]; for (let j=1;j<=b.length;j++) l[j]=Math.min(ant[j]+1,l[j-1]+1,ant[j-1]+(a[i-1]===b[j-1]?0:1)); ant=l; }
  return ant[b.length];
}
// Palavra curta: exata. Longa (7+ letras): tolera 1 letra, se o que foi ouvido não for outra palavra do jogo.
const mesmaPalavra = (ouvida, certa) => ouvida === certa || (certa.length >= 7 && !vocabulario.has(ouvida) && distancia(ouvida, certa) <= 1);
// Devolve onde a leitura termina em "ouvido" (lista de palavras), ou -1.
function acharLeitura(ouvido, alvo, inicio = 0) {
  const a = partes(alvo), junto = a.join("");
  for (let i=inicio;i<ouvido.length;i++) {
    if (a.length > 1 && a.length < 3 && ouvido[i] === junto) return i+1; // "guardachuva"
    let k=0, j=i, falhas=0;
    // "a abelha", "a aranha": as duas vogais viram um som só, então o primeiro "a" pode faltar.
    if (a.length > 2 && a[0].length === 1 && ouvido[i] !== a[0] && a[1][0] === a[0]) k=1; const folga = a.length >= 5 ? 1 : 0;
    while (k<a.length && j<ouvido.length) {
      if (mesmaPalavra(ouvido[j], a[k])) { k++; j++; }
      else if (k && falhas < folga) { falhas++; k++; if (!mesmaPalavra(ouvido[j], a[k] || "")) j++; }
      else break;
    }
    if (k >= a.length) return j;
  }
  return -1;
}
// Texto do chefe: devolve os índices lidos a partir de "pos", tolerando pular até 2 palavras.
function acompanharTexto(ouvido, texto, pos) {
  const lidas = [];
  for (const o of ouvido) for (let s=0;s<3 && pos+s<texto.length;s++) if (mesmaPalavra(o, texto[pos+s])) { lidas.push(pos+s); pos += s+1; break; }
  return { lidas, pos };
}
if (typeof module !== "undefined") module.exports = { partes, acharLeitura, acompanharTexto };
