import { VW, VH } from '../core/util.js';
import { save, persist } from '../core/storage.js';
import { sfx, playSong } from '../core/audio.js';
import { text, textW } from '../gfx/font.js';
import { MEDALS } from '../game/data.js';

// Scene host: one active scene, an iris transition and medal toasts.
export const app = { scene: null, t: 0, next: null, wipe: 0, toasts: [], coop: false };
export function go(scene) { if (app.next) return; app.next = scene; app.wipe = 1; }
export function setScene(s) { app.scene = s; s.enter?.(); if (s.song !== undefined) playSong(s.song); }
export function medal(id) { if (!MEDALS[id] || save.medals.includes(id)) return; save.medals.push(id); persist(); app.toasts.push({ id, t: 0 }); sfx('medal'); }

export function stepApp(input) {
  app.t++;
  if (app.next) { app.wipe += 1; if (app.wipe === 18) { setScene(app.next); } if (app.wipe >= 36) { app.next = null; app.wipe = 0; } if (app.wipe < 18) return; }
  app.scene.update(input, app.t);
  if (app.toasts[0] && ++app.toasts[0].t > 200) app.toasts.shift();
}
export function drawApp(g) {
  g.globalAlpha = 1; app.scene.draw(g, app.t);
  const q = app.toasts[0]; if (q) { const [n, d] = MEDALS[q.id], w = Math.max(textW(n), textW(d)) + 34, y = q.t < 14 ? -34 + q.t * 3 : q.t > 186 ? 8 - (q.t - 186) * 3 : 8, x = (VW - w) / 2 | 0; box(g, x, y, w, 30, '#ffc23d'); text(g, '★', x + 12, y + 11, { color: '#ffc23d', scale: 2, align: 0.5 }); text(g, n, x + 26, y + 6, { color: '#ffe14d' }); text(g, d, x + 26, y + 18); }
  if (app.wipe) { const k = app.wipe < 18 ? app.wipe / 18 : 1 - (app.wipe - 18) / 18; g.fillStyle = '#0d081c'; for (let y = 0; y < VH; y += 30) for (let x = 0; x < VW; x += 30) { const s = Math.min(30, Math.max(0, (k * 1.9 - (x / VW) * 0.9) * 32)) | 0; g.fillRect(x + (30 - s >> 1), y + (30 - s >> 1), s, s); } }
}
export function box(g, x, y, w, h, edge = '#5a4a8c', fill = '#140d2aee') { g.fillStyle = '#0d081c'; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = edge; g.fillRect(x, y, w, h); g.fillStyle = fill.slice(0, 7); g.fillRect(x + 2, y + 2, w - 4, h - 4); g.fillStyle = '#ffffff22'; g.fillRect(x + 2, y + 2, w - 4, 1); }

/** Vertical menu. Items: { label, act, value, left, right, off }. */
export class Menu {
  constructor(items, o = {}) { this.items = items; this.i = 0; Object.assign(this, { x: VW / 2, y: 150, gap: 16, align: 0.5 }, o); }
  update(m) {
    const n = this.items.length;
    if (m.upP || m.downP) { do { this.i = (this.i + (m.upP ? n - 1 : 1)) % n; } while (this.items[this.i].off); sfx('move'); }
    const it = this.items[this.i];
    if (m.leftP && it.side) { it.side(-1); sfx('move'); } if (m.rightP && it.side) { it.side(1); sfx('move'); }
    if (m.fireP || m.jumpP) { if (it.act) { sfx('ok'); it.act(); } else if (it.side) { it.side(1); sfx('move'); } }
    if (m.specialP && this.back) { sfx('back'); this.back(); }
  }
  /** Pointer support: returns true when a row was hit. */
  tap(x, y) { const k = Math.round((y - this.y - 3) / this.gap); if (k < 0 || k >= this.items.length || this.items[k].off) return false; this.i = k; const it = this.items[k]; if (it.act) { sfx('ok'); it.act(); } else if (it.side) { it.side(x < VW / 2 ? -1 : 1); sfx('move'); } return true; }
  draw(g, t) { this.items.forEach((it, k) => { const on = k === this.i, y = this.y + k * this.gap, s = it.label + (it.value ? '  < ' + it.value() + ' >' : ''); if (on) { const w = textW(s) + 30; g.fillStyle = '#ff4f7b'; g.fillRect(this.x - w * this.align | 0, y - 4, w | 0, 14); g.fillStyle = '#ff8aa8'; g.fillRect(this.x - w * this.align | 0, y - 4, w | 0, 1); text(g, '>', this.x - w * this.align + 5 + Math.sin(t / 6) * 2, y); } text(g, s, this.x, y, { align: this.align, color: it.off ? '#5a4a7c' : on ? '#fff' : '#cfc4f0' }); }); }
}
