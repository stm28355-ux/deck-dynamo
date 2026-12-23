// 画面の配置。すべて「仮の画面」の長さ（VW×VH）で決め、画面に合わせて k 倍する（html の文字の大きさ = 10k px、1rem = 10）。
// 横長：高さ 657・幅 1024 以上。縦長（スマホ）：幅 375。どの大きさでも文字が小さくなりすぎない。
export function screenK() {
  const W = innerWidth;
  const H = innerHeight;
  const portrait = W < H * 0.82;
  const k = portrait ? Math.min(W / 375, H / 690) : Math.min(H / 657, W / 1024);
  return { k, portrait, VW: W / k, VH: H / k };
}

export function layout(stage) {
  const { k, portrait, VW, VH } = screenK();
  const L = { k, portrait, VW, VH };
  const n = Object.keys(stage.shelf).length;
  if (!portrait) {
    L.hull = { x: 14, y: 82, w: VW - 82, h: VH - 82 - 188 };
    const hb = L.hull.y + L.hull.h;
    const rows = Math.max(4, Math.ceil(n / 2));
    L.shelf = { x: 32, y: L.hull.y + 16, w: 204, cols: 2, rows, ph: (L.hull.h - 30) / rows };
    const eh = Math.min(L.hull.h - 34, VW < 1130 ? 300 : 460);
    const ew = eh * (224 / 340);
    L.engine = { x: L.hull.x + L.hull.w - ew - 20, y: L.hull.y + (L.hull.h - eh) / 2, w: ew, h: eh };
    const x0 = L.shelf.x + L.shelf.w + 26;
    const x1 = L.engine.x - 12;
    const cw = (x1 - x0) / stage.cols;
    const y0 = L.hull.y + 18;
    const ch = (L.hull.h - 30) / stage.rows;
    const mw = Math.min(cw - 14, (ch - 34) * (120 / 84), 150);
    L.slots = stage.slots.map((q) => ({ x: x0 + (q.x + 0.5) * cw, y: y0 + (q.y + 0.5) * ch, w: mw, h: mw * 0.7 + 26 }));
    L.cell = { cw, ch };
    L.pool = { x: VW / 2 - 212, y: hb - 9, w: 424, h: 42 };
    L.card = { w: 100, h: 140 };
    L.hand = { x0: 128, x1: VW - 252, y: VH - 146 };
    L.deck = { x: 22, y: VH - 136, w: 84, h: 118 };
    L.removed = { x: 22, y: VH - 178, w: 84, h: 32 };
    L.used = { x: VW - 226, y: VH - 136, w: 84, h: 56 };
    L.discard = { x: VW - 226, y: VH - 74, w: 84, h: 56 };
    L.undo = { x: VW - 226, y: VH - 178, w: 84, h: 32 };
    L.lever = { x: VW - 126, y: VH - 180, w: 112, h: 166 };
    L.otter = { x: 40, y: 0, w: 82, h: 79 };
    L.bubble = { x: 132, y: 7, w: Math.min(500, VW * 0.41), h: 62 };
    L.sun = { x0: L.bubble.x + L.bubble.w + 40, x1: VW - 252, y0: 60, y1: 24 };
    L.left = { x: VW - 234, y: 6 };
    const cx = L.bubble.x + L.bubble.w + 12;
    const step = Math.min(38, (VW - 244 - cx) / 8);
    L.crew = { x: cx, y: 76 - (step - 1) * (62 / 60), w: step - 1, h: (step - 1) * (62 / 60), step };
    L.menu = { x: VW - 148, y: 12, size: 40 };
  } else {
    L.hull = { x: 4, y: 104, w: VW - 8, h: VH - 104 - 226 };
    const hb = L.hull.y + L.hull.h;
    L.engine = { x: 18, y: hb - 116, w: VW - 36, h: (VW - 36) * (104 / 340) };
    const y0 = L.hull.y + 14;
    const chh = (L.engine.y - 6 - y0) / stage.cols;
    const cw = (L.hull.w - 24) / stage.rows;
    const mw = Math.min(cw - 10, (chh - 32) * (120 / 84), 130);
    L.slots = stage.slots.map((q) => ({ x: L.hull.x + 12 + (q.y + 0.5) * cw, y: y0 + (q.x + 0.5) * chh, w: mw, h: mw * 0.7 + 24 }));
    L.cell = { cw, ch: chh };
    L.shelf = { x: 10, y: 0, w: VW - 20, cols: 3, rows: Math.ceil(n / 3), ph: 84, drawer: true };
    L.pool = { x: 20, y: hb - 6, w: VW - 40, h: 38 };
    L.card = { w: 82, h: 116 };
    L.hand = { x0: 6, x1: VW - 6, y: VH - 184 };
    L.deck = { x: 4, y: VH - 60, w: 48, h: 54, flat: true };
    L.discard = { x: 55, y: VH - 60, w: 48, h: 54 };
    L.used = { x: 106, y: VH - 60, w: 48, h: 54 };
    L.removed = { x: 157, y: VH - 60, w: 42, h: 54, flat: true };
    L.shelfBtn = { x: 202, y: VH - 60, w: 58, h: 54 };
    L.undo = { x: 263, y: VH - 60, w: 38, h: 54 };
    L.lever = { x: 304, y: VH - 60, w: 67, h: 54, flat: true };
    L.otter = { x: 2, y: 8, w: 52, h: 50 };
    L.bubble = { x: 58, y: 6, w: VW - 64, h: 58 };
    L.sun = { x0: 24, x1: VW - 188, y0: 92, y1: 78 };
    L.left = { x: VW - 172, y: 74 };
    L.menu = { x: VW - 126, y: 68, size: 34 };
  }
  L.pipes = stage.slots.map((q, i) => pipe(L, L.slots[i], q.to === 'E' ? null : L.slots[q.to]));
  return L;
}

