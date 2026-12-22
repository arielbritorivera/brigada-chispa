// Pixel-art rasteriser: draws shaded, outlined parts at native resolution.
const cache = new Map();
export function rgb(hex) {
  let v = cache.get(hex);
  if (!v) { const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex, n = parseInt(h.slice(1), 16); v = [n >> 16, (n >> 8) & 255, n & 255]; cache.set(hex, v); }
  return v;
}
const pack = (r, g, b) => (255 << 24) | (b << 16) | (g << 8) | r;
const mixTo = ([r, g, b], [R, G, B], k) => [r + (R - r) * k, g + (G - g) * k, b + (B - b) * k];
export const mix = (a, b, k) => '#' + mixTo(rgb(a), rgb(b), k).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const ramps = new Map();
// Highlights drift to warm yellow, shadows to deep violet.
function ramp(hex) {
  let r = ramps.get(hex);
  if (!r) { const c = rgb(hex); r = [c, mixTo(c, [255, 246, 200], 0.38), mixTo(c, [38, 18, 66], 0.42)].map((v) => pack(...v.map(Math.round))); ramps.set(hex, r); }
  return r;
}
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Int32Array(w * h); this.m = new Uint8Array(w * h); }
  mark(x, y) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.m[y * this.w + x] = 1; }
  commit(color, flat) {
    const { w, h, m, d } = this, [base, light, dark] = ramp(color), at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) {
      let c = base;
      if (!flat) { const up = !at(x, y - 1), dn = !at(x, y + 1), lf = !at(x - 1, y), rt = !at(x + 1, y); if ((up && !dn) || (lf && !rt && !dn)) c = light; else if ((dn && !up) || (rt && !lf)) c = dark; }
      d[y * w + x] = c;
    }
    m.fill(0); return this;
  }
  rect(x, y, w, h, c, flat) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.mark(x + i, y + j); return this.commit(c, flat); }
  /** Rectangle with clipped corners. */
  box(x, y, w, h, c, k = 1) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const e = Math.min(i, w - 1 - i) + Math.min(j, h - 1 - j); if (e >= k) this.mark(x + i, y + j); } return this.commit(c); }
  ell(cx, cy, rx, ry, c, flat) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.02) this.mark(x, y); return this.commit(c, flat); }
  line(x0, y0, x1, y1, t, c, flat) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5)), o = (t - 1) / 2;
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let a = 0; a < t; a++) for (let b = 0; b < t; b++) if (t < 4 || Math.hypot(a - o, b - o) <= t / 2 + 0.1) this.mark(x - o + a, y - o + b); }
    return this.commit(c, flat);
  }
  poly(p, c, flat) {
    const ys = p.map((q) => q[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const xs = [];
      for (let i = 0; i < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length]; if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + (y - ay) / (by - ay) * (bx - ax)); }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x <= Math.round(xs[i + 1]); x++) this.mark(x, y);
    }
    return this.commit(c, flat);
  }
  px(x, y, c) { this.mark(x, y); return this.commit(c, true); }
  dots(list, c) { for (const [x, y] of list) this.mark(x, y); return this.commit(c, true); }
  mirror() { const { w, h, d } = this; for (let y = 0; y < h; y++) for (let x = 0; x < w >> 1; x++) d[y * w + w - 1 - x] = d[y * w + x]; return this; }
  outline(c = '#160f26') {
    const { w, h, d } = this, o = ramp(c)[0], s = d.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!s[y * w + x] && ((x && s[y * w + x - 1]) || (x < w - 1 && s[y * w + x + 1]) || (y && s[(y - 1) * w + x]) || (y < h - 1 && s[(y + 1) * w + x]))) d[y * w + x] = o;
    return this;
  }
  bake() { const c = canvas(this.w, this.h), g = c.getContext('2d'); g.putImageData(new ImageData(new Uint8ClampedArray(this.d.buffer), this.w, this.h), 0, 0); return c; }
}

const whites = new WeakMap();
export function whiteOf(img) {
  let c = whites.get(img);
  if (!c) { c = canvas(img.width, img.height); const g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); whites.set(img, c); }
  return c;
}
const baked = new Map();
/** Memoised sprite: draws once, returns the canvas afterwards. */
export function sprite(key, w, h, draw, outline = true) {
  let c = baked.get(key);
  if (!c) { const p = new Pix(w, h); draw(p); if (outline) p.outline(); c = p.bake(); baked.set(key, c); }
  return c;
}
/** Draw anchored at bottom-centre, optionally flipped or whitened. */
export function put(g, img, x, y, flip, white) {
  x = Math.round(x); y = Math.round(y);
  if (flip) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(img, -(img.width >> 1), y - img.height); g.restore(); }
  else g.drawImage(img, x - (img.width >> 1), y - img.height);
  // A translucent hit flash keeps the art readable under rapid fire.
  if (white) { g.globalAlpha = 0.5; put(g, whiteOf(img), x, y, flip); g.globalAlpha = 1; }
}
const glows = new Map();
export function glow(g, x, y, r, color, a = 0.5) {
  r = Math.max(2, Math.round(r)); const key = color + r; let c = glows.get(key);
  if (!c) { c = canvas(r * 2, r * 2); const q = c.getContext('2d'), k = q.createRadialGradient(r, r, 0, r, r, r); k.addColorStop(0, color); k.addColorStop(0.4, color + '66'); k.addColorStop(1, color + '00'); q.fillStyle = k; q.fillRect(0, 0, r * 2, r * 2); if (glows.size > 400) glows.clear(); glows.set(key, c); }
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(c, Math.round(x - r), Math.round(y - r)); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
