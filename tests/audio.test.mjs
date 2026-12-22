import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { SONGS, SFX_NAMES } from '../src/core/audio.js';
import { LEVELS } from '../src/game/levels.js';

test('every song is well formed and every level has its own music', () => {
  for (const [name, s] of Object.entries(SONGS)) {
    for (const bar of s.le) assert.match(bar, /^[0-9a-e.\-]{16}$/, `${name}: ${bar}`);
    assert.equal(s.dr.length, 16, name); assert.equal(s.ba.length, 16, name); assert.equal(s.ch.length, s.le.length, name);
  }
  for (let n = 1; n < LEVELS.length; n++) assert.ok(SONGS['s' + n]);
  assert.ok(SONGS.boss && SONGS.final);
});

test('every sound effect requested by the code exists', () => {
  const dir = new URL('../src/', import.meta.url), used = new Set();
  for (const f of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.js'))) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/sfx\('(\w+)'/g)) used.add(m[1]);
  used.delete('special_');
  for (const n of [...used, 'special_ari', 'special_luma', 'special_tuerca', 'special_michi', 'pulse', 'spread', 'laser', 'flame', 'rocket', 'bounce']) assert.ok(SFX_NAMES.includes(n), n);
});
