"use strict";
// Cada item: [palavra, figura]. Figura "*" = foto em figuras/<palavra sem acento>.webp; o resto é emoji.
const NIVEIS = [
  { nome:"3 letras", itens:[["UVA","*"],["OVO","🥚"],["SOL","☀️"],["LUA","🌙"],["BOI","🐂"],["PÃO","🍞"],["MEL","🍯"],["MÃO","✋"]] },
  { nome:"4 letras", itens:[["GATO","*"],["BOLA","*"],["MESA","*"],["PERA","*"],["COPO","*"],["KIWI","*"],["URSO","*"],["LEÃO","*"],["MAÇÃ","*"],["PATO","🦆"],["SAPO","🐸"],["VACA","🐮"],["BOLO","🎂"],["CASA","🏠"],["DADO","🎲"],["FOGO","🔥"],["SINO","🔔"],["TREM","🚂"],["FLOR","🌸"],["GALO","🐓"],["BOTA","👢"],["RATO","🐭"],["LOBO","🐺"]] },
  { nome:"5 letras", itens:[["PEIXE","*"],["ZEBRA","*"],["LIVRO","*"],["LÁPIS","*"],["PRATO","*"],["GARFO","*"],["MANGA","*"],["LIMÃO","*"],["MELÃO","*"],["MAMÃO","*"],["ARARA","*"],["RÉGUA","*"],["CARRO","🚗"],["AVIÃO","✈️"],["BARCO","⛵"],["NAVIO","🚢"],["NUVEM","☁️"],["COBRA","🐍"],["PORCO","🐷"],["TIGRE","🐯"],["CHAVE","🔑"],["MILHO","🌽"],["TÊNIS","👟"],["PIZZA","🍕"],["POLVO","🐙"]] },
  { nome:"6 letras", itens:[["BANANA","*"],["GIRAFA","*"],["MACACO","*"],["COELHO","*"],["ABELHA","*"],["CEREJA","*"],["CAVALO","🐴"],["TOMATE","🍅"],["SAPATO","👞"],["QUEIJO","🧀"],["ÁRVORE","🌳"],["CAMISA","👕"],["CORUJA","🦉"],["BALEIA","🐳"],["ÔNIBUS","🚌"],["PIPOCA","🍿"],["OVELHA","🐑"],["TRATOR","🚜"]] },
  { nome:"7 letras", itens:[["MORANGO","*"],["LARANJA","*"],["ABACAXI","*"],["MOCHILA","*"],["CADEIRA","*"],["CADERNO","*"],["TESOURA","*"],["RELÓGIO","*"],["PINGUIM","*"],["TUBARÃO","*"],["PÊSSEGO","*"],["ESTRELA","⭐"],["FOGUETE","🚀"],["GALINHA","🐔"],["SORVETE","🍦"],["CENOURA","🥕"]] },
  { nome:"8 letras ou mais", itens:[["ELEFANTE","*"],["CACHORRO","*"],["MELANCIA","*"],["TELEFONE","*"],["TARTARUGA","🐢"],["BORBOLETA","🦋"],["BICICLETA","🚲"],["CAMINHÃO","🚚"],["COMPUTADOR","🖥️"],["PRESENTE","🎁"],["CROCODILO","🐊"],["CHOCOLATE","🍫"],["AMBULÂNCIA","🚑"]] }
];
const arquivo = p => `figuras/${p.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()}.webp`;
