import { clamp, rnd, TAU, TILE } from '../core/util.js';

let nextId = 1;
export function spawnEnemy(w, type, x, y, o = {}) {
  const d = ENEMIES[type];
  const e = { id: nextId++, type, x, y, x0: x, y0: y, vx: 0, vy: 0, w: d.w, h: d.h, hp: d.hp * w.diff.enemyHp, dir: -1, t: (x * 7) % 60 | 0, st: 0, flash: 0, on: false, dead: false, o, rider: false };
  d.init?.(w, e);
  return e;
}

const every = (w, e, n) => e.t % Math.max(20, Math.round(n * w.diff.rate)) === 0;
const face = (w, e) => { const p = w.near(e); e.dir = p.x < e.x ? -1 : 1; return p; };
const fall = (w, e) => { e.vy = Math.min(e.vy + w.grav, 6); w.move(e); };
const edgeAhead = (w, e) => !w.solidAt(e.x + e.dir * (e.w / 2 + 2), e.y + 4) && w.tile(Math.floor((e.x + e.dir * (e.w / 2 + 2)) / TILE), Math.floor((e.y + 4) / TILE)) !== 2;
const patrol = (w, e, sp) => { e.vx = e.dir * sp; fall(w, e); if (e.wall || (e.ground && edgeAhead(w, e))) e.dir *= -1; };
const inView = (w, e) => w.onScreen(e.x, -4);

