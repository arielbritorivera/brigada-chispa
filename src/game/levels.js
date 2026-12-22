import { TILE, ROWS } from '../core/util.js';

const G = 13; // default ground row
// Section-based level builder. Positions inside a section are tile offsets from its start.
class Builder {
  constructor(def) { this.def = def; this.grid = []; this.sx = 0; this.row = G; this.spawns = []; this.props = []; this.items = []; this.checkpoints = []; }
  col(row, t = 1) { const c = new Uint8Array(ROWS); if (row != null) for (let r = row; r < ROWS; r++) c[r] = r === row ? t : 1; this.grid.push(c); }
  /** Ground section of `n` columns with its surface at `row`. */
  s(n, row = G, t = this.def.floor || 1) { this.sx = this.grid.length; this.row = row; for (let i = 0; i < n; i++) this.col(row, t); return this; }
  /** Pit; `liquid` fills the bottom with the level's hazard. */
  gap(n, liquid = this.def.liquid) { this.sx = this.grid.length; this.row = G; for (let i = 0; i < n; i++) { this.col(null); if (liquid) { this.grid.at(-1)[15] = 8; this.grid.at(-1)[16] = 8; } } return this; }
  block(dx, row, w, h, t = 1) { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (this.grid[this.sx + dx + i]) this.grid[this.sx + dx + i][row + j] = t; return this; }
  plat(dx, row, w) { return this.block(dx, row, w, 1, 2); }
  crate(dx, row, w = 1, h = 1) { return this.block(dx, row, w, h, 6); }
  barrel(dx, row = this.row - 1) { return this.block(dx, row, 1, 1, 9); }
  spikes(dx, w, row = this.row - 1) { return this.block(dx, row, w, 1, 7); }
  crack(dx, row, w, h) { return this.block(dx, row, w, h, 10); }
  ceil(dx, w, h) { return this.block(dx, 0, w, h); }
  belt(dx, w, dir, row = this.row) { return this.block(dx, row, w, 1, dir > 0 ? 4 : 5); }
  px(dx) { return (this.sx + dx) * TILE + 8; }
  e(type, dx, row = this.row, o = {}) { this.spawns.push({ type, x: this.px(dx), y: row * TILE, o }); return this; }
  courier(dx, drop, row = 6) { return this.e('courier', dx, row, { drop }); }
  it(kind, dx, row = this.row) { this.items.push({ kind, x: this.px(dx), y: row * TILE - 2 }); return this; }
  coins(dx, row, n, arc = 0) { for (let i = 0; i < n; i++) this.items.push({ kind: 'coin', x: this.px(dx + i), y: row * TILE - 2 - Math.sin(n > 1 ? i / (n - 1) * Math.PI : 0) * arc }); return this; }
  prop(kind, dx, o) { this.props.push({ kind, x: this.px(dx), ...o }); return this; }
  mover(dx, row, w, mx, my, period, phase = 0) { const x = (this.sx + dx + w / 2) * TILE, y = row * TILE; this.props.push({ kind: 'mover', x, y, x0: x, y0: y, w: w * TILE, mx: mx * TILE, my: my * TILE, period, phase, dx: 0, dy: 0 }); return this; }
  fall(dx, row, w = 2) { const x = (this.sx + dx + w / 2) * TILE, y = row * TILE; this.props.push({ kind: 'fall', x, y, y0: y, w: w * TILE, dx: 0, dy: 0 }); return this; }
  gate(dx, r0, r1, on = 70, off = 90, phase = 0) { return this.prop('gate', dx, { y0: r0 * TILE, y1: r1 * TILE, on, off, phase }); }
  crusher(dx, r0 = 0, r1 = this.row, period = 190, phase = 0) { return this.prop('crusher', dx, { y0: r0 * TILE, y1: r1 * TILE, period, phase }); }
  vent(dx, row = this.row, on = 60, off = 100, phase = 0) { return this.prop('vent', dx, { y: row * TILE, on, off, phase }); }
  spring(dx, row = this.row) { return this.prop('spring', dx, { y: row * TILE }); }
  ice(dx, row) { return this.prop('icicle', dx, { y: row * TILE }); }
  cp(dx = 1) { this.checkpoints.push({ x: this.px(dx), y: this.row * TILE }); return this; }
  arena(t = this.def.floor || 1) { this.s(6).cp(2); this.s(30, G, t); this.arenaX = this.sx * TILE; return this; }
  done() {
    const cols = this.grid.length, tiles = new Uint8Array(cols * ROWS);
    this.grid.forEach((c, x) => c.forEach((t, r) => { tiles[r * cols + x] = t; }));
    return { def: this.def, cols, tiles, spawns: this.spawns, props: this.props, items: this.items, checkpoints: this.checkpoints, arenaX: this.arenaX, exit: this.exit, start: { x: 56, y: G * TILE } };
  }
}

