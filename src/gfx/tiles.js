import { canvas, mix } from './pix.js';
import { hash, TILE } from '../core/util.js';
import { THEMES } from './themes.js';

const cache = new Map();
const S = TILE;
const isGround = (t) => t === 1 || t === 3 || t === 4 || t === 5;

/** Returns the canvas for a solid tile, chosen by exposed edges, depth and variant. */
function solid(theme, up, dn, lf, rt, depth, v, type) {
  const key = [theme, up, dn, lf, rt, depth, v, type].join(); let c = cache.get(key);
  if (c) return c;
  c = canvas(S, S); const g = c.getContext('2d'), T = THEMES[theme], r = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x, y, w, h); }, h = (i) => hash(i + v * 31, 7);
  const dk = depth * 0.17, F = mix(T.fill, '#0b0716', dk), F2 = mix(T.fill2, '#0b0716', dk), D = mix(T.fill, '#0b0716', 0.45 + dk * 0.5), L = mix(T.fill2, '#ffffff', 0.16 * (1 - dk));
  r(0, 0, S, S, F);
  switch (T.style) {
    case 'earth': case 'rock': case 'candy':
      for (let i = 0; i < 5; i++) { const x = h(i) * 13 | 0, y = h(i + 9) * 13 | 0, w = 2 + (h(i + 20) * 3 | 0); r(x, y, w, 2, F2); r(x, y + 2, w, 1, D); }
      if (T.style === 'rock' && v === 2) { r(6, 5, 2, 6, '#7ce8ff'); r(8, 7, 2, 4, '#3a9fd8'); r(6, 5, 1, 2, '#fff'); }
      if (T.style === 'earth' && v === 1) { r(0, 9, S, 1, '#d8433c'); r(0, 10, S, 1, D); }
      if (T.style === 'candy' && v < 2) for (let i = 0; i < 3; i++) r(h(i + 40) * 13 | 0, h(i + 50) * 13 | 0, 3, 1, ['#ffe14d', '#7ce8ff', '#fff'][i]);
      break;
    case 'concrete': r(0, 15, S, 1, D); r(v % 2 ? 7 : 0, 0, 1, S, D); r(v % 2 ? 8 : 1, 0, 1, 15, F2); if (v === 2) { r(4, 4, 1, 5, D); r(5, 8, 3, 1, D); r(8, 9, 1, 3, D); } if (v === 3) { r(3, 6, 10, 1, '#a0522f'); } break;
    case 'plate': case 'hull': r(0, 0, S, 1, L); r(0, 0, 1, S, L); r(0, 15, S, 1, D); r(15, 0, 1, S, D); for (const [x, y] of [[2, 2], [12, 2], [2, 12], [12, 12]]) { r(x, y, 2, 2, F2); r(x + 1, y + 1, 1, 1, D); } if (v === 1) { r(5, 5, 6, 1, D); r(5, 7, 6, 1, D); r(5, 9, 6, 1, D); } if (T.style === 'hull' && v === 2 && depth < 2) r(5, 7, 6, 2, '#7ce8ff'); break;
    case 'strata': for (let y = 2; y < S; y += 4) { r(0, y + (v + y >> 2) % 2, S, 1, F2); r((h(y) * 10) | 0, y + 2, 4, 1, D); } if (v === 3) { r(5, 7, 5, 5, '#7b86a3'); r(6, 8, 3, 3, D); } break;
    case 'ice': r(2, 3, 5, 1, F2); r(9, 10, 5, 1, F2); r(h(1) * 8 | 0, 6, 1, 6, L); r((h(1) * 8 | 0) + 1, 5, 1, 4, L); break;
    case 'tile': r(0, 0, S, 1, L); r(0, 0, 1, S, L); r(0, 7, S, 1, D); r(v % 2 ? 7 : 11, 0, 1, 7, D); r(v % 2 ? 11 : 4, 8, 1, 8, D); if (v === 3) r(2, 10, 1, 3, '#9dff3a'); break;
    case 'brick': r(0, 0, S, 1, F2); r(0, 7, S, 1, D); r(0, 8, S, 1, F2); r(0, 15, S, 1, D); r(v % 2 ? 7 : 3, 0, 1, 7, D); r(v % 2 ? 2 : 11, 8, 1, 7, D); break;
  }
  if (lf) r(0, 0, 1, S, mix(L, '#fff', 0.1)); if (rt) { r(14, 0, 2, S, D); } if (dn) { r(0, 13, S, 3, D); r(0, 15, S, 1, '#0b0716'); }
  if (up) {
    if (type === 4 || type === 5) { r(0, 0, S, 5, '#22182a'); r(0, 0, S, 1, '#8f8aa8'); r(0, 5, S, 1, '#0b0716'); }
    else if (T.style === 'plate' && theme === 'base') { r(0, 0, S, 4, T.top); for (let x = 0; x < S; x += 8) { r(x, 0, 4, 2, T.top2); r(x + 2, 2, 4, 2, T.top2); } r(0, 4, S, 1, '#0b0716'); r(0, 0, S, 1, '#fff2b0'); }
    else if (T.style === 'earth' || T.style === 'candy' || T.style === 'ice') { r(0, 0, S, 4, T.top); r(0, 0, S, 1, mix(T.top, '#ffffff', 0.45)); for (let x = 0; x < S; x += 2) { const q = 1 + (hash(x, v) * 4 | 0); r(x, 4, 2, q, T.top2); r(x, 3, 2, 1, T.top2); } }
    else { r(0, 0, S, 3, T.top); r(0, 0, S, 1, mix(T.top, '#ffffff', 0.4)); r(0, 3, S, 1, T.top2); r(0, 4, S, 1, D); }
    if (lf) { g.clearRect(0, 0, 1, 1); } if (rt) g.clearRect(15, 0, 1, 1);
  }
  cache.set(key, c); return c;
}
function special(theme, t) {
  const key = theme + '#' + t; let c = cache.get(key); if (c) return c;
  c = canvas(S, S); const g = c.getContext('2d'), T = THEMES[theme], r = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x, y, w, h); };
  if (t === 2) { const p = T.plat, l = mix(p, '#ffffff', 0.4), d = mix(p, '#160f26', 0.5); r(0, 0, S, 6, p); r(0, 0, S, 1, l); r(0, 5, S, 1, d); r(0, 6, S, 1, '#160f26'); r(3, 2, 2, 2, d); r(11, 2, 2, 2, d); r(7, 1, 1, 4, d); r(2, 7, 2, 3, d); r(12, 7, 2, 3, d); if (theme === 'candy') { r(1, 1, 3, 4, '#ff5470'); r(8, 1, 3, 4, '#ff5470'); } }
  if (t === 6) { r(0, 0, S, S, '#160f26'); r(1, 1, 14, 14, '#c98a4b'); r(1, 1, 14, 1, '#f0bd7a'); r(1, 1, 1, 14, '#e0a462'); r(3, 3, 10, 10, '#8b5a2f'); for (let i = 0; i < 10; i++) { r(3 + i, 3 + i, 2, 1, '#c98a4b'); r(12 - i, 3 + i, 2, 1, '#c98a4b'); } r(1, 14, 14, 1, '#6d4224'); for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) r(x, y, 1, 1, '#ffe14d'); }
  if (t === 9) { r(2, 0, 12, S, '#160f26'); r(3, 1, 10, 14, '#d8433c'); r(3, 1, 2, 14, '#ff8a6b'); r(11, 1, 2, 14, '#8a2438'); r(2, 4, 12, 1, '#160f26'); r(2, 11, 12, 1, '#160f26'); r(6, 5, 4, 6, '#ffe14d'); r(7, 6, 2, 3, '#160f26'); r(7, 10, 2, 1, '#160f26'); }
  if (t === 7) { for (let i = 0; i < 4; i++) { for (let y = 0; y < 10; y++) { const w = Math.max(1, Math.round(y * 0.4)); r(i * 4 + 2 - (w >> 1), 6 + y, w, 1, y < 3 ? '#fff' : i % 2 ? '#aeb8d4' : '#8791b3'); } } r(0, 15, S, 1, '#3a3f58'); }
  cache.set(key, c); return c;
}

