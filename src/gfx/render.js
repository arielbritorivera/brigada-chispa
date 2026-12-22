import { VW, VH, TAU, clamp } from '../core/util.js';
import { WEAPONS, HEROES, TOYS } from '../game/data.js';
import { sprite, put, glow, canvas } from './pix.js';
import { text, textW } from './font.js';
import { drawBackdrop, drawWeather } from './backdrops.js';
import { drawTiles, drawDecor } from './tiles.js';
import { drawFoe } from './foes.js';
import { drawBoss, beam } from './bossart.js';
import { drawHero, LOOK, heroSprite } from './heroes.js';
import { THEMES } from './themes.js';

// ---- items -----------------------------------------------------------------
const TOY = [
  (p) => p.poly([[4, 8], [20, 8], [12, 21]], '#ff5470').rect(4, 10, 16, 2, '#ffe14d').line(12, 3, 12, 8, 2, '#c98a4b'),
  (p) => p.poly([[12, 1], [21, 10], [12, 20], [4, 10]], '#5ef2ff').line(12, 2, 12, 19, 1, '#ffffff', true).line(5, 10, 20, 10, 1, '#ff5470', true).line(12, 20, 17, 23, 1, '#ffe14d'),
  (p) => p.box(3, 9, 11, 7, '#7b86a3', 1).poly([[14, 7], [20, 4], [20, 21], [14, 18]], '#ffc23d').rect(20, 6, 2, 14, '#fff8c8', true).px(8, 11, '#ff5470'),
  (p) => p.box(2, 11, 20, 7, '#ff5470', 2).box(6, 6, 11, 6, '#ff8a9c', 2).rect(8, 8, 3, 3, '#7ce8ff', true).rect(13, 8, 3, 3, '#7ce8ff', true).ell(7, 18, 3, 3, '#22183a').ell(17, 18, 3, 3, '#22183a'),
  (p) => p.poly([[2, 14], [8, 11], [16, 11], [16, 19], [6, 19]], '#6fcf5a').box(13, 3, 9, 8, '#6fcf5a', 2).rect(7, 19, 3, 3, '#3f8a4e').rect(13, 19, 3, 3, '#3f8a4e').px(18, 6, '#22183a').dots([[5, 11], [8, 9], [11, 8]], '#ffe14d'),
  (p) => p.ell(6, 5, 3, 3, '#a86a3c').ell(18, 5, 3, 3, '#a86a3c').ell(12, 8, 7, 6, '#c98a4b').ell(12, 17, 7, 6, '#c98a4b').ell(12, 18, 4, 4, '#f0d0a0').px(9, 7, '#22183a').px(15, 7, '#22183a').rect(11, 9, 3, 2, '#5b3420', true),
  (p) => p.ell(12, 12, 9, 9, '#ffffff').poly([[12, 7], [16, 11], [14, 16], [10, 16], [8, 11]], '#5a7fe8').px(4, 9, '#5a7fe8').px(20, 9, '#5a7fe8').px(12, 20, '#5a7fe8'),
  (p) => p.line(12, 0, 12, 8, 1, '#ffffff', true).ell(12, 14, 8, 8, '#c77dff').ell(12, 14, 4, 4, '#ffe14d').px(12, 14, '#ff5470'),
  (p) => p.poly([[8, 17], [3, 22], [8, 21]], '#ff5470').poly([[16, 17], [21, 22], [16, 21]], '#ff5470').ell(12, 10, 5, 10, '#f0f4ff').ell(12, 9, 2, 2, '#5ef2ff').rect(10, 20, 5, 3, '#ff9b2f'),
  (p) => p.poly([[3, 19], [2, 6], [8, 12], [12, 3], [16, 12], [22, 6], [21, 19]], '#ffc23d').rect(3, 17, 19, 3, '#ff5470').px(12, 9, '#5ef2ff'),
];
export const toySprite = (i) => sprite('toy' + i, 25, 25, TOY[i]);
export const itemSprite = (kind) => sprite('it' + kind, 22, 22, (p) => {
  if (WEAPONS[kind]) { p.box(2, 3, 18, 16, WEAPONS[kind].color, 3).box(5, 6, 12, 10, '#1a1430', 1); return; }
  if (kind === 'hp') p.box(2, 3, 18, 16, '#fff', 3).rect(9, 6, 4, 10, '#ff5470').rect(6, 9, 10, 4, '#ff5470');
  if (kind === 'life') p.ell(7, 8, 5, 5, '#8dff6b').ell(15, 8, 5, 5, '#8dff6b').poly([[2, 10], [20, 10], [11, 20]], '#8dff6b').rect(10, 7, 2, 8, '#1a4a2a', true).rect(7, 10, 8, 2, '#1a4a2a', true);
  if (kind === 'speed') p.box(2, 3, 18, 16, '#3ac8e8', 3).poly([[12, 4], [6, 12], [10, 12], [9, 18], [16, 9], [12, 9]], '#ffe14d', true);
  if (kind === 'shield') p.poly([[3, 4], [11, 2], [19, 4], [18, 13], [11, 20], [4, 13]], '#5a7fe8').poly([[7, 7], [11, 6], [15, 7], [14, 12], [11, 15], [8, 12]], '#cfe0ff', true);
});
function drawItem(g, i, level) {
  const y = i.y - Math.sin(i.t / 14 + i.x) * 2;
  if (i.kind === 'coin') { const f = Math.floor(i.t / 5 + i.x / 16) % 6, w = [5, 4, 2, 1, 2, 4][f]; put(g, sprite('coin' + w, 14, 16, (p) => p.ell(7, 8, w, 5.5, '#ffc23d').line(7, 6, 7, 10, 1, '#fff6c0', true)), i.x, y); return; }
  if (!i.fixed && i.t > 600 && i.t % 8 < 4) return;
  if (i.kind === 'toy') { glow(g, i.x, y - 9, 26 + Math.sin(i.t / 9) * 4, '#ffe14d', 0.6); put(g, toySprite((level - 1) % 10), i.x, y); return; }
  const c = WEAPONS[i.kind]?.color || { hp: '#ff5470', life: '#8dff6b', speed: '#3ac8e8', shield: '#5a7fe8' }[i.kind];
  glow(g, i.x, y - 8, 20, c, 0.5); put(g, itemSprite(i.kind), i.x, y + 2); if (WEAPONS[i.kind]) text(g, WEAPONS[i.kind].icon, i.x - 2, y - 13, { color: c, shadow: null });
}

