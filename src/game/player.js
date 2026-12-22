import { clamp, rnd, TAU, VW } from '../core/util.js';
import { HEROES, WEAPONS } from './data.js';

export function makePlayer(world, idx, member) {
  const hero = HEROES[member.char];
  const maxhp = Math.max(2, hero.hp + world.diff.hp);
  return {
    idx, member, hero, char: member.char, x: 0, y: 0, vx: 0, vy: 0, w: 10, h: 24, dir: 1, aim: { x: 1, y: 0 },
    hp: maxhp, maxhp, inv: 60, cd: 0, energy: 50, speedT: 0, shieldT: 0, domeT: 0, dashT: 0, state: 'play', deadT: 0,
    ground: false, coyote: 0, jbuf: 0, air: 0, dist: 0, crouch: false, hurtT: 0, fireT: 0, drop: 0, ride: null, safe: null, land: 0,
  };
}

const D = Math.SQRT1_2;

export function updatePlayer(w, p, i) {
  const h = p.hero, m = p.member;
  if (p.state === 'dead') {
    p.deadT++;
    p.vy = Math.min(p.vy + w.grav, 6); w.move(p);
    if (p.ground) p.vx *= 0.85;
    if (p.deadT > 100) w.afterDeath(p);
    return;
  }
  if (p.state !== 'play') return;
  for (const k of ['inv', 'cd', 'speedT', 'shieldT', 'domeT', 'hurtT', 'fireT', 'jbuf', 'drop', 'land']) if (p[k] > 0) p[k]--;
  p.energy = Math.min(100, p.energy + 0.045);

  // Aim
  let ax = i.right ? 1 : i.left ? -1 : 0;
  if (ax) p.dir = ax;
  p.crouch = p.ground && i.down && !ax && !i.lock;
  if (i.up) p.aim = ax ? { x: ax * D, y: -D } : { x: 0, y: -1 };
  else if (i.down && !p.crouch) p.aim = ax ? { x: ax * D, y: D } : { x: 0, y: p.ground ? 0 : 1 };
  else p.aim = { x: p.dir, y: 0 };
  if (!p.aim.x && !p.aim.y) p.aim = { x: p.dir, y: 0 };
  if (i.lock && p.ground) ax = 0;
  p.h = p.crouch ? 14 : 24;

  // Horizontal motion
  const sp = h.speed * (p.speedT > 0 ? 1.45 : 1);
  if (p.dashT > 0) {
    p.dashT--; p.vx = p.dir * 6; p.vy = 0; p.inv = Math.max(p.inv, 12);
    w.puff(p.x, p.y - 12, h.color, 2);
    for (const e of w.hittable()) if (w.touch(p, e) && !(e.dashHit > w.t)) { e.dashHit = w.t + 20; w.hitEnemy(e, 6 * h.dmg, p); }
  } else {
    const ice = p.ground && w.tileUnder(p) === 3;
    const want = p.crouch || p.hurtT > 12 ? 0 : ax * sp;
    const acc = p.ground ? (ice ? 0.045 : 0.4) : 0.22;
    p.vx += clamp(want - p.vx, -acc, acc);
  }

  // Jumping
  if (p.ground) { p.fuel = 80; p.coyote = 7; p.air = h.airJumps || 0; } else if (p.coyote > 0) p.coyote--;
  if (i.jumpP) p.jbuf = 8;
  if (p.jbuf > 0) {
    if (p.ground && i.down && !ax && w.onOneWay(p)) { p.drop = 10; p.y += 1; p.ground = false; p.jbuf = 0; p.coyote = 0; }
    else if (p.coyote > 0 || p.air > 0) {
      if (p.coyote <= 0) { p.air--; w.ring(p.x, p.y, h.color, 12); }
      const ride = p.ride;
      p.vy = -h.jump; p.coyote = 0; p.jbuf = 0; p.ground = false; p.ride = null; p.jumping = true;
      if (ride) p.vx += clamp(ride.dx || 0, -1, 1);
      w.sfx('jump'); w.puff(p.x, p.y, '#ffffff', 4);
    }
  }
  if (p.jumping && !i.jump && p.vy < -2) { p.vy = -2; p.jumping = false; }
  if (p.dashT <= 0) {
    p.vy = Math.min(p.vy + w.grav * (Math.abs(p.vy) < 0.8 && i.jump ? 0.6 : 1), 6.5);
    p.hovering = !!(h.hover && i.jump && p.vy > 0.7 && !p.ground && p.fuel > 0);
    if (p.hovering) { p.fuel--; p.vy = 0.7; if (w.t % 4 === 0) w.spark(p.x + rnd(-4, 4), p.y, 0, 1.5, '#58e0ff', 14); }
  }

  const wasAir = !p.ground, fall = p.vy;
  w.move(p);
  if (p.ground && wasAir && fall > 2) { p.land = 8; w.puff(p.x, p.y, '#ffffff', 3); }
  if (p.ground) { p.jumping = false; p.dist += Math.abs(p.vx); }
  p.x = clamp(p.x, w.cam.x + 8, w.cam.x + VW - 8);

  // Terrain effects
  const under = w.tileUnder(p);
  if (p.ground && under === 4) w.shove(p, 0.9);
  if (p.ground && under === 5) w.shove(p, -0.9);
  if (p.ground && !p.ride && w.isSafe(p)) p.safe = { x: p.x, y: p.y };
  const hz = w.hazardAt(p);
  if (hz === 7 && p.inv <= 0) { w.hurtPlayer(p, 1); p.vy = -4; }
  if (hz === 8 || p.y > 300) w.fallOut(p);
  if (p.state !== 'play') return;

  // Shooting
  if (i.swapP && m.pick) { m.slot ^= 1; w.sfx('swap'); }
  if (i.fire && p.cd <= 0) fire(w, p);
  if (i.specialP) special(w, p);
}

