import { sprite } from './pix.js';
import { WEAPONS } from '../game/data.js';

// Articulated hero rig. Frame is 52x52 with the feet at (26, 48).
export const LOOK = {
  ari: { skin: '#f0b584', hair: '#5b3420', top: '#1fa79a', top2: '#ffc23d', leg: '#3a4a86', boot: '#8a4a2c', glove: '#ffc23d' },
  luma: { skin: '#c98658', hair: '#7a3bd0', top: '#f2f0ff', top2: '#ff6bd0', leg: '#5a2f8f', boot: '#ff6bd0', glove: '#5a2f8f' },
  tuerca: { skin: '#f2a03a', hair: '#58e0ff', top: '#f2a03a', top2: '#4a5570', leg: '#68758f', boot: '#4a5570', glove: '#d9e1ee' },
  michi: { skin: '#9aa3b8', hair: '#6d7690', top: '#3c4a8c', top2: '#9dff70', leg: '#9aa3b8', boot: '#e8ecf5', glove: '#e8ecf5' },
};

function limb(p, x0, y0, x1, y1, bend, t, c) { const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2 - Math.abs(bend) * 0.3; p.line(x0, y0, mx, my, t, c); p.line(mx, my, x1, y1, t, c); }

function head(p, k, c, x, y, blink, hurt) {
  if (k === 'tuerca') {
    p.line(x, y - 7, x, y - 11, 1, '#4a5570').ell(x, y - 12, 1.5, 1.5, '#ff5470');
    p.box(x - 8, y - 7, 16, 13, c.skin, 2).rect(x - 9, y - 2, 2, 5, '#4a5570').box(x - 4, y - 4, 11, 8, '#1a2140', 1);
    if (hurt) p.line(x - 1, y - 2, x + 1, y + 1, 1, '#ff5470', true).line(x + 4, y - 2, x + 5, y + 1, 1, '#ff5470', true);
    else p.rect(x - 1, y - (blink ? 0 : 2), 2, blink ? 1 : 4, '#58e0ff', true).rect(x + 4, y - (blink ? 0 : 2), 2, blink ? 1 : 4, '#58e0ff', true);
    return;
  }
  if (k === 'michi') p.poly([[x - 7, y - 4], [x - 6, y - 13], [x - 1, y - 6]], c.skin).poly([[x + 1, y - 6], [x + 6, y - 13], [x + 7, y - 4]], c.skin).px(x + 5, y - 9, '#ff9ec4').px(x - 5, y - 9, '#ff9ec4');
  p.ell(x, y, 7, 7, c.skin);
  if (k === 'ari') {
    p.poly([[x - 8, y + 2], [x - 8, y - 5], [x - 4, y - 9], [x + 3, y - 10], [x + 8, y - 6], [x + 6, y - 3], [x - 2, y - 3], [x - 4, y + 3]], c.hair);
    p.poly([[x - 1, y - 9], [x + 2, y - 13], [x + 4, y - 9]], c.hair);
    p.line(x - 7, y - 5, x + 7, y - 5, 2, '#4b2f2a').ell(x + 1.5, y - 5, 2.4, 2.4, '#ff8a2f').ell(x + 6, y - 5, 2, 2.4, '#ff8a2f').px(x + 1, y - 6, '#fff').px(x + 6, y - 6, '#fff');
  } else if (k === 'luma') {
    p.poly([[x - 8, y + 4], [x - 9, y - 3], [x - 5, y - 9], [x + 3, y - 9], [x + 8, y - 4], [x + 5, y - 2], [x + 1, y - 5], [x - 3, y - 1], [x - 4, y + 5]], c.hair);
    p.line(x - 6, y - 8, x + 4, y - 9, 2, c.top2).ell(x - 5, y, 2.6, 3, c.top2).px(x - 5, y, '#fff');
  } else {
    p.line(x - 3, y - 6, x - 3, y - 4, 1, c.hair, true).line(x, y - 7, x, y - 4, 1, c.hair, true).line(x + 3, y - 6, x + 3, y - 4, 1, c.hair, true).ell(x + 4, y + 3, 3, 2, '#e8ecf5');
    p.px(x + 6, y + 2, '#ff7d9c');
  }
  const e = k === 'michi' ? '#2f8a3a' : '#22183a';
  if (hurt) p.dots([[x + 1, y - 1], [x + 2, y], [x + 1, y + 1], [x + 6, y - 1], [x + 5, y], [x + 6, y + 1]], '#22183a');
  else if (blink) p.rect(x + 1, y + 1, 2, 1, '#22183a', true).rect(x + 5, y + 1, 2, 1, '#22183a', true);
  else p.rect(x + 1, y - 1, 2, 4, e, true).rect(x + 5, y - 1, 2, 4, e, true).px(x + 1, y - 1, '#fff').px(x + 5, y - 1, '#fff');
  if (k !== 'michi') p.px(x + 4, y + 4, hurt ? '#7a2233' : '#a5533c');
}

