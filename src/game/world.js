import { TILE, VW, ROWS, clamp, overlap, rnd, TAU, lerp } from '../core/util.js';
import { DIFFS } from './data.js';
import { makePlayer, updatePlayer } from './player.js';
import { ENEMIES, spawnEnemy } from './enemies.js';
import { makeBoss } from './bosses.js';
import { buildLevel } from './levels.js';

const SOLID = new Set([1, 3, 4, 5, 6, 9, 10]);
export const T = { SOLID: 1, PLAT: 2, ICE: 3, CONV_R: 4, CONV_L: 5, CRATE: 6, SPIKE: 7, LIQUID: 8, BARREL: 9, CRACK: 10 };

// The simulation. No DOM access: everything audible or global goes through `emit`.
export class World {
  constructor(run, emit = () => {}) {
    this.run = run; this.emit = emit;
    this.diff = DIFFS[run.diff];
    this.lv = buildLevel(run.level);
    this.def = this.lv.def;
    this.tiles = this.lv.tiles; this.cols = this.lv.cols;
    this.grav = this.def.grav || 0.28;
    this.t = 0; this.cam = { x: 0, min: 0, max: this.cols * TILE - VW };
    this.particles = []; this.rings = []; this.texts = []; this.bullets = []; this.shots = [];
    this.tileHp = new Map();
    this.combo = 0; this.comboT = 0; this.shakeT = 0; this.hitstop = 0; this.freezeT = 0;
    this.stats = { kills: 0, hurt: 0, best: 0, coins: 0, time: 0 };
    this.boss = null; this.bossState = 'none'; this.done = false; this.toyFound = false; this.cp = -1; this.flashT = 0;
    this.players = run.party.map((m, i) => makePlayer(this, i, m));
    this.pickups = this.lv.items.map((i) => ({ ...i, vy: 0, t: 0, w: 14, h: 14, fixed: true }));
    this.props = this.lv.props.map((p) => ({ ...p, t: 0 }));
    // Returning from the hidden world: continue past the portal instead of from the start.
    if (run.resumeCp !== undefined) { this.cp = run.resumeCp; run.resumeCp = undefined; this.props = this.props.filter((p) => p.kind !== 'portal'); }
    const from = this.lv.checkpoints[this.cp] || this.lv.start;
    this.spawnAt(from); this.populate(this.cp >= 0 ? from.x : 0);
  }
  populate(fromX) {
    this.enemies = this.lv.spawns.filter((s) => s.x > fromX).map((s) => spawnEnemy(this, s.type, s.x, s.y, s.o));
  }
  spawnAt(s) {
    this.players.forEach((p, i) => { if (p.member.lives > 0) this.revive(p, s.x + i * 14, s.y); else p.state = 'out'; });
    this.cam.x = clamp(s.x - 120, 0, this.cam.max);
  }
  revive(p, x, y) {
    Object.assign(p, { x, y, vx: 0, vy: 0, hp: p.maxhp, inv: 120, state: 'play', deadT: 0, h: 24, safe: { x, y }, energy: Math.max(p.energy, 50), ride: null, domeT: 0, dashT: 0, ground: false });
  }

  // ---- queries -----------------------------------------------------------
  tile(c, r) {
    if (c < 0 || c >= this.cols) return 1;
    if (r < 0 || r >= ROWS) return 0;
    return this.tiles[r * this.cols + c];
  }
  setTile(c, r, v) { this.tiles[r * this.cols + c] = v; this.emit('tiles'); }
  solidAt(x, y) { return SOLID.has(this.tile(Math.floor(x / TILE), Math.floor(y / TILE))); }
  tileUnder(p) {
    if (!p.ground) return 0;
    const r = Math.floor((p.y + 1) / TILE);
    return this.tile(Math.floor(p.x / TILE), r) || this.tile(Math.floor((p.x - p.w / 2 + 1) / TILE), r) || this.tile(Math.floor((p.x + p.w / 2 - 1) / TILE), r);
  }
  onOneWay(p) {
    if (p.ride) return true;
    const r = Math.floor((p.y + 1) / TILE), a = this.tile(Math.floor((p.x - p.w / 2) / TILE), r), b = this.tile(Math.floor((p.x + p.w / 2 - 1) / TILE), r);
    return (a === 2 || b === 2) && !SOLID.has(a) && !SOLID.has(b);
  }
  isSafe(p) {
    const r = Math.floor((p.y + 1) / TILE), c = Math.floor(p.x / TILE);
    for (let d = -1; d <= 1; d++) {
      const t = this.tile(c + d, r);
      if (!(SOLID.has(t) || t === 2) || t === 6 || t === 9 || this.tile(c + d, r - 1) === 7) return false;
    }
    return !this.props.some((q) => q.kind === 'fall' && Math.abs(q.x - p.x) < 40 || (q.kind === 'crusher' || q.kind === 'vent' || q.kind === 'spring') && Math.abs(q.x - p.x) < 24);
  }
  hazardAt(p) {
    const y = Math.floor((p.y - 3) / TILE);
    for (const x of [p.x - 3, p.x + 3]) { const t = this.tile(Math.floor(x / TILE), y); if (t === 7 || t === 8) return t; }
    return 0;
  }
  alive() { return this.players.filter((p) => p.state === 'play'); }
  near(e) {
    let best = null, d = 1e9;
    for (const p of this.players) if (p.state === 'play') { const k = Math.abs(p.x - e.x) + Math.abs(p.y - e.y); if (k < d) { d = k; best = p; } }
    return best || this.players[0];
  }
  onScreen(x, m = 0) { return x > this.cam.x - m && x < this.cam.x + VW + m; }
  hittable() {
    const list = this.enemies.filter((e) => e.on && !e.dead && !e.safe);
    if (this.boss && this.bossState === 'fight') list.push(...this.boss.parts());
    return list;
  }
  touch(a, b) { return overlap(a, b); }

