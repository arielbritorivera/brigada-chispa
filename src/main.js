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
for (const e of ['keydown', 'pointerdown', 'touchend']) addEventListener(e, unlockAudio, { passive: true });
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

const pad = document.getElementById('pad'), knob = document.getElementById('knob'); let padId = null;
const steer = (e) => {
  const r = pad.getBoundingClientRect(), R = r.width / 2, dx = (e.clientX - r.left - R) / R, dy = (e.clientY - r.top - R) / R, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), on = d > 0.24, near = (t) => on && Math.abs(Math.atan2(Math.sin(a - t), Math.cos(a - t))) < 1.13;
  touch.right = near(0); touch.left = near(Math.PI); touch.down = near(Math.PI / 2); touch.up = near(-Math.PI / 2);
  const m = Math.min(1, d) * R * 0.55; knob.style.transform = `translate(${Math.cos(a) * m}px, ${Math.sin(a) * m}px)`;
};
pad.addEventListener('pointerdown', (e) => { padId = e.pointerId; pad.setPointerCapture(padId); steer(e); });
pad.addEventListener('pointermove', (e) => { if (e.pointerId === padId) steer(e); });
for (const n of ['pointerup', 'pointercancel']) pad.addEventListener(n, (e) => { if (e.pointerId !== padId) return; padId = null; knob.style.transform = ''; for (const k of ['left', 'right', 'up', 'down']) touch[k] = false; });
for (const b of document.querySelectorAll('[data-act]')) {
  const a = b.dataset.act;
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); touch[a] = true; navigator.vibrate?.(8); });
  for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { b.classList.remove('on'); touch[a] = false; });
}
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
  drawApp(g);
  out.drawImage(frame, 0, 0, view.width, view.height);
}
setScene(Title());
requestAnimationFrame((t) => { last = t; tick(t); });
if (new URLSearchParams(location.search).has('debug')) import('./ui/scenes.js').then((s) => { globalThis.__game = { app, save, ...s, setScene, drawApp, g }; });