export const LEVELS = [
  null,
  { name: 'SELVA DE CABLES', theme: 'jungle', boss: 'root', tip: ['LUMA: ¡LOS ÁRBOLES TIENEN ENCHUFES!', 'ARI: ENTONCES YA SÉ CÓMO APAGARLOS.'], build(b) {
    b.s(22).coins(9, 12, 4).e('soldier', 17).plat(12, 10, 4).coins(12, 10, 4)
      .s(12, 12).e('soldier', 6, 12).courier(6, 'spread')
      .s(14).crate(4, 12).crate(5, 11, 1, 2).e('runner', 11).coins(7, 12, 3)
      .gap(3).coins(0, 11, 3, 14)
      .s(20).plat(4, 10, 4).plat(10, 7, 4).e('soldier', 6, 10).e('drone', 12, 6).coins(10, 7, 4).e('soldier', 16).it('hp', 13, 7)
      .gap(3).s(5, 11).e('hopper', 3, 11).gap(3)
      .s(16).cp().e('mortar', 12).crate(9, 12, 1, 1).e('runner', 14).barrel(10)
      .s(8, 11).e('soldier', 4, 11).s(6, 9).e('drone', 3, 5).coins(1, 9, 4)
      .s(14).e('soldier', 3).e('soldier', 9).courier(3, 'speed').spring(1)
      .gap(3).s(3, 11).gap(3).coins(0, 10, 3, 14).s(3, 10).gap(3)
      .s(24).cp().plat(3, 10, 3).plat(7, 7, 3).plat(11, 4, 4).it('toy', 13, 4).e('bat', 10, 5).e('mortar', 13).e('hopper', 18).barrel(16).crate(17, 12)
      .s(10, 12).e('soldier', 3, 12).e('runner', 7, 12).it('hp', 8, 12)
      .arena();
  } },
  { name: 'CIUDAD QUEBRADA', theme: 'city', boss: 'crane', tip: ['TUERCA: DETECTO MIRONES EN LAS VENTANAS.', 'LUMA: ¡QUE SALUDEN CON LAS MANOS ARRIBA!'], build(b) {
    b.s(18).e('soldier', 12).coins(6, 12, 4).e('sniper', 16, 8)
      .s(18).crate(2, 11, 2, 2).e('sniper', 6, 8).e('sniper', 11, 5).e('soldier', 13).courier(5, 'laser').coins(8, 12, 4)
      .gap(3).s(8, 11).e('shield', 5, 11).gap(3).coins(0, 10, 3, 12)
      .s(24).plat(3, 10, 5).plat(10, 7, 5).plat(17, 10, 4).e('soldier', 5, 10).e('sniper', 12, 5).e('mortar', 18, 10).e('runner', 21).coins(10, 7, 5).barrel(14).crate(15, 12)
      .s(16).cp().e('drone', 6, 5).e('drone', 11, 4).e('soldier', 9).crate(12, 9, 1, 4).crack(13, 9, 1, 4).e('sniper', 15, 7)
      .gap(3).s(4, 11).e('soldier', 2, 11).gap(3).s(4, 9).it('hp', 2, 9).gap(3)
      .s(22).e('shield', 7).e('sniper', 11, 8).e('sniper', 15, 5).plat(5, 10, 3).plat(9, 8, 3).plat(13, 5, 3).plat(18, 4, 3).it('toy', 19, 4).e('runner', 18).courier(3, 'shield')
      .s(14, 12).cp().e('mortar', 8, 12).e('soldier', 4, 12).barrel(6, 11).e('drone', 10, 4)
      .gap(3).fall(4, 11, 3).s(1).gap(3).s(12).e('shield', 6).e('sniper', 9, 7).e('soldier', 10).it('hp', 11)
      .arena(); b.block(6, 10, 4, 1, 2).block(20, 10, 4, 1, 2);
  } },
  { name: 'CAVERNAS DE CRISTAL', theme: 'cave', boss: 'mole', dark: true, liquid: true, tip: ['ARI: DICEN QUE AQUÍ HAY MUROS QUE SUENAN A HUECO.', 'LUMA: ¿Y SI LOS GOLPEAMOS A TODOS?'], build(b) {
    b.s(18).ceil(0, 18, 2).e('bat', 9, 3).e('bat', 14, 3).coins(6, 12, 4)
      .gap(8).ceil(0, 8, 2).mover(0, 12, 3, 5, 0, 260).coins(2, 10, 4)
      .s(10).ceil(0, 10, 3).e('hopper', 6).e('bat', 4, 4)
      .gap(9).ceil(0, 9, 1).mover(0, 12, 3, 0, -4, 220).mover(6, 9, 3, 0, 3, 220, 110).coins(1, 6, 2).e('bat', 5, 2)
      .s(14, 10).ceil(0, 14, 2).cp().e('mortar', 8, 10).e('hopper', 11, 10).courier(3, 'bounce', 5)
      .s(16).ceil(0, 16, 4).e('bat', 5, 5).e('bat', 8, 5).e('soldier', 11).crate(6, 12).crate(7, 11, 1, 2)
      // Hollow wall above the path: a cracked pocket hides the portal to the candy world.
      .s(16).ceil(0, 16, 3).block(4, 3, 9, 7).block(7, 6, 4, 3, 0).crack(4, 6, 3, 3).crate(0, 11, 1, 2).plat(1, 9, 2).prop('portal', 9, { y: 7.7 * TILE }).coins(5, 12, 6)
      .gap(13).ceil(0, 13, 2).mover(0, 12, 3, 4, 0, 240).fall(8, 11, 2).fall(11, 10, 2).e('drone', 6, 5)
      .s(16, 11).ceil(0, 16, 2).cp().e('shield', 7, 11).e('bat', 5, 3).e('turret', 12, 11).it('hp', 14, 11)
      .gap(10).ceil(0, 10, 1).mover(0, 11, 3, 0, -5, 260).mover(5, 6, 3, 3, 0, 240).coins(5, 4, 3).block(8, 3, 2, 1).it('toy', 8, 3)
      .s(14).ceil(4, 10, 3).e('hopper', 5).e('bat', 7, 4).e('bat', 10, 4).e('mortar', 11).spring(2)
      .gap(3).s(3).gap(3).s(6).e('soldier', 3)
      .arena();
  } },
  { name: 'BASE TORNILLO', theme: 'base', boss: 'wall', tip: ['TUERCA: TORRETAS, LÁSERES Y PRENSAS.', 'ARI: QUIEN DISEÑÓ ESTO NO TENÍA RECREO.'], build(b) {
    b.s(20).e('soldier', 11).gate(15, 5, 13, 60, 100).block(14, 0, 3, 5).coins(6, 12, 4)
      .s(18).e('turret', 9, 13).e('turret', 13, 4).block(11, 0, 5, 3).crate(5, 11, 1, 2).courier(3, 'rocket')
      .s(14).block(0, 0, 14, 2).crusher(4, 2).crusher(8, 2, 13, 190, 95).coins(3, 12, 8)
      .gap(3).s(12, 11).e('shield', 7, 11).e('turret', 9, 5).plat(8, 5, 3)
      .s(20).cp().spikes(5, 2).spikes(10, 3).plat(9, 10, 5).e('soldier', 11, 10).e('drone', 13, 5).vent(16).it('hp', 18)
      .gap(3).s(5, 11).gate(2, 3, 11, 60, 90).block(1, 0, 3, 3).gap(3)
      .s(22).block(3, 0, 16, 2).crusher(4, 2, 13, 170).e('turret', 9, 13).crusher(13, 2, 13, 170, 60).crusher(16, 2, 13, 170, 120).coins(9, 9, 4)
      .s(20).cp().plat(4, 10, 4).plat(9, 7, 4).plat(14, 4, 4).crack(17, 1, 1, 3).it('toy', 19, 4).plat(18, 4, 2).e('turret', 11, 7).e('shield', 10).e('mortar', 16).barrel(13).barrel(14)
      .s(8, 11).vent(3, 11).vent(5, 11, 60, 100, 80).s(14).gate(3, 0, 13, 50, 90).gate(8, 0, 13, 50, 90, 70).e('soldier', 11).it('hp', 12)
      .arena();
  } },
  { name: 'DESIERTO DE CHAPA', theme: 'desert', boss: 'scorpion', tip: ['ARI: ¿ESCUCHAN MOTORES?', 'TUERCA: SÍ. MUCHOS. Y VIENEN HACIA AQUÍ.'], build(b) {
    b.s(34).e('soldier', 14).e('buggy', 26).coins(7, 12, 5).courier(9, 'rocket')
      .gap(3).s(5, 11).e('mortar', 3, 11).gap(3)
      .s(30).e('buggy', 18).e('runner', 11).e('runner', 14).plat(8, 10, 4).plat(14, 7, 4).coins(14, 7, 4).barrel(22).it('hp', 27)
      .s(8, 11).cp().e('drone', 4, 5).s(6, 9).e('turret', 3, 9)
      .s(34).e('tank', 20).crate(8, 11, 2, 2).e('soldier', 13).courier(4, 'shield').plat(14, 9, 5).e('drone', 17, 5).barrel(28).crate(29, 11, 1, 2)
      .gap(3).fall(3, 12, 2).s(2).gap(3).s(3, 11).gap(3)
      .s(32).cp().e('buggy', 14).e('buggy', 28).plat(6, 10, 3).plat(10, 7, 3).plat(14, 4, 3).plat(19, 3, 3).it('toy', 20, 3).coins(10, 7, 3)
      .s(8, 12).e('mortar', 5, 12).s(22).e('tank', 15).e('drone', 9, 5).it('hp', 19).courier(3, 'laser')
      .arena();
  } },
  { name: 'CUMBRE CERO', theme: 'snow', boss: 'yeti', floor: 3, tip: ['LUMA: ¡EL PISO PATINA!', 'TUERCA: MIS PIES NO TIENEN MODO PINGÜINO.'], build(b) {
    b.s(20).e('soldier', 13).coins(6, 12, 5).ice(16, 4).block(15, 3, 3, 1)
      .s(8, 11).e('runner', 5, 11).s(8, 9).e('hopper', 5, 9).gap(3).coins(0, 8, 3, 12)
      .s(8, 10).e('drone', 4, 5).gap(3)
      .s(20).spikes(7, 2).spikes(13, 2).plat(6, 10, 4).e('mortar', 17).e('bat', 10, 4).block(9, 2, 4, 2).ice(9, 4).ice(12, 4)
      .s(16, 12).cp().e('shield', 9, 12).courier(3, 'flame').e('soldier', 13, 12).ice(5, 3).ice(7, 3).block(4, 2, 5, 1)
      .gap(3).s(4, 10).gap(3).s(4, 8).e('hopper', 2, 8).gap(3).s(4, 10).it('hp', 2, 10).gap(3)
      .s(22).e('drone', 8, 5).e('drone', 13, 4).e('runner', 15).e('turret', 18).crate(16, 11, 1, 2).spring(4).plat(6, 4, 4).it('toy', 8, 4).coins(6, 4, 2)
      .s(6, 11).s(6, 9).cp().e('shield', 4, 9).s(14).block(0, 0, 14, 3).ice(2, 3).ice(4, 3).ice(6, 3).ice(8, 3).ice(10, 3).e('mortar', 11)
      .gap(3).fall(3, 11, 3).s(1).gap(3).s(2, 11).gap(3)
      .s(20).e('shield', 8).e('hopper', 11).e('bat', 12, 3).spikes(14, 2).courier(4, 'speed').it('hp', 18)
      .arena();
  } },
  { name: 'FÁBRICA SIN FIN', theme: 'factory', boss: 'press', liquid: true, tip: ['TUERCA: YO NACÍ EN UN LUGAR ASÍ.', 'ARI: ¡Y TE ESCAPASTE! HOY ESCAPAN TODOS.'], build(b) {
    b.s(12).coins(5, 12, 4).s(16).belt(0, 16, 1).e('soldier', 8).crusher(12, 0).e('drone', 9, 5)
      .s(18).belt(2, 14, -1).e('runner', 12).spikes(16, 1).crate(8, 11, 1, 2).courier(5, 'flame')
      .gap(4).mover(0, 11, 2, 2, 0, 160).s(14, 11).belt(0, 8, 1, 11).e('shield', 10, 11).vent(4, 11)
      .gap(3).s(20).cp().belt(3, 6, 1).belt(9, 6, -1).crusher(6, 0, 13, 180).crusher(11, 0, 13, 180, 90).e('turret', 17).coins(4, 12, 9)
      .gap(12).plat(0, 11, 1).mover(1, 11, 2, 3, 0, 200).mover(7, 9, 2, 0, 3, 200).plat(10, 9, 2).e('drone', 6, 4).coins(3, 8, 5)
      .s(18).belt(0, 18, -1).e('mortar', 9).e('soldier', 14).plat(5, 10, 4).e('soldier', 7, 10).it('hp', 6, 10).barrel(12)
      .s(20).cp().plat(3, 10, 3).block(6, 7, 8, 1).belt(6, 8, -1, 7).e('turret', 13, 7).crate(12, 5, 1, 2).plat(15, 4, 4).it('toy', 17, 4).e('shield', 11).gate(15, 0, 4, 40, 80).courier(2, 'spread')
      .gap(3).fall(4, 11, 2).s(1).gap(3)
      .s(20).belt(0, 20, 1).crusher(5, 0, 13, 160).crusher(9, 0, 13, 160, 50).vent(13).e('runner', 17).e('hopper', 15)
      .s(8).e('shield', 5).it('hp', 2)
      .arena(); b.belt(3, 11, 1).belt(16, 11, -1);
  } },
  { name: 'LABORATORIO MOHO', theme: 'lab', boss: 'ooze', dark: true, liquid: true, tip: ['LUMA: EL ALMUERZO DE ALGUIEN COBRÓ VIDA.', 'ARI: ¡NO TOQUEN EL YOGUR DEL FONDO!'], build(b) {
    b.s(20).ceil(0, 20, 2).e('slime', 13).coins(6, 12, 4).e('spitter', 17)
      .gap(3).ceil(0, 3, 2).s(16).ceil(0, 16, 2).e('slime', 6).e('slime', 11).crate(8, 11, 2, 2).courier(3, 'flame', 6)
      .gap(8).ceil(0, 8, 2).mover(0, 12, 3, 5, 0, 220).e('mine', 5, 7)
      .s(14, 11).ceil(0, 14, 2).cp().e('spitter', 6, 11).gate(9, 2, 11, 60, 90).e('slime', 12, 11)
      .s(20).ceil(0, 20, 2).plat(4, 10, 4).plat(10, 7, 4).e('spitter', 12, 7).e('slime', 8).e('mine', 14, 5).e('turret', 17).it('hp', 11, 7).barrel(14)
      .gap(3).s(3, 11).gap(3).s(3, 9).e('mine', 2, 5).gap(3)
      .s(18).ceil(0, 18, 3).e('slime', 5).e('slime', 9).e('spitter', 14).vent(7).vent(11, 13, 60, 100, 80).cp().courier(3, 'shield', 7)
      .s(18).ceil(0, 18, 1).plat(2, 10, 3).plat(6, 7, 3).plat(10, 4, 3).crack(13, 1, 1, 4).plat(14, 4, 3).it('toy', 15, 4).e('mine', 9, 5).e('shield', 10).e('spitter', 15)
      .gap(12).mover(0, 12, 2, 0, -4, 200).mover(4, 8, 2, 3, 0, 200).fall(10, 9, 2).e('mine', 6, 4).coins(4, 6, 5)
      .s(14).ceil(0, 14, 2).e('slime', 4).e('slime', 7).e('slime', 10).it('hp', 12)
      .arena();
  } },
  { name: 'ARCA ORBITAL', theme: 'ship', boss: 'eye', grav: 0.13, tip: ['ARI: ¡GRAVEDAD REDUCIDA! SALTAMOS EL DOBLE.', 'TUERCA: Y CAEMOS LA MITAD. ME GUSTA.'], build(b) {
    b.s(20).e('jet', 14, 7).coins(6, 9, 6, 30)
      .gap(7).coins(0, 9, 7, 40).s(8, 10).e('turret', 5, 10).gap(7).e('jet', 4, 5)
      .s(12, 8).e('shield', 7, 8).courier(4, 'laser', 3).gap(6)
      .s(20).cp().block(8, 7, 2, 6).e('mine', 5, 4).e('jet', 14, 5).e('turret', 16).coins(8, 6, 2).spikes(12, 2).it('hp', 18)
      .gap(12).plat(6, 9, 4).coins(3, 6, 6, 30).e('mine', 8, 5)
      .s(14).gate(4, 0, 13, 60, 80).gate(8, 0, 13, 60, 80, 70).e('soldier', 11).block(3, 0, 7, 1)
      .gap(10).mover(3, 8, 3, 3, 0, 260).e('jet', 5, 4)
      .s(18, 11).cp().plat(4, 6, 3).plat(9, 2, 4).it('toy', 11, 2).e('jet', 8, 6).e('shield', 12, 11).e('turret', 15, 11).courier(3, 'shield', 4)
      .gap(6).s(6, 9).gap(6).s(6, 7).e('mine', 1, 3).gap(6)
      .s(20).prop('meteor', 8, { y: 0, every: 120 }).e('jet', 8, 5).e('jet', 14, 6).e('hopper', 11).crate(6, 11, 1, 2).it('hp', 17).courier(2, 'rocket', 5)
      .arena(); b.block(5, 9, 4, 1, 2).block(21, 9, 4, 1, 2);
  } },
  { name: 'FORTALEZA DEL ÓXIDO', theme: 'fortress', boss: 'oxide', liquid: true, tip: ['ÓXIDO: NADIE JUEGA EN MI PLANETA.', 'ARI: ENTONCES HOY EMPIEZA EL RECREO.'], build(b) {
    b.s(20).e('shield', 10).e('turret', 15).vent(12).coins(5, 12, 4)
      .gap(8).mover(0, 12, 3, 5, 0, 200).e('mine', 5, 6)
      .s(18).belt(0, 14, -1).crusher(4, 0, 13, 170).crusher(9, 0, 13, 170, 80).e('soldier', 15).courier(3, 'rocket')
      .s(8, 11).e('mortar', 5, 11).s(6, 9).e('turret', 3, 9).gap(3)
      .s(24).cp().e('tank', 15).plat(5, 10, 4).plat(11, 7, 4).e('sniper', 13, 5).e('drone', 9, 4).it('hp', 12, 7)
      .gap(3).fall(3, 11, 2).s(1, 13).gap(3).s(10, 11).gate(3, 0, 11, 50, 80).gate(6, 0, 11, 50, 80, 65).e('shield', 8, 11)
      .s(20).cp().e('slime', 6).e('spitter', 10).e('jet', 14, 6).spikes(12, 2).plat(3, 10, 3).plat(7, 7, 3).plat(11, 4, 3).it('toy', 12, 4).courier(4, 'shield')
      .gap(12).mover(0, 12, 2, 0, -4, 200).mover(4, 8, 2, 3, 0, 200).fall(10, 9, 2).e('mine', 7, 4)
      .s(26).e('buggy', 18).e('shield', 11).crusher(7, 0, 13, 160).vent(14).barrel(22).crate(23, 11, 1, 2).it('hp', 24).courier(4, 'spread')
      .s(12).it('hp', 4).it('life', 7).coins(5, 12, 2)
      .arena(); b.block(4, 10, 4, 1, 2).block(22, 10, 4, 1, 2);
  } },
  // Hidden bonus world, reached through the crystal caves.
  { name: 'MUNDO CARAMELO', theme: 'candy', secret: true, tip: ['LUMA: ¿ESTO ES... CHOCOLATE?', 'ARI: ¡NADIE LE CUENTE A MI DENTISTA!'], build(b) {
    b.s(16).coins(4, 12, 10).spring(14)
      .s(14).plat(2, 6, 10).coins(2, 6, 10).coins(2, 12, 10).e('courier', 6, 4, { drop: 'spread' })
      .gap(3).s(12, 11).spring(3).plat(5, 4, 6).coins(5, 4, 6).it('life', 10, 4).gap(3)
      .s(24).crate(4, 9, 5, 4).coins(10, 12, 12).e('hopper', 14).e('courier', 6, 5, { drop: 'laser' })
      .gap(9).mover(0, 12, 4, 5, 0, 220).coins(1, 8, 7, 20)
      .s(20).plat(3, 10, 4).plat(8, 7, 4).plat(13, 4, 4).coins(3, 10, 4).coins(8, 7, 4).coins(13, 4, 4).it('life', 15, 12).it('shield', 17)
      .s(16).coins(2, 12, 10);
    b.exit = { x: b.px(13), y: G * TILE };
  } },
];
export const SECRET = 11;

export function buildLevel(n) { const b = new Builder(LEVELS[n]); LEVELS[n].build(b); return b.done(); }
