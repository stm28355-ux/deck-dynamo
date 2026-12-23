// 音（WebAudio でその場で作る）。機関室の音：札をはじく・蒸気・火・雷・金づち・鉄琴・汽笛。
// ブラウザは押す前に音を始めさせないので、最初の押しで wake() を呼ぶ。
let ctx = null;
let master = null;
let noiseBuf = null;
let settings = { volume: 0.5, mute: false };
const last = {};

export function setAudio(o) {
  settings = { ...settings, ...o };
  if (master) master.gain.value = settings.mute ? 0 : settings.volume * 0.5;
}
export function wake() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    const comp = ctx.createDynamicsCompressor(); // 連鎖で音が重なっても割れないように
    master.connect(comp);
    comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setAudio(settings);
  }
  if (ctx.state === 'suspended') ctx.resume();
}
function env(g, t, vol, dur, attack = 0.006) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}
function tone(freq, at, dur, { type = 'triangle', vol = 0.3, to = 0, attack } = {}) {
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  env(g, t, vol, dur, attack);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.03);
}
function noise(at, dur, { freq = 2000, q = 1, vol = 0.3, to = 0, type = 'bandpass', attack } = {}) {
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  src.buffer = noiseBuf; src.loop = true;
  f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  env(g, t, vol, dur, attack);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.03);
}
// 五音の並び（連鎖が続くほど高く）
const SCALE = [0, 2, 4, 7, 9];
const note = (n) => 392 * 2 ** ((SCALE[n % 5] + 12 * Math.floor(Math.min(n, 16) / 5)) / 12);
const bell = (f, at, vol = 0.22) => { tone(f, at, 0.5, { type: 'sine', vol }); tone(f * 2.76, at, 0.18, { type: 'sine', vol: vol * 0.45 }); tone(f * 5.4, at, 0.07, { type: 'sine', vol: vol * 0.3 }); };
const clank = (at, f = 210, vol = 0.18) => { tone(f, at, 0.12, { type: 'square', vol: vol * 0.4 }); tone(f * 1.52, at, 0.1, { type: 'triangle', vol }); noise(at, 0.04, { freq: 3200, q: 2, vol: vol * 0.8 }); };

