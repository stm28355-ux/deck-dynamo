// 船・機関長・島・主機関の絵。船体は画面の大きさに合わせて描く（layout.js の値を受ける）。
import { INK, icon } from './icons.js';
const S = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const T = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const f1 = (n) => Math.round(n * 10) / 10;

// ---- 船の断面（遊ぶ画面の背景） ----
export function hullSvg(L) {
  const { x, y, w, h } = L.hull;
  const r = x + w;
  const b = y + h;
  const p = L.portrait;
  const inner = { x: x + 10, y: y + 12, w: w - 20, h: h - 24 };
  let out = '';
  // 外の船体：船尾（左）は四角く立ち、船首（右）はせり上がる
  const body = p
    ? `M${x} ${y} H${r} V${b - 26} Q${r} ${b} ${r - 26} ${b} H${x + 26} Q${x} ${b} ${x} ${b - 26}Z`
    : `M${x - 6} ${y - 16} L${x + 40} ${y} H${r - 60} L${r + 14} ${y - 20} Q${r + 8} ${y + h * 0.5} ${r - 34} ${b - 14} Q${r - 60} ${b + 6} ${r - 110} ${b + 6} H${x + 70} Q${x + 14} ${b + 4} ${x + 6} ${b - 40}Z`;
  out += `<path d="${body}" fill="#f7ecd4" ${S}/>`;
  if (!p) out += `<path d="M${x + 14} ${b - 22} Q${x + 24} ${b - 1} ${x + 72} ${b - 1} H${r - 110} Q${r - 66} ${b - 1} ${r - 42} ${b - 18}" fill="none" stroke="#2f9a91" stroke-width="9"/>`;
  // 中：板張りの壁（遊びの情報と混ざらないよう、濃さの差を小さく）
  out += `<clipPath id="room"><rect x="${inner.x}" y="${inner.y}" width="${inner.w}" height="${inner.h}" rx="16"/></clipPath>`;
  out += `<g clip-path="url(#room)"><rect x="${inner.x}" y="${inner.y}" width="${inner.w}" height="${inner.h}" fill="#e8c897"/>`;
  for (let yy = inner.y; yy < inner.y + inner.h; yy += 26) out += `<path d="M${inner.x} ${f1(yy)}H${inner.x + inner.w}" stroke="#dcb780" stroke-width="2"/>`;
  for (let i = 0, xx = inner.x + 40; xx < inner.x + inner.w; xx += 62, i++) out += `<path d="M${f1(xx)} ${f1(inner.y + (i % 2 ? 26 : 0))}v26M${f1(xx + 21)} ${f1(inner.y + 104 + (i % 2 ? 26 : 0))}v26M${f1(xx + 9)} ${f1(inner.y + 208 + (i % 3 ? 26 : 0))}v26" stroke="#dcb780" stroke-width="2"/>`;
  // 上から落ちる影
  out += `<rect x="${inner.x}" y="${inner.y}" width="${inner.w}" height="16" fill="${INK}" opacity=".16"/>`;
  out += '</g>';
  out += `<rect x="${inner.x}" y="${inner.y}" width="${inner.w}" height="${inner.h}" rx="16" fill="none" stroke="${INK}" stroke-width="3"/>`;
  // 船尾の荷室の仕切り
  if (!p) {
    const sx = L.shelf.x + L.shelf.w + 10;
    out += `<path d="M${sx} ${inner.y}v${inner.h}" stroke="${INK}" stroke-width="13"/><path d="M${sx} ${inner.y}v${inner.h}" stroke="#b9824c" stroke-width="7"/>`;
    for (let i = 0; i < L.shelf.rows; i++) {
      const yy = L.shelf.y + (i + 1) * L.shelf.ph - 2;
      out += `<path d="M${inner.x} ${yy}H${sx - 6}" stroke="${INK}" stroke-width="9"/><path d="M${inner.x} ${yy}H${sx - 6}" stroke="#c98b52" stroke-width="4.5"/>`;
    }
    // 梁の灯り
    for (const k of [0.16, 0.5, 0.84]) {
      const lx = sx + (L.engine.x - sx) * k;
      out += `<path d="M${lx} ${inner.y}v6" stroke="${INK}" stroke-width="3"/><path class="lamp" d="M${lx - 7} ${inner.y + 6}h14l3 8h-20z" fill="#ffe9a0" ${T}/>`;
    }
  }
  // 鋲
  const n = Math.floor(w / 46);
  for (let i = 1; i < n; i++) out += `<circle cx="${f1(x + 16 + (i * (w - 32)) / n)}" cy="${y + 6}" r="1.9" fill="${INK}" opacity=".45"/>`;
  if (!p) for (let i = 2; i < n - 1; i++) out += `<circle cx="${f1(x + 16 + (i * (w - 32)) / n)}" cy="${b - 9}" r="1.9" fill="${INK}" opacity=".35"/>`;
  // 甲板の手すりと、気のうを吊る綱
  if (!p) {
    let rail = '';
    for (let xx = x + 60; xx < r - 90; xx += 34) rail += `M${xx} ${y}v-15`;
    out = `<path d="M${x + 90} ${y - 12} L${x + w * 0.3} -20M${x + w * 0.36} ${y - 12} L${x + w * 0.42} -20M${r - 200} ${y - 12} L${r - 260} -20M${r - 60} ${y - 8} L${r - 190} -20" stroke="${INK}" stroke-width="2.6" fill="none" opacity=".75"/>${out}<path d="${rail}" ${T} fill="none"/><path d="M${x + 46} ${y - 15}H${r - 86}" stroke="${INK}" stroke-width="6.5" stroke-linecap="round"/><path d="M${x + 46} ${y - 15}H${r - 86}" stroke="#c98b52" stroke-width="3" stroke-linecap="round"/>`;
  }
  return `<svg class="hull" viewBox="0 0 ${L.VW} ${L.VH}" preserveAspectRatio="none">${out}</svg>`;
}

