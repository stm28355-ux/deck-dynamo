// 空（いちばん奥の canvas）。朝 → 昼 → 夕焼け → 日没 の色を、残りの手番で動かす。雲と島影は少しずつ流れる。
// 速さ speed は、起動したときに上がる（船が飛び出す）。
const KEYS = [
  { p: 0.0, top: [120, 200, 236], mid: [190, 230, 244], low: [255, 240, 212], cloud: [255, 255, 255], shade: [196, 222, 238], far: [150, 196, 214] },
  { p: 0.45, top: [72, 168, 226], mid: [142, 212, 240], low: [232, 248, 250], cloud: [255, 255, 255], shade: [186, 218, 238], far: [130, 186, 212] },
  { p: 0.75, top: [104, 146, 208], mid: [250, 190, 140], low: [255, 226, 160], cloud: [255, 240, 220], shade: [240, 178, 150], far: [196, 142, 150] },
  { p: 0.95, top: [74, 72, 146], mid: [226, 110, 110], low: [255, 178, 108], cloud: [250, 196, 186], shade: [190, 118, 150], far: [130, 88, 138] },
  { p: 1.1, top: [26, 28, 72], mid: [58, 52, 116], low: [132, 84, 140], cloud: [120, 112, 172], shade: [78, 74, 134], far: [52, 48, 104] },
];
const lerp = (a, b, t) => a + (b - a) * t;
const css = (c, a = 1) => `rgba(${c.map((x) => Math.round(x)).join(',')},${a})`;
export function palette(p) {
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const t = Math.min(1, Math.max(0, (p - a.p) / (b.p - a.p)));
  const o = {};
  for (const k of ['top', 'mid', 'low', 'cloud', 'shade', 'far']) o[k] = a[k].map((v, j) => lerp(v, b[k][j], t));
  return o;
}

// 雲の形（丸の集まり。底は平ら）
const SHAPES = [
  [[0, 0, 26], [28, -14, 34], [62, -6, 28], [90, 2, 20], [-22, 6, 16]],
  [[0, 0, 22], [24, -10, 26], [48, 0, 20]],
  [[0, 0, 30], [34, -22, 40], [78, -18, 36], [116, -2, 28], [146, 6, 16], [-28, 6, 18]],
];

export function makeSky(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 0;
  let H = 0;
  let k = 1;
  const st = { phase: 0.1, shown: 0.1, speed: 1, wind: 1, x: 0, sun: null };
  const seeded = (i, n = 1) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5; return v - Math.floor(v); };
  const clouds = Array.from({ length: 16 }, (_, i) => ({ d: 0.18 + 0.5 * seeded(i), y: seeded(i, 2), x: seeded(i, 3), s: SHAPES[i % 3] }));
  function resize(kk) {
    const r = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; k = kk;
    canvas.width = W * r; canvas.height = H * r;
    ctx.setTransform(r, 0, 0, r, 0, 0);
  }
  const blob = (x, y, s, shape, c, shade) => {
    const base = y + 14 * s;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 60 * s, y - 90 * s, 280 * s, 90 * s + 14 * s);
    ctx.clip();
    ctx.fillStyle = shade;
    ctx.beginPath();
    for (const [a, b, r] of shape) { ctx.moveTo(x + a * s + r * s, y + b * s); ctx.arc(x + a * s, y + b * s, r * s, 0, 7); }
    ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath();
    for (const [a, b, r] of shape) { ctx.moveTo(x + a * s + r * s, y + b * s - 6 * s); ctx.arc(x + a * s, y + b * s - 6 * s, r * s * 0.92, 0, 7); }
    ctx.fill();
    ctx.restore();
    return base;
  };
  // 雲の海（下の層）。波のように丸を並べる
  const sea = (y, r, c, off) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    const step = r * 1.25;
    const start = -((off % step) + step);
    for (let x = start, i = Math.floor(off / step); x < W + r * 2; x += step, i++) {
      const rr = r * (0.8 + 0.45 * seeded(i % 97));
      ctx.moveTo(x + rr, y);
      ctx.arc(x, y + r * 0.3, rr, 0, 7);
    }
    ctx.rect(0, y + r * 0.4, W, H - y);
    ctx.fill();
  };
  const island = (x, y, s, c) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    // 丸い丘が2つと、ぎざぎざの底
    ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 8 * s, y - 22 * s, x + 34 * s, y - 18 * s); ctx.quadraticCurveTo(x + 52 * s, y - 46 * s, x + 80 * s, y - 24 * s); ctx.quadraticCurveTo(x + 112 * s, y - 20 * s, x + 122 * s, y);
    ctx.lineTo(x + 100 * s, y + 14 * s); ctx.lineTo(x + 88 * s, y + 34 * s); ctx.lineTo(x + 74 * s, y + 24 * s); ctx.lineTo(x + 60 * s, y + 52 * s); ctx.lineTo(x + 44 * s, y + 24 * s); ctx.lineTo(x + 28 * s, y + 30 * s); ctx.lineTo(x + 20 * s, y + 12 * s); ctx.closePath();
    ctx.fill();
  };
  function frame(dt) {
    st.shown += (st.phase - st.shown) * Math.min(1, dt / 700);
    st.wind += (st.speed - st.wind) * Math.min(1, dt / 500);
    st.x += (dt / 1000) * 16 * st.wind * k;
    const c = palette(st.shown);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, css(c.top)); g.addColorStop(0.5, css(c.mid)); g.addColorStop(0.9, css(c.low));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (st.shown > 0.96) {
      const a = Math.min(1, (st.shown - 0.96) * 9);
      ctx.fillStyle = `rgba(255,250,220,${a})`;
      for (let i = 0; i < 70; i++) ctx.fillRect(seeded(i, 5) * W, seeded(i, 6) * H * 0.6, 1.6 * k, 1.6 * k);
    }
    if (st.sun) {
      const { x, y } = st.sun;
      const q = ctx.createRadialGradient(x, y, 4, x, y, 190 * k);
      const warm = st.shown > 0.6 ? '255,196,110' : '255,250,214';
      const vis = st.shown > 1 ? 0.15 : 0.8;
      q.addColorStop(0, `rgba(${warm},${vis})`); q.addColorStop(1, `rgba(${warm},0)`);
      ctx.fillStyle = q;
      ctx.fillRect(x - 190 * k, y - 190 * k, 380 * k, 380 * k);
    }
    const wrap = (v, w) => ((v % w) + w) % w;
    island(W + 60 * k - wrap(st.x * 0.10 + 200 * k, W + 260 * k), H * 0.58, 1.3 * k, css(c.far, 0.55));
    island(W + 60 * k - wrap(st.x * 0.14 + W * 0.62, W + 260 * k), H * 0.2, 0.7 * k, css(c.far, 0.45));
    for (const o of clouds) {
      const s = k * (0.35 + o.d * 0.9);
      const x = W + 60 * k - wrap(st.x * o.d * 1.6 + o.x * (W + 320 * k), W + 320 * k);
      blob(x, H * (0.06 + o.y * 0.66), s, o.s, css(c.cloud, 0.55 + o.d * 0.4), css(c.shade, 0.55 + o.d * 0.4));
    }
    sea(H * 0.80, 46 * k, css(c.shade, 0.75), st.x * 0.7);
    sea(H * 0.88, 58 * k, css(c.cloud, 0.9), st.x * 1.2);
  }
  return { st, resize, frame };
}