// ---- props -----------------------------------------------------------------
function drawProp(g, w, p) {
  const T = THEMES[w.def.theme], x = Math.round(p.x), t = w.t;
  if (p.kind === 'mover' || p.kind === 'fall') {
    if (p.gone) return; const W = Math.round(p.w), y = Math.round(p.y), fall = p.kind === 'fall';
    put(g, sprite(p.kind + W + w.def.theme, W + 2, 14, (q) => { q.box(1, 1, W, 9, fall ? '#a86a4a' : '#7b86a3', 2).rect(3, 1, W - 4, 2, fall ? '#e8b06a' : T.top, true); for (let i = 6; i < W - 3; i += 10) q.px(i, 6, '#160f26'); if (fall) q.line(W / 2 - 4, 3, W / 2 + 2, 9, 1, '#160f26', true); else q.box(W / 2 - 4, 8, 9, 5, '#3a3f58'); }), x + (p.arm ? (t % 4 < 2 ? 1 : -1) : 0), y + 13);
    if (!fall) glow(g, x, y + 13, 14, '#5ef2ff', 0.6);
  } else if (p.kind === 'gate') {
    for (const y of [p.y0, p.y1]) { g.fillStyle = '#160f26'; g.fillRect(x - 7, y - (y ? 5 : 0), 14, 10); g.fillStyle = '#7b86a3'; g.fillRect(x - 6, y - (y ? 4 : 0), 12, 8); g.fillStyle = p.live ? '#ff4f7b' : p.warn && t % 6 < 3 ? '#ffe14d' : '#3a3f58'; g.fillRect(x - 2, y - 1, 4, 3); }
    if (p.live) { beam(g, x, p.y0 + 4, x, p.y1 - 4, true, 6 + Math.sin(t) * 1.5); glow(g, x, (p.y0 + p.y1) / 2, 40, '#ff4f7b', 0.4); } else if (p.warn) beam(g, x, p.y0 + 4, x, p.y1 - 4, false);
  } else if (p.kind === 'crusher') {
    const y = Math.round(p.y ?? p.y0 + 12), s = p.warn ? (t % 4 < 2 ? 1 : -1) : 0; g.fillStyle = '#160f26'; g.fillRect(x - 6, p.y0, 12, y - p.y0 - 16); g.fillStyle = '#7b86a3'; g.fillRect(x - 4, p.y0, 8, y - p.y0 - 16); g.fillStyle = '#c9d2ea'; g.fillRect(x - 4, p.y0, 2, y - p.y0 - 16);
    put(g, sprite('crusher', 34, 24, (q) => { q.box(1, 1, 32, 16, '#59627d', 2); for (let i = 0; i < 5; i++) q.poly([[2 + i * 6, 17], [7 + i * 6, 17], [4.5 + i * 6, 23]], '#dfe6f5'); for (let i = 0; i < 4; i++) q.poly([[4 + i * 8, 12], [8 + i * 8, 6], [11 + i * 8, 6], [7 + i * 8, 12]], '#ffc23d', true); }), x + s, y);
    if (p.warn) { g.fillStyle = t % 8 < 4 ? '#ff4f7b' : '#ffe14d'; g.fillRect(x - 13, p.y1 - 2, 26, 2); }
  } else if (p.kind === 'vent') {
    put(g, sprite('vent', 24, 10, (q) => q.box(1, 2, 22, 7, '#59627d', 1).rect(4, 4, 16, 2, '#160f26', true)), x, p.y + 2);
    if (p.live) for (let i = 0; i < 9; i++) { const k = i / 9, s = 13 - k * 8 + Math.sin(t / 2 + i) * 2, y = p.y - 4 - k * 50; g.fillStyle = k < 0.35 ? '#fff0a0' : k < 0.7 ? '#ff9b2f' : '#d8433c'; g.fillRect(x - s / 2 + Math.sin(t / 3 + i) * 2 | 0, y | 0, s | 0, 7); }
    if (p.live) glow(g, x, p.y - 26, 40, '#ff9b2f', 0.5); else if (p.warn) glow(g, x, p.y - 2, 14, '#ff7a2f', 0.9);
  } else if (p.kind === 'icicle') { if (!p.gone) put(g, sprite('icicle', 14, 20, (q) => q.poly([[1, 0], [12, 0], [7, 18]], '#bfeaff').line(5, 2, 6, 12, 1, '#ffffff', true)), x + (p.arm ? (t % 4 < 2 ? 1 : -1) : 0), p.y + 18); }
  else if (p.kind === 'spring') { const h = p.push > 0 ? 14 : 7; put(g, sprite('spring' + h, 28, 22, (q) => { q.rect(5, 19, 18, 3, '#3a3f58'); for (let i = 0; i < 3; i++) q.line(8, 19 - i * h / 3, 20, 17 - i * h / 3, 1, '#c9d2ea', true); q.box(3, 17 - h, 22, 4, '#ff5470', 1); }), x, p.y + 1); }
  else if (p.kind === 'portal') { glow(g, x, p.y, 34 + Math.sin(t / 10) * 5, '#ff8ac6', 0.8); for (let i = 0; i < 26; i++) { const a = t / 16 + i * 0.5, r = 2 + i * 0.6; g.fillStyle = ['#ff8ac6', '#ffe14d', '#7ce8ff', '#ffffff'][i % 4]; g.fillRect(x + Math.cos(a) * r * 0.75 | 0, p.y + Math.sin(a) * r | 0, 2, 2); } }
}
function drawCheckpoint(g, c, on, t) {
  const x = Math.round(c.x), y = c.y; g.fillStyle = '#160f26'; g.fillRect(x - 2, y - 36, 5, 36); g.fillStyle = '#aeb8d4'; g.fillRect(x - 1, y - 35, 3, 35); g.fillStyle = '#3a3f58'; g.fillRect(x - 6, y - 4, 13, 4);
  g.fillStyle = on ? '#8dff6b' : '#8a5a6a'; for (let i = 0; i < 16; i++) g.fillRect(x + 2 + i, y - 34 + Math.round(on ? Math.sin(t / 7 + i / 3) * 1.5 : i * 0.3), 1, 10 - (i > 12 ? (i - 12) * 2 : 0)); if (on) glow(g, x, y - 34, 20, '#8dff6b', 0.5);
}