const SOUNDS = {
  card: (n) => { noise(0, 0.05, { freq: 2600 + n * 60, q: 1.4, vol: 0.32 }); tone(note(n) / 2, 0.01, 0.09, { type: 'sine', vol: 0.12 }); },
  draw: () => noise(0, 0.045, { freq: 1900 + Math.random() * 700, q: 1.6, vol: 0.26 }),
  shuffle: () => { for (let i = 0; i < 9; i++) noise(i * 0.028, 0.04, { freq: 1500 + i * 130, q: 1.5, vol: 0.2 }); },
  f: () => noise(0, 0.2, { freq: 420, to: 1100, q: 0.8, vol: 0.34 }),
  s: () => noise(0, 0.26, { freq: 5200, to: 3000, q: 0.6, vol: 0.2, type: 'highpass' }),
  t: () => { tone(1500, 0, 0.08, { type: 'sawtooth', vol: 0.09, to: 240 }); noise(0.02, 0.06, { freq: 6000, q: 2, vol: 0.18 }); },
  run: (n) => { clank(0, 180 + (n % 5) * 14, 0.17); bell(note(n), 0.02); },
  engine: (n) => { tone(90, 0, 0.22, { type: 'sine', vol: 0.4, to: 60 }); bell(note(Math.min(16, n)), 0, 0.14); },
  lost: () => noise(0, 0.32, { freq: 3800, to: 1500, q: 0.7, vol: 0.13 }),
  buy: () => { tone(170, 0, 0.09, { type: 'triangle', vol: 0.36, to: 110 }); bell(880, 0.06, 0.12); },
  build: () => { for (const i of [0, 1, 2]) clank(i * 0.11, 250 + i * 40, 0.24); bell(784, 0.34, 0.16); },
  gear: () => { for (let i = 0; i < 6; i++) noise(i * 0.045, 0.02, { freq: 2600, q: 5, vol: 0.34 }); bell(988, 0.28, 0.2); },
  // 新しい機械と出来事
  'm-whistle': () => { for (const f of [587, 740]) tone(f, 0.02, 0.34, { type: 'sawtooth', vol: 0.05, attack: 0.03 }); noise(0.02, 0.32, { freq: 2600, q: 0.7, vol: 0.12, attack: 0.03 }); },
  'm-cam': () => { clank(0, 150, 0.2); clank(0.09, 190, 0.2); },
  'm-wheel': () => noise(0, 0.5, { freq: 500, to: 1300, q: 0.8, vol: 0.2, attack: 0.12 }),
  'm-tank': () => { noise(0, 0.4, { freq: 4200, to: 700, q: 0.6, vol: 0.3 }); tone(80, 0, 0.3, { type: 'sine', vol: 0.4, to: 50 }); },
  'm-overheat': () => { noise(0, 0.35, { freq: 200, to: 700, q: 0.7, vol: 0.4 }); tone(65, 0, 0.3, { type: 'sine', vol: 0.36, to: 45 }); },
  'm-flywheel': () => tone(110, 0, 0.45, { type: 'triangle', vol: 0.24, to: 260 }),
  take: () => { noise(0, 0.05, { freq: 1500, q: 1.6, vol: 0.28 }); tone(494, 0.03, 0.09, { type: 'sine', vol: 0.16, to: 740 }); },
  stamp: () => { tone(120, 0, 0.1, { type: 'triangle', vol: 0.42, to: 70 }); noise(0, 0.05, { freq: 900, q: 1, vol: 0.3 }); noise(0.14, 0.05, { freq: 2400, q: 1.5, vol: 0.2 }); },
  sweep: () => { noise(0, 0.12, { freq: 1800, to: 3600, q: 0.8, vol: 0.22 }); noise(0.13, 0.14, { freq: 1600, to: 3800, q: 0.8, vol: 0.22 }); },
  store: () => { noise(0, 0.36, { freq: 900, to: 3400, q: 0.7, vol: 0.2, attack: 0.1 }); bell(523, 0.3, 0.1); },
  echo: () => { bell(698, 0, 0.14); bell(698, 0.12, 0.08); bell(698, 0.24, 0.04); },
  join: () => { [523, 659, 784, 1047].forEach((f, i) => bell(f, i * 0.09, 0.16)); },
  burn: () => { noise(0, 0.45, { freq: 300, to: 1600, q: 0.7, vol: 0.34 }); },
  soot: () => tone(130, 0, 0.16, { type: 'triangle', vol: 0.22, to: 80 }),
  lever: () => { for (let i = 0; i < 4; i++) noise(i * 0.05, 0.022, { freq: 1700, q: 5, vol: 0.32 }); tone(120, 0.2, 0.14, { type: 'triangle', vol: 0.4, to: 70 }); },
  turn: () => { bell(659, 0, 0.13); bell(784, 0.12, 0.13); },
  pick: () => tone(520, 0, 0.05, { type: 'sine', vol: 0.16 }),
  undo: () => { noise(0, 0.05, { freq: 1500, q: 2, vol: 0.2 }); tone(420, 0.02, 0.1, { type: 'sine', vol: 0.13, to: 300 }); },
  no: () => tone(150, 0, 0.1, { type: 'triangle', vol: 0.22, to: 120 }),
  // 汽笛：3つの音をいっぺんに、息を混ぜて長く
  win: () => {
    for (let i = 0; i < 8; i++) bell(note(i + 3), i * 0.07, 0.16);
    for (const [at, dur] of [[0.62, 0.32], [1.05, 1.5]]) { for (const f of [466, 587, 698]) { tone(f, at, dur, { type: 'sawtooth', vol: 0.075, attack: 0.05 }); tone(f * 1.004, at, dur, { type: 'triangle', vol: 0.12, attack: 0.05 }); } noise(at, dur, { freq: 2400, q: 0.6, vol: 0.13, attack: 0.05 }); }
    tone(55, 1.0, 2.2, { type: 'sawtooth', vol: 0.2, to: 110, attack: 0.3 });
  },
  lose: () => { [392, 330, 294, 220].forEach((f, i) => tone(f, i * 0.24, 0.42, { type: 'triangle', vol: 0.22 })); },
};
export function play(kind, n = 0) {
  if (!ctx || settings.mute || ctx.state !== 'running' || !SOUNDS[kind]) return;
  const t = performance.now();
  if (t - (last[kind] ?? -99) < 28) return;
  last[kind] = t;
  SOUNDS[kind](n);
}
