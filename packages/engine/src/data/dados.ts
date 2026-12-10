// =====================================================================
//  CARTA NA MANGA — DADOS (fonte única: o jogo e os scripts de foto leem daqui)
//
//  ✏️  Para editar: cada jogador é  "POS1/POS2:Nome:Overall"
//      - a 1ª posição é a principal; as outras são onde ele também joga
//      - Posições: GOL, LD, LE, ZAG, VOL, MC, MEI, PE, PD, ATA
//  Os testes (npm test) validam tudo: posições, overall entre 40 e 99, etc.
// =====================================================================

// Cores e "uniforme" da carta de cada clube (sem escudo):
//   kit: liso | aros (listras horizontais) | listras | listras-finas | tricolor | faixa (diagonal) | faixa-h (faixa no peito)
//   c1 = cor principal, c2 = segunda cor, c3 = terceira cor (tricolores e faixas)
export const CLUBS: Record<string, { n: string; c1: string; c2: string; c3?: string; kit: string }> = {
  FLA: { n: 'Flamengo', c1: '#c8102e', c2: '#141414', kit: 'aros' },
  PAL: { n: 'Palmeiras', c1: '#00703c', c2: '#ffffff', kit: 'liso' },
  COR: { n: 'Corinthians', c1: '#f4f4f4', c2: '#141414', c3: '#141414', kit: 'faixa-h' },
  SAO: { n: 'São Paulo', c1: '#ffffff', c2: '#d71920', c3: '#141414', kit: 'faixa-h' },
  BOT: { n: 'Botafogo', c1: '#141414', c2: '#ffffff', kit: 'listras' },
  FLU: { n: 'Fluminense', c1: '#8a0b2e', c2: '#00663d', c3: '#ffffff', kit: 'tricolor' },
  CAM: { n: 'Atlético-MG', c1: '#141414', c2: '#ffffff', kit: 'listras-finas' },
  CRU: { n: 'Cruzeiro', c1: '#0033a0', c2: '#ffffff', kit: 'liso' },
  INT: { n: 'Internacional', c1: '#e30613', c2: '#ffffff', kit: 'liso' },
  GRE: { n: 'Grêmio', c1: '#0d80bf', c2: '#141414', c3: '#ffffff', kit: 'tricolor' },
  VAS: { n: 'Vasco', c1: '#141414', c2: '#ffffff', kit: 'faixa' },
  BAH: { n: 'Bahia', c1: '#ffffff', c2: '#0057a8', c3: '#e30613', kit: 'faixa-h' },
  SAN: { n: 'Santos', c1: '#f4f4f4', c2: '#141414', kit: 'liso' },
  CAP: { n: 'Athletico-PR', c1: '#d50000', c2: '#141414', kit: 'listras' },
  CFC: { n: 'Coritiba', c1: '#ffffff', c2: '#00684a', c3: '#00684a', kit: 'faixa-h' },
  CHA: { n: 'Chapecoense', c1: '#1f9d4d', c2: '#ffffff', kit: 'liso' },
  REM: { n: 'Remo', c1: '#0a2a66', c2: '#ffffff', kit: 'liso' },
  MIR: { n: 'Mirassol', c1: '#ffd200', c2: '#1a7a3c', c3: '#1a7a3c', kit: 'faixa-h' },
  RBB: { n: 'Bragantino', c1: '#ffffff', c2: '#d6001c', c3: '#0b1e3d', kit: 'faixa-h' },
  VIT: { n: 'Vitória', c1: '#c4161c', c2: '#141414', kit: 'aros' },
  // usado só pela reserva de emergência
  BASE: { n: 'Categoria de base', c1: '#555555', c2: '#999999', kit: 'liso' },
};