// 台の中心から次の台（または主機関）の中心までの折れ線。並びの向きへ進み、すき間で上下に曲がる
function pipe(L, a, b) {
  if (!L.portrait) {
    const ya = a.y - 8;
    const end = b ? { x: b.x, y: b.y - 8 } : { x: L.engine.x + 14, y: a.y - 8 };
    const mid = b ? b.x - L.cell.cw / 2 : 0;
    return Math.abs(ya - end.y) < 1 || !b ? [[a.x, ya], [end.x, ya]] : [[a.x, ya], [mid, ya], [mid, end.y], [end.x, end.y]];
  }
  const end = b ?? { x: a.x, y: L.engine.y + 12 };
  const mid = end.y - L.cell.ch / 2 + 2;
  return Math.abs(a.x - end.x) < 1 ? [[a.x, a.y], [end.x, end.y]] : [[a.x, a.y], [a.x, mid], [end.x, mid], [end.x, end.y]];
}

// 角を丸めた線
export function roundPath(pts, r = 14) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1];
    const [x, y] = pts[i];
    const [nx, ny] = pts[i + 1];
    const la = Math.hypot(x - px, y - py);
    const lb = Math.hypot(nx - x, ny - y);
    const q = Math.min(r, la / 2, lb / 2);
    d += `L${x - ((x - px) / la) * q} ${y - ((y - py) / la) * q}Q${x} ${y} ${x + ((nx - x) / lb) * q} ${y + ((ny - y) / lb) * q}`;
  }
  const e = pts.at(-1);
  return `${d}L${e[0]} ${e[1]}`;
}

// 折れ線の上の点（t は 0〜1）
export function along(pts, t) {
  const seg = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); total += l; }
  let d = Math.max(0, Math.min(1, t)) * total;
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) { const q = seg[i] ? d / seg[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * q, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * q]; }
    d -= seg[i];
  }
  return pts.at(-1);
}
export const lengthOf = (pts) => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
