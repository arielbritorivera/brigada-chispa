const KEY = 'brigada-chispa-v1';
const defaults = () => ({ scores: [], toys: [], medals: [], unlocked: 1, michi: false, seenIntro: false, music: 7, sfx: 8, mute: false, crt: true, auto: true, diff: 1 });

export const save = defaults();
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* storage unavailable: play without persistence */ }

export function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ }
}
export function addScore(entry) {
  save.scores.push(entry);
  save.scores.sort((a, b) => b.score - a.score);
  save.scores.length = Math.min(save.scores.length, 8);
  persist();
  return save.scores.indexOf(entry);
}
