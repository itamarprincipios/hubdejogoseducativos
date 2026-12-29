"use strict";
// Os cinco lugares do quiz. Cada linha: código | nome com artigo | capital | dificuldade (1 a 3) | observação (opcional).
// O artigo monta a frase: "o Chile" vira "capital do Chile"; sem artigo, "Cuba" vira "capital de Cuba".
const LUGARES = [
  { nome:"Brasil", tipo:"estado", cor:"#9be3a8", itens:`
AC|o Acre|Rio Branco|2
AL|Alagoas|Maceió|2
AP|o Amapá|Macapá|2
AM|o Amazonas|Manaus|1
BA|a Bahia|Salvador|1
CE|o Ceará|Fortaleza|1
DF|o Brasil|Brasília|1|Ela fica no Distrito Federal.
ES|o Espírito Santo|Vitória|2
GO|Goiás|Goiânia|2
MA|o Maranhão|São Luís|2
MT|Mato Grosso|Cuiabá|2
MS|Mato Grosso do Sul|Campo Grande|3
MG|Minas Gerais|Belo Horizonte|1
PA|o Pará|Belém|1
PB|a Paraíba|João Pessoa|2
PR|o Paraná|Curitiba|1
PE|Pernambuco|Recife|1
PI|o Piauí|Teresina|2
RJ|o Rio de Janeiro|Rio de Janeiro|1
RN|o Rio Grande do Norte|Natal|2
RS|o Rio Grande do Sul|Porto Alegre|1
RO|Rondônia|Porto Velho|2
RR|Roraima|Boa Vista|1|É o nosso estado!
SC|Santa Catarina|Florianópolis|2
SP|São Paulo|São Paulo|1
SE|Sergipe|Aracaju|3
TO|o Tocantins|Palmas|2` },
  { nome:"América do Sul", tipo:"país", cor:"#ffd23f", itens:`
032|a Argentina|Buenos Aires|1
068|a Bolívia|Sucre|2|O governo fica em outra cidade, La Paz.
076|o Brasil|Brasília|1
152|o Chile|Santiago|1
170|a Colômbia|Bogotá|2
218|o Equador|Quito|2
328|a Guiana|Georgetown|2|É vizinha de Roraima.
600|o Paraguai|Assunção|1
604|o Peru|Lima|1
740|o Suriname|Paramaribo|3
858|o Uruguai|Montevidéu|1
862|a Venezuela|Caracas|1|É vizinha de Roraima.` },
  { nome:"América do Norte e Central", tipo:"país", cor:"#ff9f8a", itens:`
124|o Canadá|Ottawa|1
840|os Estados Unidos|Washington|1
484|o México|Cidade do México|1
192|Cuba|Havana|1
332|o Haiti|Porto Príncipe|2
388|a Jamaica|Kingston|2
214|a República Dominicana|Santo Domingo|2
591|o Panamá|Cidade do Panamá|1
188|a Costa Rica|San José|2
320|a Guatemala|Cidade da Guatemala|2
558|a Nicarágua|Manágua|2
340|Honduras|Tegucigalpa|3
222|El Salvador|San Salvador|2
084|Belize|Belmopã|3
044|as Bahamas|Nassau|3
780|Trinidad e Tobago|Porto de Espanha|3
052|Barbados|Bridgetown|3` },
  { nome:"Ásia", tipo:"país", cor:"#f7b2d9", itens:`
156|a China|Pequim|1
392|o Japão|Tóquio|1
356|a Índia|Nova Délhi|1
410|a Coreia do Sul|Seul|1
408|a Coreia do Norte|Pyongyang|2
764|a Tailândia|Bangkok|2
704|o Vietnã|Hanói|2
360|a Indonésia|Jacarta|2
608|as Filipinas|Manila|2
458|a Malásia|Kuala Lumpur|2
682|a Arábia Saudita|Riad|1
364|o Irã|Teerã|1
368|o Iraque|Bagdá|1
792|a Turquia|Ancara|1|Um pedaço dela fica na Europa.
004|o Afeganistão|Cabul|2
586|o Paquistão|Islamabad|2
050|Bangladesh|Daca|3
524|o Nepal|Katmandu|2
496|a Mongólia|Ulan Bator|3
398|o Cazaquistão|Astana|3
760|a Síria|Damasco|2
422|o Líbano|Beirute|2
400|a Jordânia|Amã|3
784|os Emirados Árabes Unidos|Abu Dhabi|2
634|o Catar|Doha|2
512|Omã|Mascate|3
887|o Iêmen|Saná|3
116|o Camboja|Phnom Penh|3
418|o Laos|Vientiane|3
104|Mianmar|Naypyidaw|3
064|o Butão|Timbu|3
860|o Uzbequistão|Tashkent|3
626|Timor-Leste|Díli|3|Lá também se fala português.` },
  { nome:"África", tipo:"país", cor:"#ffc078", itens:`
818|o Egito|Cairo|1
710|a África do Sul|Pretória|1|O país tem três capitais, e o presidente trabalha nesta.
024|Angola|Luanda|1|Lá também se fala português.
508|Moçambique|Maputo|1|Lá também se fala português.
566|a Nigéria|Abuja|1
504|o Marrocos|Rabat|1
404|o Quênia|Nairóbi|1
231|a Etiópia|Adis Abeba|2
288|Gana|Acra|2
686|o Senegal|Dacar|1
012|a Argélia|Argel|1
788|a Tunísia|Túnis|1
434|a Líbia|Trípoli|2
729|o Sudão|Cartum|2
728|o Sudão do Sul|Juba|3
180|a República Democrática do Congo|Kinshasa|2
178|o Congo|Brazzaville|3
120|Camarões|Iaundé|2
384|a Costa do Marfim|Yamoussoukro|3
466|o Mali|Bamako|2
562|o Níger|Niamei|3
148|o Chade|N'Djamena|3
834|a Tanzânia|Dodoma|2
800|Uganda|Campala|2
894|a Zâmbia|Lusaka|3
716|o Zimbábue|Harare|3
516|a Namíbia|Windhoek|3
072|Botsuana|Gaborone|3
450|Madagascar|Antananarivo|2
132|Cabo Verde|Praia|2|Lá também se fala português.
624|a Guiné-Bissau|Bissau|2|Lá também se fala português.
706|a Somália|Mogadíscio|2
646|Ruanda|Kigali|3
478|a Mauritânia|Nouakchott|3
204|o Benim|Porto Novo|3
768|o Togo|Lomé|3
854|Burkina Faso|Uagadugu|3
324|a Guiné|Conacri|3
694|Serra Leoa|Freetown|3
430|a Libéria|Monróvia|3
140|a República Centro-Africana|Bangui|3
266|o Gabão|Libreville|3
232|a Eritreia|Asmara|3
454|o Malaui|Lilongue|3` }
];
for (const l of LUGARES) l.itens = l.itens.trim().split("\n").map(x => { const [id,completo,capital,dif,obs=""] = x.split("|"), [,artigo="",nome] = completo.match(/^(?:(os|as|o|a) )?(.+)$/); return { id, artigo, nome, completo, capital, dif:+dif, obs, de:`${{o:"do",a:"da",os:"dos",as:"das"}[artigo]||"de"} ${nome}` }; });