  // ---- physics -----------------------------------------------------------
  shove(b, dx) { const vx = b.vx, vy = b.vy; b.vx = dx; b.vy = 0; this.moveX(b); b.vx = vx; b.vy = vy; }
  moveX(b) {
    b.wall = 0;
    if (!b.vx) return;
    b.x += b.vx;
    const s = Math.sign(b.vx), ex = b.x + s * b.w / 2 - (s > 0 ? 0.01 : 0), c = Math.floor(ex / TILE);
    for (let r = Math.floor((b.y - b.h + 1) / TILE); r <= Math.floor((b.y - 1) / TILE); r++) {
      if (SOLID.has(this.tile(c, r))) { b.x = s > 0 ? c * TILE - b.w / 2 : (c + 1) * TILE + b.w / 2; b.wall = s; return; }
    }
  }
  move(b) {
    if (b.ride) {
      b.x += b.ride.dx; b.y = b.ride.y;
      if (Math.abs(b.x - b.ride.x) > b.ride.w / 2 + b.w / 2) b.ride = null;
    }
    this.moveX(b);
    const y0 = b.y;
    b.y += b.vy; b.ground = false;
    const l = Math.floor((b.x - b.w / 2 + 0.01) / TILE), r = Math.floor((b.x + b.w / 2 - 0.01) / TILE);
    if (b.vy >= 0) {
      const row = Math.floor(b.y / TILE);
      for (let q = Math.floor(y0 / TILE); q <= row; q++) for (let c = l; c <= r; c++) {
        const t = this.tile(c, q);
        if (SOLID.has(t) && q * TILE >= y0 - 5 || (t === 2 && !(b.drop > 0) && y0 <= q * TILE + 0.5)) { b.y = q * TILE; b.vy = 0; b.ground = true; b.ride = null; return; }
      }
      if (b.rider !== false && !(b.drop > 0)) for (const p of this.props) {
        if ((p.kind !== 'mover' && p.kind !== 'fall') || p.gone) continue;
        if (Math.abs(b.x - p.x) < p.w / 2 + b.w / 2 && y0 <= p.y + Math.abs(p.dy || 0) + 2 && b.y >= p.y - 2) { b.y = p.y; b.vy = 0; b.ground = true; b.ride = p; return; }
      }
      b.ride = null;
    } else {
      b.ride = null;
      const row = Math.floor((b.y - b.h) / TILE);
      for (let c = l; c <= r; c++) if (SOLID.has(this.tile(c, row))) { b.y = (row + 1) * TILE + b.h; b.vy = 0; b.bonk = true; return; }
    }
  }