export const propeller = `<svg viewBox="0 0 60 200" class="prop"><path d="M0 88h30v24H0z" fill="#5a6473" ${S}/><g class="prop-blades"><path d="M34 100C24 70 26 26 38 6c12 20 14 64 4 94z" fill="#d9483b" ${S}/><path d="M34 100c-10 30-8 74 4 94 12-20 14-64 4-94z" fill="#d9483b" ${S}/><path d="M33 26h11M33 174h11" stroke="#fff3da" stroke-width="5"/></g><path d="M28 84c18 0 26 8 26 16s-8 16-26 16z" fill="#e2b04a" ${S}/></svg>`;

// ---- 主機関 ----
// 開いている道の計器だけを並べる。動く所（針・水位・歯車の穴）は id ではなく data-* で main が書き換える
export function engineSvg(goals, L) {
  const p = L.portrait;
  const W = p ? 340 : 224;
  const H = p ? 104 : 340;
  const has = { mass: !!goals.mass, trio: !!goals.trio, gears: !!goals.gears };
  const only = has.mass && !has.trio && !has.gears;
  let g = `<rect x="4" y="${p ? 4 : 14}" width="${W - 8}" height="${H - (p ? 8 : 26)}" rx="${p ? 20 : 30}" fill="#3f6f8a" ${S}/>`;
  g += p ? '<path d="M20 12h300" stroke="#76a7c0" stroke-width="5" stroke-linecap="round"/>' : `<path d="M20 44v${H - 90}" stroke="#76a7c0" stroke-width="7" stroke-linecap="round"/><path d="M4 ${H - 52}h${W - 8}M4 ${H - 40}h${W - 8}" ${T}/><rect x="4" y="${H - 52}" width="${W - 8}" height="12" fill="#e2b04a" ${T}/><rect x="60" y="2" width="${W - 120}" height="14" rx="3" fill="#e2b04a" ${S}/><path d="M24 ${H - 14}h36v12H24zM${W - 60} ${H - 14}h36v12h-36z" fill="#4b3b42" ${S}/>`;
  const dial = p ? { x: 56, y: 52, r: 41 } : only ? { x: 112, y: 146, r: 82 } : { x: 112, y: 88, r: 62 };
  if (has.mass) {
    const { x, y, r } = dial;
    const R = r - 11;
    const len = Math.PI * 1.5 * R;
    const a = (deg, rr) => [f1(x + Math.cos((deg * Math.PI) / 180) * rr), f1(y + Math.sin((deg * Math.PI) / 180) * rr)];
    const [x1, y1] = a(135, R);
    const [x2, y2] = a(45, R);
    const arc = `M${x1} ${y1}A${R} ${R} 0 1 1 ${x2} ${y2}`;
    let ticks = '';
    for (let i = 0; i <= 6; i++) { const [a1, b1] = a(135 + i * 45, R - 9); const [a2, b2] = a(135 + i * 45, R - 14); ticks += `M${a1} ${b1}L${a2} ${b2}`; }
    g += `<circle cx="${x}" cy="${y}" r="${r}" fill="#e2b04a" ${S}/><circle cx="${x}" cy="${y}" r="${r - 5}" fill="#fffaf0" ${T}/>
      <path d="${arc}" fill="none" stroke="#e6d9c0" stroke-width="9"/><path data-arc d="${arc}" fill="none" stroke="#f2602c" stroke-width="9" stroke-dasharray="${f1(len)}" stroke-dashoffset="${f1(len)}" data-len="${f1(len)}"/>
      <path d="${ticks}" ${T} opacity=".6"/>
      <g data-needle style="transform-origin:${x}px ${y}px"><path d="M${x} ${y - 4}L${x + R - 14} ${y}L${x} ${y + 4}z" fill="${INK}"/></g><circle cx="${x}" cy="${y}" r="${p ? 3.5 : 5}" fill="#e2b04a" ${T}/>
      <g transform="translate(${x - (p ? r + 6 : 11)} ${p ? y - r - 4 : y + r * 0.72}) scale(${p ? 0.8 : 0.92})"><use href="#i-f" width="24" height="24"/></g>
      <text class="big" x="${x}" y="${y + r * (p ? 0.5 : 0.42)}" text-anchor="middle" font-size="${p ? 17 : only ? 34 : 27}" data-mass>0</text><text x="${x}" y="${y + r * (p ? 0.82 : 0.66)}" text-anchor="middle" font-size="${p ? 11 : 14}" data-mass-need>/${goals.mass}</text>`;
  }
  if (has.trio) {
    const tw = p ? 28 : 40;
    const th = p ? 46 : 58;
    const tx = p ? 112 : 34;
    const ty = p ? 14 : 168;
    const gap = p ? 41 : 58;
    ['f', 's', 't'].forEach((c, i) => {
      const x = tx + i * gap;
      const col = { f: '#f2602c', s: '#4fb6d6', t: '#f4c216' }[c];
      g += `<g><rect x="${x}" y="${ty}" width="${tw}" height="${th}" rx="7" fill="#1f3a4a" ${T}/><rect data-tube="${c}" data-h="${th - 6}" data-y="${ty + th - 3}" x="${x + 3}" y="${ty + th - 3}" width="${tw - 6}" height="0" rx="4" fill="${col}"/>
        <g transform="translate(${x + tw / 2 - (p ? 9 : 11)} ${ty + (p ? 4 : 6)}) scale(${p ? 0.75 : 0.92})"><use href="#i-${c}" width="24" height="24"/></g>
        <text class="on" x="${x + tw / 2}" y="${ty + th + (p ? 17 : 18)}" text-anchor="middle" font-size="${p ? 11.5 : 15}" data-trio="${c}">0</text></g>`;
    });
    g += `<path d="M${tx + tw} ${ty + 10}h${gap - tw}M${tx + tw + gap} ${ty + 10}h${gap - tw}" stroke="#e2b04a" stroke-width="5"/>`;
  }
  if (has.gears) {
    const n = goals.gears;
    const y0 = p ? 30 : 270;
    const x0 = p ? 252 : 112 - ((n - 1) * 29) / 2;
    for (let i = 0; i < n; i++) {
      const x = p ? x0 + (i % 3) * 30 : x0 + i * 29;
      const y = p ? y0 + Math.floor(i / 3) * 36 : y0;
      g += `<circle cx="${x}" cy="${y}" r="13" fill="#1f3a4a" ${T}/><g data-socket="${i}" transform="translate(${x - 14} ${y - 14})" opacity="0"><use href="#i-gear" width="28" height="28"/></g><path d="M${x - 5} ${y}h10M${x} ${y - 5}v10" stroke="#76a7c0" stroke-width="2" data-hole="${i}"/>`;
    }
  }
  if (only && !p) g += `<path d="M44 246h136v26H44z" fill="#1f3a4a" ${T}/><g class="glowrow">${[0, 1, 2, 3].map((i) => `<circle cx="${64 + i * 32}" cy="259" r="7" fill="#e2b04a" ${T}/>`).join('')}</g>`;
  return `<svg viewBox="0 0 ${W} ${H}" class="engine-art">${g}</svg>`;
}

