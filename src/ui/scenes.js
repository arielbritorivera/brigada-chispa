import { VW, VH, TILE, clamp, TAU } from '../core/util.js';
import { save, persist, addScore } from '../core/storage.js';
import { sfx, playSong, applyVolume, audioState } from '../core/audio.js';
import { device, listeners, touch } from '../core/input.js';
import { HEROES, WEAPONS, DIFFS, TOYS, MEDALS, INTRO, ENDING } from '../game/data.js';
import { LEVELS, SECRET } from '../game/levels.js';
import { World } from '../game/world.js';
import { text, textW } from '../gfx/font.js';
import { sprite, put, glow, canvas, mix } from '../gfx/pix.js';
import { drawBackdrop, drawWeather } from '../gfx/backdrops.js';
import { drawWorld, drawHud, toySprite, itemSprite, portrait } from '../gfx/render.js';
import { heroSprite } from '../gfx/heroes.js';
import { drawFoe } from '../gfx/foes.js';
import { app, go, medal, box, Menu } from './app.js';

const C = VW / 2;
const shade = (g, a = 0.6) => { g.globalAlpha = a; g.fillStyle = '#0d081c'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; };
const hint = (g, s, t) => { if (t % 50 < 36) text(g, s, C, 254, { align: 0.5, color: '#cfc4f0' }); };
const okWord = () => (device.touch ? 'TOCA' : device.pad ? 'BOTÓN A' : 'ENTER');
const heading = (g, s) => { g.fillStyle = '#0d081ccc'; g.fillRect(0, 10, VW, 26); g.fillStyle = '#ff4f7b'; g.fillRect(0, 36, VW, 2); text(g, s, C, 16, { align: 0.5, scale: 2, color: '#ffe14d' }); };
const roster = () => ['ari', 'luma', 'tuerca', ...(save.michi ? ['michi'] : [])];

