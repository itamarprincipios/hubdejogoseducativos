// Conteúdo do protótipo. O ponto separa sílabas: "pei.xe".
const NIVEIS = {
  1: { queda: 16, intervalo: 5, max: 2, maiusculas: true, itens: [
    ["bo.la","⚽"],["ga.to","🐱"],["pa.to","🦆"],["sa.po","🐸"],["ra.to","🐭"],["u.va","🍇"],["va.ca","🐮"],["bo.lo","🎂"],["o.vo","🥚"],["ca.sa","🏠"],["da.do","🎲"],["lu.a","🌙"],["fo.go","🔥"],["si.no","🔔"],["fa.da","🧚"],["ca.ma","🛏️"],["co.po","🥛"],["sol","☀️"],["pão","🍞"],["pé","🦶"],["mão","✋"],["rei","🤴"],["flor","🌸"],["boi","🐂"],["mel","🍯"]] },
  2: { queda: 14, intervalo: 4.5, max: 2, itens: [
    ["pei.xe","🐟"],["le.ão","🦁"],["ti.gre","🐯"],["ze.bra","🦓"],["nu.vem","☁️"],["ca.va.lo","🐴"],["ma.ca.co","🐵"],["ba.na.na","🍌"],["quei.jo","🧀"],["chu.va","🌧️"],["es.tre.la","⭐"],["li.vro","📖"],["ár.vo.re","🌳"],["bar.co","⛵"],["a.be.lha","🐝"],["co.e.lho","🐰"],["to.ma.te","🍅"],["sa.pa.to","👞"],["gi.ra.fa","🦒"],["fo.gue.te","🚀"],["mi.lho","🌽"],["cha.ve","🔑"],["por.co","🐷"],["car.ro","🚗"],["re.ló.gio","⌚"]] },
  3: { queda: 12, intervalo: 3.6, max: 3, especiais: true, itens: ["janela","cenoura","borracha","palhaço","mochila","fazenda","pássaro","número","família","história","galinha","desenho","música","laranja","caminho","escola","bola na rede","café com leite","chuva fina","a lua é bonita","o gato subiu no muro","livro de história"],
    textos: ["O sapo pulou na lagoa. A lua brilhou na água e o sapo cantou feliz.","O menino plantou uma semente. Choveu muito e nasceu uma flor amarela."] },
  4: { queda: 11, intervalo: 3.4, max: 3, especiais: true, itens: ["borboleta","bicicleta","computador","biblioteca","hipopótamo","aniversário","astronauta","tartaruga","chocolate","felicidade","tecnologia","fotografia","dinossauro","curiosidade","natureza","crocodilo","a tartaruga anda devagar","vamos andar de bicicleta","o livro conta uma aventura","hoje tem festa na escola"],
    textos: ["A tartaruga saiu cedo para ver o mar. No caminho, ajudou uma borboleta e ganhou uma nova amiga.","O astronauta olhou pela janela da nave. Lá longe, a Terra parecia uma bola azul no céu escuro."] },
  5: { queda: 13, intervalo: 4, max: 3, especiais: true, itens: ["guarda-chuva","beija-flor","arco-íris","couve-flor","guarda-roupa","responsabilidade","sustentabilidade","extraordinário","solidariedade","independência","conhecimento","desenvolvimento","oportunidade","a noite está estrelada","quem lê viaja sem sair do lugar","o vento forte balançou as árvores","a leitura abre muitas portas","cuidar da natureza é tarefa de todos"],
    textos: ["Na biblioteca da escola, Ana encontrou um mapa antigo. Cada livro aberto revelava uma pista, e a leitura virou uma grande aventura.","O rio nasce pequeno no alto da serra. Pelo caminho, recebe outras águas e chega ao mar largo e cheio de histórias."] }
};
const FIGURAS = ["🐱","⚽","🌞","🚗","🍎","🐸","🌸","🚀","⭐"];
const CORES = ["#ffd23f","#ff9f8a","#8fd3f4","#9be3a8","#f7b2d9","#ffc078"];
const TURMAS = { "1º A":1, "2º A":2, "3º A":3, "4º A":4, "5º A":5 };
// Todos os alunos abaixo são inventados.
function alunosFicticios() {
  const nomes = [["Lia","Beto","Nina","Caio","Duda","Téo","Maya","Ravi"],["Iara","Otto","Bia","Davi","Luna","Gael","Cora","Zeca"],["Malu","Enzo","Flora","Ian","Jade","Noel","Pilar","Tom"],["Aurora","Bento","Clara","Dante","Elis","Hugo","Íris","Joca"],["Kauê","Lara","Miro","Nara","Olavo","Rosa","Saulo","Vitória"]];
  const bichos = ["🦊","🐼","🦁","🐧","🐨","🐯","🦉","🐢"];
  const melhor = [1240,1090,930,810,660,520,390,0], antes = [1160,760,890,470,640,240,340,200];
  return nomes.flatMap((grupo, t) => grupo.map((nome, i) => ({
    id: `t${t+1}-${i}`, turma: Object.keys(TURMAS)[t], nome, avatar: bichos[(i+t)%8], cor: CORES[(i+t)%6],
    senha: [(i+t)%9,(i*2+3)%9,(i+t*2+5)%9], melhor: Math.max(0, melhor[(i*3+t)%8] + (melhor[(i*3+t)%8] ? t*7-i : 0)),
    anterior: antes[(i*3+t)%8] + t*5, partidas: melhor[(i*3+t)%8] ? 1+(i+t)%4 : 0, erros: {}
  })));
}