// ---- 機関長（カワウソ） ----
export const otter = `<svg viewBox="0 0 96 92" class="otter"><g class="o-body">
  <path d="M20 92c0-22 10-34 28-34s28 12 28 34z" fill="#3f8f88" ${S}/><path d="M34 62h28v30H34z" fill="#f7ecd4" ${T}/><path d="M34 60v32M62 60v32" stroke="${INK}" stroke-width="2"/><circle cx="34" cy="74" r="2.600" fill="#e2b04a" ${T}/><circle cx="62" cy="74" r="2.600" fill="#e2b04a" ${T}/>
  <circle cx="20" cy="26" r="7" fill="#9a6538" ${S}/><circle cx="76" cy="26" r="7" fill="#9a6538" ${S}/><circle cx="20" cy="26" r="3" fill="#e9b68a"/><circle cx="76" cy="26" r="3" fill="#e9b68a"/>
  <path d="M14 38C14 18 28 8 48 8s34 10 34 30-14 27-34 27S14 58 14 38z" fill="#b07a48" ${S}/>
  <path d="M26 48c0-9 9-12 22-12s22 3 22 12-9 15-22 15-22-6-22-15z" fill="#fbeedb"/>
  <g class="o-eyes"><circle cx="32" cy="36" r="4.600" fill="${INK}"/><circle cx="64" cy="36" r="4.600" fill="${INK}"/><circle cx="33.600" cy="34.300" r="1.600" fill="#fff"/><circle cx="65.600" cy="34.300" r="1.600" fill="#fff"/></g>
  <ellipse cx="25" cy="45" rx="4.500" ry="2.600" fill="#f2907a" opacity=".7"/><ellipse cx="71" cy="45" rx="4.500" ry="2.600" fill="#f2907a" opacity=".7"/>
  <path d="M43 41h10l-5 6z" fill="${INK}" ${T}/><path d="M48 47v3M40 50c2 4 7 4 8 0 1 4 6 4 8 0" fill="none" ${T}/>
  <path d="M27 46 12 43M27 50l-14 3M69 46l15-3M69 50l14 3" stroke="${INK}" stroke-width="1.300"/>
  <path d="M16 24C22 6 36 2 48 2s26 4 32 22c-18-7-46-7-64 0z" fill="#d9483b" ${S}/><path d="M14 25c20-8 48-8 68 0" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M14 25c20-8 48-8 68 0" stroke="#e2b04a" stroke-width="3" stroke-linecap="round"/>
  <circle cx="37" cy="15" r="7.500" fill="#cfeef8" ${S}/><circle cx="59" cy="15" r="7.500" fill="#cfeef8" ${S}/><path d="M34 13l4-3M56 13l4-3" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/>
</g><g class="o-arm"><path d="M74 78c8-2 10-10 9-16" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M74 78c8-2 10-10 9-16" fill="none" stroke="#b07a48" stroke-width="8" stroke-linecap="round"/><path d="M80 62l4-24" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M80 62l4-24" stroke="#c3ccd6" stroke-width="3.600" stroke-linecap="round"/><path d="M78 40c-3-7 1-12 5-12l1 6 5 1 2-6c4 3 4 10-1 13z" fill="#c3ccd6" ${T}/></g></svg>`;