// ---- projectiles -----------------------------------------------------------
function drawBullet(g, b) {
  const x = Math.round(b.x), y = Math.round(b.y), a = Math.atan2(b.vy, b.vx), c = Math.cos(a), s = Math.sin(a), q = (o, r, k) => { g.fillStyle = k; g.fillRect(Math.round(b.x + c * o - r / 2), Math.round(b.y + s * o - r / 2), r, r); };
  if (b.kind === 'pulse') { q(-5, 2, '#ff9b2f'); q(-2, 3, b.color); q(1, 4, '#fff'); glow(g, x, y, 9, b.color, 0.7); }
  else if (b.kind === 'spread') { g.fillStyle = b.color; g.fillRect(x - 3, y - 2, 6, 4); g.fillRect(x - 2, y - 3, 4, 6); g.fillStyle = '#fff'; g.fillRect(x - 1, y - 1, 2, 2); glow(g, x, y, 9, b.color, 0.7); }
  else if (b.kind === 'laser') { for (let i = -13; i < 11; i += 2) q(i, 4, b.color); for (let i = -11; i < 11; i += 1) q(i, 2, '#fff'); glow(g, x, y, 18, b.color, 0.7); }
  else if (b.kind === 'flame') { const k = b.t / (b.t + b.life), r = 3 + k * 12; g.globalAlpha = 1 - k * 0.6; g.fillStyle = k < 0.3 ? '#fff6b0' : k < 0.6 ? '#ffb347' : '#e0482f'; g.beginPath(); g.arc(x, y, r / 2 + 1, 0, TAU); g.fill(); g.globalAlpha = 1; glow(g, x, y, r + 6, '#ff9b2f', 0.35); }
  else if (b.kind === 'rocket') { for (let i = -6; i < 5; i++) q(i, i < -3 ? 6 : 4, i > 2 ? '#ff5470' : '#e8ecf5'); q(-8, 4, '#ff9b2f'); glow(g, x - c * 8, y - s * 8, 12, '#ff9b2f', 0.8); }
  else { g.fillStyle = '#160f26'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); g.fillStyle = b.color; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 2, y - 2, 2, 2); glow(g, x, y, 11, b.color, 0.6); }
}
function drawShot(g, s, t) {
  const x = Math.round(s.x), y = Math.round(s.y), L = s.look;
  if (L === 'wave') { for (let i = 0; i < 5; i++) { const h = 13 - i * 2.4; g.fillStyle = ['#fff', '#fff0a0', '#ffd35c', '#ff9b2f', '#b5532c'][i]; g.fillRect(Math.round(x - Math.sign(s.vx) * i * 3), y + 5 - h | 0, 3, h); } glow(g, x, y, 14, '#ffd35c', 0.6); return; }
  if (L === 'slash') { for (let i = -11; i < 12; i++) { const o = Math.sign(s.vx) * (9 - i * i / 15); g.fillStyle = Math.abs(i) < 7 ? '#fff' : s.color; g.fillRect(x + o | 0, y + i, 5 - Math.abs(i) / 4 | 0, 1); } glow(g, x, y, 24, s.color, 0.7); return; }
  if (L === 'rock') { put(g, sprite('rk' + s.color, 18, 18, (p) => p.poly([[3, 6], [9, 2], [15, 6], [14, 14], [6, 15]], s.color)), x, y + 9); return; }
  if (L === 'ice') { put(g, sprite('icicle', 14, 20, (q) => q.poly([[1, 0], [12, 0], [7, 18]], '#bfeaff').line(5, 2, 6, 12, 1, '#ffffff', true)), x, y + 12); return; }
  if (L === 'snow') { put(g, sprite('snowb', 20, 20, (p) => p.ell(10, 10, 7, 7, '#e8f6ff')), x, y + 10); return; }
  if (L === 'bomb') { put(g, sprite('bomb' + ((t >> 2) % 2), 16, 18, (p) => p.ell(8, 11, 5, 5, '#2a2438').line(8, 6, 10, 3, 1, '#c98a4b').px(10, 2, (t >> 2) % 2 ? '#fff' : '#ff9b2f')), x, y + 9); glow(g, x, y - 5, 8, '#ff9b2f', 0.8); return; }
  if (L === 'meteor') { put(g, sprite('meteor', 18, 18, (p) => p.ell(9, 9, 6, 6, '#8a4a3a').ell(10, 11, 3, 3, '#ffb347')), x, y + 9); glow(g, x, y, 20, '#ff7a2f', 0.8); for (let i = 1; i < 6; i++) { g.fillStyle = i < 3 ? '#ffe14d' : '#ff7a2f'; g.fillRect(x - s.vx * i * 2.4 | 0, y - s.vy * i * 2.4 | 0, 5 - i * 0.6, 5 - i * 0.6); } return; }
  const r = s.r + (t % 8 < 4 ? 0.5 : 0); g.fillStyle = '#160f26'; g.beginPath(); g.arc(x, y, r + 1.6, 0, TAU); g.fill(); g.fillStyle = s.color; g.beginPath(); g.arc(x, y, r + 0.6, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * 0.5, 0, TAU); g.fill(); glow(g, x, y, r * 3.4, s.color, 0.6);
}