/** pose: idle|run|jump|fall|crouch|hurt|dead, f: frame, ax/ay: aim octant (-1..1), wp: weapon id */
export function heroSprite(char, pose, f = 0, ax = 1, ay = 0, wp = 'pulse', recoil = 0) {
  return sprite(['h', char, pose, f, ax, ay, wp, recoil].join(), 52, 52, (p) => {
    const c = LOOK[char], big = char === 'tuerca' ? 1 : 0, cx = 25, floor = 48;
    if (pose === 'dead') {
      p.box(12, 38, 16, 8, c.top, 2).rect(13, 41, 14, 2, c.top2).line(27, 43, 36, 45, 4, c.leg).box(35, 41, 5, 6, c.boot).line(20, 44, 24, 47, 3, c.skin);
      head(p, char, c, 9, 40, true, true); return;
    }
    let hip = floor - 9, lean = 0, feet;
    if (pose === 'idle') { const b = f % 4 === 1 || f % 4 === 2 ? 1 : 0; hip += b; feet = [[cx - 4, floor], [cx + 4, floor]]; }
    if (pose === 'run') {
      const a = f / 8 * Math.PI * 2, leg = (q) => [cx + Math.cos(q) * 8, floor - Math.max(0, -Math.sin(q)) * 6];
      feet = [leg(a + Math.PI), leg(a)]; hip += Math.abs(Math.sin(a)) > 0.6 ? -1 : 1; lean = 2;
    }
    if (pose === 'jump') { feet = [[cx - 6, floor - 1], [cx + 5, floor - 6]]; hip -= 3; lean = 1; }
    if (pose === 'fall') { feet = [[cx - 6, floor - 4], [cx + 5, floor - 1]]; hip -= 3; }
    if (pose === 'crouch') { hip = floor - 5; feet = [[cx - 6, floor], [cx + 7, floor]]; }
    if (pose === 'hurt') { feet = [[cx - 2, floor - 2], [cx + 8, floor - 4]]; hip -= 1; lean = -3; }
    const crouch = pose === 'crouch', tH = crouch ? 7 : 9 + big, sh = [cx + lean, hip - tH + 3], w = 9 + big * 3;
    const foot = ([x, y], back) => { limb(p, cx + (back ? -2 : 2), hip, x, y - 3, pose === 'run' || crouch ? 2 : 1, 3 + big, c.leg); p.box(x - 3, y - 4, 8, 4, c.boot, 1); };
    // back arm supports the weapon
    const g = [sh[0] + ax * (9 - recoil), sh[1] + ay * (9 - recoil)];
    p.line(sh[0] + 3, sh[1] + 1, g[0] + ax * 2, g[1] + ay * 2 + 1, 3, c.top2);
    foot(feet[0], true); 
    if (char === 'michi') p.line(cx - 5, hip, cx - 11, hip - 4 - (f % 4), 2, c.skin).line(cx - 11, hip - 4 - (f % 4), cx - 12, hip - 10, 2, c.hair);
    if (char === 'ari') p.box(sh[0] - 9, hip - tH + 1, 6, 8, '#b0642f', 1).px(sh[0] - 7, hip - tH + 4, '#5ef2ff');
    p.box(cx - (w >> 1) + lean, hip - tH, w, tH + 2, c.top, 1);
    if (char === 'tuerca') p.box(cx - 2 + lean, hip - tH + 3, 6, 5, '#1a2140').px(cx + lean, hip - tH + 5, '#8dff6b').px(cx + 2 + lean, hip - tH + 5, '#ff5470');
    else p.rect(cx - (w >> 1) + lean, hip - 1, w, 2, c.top2).line(cx + 1 + lean, hip - tH + 1, cx + 1 + lean, hip - 2, 1, c.top2, true);
    foot(feet[1], false);
    head(p, char, c, sh[0] + 1 + (ay < 0 ? -1 : 0), sh[1] - 8 - big + (crouch ? 1 : 0) + (ay < 0 && !ax ? 1 : 0), pose === 'idle' && f === 7, pose === 'hurt');
    if (char !== 'tuerca') p.line(sh[0] - 4, sh[1] - 2, sh[0] + 4, sh[1] - 2, 2, c.top2);
    // weapon
    const m = [g[0] + ax * 8, g[1] + ay * 8], col = WEAPONS[wp].color, thick = wp === 'rocket' ? 5 : wp === 'flame' ? 4 : 3;
    p.line(g[0] - ax * 4, g[1] - ay * 4, m[0], m[1], thick, '#59627d').line(g[0], g[1], g[0] + ax * 3, g[1] + ay * 3, thick, col);
    p.line(m[0], m[1], m[0] + ax, m[1] + ay, Math.max(2, thick - 1), col, true);
    // front arm
    p.line(sh[0] - 1, sh[1] + 1, g[0] - ax * 2 - 1, g[1] - ay * 2 + 2, 3, c.top).ell(g[0] - ax, g[1] - ay + 1, 2, 2, c.glove);
  });
}
export function drawHero(g, p, t, put, blinkWhite) {
  const oct = (v) => Math.round(v * 1.2) || 0; const ax = Math.abs(oct(p.aim.x)), ay = oct(p.aim.y);
  let pose = 'idle', f = Math.floor(t / 14) % 8;
  if (p.state === 'dead') { pose = p.ground ? 'dead' : 'hurt'; f = 0; }
  else if (p.hurtT > 8) { pose = 'hurt'; f = 0; }
  else if (!p.ground) { pose = p.vy < 0 ? 'jump' : 'fall'; f = 0; }
  else if (p.crouch) { pose = 'crouch'; f = 0; }
  else if (Math.abs(p.vx) > 0.35) { pose = 'run'; f = Math.floor(p.dist / 5.5) % 8; }
  const m = p.member, wp = m.slot && m.pick ? m.pick.id : 'pulse';
  const k = p.state === 'dead' || p.hurtT > 8 ? [1, 0] : [ax, ay];
  put(g, heroSprite(p.char, pose, f, k[0] / (k[0] && k[1] ? 1.3 : 1), k[1] / (k[0] && k[1] ? 1.3 : 1), wp, p.fireT > 5 ? 2 : 0), p.x, p.y + 4, p.dir < 0, blinkWhite);
}
