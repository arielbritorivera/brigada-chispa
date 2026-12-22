import { save } from './storage.js';
// Chiptune synthesiser. Songs are original and written as scale degrees:
// 16 steps per bar, 0-9/a-e = scale degree, '-' = hold, '.' = rest.
const MIN = [0, 2, 3, 5, 7, 8, 10], DOR = [0, 2, 3, 5, 7, 9, 10], MAJ = [0, 2, 4, 5, 7, 9, 11], PHR = [0, 1, 3, 5, 7, 8, 10], HAR = [0, 2, 3, 5, 7, 8, 11];
const SONGS = {
  title: { bpm: 126, root: 57, sc: MIN, ch: [0, 5, 2, 6, 0, 5, 3, 4], dr: 'k..hs..hk.k.s..h', ba: 'o.oO..o.O.o.oO.o', le: ['4---..2-4-5-4-2-', '5---..4-7---5-4-', '4---..6-4-2-1-2-', '1---....1-2-4-6-', '7---..4-7-8-7-4-', '9---..7-5---4-5-', '7-5-3-5-7-9-a-9-', '8---6---4---....'] },
  s1: { bpm: 150, root: 52, sc: MIN, ch: [0, 0, 5, 6, 0, 0, 3, 4], dr: 'k.h.s.hkk.h.s.h.', ba: 'o.oOo.oOo.oOo.O.', le: ['7-.7-.4-7-8-9---', '7-.7-.4-2---....', '5-.5-.7-9-7-5---', '6-.6-.8-6-4-1---', '7-.7-.4-7-8-9-b-', 'b-9-8-7-4-2-0---', '3-5-7-5-a---9-7-', '8-6-4-6-8---....'] },
  s2: { bpm: 142, root: 50, sc: DOR, ch: [0, 3, 0, 4, 5, 3, 6, 4], dr: 'k..hs.k.k..hs.hh', ba: 'o..Oo..O.o.Oo.O.', le: ['4-7-..7-6-7-4-..', '5-7-..9-7-5-3-..', '4-7-..7-9-b-9-7-', '8---6-4-1---....', '9---7-9-b---9-7-', '7---5-7-a---7-5-', '8-a-8-6-4-6-8-a-', 'b---8---6---4---'] },
  s3: { bpm: 112, root: 48, sc: MIN, ch: [0, 5, 3, 4, 0, 6, 5, 4], dr: 'k...h...s..kh...', ba: 'o...O...o..o....', le: ['0-4-7-------8-7-', '5-------....4-5-', '3-5-a-------9-7-', '8-------6-------', '7---9---b---9-7-', '6---8---a-------', '9-7-5-4-5-------', '4---1---4---....'] },
  s4: { bpm: 156, root: 53, sc: PHR, ch: [0, 1, 0, 6, 0, 1, 3, 1], dr: 'k.kks.h.k.kks.hs', ba: 'ooo.oo.Oooo.oO.O', le: ['0-0-..3-4---3-1-', '1-1-..3-5---4-3-', '0-0-..3-4---7-8-', '6---4---3-1-....', '7-7-8-7-4---3-4-', '8-8-a-8-5---4-5-', 'a---7---5---3---', '1-3-5-8-5-3-1---'] },
  s5: { bpm: 164, root: 52, sc: HAR, ch: [0, 0, 3, 4, 0, 5, 4, 0], dr: 'k.hhs.h.kkh.s.hh', ba: 'o.O.oO.Oo.O.oO.O', le: ['7-8-9-8-7-6-7---', '4-5-7---4---2-..', '3-5-7-a-9-7-5---', '8-6-4-6-8---....', 'b---9-8-7-8-9---', 'c---b-9-7---5---', '8-9-8-6-4-5-6-4-', '7---7-7-7---....'] },
  s6: { bpm: 134, root: 59, sc: MAJ, ch: [5, 3, 0, 4, 5, 3, 4, 4], dr: 'k.h.s.h.k.k.s.h.', ba: 'o.O.o.O.o.O.o.O.', le: ['9---7-9-c---b-9-', 'a---7-5-7-------', '9---7-4-7---4-2-', '1---4---6-------', '9---7-9-c---e-c-', 'c---a-7-a-------', '8-9-8-6-4-6-8-b-', 'b---8---6---....'] },
  s7: { bpm: 148, root: 50, sc: MIN, ch: [0, 0, 6, 6, 5, 5, 4, 4], dr: 'k.s.k.s.k.s.k.ss', ba: 'oOoOoOoOoOoOoOoO', le: ['0-0-4-0-7-0-4-0-', '2-2-4-2-9-7-4-2-', '1-1-3-1-6-1-3-1-', '8---6---3---1---', '5-5-7-5-9-5-7-5-', 'c---b---9---7---', '4-4-6-4-8-4-6-4-', 'b-8-6-4-6-8-b---'] },
  s8: { bpm: 120, root: 49, sc: HAR, ch: [0, 1, 0, 4, 3, 1, 4, 0], dr: 'k..k..s.k..k.hs.', ba: 'o..o..O.o..o.O..', le: ['0---2-..3-2-0-..', '1---3-..5---....', '4---2-..7---6---', '4---6---8-6-4---', '7-..a-..9-7-5-..', '8-..5-..3-1-3-..', '4-6-8-6-b-8-6-4-', '7-------0---....'] },
  s9: { bpm: 128, root: 54, sc: DOR, ch: [0, 4, 3, 0, 5, 6, 3, 4], dr: 'k...s..kk.k.s...', ba: 'o.....O.o...O...', le: ['7-------b---9---', '8-------6---4---', 'a-------9-7-5---', '7---4---2-------', '9---c---b---9---', 'a---d---c---a---', 'c-b-a-9-7-5-3---', '4---6---8---b---'] },
  s10: { bpm: 160, root: 47, sc: HAR, ch: [0, 5, 3, 4, 0, 5, 1, 4], dr: 'k.hks.hkk.hks.ss', ba: 'oo.Ooo.Ooo.OoO.O', le: ['7---4---7-8-9---', 'c---9---7---5---', 'a-9-7-5-7-9-a-c-', 'b---8---6---4---', '7-9-b-e-b-9-7---', '9-c-e-c-9-7-5---', '8---a---c-a-8---', 'b-b-b-8-b---....'] },
  s11: { bpm: 168, root: 60, sc: MAJ, ch: [0, 3, 4, 0, 5, 3, 4, 0], dr: 'k.h.s.h.k.h.s.hs', ba: 'o.O.o.O.o.O.o.O.', le: ['4-2-4-7-..7-9-7-', '5-3-5-a-..a-9-7-', '8-6-4-6-8-9-8-6-', '7-4-2-4-7---....', '9-7-9-c-..c-b-9-', 'a-7-a-c-..c-a-7-', '8-9-8-6-b---8---', '7---9---7---....'] },
  boss: { bpm: 172, root: 45, sc: PHR, ch: [0, 0, 1, 1, 0, 0, 3, 1], dr: 'k.kks.k.kk.ks.ss', ba: 'ooOoooOoooOooOoO', le: ['7-..7-..8-7-4-..', '7-..7-..a-8-7-..', '8-..8-..a-8-5-..', '8-a-c-a-8-5-3-1-', 'b---a-8-7---4---', '7-8-a-b-c-b-a-8-', 'a---c---a---7---', '8-8-..8-8-..8-a-'] },
  final: { bpm: 180, root: 43, sc: HAR, ch: [0, 5, 4, 0, 3, 0, 1, 4], dr: 'kkh.s.kkk.hks.ss', ba: 'oOooOooOoOooOoOo', le: ['7-9-b-e-d-b-9-b-', 'c-b-9-7-9---5---', 'b-8-6-b-d---b---', 'e---d-b-9-8-7---', 'a-c-e-c-a-7-a---', 'b-9-7-4-7---9---', '8-a-c-a-8-5-8---', 'b---d---b-8-6-4-'] },
  win: { bpm: 132, root: 60, sc: MAJ, ch: [0, 4, 5, 3, 0, 3, 4, 0], dr: 'k.h.s.h.k.k.s.hh', ba: 'o.o.O.o.o.o.O.o.', le: ['4---7---9-7-4-7-', '8---6---4-------', '9---c---b-9-7-9-', '7---5---3-------', '4---7---b---9-7-', 'a---c---a---7---', '8-9-b-9-8---6---', '7-------....7-9-'] },
  over: { bpm: 84, root: 50, sc: MIN, ch: [0, 5, 3, 4], dr: 'k.......s.......', ba: 'o.......O.......', le: ['7---6---4-------', '5---4---2-------', '3---5---7---5---', '4-------1-------'] },
};

