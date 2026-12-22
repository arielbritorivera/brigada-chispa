import { sprite, put, glow } from './pix.js';

const RUST = '#b5532c', RUST2 = '#7a3b2e', STEEL = '#7b86a3', DARK = '#3a3f58', EYE = '#ffe14d', BRASS = '#d9a441';
const key = (p, x, y, f) => { const w = [4, 3, 1, 3][f % 4]; p.line(x - 4, y, x, y, 1, BRASS).ell(x - 5, y - w + 1, 1.4, w * 0.7, BRASS).ell(x - 5, y + w - 1, 1.4, w * 0.7, BRASS); };
const legs = (p, x, y, f, c, h = 7) => { const a = f / 4 * Math.PI * 2; for (const s of [Math.PI, 0]) { const fx = x + Math.cos(a + s) * 4, fy = y - Math.max(0, Math.sin(a + s)) * 3; p.line(x + (s ? -2 : 2), y - h, fx, fy - 2, 3, c); p.box(fx - 2, fy - 3, 6, 3, DARK); } };

// Each painter returns [w, h, draw]. Sprites face right; f is the animation frame.
const ART = {
  soldier: (e, f, a) => [34, 36, (p) => { legs(p, 16, 34, e.aimT > 0 ? 0 : f, RUST2); key(p, 11, 20, f); p.box(11, 16, 11, 12, a, 1).rect(12, 21, 9, 1, BRASS).box(11, 6, 12, 11, '#cdb79a', 2).box(10, 2, 13, 6, RUST, 1).rect(10, 7, 15, 2, RUST2).rect(18, 10, 3, 3, EYE, true).px(14, 14, RUST2).line(17, 20, 28, 20, 3, STEEL).px(29, 20, '#ff4f7b').line(15, 19, 20, 22, 3, a); }],
  runner: (e, f, a) => [32, 24, (p) => { key(p, 10, 8, f); p.line(8, 17, 3, 12 + (f % 2) * 3, 1, '#d98a9a'); p.ell(15, 15, 9, 6, RUST).ell(23, 14, 5, 5, RUST).ell(20, 8, 3, 3, a).rect(24, 12, 2, 2, EYE, true).px(28, 15, '#ff7d9c').rect(9, 14, 8, 1, BRASS); for (const x of [10, 19]) p.ell(x + (f % 2), 20, 2.5, 2.5, DARK); }],
  drone: (e, f, a) => [36, 28, (p) => { const w = [13, 8, 3, 8][f % 4]; p.line(18 - w, 5, 18 + w, 5, 1, '#e8ecf5').line(18, 5, 18, 9, 2, STEEL); p.ell(18, 15, 10, 6, a).rect(9, 14, 19, 2, DARK).ell(21, 15, 3.5, 3.5, '#1a1430').ell(21.5, 15, 2, 2, '#ff4f7b', true).line(11, 21, 9, 24, 2, STEEL).line(25, 21, 27, 24, 2, STEEL); }],
  bat: (e, f, a) => [36, 24, (p) => { if (e.st === 0) { p.poly([[13, 4], [23, 4], [22, 18], [18, 21], [14, 18]], a).rect(16, 14, 2, 2, EYE, true).rect(20, 14, 2, 2, EYE, true); return; } const u = [-7, -2, 5, -2][f % 4]; for (const s of [-1, 1]) p.poly([[18 + s * 3, 10], [18 + s * 10, 9 + u], [18 + s * 16, 13 + u], [18 + s * 11, 14 + u * 0.4], [18 + s * 4, 16]], a); p.ell(18, 12, 5, 5, '#4d3a6b').poly([[14, 9], [14, 4], [17, 8]], '#4d3a6b').poly([[22, 9], [22, 4], [19, 8]], '#4d3a6b').rect(18, 10, 2, 3, EYE, true).rect(21, 10, 2, 3, EYE, true); }],
  mortar: (e, f, a) => [34, 40, (p) => { const o = e.open; p.box(6, 22, 22, 16, RUST, 1).rect(8, 28, 18, 3, a).rect(9, 24, 3, 2, BRASS).rect(22, 24, 3, 2, BRASS).ell(17, 32, 3, 3, BRASS); if (o) { p.line(7, 21, 3, 12, 2, RUST2); const y = 6 + (f % 2) * 2; p.line(17, 22, 15, 19, 2, STEEL).line(15, 19, 19, 17, 2, STEEL).line(19, 17, 17, y + 6, 2, STEEL).ell(17, y + 3, 6, 5, '#f0e2c8').rect(18, y + 2, 2, 2, '#d0264f', true).rect(14, y + 2, 2, 2, '#d0264f', true).rect(14, y + 5, 7, 1, '#d0264f', true); } else p.box(5, 19, 24, 4, RUST2); }],
  shield: (e, f, a) => [40, 38, (p) => { legs(p, 17, 36, e.open ? 0 : f, RUST2); p.box(10, 14, 14, 15, DARK, 1).box(12, 4, 12, 11, STEEL, 2).rect(17, 8, 7, 2, EYE, true).line(17, 4, 11, 1, 2, a); if (e.open) p.line(20, 20, 29, 20, 3, STEEL).box(5, 14, 5, 20, a, 1); else p.box(25, 9, 7, 26, a, 2).rect(27, 13, 2, 18, BRASS).px(28, 21, EYE); }],
  sniper: (e, f, a) => [36, 34, (p) => { p.box(10, 17, 13, 14, '#4c5a3f', 1).ell(17, 12, 6, 6, '#cdb79a').box(10, 5, 14, 5, '#4c5a3f').rect(18, 11, 4, 3, '#ff4f7b', true).line(14, 21, 32, 20, 2, STEEL).rect(20, 17, 5, 2, a); }],
  hopper: (e, f, a) => [32, 34, (p) => { const air = !e.ground, y = air ? 13 : 20; for (let i = 0; i < 4; i++) p.line(12, y + 5 + i * (air ? 3.4 : 1.8), 20, y + 6.5 + i * (air ? 3.4 : 1.8), 1, '#c9d2ea', true); p.box(9, 30, 15, 3, DARK).ell(16, y, 9, 7, a).ell(12, y - 6, 3, 3, a).ell(21, y - 6, 3, 3, a).rect(12, y - 7, 2, 3, '#22183a', true).rect(21, y - 7, 2, 3, '#22183a', true).rect(11, y + 2, 12, 1, RUST2, true); }],
  mine: (e, f, a) => [26, 34, (p) => { const hot = e.arm && f % 2; p.ell(13, 10, 8, 9, hot ? '#ffffff' : a).ell(10, 6, 2, 2.5, '#ffffff', true).line(13, 19, 13, 23, 1, BRASS); p.ell(13, 27, 5, 5, hot ? '#ff4f7b' : DARK).px(13, 27, '#ff4f7b').rect(12, 21, 3, 2, BRASS); }],
  buggy: (e, f, a) => [56, 38, (p) => { p.poly([[4, 24], [8, 17], [30, 17], [38, 12], [50, 21], [52, 27], [4, 28]], a).line(18, 17, 24, 6, 2, STEEL).line(24, 6, 36, 13, 2, STEEL).ell(26, 12, 4, 4, '#cdb79a').box(22, 6, 9, 4, RUST).rect(28, 11, 2, 2, EYE, true).rect(48, 20, 4, 4, EYE, true).rect(6, 23, 44, 2, RUST2).line(8, 17, 3, 10, 2, RUST2); for (const x of [14, 43]) { p.ell(x, 30, 7, 7, '#2a2438').ell(x, 30, 3, 3, BRASS); const q = f / 4 * Math.PI; p.line(x - Math.cos(q) * 5, 30 - Math.sin(q) * 5, x + Math.cos(q) * 5, 30 + Math.sin(q) * 5, 1, STEEL, true); } }],
  tank: (e, f, a) => [68, 42, (p) => { p.box(8, 30, 50, 11, '#2a2438', 4); for (let i = 0; i < 5; i++) p.ell(15 + i * 9, 35, 3.4, 3.4, STEEL).px(15 + i * 9 + (f % 2 ? 2 : -2), 35, DARK); for (let i = 0; i < 12; i++) p.px(11 + i * 4 + (f % 4), 30, STEEL); p.poly([[6, 30], [12, 21], [54, 21], [60, 30]], a).rect(12, 25, 40, 2, RUST2).box(20, 10, 24, 12, RUST, 3).line(42, 16, 62, 16, 4, STEEL).rect(60, 13, 4, 7, DARK).ell(29, 9, 5, 3, RUST2).rect(34, 13, 5, 3, EYE, true).line(23, 10, 19, 1, 1, STEEL); }],
  slime: (e, f, a) => { const s = e.o.small ? 0.62 : 1, sq = !e.ground ? 1.2 : [1, 0.94, 0.88, 0.94][f % 4]; return [36, 32, (p) => { const h = 18 * s * sq, w = 13 * s / Math.sqrt(sq); p.ell(18, 31 - h / 2, w, h / 2 + 1, a).rect(18 - w + 1, 29, w * 2 - 1, 2, a).ell(18 - w * 0.4, 31 - h * 0.75, 2 * s, 1.6 * s, '#f4ffd0', true).ell(20, 31 - h * 0.55, 4 * s, 4 * s, '#f4ffd0', true).ell(21, 31 - h * 0.55, 2 * s, 2.4 * s, '#22183a', true).px(12, 26, '#f4ffd0').px(26, 27, '#f4ffd0'); }]; },
  spitter: (e, f, a) => [36, 40, (p) => { const s = [0, 1, 0, -1][f % 4]; p.line(16, 38, 15 + s, 28, 3, '#3f7a3a').line(15 + s, 28, 18 + s, 18, 3, '#3f7a3a').poly([[15, 36], [4, 31], [9, 38]], '#57a34a').poly([[17, 36], [28, 31], [24, 38]], '#57a34a'); const x = 18 + s; for (const [i, j] of [[-7, -3], [-3, -8], [4, -8], [-6, 4]]) p.ell(x + i, 12 + j, 4, 4, '#d0467f'); p.ell(x, 12, 7, 7, a).ell(x + 2, 12, 4.4, e.open ? 5 : 3, '#fff8e0', true).ell(x + 3.5, 12, 2, 2.4, '#22183a', true); }],
  jet: (e, f, a) => [38, 38, (p) => { p.box(7, 12, 7, 14, STEEL, 1).poly([[8, 26], [13, 26], [10.5, 30 + (f % 2) * 4]], '#ff9b2f', true).box(12, 15, 12, 12, '#dfe6f5', 1).rect(12, 21, 12, 2, a).line(15, 27, 12, 34, 4, '#dfe6f5').line(20, 27, 20, 34, 4, '#dfe6f5').ell(19, 9, 7.5, 7.5, '#dfe6f5').ell(21, 9, 5, 5, '#28305c').rect(21, 7, 3, 2, EYE, true).line(19, 20, 31, 21, 3, STEEL).px(32, 21, '#ff4f7b'); }],
  courier: (e, f) => [38, 32, (p) => { const u = [-6, 0, 5, 0][f % 4]; key(p, 11, 12, f); p.poly([[5, 12], [12, 10], [11, 16]], '#e8c14a').ell(18, 13, 8, 5.5, '#ffd95c').ell(25, 9, 4.5, 4.5, '#ffd95c').poly([[29, 8], [34, 10], [29, 11]], '#ff8a2f').rect(26, 7, 2, 2, '#22183a', true).poly([[14, 12], [21, 12], [16, 12 + u * 1.6]], '#f2b52e'); p.line(17, 18, 17, 21, 1, STEEL).box(11, 21, 13, 10, '#c98a4b', 1).rect(11, 25, 13, 2, '#8b5a2f').rect(16, 21, 3, 10, '#ff5470', true); }],
};

