"use strict";
// Cada linha: palavra | tema | dica. No nível 1 a dica começa com uma figura.
// Letra com acento abre com a letra simples: A abre Á, Â e Ã; C abre Ç. Hífen e espaço já aparecem abertos.
const TEMAS = { A:"🐾 Animais", C:"🍽️ Comida", E:"🏫 Escola", N:"🌿 Natureza", K:"🏠 Casa", P:"🧍 Corpo e roupa", T:"🚗 Transporte", G:"👷 Gente e profissões", B:"🌎 Brasil e Roraima", X:"✨ Imaginação", I:"💡 Ideias", D:"⚽ Brincadeiras e festa" };
const NIVEIS = {
1:{ vidas:7, texto:`
gato|A|🐱 Mia e gosta de leite.
pato|A|🦆 Nada na lagoa e faz quá-quá.
sapo|A|🐸 Pula e mora perto da água.
vaca|A|🐮 Dá leite e faz muu.
galo|A|🐓 Canta bem cedo.
rato|A|🐭 É pequeno e adora queijo.
lobo|A|🐺 Uiva para a lua.
boi|A|🐂 É forte e come capim.
foca|A|🦭 Bate palma e equilibra bola.
leão|A|🦁 É o rei da floresta.
urso|A|🐻 É peludo e gosta de mel.
peru|A|🦃 Faz glu-glu.
uva|C|🍇 Nasce em cacho.
bolo|C|🎂 Tem vela no aniversário.
pão|C|🍞 Vem da padaria.
ovo|C|🥚 A galinha bota.
mel|C|🍯 A abelha faz.
suco|C|🧃 Bebida feita de fruta.
sopa|C|🍲 Come-se quente, com colher.
maçã|C|🍎 Fruta vermelha e redonda.
pera|C|🍐 Fruta verde que rima com cera.
sol|N|☀️ Ilumina o dia.
lua|N|🌙 Aparece à noite no céu.
flor|N|🌸 É cheirosa e tem pétalas.
mar|N|🌊 Tem ondas e água salgada.
fogo|N|🔥 É quente e queima.
bola|D|⚽ A gente chuta para fazer gol.
dado|D|🎲 Tem seis lados com bolinhas.
pipa|D|🪁 Voa presa numa linha.
casa|K|🏠 Lugar onde a gente mora.
cama|K|🛏️ Serve para dormir.
sofá|K|🛋️ Fica na sala, para sentar.
vela|K|🕯️ Dá luz quando a energia acaba.
moto|T|🏍️ É mais rápida que a bicicleta e faz barulho.
trem|T|🚂 Anda nos trilhos.
bota|P|👢 Protege o pé na lama.
mão|P|✋ Tem cinco dedos.
pé|P|🦶 Fica dentro do sapato.
boca|P|👄 Serve para falar e comer.
sino|E|🔔 Toca e faz blém-blém.
giz|E|Escreve no quadro da sala.
fada|X|🧚 Tem asas e varinha mágica.` },
2:{ vidas:7, texto:`
zebra|A|Parece um cavalo de pijama listrado.
macaco|A|Pula de galho em galho e adora banana.
coelho|A|Tem orelhas compridas e come cenoura.
girafa|A|Tem o pescoço mais comprido de todos.
cobra|A|Não tem pernas e rasteja no chão.
abelha|A|Trabalha na colmeia e faz mel.
jabuti|A|Leva a casa nas costas e anda devagar na mata.
tucano|A|Ave de bico enorme e colorido.
arara|A|Ave colorida: o nome é igual de trás para a frente.
onça|A|Felino pintado das matas do Brasil.
baleia|A|É gigante, mora no mar e não é peixe.
banana|C|Fruta amarela que se descasca com a mão.
tomate|C|É vermelho e vai na salada.
queijo|C|É feito de leite, e o rato adora.
pipoca|C|O milho estoura e vira isso.
açaí|C|Frutinha roxa da Amazônia, servida na tigela.
farofa|C|Farinha temperada que acompanha o churrasco.
caju|C|Fruta que tem a castanha do lado de fora.
limão|C|É verde e muito azedo.
lápis|E|Escreve e precisa ser apontado.
livro|E|Tem páginas e conta histórias.
régua|E|Serve para medir e fazer linha reta.
recreio|E|Hora de brincar e lanchar.
nuvem|N|Parece algodão no céu.
chuva|N|Cai do céu e molha tudo.
árvore|N|Tem tronco, galhos e folhas.
praia|N|Tem areia e fica na beira do mar.
floresta|N|Muitas árvores juntas, cheias de bichos.
buriti|N|Palmeira do lavrado que dá frutos.
janela|K|Abre para entrar vento e luz.
panela|K|Vai ao fogo para cozinhar.
espelho|K|Mostra você quando você olha.
chave|K|Abre a porta.
canoa|T|Barquinho movido a remo.
barco|T|Navega no rio e no mar.
avião|T|Voa levando pessoas.
sapato|P|A gente usa um em cada pé.
camisa|P|Roupa que tem mangas e gola.
nariz|P|Serve para sentir cheiro.
bruxa|X|Voa na vassoura.
dragão|X|Tem asas e solta fogo pela boca.
pirata|X|Procura tesouros no mar.` },
3:{ vidas:6, texto:`
cachorro|A|Late e é o melhor amigo da gente.
elefante|A|Tem tromba e é muito pesado.
formiga|A|É pequena, forte e anda em fila.
jacaré|A|Tem boca grande e toma sol na beira do rio.
tamanduá|A|Tem língua comprida e come formigas.
capivara|A|Roedor grande que adora tomar banho de rio.
morcego|A|Voa à noite e dorme de cabeça para baixo.
papagaio|A|Ave verde que repete o que a gente fala.
tubarão|A|Peixe grande e cheio de dentes.
piranha|A|Peixe de rio, com dentes afiados.
abacaxi|C|Fruta que usa coroa.
morango|C|Fruta vermelha com sementinhas por fora.
laranja|C|É fruta e também é cor.
tapioca|C|Feita de goma, vai à frigideira e leva recheio.
macaxeira|C|Raiz também chamada de mandioca ou aipim.
sorvete|C|É gelado e derrete rápido.
cenoura|C|Legume alaranjado que cresce debaixo da terra.
cupuaçu|C|Fruta da Amazônia, parente do cacau.
mochila|E|Vai nas costas, cheia de cadernos.
caderno|E|Tem linhas e folhas para escrever.
borracha|E|Apaga os erros do lápis.
merenda|E|Comida servida na hora do lanche.
tesoura|E|Corta papel.
igarapé|N|Riozinho que corre dentro da mata.
cachoeira|N|Água que cai lá do alto.
estrela|N|Brilha no céu de noite.
montanha|N|É muito alta e difícil de subir.
semente|N|A gente planta e nasce uma planta.
lavrado|B|Campo aberto e plano, típico de Roraima.
bandeira|B|A do Brasil é verde, amarela, azul e branca.
amazônia|B|A maior floresta tropical do mundo.
foguete|T|Leva astronautas ao espaço.
caminhão|T|Carrega cargas pela estrada.
dentista|G|Cuida dos dentes.
pescador|G|Trabalha com rede e anzol.
bombeiro|G|Apaga incêndios.
geladeira|K|Deixa a comida fria.
vassoura|K|Varre o chão.
cadeira|K|Tem quatro pernas e não anda.
fantasma|X|Usa lençol e assusta à noite.
sereia|X|Metade gente e metade peixe.
curupira|X|Protege a mata e tem os pés virados para trás.` },
4:{ vidas:6, texto:`
borboleta|A|Já foi lagarta antes de voar.
tartaruga|A|Põe ovos na areia e vive muitos anos.
crocodilo|A|Parente do jacaré, comum na África.
hipopótamo|A|Pesadão que passa o dia dentro da água.
rinoceronte|A|Tem chifre no nariz.
lagartixa|A|Anda pela parede e solta o rabo.
caranguejo|A|Anda de lado e tem pinças.
gafanhoto|A|Inseto verde que dá saltos enormes.
dinossauro|A|Viveu na Terra há milhões de anos.
melancia|C|Fruta grande, verde por fora e vermelha por dentro.
chocolate|C|Doce feito de cacau.
brigadeiro|C|Bolinha doce que não falta em festa.
macarrão|C|Massa comprida que se enrola no garfo.
castanha|C|A do Pará cresce dentro de um ouriço duro.
professora|G|Ensina a turma a ler e a escrever.
cientista|G|Faz experiências e descobertas.
astronauta|G|Viaja para fora da Terra.
cozinheiro|G|Prepara a comida no restaurante.
agricultor|G|Planta e colhe os alimentos.
enfermeira|G|Cuida dos doentes e aplica vacinas.
biblioteca|E|Lugar cheio de livros para emprestar.
dicionário|E|Livro que explica as palavras.
calendário|E|Mostra os dias e os meses do ano.
computador|E|Tem tela, teclado e mouse.
matemática|E|Matéria dos números e das contas.
geografia|E|Matéria dos mapas, países e lugares.
tempestade|N|Chuva muito forte, com raios e trovões.
arco-íris|N|Tem sete cores e aparece depois da chuva.
relâmpago|N|Clarão que vem antes do trovão.
primavera|N|Estação das flores.
bicicleta|T|Tem pedais e duas rodas.
helicóptero|T|Voa e fica parado no ar com sua hélice.
ambulância|T|Leva doentes com a sirene ligada.
submarino|T|Navega no fundo do mar.
boa vista|B|Capital de Roraima.
rio branco|B|Rio que passa pela capital de Roraima.
capoeira|B|Luta e dança ao som do berimbau.
festa junina|D|Tem quadrilha, fogueira e milho.
esconde-esconde|D|Um conta, e os outros somem.
amarelinha|D|Brincadeira de pular até chegar ao céu.
travesseiro|K|Fica embaixo da cabeça na hora de dormir.
lobisomem|X|Homem que vira bicho na lua cheia.` },
5:{ vidas:6, texto:`
guarda-chuva|K|Abre quando chove e fecha quando para.
quebra-cabeça|D|Muitas peças que formam uma figura.
beija-flor|A|Pequena ave que para no ar para beber néctar.
tamanduá-bandeira|A|Tem cauda enorme e peluda, e come formigas.
peixe-boi|A|Mamífero manso dos rios da Amazônia.
bicho-preguiça|A|Vive nas árvores e faz tudo bem devagar.
porco-espinho|A|Ninguém consegue abraçar este bicho.
onça-pintada|A|O maior felino das Américas.
monte roraima|B|Montanha de topo reto, na fronteira de três países.
rorainópolis|B|Município do sul de Roraima, onde fica a nossa escola.
rio amazonas|B|O maior rio do mundo em volume de água.
linha do equador|B|É imaginária, divide a Terra em norte e sul e passa por Roraima.
independência|B|O Brasil comemora no dia sete de setembro.
saci-pererê|X|Tem uma perna só e um gorro vermelho.
boto-cor-de-rosa|A|Golfinho de rio que tem até lenda.
chapeuzinho vermelho|X|Encontrou o lobo no caminho da casa da avó.
bela adormecida|X|Dormiu cem anos depois de furar o dedo.
branca de neve|X|Morou com sete anões.
fotossíntese|N|Como a planta produz seu alimento usando a luz.
biodiversidade|N|A variedade de seres vivos de um lugar.
sistema solar|N|O Sol e os planetas que giram em volta dele.
reciclagem|N|Transforma o lixo em coisa nova.
desmatamento|N|Quando derrubam as árvores da floresta.
ciclo da água|N|Chove, evapora e vira nuvem de novo.
pé de moleque|C|Doce de amendoim com nome de criança.
pão de queijo|C|Bolinha assada, famosa em Minas Gerais.
arroz com feijão|C|Dupla mais famosa do prato brasileiro.
salada de frutas|C|Mistura colorida, picada na tigela.
educação física|E|Aula de correr, jogar e se movimentar.
língua portuguesa|E|Matéria em que a gente estuda leitura e escrita.
microscópio|E|Aparelho que mostra o que o olho não vê.
experiência|E|O cientista faz uma para testar sua ideia.
multiplicação|E|Conta que tem tabuada.
responsabilidade|I|Cumprir o que é seu dever.
solidariedade|I|Ajudar quem precisa.
criatividade|I|Usar a imaginação para inventar.
curiosidade|I|Vontade de descobrir as coisas.
honestidade|I|Falar a verdade e devolver o que não é seu.
veterinário|G|Médico dos bichos.
paleontólogo|G|Estuda os fósseis dos dinossauros.
motorista de ônibus|G|Dirige e leva muita gente todos os dias.
cabo de guerra|D|Dois times puxam a mesma corda.` }
};
for (const n of Object.values(NIVEIS)) n.itens = n.texto.trim().split("\n").map(l => { const [palavra,tema,dica] = l.split("|"); return { palavra, tema:TEMAS[tema], dica }; });