let ac, master, musicBus, sfxBus, noiseBuf, timer, song = null, step = 0, nextT = 0, waves = {}, songName = null;
const lastPlayed = {};

// iOS routes Web Audio through the ringer channel, so the silent switch mutes it.
// Declaring a playback session (or, on older versions, playing a silent media element) avoids that.
let silent;
function claimPlayback() {
  if (navigator.audioSession) { try { navigator.audioSession.type = 'playback'; return; } catch { /* fall through */ } }
  if (!/iP(hone|ad|od)/.test(navigator.userAgent) && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return;
  if (!silent) {
    const n = 4000, v = new DataView(new ArrayBuffer(44 + n)), str = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); str(36, 'data'); v.setUint32(40, n, true);
    for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
    silent = new Audio(URL.createObjectURL(new Blob([v], { type: 'audio/wav' }))); silent.loop = true;
  }
  if (silent.paused) silent.play().catch(() => {});
}
export const audioState = () => (!ac ? 'EN ESPERA' : ac.state === 'running' ? 'ACTIVO' : 'BLOQUEADO');

/** Call from every user gesture: iOS may suspend or interrupt the context at any time. */
export function unlockAudio() {
  if (ac?.state === 'running') return;
  claimPlayback();
  if (ac) { ac.resume().catch(() => {}); return; }
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
  ac = new AC(); master = ac.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 5; master.connect(ac.destination);
  musicBus = ac.createGain(); sfxBus = ac.createGain(); musicBus.connect(master); sfxBus.connect(master);
  // Short echo gives the square leads some space.
  const d = ac.createDelay(), fb = ac.createGain(), wet = ac.createGain(); d.delayTime.value = 0.21; fb.gain.value = 0.28; wet.gain.value = 0.22; musicBus.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const n = noiseBuf.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  for (const duty of [0.125, 0.25, 0.5]) { const re = new Float32Array(24), im = new Float32Array(24); for (let k = 1; k < 24; k++) { re[k] = 2 / (k * Math.PI) * Math.sin(2 * Math.PI * k * duty); im[k] = 2 / (k * Math.PI) * (1 - Math.cos(2 * Math.PI * k * duty)); } waves[duty] = ac.createPeriodicWave(re, im); }
  ac.resume().catch(() => {});
  const tick = ac.createBufferSource(); tick.buffer = ac.createBuffer(1, 1, 22050); tick.connect(ac.destination); tick.start();
  applyVolume(); timer = setInterval(schedule, 40);
  if (songName) { const s = songName; songName = null; playSong(s); }
}
export function applyVolume() { if (!ac) return; const m = save.mute ? 0 : 1; musicBus.gain.setTargetAtTime(m * save.music / 10 * 0.5, ac.currentTime, 0.02); sfxBus.gain.setTargetAtTime(m * save.sfx / 10 * 0.75, ac.currentTime, 0.02); }
export function suspendAudio(on) { if (ac) (on ? ac.suspend() : ac.resume()).catch(() => {}); if (on) silent?.pause(); }
export function playSong(name) { if (name === songName) return; songName = name; song = name ? SONGS[name] : null; step = 0; if (ac) nextT = ac.currentTime + 0.08; }

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const note = (s, deg, oct = 0) => s.root + s.sc[((deg % 7) + 7) % 7] + 12 * (Math.floor(deg / 7) + oct);
function tone(bus, type, f0, f1, t, len, vol, vib) {
  const o = ac.createOscillator(), g = ac.createGain(); if (typeof type === 'number') o.setPeriodicWave(waves[type]); else o.type = type;
  o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
  if (vib) { const l = ac.createOscillator(), a = ac.createGain(); l.frequency.value = 6; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(f0 * 0.008, t + len); l.connect(a); a.connect(o.frequency); l.start(t); l.stop(t + len); }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.setValueAtTime(vol * 0.8, t + len * 0.5); g.gain.linearRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + len + 0.02);
}
function noise(bus, f0, f1, t, len, vol, type = 'lowpass') {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + len);
}
function schedule() {
  if (!song || !ac || ac.state !== 'running') return;
  if (nextT < ac.currentTime - 0.3) nextT = ac.currentTime + 0.05;
  const dt = 60 / song.bpm / 4;
  while (nextT < ac.currentTime + 0.16) {
    const n = song.le.length, bar = Math.floor(step / 16) % n, i = step % 16, pass = Math.floor(step / 16 / n) % 4, L = song.le[bar], c = L[i], ch = song.ch[bar % song.ch.length], t = nextT;
    if (c !== '.' && c !== '-') { let len = 1; while (i + len < 16 && L[i + len] === '-') len++; const m = note(song, parseInt(c, 36)); if (pass !== 2) tone(musicBus, pass % 2 ? 0.5 : 0.25, hz(m), hz(m), t, len * dt * 0.95, 0.17, len > 2); if (pass === 1 || pass === 3) { const h = hz(note(song, parseInt(c, 36) - 2)); tone(musicBus, 0.125, h, h, t, len * dt * 0.9, 0.07); } }
    const arp = hz(note(song, ch + [0, 2, 4, 7][(i + (pass === 2 ? i >> 2 : 0)) % 4], pass === 2 ? 1 : 0)); tone(musicBus, 0.125, arp, arp, t, dt * 0.8, pass === 2 ? 0.11 : 0.045);
    const b = song.ba[i]; if (b !== '.') { const f = hz(note(song, ch, b === 'O' ? 0 : -1) - 12); tone(musicBus, 'triangle', f, f, t, dt * 1.6, 0.36); tone(musicBus, 0.5, f, f, t, dt * 0.9, 0.05); }
    const d = song.dr[i]; if (d === 'k') { tone(musicBus, 'sine', 150, 42, t, 0.13, 0.5); } else if (d === 's') { noise(musicBus, 5200, 1400, t, 0.13, 0.26); tone(musicBus, 'triangle', 220, 120, t, 0.07, 0.2); } else if (d === 'h') noise(musicBus, 9000, 8000, t, 0.035, 0.1, 'highpass');
    step++; nextT += dt;
  }
}