export function drawTiles(g, w, cx, t) {
  const th = w.def.theme, T = THEMES[th], c0 = Math.floor(cx / S), c1 = c0 + 31;
  for (let c = c0; c <= c1; c++) {
    if (c < 0 || c >= w.cols) continue;
    for (let r = 0; r < 17; r++) {
      const k = w.tiles[r * w.cols + c]; if (!k) continue;
      const x = c * S - cx, y = r * S, v = (hash(c, r) * 4) | 0;
      if (isGround(k) || k === 10) {
        const s = (a, b) => { const q = b >= 17 ? 1 : b < 0 ? 1 : w.tile(a, b); return isGround(q) || q === 10; };
        const up = !s(c, r - 1); let depth = 0; if (!up) { depth = 1; while (depth < 3 && s(c, r - depth - 1) && s(c - depth, r) && s(c + depth, r)) depth++; }
        g.drawImage(solid(th, up, !s(c, r + 1), !s(c - 1, r), !s(c + 1, r), depth, v, k), x, y);
        if ((k === 4 || k === 5) && up) { const o = Math.floor(t * 0.9) % 8, d = k === 4 ? o : 8 - o; g.fillStyle = '#ffb347'; for (let i = -1; i < 2; i++) { const q = i * 8 + d; const a = Math.max(0, q), b = Math.min(16, q + 3); if (b > a) g.fillRect(x + a, y + 2, b - a, 2); } }
        if (k === 3 && up) { g.fillStyle = '#ffffff'; if ((t + c * 13) % 160 < 8) g.fillRect(x + 4 + (((t + c * 13) % 160) | 0), y + 1, 3, 1); g.fillStyle = '#8fe0ff88'; g.fillRect(x, y + 5, S, 2); }
        if (k === 10) { g.fillStyle = '#0b0716'; for (const [a, b, m, n] of [[4, 0, 1, 5], [5, 4, 3, 1], [8, 4, 1, 5], [9, 8, 4, 1], [6, 9, 2, 1], [5, 10, 1, 6], [12, 9, 1, 4]]) g.fillRect(x + a, y + b, m, n); g.fillStyle = '#ffffff55'; g.fillRect(x + 5, y + 1, 1, 4); g.fillRect(x + 9, y + 9, 3, 1); }
      } else if (k === 8) {
        const top = w.tile(c, r - 1) !== 8; g.fillStyle = mix(T.liquid, '#160f26', top ? 0.1 : 0.35); const o = top ? Math.round(Math.sin(t / 14 + c * 1.1) * 1.5) + 3 : 0; g.fillRect(x, y + o, S, S - o);
        if (top) { g.fillStyle = mix(T.liquid, '#ffffff', 0.6); g.fillRect(x, y + o, S, 1); if (hash(c, (t / 40) | 0) < 0.25) g.fillRect(x + 6, y + o + 5, 2, 2); }
      } else g.drawImage(special(th, k), x, y);
    }
  }
}

