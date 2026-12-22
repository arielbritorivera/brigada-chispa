import { clamp, rnd, TAU, pick } from '../core/util.js';
import { spawnEnemy } from './enemies.js';

const FLOOR = 208, W = 480;
export const BOSS_NAMES = {
  root: 'RAÍZ MADRE', crane: 'GRÚA GRUÑONA', mole: 'TOPO TALADRO', wall: 'MURALLA CENTINELA', scorpion: 'ESCORPIÓN DE CHAPA',
  yeti: 'YETI A VAPOR', press: 'DON PRENSA', ooze: 'MOHO SUPREMO', eye: 'OJO ORBITAL', oxide: 'EMPERADOR ÓXIDO',
};

export function makeBoss(w, id, ax) {
  const b = { boss: true, id, ax, t: 0, st: 'idle', s: 0, dir: -1, vx: 0, vy: 0, flash: 0, phase: 1, rider: false, name: BOSS_NAMES[id], ...BOSSES[id](w, ax) };
  b.hp = b.maxhp = b.maxhp * w.diff.enemyHp * (w.players.length > 1 ? 1.5 : 1);
  b.parts ||= () => [body(b)];
  // `go` moves the boss state machine to a named state and restarts its clock.
  b.go = (st) => { b.st = st; b.s = 0; };
  return b;
}
const body = (b, mult = 1, harmless = false) => ({ id: 'body', boss: true, x: b.x, y: b.y, w: b.w, h: b.h, mult, harmless });
const add = (w, type, x, y, o) => { if (w.enemies.length < 6) w.enemies.push(Object.assign(spawnEnemy(w, type, x, y, o), { on: true })); };
const waves = (w, x, sp = 2.4) => { for (const d of [-1, 1]) w.shot(x + d * 14, FLOOR - 5, d * sp, 0, { wave: true, ghost: false, r: 6, look: 'wave', color: '#ffd35c', life: 200 }); };
const rage = (b) => b.hp < b.maxhp * 0.45;
const pace = (w, b, n) => Math.round(n * w.diff.rate * (rage(b) ? 0.7 : 1));