// Os 20 clubes da Série A 2026. Elencos conferidos na Wikipédia (seções de elenco atual, set.–nov. de 2026).
// Overalls são estimativas — ajuste à vontade.
export const ELENCOS: Record<string, string> = {
  FLA: 'GOL:Rossi:85,GOL:Andrew:78,LD:Varela:85,LD:Emerson Royal:83,LE/PE:Ayrton Lucas:83,LE/ZAG:Alex Sandro:85,ZAG/VOL:Léo Ortiz:86,ZAG:Léo Pereira:89,ZAG/LD/VOL:Danilo:85,ZAG:Vitão:82,ZAG:João Victor:78,VOL:Erick Pulgar:86,VOL/MC:Evertton Araújo:82,MC/VOL:Jorginho:87,MC/VOL:Saúl:82,MC/MEI:Lucas Paquetá:87,MC/MEI:De la Cruz:82,MEI/PE:Arrascaeta:88,MEI/PE:Carrascal:85,ATA:Pedro:89,PE/ATA:Bruno Henrique:84,PD/PE:Luiz Araújo:82,PD/PE/ATA:Plata:84,PE/PD:Samuel Lino:87',
  PAL: 'GOL:Carlos Miguel:88,GOL:Marcelo Lomba:79,LD:Giay:88,LD/LE:Khellven:82,LE:Piquerez:86,LE:Jefté:80,ZAG:Gustavo Gómez:89,ZAG:Murilo:87,ZAG:Barboza:87,ZAG/LE:Bruno Fuchs:83,ZAG:Benedetti:79,VOL:Marlon Freitas:86,VOL:Emiliano Martínez:83,MC/VOL:Lucas Evangelista:84,MC/MEI:Andreas Pereira:87,MEI/PE:Maurício:87,ATA:Vitor Roque:88,ATA/MEI:Flaco López:90,PD/PE:Jhon Arias:89,PE/PD:Ramón Sosa:85,PE/PD/MEI:Felipe Anderson:84,ATA/PE/PD:Paulinho:84',
  COR: 'GOL:Hugo Souza:86,GOL:Felipe Longo:77,LD:Matheuzinho:83,LD:Pedro Milans:78,LE:Angileri:80,LE:Matheus Bidu:85,ZAG:Gabriel Paulista:83,ZAG:André Ramalho:82,ZAG:Gustavo Henrique:85,ZAG:João Pedro:82,VOL:Raniele:83,VOL:André:85,VOL/MC:Allan:81,MC/VOL:Breno Bidon:85,MC/VOL:Charles:79,MC/MEI:Alex Santana:77,MEI/PD:Rodrigo Garro:85,MEI/PD:Jesse Lingard:81,MEI/PE:Zakaria:82,MEI/PE:Vitinho:82,PD/MC:André Carrillo:83,ATA/PE/MEI:Memphis Depay:88,ATA:Yuri Alberto:88,ATA:Pedro Raul:80,PE/PD:Kaio César:84',
  SAO: 'GOL:Rafael:83,GOL:Carlos Coronel:77,LD:Cédric:83,LD:Lucas Ramon:80,LD:Aurélio Buta:78,LE:Wendell:81,LE:Enzo Díaz:82,ZAG:Arboleda:85,ZAG:Rafael Tolói:80,ZAG:Sabino:82,ZAG:Domingos Duarte:78,VOL:Pablo Maia:84,VOL/MC:Bobadilla:81,MC/VOL:Marcos Antônio:83,MEI/PE:Cauly:82,PD/MEI/ATA:Lucas Moura:87,ATA:Calleri:87,ATA:André Silva:82,ATA/MEI:Luciano:88,PE/PD:Artur:84,PE/PD:Tetê:79,PE/PD:Ferreirinha:81,PD/PE:Victor Sá:78',
  BOT: 'GOL:Gabriel Batista:83,GOL:Warleson:77,LD:Vitinho:83,LD:Mateo Ponte:79,LE:Alex Telles:84,LE/ZAG:Marçal:83,ZAG:Ferraresi:82,ZAG:Arthur:78,ZAG:Kaio:78,MC/VOL:Cristian Medina:81,VOL/MC:Danilo Santos:88,MC/MEI:Edenilson:82,MEI:Montoro:85,MEI/PE:Jordan Barrera:79,PD/PE:Ziyech:81,PE/PD:Matheus Martins:81,PE/ATA:Júnior Santos:82,PE/PD:José Kadir:79,ATA:Arthur Cabral:84,ATA:Tiquinho:82,ATA:Danilo:78',
  FLU: 'GOL:Fábio:88,GOL:Vitor Eudes:79,LD:Samuel Xavier:83,LD/LE:Guga:84,LD:Julián Millán:79,LE:Guilherme Arana:84,LE:Renê:82,ZAG:Thiago Silva:90,ZAG:Ignácio:83,ZAG/LE:Freytes:82,ZAG:Igor Rabello:81,MC/VOL:Martinelli:86,MC/VOL:Hércules:85,VOL/MC:Otávio:81,MC/MEI:Nonato:80,MEI:Ganso:84,MEI/PE:Lucho Acosta:84,MC/MEI/PE:Alisson:83,PD/MEI:Savarino:85,ATA/PD:Hulk:87,ATA:Germán Cano:85,ATA:John Kennedy:83,ATA:Rodrigo Castillo:79,PD/PE:Canobbio:83,PD/PE:Kevin Serna:83,PE:Soteldo:82',
  CAM: 'GOL:Everson:84,GOL:Gabriel Delfim:80,LD:Angelo Preciado:82,LD:Natanael:79,LE:Renan Lodi:84,ZAG:Lyanco:84,ZAG:Leonardo:78,ZAG:Vitor Hugo:81,ZAG:Ruan:80,ZAG:Vitão:80,VOL/MC:Fred:86,VOL:Alan Franco:84,VOL/MC:Castaño:80,MC/VOL:Alexsander:80,MC/VOL:Maycon:84,MC/MEI:Igor Gomes:82,MC:Tomás:79,MEI/PE:Gustavo Scarpa:85,MEI/PE:Bernard:84,MEI/PE:Reinier:83,PD/PE:Cuello:85,PE/PD:Dudu:83,PE/PD:Alan Minda:81,ATA:Cassierra:82,ATA:Thiago Borbas:80',
  CRU: 'GOL:Cássio:85,GOL:Léo Aragão:79,LD:William:83,LD:Fagner:83,LE:Matías Viña:84,LE:Gabriel Rojas:80,ZAG:Fabrício Bruno:86,ZAG:Villalba:83,ZAG:Jonathan Jesus:85,ZAG:João Marcelo:80,VOL/MC:Lucas Romero:84,VOL/MC:Lucas Silva:81,MC/VOL:Gerson:87,MC/MEI:Matheus Henrique:84,MEI/PD:Matheus Pereira:89,ATA:Kaio Jorge:89,ATA/PD:Luciano Rodríguez:80,PE/PD:Sinisterra:82,PD/PE:Gabriel Pec:83,PD/PE:Wanderson:82,PE:Arroyo:84,PE/PD:Wesley:83,PD:Marquinhos:81',
  INT: 'GOL:Sergio Rochet:82,GOL:Anthoni:82,LD:Aguirre:82,LE:Bernabei:84,LE:Matheus Bahia:82,ZAG:Maripán:79,ZAG:Félix Torres:78,ZAG:Mercado:83,ZAG:Juninho:80,VOL:Villagra:83,VOL/MC:Thiago Maia:83,MC/VOL:Bruno Henrique:82,MEI:Alan Patrick:86,PD/PE:Carbonero:84,PE/PD:Vitinho (INT):84,PE/PD:Kayky:81,PE/PD:Eliasson:79,ATA:Alerrandro:81,ATA:Sanabria:81',
  GRE: 'GOL:Weverton:88,GOL:Gabriel Grando:76,LD:João Pedro:79,LD:Marcos Rocha:82,LE:Marlon:83,LE:Caio Paulista:81,ZAG:Kannemann:82,ZAG:Balbuena:80,ZAG:Wagner Leonardo:80,ZAG:Gustavo Martins:80,VOL:Villasanti:83,VOL/MC:Dodi:79,VOL/MC:Noriega:80,MC/VOL:Nardoni:79,MC/VOL:Danilo Barbosa:79,MC/MEI:Krovinović:83,ATA:Braithwaite:82,ATA:Carlos Vinícius:86,PE/PD:Pavón:84,PE/PD:Amuzu:84,PD/PE:Enamorado:80,PE:Jovane Cabral:77',
  VAS: 'GOL:Léo Jardim:83,GOL:Daniel Fuzato:77,LD:Puma Rodríguez:83,LD:Paulo Henrique:83,LE:Lucas Piton:83,LE:Cuiabano:85,ZAG:Saldivia:83,ZAG:Carlos Cuesta:82,ZAG:Robert Renan:84,ZAG:Lucas Freitas:81,VOL:Santiago Sosa:85,VOL/MC:Thiago Mendes:88,VOL/MC:Jair:82,MC/VOL:Tchê Tchê:83,MEI:Lescano:87,PE/PD/MEI:Nuno Moreira:83,PE/PD:Andrés Gómez:84,PD/PE:Hinestroza:81,PD/PE:Adson:81,PD/PE:Johan Rojas:79,ATA/PE:Colidio:83,ATA/PD:David:79,ATA:Brenner:80',
  BAH: 'GOL:Guido Herrera:77,GOL:Ronaldo:81,LD:Gómez:80,LD:Zé Guilherme:76,LE:Luciano Juba:87,ZAG:Kanu:82,ZAG:David Duarte:83,ZAG:Marco Moreno:78,VOL/MC:Acevedo:80,MC/VOL:Jean Lucas:84,MC/VOL:Caio Alexandre:83,MC/MEI:Rodrigo Nestor:85,MEI/PD/MC:Everton Ribeiro:86,MEI/PE:Michel Araújo:82,PE/PD/ATA:Ademir:80,PD/PE:Erick Pulga:84,ATA:Willian José:82,ATA:Alejo:80,ATA:Everaldo:79',
  SAN: 'GOL:Gabriel Brazão:83,GOL:Diógenes:80,LD:Igor Vinícius:79,LD:Rodinei:83,LE:Escobar:79,ZAG:Lucas Veríssimo:83,ZAG:Luan Peres:80,ZAG/VOL:Willian Arão:80,VOL:Christian Oliva:81,VOL:Gustavinho:82,MC/VOL:Arthur:84,MC/VOL:João Schmidt:78,MC/VOL/MEI:Gabriel Bontempo:86,MEI/PE/ATA:Neymar:90,MEI/MC:Coutinho:84,MEI/PE:Miguelito:80,MEI/MC/ATA:Thaciano:79,PD/MEI:Rollheiser:83,PE/LE:Barreal:82,PE/PD:Everton:82,PE/ATA:Rony:81,PD/PE:Caballero:77,ATA:Gabriel Barbosa:88',
  // --- clubes menores: elenco mais enxuto ---
  CAP: 'GOL:Santos:82,GOL:Mycael:79,LD:Gilberto:82,LD:Gastón Benavídez:82,LE:Lucas Esquivel:83,LE/ZAG:Léo:78,ZAG:Terán:79,ZAG:Arthur Dias:84,VOL:Portilla:80,VOL/MC:Felipinho:78,MC:João Cruz:79,MEI:Zapelli:78,MEI/PD:Alejandro García:78,PE/PD:Kerwin Vargas:81,PD/PE:Mendoza:83,ATA:Kevin Viveros:88,PD:Leozinho:84',
  CFC: 'GOL:Pedro Morisco:84,GOL:Keiller:75,LD:Tinga:79,LD:Bustos:78,LE:F. Jonatan:77,LE:Bruno Melo:77,ZAG:Maicon:76,ZAG:Rodrigo Moledo:80,ZAG:Thiago Santos:79,VOL:Sebastián Gómez:77,VOL/MC:Nicolás Fonseca:76,MC/MEI:Josué:85,PE/PD:Lucas Ronier:79,PD/PE:Brian Ocampo:76,PE/ATA:Keno:78,PE:Breno Lopes:81,ATA:Pedro Rocha:80,ATA:Renato:76',
  CHA: 'GOL:Anderson:70,GOL:Gabriel:66,LD:Mancha:70,LE:Bruno Pacheco:71,ZAG:R. Thyere:72,ZAG:Edu Doma:71,ZAG:Victor Caetano:70,VOL:Vinicius Balieiro:70,MC/VOL:Robert:71,MC/MEI:Camilo:72,MEI:Giovanni Augusto:72,PE/PD:Marcinho:72,PD/PE:Dylan:71,PD/PE:Garcez:70,ATA:Franco Rossi:70',
  REM: 'GOL:Marcelo Rangel:72,GOL:Alexandre:66,LD/PD:Yago Pikachu:72,LD:Marcelinho:69,LE:Mayk:70,ZAG:Marllon:73,ZAG:Zé Ivaldo:73,ZAG:Léo Andrade:70,VOL:Zé Welison:71,VOL/MC:Leonel Picco:71,MC:Patrick:72,MEI:Vitor Bueno:72,PE/PD:Jajá:70,ATA:Gabriel Taliari:70,ATA:Eduardo Melo:69',
  MIR: 'GOL:Walter:82,GOL:Alex Muralha:78,LD:Daniel Borges:80,LE:Reinaldo:84,LE:Victor Luis:81,ZAG:João Victor:82,ZAG:Willian Machado:82,ZAG:Lucas Oliveira:79,VOL:Neto Moura:80,VOL:José Aldo:78,MC/MEI:Chico Kim:81,MEI:Shaylon:81,PE/PD:Negueba:80,PD/PE:Gustavo Silva:81,PD:Fernandinho:80,ATA:Alesson:81,ATA:André Luis:79',
  RBB: "GOL:Cleiton:80,GOL:Tiago Volpi:80,LD:Andrés Hurtado:79,LD:Agustín Sant'Anna:81,LE:J. Capixaba:84,LE:Vanderlan:81,ZAG:Eduardo:78,ZAG:Guzmán Rodríguez:78,ZAG:Alix Vinicius:82,VOL:Fabinho:79,VOL/MC:Gabriel:82,MC/VOL:Matheus Fernandes:78,MC:Eric Ramires:83,MEI:Rodriguinho:79,PD/PE:Henry Mosquera:80,PE/PD:Vinicinho:78,PE/PD:Lucas Barbosa:81,ATA/PD:Wallace Yan:84,ATA:Isidro Pitta:81,ATA:Sasha:83",
  VIT: 'GOL:Lucas Arcanjo:74,GOL:Yuri Sena:68,LD:Ramon:71,LD:Emanuel Brítez:71,LE:Luan Cândido:73,LE:Jamerson:71,ZAG:Cacá:74,ZAG:Camutanga:72,VOL:Gabriel Baralhas:72,VOL/MC:Walace:75,MC:Rúben Ismael:71,MC:Emmanuel Martínez:71,MEI:Matheuzinho:72,PD/PE:Marinho:74,PE/PD:Osvaldo:72,PD:Erick:72,ATA:Renato Kayzer:74',
};

