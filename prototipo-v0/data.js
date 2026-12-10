// =====================================================================
//  CARTA NA MANGA — DADOS
//  Elencos e overalls são PROVISÓRIOS (estimativas para o protótipo).
//  Para atualizar: edite as strings abaixo no formato  POS1/POS2:Nome:Overall
//  (a 1ª posição é a principal; as outras são onde ele também pode jogar)
//  Posições: GOL, LD, LE, ZAG, VOL, MC, MEI, PE, PD, ATA
// =====================================================================

const CLUBS = {
  FLA: { n: 'Flamengo',      c1: '#c8102e', c2: '#111111' },
  PAL: { n: 'Palmeiras',     c1: '#00703c', c2: '#ffffff' },
  COR: { n: 'Corinthians',   c1: '#222222', c2: '#ffffff' },
  SAO: { n: 'São Paulo',     c1: '#d71920', c2: '#ffffff' },
  BOT: { n: 'Botafogo',      c1: '#1a1a1a', c2: '#ffffff' },
  FLU: { n: 'Fluminense',    c1: '#8a0b2e', c2: '#00663d' },
  CAM: { n: 'Atlético-MG',   c1: '#1a1a1a', c2: '#e6e6e6' },
  CRU: { n: 'Cruzeiro',      c1: '#0033a0', c2: '#ffffff' },
  INT: { n: 'Internacional', c1: '#e30613', c2: '#ffffff' },
  GRE: { n: 'Grêmio',        c1: '#0d80bf', c2: '#111111' },
  VAS: { n: 'Vasco',         c1: '#1a1a1a', c2: '#ffffff' },
  BAH: { n: 'Bahia',         c1: '#0057a8', c2: '#e30613' },
  // usados só por lendas / reserva
  SAN: { n: 'Santos',        c1: '#f2f2f2', c2: '#111111' },
  BASE:{ n: 'Categoria de base', c1: '#555555', c2: '#999999' },
};

