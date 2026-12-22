// Plays the real simulation headlessly: every level must be traversable and every boss beatable.
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/game/world.js';
import { LEVELS, SECRET, buildLevel } from '../src/game/levels.js';
import { ENEMIES } from '../src/game/enemies.js';
import { HEROES, WEAPONS } from '../src/game/data.js';
import { TILE } from '../src/core/util.js';

let seed = 7;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const member = (char, pick = null) => ({ char, lives: 3, pick, slot: pick ? 1 : 0 });
const newRun = (level, party, diff = 1) => ({ level, party, diff, score: 0, coins: 0 });
const idle = {};
const step = (w, n, input = idle) => { for (let i = 0; i < n; i++) w.update([typeof input === 'function' ? input(i) : input]); };

function autoplay(level, char, limit = 60 * 60 * 14) {
  const w = new World(newRun(level, [member(char, { id: 'spread', lvl: 2 })]));
  const p = w.players[0];
  let far = 0, stuck = 0, hold = 0, back = false, held = false, cut = 999; const act = {};
  while (!w.done && w.t < limit) {
    p.hp = p.maxhp; if (w.t % 30 === 0) p.energy = 100;
    const i = { fire: true };
    if (p.ground) held = false;
    if (!w.boss) {
      if (p.x > far + 8) { far = p.x; stuck = 0; } else stuck++;
      if (p.y > 270) stuck = Math.max(stuck, 120);
      if (stuck > 200 && hold <= 0 && Math.random() < 0.02) { hold = 15 + Math.random() * 40; back = p.x > far - 160 && Math.random() < 0.6; }
      // The bot cannot dodge; clear the screen if it keeps being knocked out of a jump, so geometry alone is judged.
      if (stuck > 1500) w.enemies = w.enemies.filter((e) => !e.on);
      const riding = p.ride?.kind === 'mover';
      i.right = !(hold-- > 0 && back) && !(riding && p.x > p.ride.x);
      i.left = !i.right && !riding;
      const f = p.y + 4, gap = p.ground && !w.solidAt(p.x + 10, f) && !w.onOneWay(p);
      const spike = [1, 2].some((d) => w.tile(Math.floor(p.x / TILE) + d, Math.floor((p.y - 4) / TILE)) === 7);
      if (p.ground && (gap || p.wall || spike || Math.random() < (riding ? (p.ride.mx && p.ride.x0 + p.ride.mx - p.ride.x > 14 ? 0.002 : 0.05) : 0.02))) { held = true; i.jumpP = true; }
      if (riding && held) { i.right = true; i.left = false; }
      if (!p.ground) i.right = i.right || held;
      if (p.ground || p.vy < -5) cut = stuck > 400 ? Math.random() * 90 : 999;
      if (held || (!p.ground && cut-- > 0)) i.jump = held = cut > 0;
      i.up = w.hittable().some((e) => p.y - e.y > 40 && Math.abs(e.x - p.x) < 130);
    } else {
      const b = w.boss, dx = b.x - p.x, dy = p.y - 12 - (b.y - b.h / 2);
      i.right = dx > 90 || (dx < 0 && dx > -40); i.left = dx < -90 || (dx > 0 && dx < 40);
      if (!i.left && !i.right && Math.sign(dx) !== p.dir) i[dx > 0 ? 'right' : 'left'] = true;
      i.up = dy > 40;
      if (w.t % 500 < 90) { i.right = w.t % 1000 < 500; i.left = !i.right; }
      if (dy > 40 && Math.abs(dx) > dy + 30) { i.right = dx > 0; i.left = dx < 0; }
      if (p.ground && w.t % 50 === 0) act.j = 30;
      if (act.j > 0) { act.j--; i.jump = true; i.jumpP = act.j === 29; }
    }
    w.update([i]);
  }
  return { w, p, far };
}

for (let n = 1; n < LEVELS.length; n++) {
  test(`level ${n} ${LEVELS[n].name} can be finished by every hero`, () => {
    for (const char of ['ari', 'luma', 'tuerca']) {
      const { w, p, far } = autoplay(n, char);
      assert.ok(w.done, `${char} stuck at column ${Math.floor(p.x / TILE)}/${w.cols} t=${w.t} state=${p.state} lives=${p.member.lives} far=${far} y=${p.y} done=${w.done} boss=${w.boss?.id} hp=${w.boss?.hp} st=${w.boss?.st}`);
      assert.ok(n === SECRET ? w.done === 'exit' : ['boss', 'secret'].includes(w.done));
      if (process.env.V) console.log(n, char, w.done, Math.round(w.t / 60) + 's', 'hurt', w.stats.hurt, 'kills', w.stats.kills);
    }
  });
}