// ---- logo --------------------------------------------------------------------
let logo;
function drawLogo(g, x, y, t) {
  if (!logo) {
    logo = canvas(300, 112); const q = logo.getContext('2d');
    const word = (s, px, py, k, a, b) => { const c = canvas(300, 112), z = c.getContext('2d'); text(z, s, px, py, { scale: k, shadow: null, color: '#fff' }); z.globalCompositeOperation = 'source-atop'; for (let i = 0; i < k * 7; i++) { z.fillStyle = mix(a, b, i / (k * 7)); z.fillRect(0, py + i, 300, 1); } const o = canvas(300, 112), e = o.getContext('2d'); e.drawImage(c, 0, 0); e.globalCompositeOperation = 'source-in'; e.fillStyle = '#160f26'; e.fillRect(0, 0, 300, 112); const m = canvas(300, 112), h = m.getContext('2d'); h.drawImage(c, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = mix(b, '#160f26', 0.5); h.fillRect(0, 0, 300, 112); for (let i = -2; i < 3; i++) for (let j = -2; j < 8; j++) q.drawImage(o, i, j); for (let j = 1; j < 6; j++) q.drawImage(m, 0, j); q.drawImage(c, 0, 0); };
    word('BRIGADA', 6, 8, 4, '#ffffff', '#7ce8ff'); word('CHISPA', 6, 48, 7, '#fff6a0', '#ff5a3c');
    q.drawImage(sprite('bolt', 40, 100, (p) => p.poly([[24, 2], [4, 54], [18, 54], [8, 97], [36, 40], [21, 40], [34, 2]], '#ffe14d')), 252, -4, 40, 100);
  }
  glow(g, x + 116, y + 34, 60 + Math.sin(t / 12) * 6, '#ffe14d', 0.35); g.drawImage(logo, Math.round(x - 146), Math.round(y - 50));
}
const parade = { theme: 'city' };
function drawParade(g, t) {
  drawBackdrop(g, parade.theme, t * 1.1, t); g.fillStyle = '#1c1230'; g.fillRect(0, 232, VW, 40); g.fillStyle = '#8f94b8'; g.fillRect(0, 232, VW, 2); g.fillStyle = '#3d3f5a'; for (let i = -1; i < 16; i++) g.fillRect(i * 34 - (t * 1.6 % 34) | 0, 238, 18, 3);
  roster().forEach((c, i) => put(g, heroSprite(c, 'run', ((t / 5 | 0) + i * 2) % 8, 1, 0), 54 + i * 34, 236, false));
  const w = { def: { theme: 'city' }, freezeT: 0, near: () => ({ x: 0, y: 0 }) }; ['courier', 'runner', 'soldier'].forEach((type, i) => drawFoe(g, w, { type, t: t + i * 9, dir: 1, o: {}, x: 330 + i * 46, y: type === 'courier' ? 196 + Math.sin(t / 16) * 8 : 232, ground: true, flash: 0, h: 20, st: 1 }));
  drawWeather(g, 'city', t * 1.1, t);
}

// ---- title & menu --------------------------------------------------------------
const CODE = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', '*', '*'];
export const Title = () => {
  let n = 0;
  const feed = (a) => { if (CODE[n] === '*' || CODE[n] === a) n++; else n = a === 'up' ? 1 : 0; if (n < 10) return; n = 0; sfx('konami'); medal('konami'); save.michi = true; persist(); app.scene.meow = 160; };
  return {
    song: 'title', meow: 0,
    enter() { listeners.key = (k) => { if (k === 'KeyB' && n >= 8) feed('b'); }; },
    update({ menu: m }) {
      if (this.meow) this.meow--;
      for (const d of ['up', 'down', 'left', 'right']) if (m[d + 'P']) return feed(d);
      if (m.fireP || m.jumpP || m.specialP) { if (n >= 8) return feed('b'); sfx('ok'); listeners.key = null; go(MainMenu()); }
    },
    draw(g, t) {
      drawParade(g, t); drawLogo(g, C, 82 + Math.sin(t / 40) * 3, t);
      if (this.meow) { box(g, 90, 146, 300, 44, '#9dff70'); put(g, heroSprite('michi', 'idle', 0, 1, 0), 118, 190); text(g, '¡MIAU! MICHI SE UNE A LA BRIGADA', 140, 156, { color: '#9dff70' }); text(g, 'ELÍGELO EN LA PANTALLA DE HÉROES', 140, 170); }
      else if (t % 50 < 36) text(g, device.touch ? 'TOCA PARA JUGAR' : 'PRESIONA ENTER O DISPARO', C, 164, { align: 0.5, outline: '#160f26' });
      text(g, 'PARA ARIELITO', C, 258, { align: 0.5, color: '#ffc23d' });
    },
  };
};
export const MainMenu = () => {
  const menu = new Menu([
    { label: 'JUGAR', act: () => go(Select(false)) }, { label: 'DOS JUGADORES', act: () => go(Select(true)) },
    { label: 'DIFICULTAD', value: () => DIFFS[save.diff].name, side: (d) => { save.diff = (save.diff + d + 3) % 3; persist(); } },
    { label: 'CÓMO JUGAR', act: () => go(HowTo()) }, { label: 'RANKING', act: () => go(Ranking()) }, { label: 'COLECCIÓN', act: () => go(Collection()) }, { label: 'OPCIONES', act: () => go(Options(MainMenu)) },
  ], { y: 136, gap: 14 }); menu.back = () => go(Title());
  return { song: 'title', update({ menu: m }) { app.coop = false; menu.update(m); }, tap: (x, y) => menu.tap(x, y), draw(g, t) { drawParade(g, t); drawLogo(g, C, 66, t); box(g, 130, 126, 220, 110); menu.draw(g, t); } };
};
const muteItem = { label: 'SONIDO', value: () => (save.mute ? 'NO' : 'SÍ'), side: () => { save.mute = !save.mute; applyVolume(); persist(); } };
const autoItem = () => (device.touch ? [{ label: 'DISPARO AUTOMÁTICO', value: () => (save.auto ? 'SÍ' : 'NO'), side: () => { save.auto = !save.auto; persist(); } }] : []);
const volItem = (label, k) => ({ label, value: () => String(save[k]), side: (d) => { save[k] = clamp(save[k] + d, 0, 10); applyVolume(); persist(); } });
export const Options = (back) => {
  const menu = new Menu([volItem('MÚSICA', 'music'), volItem('EFECTOS', 'sfx'), muteItem, ...autoItem(), { label: 'FILTRO TV RETRO', value: () => (save.crt ? 'SÍ' : 'NO'), side: () => { save.crt = !save.crt; persist(); document.body.classList.toggle('crt', save.crt); } }, ...(document.documentElement.requestFullscreen ? [{ label: 'PANTALLA COMPLETA', act: () => app.fullscreen?.() }] : []), { label: 'VOLVER', act: () => go(back()) }], { y: 86, gap: 19 }); menu.back = () => go(back());
  return { update({ menu: m }) { menu.update(m); }, tap: (x, y) => menu.tap(x, y), draw(g, t) { drawParade(g, t); shade(g); heading(g, 'OPCIONES'); box(g, 100, 72, 280, 146); menu.draw(g, t); text(g, 'AUDIO: ' + audioState(), C, 226, { align: 0.5, color: audioState() === 'ACTIVO' ? '#8dff6b' : '#ff9b2f' }); hint(g, device.touch ? 'TOCA UNA OPCIÓN PARA CAMBIARLA' : 'IZQUIERDA / DERECHA PARA CAMBIAR', t); } };
};

// ---- instructions --------------------------------------------------------------
export const HowTo = () => {
  let page = 0; const key = (g, s, x, y) => { const w = textW(s) + 8; g.fillStyle = '#0d081c'; g.fillRect(x, y - 4, w, 15); g.fillStyle = '#e8ecf5'; g.fillRect(x + 1, y - 3, w - 2, 11); text(g, s, x + 4, y - 1, { color: '#22183a', shadow: null }); return x + w + 4; };
  const next = () => { sfx('ok'); if (page < 2) page++; else go(MainMenu()); };
  return {
    update({ menu: m }) { if (m.fireP || m.jumpP || m.rightP) next(); else if (m.leftP && page) { page--; sfx('move'); } else if (m.specialP) { sfx('back'); go(MainMenu()); } }, tap() { next(); return true; },
    draw(g, t) {
      drawParade(g, t); shade(g, 0.75); heading(g, ['CONTROLES', 'ARMAS Y OBJETOS', 'CONSEJOS'][page]);
      if (page === 0) {
        text(g, 'UN JUGADOR', 158, 50, { color: '#ffc23d' }); text(g, 'JUGADOR 1', 272, 50, { color: '#ffe14d' }); text(g, 'JUGADOR 2', 378, 50, { color: '#5ef2ff' });
        [['MOVER Y APUNTAR', ['FLECHAS'], ['WASD'], ['FLECHAS']], ['DISPARAR', ['J', 'X'], ['F'], ['K']], ['SALTAR', ['K', 'Z', 'ESPACIO'], ['G'], ['L']], ['PODER ESPECIAL', ['L', 'C'], ['H'], ['J']], ['CAMBIAR ARMA', ['I', 'V'], ['R'], ['I']], ['FIJAR POSICIÓN', ['SHIFT'], ['T'], ['O']], ['PAUSA', ['ESC', 'P'], ['ESC'], ['ESC']]].forEach(([n, ...cols], i) => { const y = 72 + i * 22; text(g, n, 26, y); cols.forEach((ks, j) => { let x = [158, 272, 378][j]; for (const k of ks) x = key(g, k, x, y); }); });
        text(g, 'JOYSTICK: A SALTA, X DISPARA, B PODER, Y ARMA, LB FIJA', C, 232, { align: 0.5, color: '#8dff6b' });
      } else if (page === 1) {
        const D = { pulse: 'SIEMPRE LISTO, SIN LÍMITE', spread: 'ABANICO DE DISPAROS', laser: 'ATRAVIESA TODO, INCLUSO ESCUDOS', flame: 'CORTO ALCANCE, DAÑO CONTINUO', rocket: 'PERSIGUE Y EXPLOTA', bounce: 'REBOTA EN PISO Y PAREDES', hp: 'RECUPERA SALUD', life: 'UNA VIDA MÁS', speed: 'TURBO POR UNOS SEGUNDOS', shield: 'ABSORBE UN GOLPE' };
        Object.entries(D).forEach(([k, d], i) => { const y = 58 + i * 17.5; put(g, itemSprite(k), 48, y + 14); const w = WEAPONS[k]; if (w) text(g, w.icon, 46, y, { color: w.color, shadow: null }); text(g, w ? w.name : { hp: 'SALUD', life: 'VIDA', speed: 'VELOCIDAD', shield: 'PROTECCIÓN' }[k], 70, y, { color: w ? w.color : '#fff' }); text(g, d, 166, y, { color: '#cfc4f0' }); });
        text(g, 'REPITE UN ARMA PARA SUBIRLA HASTA NIVEL 3', C, 236, { align: 0.5, color: '#ffe14d' });
      } else ['CADA PARTIDA TIENE TRES VIDAS. LAS BANDERAS GUARDAN TU AVANCE.', 'ABAJO + SALTO: BAJAR DE UNA PLATAFORMA.', 'DERROTA SEGUIDO PARA MULTIPLICAR TUS PUNTOS.', 'LOS BARRILES EXPLOTAN Y LAS CAJAS SE ROMPEN.', 'CADA MUNDO ESCONDE UN JUGUETE PERDIDO.', 'UN MURO AGRIETADO SIEMPRE GUARDA ALGO...', 'CIEN CHISPAS DORADAS DAN UNA VIDA.', 'HAY UN CÓDIGO MUY FAMOSO PARA LA PANTALLA DE TÍTULO.'].forEach((s, i) => { text(g, '★', 34, 60 + i * 22, { color: '#ffc23d' }); text(g, s, 48, 60 + i * 22); });
      hint(g, `${okWord()}: SIGUIENTE   ${page + 1}/3`, t);
    },
  };
};

// ---- hero select ---------------------------------------------------------------
export const Select = (coop) => {
  const list = roster(), cur = [0, 1], done = [false, !coop]; app.coop = coop; let out = false;
  const finish = () => { if (out) return; out = true; const party = (coop ? cur : [cur[0]]).map((i) => ({ char: list[i], lives: 3, pick: null, slot: 0 })); const run = { level: 1, party, diff: save.diff, score: 0, coins: 0, cheated: false }; const start = () => (save.seenIntro ? go(LevelCard(run)) : go(Story(INTRO, 'title', () => { save.seenIntro = true; persist(); go(LevelCard(run)); }))); if (save.unlocked > 1) go(LevelMap(run)); else start(); };
  const step = (i, d) => { cur[i] = (cur[i] + d + list.length) % list.length; sfx('move'); };
  return {
    song: 'title',
    update({ menu, p }) {
      if (out) return; const pads = coop ? p : [menu];
      pads.forEach((m, i) => { if (!done[i]) { if (m.leftP) step(i, -1); if (m.rightP) step(i, 1); if (m.fireP || m.jumpP) { done[i] = true; sfx('weapon'); } else if (m.specialP) { sfx('back'); out = true; go(MainMenu()); } } else if (m.specialP) { done[i] = false; sfx('back'); } });
      if (coop && !done.every(Boolean) && menu.pauseP) { out = true; go(MainMenu()); }
      if (done.every(Boolean)) finish();
    },
    tap(x) { const w = 112, x0 = C - list.length * w / 2, k = Math.floor((x - x0) / w), i = done[0] ? 1 : 0; if (k < 0 || k >= list.length || out) return true; if (cur[i] === k) { done[i] = true; sfx('weapon'); } else { cur[i] = k; sfx('move'); } return true; },
    draw(g, t) {
      drawBackdrop(g, 'fortress', t * 0.4, t); shade(g, 0.55); heading(g, coop ? 'ELIJAN SUS HÉROES' : 'ELIGE TU HÉROE'); const w = 112, x0 = C - list.length * w / 2;
      list.forEach((k, i) => {
        const h = HEROES[k], x = x0 + i * w + 4, a = cur[0] === i, b = coop && cur[1] === i, on = a || b; box(g, x, 48, 104, 184, on ? (a ? '#ffe14d' : '#5ef2ff') : '#4a3a7c'); g.fillStyle = h.color; g.globalAlpha = on ? 0.35 : 0.15; g.fillRect(x + 2, 50, 100, 72); g.globalAlpha = 1; if (on) glow(g, x + 52, 92, 46, h.color, 0.6);
        const f = on ? Math.floor(t / 5) % 8 : 0, img = heroSprite(k, on ? 'run' : 'idle', f, 1, 0); g.drawImage(img, x + 2, 26, 104, 104);
        text(g, h.name, x + 52, 128, { align: 0.5, color: h.color, scale: 1 }); text(g, h.role, x + 52, 139, { align: 0.5, color: '#cfc4f0' });
        ['VIDA', 'VELOC', 'FUERZA'].forEach((s, q) => { text(g, s, x + 8, 153 + q * 11, { color: '#a99cd0' }); for (let z = 0; z < 5; z++) { g.fillStyle = z < h.bars[q] ? h.color : '#3a2c5c'; g.fillRect(x + 50 + z * 9, 154 + q * 11, 7, 5); } });
        text(g, h.special, x + 52, 189, { align: 0.5, color: '#ffe14d' }); 
        if (a) text(g, done[0] ? '¡LISTO!' : 'J1', x + (b ? 28 : 52), 216, { align: 0.5, color: '#ffe14d' }); if (b) text(g, done[1] ? '¡LISTO!' : 'J2', x + (a ? 78 : 52), 216, { align: 0.5, color: '#5ef2ff' });
      });
      const d = HEROES[list[cur[0]]].desc.join(' '); text(g, d, C, 238, { align: 0.5, outline: '#160f26', shadow: null }); hint(g, coop ? 'CADA JUGADOR ELIGE CON SU BOTÓN DE DISPARO' : `${okWord()}: ELEGIR`, t);
    },
  };
};

// ---- story ---------------------------------------------------------------------
const PANEL = [
  (g, t) => { drawBackdrop(g, 'candy', t * 0.3, t); for (let i = 0; i < 10; i++) g.drawImage(toySprite(i), (40 + i * 42 + t * 0.4) % 520 - 30, 110 + Math.sin(t / 20 + i) * 18 | 0, 40, 40); },
  (g, t) => { drawBackdrop(g, 'fortress', t * 0.3, t); glow(g, C, 100, 90, '#ff5a1f', 0.6); g.drawImage(sprite('emperor', 80, 80, (p) => { p.poly([[4, 79], [14, 40], [66, 40], [76, 79]], '#5a1028').box(20, 22, 40, 38, '#7b86a3', 7).rect(26, 36, 34, 12, '#160f26').poly([[30, 38], [40, 42], [38, 46], [30, 46]], '#ff7a1f', true).poly([[56, 38], [46, 42], [48, 46], [56, 46]], '#ff7a1f', true).poly([[18, 24], [14, 4], [26, 14], [32, 1], [40, 13], [48, 1], [54, 14], [66, 4], [62, 24]], '#ffc23d'); for (let i = 0; i < 5; i++) p.line(28 + i * 6, 51, 28 + i * 6, 57, 1, '#3a3f58', true); }), C - 80, 24, 160, 160); },
  (g, t) => { drawBackdrop(g, 'base', 0, t); glow(g, C, 120, 100 + Math.sin(t / 8) * 8, '#ffe14d', 0.7); ['luma', 'ari', 'tuerca'].forEach((c, i) => g.drawImage(heroSprite(c, 'idle', Math.floor(t / 14) % 8, 1, 0), 110 + i * 78, 80, 104, 104)); },
  (g, t) => { drawBackdrop(g, 'ship', t * 2, t); ['luma', 'ari', 'tuerca'].forEach((c, i) => g.drawImage(heroSprite(c, 'jump', 0, 1, i === 1 ? -1 : 0), 90 + i * 90, 60 + Math.sin(t / 15 + i) * 8 + (i === 1 ? -18 : 0), 104, 104)); },
];
const END_PANEL = [
  (g, t) => { drawBackdrop(g, 'fortress', 0, t); glow(g, C, 110, 80, '#ffe14d', 0.7); g.drawImage(toySprite(5), C - 40, 66 + Math.sin(t / 20) * 4, 80, 80); },
  (g, t) => { drawBackdrop(g, 'snow', t * 0.5, t); for (let i = 0; i < 10; i++) if (save.toys.includes(i + 1) || i % 3 === 0) g.drawImage(toySprite(i), 30 + i * 43, 90 + Math.sin(t / 14 + i) * 14, 40, 40); },
  (g, t) => { PANEL[0](g, t); roster().forEach((c, i) => g.drawImage(heroSprite(c, t % 60 < 30 ? 'jump' : 'idle', 0, 1, -1), 70 + i * 84, 90 - Math.abs(Math.sin(t / 10 + i)) * 22, 104, 104)); },
];
export const Story = (pages, song, then, art = PANEL) => {
  let i = 0, n = 0, out = false; const full = () => pages[i].join('').length;
  const next = () => { if (out) return; if (n < full()) n = full(); else if (i < pages.length - 1) { i++; n = 0; sfx('ok'); } else { out = true; then(); } };
  return { song, update({ menu: m }) { if (n < full()) { n += 0.6; if (app.t % 4 === 0) sfx('type'); } if (m.fireP || m.jumpP) next(); if ((m.pauseP || m.specialP) && !out) { out = true; then(); } }, tap() { next(); return true; },
    draw(g, t) { art[i](g, t); g.fillStyle = '#0d081c'; g.fillRect(0, 0, VW, 16); g.fillRect(0, 188, VW, 82); g.fillStyle = '#ff4f7b'; g.fillRect(0, 188, VW, 2); let left = Math.floor(n); pages[i].forEach((s, k) => { text(g, s.slice(0, Math.max(0, left)), 40, 200 + k * 15); left -= s.length; }); text(g, `${okWord()}: SEGUIR    ${device.touch ? 'PODER' : 'ESC'}: SALTAR`, VW - 14, 256, { align: 1, color: '#7a6aa8' }); } };
};

// ---- world map -----------------------------------------------------------------
export const LevelMap = (run) => {
  let i = Math.min(save.unlocked, 10) - 1, out = false; const pos = (k) => ({ x: 52 + (k % 5) * 94, y: k < 5 ? 96 : 172 });
  const start = () => { if (out) return; out = true; run.level = i + 1; sfx('weapon'); go(LevelCard(run)); };
  return { song: 'title', update({ menu: m }) { const mv = (d) => { const k = i + d; if (k >= 0 && k < Math.min(save.unlocked, 10)) { i = k; sfx('move'); } else sfx('deny'); }; if (m.leftP) mv(-1); if (m.rightP) mv(1); if (m.upP) mv(-5); if (m.downP) mv(5); if (m.fireP || m.jumpP) start(); else if (m.specialP) { sfx('back'); go(MainMenu()); } },
    tap(x, y) { for (let k = 0; k < 10; k++) { const p = pos(k); if (Math.abs(p.x - x) < 44 && Math.abs(p.y - y) < 36 && k < save.unlocked) { if (k === i) start(); else { i = k; sfx('move'); } } } return true; },
    draw(g, t) { drawBackdrop(g, LEVELS[i + 1].theme, t * 0.5, t); shade(g, 0.5); heading(g, 'MAPA DE MUNDOS'); for (let k = 0; k < 10; k++) { const { x, y } = pos(k), ok = k < save.unlocked, on = k === i; if (k % 5 < 4) { g.fillStyle = k + 1 < save.unlocked ? '#ffe14d' : '#4a3a7c'; for (let q = 0; q < 3; q++) g.fillRect(x + 40 + q * 5, y - 2, 3, 3); } box(g, x - 34, y - 26, 68, 48, on ? '#ffe14d' : ok ? '#8a7ad0' : '#3a2c5c'); if (ok) { g.save(); g.beginPath(); g.rect(x - 32, y - 24, 64, 44); g.clip(); g.translate(x - 32, y - 60); g.scale(0.34, 0.34); drawBackdrop(g, LEVELS[k + 1].theme, 200, t); g.restore(); if (save.toys.includes(k + 1)) g.drawImage(toySprite(k), x + 8, y - 6); } text(g, ok ? String(k + 1) : '?', x - 27, y - 20, { scale: 2, color: ok ? '#fff' : '#5a4a7c', outline: '#160f26', shadow: null }); } text(g, LEVELS[i + 1].name, C, 212, { align: 0.5, scale: 2, color: '#ffe14d', outline: '#160f26', shadow: null }); hint(g, `${okWord()}: JUGAR DESDE AQUÍ`, t); } };
};

// ---- level card ----------------------------------------------------------------
export const LevelCard = (run) => { let k = 0, out = false; const L = LEVELS[run.level]; const next = () => { if (!out && k > 25) { out = true; go(Play(run)); } };
  return { song: null, update({ menu: m }) { k++; if (k > 300 || m.fireP || m.jumpP) next(); }, tap() { next(); return true; },
    draw(g, t) { drawBackdrop(g, L.theme, k * 0.8, t); drawWeather(g, L.theme, k, t); g.fillStyle = '#0d081cd0'; g.fillRect(0, 62, VW, 76); g.fillStyle = '#ff4f7b'; g.fillRect(0, 62, VW, 2); g.fillRect(0, 136, VW, 2); const s = Math.max(0, 1 - k / 18) ** 2 * 300; text(g, L.secret ? '¿NIVEL SECRETO?' : `NIVEL ${run.level} DE 10`, C - s, 74, { align: 0.5, color: '#ffc23d' }); text(g, L.name, C + s, 92, { align: 0.5, scale: 3 }); if (k > 26) L.tip.forEach((q, i) => { const [who, ...r] = q.split(': '), c = { ARI: 'ari', LUMA: 'luma', TUERCA: 'tuerca' }[who], y = 156 + i * 38, z = r.join(': '); if (i && k < 70) return; box(g, 40, y, 400, 32); if (c) portrait(g, c, 44, y + 4); else { g.fillStyle = '#8a1f38'; g.fillRect(44, y + 4, 24, 24); text(g, '?', 56, y + 12, { align: 0.5 }); } text(g, who, 76, y + 6, { color: c ? HEROES[c].color : '#ff7a4d' }); text(g, z.slice(0, Math.max(0, (k - 26 - i * 44) * 1.4 | 0)), 76, y + 18); }); hint(g, okWord(), t); } };
};

// ---- play ----------------------------------------------------------------------
export const Play = (run) => {
  app.coop = run.party.length > 1; const L = LEVELS[run.level], base = L.secret ? 's11' : 's' + run.level; let paused = false, over = 0; const snapshot = { score: run.score, coins: run.coins };
  const emit = (n, a, b) => {
    if (n === 'sfx') sfx(a); else if (n === 'bossIntro') playSong(null); else if (n === 'bossFight') playSong(run.level === 10 ? 'final' : 'boss'); else if (n === 'bossDead') playSong(null);
    else if (n === 'medal') medal(a); else if (n === 'respawn') playSong(base); else if (n === 'toy' && !save.toys.includes(a) && !L.secret) { save.toys.push(a); persist(); if (save.toys.length === 10) medal('toys'); }
  };
  const w = new World(run, emit); if (L.secret) medal('secret');
  const pause = new Menu([{ label: 'CONTINUAR', act: () => { paused = false; } }, volItem('MÚSICA', 'music'), volItem('EFECTOS', 'sfx'), muteItem, ...autoItem(), { label: 'REINICIAR NIVEL', act: () => { Object.assign(run, snapshot); run.party.forEach((m) => { m.lives = Math.max(m.lives, 1); }); go(Play(run)); } }, { label: 'SALIR AL MENÚ', act: () => { app.coop = false; go(MainMenu()); } }], { y: 102, gap: 16 }); pause.back = () => { paused = false; };
  const end = () => {
    app.coop = false;
    if (w.done === 'over') return go(run.score > 0 && qualifies(run.score) ? NameEntry(run, () => GameOver(run)) : GameOver(run));
    if (w.done === 'secret') { run.level = SECRET; return go(LevelCard(run)); }
    if (w.done === 'exit') { run.level = 3; run.resumeCp = 1; return go(Play(run)); }
    save.unlocked = Math.max(save.unlocked, Math.min(10, run.level + 1)); persist(); if (run.level === 1) medal('first'); if (run.party.length > 1) medal('duo'); go(Results(run, w));
  };
  return {
    song: base, world: w,
    get playing() { return !paused && !w.done; },
    pause() { if (!w.done) paused = true; },
    update({ p, menu }) {
      if (menu.pauseP && !w.done) { paused = !paused; sfx('pause'); return; } if (paused) { pause.update(menu); return; }
      if (w.done) { if (++over > (w.done === 'over' ? 70 : 10) && !this.ended) { this.ended = true; end(); } w.fxStep(); return; }
      if (device.touch && save.auto && !app.coop) p[0].fire = true;
      w.update(p);
    },
    tap: (x, y) => (paused ? pause.tap(x, y) : x > 200 && x < 280 && y < 30 ? (paused = true) : false),
    draw(g, t) { drawWorld(g, w, t); drawHud(g, w, t, save.mute); if (run.level === 1 && w.cam.x < 150 && !device.touch && w.t < 900) { text(g, app.coop ? 'J1: WASD F G H     J2: FLECHAS K L J' : 'FLECHAS: MOVER    J: DISPARAR    K: SALTAR    L: PODER', C, 252, { align: 0.5, outline: '#160f26' }); } if (paused) { shade(g, 0.65); box(g, 130, 66, 220, 150); text(g, 'PAUSA', C, 78, { align: 0.5, scale: 2, color: '#ffe14d' }); pause.draw(g, t); } },
  };
};
const qualifies = (s) => save.scores.length < 8 || s > save.scores.at(-1).score;

// ---- results -------------------------------------------------------------------
export const Results = (run, w) => {
  const s = w.stats, sec = Math.round(s.time / 60), bonus = Math.max(0, 6000 - sec * 20) + s.best * 50 + (s.hurt === 0 ? 5000 : 0); run.score += bonus; let pts = 0; pts += s.hurt === 0 ? 3 : s.hurt < 4 ? 2 : s.hurt < 9 ? 1 : 0; pts += s.best >= 12 ? 2 : s.best >= 6 ? 1 : 0; pts += w.toyFound ? 2 : 0; pts += sec < 150 ? 1 : 0; const rank = pts >= 7 ? 'S' : pts >= 5 ? 'A' : pts >= 3 ? 'B' : 'C'; let k = 0, out = false;
  const next = () => { if (out || k < 40) return; if (k < 150) { k = 150; return; } out = true; for (const m of run.party) if (m.lives <= 0) m.lives = 1; if (run.level >= 10) { medal('hero'); if (run.diff === 2) medal('hard'); go(Story(ENDING, 'win', () => go(Victory(run)), END_PANEL)); } else { run.level++; go(LevelCard(run)); } };
  return { song: null, enter() { sfx('clear'); }, update({ menu: m }) { k++; if (m.fireP || m.jumpP) next(); }, tap() { next(); return true; },
    draw(g, t) { drawBackdrop(g, w.def.theme, t * 0.6, t); shade(g, 0.6); heading(g, '¡NIVEL SUPERADO!'); box(g, 50, 54, 250, 160); [['TIEMPO', `${sec / 60 | 0}:${String(sec % 60).padStart(2, '0')}`], ['ENEMIGOS', s.kills], ['MEJOR COMBO', s.best], ['GOLPES RECIBIDOS', s.hurt], ['CHISPAS', s.coins], ['BONO', bonus], ['PUNTOS', run.score]].forEach(([a, b], i) => { if (k < 15 + i * 14) return; const y = 66 + i * 20; text(g, a, 66, y, { color: i > 5 ? '#ffe14d' : '#cfc4f0' }); text(g, b, 286, y, { align: 1, color: i > 4 ? '#ffe14d' : '#fff' }); }); box(g, 316, 54, 114, 90, '#ffc23d'); text(g, 'RANGO', 373, 62, { align: 0.5 }); if (k > 120) { const z = k < 130 ? 12 - (k - 120) * 0.6 | 0 : 6; glow(g, 373, 108, 50, '#ffe14d', 0.5); text(g, rank, 373, 86, { align: 0.5, scale: z, color: { S: '#ffe14d', A: '#8dff6b', B: '#5ef2ff', C: '#ff9b2f' }[rank] }); } box(g, 316, 152, 114, 62); text(g, 'JUGUETE', 373, 159, { align: 0.5 }); if (w.toyFound) { g.drawImage(toySprite(run.level - 1), 355, 168, 36, 36); text(g, TOYS[run.level - 1], 373, 204, { align: 0.5, color: '#ffc23d' }); } else { text(g, '?', 373, 172, { align: 0.5, scale: 3, color: '#5a4a7c' }); text(g, 'SIGUE PERDIDO', 373, 204, { align: 0.5, color: '#7a6aa8' }); } run.party.forEach((m, i) => put(g, heroSprite(m.char, 'jump', 0, 1, -1), 200 + i * 40, 262 - Math.abs(Math.sin(t / 9 + i)) * 12)); hint(g, okWord(), t); } };
};

// ---- game over / names / victory -------------------------------------------------
export const GameOver = (run) => {
  const fresh = (level) => ({ level, party: run.party.map((m) => ({ char: m.char, lives: 3, pick: null, slot: 0 })), diff: run.diff, score: 0, coins: 0 }), lv = run.level === SECRET ? 3 : run.level;
  const menu = new Menu([{ label: `REINTENTAR NIVEL ${lv}`, act: () => go(LevelCard(fresh(lv))) }, { label: 'VOLVER A EMPEZAR', act: () => go(LevelCard(fresh(1))) }, { label: 'CAMBIAR HÉROE', act: () => go(Select(run.party.length > 1)) }, { label: 'MENÚ PRINCIPAL', act: () => go(MainMenu()) }], { y: 158, gap: 18 });
  return { song: 'over', update({ menu: m }) { app.coop = false; menu.update(m); }, tap: (x, y) => menu.tap(x, y), draw(g, t) { drawBackdrop(g, 'fortress', t * 0.2, t); shade(g, 0.6); text(g, 'GAME OVER', C, 34, { align: 0.5, scale: 5, color: '#ff4f5f', outline: '#160f26', shadow: '#5a1028' }); text(g, 'LA CHISPA TODAVÍA NO SE APAGA...', C, 82, { align: 0.5 }); run.party.forEach((m, i) => put(g, heroSprite(m.char, 'dead', 0, 1, 0), C - (run.party.length - 1) * 30 + i * 60, 142)); glow(g, C, 122, 34, '#ffe14d', 0.3 + Math.sin(t / 14) * 0.15); text(g, 'PUNTOS ' + run.score, C, 98, { align: 0.5, color: '#ffe14d' }); menu.draw(g, t); } };
};
const ABC = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ0123456789♥★ ';
export const NameEntry = (run, then) => {
  const L = (save.lastName || 'ARI  ').padEnd(5).slice(0, 5).split(''); let i = 0, out = false, hold = 0; const spin = (d) => { L[i] = ABC[(ABC.indexOf(L[i]) + d + ABC.length) % ABC.length]; sfx('move'); };
  const done = () => { if (out) return; out = true; const name = L.join('').trim() || 'CHISPA'; save.lastName = name; sfx('life'); const at = addScore({ name, score: run.score, level: run.level === SECRET ? 3 : run.level, char: run.party[0].char, diff: run.diff }); go(Ranking(then, at)); };
  return { song: 'over', update({ menu: m }) { if (out) return; hold = m.up || m.down ? hold + 1 : 0; if (m.upP || (m.up && hold > 20 && hold % 5 === 0)) spin(-1); if (m.downP || (m.down && hold > 20 && hold % 5 === 0)) spin(1); if (m.leftP && i) { i--; sfx('move'); } if (m.rightP && i < 4) { i++; sfx('move'); } if (m.fireP || m.jumpP) { sfx('ok'); if (i < 4) i++; else done(); } if (m.pauseP) done(); },
    tap(x, y) { const k = Math.floor((x - (C - 100)) / 40); if (y > 205) done(); else if (k >= 0 && k < 5) { i = k; spin(y < 130 ? -1 : 1); } return true; },
    draw(g, t) { drawBackdrop(g, 'ship', t * 0.4, t); shade(g, 0.4); heading(g, '¡NUEVO RÉCORD!'); text(g, String(run.score), C, 56, { align: 0.5, scale: 3, color: '#ffe14d' }); L.forEach((c, k) => { const x = C - 100 + k * 40; box(g, x + 2, 108, 36, 48, k === i ? '#ffe14d' : '#5a4a8c'); text(g, c === ' ' ? '·' : c, x + 21, 121, { align: 0.5, scale: 3 }); if (k === i) { text(g, '↑', x + 20, 96 - (t % 30 < 15), { align: 0.5, color: '#ffe14d' }); text(g, '↓', x + 20, 161 + (t % 30 < 15), { align: 0.5, color: '#ffe14d' }); } }); text(g, 'ARRIBA / ABAJO: LETRA    DISPARO: SIGUIENTE', C, 184, { align: 0.5 }); box(g, C - 50, 208, 100, 20, i === 4 ? '#8dff6b' : '#5a4a8c'); text(g, 'GUARDAR', C, 215, { align: 0.5 }); } };
};
export const Ranking = (then, mark = -1) => { let out = false; const next = () => { if (out) return; out = true; sfx('ok'); go((then || MainMenu)()); };
  return { update({ menu: m }) { if (m.fireP || m.jumpP || m.specialP || m.pauseP) next(); }, tap() { next(); return true; }, draw(g, t) { drawParade(g, t); shade(g, 0.7); heading(g, 'RANKING LOCAL'); box(g, 50, 48, 380, 196); if (!save.scores.length) { text(g, 'TODAVÍA NO HAY PUNTAJES.', C, 128, { align: 0.5 }); text(g, '¡SÉ EL PRIMERO DE LA BRIGADA!', C, 146, { align: 0.5, color: '#ffe14d' }); } save.scores.forEach((s, i) => { const y = 58 + i * 23, c = i === mark && t % 20 < 10 ? '#fff' : ['#ffe14d', '#dfe6f5', '#e8a06a'][i] || '#a99cd0'; text(g, i + 1 + '.', 66, y + 4, { color: c }); if (HEROES[s.char]) portrait(g, s.char, 90, y - 2, 20); text(g, s.name, 122, y + 4, { color: c }); text(g, String(s.score).padStart(7, '0'), 190, y + 4, { color: c }); text(g, 'NIVEL ' + s.level, 262, y + 4, { color: c }); text(g, DIFFS[s.diff]?.name || '', 414, y + 4, { color: c, align: 1 }); }); hint(g, okWord(), t); } };
};
export const Victory = (run) => { let out = false; const next = () => { if (out) return; out = true; go(qualifies(run.score) ? NameEntry(run, MainMenu) : MainMenu()); };
  return { song: 'win', update({ menu: m }, t) { if (m.fireP || m.jumpP) next(); if (t % 40 === 0) sfx('boom'); }, tap() { next(); return true; }, draw(g, t) { drawBackdrop(g, 'candy', t * 0.4, t); shade(g, 0.35); for (let i = 0; i < 6; i++) { const a = (t + i * 31) % 90, x = 40 + ((i * 97 + Math.floor((t + i * 31) / 90) * 61) % 400), y = 50 + (i * 37) % 70, c = ['#ffe14d', '#ff6bd0', '#5ef2ff', '#8dff6b'][i % 4]; for (let k = 0; k < 14; k++) { const q = k / 14 * TAU; g.globalAlpha = Math.max(0, 1 - a / 70); g.fillStyle = c; g.fillRect(x + Math.cos(q) * a * 0.7 | 0, y + Math.sin(q) * a * 0.7 + a * a * 0.004 | 0, 3, 3); } } g.globalAlpha = 1; text(g, '¡VICTORIA!', C, 30, { align: 0.5, scale: 5, color: '#ffe14d', outline: '#160f26', shadow: '#c8432f' }); text(g, 'EL PLANETA CUERDA VUELVE A JUGAR', C, 80, { align: 0.5, outline: '#160f26' }); roster().forEach((c, i, a) => g.drawImage(heroSprite(c, 'jump', 0, 1, -1), C - a.length * 40 + i * 80 - 12, 96 - Math.abs(Math.sin(t / 10 + i * 0.8)) * 26, 104, 104)); box(g, C - 110, 206, 220, 36, '#ffc23d'); text(g, 'PUNTAJE FINAL ' + run.score, C, 213, { align: 0.5, color: '#ffe14d' }); text(g, `JUGUETES RESCATADOS ${save.toys.length}/10`, C, 227, { align: 0.5 }); hint(g, okWord(), t); } };
};

// ---- collection ----------------------------------------------------------------
export const Collection = () => { let out = false; const next = () => { if (!out) { out = true; sfx('back'); go(MainMenu()); } };
  return { update({ menu: m }) { if (m.fireP || m.jumpP || m.specialP || m.pauseP) next(); }, tap() { next(); return true; }, draw(g, t) { drawParade(g, t); shade(g, 0.75); heading(g, 'COLECCIÓN'); for (let i = 0; i < 10; i++) { const x = 16 + i * 45, ok = save.toys.includes(i + 1); box(g, x, 46, 40, 40, ok ? '#ffc23d' : '#3a2c5c'); if (ok) g.drawImage(toySprite(i), x + 7, 53 + Math.sin(t / 14 + i) * 2 | 0); else text(g, '?', x + 21, 60, { align: 0.5, scale: 2, color: '#4a3a7c' }); } text(g, `JUGUETES ${save.toys.length}/10     MEDALLAS ${save.medals.length}/${Object.keys(MEDALS).length}`, C, 94, { align: 0.5, color: '#ffe14d' }); Object.entries(MEDALS).forEach(([k, [n, d]], i) => { const x = 14 + (i % 2) * 229, y = 108 + (i >> 1) * 23, ok = save.medals.includes(k); box(g, x, y, 224, 21, ok ? '#ffc23d' : '#3a2c5c'); text(g, '★', x + 7, y + 7, { color: ok ? '#ffe14d' : '#4a3a7c' }); text(g, n, x + 18, y + 3, { color: ok ? '#fff' : '#7a6aa8' }); text(g, d, x + 18, y + 12, { color: ok ? '#cfc4f0' : '#6a5a98', shadow: null }); }); hint(g, okWord(), t); } };
};
export { TILE, touch };