const seq = (notes, dt, vol, type = 0.25) => notes.forEach((m, i) => tone(sfxBus, type, hz(m), hz(m), ac.currentTime + i * dt, dt * 1.4, vol));
const T = (type, a, b, len, vol, at = 0) => tone(sfxBus, type, a, b, ac.currentTime + at, len, vol), N = (a, b, len, vol, type, at = 0) => noise(sfxBus, a, b, ac.currentTime + at, len, vol, type);
const SFX = {
  jump: () => T(0.25, 260, 620, 0.13, 0.16), spring: () => T(0.5, 200, 1000, 0.22, 0.18),
  pulse: () => { T(0.25, 900, 260, 0.07, 0.11); N(6000, 2000, 0.03, 0.08); }, spread: () => { T(0.5, 620, 140, 0.11, 0.13); N(4000, 900, 0.08, 0.14); },
  laser: () => { T(0.125, 1900, 320, 0.2, 0.15); T('sawtooth', 900, 160, 0.16, 0.07); }, flame: () => N(1400, 380, 0.12, 0.16, 'bandpass'), rocket: () => { N(900, 3000, 0.25, 0.2); T('triangle', 120, 320, 0.2, 0.2); }, bounce: () => T('triangle', 320, 760, 0.09, 0.28),
  hit: () => T(0.5, 340, 190, 0.035, 0.07), clang: () => { T(0.125, 1500, 1420, 0.07, 0.1); T(0.25, 2240, 2200, 0.05, 0.05); }, boom: () => { N(2600, 90, 0.32, 0.42); T('sine', 130, 36, 0.24, 0.4); }, bigboom: () => { N(3800, 50, 0.9, 0.6); T('sine', 110, 24, 0.7, 0.6); }, break: () => { N(3200, 500, 0.13, 0.26); T(0.5, 170, 70, 0.1, 0.14); }, crack: () => N(2400, 700, 0.09, 0.2, 'bandpass'),
  hurt: () => { T('sawtooth', 420, 90, 0.26, 0.24); N(2000, 300, 0.14, 0.18); }, die: () => seq([72, 67, 63, 60, 55, 48], 0.085, 0.2, 0.5), fall: () => T(0.5, 700, 70, 0.45, 0.18), deny: () => { T(0.5, 150, 140, 0.08, 0.13); T(0.5, 110, 100, 0.12, 0.13, 0.09); },
  coin: () => seq([88, 95], 0.05, 0.1), power: () => seq([67, 71, 74, 79], 0.055, 0.15), weapon: () => seq([60, 67, 72, 76, 79, 84], 0.045, 0.16), life: () => seq([72, 76, 79, 84, 79, 84, 88], 0.07, 0.16), toy: () => seq([79, 83, 86, 91, 86, 91, 95, 98], 0.085, 0.17), checkpoint: () => seq([72, 79, 84], 0.09, 0.16), medal: () => seq([84, 88, 91, 96], 0.09, 0.14),
  eshot: () => T(0.5, 520, 300, 0.07, 0.06), snipe: () => { N(6000, 900, 0.13, 0.22); T(0.25, 1300, 200, 0.1, 0.1); }, launch: () => { N(700, 200, 0.14, 0.26); T('sine', 200, 70, 0.12, 0.3); }, spit: () => T('triangle', 250, 680, 0.12, 0.2), beep: () => seq([90, 90, 90], 0.12, 0.1), screech: () => T(0.125, 1700, 2500, 0.12, 0.08),
  zap: () => { T('sawtooth', 110, 105, 0.22, 0.09); N(7000, 5000, 0.06, 0.06, 'highpass'); }, slam: () => { N(900, 60, 0.26, 0.5); T('sine', 90, 30, 0.24, 0.5); }, drill: () => { for (let i = 0; i < 8; i++) T('sawtooth', 90 + i * 14, 70, 0.06, 0.13, i * 0.05); }, charge: () => T('sawtooth', 90, 900, 0.7, 0.1), roar: () => { T('sawtooth', 150, 48, 0.8, 0.28); N(900, 160, 0.8, 0.3); }, slash: () => N(5000, 700, 0.17, 0.28, 'bandpass'), alarm: () => { for (let i = 0; i < 4; i++) { T(0.5, 620, 620, 0.17, 0.13, i * 0.42); T(0.5, 460, 460, 0.17, 0.13, i * 0.42 + 0.2); } },
  special_ari: () => { T('sawtooth', 80, 1500, 0.28, 0.17); N(400, 6000, 0.4, 0.3); }, special_luma: () => T(0.25, 500, 2400, 0.2, 0.15), special_tuerca: () => { T('triangle', 220, 440, 0.3, 0.26); T(0.125, 440, 880, 0.3, 0.09); }, special_michi: () => { T(0.25, 520, 980, 0.18, 0.18); T(0.25, 980, 430, 0.45, 0.18, 0.18); },
  swap: () => seq([76, 81], 0.04, 0.12), move: () => T(0.25, 660, 660, 0.035, 0.09), ok: () => seq([76, 83], 0.05, 0.13), back: () => seq([76, 69], 0.05, 0.11), type: () => T(0.5, 880, 860, 0.012, 0.035), pause: () => seq([79, 74, 79], 0.06, 0.12), konami: () => seq([72, 76, 79, 84, 88, 91, 96], 0.07, 0.17), clear: () => seq([67, 72, 76, 79, 76, 79, 84, 84], 0.11, 0.18, 0.5),
};
const GAP = { hit: 45, coin: 35, boom: 45, flame: 70, eshot: 50, clang: 50, type: 30, slam: 80, zap: 90 };
export function sfx(name) {
  if (!ac || ac.state !== 'running' || save.mute || !SFX[name]) return;
  const now = performance.now(); if (now - (lastPlayed[name] || -999) < (GAP[name] || 25)) return; lastPlayed[name] = now; SFX[name]();
}
export const SFX_NAMES = Object.keys(SFX);
export { SONGS };