// ---- players ---------------------------------------------------------------
const scarves = new WeakMap();
function scarf(g, p, t) {
  if (p.char === 'tuerca') return; const a = { x: p.x - p.dir * 3, y: p.y - (p.crouch ? 10 : p.state === 'dead' ? 6 : 17) };
  let s = scarves.get(p); if (!s) { s = Array.from({ length: 7 }, () => ({ ...a })); scarves.set(p, s); } if (Math.hypot(s[0].x - a.x, s[0].y - a.y) > 60) s.forEach((q) => Object.assign(q, a)); s[0] = a;
  for (let i = 1; i < 7; i++) { const q = s[i], o = s[i - 1]; q.y += 0.5 + Math.sin(t / 7 + i) * 0.35; q.x -= p.dir * 0.35; const d = Math.hypot(q.x - o.x, q.y - o.y) || 1, m = 2.8; if (d > m) { q.x = o.x + (q.x - o.x) / d * m; q.y = o.y + (q.y - o.y) / d * m; } }
  const c = LOOK[p.char].top2; for (const pass of [0, 1]) for (let i = 6; i > 0; i--) { const z = i > 4 ? 2 : 3; g.fillStyle = pass ? c : '#160f26'; const o = pass ? 0 : 1; g.fillRect(Math.round(s[i].x) - 1 - o, Math.round(s[i].y) - 1 - o, z + o * 2, z + o * 2); }
}
function drawPlayer(g, w, p, t) {
  if (p.state === 'out' || p.state === 'wait' || p.y > 330) return;
  if (p.speedT > 0 || p.dashT > 0) { const tr = p.trail ||= []; tr.push([p.x, p.y]); if (tr.length > 8) tr.shift(); g.globalAlpha = 0.3; tr.forEach(([x, y], i) => i % 2 === 0 && put(g, heroSprite(p.char, 'run', i, 1, 0), x, y + 4, p.dir < 0)); g.globalAlpha = 1; } else p.trail = null;
  if (p.inv > 0 && p.inv < 900 && p.state === 'play' && t % 6 < 3 && p.dashT <= 0) { /* blink */ } else { scarf(g, p, t); drawHero(g, p, t, put, p.hurtT > 18); }
  if (p.shieldT > 0 && (p.shieldT > 120 || t % 8 < 4)) { g.strokeStyle = '#8fb8ff'; g.beginPath(); g.arc(Math.round(p.x), Math.round(p.y - 13), 19 + Math.sin(t / 8), 0, TAU); g.stroke(); glow(g, p.x, p.y - 13, 24, '#5a7fe8', 0.4); }
  if (p.domeT > 0 && (p.domeT > 60 || t % 8 < 4)) { for (const [r, a] of [[26, 0.9], [23, 0.35]]) { g.globalAlpha = a; g.strokeStyle = '#58e0ff'; g.beginPath(); g.arc(Math.round(p.x), Math.round(p.y - 12), r, 0, TAU); g.stroke(); } g.globalAlpha = 1; glow(g, p.x, p.y - 12, 32, '#58e0ff', 0.45); }
  if (w.players.length > 1) text(g, 'J' + (p.idx + 1), p.x, p.y - 44, { align: 0.5, color: p.idx ? '#5ef2ff' : '#ffe14d' });
}