const ELENCOS = {
  FLA: 'GOL:Rossi:80,GOL:Matheus Cunha:70,LD:Varela:77,LD:Emerson Royal:76,LE/ZAG:Alex Sandro:77,LE/PE:Ayrton Lucas:75,ZAG/VOL:Léo Ortiz:80,ZAG:Léo Pereira:79,ZAG/LD/VOL:Danilo:77,VOL/MC:Jorginho:81,MEI/PE:Arrascaeta:85,MC/MEI:De la Cruz:80,VOL:Pulgar:77,MC/VOL:Saúl:79,VOL:Allan:74,ATA:Pedro:83,PE/ATA:Bruno Henrique:79,PD/PE:Luiz Araújo:77,PD/PE/ATA:Plata:79,PE/PD:Samuel Lino:79',
  PAL: 'GOL:Weverton:79,GOL:Carlos Miguel:76,LD:Giay:75,LD/LE:Khellven:74,LE:Piquerez:79,ZAG:Gustavo Gómez:81,ZAG:Murilo:78,ZAG/LE:Bruno Fuchs:75,ZAG:Micael:74,VOL:Aníbal Moreno:78,MEI/MC:Raphael Veiga:80,MEI/PE:Maurício:77,MC/VOL:Lucas Evangelista:76,MC/MEI:Andreas Pereira:78,ATA:Vitor Roque:80,ATA:Flaco López:78,PD/PE:Facundo Torres:78,PE/PD/MEI:Felipe Anderson:77,ATA/PE/PD:Paulinho:78',
  COR: 'GOL:Hugo Souza:78,GOL:Felipe Longo:69,LD:Matheuzinho:75,LE:Angileri:74,LE:Matheus Bidu:73,ZAG:André Ramalho:75,ZAG:Gustavo Henrique:75,ZAG:Félix Torres:74,MEI/PD:Rodrigo Garro:80,MC/VOL:Breno Bidon:74,VOL:Raniele:74,VOL/ZAG:José Martínez:75,PD/MC:André Carrillo:75,ATA/PE/MEI:Memphis:82,ATA:Yuri Alberto:79,PE/ATA:Romero:74',
  SAO: 'GOL:Rafael:78,GOL:Jandrei:71,LE:Wendell:74,LE:Enzo Díaz:74,LD:Cédric:73,ZAG:Arboleda:77,ZAG:Alan Franco:75,ZAG:Sabino:74,MEI/MC:Oscar:78,MC/VOL:Marcos Antônio:75,VOL:Pablo Maia:76,VOL/MC:Bobadilla:74,MC/MEI/PE:Alisson:74,MEI/PD/ATA:Lucas Moura:80,ATA:Calleri:78,ATA/MEI:Luciano:76,PE/PD:Ferreirinha:73',
  BOT: 'GOL:Léo Linck:73,GOL:Raul:70,LD:Vitinho:75,LE:Alex Telles:77,LE/ZAG:Marçal:73,ZAG:Barboza:77,ZAG:Bastos:75,ZAG:Kaio Pantaleão:72,VOL/MC:Marlon Freitas:78,VOL:Gregore:76,PD/MEI:Savarino:79,MC/VOL/ZAG:Danilo Barbosa:74,PE/PD:Artur:77,ATA:Arthur Cabral:76,PE/ATA:Matheus Martins:75',
  FLU: 'GOL:Fábio:77,GOL:Vitor Eudes:69,LD:Samuel Xavier:73,LD/LE:Guga:73,LE:Renê:73,ZAG:Thiago Silva:81,ZAG/LE:Freytes:75,ZAG:Ignácio:75,VOL/MC:Martinelli:76,VOL/MC:Hércules:75,MEI:Ganso:77,MC/MEI:Nonato:74,MEI/PE:Lucho Acosta:77,PD/PE:Canobbio:76,ATA:Germán Cano:77,PD/PE:Serna:76,ATA:Everaldo:73',
  CAM: 'GOL:Everson:77,GOL:Gabriel Delfim:69,LE:Guilherme Arana:78,LD:Natanael:72,LD:Saravia:72,ZAG:Junior Alonso:77,ZAG:Lyanco:75,ZAG:Vitor Hugo:73,MEI/PE:Gustavo Scarpa:78,VOL/MC:Fausto Vera:75,MC/MEI:Igor Gomes:73,MEI/PE:Bernard:75,ATA/PD:Hulk:82,PE/ATA:Rony:75,PD/PE:Cuello:77,PE/PD:Dudu:76',
  CRU: 'GOL:Cássio:77,GOL:Léo Aragão:68,LD:William:75,LE:Kaiki:73,LD:Fagner:73,ZAG:Fabrício Bruno:78,ZAG:Villalba:74,ZAG:Jonathan Jesus:73,VOL/MC/LD:Lucas Romero:76,MC/VOL:Christian:75,MEI/PD:Matheus Pereira:82,VOL/MC:Lucas Silva:74,VOL:Walace:75,ATA:Kaio Jorge:79,ATA/PD:Gabigol:77,PE/PD:Wanderson:75',
  INT: 'GOL:Rochet:78,GOL:Anthoni:70,LE:Bernabei:76,LD:Aguirre:73,ZAG:Vitão:76,ZAG:Mercado:74,MEI:Alan Patrick:80,VOL/MC:Thiago Maia:75,VOL:Fernando:74,MC/VOL:Bruno Henrique (INT):74,PD/PE:Carbonero:76,ATA:Borré:77,ATA:Enner Valencia:77,PE/PD:Vitinho (INT):74',
  GRE: 'GOL:Tiago Volpi:76,GOL:Gabriel Grando:69,LE:Marlon:72,LD:João Pedro:72,ZAG:Kannemann:76,ZAG:Wagner Leonardo:74,ZAG:Jemerson:73,VOL:Villasanti:77,VOL/MC:Dodi:74,MEI/MC:Cristaldo:76,MC/LD/MEI:Edenilson:74,ATA:Braithwaite:77,PE/PD:Amuzu:74,PD/PE:Alysson:72',
  VAS: 'GOL:Léo Jardim:77,GOL:Daniel Fuzato:69,LD:Paulo Henrique:74,LE:Lucas Piton:76,ZAG:João Victor:73,ZAG:Lucas Freitas:72,ZAG:Robert Renan:73,MEI/MC:Coutinho:79,VOL/ZAG:Hugo Moura:74,VOL/MC/LD:Tchê Tchê:73,PE/PD/MEI:Nuno Moreira:75,PD/ATA:Rayan:76,ATA:Vegetti:78,PE/PD:Andrés Gómez:74',
  BAH: 'GOL:Marcos Felipe:76,GOL:Ronaldo:69,LD:Gilberto:74,LE:Luciano Juba:76,ZAG:Kanu:74,ZAG:David Duarte:73,ZAG:Gabriel Xavier:73,MEI/PD/MC:Everton Ribeiro:78,MC/VOL:Jean Lucas:76,VOL/MC:Caio Alexandre:76,MC/MEI:Rodrigo Nestor:74,MEI/PE:Cauly:76,ATA:Willian José:76,PD/PE:Erick Pulga:74,PE/PD/ATA:Ademir:73',
};