export const ENEMIES = {
  // Wind-up tin soldier: patrols, stops to shoot straight ahead.
  soldier: { name: 'SOLDADITO', w: 14, h: 24, hp: 2, score: 100, update(w, e) {
    if (e.aimT > 0) { e.vx = 0; fall(w, e); if (--e.aimT === 10 && inView(w, e)) { w.shot(e.x + e.dir * 12, e.y - 15, e.dir * 2.4, 0); w.sfx('eshot'); } return; }
    patrol(w, e, 0.6);
    const p = w.near(e);
    if (every(w, e, 130) && Math.abs(p.x - e.x) < 230) { face(w, e); e.aimT = 32; }
  } },
  // Wind-up mouse: rushes the player and leaps over gaps.
  runner: { name: 'RATÓN', w: 18, h: 13, hp: 1, score: 100, init(w, e) { e.vx = 0; }, update(w, e) {
    if (!e.st) { face(w, e); e.st = 1; }
    if (e.ground && every(w, e, 60) && Math.random() < 0.5) face(w, e);
    e.vx = e.dir * 1.9;
    if (e.ground && (edgeAhead(w, e) || e.wall)) { e.vy = -4.6; }
    fall(w, e);
  } },
  // Kite drone: hovers on a sine path and fires aimed shots.
  drone: { name: 'DRON', w: 20, h: 14, hp: 2, score: 150, update(w, e) {
    const p = face(w, e);
    e.x += clamp((p.x + (e.id % 2 ? 90 : -90) - e.x) * 0.01, -1, 1); e.y = e.y0 + Math.sin(e.t / 26) * 14;
    if (every(w, e, 120) && inView(w, e)) { w.aimShot(e.x, e.y - 4, 1.9); w.sfx('eshot'); }
  } },
  // Bat: hangs until approached, then swoops.
  bat: { name: 'MURCIÉLAGO', w: 16, h: 12, hp: 1, score: 120, update(w, e) {
    const p = w.near(e);
    if (e.st === 0) { if (Math.abs(p.x - e.x) < 110) { e.st = 1; e.dir = p.x < e.x ? -1 : 1; e.vy = 2.8; w.sfx('screech'); } return; }
    e.vx = e.dir * 1.7; if (e.y > p.y - 16) e.vy -= 0.14; else e.vy -= 0.025; e.vy = Math.max(e.vy, -1.4);
    e.x += e.vx; e.y += e.vy; if (e.y < 10) e.dead = true;
  } },
  // Turret: floor or ceiling, slowly tracks and fires bursts.
  turret: { name: 'TORRETA', w: 20, h: 18, hp: 6, score: 250, init(w, e) { e.a = Math.PI; }, update(w, e) {
    const p = w.near(e), cy = e.y - 9; let d = Math.atan2(p.y - 12 - cy, p.x - e.x) - e.a; d = Math.atan2(Math.sin(d), Math.cos(d)); e.a += clamp(d, -0.035, 0.035);
    const c = e.t % Math.round(150 * w.diff.rate);
    if (c < 30 && c % 10 === 0 && inView(w, e)) { w.shot(e.x + Math.cos(e.a) * 14, cy + Math.sin(e.a) * 14, Math.cos(e.a) * 2.1, Math.sin(e.a) * 2.1); w.sfx('eshot'); }
  } },
  // Jack-in-the-box mortar: lobs arcing bombs.
  mortar: { name: 'CAJA SORPRESA', w: 20, h: 18, hp: 4, score: 200, update(w, e) {
    const p = face(w, e); fall(w, e);
    const c = e.t % Math.round(130 * w.diff.rate); e.open = c < 34;
    if (c === 12 && inView(w, e)) { const T = 62; w.shot(e.x, e.y - 20, clamp((p.x - e.x) / T, -3, 3), -4.4, { raw: true, g: 0.14, r: 5, boom: 26, color: '#ffb347', look: 'bomb' }); w.sfx('launch'); }
  } },
  // Shield bearer: frontal shield blocks bullets; opens to attack.
  shield: { name: 'ESCUDERO', w: 18, h: 26, hp: 5, score: 300, update(w, e) {
    const c = e.t % Math.round(170 * w.diff.rate); e.open = c < 50;
    if (e.open) { e.vx = 0; fall(w, e); if (c === 25 && inView(w, e)) { for (const s of [-0.2, 0, 0.2]) w.aimShot(e.x + e.dir * 10, e.y - 16, 2, s); w.sfx('eshot'); } }
    else { if (e.t % 20 === 0) face(w, e); e.vx = edgeAhead(w, e) ? 0 : e.dir * 0.5; fall(w, e); }
    e.block = (b) => !e.open && b.kind !== 'flame' && b.kind !== 'rocket' && b.kind !== 'laser' && Math.sign(b.vx) === -e.dir && Math.abs(b.vx) > Math.abs(b.vy) * 0.6;
  } },
  // Window sniper: only vulnerable while leaning out.
  sniper: { name: 'FRANCOTIRADOR', w: 16, h: 18, hp: 2, score: 200, update(w, e) {
    const c = e.t % Math.round(190 * w.diff.rate); e.safe = e.harmless = c < 70; e.open = !e.safe; face(w, e);
    e.sight = c > 85 && c < 130;
    if (c === 131 && inView(w, e)) { w.aimShot(e.x + e.dir * 8, e.y - 10, 3.2); w.sfx('snipe'); }
  } },
  // Spring frog: hops towards the player.
  hopper: { name: 'SAPO RESORTE', w: 18, h: 16, hp: 3, score: 180, update(w, e) {
    if (e.ground) { e.vx = 0; if (every(w, e, 55)) { face(w, e); e.vy = -4.8 * Math.sqrt(w.grav / 0.28); e.vx = e.dir * 1.4; } }
    const vx = e.vx; fall(w, e); if (!e.ground) e.vx = e.wall ? -vx : vx; if (e.wall) e.dir *= -1;
  } },
  // Balloon mine: drifts in and detonates.
  mine: { name: 'GLOBO BOMBA', w: 16, h: 18, hp: 1, score: 130, update(w, e) {
    const p = w.near(e), dx = p.x - e.x, dy = p.y - 12 - (e.y - 9), d = Math.hypot(dx, dy) || 1;
    if (e.arm) { if (++e.arm > 34) { e.dead = true; w.boom(e.x, e.y - 9, 30, false, 0, null, true); } return; }
    e.x += dx / d * 0.75; e.y += dy / d * 0.6 + Math.sin(e.t / 15) * 0.3; if (d < 26) { e.arm = 1; w.sfx('beep'); }
  } },
  // Buggy: heavy vehicle that charges back and forth and ejects its driver.
  buggy: { name: 'BUGGY', w: 40, h: 22, hp: 10, score: 500, init(w, e) { e.sp = 0; }, update(w, e) {
    const p = w.near(e);
    if (e.t % 50 === 0 && Math.abs(p.x - e.x) > 60) e.want = p.x < e.x ? -1 : 1;
    e.want ||= -1; e.sp += clamp(e.want * 2.6 - e.sp, -0.06, 0.06); e.dir = e.sp < 0 ? -1 : 1; e.vx = e.sp;
    if (e.ground && edgeAhead(w, e)) { e.sp *= -0.6; e.want *= -1; e.vx = 0; }
    fall(w, e); if (e.wall) { e.sp *= -0.6; e.want *= -1; }
    if (e.ground && w.t % 5 === 0) w.spark(e.x - e.dir * 20, e.y - 2, -e.dir * 0.8, -0.5, '#d8b27a', 18, 3);
    if (every(w, e, 110) && inView(w, e)) { w.aimShot(e.x, e.y - 22, 2.2); w.sfx('eshot'); }
  }, die(w, e) { w.enemies.push(Object.assign(spawnEnemy(w, 'soldier', e.x, e.y - 8), { on: true, vy: -4 })); } },
  // Tank: slow artillery vehicle.
  tank: { name: 'TANQUE', w: 44, h: 28, hp: 18, score: 800, update(w, e) {
    patrol(w, e, 0.35); const p = w.near(e);
    const c = e.t % Math.round(140 * w.diff.rate); e.dir = c > 90 ? (p.x < e.x ? -1 : 1) : e.dir;
    if (c === 120 && inView(w, e)) { w.shot(e.x + e.dir * 28, e.y - 21, e.dir * 2.8, 0, { r: 5, boom: 24, color: '#ffb347', look: 'bomb' }); w.sfx('launch'); w.shake(3); }
  } },
  // Mutant slime: splits in two when destroyed.
  slime: { name: 'MOHO', w: 24, h: 18, hp: 4, score: 200, init(w, e) { if (e.o.small) { e.w = 14; e.h = 11; e.hp = 1.5; } }, update(w, e) {
    if (e.ground) { e.vx = 0; if (every(w, e, e.o.small ? 45 : 75)) { face(w, e); e.vy = -(3.2 + rnd(1.6)); e.vx = e.dir * rnd(0.9, 1.7); } }
    const vx = e.vx; fall(w, e); if (!e.ground) e.vx = vx;
  }, die(w, e) { if (!e.o.small) for (const s of [-1, 1]) { const k = spawnEnemy(w, 'slime', e.x + s * 5, e.y - 4, { small: true }); k.on = true; k.vy = -3; k.vx = s * 1.4; w.enemies.push(k); } } },
  // Mutant eye-plant: rooted, sprays spores in a fan.
  spitter: { name: 'OJO PLANTA', w: 18, h: 26, hp: 5, score: 250, update(w, e) {
    face(w, e); const c = e.t % Math.round(140 * w.diff.rate); e.open = c < 40;
    if (c === 20 && inView(w, e)) { for (let k = 0; k < 5; k++) w.shot(e.x + e.dir * 6, e.y - 22, e.dir * (0.6 + k * 0.5), -3.2 + k * 0.35, { raw: true, g: 0.08, color: '#a6ff4d', r: 3 }); w.sfx('spit'); }
  } },
  // Jetpack trooper: strafes in the air, dives and shoots down.
  jet: { name: 'ASTRONAUTA', w: 16, h: 24, hp: 4, score: 300, update(w, e) {
    const p = face(w, e);
    e.vx = clamp(e.vx + clamp((p.x - e.x) * 0.002, -0.05, 0.05), -1.8, 1.8); e.vy = clamp(e.vy + clamp((p.y - 78 + Math.sin(e.t / 30) * 30 - e.y) * 0.003, -0.06, 0.06), -1.4, 1.4);
    e.x += e.vx; e.y = Math.max(40, e.y + e.vy); if (w.t % 3 === 0) w.spark(e.x - e.dir * 6, e.y - 6, 0, 1.6, '#7ce8ff', 12);
    if (every(w, e, 95) && inView(w, e)) { w.aimShot(e.x + e.dir * 8, e.y - 12, 2.3, rnd(-0.1, 0.1)); w.sfx('eshot'); }
  } },
  // Mail bird: harmless courier that carries an item.
  courier: { name: 'PÁJARO CORREO', w: 22, h: 16, hp: 1, score: 100, update(w, e) {
    e.harmless = true; e.x += e.st === 0 ? 0 : 1.1; if (w.near(e).x > e.x - 150) e.st = 1; e.y = e.y0 + Math.sin(e.t / 18) * 12;
  } },
};
export { TAU };