// ---- 船の外から（航路図） ----
export const shipOutside = `<svg viewBox="0 0 330 270" class="ship-out">
  <path d="M30 86C30 38 86 10 160 10s136 28 136 76-62 74-136 74S30 134 30 86z" fill="#fff6e0" ${S}/>
  <path d="M94 24c-26 34-26 92 0 126 18 6 40 10 66 10-34-44-34-106 0-150-26 0-48 6-66 14z" fill="#2f9a91" ${T}/><path d="M228 24c26 34 26 92 0 126 26-8 48-20 60-38-1-34-1-34 0-50-12-18-34-30-60-38z" fill="#2f9a91" ${T}/>
  <path d="M30 86C30 38 86 10 160 10s136 28 136 76-62 74-136 74S30 134 30 86z" fill="none" ${S}/><path d="M60 52c16-18 42-28 70-31" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/>
  <path d="M26 86 4 62v50zM44 118 16 140l40-4z" fill="#d9483b" ${S}/>
  <path d="M84 150 96 204M132 158l4 46M190 158l-2 46M240 150l-8 50" stroke="${INK}" stroke-width="2.600"/>
  <path d="M62 188l34 14h140l40-18c-2 34-20 66-58 66H122c-38 0-58-24-60-62z" fill="#c98b52" ${S}/><path d="M70 214h196M80 232h176" stroke="${INK}" stroke-opacity=".35" stroke-width="2.200"/><path d="M62 188l34 14h140l40-18" fill="none" stroke="#f7ecd4" stroke-width="5"/><path d="M62 188l34 14h140l40-18" fill="none" ${T} transform="translate(0 4)"/>
  ${[118, 152, 186, 220].map((x) => `<circle cx="${x}" cy="223" r="9.500" fill="#ffe9a0" ${S}/><path d="M${x - 5} 219l5-3" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>`).join('')}
  <g transform="translate(118 164) scale(.42)">${otter.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>
  <g transform="translate(270 178) scale(.62 .42)"><g class="prop-blades" style="transform-origin:38px 100px"><path d="M34 100C24 70 26 26 38 6c12 20 14 64 4 94z" fill="#d9483b" ${S}/><path d="M34 100c-10 30-8 74 4 94 12-20 14-64 4-94z" fill="#d9483b" ${S}/></g><path d="M6 88h26v24H6z" fill="#5a6473" ${S}/><circle cx="38" cy="100" r="11" fill="#e2b04a" ${S}/></g>
</svg>`;

