// 動く力・火花・湯気・数字（手前の canvas）。長さは仮の画面で受け、k 倍して描く。
import { INK, PATHS, TINT } from './icons.js';
import { along } from './layout.js';

export function makeFx(canvas) {
  const ctx = canvas.getContext('2d');
  const shape = Object.fromEntries(Object.entries(PATHS).map(([c, d]) => [c, new Path2D(d)]));
  let k = 1;
  let list = [];
  let shake = 0;
  function resize(kk) {
    const r = Math.min(window.devicePixelRatio || 1, 2);
    k = kk;
    canvas.width = innerWidth * r;
    canvas.height = innerHeight * r;
    ctx.setTransform(r * k, 0, 0, r * k, 0, 0);
  }
  const add = (o) => { list.push({ t: 0, delay: 0, ...o }); };
  const glyph = (c, x, y, s, a = 1) => {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x - 12 * s, y - 12 * s);
    ctx.scale(s, s);
    ctx.fillStyle = c === 's' ? TINT.s.light : TINT[c].main;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.fill(shape[c]);
    ctx.stroke(shape[c]);
    ctx.restore();
  };

  return {
    resize,
    clear() { list = []; },
    busy: () => list.length > 0,
    // 力が道を流れる。n 個を少しずつずらして流す（多い時は間をつめる）
    flow(pts, c, n, dur) {
      const m = Math.min(n, 14);
      for (let i = 0; i < m; i++) add({ kind: 'orb', pts, c, dur, delay: i * Math.min(46, 260 / m), s: 0.95 });
    },
    burst(x, y, c, n = 10, v = 1) {
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; const q = (40 + Math.random() * 90) * v; add({ kind: 'spark', x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 30, col: Math.random() < 0.5 ? TINT[c].main : TINT[c].light, dur: 420 + Math.random() * 240, r: 2 + Math.random() * 3 }); }
    },
    ring(x, y, c, r = 60) { add({ kind: 'ring', x, y, r, col: TINT[c]?.main ?? c, dur: 380 }); },
    puff(x, y, n = 5, col = '255,255,255') { for (let i = 0; i < n; i++) add({ kind: 'puff', x: x + (Math.random() - 0.5) * 16, y, vx: (Math.random() - 0.5) * 34, vy: -34 - Math.random() * 40, r: 6 + Math.random() * 8, col, dur: 700 + Math.random() * 400, delay: i * 40 }); },
    text(x, y, str, col = '#fff', size = 20) { add({ kind: 'text', x, y, str, col, size, dur: 900 }); },
    confetti(w, h) { const cols = ['#f2602c', '#4fb6d6', '#f4c216', '#2f9a91', '#fff6e0', '#d9483b']; for (let i = 0; i < 130; i++) add({ kind: 'paper', x: Math.random() * w, y: -20 - Math.random() * h * 0.5, vx: -40 - Math.random() * 90, vy: 70 + Math.random() * 120, a: Math.random() * 6, col: cols[i % 6], dur: 4200 + Math.random() * 1800, delay: Math.random() * 900 }); },
    shake(v) { shake = Math.max(shake, v); },
    getShake: () => shake,
    frame(dt) {
      shake = Math.max(0, shake - dt / 60);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!list.length) return;
      const next = [];
      for (const o of list) {
        if (o.delay > 0) { o.delay -= dt; next.push(o); continue; }
        o.t += dt;
        const p = o.t / o.dur;
        if (p >= 1) continue;
        next.push(o);
        const sec = o.t / 1000;
        if (o.kind === 'orb') {
          const e = p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2;
          for (let j = 3; j >= 1; j--) { const [x, y] = along(o.pts, e - j * 0.045); ctx.globalAlpha = 0.16 * (4 - j); ctx.fillStyle = TINT[o.c].main; ctx.beginPath(); ctx.arc(x, y, 9 - j * 1.6, 0, 7); ctx.fill(); }
          ctx.globalAlpha = 1;
          const [x, y] = along(o.pts, e);
          glyph(o.c, x, y, o.s);
        } else if (o.kind === 'spark') {
          ctx.globalAlpha = 1 - p;
          ctx.fillStyle = o.col;
          ctx.beginPath(); ctx.arc(o.x + o.vx * sec, o.y + o.vy * sec + 160 * sec * sec, o.r * (1 - p * 0.5), 0, 7); ctx.fill();
        } else if (o.kind === 'puff') {
          ctx.globalAlpha = 0.75 * (1 - p);
          ctx.fillStyle = `rgb(${o.col})`;
          ctx.beginPath(); ctx.arc(o.x + o.vx * sec, o.y + o.vy * sec, o.r * (1 + p * 1.3), 0, 7); ctx.fill();
        } else if (o.kind === 'ring') {
          ctx.globalAlpha = 1 - p;
          ctx.strokeStyle = o.col;
          ctx.lineWidth = 6 * (1 - p) + 1;
          ctx.beginPath(); ctx.arc(o.x, o.y, o.r * (0.4 + 0.6 * p), 0, 7); ctx.stroke();
        } else if (o.kind === 'text') {
          ctx.globalAlpha = p < 0.7 ? 1 : (1 - p) / 0.3;
          ctx.font = `bold ${o.size}px "UD Digi Kyokasho NK","UD デジタル 教科書体 NK",sans-serif`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 5;
          ctx.lineJoin = 'round';
          ctx.strokeStyle = INK;
          const y = o.y - 26 * Math.min(1, p * 2);
          ctx.strokeText(o.str, o.x, y);
          ctx.fillStyle = o.col;
          ctx.fillText(o.str, o.x, y);
        } else if (o.kind === 'paper') {
          ctx.globalAlpha = p > 0.85 ? (1 - p) / 0.15 : 1;
          ctx.save();
          ctx.translate(o.x + o.vx * sec + Math.sin(sec * 3 + o.a) * 14, o.y + o.vy * sec);
          ctx.rotate(o.a + sec * 3);
          ctx.fillStyle = o.col;
          ctx.fillRect(-5, -3 * Math.abs(Math.cos(sec * 5 + o.a)) - 1, 10, 6 * Math.abs(Math.cos(sec * 5 + o.a)) + 2);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
      list = next;
    },
  };
}