// Lendas: aparecem na FASE DAS LENDAS (depois da montagem).
// Faixas: LENDA 88+ · ÍDOLO 82–87 · FOLCLÓRICO até 81  (é uma aposta!)
// Formato: [nome, 'POS1/POS2', overall, clube]  (sem ano: a carta mostra só nome e clube)
export const LENDAS: ReadonlyArray<readonly [name: string, positions: string, ovr: number, club: string]> = [
  // GOLEIROS
  ['Rogério Ceni', 'GOL', 99, 'SAO'],
  ['Marcos', 'GOL', 98, 'PAL'],
  ['Dida', 'GOL', 97, 'COR'],
  ['Jefferson', 'GOL', 97, 'BOT'],
  ['Victor', 'GOL', 96, 'CAM'],
  ['Zetti', 'GOL', 97, 'SAO'],
  ['Fernando Prass', 'GOL', 94, 'PAL'],
  ['Clemer', 'GOL', 94, 'INT'],

  // LATERAIS DIREITOS
  ['Cafu', 'LD', 98, 'SAO'],
  ['Jorginho', 'LD', 96, 'FLA'],
  ['Nelinho', 'LD', 97, 'CRU'],
  ['Zé Maria', 'LD', 96, 'COR'],
  ['Leandro', 'LD', 96, 'FLA'],
  ['Carlos Alberto Torres', 'LD', 99, 'SAN'],

  // LATERAIS ESQUERDOS
  ['Júnior', 'LE/MC', 98, 'FLA'],
  ['Roberto Carlos', 'LE', 99, 'PAL'],
  ['Leonardo', 'LE/MC', 97, 'FLA'],
  ['Sorín', 'LE/MC', 96, 'CRU'],
  ['Zé Roberto', 'LE/MC', 97, 'PAL'],

  // ZAGUEIROS
  ['Gamarra', 'ZAG', 98, 'COR'],
  ['Lugano', 'ZAG', 96, 'SAO'],
  ['Miranda', 'ZAG', 95, 'SAO'],
  ['Mozer', 'ZAG', 94, 'FLA'],
  ['Ricardo Rocha', 'ZAG', 93, 'SAO'],
  ['Réver', 'ZAG', 91, 'CAM'],
  ['Dedé', 'ZAG', 98, 'VAS'],
  ['Leonardo Silva', 'ZAG', 90, 'CAM'],
  ['Chicão', 'ZAG', 89, 'COR'],
  ['Júnior Baiano', 'ZAG', 80, 'FLA'],
  ['Gum', 'ZAG', 79, 'FLU'],
  ['Índio', 'ZAG', 78, 'INT'],
  // VOLANTES
  ['Falcão', 'VOL/MC', 99, 'INT'],
  ['Andrade', 'VOL', 87, 'FLA'],
  ['Dunga', 'VOL', 97, 'INT'],
  ['Gilberto Silva', 'VOL/ZAG', 85, 'CAM'],
  ['Felipe Melo', 'VOL', 83, 'PAL'],
  ['Mineiro', 'VOL', 82, 'SAO'],
  ['Ralf', 'VOL', 81, 'COR'],
  ['Josué', 'VOL', 81, 'SAO'],
  ['Amaral', 'VOL', 78, 'PAL'],
  // MEIAS CENTRAIS
  ['Hernanes', 'MC/VOL', 95, 'SAO'],
  ['Elias', 'MC/VOL', 84, 'COR'],
  ['Renato Augusto', 'MC/MEI', 96, 'COR'],
  ['Zinho', 'MC/PE', 94, 'PAL'],
  ['Elano', 'MC/PD', 83, 'SAN'],
  ['Tinga', 'MC/VOL', 80, 'INT'],
  ['Ibson', 'MC/VOL', 77, 'FLA'],
  // MEIAS (armadores)
  ['Zico', 'MEI', 99, 'FLA'],
  ['R10 Galo', 'MEI/PE', 99, 'CAM'],
  ['Alex', 'MEI', 97, 'CRU'],
  ['Raí', 'MEI/MC', 97, 'SAO'],
  ['Marcelinho', 'MEI/PD', 97, 'COR'],
  ['Juninho', 'MEI/MC', 98, 'VAS'],
  ['Pet', 'MEI/PD', 95, 'FLA'],
  ["D'Ale", 'MEI/PE', 95, 'INT'],
  ['Conca', 'MEI/PD', 88, 'FLU'],
  ['Djalminha', 'MEI', 94, 'PAL'],
  ['Bobô', 'MEI/MC', 87, 'BAH'],
  ['Valdivia', 'MEI', 85, 'PAL'],
  ['Thiago Neves', 'MEI/PD', 84, 'FLU'],
  ['Jadson', 'MEI/PD', 81, 'COR'],
  // PONTAS
  ['Denílson', 'PE', 86, 'SAO'],
  ['Edílson', 'PE/ATA', 87, 'COR'],
  ['Renato', 'PD/ATA', 96, 'GRE'],
  ['Paulo Nunes', 'PD/ATA', 85, 'GRE'],
  ['Jorge Henrique', 'PE/PD', 76, 'COR'],
  // ATACANTES
  ['Romário', 'ATA', 99, 'VAS'],
  ['Adriano', 'ATA', 95, 'FLA'],
  ['Edmundo', 'ATA/PD', 97, 'VAS'],
  ['Fred', 'ATA', 94, 'FLU'],
  ['Tevez', 'ATA/PE', 88, 'COR'],
  ['Túlio', 'ATA', 90, 'BOT'],
  ['Luís Fabiano', 'ATA', 88, 'SAO'],
  ['Luizão', 'ATA', 86, 'COR'],
  ['Washington', 'ATA', 85, 'FLU'],
  ['Vágner Love', 'ATA', 85, 'FLA'],
  ['Guerrero', 'ATA', 84, 'COR'],
  ['Tardelli', 'ATA/PE', 84, 'CAM'],
  ['Ricardo Oliveira', 'ATA', 83, 'SAN'],
  ['Loco Abreu', 'ATA', 82, 'BOT'],
  ['Kléber Gladiador', 'ATA', 82, 'CRU'],
  ['Jô', 'ATA', 80, 'COR'],
  ['Obina', 'ATA', 76, 'FLA'],
  ['Dinei', 'ATA', 73, 'COR'],
  ['Deivid', 'ATA', 72, 'FLA'],
];