  // ---- main step ---------------------------------------------------------
  update(inputs) {
    this.fxStep();
    if (this.hitstop > 0) { this.hitstop--; return; }
    this.t++;
    if (this.freezeT > 0) this.freezeT--;
    if (this.bossState !== 'dead') this.stats.time++;
    if (this.comboT > 0 && --this.comboT === 0) this.combo = 0;
    this.updateProps();
    for (const p of this.players) updatePlayer(this, p, inputs[p.idx] || {});
    this.updateCamera();
    if (this.freezeT <= 0) { this.updateEnemies(); this.updateBoss(); }
    this.updateBullets(); this.updateShots(); this.updatePickups();
    this.lv.checkpoints.forEach((c, i) => {
      if (i > this.cp && this.alive().some((p) => p.x > c.x)) { this.cp = i; this.sfx('checkpoint'); this.text(c.x, c.y - 40, '¡PUNTO DE CONTROL!', '#8dff6b'); this.ring(c.x, c.y - 16, '#8dff6b', 40); }
    });
    if (this.lv.exit && this.alive().some((p) => Math.abs(p.x - this.lv.exit.x) < 14)) this.finish('exit');
  }
  updateCamera() {
    const a = this.players.filter((p) => p.state === 'play' || p.state === 'dead');
    if (!a.length) return;
    const lead = a.length === 1 ? a[0].dir * 36 : 0;
    const tx = clamp(a.reduce((s, p) => s + p.x, 0) / a.length + lead - VW / 2, this.cam.min, this.cam.max);
    this.cam.x += clamp((tx - this.cam.x) * 0.08, -5, 5);
    this.cam.x = clamp(this.cam.x, this.cam.min, this.cam.max);
    if (this.boss === null && this.lv.arenaX && this.bossState === 'none' && this.alive().some((p) => p.x > this.lv.arenaX + 70)) {
      this.bossState = 'intro'; this.introT = 0; this.boss = makeBoss(this, this.def.boss, this.lv.arenaX);
      this.enemies = this.enemies.filter((e) => e.x > this.lv.arenaX); this.shots = [];
      this.emit('bossIntro', this.boss); this.sfx('alarm');
    }
    if (this.bossState !== 'none' && this.bossState !== 'dead') {
      this.cam.max = this.lv.arenaX;
      this.cam.min = Math.max(this.cam.min, Math.min(this.cam.x, this.lv.arenaX));
    }
  }
  updateEnemies() {
    for (const e of this.enemies) {
      if (!e.on) { if (this.onScreen(e.x, 24)) e.on = true; else continue; }
      if (!this.onScreen(e.x, 260)) continue;
      e.t++; if (e.flash > 0) e.flash--;
      ENEMIES[e.type].update(this, e);
      if (e.y > 330) e.dead = true;
      if (!e.dead && !e.harmless) for (const p of this.players) if (p.state === 'play' && overlap(p, e)) this.hurtPlayer(p, 1, e.x);
    }
    this.enemies = this.enemies.filter((e) => !e.dead);
  }
  updateBoss() {
    const b = this.boss;
    if (!b) return;
    if (this.bossState === 'intro') {
      b.t++; b.intro?.(this);
      if (++this.introT > 110) { this.bossState = 'fight'; b.t = 0; this.emit('bossFight', b); }
      return;
    }
    if (this.bossState === 'fight') {
      b.t++; if (b.flash > 0) b.flash--;
      b.update(this);
      for (const part of b.parts()) if (!part.harmless) for (const p of this.players) if (p.state === 'play' && overlap(p, part)) this.hurtPlayer(p, 1, part.x);
    } else if (this.bossState === 'dead') {
      b.deadT++;
      if (b.deadT < 130 && b.deadT % 7 === 0) this.boom(b.x + rnd(-b.w / 2, b.w / 2), b.y - rnd(b.h), 20, false);
      if (b.deadT === 130) { this.boom(b.x, b.y - b.h / 2, 70, false); this.flashT = 20; this.shake(20); b.gone = true; for (let k = 0; k < 24; k++) this.drop('coin', b.x + rnd(-40, 40), b.y - b.h / 2); }
      if (b.deadT > 300) this.finish('boss');
    }
  }
  updateBullets() {
    for (const b of this.bullets) {
      b.t++; b.life--;
      if (b.homing) {
        const s = Math.min(6, Math.hypot(b.vx, b.vy) + 0.16); let a = Math.atan2(b.vy, b.vx), best = null, bd = 150;
        for (const e of this.hittable()) { const d = Math.hypot(e.x - b.x, e.y - e.h / 2 - b.y); if (d < bd) { bd = d; best = e; } }
        if (best) { let d = Math.atan2(best.y - best.h / 2 - b.y, best.x - b.x) - a; d = Math.atan2(Math.sin(d), Math.cos(d)); a += clamp(d, -0.07, 0.07); }
        b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s;
        if (b.t % 2 === 0) this.spark(b.x, b.y, rnd(-0.4, 0.4), rnd(-0.4, 0.4), '#ffb347', 14);
      }
      if (b.g) b.vy += b.g;
      const steps = Math.ceil(Math.hypot(b.vx, b.vy) / 7);
      for (let s = 0; s < steps && b.life > 0; s++) {
        const ox = b.x, oy = b.y;
        b.x += b.vx / steps; b.y += b.vy / steps;
        const c = Math.floor(b.x / TILE), r = Math.floor(b.y / TILE);
        if (r >= 0 && SOLID.has(this.tile(c, r))) {
          this.hitTile(c, r, b.dmg);
          if (b.bounces > 0) {
            b.bounces--; b.hits = null;
            const sx = this.solidAt(b.x, oy); if (sx) b.vx *= -1; else b.vy *= -0.95;
            b.x = ox; b.y = oy; this.puff(b.x, b.y, b.color, 2);
          } else { this.impact(b); break; }
        }
        for (const e of this.hittable()) {
          if (b.hits?.has(e.id ?? e) || Math.abs(b.x - e.x) * 2 > e.w + b.w || b.y + b.h / 2 < e.y - e.h || b.y - b.h / 2 > e.y) continue;
          if (e.block?.(b)) { this.sfx('clang'); this.puff(b.x, b.y, '#cfd8ff', 4); if (b.boom) this.impact(b); b.life = 0; break; }
          this.hitEnemy(e, b.dmg, b.owner, b);
          if (b.pierce) (b.hits ||= new Set()).add(e.id ?? e); else { this.impact(b); break; }
        }
      }
    }
    this.bullets = this.bullets.filter((b) => b.life > 0 && this.onScreen(b.x, 30) && b.y > -30 && b.y < 300);
  }
  impact(b) {
    if (b.life <= 0) return;
    b.life = 0;
    if (b.boom) { this.boom(b.x, b.y, b.boom, true, b.dmg, b.owner); return; }
    this.puff(b.x, b.y, b.color, 3); this.flash(b.x, b.y, b.color, 7);
  }
  updateShots() {
    for (const s of this.shots) {
      s.t++; s.life--;
      if (this.freezeT > 0) continue;
      if (s.g) s.vy += s.g;
      if (s.turn) { const p = this.near(s), a = Math.atan2(s.vy, s.vx), v = Math.hypot(s.vx, s.vy); let d = Math.atan2(p.y - 12 - s.y, p.x - s.x) - a; d = Math.atan2(Math.sin(d), Math.cos(d)); s.vx = Math.cos(a + clamp(d, -s.turn, s.turn)) * v; s.vy = Math.sin(a + clamp(d, -s.turn, s.turn)) * v; }
      s.x += s.vx; s.y += s.vy;
      if (s.friend) {
        for (const e of this.hittable()) if (Math.abs(s.x - e.x) * 2 < e.w + 6 && s.y > e.y - e.h && s.y < e.y) { this.hitEnemy(e, 3, s.friend, s); s.life = 0; break; }
        continue;
      }
      if (!s.ghost && this.solidAt(s.x, s.y) && s.y > 0) {
        if (s.wave) { if (this.solidAt(s.x, s.y - 4)) s.life = 0; }
        else if (s.bounce > 0) { s.bounce--; s.y -= s.vy; s.vy *= -0.85; }
        else { s.life = 0; if (s.boom) this.boom(s.x, s.y, s.boom, false, 0, null, true); else this.puff(s.x, s.y, s.color, 3); continue; }
      }
      const box = { x: s.x, y: s.y + s.r, w: s.r * 2, h: s.r * 2 };
      for (const p of this.players) if (p.state === 'play') {
        if (p.domeT > 0 && Math.hypot(s.x - p.x, s.y - p.y + 12) < 26 && !s.wave) { s.friend = p; s.vx *= -1.5; s.vy *= -1.5; s.g = 0; s.life = 90; s.color = '#58e0ff'; this.sfx('clang'); break; }
        if (overlap(p, box) && p.inv <= 0 && p.dashT <= 0) { this.hurtPlayer(p, 1, s.x); if (!s.wave) s.life = 0; if (s.boom) this.boom(s.x, s.y, s.boom, false); }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0 && this.onScreen(s.x, 60) && s.y < 300 && s.y > -120);
  }
  updateProps() {
    for (const p of this.props) {
      p.t++;
      if (p.kind === 'mover') {
        const a = (this.t + (p.phase || 0)) / p.period * TAU, k = (1 - Math.cos(a)) / 2, nx = p.x0 + p.mx * k, ny = p.y0 + p.my * k;
        p.dx = nx - p.x; p.dy = ny - p.y; p.x = nx; p.y = ny;
      } else if (p.kind === 'fall') {
        p.dx = 0; p.dy = 0;
        if (p.gone) { if (--p.gone === 0) { p.y = p.y0; p.arm = 0; p.vy = 0; } continue; }
        if (this.players.some((q) => q.ride === p) && !p.arm) { p.arm = 1; this.sfx('crack'); }
        if (p.arm) { p.arm++; if (p.arm > 32) { p.vy = (p.vy || 0) + 0.2; p.dy = p.vy; p.y += p.vy; if (p.y > 320) p.gone = 150; } }
      } else if (!this.onScreen(p.x, 60)) continue;
      else if (p.kind === 'gate') {
        const c = (this.t + (p.phase || 0)) % (p.on + p.off); p.live = c > p.off; p.warn = c > p.off - 28 && !p.live;
        if (c === p.off + 1) this.sfx('zap', p.x);
        if (p.live) this.zone(p.x, p.y1, 6, p.y1 - p.y0);
      } else if (p.kind === 'crusher') {
        const c = (this.t + (p.phase || 0)) % p.period, d = p.y1 - p.y0;
        p.warn = c > p.period - 60 && c < p.period - 28;
        p.ext = c < 12 ? 1 : c < 90 ? clamp(1 - (c - 12) / 70, 0, 1) : c > p.period - 8 ? 1 - (p.period - c) / 8 : 0;
        if (c === 0) { this.sfx('slam'); this.shake(4); this.puff(p.x, p.y1, '#ddd', 8); }
        p.y = p.y0 + 12 + (d - 12) * p.ext;
        if (p.ext > 0.1) this.zone(p.x, p.y, 26, p.y - p.y0);
      } else if (p.kind === 'vent') {
        const c = (this.t + (p.phase || 0)) % (p.on + p.off); p.live = c > p.off; p.warn = c > p.off - 30 && !p.live;
        if (c === p.off + 1) this.sfx('flame');
        if (p.live) { this.zone(p.x, p.y, 12, 52); if (this.t % 2 === 0) this.spark(p.x + rnd(-4, 4), p.y - 4, rnd(-0.3, 0.3), rnd(-4, -2), rnd() < 0.5 ? '#ffd35c' : '#ff7a2f', 20, 3); }
      } else if (p.kind === 'icicle') {
        if (p.gone) continue;
        if (!p.arm && this.alive().some((q) => Math.abs(q.x - p.x) < 26 && q.y > p.y)) p.arm = 1;
        if (p.arm && ++p.arm > 22) { p.vy = (p.vy || 0) + 0.3; p.y += p.vy; this.zone(p.x, p.y + 14, 8, 14); if (this.solidAt(p.x, p.y + 14) || p.y > 290) { p.gone = true; this.puff(p.x, p.y + 12, '#bff4ff', 8); this.sfx('crack'); } }
      } else if (p.kind === 'spring') {
        if (p.push > 0) p.push--;
        for (const q of this.alive()) if (q.vy >= 0 && Math.abs(q.x - p.x) < 13 && q.y > p.y - 8 && q.y < p.y + 6) { q.vy = -8.2 * Math.sqrt(this.grav / 0.28); q.ground = false; q.jumping = false; q.ride = null; p.push = 12; this.sfx('spring'); }
      } else if (p.kind === 'portal') {
        if (this.alive().some((q) => Math.hypot(q.x - p.x, q.y - 14 - p.y) < 14)) this.finish('secret');
      } else if (p.kind === 'meteor') {
        if (this.t % p.every === 0 && this.bossState === 'none') this.shot(p.x + rnd(-120, 160), -20, rnd(1.7, 2), 2.2, { r: 5, boom: 22, color: '#ff9b2f', look: 'meteor', life: 200 });
      }
    }
  }
  zone(x, y, w, h) { for (const p of this.players) if (p.state === 'play' && overlap(p, { x, y, w, h })) this.hurtPlayer(p, 1, x); }
  updatePickups() {
    for (const i of this.pickups) {
      i.t++;
      if (!i.fixed) { i.vy = Math.min(i.vy + 0.2, 4); this.move(i); if (i.ground) { i.vx = (i.vx || 0) * 0.8; } if (i.t > 720 || i.y > 320) i.dead = true; }
      for (const p of this.alive()) {
        const d = Math.hypot(p.x - i.x, p.y - 12 - i.y + 7);
        if (i.kind === 'coin' && d < 44 && i.t > 20) { i.x += (p.x - i.x) * 0.16; i.y += (p.y - 6 - i.y) * 0.16; }
        if (overlap(p, i) && (i.fixed || i.t > 12)) { this.collect(p, i); i.dead = true; break; }
      }
    }
    this.pickups = this.pickups.filter((i) => !i.dead);
  }

  // ---- events ------------------------------------------------------------
  collect(p, i) {
    const m = p.member, say = (s, c = '#fff') => this.text(p.x, p.y - 38, s, c);
    if (i.kind === 'coin') {
      this.score(20); this.stats.coins++; this.run.coins++; this.sfx('coin'); this.spark(i.x, i.y - 6, 0, -1, '#ffe36b', 12);
      if (this.run.coins % 100 === 0) { m.lives++; say('¡100 CHISPAS! +1 VIDA', '#8dff6b'); this.sfx('life'); this.emit('medal', 'rich'); }
      return;
    }
    if (i.kind === 'life') { m.lives++; say('+1 VIDA', '#8dff6b'); this.sfx('life'); }
    else if (i.kind === 'hp') { p.hp = Math.min(p.maxhp, p.hp + 2); say('+SALUD', '#ff7d9c'); this.sfx('power'); }
    else if (i.kind === 'speed') { p.speedT = 720; say('¡TURBO!', '#5ef2ff'); this.sfx('power'); }
    else if (i.kind === 'shield') { p.shieldT = 780; say('¡ESCUDO!', '#8fb8ff'); this.sfx('power'); }
    else if (i.kind === 'toy') { this.toyFound = true; this.score(2000); this.sfx('toy'); this.emit('toy', this.run.level); this.ring(i.x, i.y - 8, '#ffe36b', 60); }
    else {
      const had = m.pick?.id === i.kind ? m.pick.lvl : 0;
      m.pick = { id: i.kind, lvl: Math.min(3, had + 1) }; m.slot = 1;
      if (m.pick.lvl === 3) this.emit('medal', 'max');
      this.emit('weapon', m.pick); this.sfx('weapon'); say('NIVEL ' + m.pick.lvl, '#ffe36b');
    }
    this.score(200);
  }
  usedWeapon(id) { const u = (this.run.used ||= {}); if (!u[id]) { u[id] = 1; if (Object.keys(u).length === 6) this.emit('medal', 'arsenal'); } }
  mult() { return Math.min(8, 1 + Math.floor(this.combo / 5)); }
  score(n) { this.run.score += Math.round(n * this.diff.score); }
  hitEnemy(e, dmg, owner, at) {
    if (e.boss) return this.hitBoss(e, dmg, owner, at);
    if (e.dead) return;
    e.hp -= dmg; e.flash = 4; this.sfx('hit');
    if (e.hp <= 0) this.kill(e, owner);
  }
  kill(e, owner) {
    e.dead = true;
    const d = ENEMIES[e.type];
    this.combo++; this.comboT = 170; this.stats.kills++; this.stats.best = Math.max(this.stats.best, this.combo);
    if (this.combo === 25) this.emit('medal', 'combo');
    const pts = d.score * this.mult(); this.score(pts); this.text(e.x, e.y - e.h - 4, String(pts), this.mult() > 1 ? '#ffe36b' : '#fff');
    if (owner?.member) owner.energy = Math.min(100, owner.energy + 7);
    this.boom(e.x, e.y - e.h / 2, 10 + e.w / 2, false);
    this.hitstop = d.score >= 300 ? 4 : 1;
    d.die?.(this, e);
    if (e.o.drop) this.drop(e.o.drop, e.x, e.y - e.h / 2);
    else { const r = Math.random(); if (r < 0.03) this.drop('hp', e.x, e.y - e.h / 2); else if (r < 0.6) this.drop('coin', e.x, e.y - e.h / 2); }
  }
  drop(kind, x, y) { this.pickups.push({ kind, x, y, vx: rnd(-1.2, 1.2), vy: -3, t: 0, w: 14, h: 14, rider: false }); }
  hitBoss(part, dmg, owner, at) {
    const b = this.boss; if (this.bossState !== 'fight' || b.invuln) { this.sfx('clang'); return; }
    b.hp -= dmg * (part.mult ?? 1); b.flash = 3; this.sfx('hit');
    if (owner?.member) owner.energy = Math.min(100, owner.energy + dmg * 0.35);
    if (b.hp <= 0) {
      if (b.nextPhase?.(this)) return;
      b.hp = 0; b.deadT = 0; this.bossState = 'dead'; this.shots = []; this.hitstop = 16; this.shake(14); this.flashT = 12;
      for (const e of this.enemies) if (e.on) { e.dead = true; this.boom(e.x, e.y - e.h / 2, 14, false); }
      this.enemies = []; this.score(5000 * (1 + this.run.level * 0.2)); this.emit('bossDead', b);
      for (const p of this.players) p.inv = 9999;
      if (!b.hurtSomeone) this.emit('medal', 'clean');
    }
  }
  hurtPlayer(p, n, fromX) {
    if (p.state !== 'play' || p.inv > 0 || p.domeT > 0 || p.dashT > 0 || this.bossState === 'dead' || this.done) return;
    if (this.boss) this.boss.hurtSomeone = true;
    if (p.shieldT > 0) { p.shieldT = 0; p.inv = 70; this.sfx('clang'); this.ring(p.x, p.y - 12, '#8fb8ff', 34); return; }
    p.hp -= n; this.stats.hurt++; p.inv = 100; p.hurtT = 22; this.combo = 0;
    this.shake(6); this.hitstop = 5; this.sfx('hurt');
    if (fromX !== undefined) p.vx = p.x < fromX ? -2.4 : 2.4;
    for (let k = 0; k < 8; k++) this.spark(p.x, p.y - 12, rnd(-2, 2), rnd(-3, 0), p.hero.color, 20);
    if (p.hp <= 0) this.killPlayer(p);
  }
  killPlayer(p) {
    p.state = 'dead'; p.deadT = 0; p.vy = -4; p.vx = -p.dir * 1.4; p.h = 14; p.ride = null; p.member.lives--;
    if (p.member.pick) { p.member.pick.lvl--; if (p.member.pick.lvl < 1) { p.member.pick = null; p.member.slot = 0; } }
    this.sfx('die'); this.shake(10); this.emit('death');
  }
  fallOut(p) {
    if (this.boss && this.bossState !== 'dead') this.boss.hurtSomeone = true;
    if (this.bossState !== 'dead') { p.hp--; this.stats.hurt++; this.combo = 0; }
    this.sfx('fall'); this.shake(5);
    if (p.hp <= 0) return this.killPlayer(p);
    const mate = this.players.find((q) => q !== p && q.state === 'play');
    const s = mate?.safe || p.safe || this.lv.start;
    // Bring the camera back to the safe spot; clamping the player instead could drop them over a pit.
    if (!mate) this.cam.x = clamp(Math.min(this.cam.x, s.x - 90), this.cam.min, this.cam.max);
    Object.assign(p, { x: s.x, y: s.y, vx: 0, vy: 0, inv: 110, ride: null, dashT: 0 });
    this.ring(p.x, p.y - 12, p.hero.color, 30);
  }
  afterDeath(p) {
    const mate = this.players.find((q) => q !== p && q.state === 'play');
    if (p.member.lives <= 0) {
      p.state = 'out';
      if (this.players.some((q) => q.state === 'wait')) return this.restartAtCheckpoint();
      if (!this.players.some((q) => q.state === 'play' || q.state === 'dead')) this.finish('over');
      return;
    }
    if (mate) return this.revive(p, mate.x, mate.y - 2);
    if (this.players.some((q) => q !== p && q.state === 'dead')) { p.state = 'wait'; return; }
    this.restartAtCheckpoint();
  }
  restartAtCheckpoint() {
    const c = this.cp >= 0 ? this.lv.checkpoints[this.cp] : this.lv.start;
    this.shots = []; this.bullets = []; this.freezeT = 0;
    this.boss = null; this.bossState = 'none'; this.cam.min = 0; this.cam.max = this.cols * TILE - VW;
    this.pickups = this.pickups.filter((i) => i.fixed);
    this.populate(c.x + 40); this.spawnAt(c); this.emit('respawn');
  }
  finish(how) { if (!this.done) { this.done = how; this.emit('done', how); } }

  flipConveyors(fromX) {
    for (let r = 0; r < ROWS; r++) for (let c = Math.floor(fromX / TILE); c < this.cols; c++) { const t = this.tile(c, r); if (t === 4 || t === 5) this.tiles[r * this.cols + c] = 9 - t; }
    this.sfx('swap');
  }

  // ---- destruction -------------------------------------------------------
  hitTile(c, r, dmg) {
    const t = this.tile(c, r);
    if (t !== 6 && t !== 9 && t !== 10) return;
    const k = r * this.cols + c, hp = (this.tileHp.get(k) ?? (t === 6 ? 3 : t === 9 ? 2 : 5)) - dmg;
    this.tileHp.set(k, hp);
    if (hp > 0) return;
    const x = c * TILE + 8, y = r * TILE + 8;
    this.setTile(c, r, 0); this.score(50);
    if (t === 9) { this.boom(x, y, 46, true, 6, null, true); return; }
    this.sfx('break');
    for (let q = 0; q < 8; q++) this.spark(x, y, rnd(-2, 2), rnd(-3, 0), t === 6 ? '#c98a4b' : '#a9a4b8', 30, 3, 0.2);
    if (t === 10) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) this.hitTile(c + dx, r + dy, 9);
    if (t === 6) { const z = Math.random(); if (z < 0.5) this.drop('coin', x, y); else if (z < 0.58) this.drop('hp', x, y); }
  }
  boom(x, y, r, hurts, dmg = 0, owner = null, hostile = false) {
    this.sfx(r > 40 ? 'bigboom' : 'boom'); this.shake(Math.min(9, r / 6));
    this.flash(x, y, '#ffb347', r * 1.8); this.ring(x, y, '#ffe9b0', r * 1.1);
    for (let k = 0; k < 6 + r / 4; k++) { const a = rnd(TAU), s = rnd(0.4, r / 12); this.particles.push({ k: 'fire', x: x + Math.cos(a) * r * 0.25, y: y + Math.sin(a) * r * 0.25, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.3, life: rnd(16, 34), max: 34, r: rnd(r / 6, r / 3) }); }
    for (let k = 0; k < 6; k++) this.spark(x, y, rnd(-3, 3), rnd(-4, 1), '#ffe36b', 30, 2, 0.15);
    if (hurts) {
      for (const e of this.hittable()) if (Math.hypot(e.x - x, e.y - e.h / 2 - y) < r + Math.min(e.w, e.h) / 2) this.hitEnemy(e, dmg, owner, { x, y });
      const n = Math.ceil(r / TILE), c = Math.floor(x / TILE), q = Math.floor(y / TILE);
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (Math.hypot(i, j) * TILE <= r) this.hitTile(c + i, q + j, dmg || 5);
    }
    if (hostile) for (const p of this.alive()) if (Math.hypot(p.x - x, p.y - 12 - y) < r * 0.8) this.hurtPlayer(p, 1, x);
  }
  clearShots(x, y, r) { for (const s of this.shots) if (Math.hypot(s.x - x, s.y - y) < r) { s.life = 0; this.puff(s.x, s.y, '#fff', 2); this.score(10); } }
  shot(x, y, vx, vy, o = {}) {
    const k = o.raw ? 1 : this.diff.shot;
    this.shots.push({ x, y, vx: vx * k, vy: vy * k, r: 3, t: 0, life: 260, color: '#ff4f7b', ...o });
  }
  aimShot(x, y, spd, spread = 0, o = {}) {
    const p = this.near({ x, y }), a = Math.atan2(p.y - 12 - y, p.x - x) + spread;
    this.shot(x, y, Math.cos(a) * spd, Math.sin(a) * spd, o);
  }