// ---- 島（航路図で押す所） ----
const rock = (fill = '#9a7a5e') => `<path d="M14 92c8 28 34 38 42 62 6-14 14-10 22-28 8 10 16-4 24-12 14-4 26-12 30-22z" fill="${fill}" ${S}/><path d="M40 104c4 10 10 14 14 24M84 102c-2 8-6 14-10 18M104 98l-6 8" ${T} fill="none" opacity=".4"/>`;
const grass = '<path d="M8 90c0-12 24-18 66-18s66 6 66 18c0 9-24 13-66 13S8 99 8 90z" fill="#7fc46b" stroke="#3b2a30" stroke-width="3"/><path d="M20 88c8-6 28-9 48-9" stroke="#b4e08a" stroke-width="5" stroke-linecap="round" fill="none"/>';
export const ISLAND = {
  calm: `<svg viewBox="0 0 150 160">${rock()}${grass}
    <path d="M36 82 42 38h18l6 44z" fill="#fff6e0" ${S}/><path d="M38 40c2-12 24-12 26 0z" fill="#d9483b" ${S}/><path d="M47 82V68h8v14z" fill="#5a3a30" ${T}/><g transform="translate(51 44)"><g class="a-turn">${[0, 90, 180, 270].map((a) => `<path d="M-2 0-7-32H5L2 0z" fill="#cfeef8" ${T} transform="rotate(${a})"/>`).join('')}</g><circle r="4" fill="#e2b04a" ${T}/></g>
    <path d="M92 82V66h26v16z" fill="#f4c989" ${S}/><path d="M88 66l17-13 17 13z" fill="#2f9a91" ${S}/><path d="M118 88h30M124 88v12M140 88v12" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cx="82" cy="78" r="8" fill="#4f9c50" ${T}/></svg>`,
  rift: `<svg viewBox="0 0 150 160">${rock('#8d8aa8')}<path d="M8 90c0-12 24-18 66-18s66 6 66 18c0 9-24 13-66 13S8 99 8 90z" fill="#9fd0b4" ${S}/>
    <path d="M24 86 34 22l16-10 8 26-4 48z" fill="#a9a5c4" ${S}/><path d="M34 22l6 24-4 40" ${T} fill="none" opacity=".4"/><path d="M92 86l-2-52 14-18 14 14 6 56z" fill="#a9a5c4" ${S}/><path d="M104 16l2 34 6 36" ${T} fill="none" opacity=".4"/>
    <path d="M52 50c12 12 26 12 40 0" fill="none" stroke="${INK}" stroke-width="3"/><path d="M52 58c12 12 26 12 40 0M58 54v9M66 58v10M76 59v9M84 55v8" ${T} fill="none"/><path d="M34 22c-4 0-8 3-10 6M104 16l12-6v10z" fill="#f2602c" ${T}/>
    <path d="M60 84a7 7 0 0 1 2-13 9 9 0 0 1 17-2 8 8 0 0 1 5 15z" fill="#fff" ${T}/></svg>`,
  dusk: `<svg viewBox="0 0 150 160">${rock('#8a5f58')}<path d="M8 90c0-12 24-18 66-18s66 6 66 18c0 9-24 13-66 13S8 99 8 90z" fill="#d8a05a" ${S}/>
    <path d="M26 86V30h22v56zM100 86V30h22v56z" fill="#e8b98a" ${S}/><path d="M20 30c0-28 108-28 108 0v8H20z" fill="#c9743c" ${S}/><path d="M22 18h8v10h-8zM40 9h8v10h-8zM70 4h8v10h-8zM100 9h8v10h-8zM118 18h8v10h-8z" fill="#c9743c" ${T}/>
    <path d="M48 86V60c0-14 10-22 26-22s26 8 26 22v26" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="74" cy="66" r="13" fill="#ff8a3a" ${T}/><path d="M61 74h26M58 81h32" stroke="${INK}" stroke-width="2.400" stroke-linecap="round"/><path d="M34 44h6v10h-6zM108 44h6v10h-6z" fill="#ffe9a0" ${T}/></svg>`,
};

// 太陽（空の道を渡る。残りの手番）
export const sunIcon = `<svg viewBox="0 0 48 48" class="sun-ic"><g class="a-turn">${Array.from({ length: 8 }, (_, i) => `<path d="M24 2l4 8h-8z" fill="#ffb52e" ${T} transform="rotate(${i * 45} 24 24)"/>`).join('')}</g><circle cx="24" cy="24" r="12.500" fill="#ffd84a" ${S}/></svg>`;
export { icon };