/** Small scenery placed deterministically on exposed ground. */
export function drawDecor(g, w, cx, t) {
  const th = w.def.theme, c0 = Math.floor(cx / S) - 2, r0 = (x, y, a, b, k) => { g.fillStyle = k; g.fillRect(Math.round(x), Math.round(y), a, b); };
  for (let c = c0; c < c0 + 34; c++) {
    if (c < 1 || c >= w.cols) continue; const v = hash(c, 99); if (v > 0.42) continue;
    let r = 3; while (r < 17 && !(isGround(w.tile(c, r)) && !w.tile(c, r - 1))) r++; if (r > 15) continue;
    const x = c * S - cx, y = r * S, k = (v * 24) | 0, sw = Math.sin(t / 30 + c) * 1.5;
    switch (th) {
      case 'jungle': if (k < 4) for (let i = -2; i <= 2; i++) { const h = 7 + (i % 2 ? 0 : 4); for (let q = 0; q < h; q++) r0(x + 8 + i * q * 0.45 + sw * q / h, y - q, 2, 1, q > h - 3 ? '#8fe07a' : '#2f8a4e'); } else if (k < 7) { r0(x + 7, y - 9, 2, 9, '#5e4150'); r0(x + 4 + sw, y - 13, 8, 5, '#d8433c'); r0(x + 5 + sw, y - 14, 6, 1, '#ff8a6b'); r0(x + 6 + sw, y - 12, 2, 2, '#fff'); } else { r0(x + 3, y - 4, 1, 4, '#2f8a4e'); r0(x + 9, y - 5, 1, 5, '#6fcf5a'); r0(x + 8, y - 7, 3, 3, '#ffe14d'); } break;
      case 'city': if (k < 3) { r0(x + 6, y - 40, 3, 40, '#2c2c48'); r0(x + 6, y - 42, 14, 3, '#2c2c48'); if ((t + c * 40) % 90 > 6) r0(x + 14, y - 39, 6, 2, '#ffe9a0'); } else if (k < 6) { r0(x + 2, y - 5, 12, 5, '#5d6288'); r0(x + 5, y - 9, 6, 4, '#4d5070'); r0(x + 9, y - 14, 1, 6, '#a0522f'); } else { r0(x + 4, y - 11, 8, 11, '#a83f3f'); r0(x + 4, y - 12, 8, 2, '#d8635a'); r0(x + 6, y - 8, 4, 2, '#fff'); } break;
      case 'cave': if (k < 7) for (const [a, h, col] of [[4, 9, '#8f6bff'], [7, 15, '#5ef2ff'], [11, 7, '#ff8ae0']]) { for (let q = 0; q < h; q++) { const n = q > h - 3 ? 1 : 3; r0(x + a - (n >> 1), y - q, n, 1, q > h * 0.6 ? '#fff' : col); } } break;
      case 'base': case 'factory': if (k < 4) { r0(x + 3, y - 14, 10, 14, '#2a3331'); r0(x + 4, y - 13, 8, 5, '#0b1a20'); r0(x + 5, y - 12, ((t / 10 + c) % 6) | 0, 1, '#8dff6b'); r0(x + 5, y - 10, ((t / 7 + c * 3) % 6) | 0, 1, '#ffb347'); r0(x + 4, y - 6, 2, 2, '#ff5470'); } else if (k < 7) { r0(x + 5, y - 22, 5, 22, '#59627d'); r0(x + 5, y - 22, 1, 22, '#9aa6c8'); r0(x + 3, y - 14, 9, 3, '#3a3f58'); } break;
      case 'desert': if (k < 5) { r0(x + 6, y - 22, 5, 22, '#3f8a5a'); r0(x + 6, y - 22, 1, 22, '#7fd08a'); r0(x + 1, y - 15, 3, 7, '#3f8a5a'); r0(x + 1, y - 10, 5, 3, '#3f8a5a'); r0(x + 13, y - 19, 3, 8, '#3f8a5a'); r0(x + 11, y - 13, 5, 3, '#3f8a5a'); r0(x + 7, y - 24, 3, 2, '#ff6bb0'); } else { r0(x + 3, y - 6, 10, 6, '#7b86a3'); r0(x + 5, y - 4, 6, 4, '#3a3f58'); r0(x + 3, y - 6, 10, 1, '#c9d2ea'); } break;
      case 'snow': if (k < 5) { for (let q = 0; q < 26; q++) { const n = 2 + ((q % 9) * 1.5 | 0) + (q >> 2); r0(x + 8 - n / 2, y - 32 + q, n, 1, q % 9 < 3 ? '#fff' : '#2f6a72'); } r0(x + 7, y - 6, 3, 6, '#5b3a34'); } else { r0(x + 4, y - 6, 9, 6, '#eaf7ff'); r0(x + 5, y - 11, 7, 6, '#fff'); r0(x + 9, y - 9, 1, 1, '#22183a'); r0(x + 11, y - 8, 3, 1, '#ff8a2f'); } break;
      case 'lab': if (k < 5) { r0(x + 2, y - 28, 12, 28, '#1a3a40'); r0(x + 3, y - 25, 10, 21, '#2fae7c'); r0(x + 3, y - 25, 2, 21, '#b0ffd8'); const b = (t / 3 + c * 9) % 18; r0(x + 7, y - 6 - b, 2, 2, '#e0fff0'); r0(x + 6, y - 17 + sw * 2, 5, 6, '#144844'); r0(x + 1, y - 30, 14, 3, '#7fc9b8'); r0(x + 1, y - 4, 14, 4, '#7fc9b8'); } break;
      case 'ship': if (k < 5) { r0(x + 4, y - 18, 8, 18, '#28254c'); r0(x + 5, y - 16, 6, 8, (t + c * 20) % 80 < 40 ? '#7ce8ff' : '#4a7ad8'); r0(x + 5, y - 5, 2, 2, '#ff5470'); r0(x + 8, y - 5, 2, 2, '#8dff6b'); } break;
      case 'fortress': if (k < 5) { r0(x + 6, y - 24, 4, 24, '#2a141e'); r0(x + 3, y - 26, 10, 3, '#7a2f30'); for (let q = 0; q < 8; q++) r0(x + 8 - (8 - q) / 2 + Math.sin(t / 4 + q) * 1.2, y - 27 - q, 8 - q, 1, q < 3 ? '#ffe14d' : '#ff7a1f'); } else { r0(x + 7, y - 44, 1, 44, '#2a141e'); r0(x + 8, y - 44, 11, 20 + (sw | 0), '#8a2438'); r0(x + 11, y - 39, 4, 4, '#ff9b2f'); } break;
      case 'candy': if (k < 5) { r0(x + 7, y - 20, 2, 20, '#fff'); r0(x + 3, y - 30, 11, 11, '#ff5470'); r0(x + 5, y - 28, 7, 7, '#fff'); r0(x + 7, y - 26, 3, 3, '#ff5470'); } else { r0(x + 3, y - 7, 10, 7, '#7ce8b0'); r0(x + 4, y - 8, 8, 1, '#c8ffe0'); r0(x + 6, y - 5, 1, 2, '#22183a'); r0(x + 10, y - 5, 1, 2, '#22183a'); } break;
    }
  }
}