// Lendas: aparecem na FASE DAS LENDAS (depois da montagem).
// Faixas: LENDA 88+ · ÍDOLO 82–87 · FOLCLÓRICO até 81  (é uma aposta!)
// Formato: [apelido + ano do auge, 'POS1/POS2', overall, clube]
const LENDAS = [
  // GOLEIROS
  ["Ceni '06", 'GOL', 90, 'SAO'], ["São Marcos '99", 'GOL', 89, 'PAL'], ["Dida '99", 'GOL', 88, 'COR'],
  ["Jefferson '13", 'GOL', 86, 'BOT'], ["Victor '13", 'GOL', 85, 'CAM'], ["Danrlei '96", 'GOL', 85, 'GRE'],
  ["Zetti '92", 'GOL', 84, 'SAO'], ["Fernando Prass '15", 'GOL', 83, 'PAL'], ["Clemer '06", 'GOL', 81, 'INT'],
  ["Felipe '08", 'GOL', 78, 'FLA'], ["Muralha '17", 'GOL', 72, 'FLA'],
  // LATERAIS DIREITOS
  ["Cafu '92", 'LD', 89, 'SAO'], ["Jorginho '89", 'LD', 87, 'FLA'], ["Nelinho '76", 'LD', 86, 'CRU'],
  ["Léo Moura '09", 'LD/PD', 86, 'FLA'], ["Zé Maria '77", 'LD', 85, 'COR'], ["Arce '99", 'LD', 84, 'PAL'],
  ["Marcos Rocha '13", 'LD', 80, 'CAM'], ["Rodinei '19", 'LD', 76, 'FLA'],
  // LATERAIS ESQUERDOS
  ["Júnior '83", 'LE/MC', 90, 'FLA'], ["Roberto Carlos '94", 'LE', 90, 'PAL'], ["Leonardo '87", 'LE/MC', 87, 'FLA'],
  ["Sorín '03", 'LE/MC', 85, 'CRU'], ["Zé Roberto '16", 'LE/MC', 84, 'PAL'], ["Kléber '05", 'LE', 79, 'COR'],
  ["Athirson '99", 'LE', 77, 'FLA'],
  // ZAGUEIROS
  ["Gamarra '98", 'ZAG', 90, 'COR'], ["Lugano '05", 'ZAG', 89, 'SAO'], ["Miranda '08", 'ZAG', 88, 'SAO'],
  ["Mozer '87", 'ZAG', 87, 'FLA'], ["Ricardo Rocha '92", 'ZAG', 86, 'SAO'], ["Réver '13", 'ZAG', 84, 'CAM'],
  ["Dedé '11", 'ZAG', 84, 'VAS'], ["Leonardo Silva '13", 'ZAG', 82, 'CAM'], ["Chicão '11", 'ZAG', 81, 'COR'],
  ["Júnior Baiano '96", 'ZAG', 80, 'FLA'], ["Gum '12", 'ZAG', 79, 'FLU'], ["Índio '06", 'ZAG', 78, 'INT'],
  // VOLANTES
  ["Falcão '79", 'VOL/MC', 92, 'INT'], ["Andrade '81", 'VOL', 87, 'FLA'], ["Dunga '84", 'VOL', 86, 'INT'],
  ["Gilberto Silva '01", 'VOL/ZAG', 85, 'CAM'], ["Felipe Melo '18", 'VOL', 83, 'PAL'], ["Mineiro '06", 'VOL', 82, 'SAO'],
  ["Ralf '11", 'VOL', 81, 'COR'], ["Josué '06", 'VOL', 81, 'SAO'], ["Amaral '96", 'VOL', 78, 'PAL'],
  // MEIAS CENTRAIS
  ["Hernanes '08", 'MC/VOL', 86, 'SAO'], ["Elias '11", 'MC/VOL', 84, 'COR'], ["Renato Augusto '15", 'MC/MEI', 84, 'COR'],
  ["Zinho '93", 'MC/PE', 85, 'PAL'], ["Elano '04", 'MC/PD', 83, 'SAN'], ["Tinga '06", 'MC/VOL', 80, 'INT'],
  ["Ibson '09", 'MC/VOL', 77, 'FLA'],
  // MEIAS (armadores)
  ["Zico '81", 'MEI', 96, 'FLA'], ["R10 Galo '13", 'MEI/PE', 93, 'CAM'], ["Alex '03", 'MEI', 92, 'CRU'],
  ["Raí '92", 'MEI/MC', 91, 'SAO'], ["Marcelinho '98", 'MEI/PD', 90, 'COR'], ["Juninho '00", 'MEI/MC', 89, 'VAS'],
  ["Pet '09", 'MEI/PD', 89, 'FLA'], ["D'Ale '10", 'MEI/PE', 89, 'INT'], ["Conca '10", 'MEI/PD', 88, 'FLU'],
  ["Djalminha '96", 'MEI', 88, 'PAL'], ["Bobô '88", 'MEI/MC', 87, 'BAH'], ["Valdivia '08", 'MEI', 85, 'PAL'],
  ["Thiago Neves '12", 'MEI/PD', 84, 'FLU'], ["Jadson '15", 'MEI/PD', 81, 'COR'],
  // PONTAS
  ["Menino da Vila '11", 'PE/ATA', 93, 'SAN'], ["Denílson '97", 'PE', 86, 'SAO'], ["Edílson '99", 'PE/ATA', 87, 'COR'],
  ["Renato '83", 'PD/ATA', 90, 'GRE'], ["Paulo Nunes '96", 'PD/ATA', 85, 'GRE'], ["Jorge Henrique '11", 'PE/PD', 76, 'COR'],
  // ATACANTES
  ["Romário '00", 'ATA', 94, 'VAS'], ["Imperador '09", 'ATA', 93, 'FLA'], ["Edmundo '97", 'ATA/PD', 92, 'VAS'],
  ["Fred '12", 'ATA', 91, 'FLU'], ["Tevez '05", 'ATA/PE', 91, 'COR'], ["Túlio '95", 'ATA', 90, 'BOT'],
  ["Luís Fabiano '08", 'ATA', 88, 'SAO'], ["Luizão '99", 'ATA', 86, 'COR'], ["Washington '08", 'ATA', 85, 'FLU'],
  ["Vágner Love '09", 'ATA', 85, 'FLA'], ["Guerrero '12", 'ATA', 84, 'COR'], ["Tardelli '13", 'ATA/PE', 84, 'CAM'],
  ["Ricardo Oliveira '15", 'ATA', 83, 'SAN'], ["Loco Abreu '10", 'ATA', 82, 'BOT'], ["Kléber Gladiador '09", 'ATA', 82, 'CRU'],
  ["Jô '17", 'ATA', 80, 'COR'], ["Obina '07", 'ATA', 76, 'FLA'], ["Dinei '06", 'ATA', 73, 'COR'],
  ["Deivid '12", 'ATA', 72, 'FLA'],
];