export const activeWeapon = (m) => (m.slot && m.pick ? m.pick : { id: 'pulse', lvl: 1 });

export function muzzle(p) {
  const y = p.crouch ? 8 : 15;
  return { x: p.x + p.aim.x * 15, y: p.y - y + p.aim.y * 14 };
}

function fire(w, p) {
  const { id, lvl } = activeWeapon(p.member), d = p.hero.dmg, q = muzzle(p), a = Math.atan2(p.aim.y, p.aim.x);
  const shot = (ang, spd, o) => w.bullets.push({ kind: id, x: q.x, y: q.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, w: 6, h: 6, life: 70, t: 0, owner: p, color: WEAPONS[id].color, ...o });
  p.fireT = 8;
  if (id === 'pulse') { p.cd = 9; shot(a + rnd(-0.02, 0.02), 7, { dmg: d }); }
  if (id === 'spread') {
    p.cd = 17; const n = 1 + lvl * 2;
    for (let k = 0; k < n; k++) shot(a + (k - (n - 1) / 2) * 0.15, 6, { dmg: d * 0.85, life: 46 });
  }
  if (id === 'laser') { p.cd = 24 - lvl * 4; shot(a, 11, { dmg: d * (1.9 + lvl * 0.4), pierce: true, w: 14, h: 6, life: 50 }); }
  if (id === 'flame') { p.cd = 4; shot(a + rnd(-0.14, 0.14), rnd(3.6, 4.4), { dmg: d * (0.42 + lvl * 0.1), pierce: true, w: 10, h: 10, life: 20 + lvl * 5 }); }
  if (id === 'rocket') { p.cd = 40 - lvl * 5; shot(a, 2.5, { dmg: d * 3, boom: 26 + lvl * 7, homing: true, w: 8, h: 8, life: 110 }); }
  if (id === 'bounce') {
    p.cd = 15; const n = lvl > 1 ? 2 : 1;
    for (let k = 0; k < n; k++) shot(a - (p.aim.y === 0 ? 0.25 : 0) + (k ? 0.28 * p.dir : 0), 5, { dmg: d * (1.3 + lvl * 0.2), bounces: 2 + lvl * 2, g: 0.14, w: 8, h: 8, life: 120 });
  }
  w.sfx(id); w.usedWeapon(id);
  w.flash(q.x, q.y, WEAPONS[id].color, 10);
}

function special(w, p) {
  const h = p.hero;
  if (p.energy < h.cost) return w.sfx('deny');
  p.energy -= h.cost;
  w.sfx('special_' + p.char);
  if (p.char === 'ari') {
    w.ring(p.x, p.y - 12, '#ffc23d', 110); w.ring(p.x, p.y - 12, '#ffffff', 80); w.shake(8); p.inv = Math.max(p.inv, 40);
    w.clearShots(p.x, p.y - 12, 130);
    for (const e of w.hittable()) if (Math.hypot(e.x - p.x, e.y - e.h / 2 - p.y + 12) < 120 + e.w / 2) w.hitEnemy(e, 10, p, { x: e.x, y: e.y - e.h / 2 });
  }
  if (p.char === 'luma') { p.dashT = 14; w.clearShots(p.x, p.y - 12, 30); }
  if (p.char === 'tuerca') p.domeT = 240;
  if (p.char === 'michi') {
    w.freezeT = 170; w.shake(5);
    for (let k = 0; k < 4; k++) w.ring(p.x, p.y - 14, '#9dff70', 60 + k * 45);
    w.clearShots(p.x, p.y, 500);
    for (const e of w.hittable()) w.hitEnemy(e, 3, p);
  }
  for (let k = 0; k < 14; k++) w.spark(p.x, p.y - 12, Math.cos(k / 14 * TAU) * 3, Math.sin(k / 14 * TAU) * 3, h.color, 24);
}