// ---- world -----------------------------------------------------------------
let dark = null;
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function drawDarkness(g, w, cx) {
  dark ||= canvas(VW, VH); const d = dark.getContext('2d'); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, VW, VH); d.fillStyle = w.def.theme === 'lab' ? '#04140fa8' : '#07051cb8'; d.fillRect(0, 0, VW, VH); d.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a = 1) => { x -= cx; if (x < -r || x > VW + r) return; const k = d.createRadialGradient(x, y, r * 0.15, x, y, r); k.addColorStop(0, `rgba(0,0,0,${a})`); k.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = k; d.fillRect(x - r, y - r, r * 2, r * 2); };
  for (const p of w.players) if (p.state === 'play' || p.state === 'dead') { hole(p.x, p.y - 12, 120); hole(p.x + p.aim.x * 90, p.y - 12 + p.aim.y * 90, 95, 0.8); }
  for (const b of w.bullets) hole(b.x, b.y, 34, 0.5); for (const s of w.shots) hole(s.x, s.y, 26, 0.7); for (const r of w.rings) hole(r.x, r.y, r.r * 1.4, 0.6);
  for (const e of w.enemies) if (e.on) hole(e.x, e.y - e.h / 2, 34, 0.55); for (const i of w.pickups) if (i.kind !== 'coin') hole(i.x, i.y - 8, 40, 0.8); for (const p of w.props) if (p.kind === 'portal' || p.kind === 'mover') hole(p.x, p.y, 46, 0.7);
  if (w.boss) hole(w.boss.x, w.boss.y - w.boss.h / 2, 170); g.drawImage(dark, 0, 0);
}
export function drawWorld(g, w, t) {
  const quake = calm ? 0 : w.shakeT, sx = quake ? Math.round((Math.random() - 0.5) * quake) : 0, sy = quake ? Math.round((Math.random() - 0.5) * quake) : 0, cx = Math.round(w.cam.x);
  g.save(); g.translate(sx, sy); drawBackdrop(g, w.def.theme, cx, t);
  drawDecor(g, w, cx, t);
  g.save(); g.translate(-cx, 0);
  for (const e of w.enemies) if (e.type === 'sniper' && w.onScreen(e.x, 40)) { put(g, sprite('win' + w.def.theme, 32, 38, (p) => p.box(1, 1, 30, 34, '#5d4a68', 2).rect(5, 5, 22, 26, '#120c20').rect(1, 32, 30, 4, '#8f7a9c')), e.x, e.y + 5); }
  for (const p of w.props) if (w.onScreen(p.x, 80) && p.kind === 'crusher') drawProp(g, w, p);
  g.restore();
  drawTiles(g, w, cx, t);
  g.save(); g.translate(-cx, 0);
  for (const p of w.props) if (w.onScreen(p.x, 80) && p.kind !== 'crusher') drawProp(g, w, p);
  w.lv.checkpoints.forEach((c, i) => w.onScreen(c.x, 30) && drawCheckpoint(g, c, i <= w.cp, t));
  if (w.lv.exit) drawProp(g, w, { kind: 'portal', x: w.lv.exit.x, y: w.lv.exit.y - 22 });
  for (const i of w.pickups) if (w.onScreen(i.x, 30)) drawItem(g, i, w.run.level);
  if (w.boss && w.bossState !== 'none') drawBoss(g, w);
  for (const e of w.enemies) if (e.on && w.onScreen(e.x, 60)) { drawFoe(g, w, e); if (w.freezeT > 0) glow(g, e.x, e.y - e.h / 2, 18, '#9dff70', 0.5); }
  for (const p of w.players) drawPlayer(g, w, p, t);
  for (const b of w.bullets) drawBullet(g, b);
  for (const s of w.shots) drawShot(g, s, w.t);
  for (const p of w.particles) {
    const k = p.life / p.max;
    if (p.k === 'fire') { g.fillStyle = k > 0.75 ? '#fffbe0' : k > 0.5 ? '#ffd35c' : k > 0.28 ? '#ff7a2f' : '#5a3048'; g.beginPath(); g.arc(Math.round(p.x), Math.round(p.y), Math.max(1, p.r * (0.4 + k * 0.6)), 0, TAU); g.fill(); }
    else { g.globalAlpha = Math.min(1, k * 2); g.fillStyle = p.color; const r = Math.max(1, Math.round(p.r * (0.5 + k * 0.5))); g.fillRect(Math.round(p.x - r / 2), Math.round(p.y - r / 2), r, r); g.globalAlpha = 1; }
  }
  for (const r of w.rings) { const k = r.t / r.max; if (r.glow) { glow(g, r.x, r.y, r.r, r.color, 1 - k); continue; } g.globalAlpha = 1 - k; g.strokeStyle = r.color; g.lineWidth = 3 * (1 - k) + 0.5; g.beginPath(); g.arc(Math.round(r.x), Math.round(r.y), r.r * (1 - (1 - k) ** 3), 0, TAU); g.stroke(); g.lineWidth = 1; g.globalAlpha = 1; }
  g.restore();
  if (w.def.dark) drawDarkness(g, w, cx);
  drawWeather(g, w.def.theme, cx, t);
  g.save(); g.translate(-cx, 0); for (const q of w.texts) text(g, q.s, q.x, q.y, { align: 0.5, color: q.color, outline: '#160f26', shadow: null }); g.restore();
  g.restore();
  if (w.freezeT > 0) { g.globalAlpha = Math.min(0.18, w.freezeT / 300); g.fillStyle = '#9dff70'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
  if (w.flashT > 0 && !calm) { g.globalAlpha = clamp(w.flashT / 20, 0, 0.8); g.fillStyle = '#fff'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
}

// ---- HUD -------------------------------------------------------------------
const panel = (g, x, y, w, h) => { g.fillStyle = '#0d081ccc'; g.fillRect(x + 1, y, w - 2, h); g.fillRect(x, y + 1, w, h - 2); };
export function portrait(g, char, x, y, s = 24) { const i = heroSprite(char, 'idle', 0, 1, 0); g.fillStyle = HEROES[char].color + '55'; g.fillRect(x, y, s, s); g.drawImage(i, 14, char === 'tuerca' ? 13 : 16, 24, 20, x, y + 2, s, s - 4); g.strokeStyle = '#fff'; g.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1); }
export function drawHud(g, w, t, mute) {
  w.players.forEach((p, i) => {
    const m = p.member, L = i === 0, x = L ? 6 : VW - 134; panel(g, x, 6, 128, 34); portrait(g, p.char, x + 3, 9, 28); g.globalAlpha = p.state === 'out' ? 0.4 : 1;
    text(g, '♥', x + 35, 9, { color: '#ff5470' }); text(g, '×' + m.lives, x + 42, 9);
    const n = p.maxhp; for (let k = 0; k < n; k++) { g.fillStyle = '#160f26'; g.fillRect(x + 62 + k * 8, 9, 7, 7); g.fillStyle = k < p.hp ? (p.hp === 1 && t % 20 < 10 ? '#fff' : '#ff5470') : '#4a3a55'; g.fillRect(x + 63 + k * 8, 10, 5, 5); if (k < p.hp) { g.fillStyle = '#ffc0cc'; g.fillRect(x + 63 + k * 8, 10, 5, 1); } }
    const wp = m.slot && m.pick ? m.pick : { id: 'pulse', lvl: 1 }; text(g, WEAPONS[wp.id].name, x + 35, 20, { color: WEAPONS[wp.id].color }); for (let k = 0; k < 3; k++) { g.fillStyle = k < wp.lvl ? WEAPONS[wp.id].color : '#4a3a55'; g.fillRect(x + 113 + k * 4, 21, 3, 5); }
    g.fillStyle = '#4a3a55'; g.fillRect(x + 35, 31, 89, 4); const full = p.energy >= p.hero.cost; g.fillStyle = full ? (t % 16 < 8 ? '#fff' : p.hero.color) : '#8a7a9c'; g.fillRect(x + 35, 31, 89 * p.energy / 100, 4); g.fillStyle = '#160f26'; g.fillRect(x + 35 + 89 * p.hero.cost / 100, 31, 1, 4); g.globalAlpha = 1;
  });
  const solo = w.players.length === 1, cx = solo ? VW - 6 : VW / 2, al = solo ? 1 : 0.5; text(g, String(w.run.score).padStart(7, '0'), cx, 9, { align: al, color: '#ffe14d', outline: '#160f26' }); text(g, w.def.secret ? 'NIVEL ?' : 'NIVEL ' + w.run.level, cx, 20, { align: al, outline: '#160f26' });
  text(g, '•' + w.run.coins % 100, cx, 31, { align: al, color: '#ffc23d', outline: '#160f26' }); if (w.toyFound) g.drawImage(toySprite((w.run.level - 1) % 10), solo ? VW - 70 : VW / 2 + 28, 12);
  if (mute) text(g, 'SIN SONIDO', VW / 2, 9, { align: 0.5, color: '#8a7a9c' });
  if (w.combo >= 3) { const s = w.combo + ' COMBO  ×' + w.mult(), y = solo ? 48 : 46; text(g, s, solo ? VW - 6 : VW / 2, y, { align: al, color: w.mult() > 3 ? '#ff7a4d' : '#fff', outline: '#160f26' }); g.fillStyle = '#ffe14d'; g.fillRect(solo ? VW - 66 : VW / 2 - 30, y + 10, 60 * w.comboT / 170, 2); }
  const b = w.boss; if (b && w.bossState !== 'none' && w.bossState !== 'dead') { const k = w.bossState === 'intro' ? clamp((w.introT - 40) / 60, 0, 1) : b.hp / b.maxhp, W = 240, x = (VW - W) / 2; text(g, b.name, VW / 2, 236, { align: 0.5, outline: '#160f26' }); g.fillStyle = '#160f26'; g.fillRect(x - 2, 247, W + 4, 10); g.fillStyle = '#4a2438'; g.fillRect(x, 249, W, 6); g.fillStyle = b.flash ? '#fff' : '#ff4f7b'; g.fillRect(x, 249, W * k, 6); g.fillStyle = '#ffb0c4'; g.fillRect(x, 249, W * k, 1); if (b.phases) for (let i = 0; i < 3; i++) { g.fillStyle = i < 3 - b.phase + 1 ? '#ffc23d' : '#4a2438'; g.fillRect(x + W + 6 + i * 7, 249, 5, 6); } }
  if (w.bossState === 'intro') { const y = 104, k = w.introT; g.fillStyle = '#160f26dd'; g.fillRect(0, y, VW, 44); for (let i = -1; i < 21; i++) { g.fillStyle = '#ffc23d'; const q = i * 24 + (k % 24); for (let r = 0; r < 5; r++) { g.fillRect(q - r, y + r, 12, 1); g.fillRect(VW - q + r, y + 39 + r, 12, 1); } } if (k % 20 < 14) text(g, '¡PELIGRO!', VW / 2, y + 12, { align: 0.5, scale: 2, color: '#ff4f5f' }); text(g, b.name, VW / 2, y + 30, { align: 0.5 }); }
}
export { panel, textW, TOYS };