export const BOSSES = {
  // 1. Rooted plant-machine: seed volleys and telegraphed root spikes.
  root: (w, ax) => ({ x: ax + W - 62, y: FLOOR, w: 74, h: 104, maxhp: 95, roots: [],
    parts() { return [body(this, this.open ? 1.6 : 0.8), ...this.roots.filter((r) => r.t > 48 && r.t < 88).map((r, i) => ({ id: 'r' + i, boss: true, x: r.x, y: FLOOR, w: 16, h: 44, mult: 0.3 }))]; },
    update(w) {
      this.s++; const c = this.s % pace(w, this, 230); this.open = c > 20 && c < 105;
      if (this.open && c % 20 === 0) { for (const v of rage(this) ? [-3.4, -2.3, -1.3] : [-3, -1.8]) w.shot(this.x - 36, this.y - 66, v, -3 - rnd(1.2), { raw: true, g: 0.1, r: 4, color: '#c6ff5e', look: 'seed' }); w.sfx('spit'); }
      if (c === 130 || (rage(this) && c === 100)) { const p = w.near(this); for (const o of rage(this) ? [-46, 0, 46] : [0, -52]) this.roots.push({ x: clamp(p.x + o, this.ax + 14, this.x - 50), t: 0 }); w.sfx('crack'); }
      for (const r of this.roots) { r.t++; if (r.t < 48 && r.t % 5 === 0) w.spark(r.x + rnd(-8, 8), FLOOR, rnd(-0.5, 0.5), -1.6, '#8b6b4a', 18); if (r.t === 48) { w.sfx('slam'); w.shake(3); } }
      this.roots = this.roots.filter((r) => r.t < 100);
      if (c === 10 && rage(this)) add(w, 'runner', this.x - 50, FLOOR);
    } }),

  // 2. Overhead crane: swinging wrecking ball and falling rubble.
  crane: (w, ax) => ({ x: ax + W / 2, y: 78, w: 58, h: 38, maxhp: 110, ang: 0.6, len: 78, av: 0, target: ax + 380,
    ball() { return { x: this.x + Math.sin(this.ang) * this.len, y: this.y - 6 + Math.cos(this.ang) * this.len }; },
    parts() { const q = this.ball(); return [body(this), { id: 'ball', boss: true, x: q.x, y: q.y + 14, w: 26, h: 26, mult: 0 }]; },
    update(w) {
      this.s++; const p = w.near(this), sp = rage(this) ? 1.7 : 1.1;
      if (Math.abs(this.target - this.x) < 6) this.target = clamp(p.x + pick([-110, 110, 0]), this.ax + 60, this.ax + W - 60);
      this.vx += clamp(Math.sign(this.target - this.x) * sp - this.vx, -0.05, 0.05); this.x += this.vx;
      this.av += -Math.sin(this.ang) * 0.0024 - this.vx * 0.00008; if (Math.abs(this.ang) < 1.15) this.av += Math.sign(this.av || 1) * 0.0002; this.av *= 0.999; this.ang += this.av; if (Math.abs(this.ang) > 1.35) { this.ang = Math.sign(this.ang) * 1.35; this.av *= -0.4; }
      const slam = this.s % pace(w, this, 300);
      this.len = slam < 24 ? 78 + slam * 1.8 : slam < 60 ? 121 - (slam - 24) * 1.2 : 78;
      if (slam === 23) { w.shake(6); w.sfx('slam'); }
      if (this.s % pace(w, this, 95) === 0) { for (let k = 0; k < (rage(this) ? 3 : 2); k++) w.shot(clamp(p.x + rnd(-90, 90), this.ax + 10, this.ax + 470), -10 - k * 30, 0, 1, { g: 0.05, r: 6, look: 'rock', color: '#b8b2c8' }); w.sfx('crack'); }
      if (this.s % 260 === 130) { for (const a of [-0.3, 0, 0.3]) w.aimShot(this.x, this.y, 2, a); w.sfx('eshot'); }
    } }),

  // 3. Mole: burrows, erupts beneath the player and rains rocks.
  mole: (w, ax) => ({ x: ax + 360, y: FLOOR, w: 46, h: 52, maxhp: 115, st: 'up', invuln: false,
    parts() { return this.st === 'dig' ? [] : [body(this)]; },
    update(w) {
      this.s++; const p = w.near(this); this.dir = p.x < this.x ? -1 : 1;
      if (this.st === 'up') {
        if (this.s % 34 === 12) { w.shot(this.x + this.dir * 20, this.y - 34, this.dir * rnd(1.4, 2.8), -3.6, { raw: true, g: 0.12, r: 5, look: 'rock', color: '#d0a070' }); w.sfx('spit'); }
        if (this.s > pace(w, this, 130)) { this.go('sink'); w.sfx('drill'); }
      } else if (this.st === 'sink') { this.y += 2; if (this.y > FLOOR + 60) this.go('dig'); }
      else if (this.st === 'dig') {
        const lim = pace(w, this, 100);
        if (this.s < lim - 26) this.x += clamp(p.x - this.x, -2.6, 2.6);
        this.x = clamp(this.x, this.ax + 40, this.ax + 440);
        if (w.t % 3 === 0) w.spark(this.x + rnd(-16, 16), FLOOR, rnd(-1, 1), -2.4, '#8a6a50', 20, 3, 0.15);
        if (this.s > lim) { this.go('leap'); this.y = FLOOR + 40; this.vy = -7.4; w.shake(8); w.sfx('slam'); for (let k = 0; k < 5; k++) w.shot(this.x, FLOOR - 6, (k - 2) * 1.1, -4.2, { raw: true, g: 0.14, r: 4, look: 'rock', color: '#d0a070' }); }
      } else if (this.st === 'leap') {
        this.vy += 0.24; this.y += this.vy; this.x = clamp(this.x + this.dir * 0.8, this.ax + 40, this.ax + 440);
        if (this.vy > 0 && this.y >= FLOOR) { this.y = FLOOR; this.vy = 0; this.go('up'); w.shake(8); w.sfx('slam'); if (rage(this)) waves(w, this.x); for (let k = 0; k < 4; k++) w.shot(clamp(p.x + rnd(-120, 120), this.ax + 8, this.ax + 470), -10 - k * 34, 0, 1.2, { g: 0.05, r: 6, look: 'rock', color: '#9c8cff' }); }
      }
    } }),

  // 4. Fortified wall: destructible guns and alternating high/low lasers.
  wall: (w, ax) => ({ x: ax + W - 40, y: FLOOR, w: 64, h: 190, maxhp: 120, beam: null, guns: [60, 140],
    parts() {
      const g = this.guns.map((y, i) => ({ id: 'g' + i, boss: true, x: this.x - 34, y: y + 10, w: 22, h: 20, mult: 0.5 }));
      return [{ ...body(this, 0), block: () => true, x: this.x + 4 }, { id: 'core', boss: true, x: this.x - 26, y: 200, w: 24, h: 36, mult: this.open ? 1.3 : 0, block: this.open ? null : () => true }, ...g].reverse();
    },
    update(w) {
      this.s++; const c = this.s % pace(w, this, 340); this.open = c > 40 && c < 230;
      if (this.s % pace(w, this, 80) === 0) { const g = this.guns[(this.s / 80 | 0) % 2]; for (const a of rage(this) ? [-0.16, 0, 0.16] : [0]) w.aimShot(this.x - 46, g, 2.1, a); w.sfx('eshot'); }
      if (c === 90 && this.open) for (let k = 0; k < 5; k++) w.shot(this.x - 38, 172, -2, (k - 2) * 0.6, { color: '#ff9b2f' });
      if (c === 240) { this.low = !this.low; this.beam = { y: this.low ? FLOOR - 8 : FLOOR - 21, t: 0 }; w.sfx('charge'); }
      if (this.beam) { const q = this.beam; q.t++; if (q.t === 46) { w.sfx('laser'); w.shake(4); } if (q.t > 46 && q.t < 76) w.zone(this.ax + 210, q.y + 4, 420, 8); if (q.t > 80) this.beam = null; }
      if (c === 330 && rage(this)) add(w, 'soldier', this.x - 60, FLOOR);
    } }),

  // 5. Scorpion tank: charges, stuns itself on walls, sting barrages.
  scorpion: (w, ax) => ({ x: ax + 390, y: FLOOR, w: 84, h: 40, maxhp: 135, st: 'sting',
    tail() { return { x: this.x - this.dir * (this.st === 'charge' ? 34 : 14), y: this.y - (this.st === 'stun' ? 48 : 82) }; },
    parts() { const q = this.tail(); return [body(this, this.st === 'stun' ? 1.6 : 0.8), { id: 'tail', boss: true, x: q.x, y: q.y + 12, w: 22, h: 24, mult: 1.2 }]; },
    update(w) {
      this.s++; const p = w.near(this), q = this.tail();
      if (this.st === 'sting') {
        this.dir = p.x < this.x ? -1 : 1; this.x += this.dir * 0.35;
        const n = rage(this) ? 7 : 5;
        if (this.s % 48 === 30) { for (let k = 0; k < n; k++) w.aimShot(q.x, q.y, 2, (k - (n - 1) / 2) * 0.2, { color: '#d9ff4d' }); w.sfx('spit'); }
        if (this.s > pace(w, this, 170)) { this.go('rev'); w.sfx('charge'); }
      } else if (this.st === 'rev') { if (this.s % 4 === 0) w.spark(this.x - this.dir * 40, this.y - 3, -this.dir * 2, -1, '#d8b27a', 22, 3); if (this.s > 46) this.go('charge'); }
      else if (this.st === 'charge') {
        this.x += this.dir * (rage(this) ? 5 : 4.2); if (this.s % 3 === 0) w.spark(this.x - this.dir * 40, this.y - 2, -this.dir, -1.5, '#d8b27a', 24, 3);
        if (this.x < this.ax + 46 || this.x > this.ax + W - 46) { this.x = clamp(this.x, this.ax + 46, this.ax + W - 46); this.go('stun'); w.shake(12); w.sfx('slam'); for (let k = 0; k < 4; k++) w.shot(this.ax + rnd(30, 450), -10 - k * 24, 0, 1.4, { g: 0.05, r: 6, look: 'rock', color: '#d8b27a' }); }
      } else if (this.s > 100) this.go('sting');
    } }),

  // 6. Steam yeti: leaps with shockwaves, snowballs and icicle roars.
  yeti: (w, ax) => ({ x: ax + 380, y: FLOOR, w: 52, h: 62, maxhp: 145, st: 'think',
    update(w) {
      this.s++; const p = w.near(this);
      if (this.st === 'think') { this.dir = p.x < this.x ? -1 : 1; if (this.s > pace(w, this, 46)) { this.n = (this.n || 0) + 1; this.go(['jump', 'throw', 'jump', 'roar'][this.n % 4]); if (this.st === 'jump') { this.vy = -6.4; this.vx = clamp((p.x - this.x) / 52, -3.4, 3.4); w.sfx('spring'); } } }
      else if (this.st === 'jump') { this.vy += 0.25; this.y += this.vy; this.x = clamp(this.x + this.vx, this.ax + 34, this.ax + W - 34); if (this.y >= FLOOR) { this.y = FLOOR; this.go('think'); w.shake(9); w.sfx('slam'); waves(w, this.x, rage(this) ? 3 : 2.4); } }
      else if (this.st === 'throw') { if (this.s % 24 === 14) { w.shot(this.x + this.dir * 26, this.y - 44, this.dir * rnd(1.8, 3), -2.4, { raw: true, g: 0.12, r: 7, bounce: 3, look: 'snow', color: '#e8fbff' }); w.sfx('launch'); } if (this.s > 86) this.go('think'); }
      else if (this.st === 'roar') { if (this.s === 10) { w.sfx('roar'); w.shake(12); } if (this.s > 20 && this.s % (rage(this) ? 7 : 11) === 0) w.shot(this.ax + rnd(20, 460), -14, 0, 1.4, { g: 0.06, r: 5, look: 'ice', color: '#bff4ff' }); if (this.s > 110) this.go('think'); }
    } }),

  // 7. Assembly press: two slamming fists over a reversing conveyor floor.
  press: (w, ax) => ({ x: ax + W / 2, y: 100, w: 70, h: 56, maxhp: 160, hands: [{ x: ax + 110, y: 70, st: 0, t: 0 }, { x: ax + 370, y: 70, st: 0, t: 0 }], turn: 0,
    parts() { return [body(this), ...this.hands.map((h, i) => ({ id: 'h' + i, boss: true, x: h.x, y: h.y, w: 42, h: 34, mult: 0.35 }))]; },
    update(w) {
      this.s++; const p = w.near(this); this.x = this.ax + W / 2 + Math.sin(this.s / 70) * 46; this.y = 100 + Math.sin(this.s / 31) * 6;
      const gap = pace(w, this, 105);
      if (this.s % gap === 0) { const h = this.hands[this.turn++ % 2]; if (h.st === 0) { h.st = 1; h.t = 0; } }
      for (const h of this.hands) {
        h.t++;
        if (h.st === 0) { h.y += (64 - h.y) * 0.06; }
        else if (h.st === 1) { h.x += clamp(p.x - h.x, -3.4, 3.4); h.x = clamp(h.x, this.ax + 24, this.ax + W - 24); if (h.t > 44) { h.st = 2; h.t = 0; } }
        else if (h.st === 2) { if (h.t > 14) h.y += 9; if (h.y >= FLOOR) { h.y = FLOOR; h.st = 3; h.t = 0; w.shake(9); w.sfx('slam'); if (rage(this)) waves(w, h.x, 2.1); else w.puff(h.x, FLOOR, '#ddd', 10); } }
        else if (h.t > 46) h.st = 0;
      }
      if (this.s % pace(w, this, 150) === 70) { for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + this.s; w.shot(this.x, this.y - 26, Math.cos(a) * 1.5, Math.sin(a) * 1.5, { color: '#ff9b2f' }); } w.sfx('eshot'); }
      if (this.s % 420 === 0) { add(w, 'runner', this.ax + 30, 40); w.flipConveyors(this.ax); }
    } }),

  // 8. Supreme ooze: bounces, sheds slimes and shrinks as it loses health.
  ooze: (w, ax) => ({ x: ax + 370, y: FLOOR, w: 96, h: 72, maxhp: 165, st: 'sit',
    update(w) {
      this.s++; const k = 0.55 + 0.45 * this.hp / this.maxhp; this.w = 96 * k; this.h = 72 * k; const p = w.near(this);
      const stage = 3 - Math.ceil(this.hp / this.maxhp * 3); if (stage > (this.shed || 0)) { this.shed = stage; for (const d of [-1, 1]) add(w, 'slime', this.x + d * 20, this.y - 30, {}); w.sfx('roar'); }
      if (this.st === 'sit') { this.dir = p.x < this.x ? -1 : 1; if (this.s === 20) { const n = 5 + stage * 2; for (let q = 0; q < n; q++) w.shot(this.x, this.y - this.h, (q - (n - 1) / 2) * 0.8, -4.4, { raw: true, g: 0.11, r: 4, color: '#a6ff4d' }); w.sfx('spit'); } if (this.s > pace(w, this, 70)) { this.go('hop'); this.hops = (this.hops || 0) + 1; this.vy = this.hops % 3 === 0 ? -8 : -5.4; this.vx = clamp((p.x - this.x) / 45, -2.8, 2.8); w.sfx('spring'); } }
      else { this.vy += 0.24; this.y += this.vy; this.x += this.vx; if (this.x < this.ax + this.w / 2 || this.x > this.ax + W - this.w / 2) { this.vx *= -1; this.x = clamp(this.x, this.ax + this.w / 2, this.ax + W - this.w / 2); } if (this.y >= FLOOR) { this.y = FLOOR; this.go('sit'); w.sfx('slam'); w.shake(8); if (this.hops % 3 === 0) waves(w, this.x); } }
    } }),

  // 9. Orbital eye: shielded by satellites, spirals and a sweeping beam.
  eye: (w, ax) => ({ x: ax + 340, y: 130, w: 52, h: 52, maxhp: 165, rot: 0, sats: Array.from({ length: 6 }, () => 9), look: 0,
    satPos(i) { const a = this.rot + i / 6 * TAU, r = 48 + Math.sin(this.t / 50) * 8; return { x: this.x + Math.cos(a) * r, y: this.y - 26 + Math.sin(a) * r }; },
    parts() { return [...this.sats.map((hp, i) => { const q = this.satPos(i); return hp > 0 && { id: 's' + i, boss: true, x: q.x, y: q.y + 8, w: 16, h: 16, mult: 0.15 }; }).filter(Boolean), body(this)]; },
    update(w) {
      this.s++; this.rot += rage(this) ? 0.03 : 0.018; const p = w.near(this);
      this.x += clamp((this.ax + W / 2 + Math.sin(this.s / 140) * 170 - this.x) * 0.02, -1.6, 1.6); this.y = 124 + Math.sin(this.s / 47) * 34;
      this.look = Math.atan2(p.y - 12 - this.y + 26, p.x - this.x);
      const c = this.s % pace(w, this, 420);
      if (c < 130 && c % (rage(this) ? 6 : 9) === 0) { for (const o of [0, Math.PI]) { const a = c / 14 + o; w.shot(this.x, this.y - 26, Math.cos(a) * 1.6, Math.sin(a) * 1.6, { color: '#c77dff' }); } if (c % 18 === 0) w.sfx('eshot'); }
      if (c === 170) { this.beam = { a: this.look, t: 0 }; w.sfx('charge'); }
      if (this.beam) { const q = this.beam; q.t++; if (q.t < 50) q.a = this.look; if (q.t === 62) { w.sfx('laser'); w.shake(5); } if (q.t > 62 && q.t < 96) for (const z of w.alive()) { const dx = z.x - this.x, dy = z.y - 12 - this.y + 26, f = dx * Math.cos(q.a) + dy * Math.sin(q.a), n = Math.abs(-dx * Math.sin(q.a) + dy * Math.cos(q.a)); if (f > 0 && n < 11) w.hurtPlayer(z, 1); } if (q.t > 100) this.beam = null; }
      if (c === 330) { for (let k = 0; k < 3; k++) w.aimShot(this.x, this.y - 26, 1.5, (k - 1) * 0.5, { turn: 0.02, r: 4, color: '#ff4f7b', life: 200 }); w.sfx('launch'); }
    } }),

  // 10. Emperor Oxide: armoured king, flying machine, exposed heart.
  oxide: (w, ax) => ({ x: ax + 380, y: FLOOR, w: 44, h: 78, maxhp: 135, st: 'walk', phases: 3, spin: 0,
    parts() { return [body(this, this.phase === 3 && !this.open ? 0.6 : 1)]; },
    nextPhase(w) {
      if (this.phase >= 3) return false;
      this.phase++; this.hp = this.maxhp; this.invuln = true; this.go('morph'); this.vx = 0; w.shots = []; w.shake(16); w.flashT = 14; w.sfx('bigboom'); w.sfx('roar');
      w.boom(this.x, this.y - this.h / 2, 60, false); w.drop('hp', this.x, this.y - 40); w.emit('bossPhase', this);
      if (this.phase === 2) { this.w = 76; this.h = 58; } else { this.w = 46; this.h = 46; }
      return true;
    },
    update(w) {
      this.s++; const p = w.near(this), cx = this.ax + W / 2; if (this.st !== 'charge') this.dir = p.x < this.x ? -1 : 1;
      if (this.st === 'morph') { this.x += (cx - this.x) * 0.04; this.y += ((this.phase === 2 ? 110 : 130) - this.y) * 0.04; if (this.s % 9 === 0) w.boom(this.x + rnd(-40, 40), this.y - rnd(60), 16, false); if (this.s > 120) { this.invuln = false; this.go('a'); } return; }
      if (this.phase === 1) {
        if (this.st === 'walk') { this.x = clamp(this.x + this.dir * 0.7, this.ax + 40, this.ax + 440); if (this.s > pace(w, this, 80)) { this.n = (this.n || 0) + 1; this.go(['slash', 'leap', 'fan'][this.n % 3]); if (this.st === 'leap') { this.vy = -7; this.vx = clamp((p.x - this.x) / 56, -4, 4); w.sfx('spring'); } } }
        else if (this.st === 'slash') { if (this.s === 34 || (rage(this) && this.s === 54)) { w.shot(this.x + this.dir * 26, FLOOR - 9, this.dir * 3.2, 0, { ghost: true, r: 9, look: 'slash', color: '#ff7a2f', wave: true }); w.sfx('slash'); } if (this.s > 74) this.go('walk'); }
        else if (this.st === 'leap') { this.vy += 0.25; this.y += this.vy; this.x = clamp(this.x + this.vx, this.ax + 40, this.ax + 440); if (this.y >= FLOOR) { this.y = FLOOR; w.shake(10); w.sfx('slam'); waves(w, this.x, 2.8); this.go('walk'); } }
        else if (this.st === 'fan') { if (this.s % 26 === 18) { for (let k = -2; k <= 2; k++) w.aimShot(this.x + this.dir * 12, this.y - 60, 2.1, k * 0.2); w.sfx('eshot'); } if (this.s > 84) this.go('walk'); }
      } else if (this.phase === 2) {
        if (this.st === 'a') { this.x += clamp((cx + Math.sin(w.t / 70) * 160 - this.x) * 0.03, -2.5, 2.5); this.y = lerpTo(this.y, 112 + Math.sin(w.t / 30) * 12); if (this.s % 11 === 0) { this.spin += 0.42; for (let k = 0; k < 3; k++) { const a = this.spin + k / 3 * TAU; w.shot(this.x, this.y - 28, Math.cos(a) * 1.55, Math.sin(a) * 1.55, { color: '#ff7a2f' }); } if (this.s % 22 === 0) w.sfx('eshot'); } if (this.s > 200) { this.go('dive'); this.tx = p.x; w.sfx('charge'); } }
        else if (this.st === 'dive') { if (this.s < 40) { this.x += clamp(p.x - this.x, -3.2, 3.2); this.y = lerpTo(this.y, 84); } else { this.y += 7; if (this.y >= FLOOR) { this.y = FLOOR; w.shake(12); w.sfx('slam'); waves(w, this.x, 2.8); this.go('rest'); } } }
        else if (this.st === 'rest') { if (this.s > 70) { this.go('cols'); this.cols = Array.from({ length: 5 }, (_, i) => this.ax + 40 + i * 96 + rnd(-14, 14)); w.sfx('charge'); } }
        else if (this.st === 'cols') { this.y = lerpTo(this.y, 100); if (this.s === 56) { w.sfx('laser'); w.shake(6); } if (this.s > 56 && this.s < 84) for (const x of this.cols) w.zone(x, FLOOR, 14, 220); if (this.s > 96) { this.cols = null; this.go('a'); } }
      } else {
        this.spin += 0.03; this.x += clamp((cx + Math.sin(w.t / 90) * 150 - this.x) * 0.03, -2, 2); this.y = 134 + Math.sin(w.t / 40) * 30;
        const c = this.s % Math.round(520 * w.diff.rate); this.open = c > 400 || c % 130 > 90;
        if (c < 130 && c % 26 === 0) { for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + this.spin; w.shot(this.x, this.y - 23, Math.cos(a) * 1.5, Math.sin(a) * 1.5, { color: c % 52 ? '#ff4f7b' : '#ffb347' }); } w.sfx('eshot'); }
        if (c > 150 && c < 270 && c % 14 === 0) w.shot(this.ax + rnd(10, 470), -10, 0, 1.6, { r: 5, look: 'meteor', color: '#ff7a2f', boom: 20 });
        if (c > 290 && c < 390 && c % 9 === 0) { w.aimShot(this.x, this.y - 23, 2.4, rnd(-0.25, 0.25)); if (c % 18 === 0) w.sfx('eshot'); }
        if (c === 280) waves(w, this.x, 2.6);
      }
    } }),
};
const lerpTo = (a, b) => a + (b - a) * 0.06;