const ACCENTS = { jungle: '#4f9d4c', city: '#5f7fd1', cave: '#9a6be0', base: '#6f9c5a', desert: '#d8a04a', snow: '#6fc3e8', factory: '#e08a3c', lab: '#8fd43a', ship: '#c77dff', fortress: '#d8433c', candy: '#ff8ac6' };

export function drawFoe(g, w, e) {
  const a = ACCENTS[w.def.theme], t = Math.floor(e.t / (e.type === 'drone' || e.type === 'buggy' ? 3 : 7)) % 4;
  if (e.type === 'turret') return turret(g, e, a);
  if (e.type === 'sniper' && e.safe) return;
  const f = w.freezeT > 0 ? 0 : t;
  const k = ['e', e.type, a, f, +!!e.open, +!!e.o.small, +(e.aimT > 0), e.type === 'bat' || e.type === 'hopper' || e.type === 'slime' ? `${e.st}${+!!e.ground}` : '', +!!e.arm].join();
  const [W, H, draw] = ART[e.type](e, f, a);
  let oy = 1; if (e.type === 'courier' || e.type === 'drone' || e.type === 'bat') oy = 5; if (e.type === 'jet') oy = 4;
  put(g, sprite(k, W, H, draw), e.x, e.y + oy, e.dir < 0, e.flash > 0);
  if (e.sight) { const p = w.near(e); g.globalAlpha = 0.5; g.strokeStyle = '#ff4f7b'; g.beginPath(); g.moveTo(e.x + e.dir * 12, e.y - 12); g.lineTo(p.x, p.y - 12); g.stroke(); g.globalAlpha = 1; }
  if (e.type === 'drone') glow(g, e.x + e.dir * 3, e.y - 8, 10, '#ff4f7b', 0.5);
}
function turret(g, e, a) {
  const base = sprite('tb' + a, 30, 24, (p) => p.box(3, 14, 24, 9, DARK, 2).rect(5, 18, 20, 2, a).ell(15, 12, 9, 9, RUST).ell(15, 12, 5, 5, a));
  const k = Math.round(e.a / (Math.PI / 8)), an = k * Math.PI / 8;
  const gun = sprite('tg' + k, 44, 44, (p) => { const c = Math.cos(an), s = Math.sin(an); p.line(22 + c * 5, 22 + s * 5, 22 + c * 17, 22 + s * 17, 4, STEEL).line(22 + c * 16, 22 + s * 16, 22 + c * 18, 22 + s * 18, 5, DARK).ell(22, 22, 3, 3, EYE); });
  put(g, base, e.x, e.y + 1, false, e.flash > 0);
  g.drawImage(gun, Math.round(e.x) - 22, Math.round(e.y) - 33);
}