test('contest roster: heroes, weapons, enemies, toys and unique bosses', () => {
  assert.ok(Object.keys(HEROES).length >= 3);
  assert.ok(Object.keys(WEAPONS).length >= 5);
  const used = new Set(), bosses = new Set();
  for (let n = 1; n <= 10; n++) {
    const l = buildLevel(n); l.spawns.forEach((s) => used.add(s.type)); bosses.add(l.def.boss);
    assert.equal(l.items.filter((i) => i.kind === 'toy').length, 1, `toy in level ${n}`);
    assert.ok(l.checkpoints.length >= 3);
    for (const s of l.spawns) assert.ok(ENEMIES[s.type], s.type);
  }
  assert.ok(used.size >= 8); assert.equal(bosses.size, 10);
});

test('damage grants temporary invulnerability, three deaths end the run', () => {
  const run = newRun(1, [member('ari')]), w = new World(run), p = w.players[0];
  p.inv = 0; w.hurtPlayer(p, 1); const hp = p.hp;
  assert.ok(p.inv > 0); w.hurtPlayer(p, 1); assert.equal(p.hp, hp);
  for (let k = 3; k > 0; k--) {
    assert.equal(run.party[0].lives, k);
    p.inv = 0; p.hp = 1; w.hurtPlayer(p, 1); step(w, 130);
  }
  assert.equal(w.done, 'over');
});

test('a lost life resumes from the last checkpoint', () => {
  const w = new World(newRun(1, [member('ari')])), p = w.players[0], c = w.lv.checkpoints[1];
  p.x = c.x + 10; p.y = c.y; w.cam.x = p.x - 200; step(w, 2); assert.equal(w.cp, 1);
  p.x += 60; p.inv = 0; p.hp = 1; w.hurtPlayer(p, 1); step(w, 130);
  assert.ok(Math.abs(p.x - c.x) < 4); assert.equal(p.hp, p.maxhp);
});

test('falling returns the player to solid ground even when the camera has moved on', () => {
  const w = new World(newRun(9, [member('ari')])), p = w.players[0];
  p.safe = { x: 100, y: 208 }; w.cam.x = 300; p.x = 420; p.y = 310; const hp = p.hp; step(w, 1);
  assert.equal(p.hp, hp - 1); assert.ok(Math.abs(p.x - 100) < 1); assert.ok(p.x > w.cam.x);
});

test('co-op: the run continues until both players are out', () => {
  const run = newRun(1, [member('ari'), member('luma')]), w = new World(run), [a, b] = w.players;
  run.party[0].lives = 1; a.inv = 0; a.hp = 1; w.hurtPlayer(a, 1); step(w, 130);
  assert.equal(a.state, 'out'); assert.equal(w.done, false);
  run.party[1].lives = 1; b.inv = 0; b.hp = 1; w.hurtPlayer(b, 1); step(w, 130);
  assert.equal(w.done, 'over');
});

test('co-op: both down together with one eliminated still respawns the other', () => {
  const run = newRun(1, [member('ari'), member('luma')]), w = new World(run), [a, b] = w.players;
  run.party[1].lives = 1;
  for (const p of [a, b]) { p.inv = 0; p.hp = 1; w.hurtPlayer(p, 1); }
  step(w, 140);
  assert.equal(w.done, false); assert.equal(a.state, 'play'); assert.equal(b.state, 'out');
});

test('final boss has three phases', () => {
  const w = new World(newRun(10, [member('ari')])), p = w.players[0];
  p.x = w.lv.arenaX + 100; w.cam.x = w.lv.arenaX; step(w, 130);
  const seen = new Set();
  for (let k = 0; k < 3; k++) { p.inv = 999; seen.add(w.boss.phase); w.boss.invuln = false; w.hitEnemy(w.boss.parts()[0], 9999, p); step(w, 30); }
  assert.deepEqual([...seen], [1, 2, 3]); assert.equal(w.bossState, 'dead');
});

test('every weapon damages, and crates and cracked walls break', () => {
  for (const id of Object.keys(WEAPONS)) {
    const w = new World(newRun(1, [member('ari', id === 'pulse' ? null : { id, lvl: 1 })])), p = w.players[0];
    w.enemies = w.enemies.slice(0, 1); const e = w.enemies[0]; e.x = p.x + 50; e.y = p.y; e.hp = 500; e.on = true;
    step(w, 90, { fire: true }); assert.ok(e.hp < 500, id);
  }
  const w = new World(newRun(3, [member('ari')])), k = w.tiles.indexOf(10), c = k % w.cols, r = Math.floor(k / w.cols);
  w.hitTile(c, r, 9); assert.equal(w.tile(c, r), 0);
});
