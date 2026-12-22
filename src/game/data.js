export const HEROES = {
  ari: {
    name: 'ARI', role: 'EL INVENTOR', hp: 4, speed: 1.75, jump: 5.6, dmg: 1, cost: 60, color: '#ffc23d',
    special: 'SOBRECARGA', desc: ['EQUILIBRADO Y VALIENTE.', 'SU ONDA BORRA BALAS Y', 'GOLPEA TODO ALREDEDOR.'], bars: [3, 3, 3],
  },
  luma: {
    name: 'LUMA', role: 'LA EXPLORADORA', hp: 3, speed: 2.15, jump: 5.5, dmg: 0.9, cost: 30, color: '#ff6bd0', airJumps: 1,
    special: 'DESTELLO', desc: ['VELOZ, CON DOBLE SALTO.', 'SU DESTELLO ATRAVIESA', 'ENEMIGOS SIN DAÑARSE.'], bars: [2, 5, 2],
  },
  tuerca: {
    name: 'TUERCA', role: 'EL GRANDOTE', hp: 6, speed: 1.45, jump: 5.4, dmg: 1.3, cost: 70, color: '#58e0ff', hover: true,
    special: 'DOMO', desc: ['LENTO, FUERTE Y DURO.', 'MANTÉN SALTO PARA FLOTAR.', 'SU DOMO DEVUELVE BALAS.'], bars: [5, 1, 5],
  },
  michi: {
    name: 'MICHI', role: 'GATO CÓSMICO', hp: 3, speed: 2, jump: 5.9, dmg: 1.1, cost: 50, color: '#9dff70', airJumps: 1,
    special: 'MIAU GALÁCTICO', desc: ['¡PERSONAJE SECRETO!', 'SU MAULLIDO CONGELA', 'A TODOS LOS ENEMIGOS.'], bars: [3, 4, 4],
  },
};

export const WEAPONS = {
  pulse: { name: 'PULSO', color: '#ffe36b', icon: 'P' },
  spread: { name: 'MÚLTIPLE', color: '#ff7a4d', icon: 'M' },
  laser: { name: 'LÁSER', color: '#5ef2ff', icon: 'L' },
  flame: { name: 'LANZALLAMAS', color: '#ff9b2f', icon: 'F' },
  rocket: { name: 'LANZACOHETES', color: '#ff5470', icon: 'C' },
  bounce: { name: 'REBOTE', color: '#8dff6b', icon: 'R' },
};

export const DIFFS = [
  { name: 'FÁCIL', hp: 2, enemyHp: 0.75, shot: 0.8, rate: 1.4, score: 0.75 },
  { name: 'NORMAL', hp: 0, enemyHp: 1, shot: 1, rate: 1, score: 1 },
  { name: 'DIFÍCIL', hp: -1, enemyHp: 1.3, shot: 1.25, rate: 0.7, score: 1.5 },
];

export const TOYS = ['TROMPO', 'BARRILETE', 'LINTERNA', 'AUTITO', 'DINOSAURIO', 'OSITO', 'PELOTA', 'YOYÓ', 'COHETE', 'CORONA'];

export const MEDALS = {
  first: ['PRIMERA CHISPA', 'SUPERA EL NIVEL 1'],
  combo: ['IMPARABLE', 'LOGRA UN COMBO DE 25'],
  clean: ['INTOCABLE', 'VENCE A UN JEFE SIN RECIBIR DAÑO'],
  arsenal: ['ARSENAL', 'USA LAS SEIS ARMAS'],
  max: ['A TODA POTENCIA', 'LLEVA UN ARMA AL NIVEL 3'],
  rich: ['BOLSILLOS LLENOS', 'JUNTA 100 CHISPAS EN UNA PARTIDA'],
  secret: ['MUNDO CARAMELO', 'ENCUENTRA EL NIVEL OCULTO'],
  konami: ['MIAU', 'DESPIERTA AL GATO CÓSMICO'],
  toys: ['JUGUETERÍA', 'RESCATA LOS 10 JUGUETES'],
  duo: ['DÚO DINÁMICO', 'SUPERA UN NIVEL ENTRE DOS'],
  hero: ['HÉROE DE CHATARRA', 'DERROTA AL EMPERADOR ÓXIDO'],
  hard: ['LEYENDA', 'TERMINA EL JUEGO EN DIFÍCIL'],
};

export const INTRO = [
  ['CADA NOCHE, LOS JUGUETES OLVIDADOS', 'VIAJABAN AL PLANETA CUERDA', 'PARA VOLVER A JUGAR.'],
  ['PERO EL EMPERADOR ÓXIDO LOS ROBÓ', 'Y LOS CONVIRTIÓ EN MÁQUINAS', 'TRISTES Y OXIDADAS.'],
  ['EN UN GARAJE, TRES AMIGOS', 'ENCENDIERON LA ÚLTIMA CHISPA:', 'ARI, LUMA Y TUERCA.'],
  ['DIEZ MUNDOS. DIEZ JUGUETES.', 'UNA SOLA BRIGADA.', '¡ES HORA DE ENCENDER LA CHISPA!'],
];
export const ENDING = [
  ['EL CORAZÓN DEL EMPERADOR SE APAGÓ.', 'DEBAJO DE TANTO ÓXIDO HABÍA', 'UN JUGUETE QUE NADIE ABRAZÓ.'],
  ['LA CHISPA LIMPIÓ EL CIELO', 'Y CADA MÁQUINA RECORDÓ', 'QUIÉN ERA EN REALIDAD.'],
  ['ESA NOCHE, EN EL PLANETA CUERDA,', 'TODOS VOLVIERON A JUGAR.', '¡GRACIAS, BRIGADA CHISPA!'],
];