  // ---- cosmetic ----------------------------------------------------------
  sfx(n, x) { this.emit('sfx', n, x); }
  shake(n) { this.shakeT = Math.max(this.shakeT, n); }
  spark(x, y, vx, vy, color, life, r = 2, g = 0) { if (this.particles.length < 500) this.particles.push({ k: 'dot', x, y, vx, vy, color, life, max: life, r, g }); }
  puff(x, y, color, n) { for (let i = 0; i < n; i++) this.spark(x, y, rnd(-1.4, 1.4), rnd(-1.6, 0.4), color, rnd(8, 20)); }
  ring(x, y, color, r) { this.rings.push({ x, y, color, r, t: 0, max: 18 + r / 8 }); }
  flash(x, y, color, r) { this.rings.push({ x, y, color, r, t: 0, max: 6, glow: true }); }
  text(x, y, s, color) { this.texts.push({ x, y, s, color, t: 0 }); }
  fxStep() {
    if (this.shakeT > 0) this.shakeT = Math.max(0, lerp(this.shakeT, 0, 0.1) - 0.1);
    if (this.flashT > 0) this.flashT--;
    for (const p of this.particles) { p.x += p.vx; p.y += p.vy; p.vy += p.g || 0; p.vx *= 0.97; if (p.k === 'fire') p.vy -= 0.02; p.life--; }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const r of this.rings) r.t++; this.rings = this.rings.filter((r) => r.t < r.max);
    for (const t of this.texts) { t.t++; t.y -= 0.5; } this.texts = this.texts.filter((t) => t.t < 55);
  }
}
