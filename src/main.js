import { VW, VH } from './core/util.js';
import { initInput, poll, touch, device } from './core/input.js';
import { unlockAudio, suspendAudio, applyVolume } from './core/audio.js';
import { save, persist } from './core/storage.js';
import { app, setScene, stepApp, drawApp } from './ui/app.js';
import { Title } from './ui/scenes.js';
import { canvas } from './gfx/pix.js';

const view = document.getElementById('screen'), out = view.getContext('2d', { alpha: false });
const frame = canvas(VW, VH), g = frame.getContext('2d'); g.imageSmoothingEnabled = false;
const stage = document.getElementById('stage');

// Render at an integer multiple of the native size, then let CSS scale it down smoothly.
function resize() {
  const r = view.getBoundingClientRect(), k = Math.min(device.touch ? 3 : 6, Math.max(1, Math.ceil(r.width * devicePixelRatio / VW - 0.05)));
  if (view.width !== VW * k) { view.width = VW * k; view.height = VH * k; out.imageSmoothingEnabled = false; }
}
new ResizeObserver(resize).observe(view); resize();

initInput();
for (const e of ['keydown', 'pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(e, unlockAudio, { passive: true });
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) { save.mute = !save.mute; applyVolume(); persist(); } });

app.fullscreen = () => { const d = document; if (d.fullscreenElement) d.exitFullscreen?.(); else stage.requestFullscreen?.({ navigationUI: 'hide' })?.then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); };
document.body.classList.toggle('crt', save.crt);

// ---- pointer & touch controls ----
view.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') enableTouch();
  const r = view.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * VW, y = (e.clientY - r.top) / r.height * VH;
  if (app.next) return;
  if (app.scene.tap) app.scene.tap(x, y); else if (e.pointerType === 'touch' || !app.scene.world) press('fire');
});
const taps = [];
function press(a) { touch[a] = true; taps.push([a, 3]); }
function enableTouch() { device.touch = true; document.body.classList.add('touch'); resize(); }
if (matchMedia('(pointer: coarse)').matches) enableTouch();

// Floating stick: during play it appears wherever the left thumb lands and trails it.
const pad = document.getElementById('pad'), knob = document.getElementById('knob'), REACH = 52;
let stick = null;
const steer = (x, y) => {
  let dx = x - stick.x, dy = y - stick.y; const d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
  if (stick.floating && d > REACH) { stick.x += dx - Math.cos(a) * REACH; stick.y += dy - Math.sin(a) * REACH; dx = Math.cos(a) * REACH; dy = Math.sin(a) * REACH; place(); }
  // Horizontal sectors are wider than vertical ones, so running does not aim or crouch by accident.
  const near = (t, w) => d > 11 && Math.abs(Math.atan2(Math.sin(a - t), Math.cos(a - t))) < w;
  touch.right = near(0, 1.15); touch.left = near(Math.PI, 1.15); touch.down = near(Math.PI / 2, 0.95); touch.up = near(-Math.PI / 2, 1);
  const m = Math.min(d, REACH) / (d || 1); knob.style.transform = `translate(${(x - stick.x) * m}px, ${(y - stick.y) * m}px)`;
};
const place = () => { const r = pad.offsetParent.getBoundingClientRect(); Object.assign(pad.style, { left: `${stick.x - r.left - pad.offsetWidth / 2}px`, top: `${stick.y - r.top - pad.offsetHeight / 2}px`, bottom: 'auto' }); };
const letGo = () => { stick = null; pad.removeAttribute('style'); pad.classList.remove('on'); knob.style.transform = ''; for (const k of ['left', 'right', 'up', 'down']) touch[k] = false; };
for (const zone of [pad, document.getElementById('zone-l')]) {
  zone.addEventListener('pointerdown', (e) => {
    if (stick) return; zone.setPointerCapture(e.pointerId); const floating = zone !== pad, r = pad.getBoundingClientRect();
    stick = { id: e.pointerId, floating, x: floating ? e.clientX : r.left + r.width / 2, y: floating ? e.clientY : r.top + r.height / 2 };
    pad.classList.add('on'); if (floating) place(); steer(e.clientX, e.clientY);
  });
  zone.addEventListener('pointermove', (e) => { if (stick?.id === e.pointerId) steer(e.clientX, e.clientY); });
  for (const n of ['pointerup', 'pointercancel']) zone.addEventListener(n, (e) => { if (stick?.id === e.pointerId) letGo(); });
}

// Action buttons: each finger presses the closest one, and may slide between them.
const acts = document.getElementById('acts'), buttons = [...acts.querySelectorAll('[data-act]')], fingers = new Map();
const closest = (e) => { let best = null, bd = 1e9; for (const b of buttons) { const r = b.getBoundingClientRect(); if (!r.width) continue; const d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) - r.width / 2; if (d < bd) { bd = d; best = b; } } return best; };
const refresh = () => { const held = new Set(fingers.values()); for (const b of buttons) { b.classList.toggle('on', held.has(b)); touch[b.dataset.act] = held.has(b); } };
for (const zone of [acts, document.getElementById('zone-r')]) {
  zone.addEventListener('pointerdown', (e) => { e.preventDefault(); zone.setPointerCapture(e.pointerId); fingers.set(e.pointerId, closest(e)); refresh(); });
  zone.addEventListener('pointermove', (e) => { if (fingers.has(e.pointerId)) { fingers.set(e.pointerId, closest(e)); refresh(); } });
  for (const n of ['pointerup', 'pointercancel']) zone.addEventListener(n, (e) => { fingers.delete(e.pointerId); refresh(); });
}
const hold = document.getElementById('hold');
hold.addEventListener('pointerdown', () => { touch.pause = true; });
for (const n of ['pointerup', 'pointercancel', 'pointerleave']) hold.addEventListener(n, () => { touch.pause = false; });
const full = document.getElementById('full');
full.hidden = !stage.requestFullscreen; // iPhone Safari has no element fullscreen
full.addEventListener('click', () => app.fullscreen());
addEventListener('contextmenu', (e) => { if (device.touch) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { suspendAudio(document.hidden); if (document.hidden) app.scene.pause?.(); });
addEventListener('blur', () => app.scene.pause?.());

// ---- main loop: fixed 60 Hz simulation, frame-rate independent ----
const STEP = 1000 / 60; let last = 0, acc = 0;
function tick(now) {
  requestAnimationFrame(tick);
  acc += Math.min(100, now - last); last = now; let n = 0;
  while (acc >= STEP - 0.5 && n < 5) {
    acc -= STEP; n++;
    stepApp(poll(app.coop));
    for (const q of taps) if (--q[1] <= 0) touch[q[0]] = false;
    while (taps[0]?.[1] <= 0) taps.shift();
  }
  if (!n) return;
  document.body.classList.toggle('playing', !!app.scene.playing && !app.next);
  document.body.classList.toggle('auto', save.auto);
  drawApp(g);
  out.drawImage(frame, 0, 0, view.width, view.height);
}
setScene(Title());
requestAnimationFrame((t) => { last = t; tick(t); });
if (new URLSearchParams(location.search).has('debug')) import('./ui/scenes.js').then((s) => { globalThis.__game = { app, save, ...s, setScene, drawApp, g }; });
