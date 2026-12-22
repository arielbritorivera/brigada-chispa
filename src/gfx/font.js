import { canvas } from './pix.js';
// Original 5x7 bitmap face, seven hex rows per glyph.
const F = {};
const raw = `A0E11111F111111 B1E11111E11111E C0E11101010110E D1E11111111111E E1F10101E10101F F1F10101E101010 G0E11101711110F H1111111F111111 I0E04040404040E J0702020202120C K11121418141211 L1010101010101F M111B1515111111 N11191915131311 O0E11111111110E P1E11111E101010 Q0E11111115120D R1E11111E141211 S0F10100E01011E T1F040404040404 U1111111111110E V11111111110A04 W1111111515150A X11110A040A1111 Y11110A04040404 Z1F01020408101F 00E11131519110E 1040C040404040E 20E11010204081F 31F02040201110E 402060A121F0202 51F101E0101110E 60608101E11110E 71F010204080808 80E11110E11110E 90E11110F01020C .00000000000C0C ,0000000C0C0408 :000C0C000C0C00 !04040404040004 ¡04000404040404 ?0E110102040004 ¿0400040810110E -0000001F000000 +0004041F040400 /00010204081000 (02040808080402 )08040202020408 '0C040800000000 "0A0A0A00000000 %18190204081303 >08040201020408 <02040810080402 =00001F001F0000 *00150E1F0E1500 _0000000000001F ♥000A1F1F0E0400 ×00110A040A1100 ←00040C1F0C0400 →0004061F060400 ↑00040E1F040400 ↓0004041F0E0400 •00000E0E0E0000 ★04041F0E0E1100 ·00000004000000 #0A0A1F0A1F0A0A`;
for (const s of raw.split(' ')) F[s[0]] = s.slice(1).match(/../g).map((h) => parseInt(h, 16));
const ACC = { Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U' };
for (const k in ACC) F[k] = [2, 4, ...F[ACC[k]]];
F['Ñ'] = [13, 22, ...F.N]; F['Ü'] = [10, 0, ...F.U];

const cache = new Map();
function render(s, color) {
  const key = color + '|' + s; let c = cache.get(key);
  if (c) return c;
  c = canvas(Math.max(1, s.length * 6), 10);
  const g = c.getContext('2d'); g.fillStyle = color;
  [...s].forEach((ch, i) => { const f = F[ch]; if (!f) return; const y0 = 10 - f.length; f.forEach((row, y) => { for (let x = 0; x < 5; x++) if (row & (16 >> x)) g.fillRect(i * 6 + x, y0 + y, 1, 1); }); });
  if (cache.size > 700) cache.clear();
  cache.set(key, c); return c;
}
export const textW = (s, scale = 1) => (String(s).length * 6 - 1) * scale;
/** y is the cap-height top. align: 0 left, 0.5 centre, 1 right. */
export function text(g, s, x, y, { color = '#fff', scale = 1, align = 0, shadow = '#160f26', outline } = {}) {
  s = String(s).toUpperCase(); x = Math.round(x - textW(s, scale) * align); y = Math.round(y) - 3 * scale;
  const blit = (c, dx, dy) => { const i = render(s, c); g.drawImage(i, x + dx, y + dy, i.width * scale, i.height * scale); };
  if (outline) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) blit(outline, a * scale, b * scale);
  if (shadow) blit(shadow, scale, scale);
  blit(color, 0, 0);
}
