// Merges keyboard, gamepads and touch into per-player action states.
export const ACTIONS = ['left', 'right', 'up', 'down', 'fire', 'jump', 'special', 'swap', 'lock', 'pause'];

const SOLO = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  KeyJ: 'fire', KeyX: 'fire', KeyK: 'jump', KeyZ: 'jump', Space: 'jump', KeyL: 'special', KeyC: 'special',
  KeyI: 'swap', KeyV: 'swap', ShiftLeft: 'lock', ShiftRight: 'lock', KeyU: 'lock',
};
const COOP = [
  { KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down', KeyF: 'fire', KeyG: 'jump', KeyH: 'special', KeyR: 'swap', KeyT: 'lock' },
  { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyK: 'fire', KeyL: 'jump', KeyJ: 'special', KeyI: 'swap', KeyO: 'lock' },
];
const MENU = { ...SOLO, KeyF: 'fire', KeyG: 'jump', Enter: 'fire' };
const COMMON = { Escape: 'pause', KeyP: 'pause' };

export const touch = {};
const keys = new Set(), latched = new Set();
let prev = [{}, {}], prevMenu = {}, prevPads = [];
export const listeners = { key: null };
export const device = { touch: false, pad: false };

export function initInput() {
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code); latched.add(e.code);
    listeners.key?.(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); for (const k in touch) touch[k] = false; });
}

function readPad(pad) {
  const b = (i) => !!pad.buttons[i]?.pressed, [ax = 0, ay = 0] = pad.axes;
  return {
    left: ax < -0.4 || b(14), right: ax > 0.4 || b(15), up: ay < -0.45 || b(12), down: ay > 0.45 || b(13),
    jump: b(0), fire: b(2) || b(7), special: b(1), swap: b(3), lock: b(4) || b(5) || b(6), pause: b(9),
  };
}
const fromKeys = (map) => {
  const s = {};
  for (const src of [map, COMMON]) for (const k in src) if (keys.has(k) || latched.has(k)) s[src[k]] = true;
  return s;
};
const edges = (now, before) => {
  const out = {};
  for (const a of ACTIONS) { out[a] = !!now[a]; out[a + 'P'] = !!now[a] && !before[a]; }
  return out;
};
const merge = (...list) => { const s = {}; for (const l of list) for (const a of ACTIONS) if (l?.[a]) s[a] = true; return s; };

export function poll(coop) {
  const pads = [...(navigator.getGamepads?.() || [])].filter((p) => p?.connected).map(readPad);
  if (pads.some((p) => ACTIONS.some((a) => p[a]))) device.pad = true;
  const raw = coop
    ? [merge(fromKeys(COOP[0]), touch, pads.length > 1 ? pads[0] : null), merge(fromKeys(COOP[1]), pads.length > 1 ? pads[1] : pads[0])]
    : [merge(fromKeys(SOLO), touch, ...pads), {}];
  const menuRaw = merge(fromKeys(MENU), touch, ...pads);
  const out = { p: raw.map((r, i) => edges(r, prev[i])), menu: edges(menuRaw, prevMenu) };
  for (const a of ACTIONS) if (pads.some((p, i) => p[a] && !prevPads[i]?.[a])) listeners.key?.('pad:' + a);
  prev = raw; prevMenu = menuRaw; prevPads = pads;
  latched.clear();
  return out;
}
