// 遊ぶ画面：船の断面。描く（build・paint）・押す（do）・起きたことを順に見せる（show）。
// 決まりの state（s）は押した瞬間に進み、画面は ev の列を追いかける。追いかけている間に押すと、残りをすぐ見せ終えて次の手に進む。
import { CARDS, COLORS, MACHINES, POWER, specOf } from '../core/content.js';
import * as G from '../core/game.js';
import { stageOf } from '../core/stages.js';
import { affordable, gearSlots, nextTask, readySlots } from '../core/task.js';
import { machineArt } from './art-machines.js';
import { cardArt } from './art-cards.js';
import { engineSvg, hullSvg, otter, propeller, sunIcon } from './art-ship.js';
import { CREW } from './art-crew.js';
import { icon, pips } from './icons.js';
import { layout, lengthOf, roundPath } from './layout.js';
import { cardLines, cardMarks, gearLine, goalLines, machineLines, machineOut, powers, preview, previewLine, pw } from './info.js';
import { play } from './audio.js';
import { onDrag } from './pointer.js';
import { note } from './playlog.js';

const rem = (n) => `${n / 10}rem`;
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const pos = (e, b) => { e.style.left = rem(b.x); e.style.top = rem(b.y); if (b.w) e.style.width = rem(b.w); if (b.h) e.style.height = rem(b.h); return e; };

// 印が札の幅に入るように、多い時だけ字を縮める（印 1.3 字・小さい矢 .6 字・数 .6 字と数えて、4.4 字ぶんに収める）
function fitMarks(html) {
  const sm = html.split('class="ic sm"').length - 1;
  const ic = html.split('<svg').length - 1 - sm;
  const tri = html.includes('class="tri"') ? 0.8 : 0;
  const chars = [...html.replace(/<[^>]*>/g, '')].reduce((a, c) => a + (/[0-9×]/.test(c) ? 0.6 : 1), 0);
  const w = ic * 1.3 + sm * 0.6 + chars - tri;
  return `<span class="c-marks"><span style="--fit:${Math.min(1, 4.4 / w).toFixed(2)}">${html}</span></span>`;
}
export const cardFace = (k) => `<span class="c-art">${cardArt(k)}</span>${fitMarks(cardMarks(k))}<span class="c-name">${CARDS[k].build ? MACHINES[CARDS[k].build].name : CARDS[k].name}</span>`;
export const cardClass = (k) => { const c = CARDS[k]; const g = c.give ?? {}; const cs = COLORS.filter((x) => g[x]); return `k-${c.kind} ${c.kind === 'power' ? (cs.length > 1 ? 'c-all' : `c-${cs[0]}`) : ''}`; };

export function makePlay({ root, fx, sky, onEnd, onAct, onPile, menu, crewOf = () => [] }) {
  let s = null;
  let L = null;
  let st = null;
  let ui = {};
  let cards = new Map(); // uid → 要素
  let armed = null; // えらんだ札（台や主機関を選ぶのを待つ）
  let undo = [];
  let queue = [];
  let seq = 0;
  let fastTo = 0;
  let pumping = false;
  let wakeUp = null;
  let hover = null;
  let chainN = 0;
  let batchN = 0;
  let closeUp = 0;

  // ---- 骨組み（航路と画面の大きさが変わった時だけ作る） ----
  function build() {
    st = stageOf(s.stage);
    L = layout(st);
    root.className = `play ${L.portrait ? 'tall' : 'wide'} ${!L.portrait && L.VW < 1130 ? 'narrow' : ''}`;
    root.innerHTML = '';
    cards = new Map();
    ui = {};
    const add = (html, box) => { const e = el(html); if (box) pos(e, box); root.append(e); return e; };
    // 太陽の道
    const { x0, x1, y0, y1 } = L.sun;
    const mx = (x0 + x1) / 2;
    const cy = 2 * y1 - y0; // 山なりの線の、真ん中の高さが y1 になる点
    const at = (t) => [(1 - t) ** 2 * x0 + 2 * t * (1 - t) * mx + t * t * x1, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y0];
    ui.sunAt = at;
    const ticks = Array.from({ length: st.turns + 1 }, (_, i) => { const [x, y] = at(i / st.turns); return `<circle cx="${x}" cy="${y}" r="${i === st.turns ? 5 : 3}" class="${i === st.turns ? 'dusk' : ''}"/>`; }).join('');
    add(`<svg class="suntrack" viewBox="0 0 ${L.VW} ${L.VH}"><path d="M${x0} ${y0}Q${mx} ${cy} ${x1} ${y0}"/>${ticks}</svg>`);
    ui.sun = add(`<div class="sun">${sunIcon}</div>`);
    ui.left = add('<div class="left"></div>', L.left);
    ui.otter = add(`<div class="otterbox">${otter}</div>`, L.otter);
    if (L.crew) for (const [i, id] of crewOf().entries()) { const e = add(`<div class="mate">${CREW[id].art}</div>`, { x: L.crew.x + i * L.crew.step, y: L.crew.y, w: L.crew.w, h: L.crew.h }); e.style.setProperty('--d', `${-i * 0.37}s`); }
    root.append(el(hullSvg(L)));
    // 管
    const pipes = L.pipes.map((p) => roundPath(p));
    const marks = L.pipes.map((p) => { let out = ''; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 40) continue; const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI; for (const q of len > 150 ? [0.5] : [0.5]) out += `<path d="M-4-4.500 2.500 0-4 4.500" transform="translate(${a[0] + (b[0] - a[0]) * q} ${a[1] + (b[1] - a[1]) * q}) rotate(${ang})"/>`; } return out; });
    add(`<svg class="pipes" viewBox="0 0 ${L.VW} ${L.VH}"><g class="p0">${pipes.map((d) => `<path d="${d}"/>`).join('')}</g><g class="p1">${pipes.map((d) => `<path d="${d}"/>`).join('')}</g><g class="p2">${pipes.map((d) => `<path d="${d}"/>`).join('')}</g><g class="pm">${marks.join('')}</g><g class="hot">${pipes.map((d, i) => `<path d="${d}" data-pipe="${i}"/>`).join('')}</g></svg>`);
    // 台
    ui.slots = L.slots.map((q, i) => add(`<button class="slot" data-act="slot:${i}"></button>`, { x: q.x - q.w / 2, y: q.y - q.h / 2, w: q.w, h: q.h }));
    ui.slotM = L.slots.map(() => undefined);
    // 主機関とプロペラ
    if (!L.portrait) ui.prop = add(`<div class="propbox">${propeller}</div>`, { x: L.hull.x + L.hull.w - 6, y: L.hull.y + L.hull.h / 2 - 104, w: 62, h: 208 });
    ui.engine = add(`<button class="engine" data-act="pour:E" aria-label="主機関">${engineSvg(st.goals, L)}</button>`, L.engine);
    // 荷棚
    const crates = Object.keys(st.shelf);
    if (L.portrait) {
      ui.drawer = add(`<div class="drawer" hidden><p>荷棚</p></div>`);
      ui.shelfBtn = add(`<button class="shelfbtn" data-act="shelf">${icon('card')}<span>荷棚</span></button>`, L.shelfBtn);
    }
    ui.crates = {};
    crates.forEach((k, i) => {
      const cw = L.shelf.w / L.shelf.cols;
      const box = { x: L.shelf.x + (i % L.shelf.cols) * cw + 3, y: L.shelf.y + Math.floor(i / L.shelf.cols) * L.shelf.ph + 1, w: cw - 6, h: L.shelf.ph - 7 };
      const cost = COLORS.filter((c) => CARDS[k].cost[c]).map((c) => icon(c).repeat(CARDS[k].cost[c])).join('');
      const e = el(`<button class="crate ${cardClass(k)}" data-act="buy:${k}"><span class="cr-art">${cardArt(k)}</span><span class="cr-marks">${CARDS[k].build ? machineOut(CARDS[k].build) : cardMarks(k)}</span><span class="cr-cost">${cost}</span><span class="cr-n"></span></button>`);
      if (L.portrait) { ui.drawer.append(e); } else { pos(e, box); root.append(e); }
      ui.crates[k] = e;
    });
    // 力だめ
    ui.pool = add('<div class="pool"></div>', L.pool);
    ui.bottle = {};
    for (const c of COLORS) { ui.bottle[c] = el(`<div class="bottle b-${c}" data-ui="${POWER[c].name}"><i class="fill"></i><span class="b-icons"></span><b>0</b></div>`); ui.pool.append(ui.bottle[c]); }
    ui.twice = el(`<div class="twice" hidden>${icon('twice')}<b>×2</b></div>`);
    ui.pool.append(ui.twice);
    // 山・捨て札・抜いた札・戻す・レバー
    const flat = L.deck.flat ? 'flat' : '';
    ui.deck = add(`<button class="pile deck ${flat}" data-act="pile:deck"><i></i><b>0</b><span>山札</span><em class="refill"></em></button>`, L.deck);
    ui.used = add('<button class="pile used flat" data-act="pile:used"><i></i><b>0</b><span>使った札</span></button>', L.used);
    ui.discard = add('<button class="pile disc flat" data-act="pile:discard"><i></i><u class="top"></u><b>0</b><span>捨て札</span></button>', L.discard);
    ui.removed = add(`<button class="chip ${flat}" data-act="pile:removed">${icon('scrap')}<b>0</b></button>`, L.removed);
    ui.undo = add(`<button class="chip undo ${flat}" data-act="undo" aria-label="1つ戻す">${icon('undo')}</button>`, L.undo);
    ui.lever = add(`<button class="lever ${flat}" data-act="end"><svg viewBox="0 0 112 130"><path d="M14 96h84v30H14z" fill="#5a6473" class="ink"/><path d="M20 100h72v6H20z" fill="#8a95a3"/><g class="l-arm"><path d="M56 104V34" class="ink" stroke-width="13"/><path d="M56 104V34" stroke="#c3ccd6" stroke-width="7"/><circle cx="56" cy="26" r="17" fill="#d9483b" class="ink"/><path d="M48 20c2-4 6-6 10-6" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></g><path d="M40 96a16 13 0 0 1 32 0z" fill="#e2b04a" class="ink"/></svg><span>次の手番</span><em class="extra" hidden></em></button>`, L.lever);
    ui.count = add(`<div class="count ${L.VW < 1130 ? 'short' : ''}"></div>`, { x: L.portrait ? L.VW / 2 - 60 : L.pool.x + L.pool.w + (L.VW < 1130 ? 4 : 12), y: L.portrait ? L.hand.y - 18 : L.pool.y + 6 });
    ui.hand = add('<div class="hand"></div>');
    ui.bubble = add('<div class="bubble"><div class="b-in"></div></div>', L.bubble);
    ui.skip = add('<button class="skip" data-act="skipburn" hidden>抜かない</button>', { x: L.VW / 2 - 60, y: L.hand.y - (L.portrait ? 40 : 46) });
    const m = add(`<div class="menu">${menu.map(([act, ic, name]) => `<button data-act="${act}" aria-label="${name}">${icon(ic)}</button>`).join('')}</div>`, L.menu);
    m.style.setProperty('--ms', rem(L.menu.size));
    paint(G.view(s), true);
    hints();
  }

  // ---- 見える物を v（その時の写し）に合わせる ----
  function paintSlot(i, x) {
    const e = ui.slots[i];
    const key = x.m ? `${x.m}${x.gear ? '+' : ''}` : null;
    if (ui.slotM[i] !== key) {
      ui.slotM[i] = key;
      e.className = `slot ${x.m ? '' : 'empty'}`;
      e.dataset.act = x.m ? `pour:${i}` : `slot:${i}`;
      e.setAttribute('aria-label', x.m ? MACHINES[x.m].name : '空いた台');
      e.innerHTML = x.m ? `${machineArt(x.m)}<span class="plate"><span class="need"></span>${icon('arrow', 'sm')}<span class="out">${machineOut(x.m, false, x.gear)}</span></span><span class="spin" hidden></span>${x.gear ? `<span class="geared">${icon('gear')}</span>` : ''}` : '<svg class="mart" viewBox="0 0 120 84"><path d="M12 60h96v14H12z" fill="#9aa5b1" class="ink"/><path d="M12 60h96v5H12z" fill="#c3ccd6"/><path d="M24 74v8M96 74v8" class="ink" stroke-width="7"/><circle cx="24" cy="68" r="3" class="ink" fill="#e2b04a"/><circle cx="96" cy="68" r="3" class="ink" fill="#e2b04a"/><path d="M34 54V16h52v38z" class="ghost"/></svg>';
    }
    if (!x.m) return;
    const m = specOf(x);
    if (m.need) {
      const [c, need] = m.need;
      const have = x.have % need;
      e.querySelector('.need').innerHTML = icon(c).repeat(have) + icon(`o${c}`).repeat(need - have);
    } else if (m.hold) {
      // 蓄圧タンク：入っている力。空なら、しまえる数
      const has = COLORS.filter((c) => x.hold[c]);
      e.classList.toggle('full', has.length > 0);
      e.querySelector('.plate').innerHTML = has.length ? `<span class="need">${has.map((c) => `${icon(c)}<b>${x.hold[c]}</b>`).join('')}</span>` : `<span class="need">${machineOut(x.m, true, x.gear)}</span>`;
    } else e.querySelector('.need').innerHTML = icon('sun');
    const sp = e.querySelector('.spin');
    sp.hidden = !x.spin;
    if (x.spin) { sp.innerHTML = `${icon('card')}${icon('arrow', 'sm')}${pw('f', x.spin)}`; e.classList.add('spinning'); } else e.classList.remove('spinning');
  }
  function paint(v, now = false) {
    v.slots.forEach((x, i) => paintSlot(i, x));
    for (const c of COLORS) {
      const b = ui.bottle[c];
      const n = v.pool[c];
      if (b.dataset.n !== String(n)) { b.dataset.n = n; b.querySelector('b').textContent = n; b.querySelector('.fill').style.width = `${Math.min(100, n * 9)}%`; b.querySelector('.b-icons').innerHTML = icon(c); b.classList.toggle('has', n > 0); if (!now) bump(b); }
    }
    ui.twice.hidden = !v.twice;
    if (v.twice) ui.twice.querySelector('b').textContent = v.twice > 1 ? `×2（${v.twice}台）` : '×2';
    // 主機関
    const sNow = { ...s, eng: v.eng, gears: v.gears };
    const g = st.goals;
    if (g.mass) {
      const need = G.needOf(sNow, 'mass');
      const r = Math.min(1, v.eng.f / need);
      const arc = ui.engine.querySelector('[data-arc]');
      arc.style.strokeDashoffset = Number(arc.dataset.len) * (1 - r);
      ui.engine.querySelector('[data-needle]').style.transform = `rotate(${135 + 270 * r}deg)`;
      ui.engine.querySelector('[data-mass]').textContent = v.eng.f;
      ui.engine.querySelector('[data-mass-need]').textContent = `/${need}`;
    }
    if (g.trio) {
      const need = G.needOf(sNow, 'trio');
      for (const c of COLORS) {
        const t = ui.engine.querySelector(`[data-tube="${c}"]`);
        const h = Number(t.dataset.h) * Math.min(1, v.eng[c] / need);
        t.setAttribute('height', h);
        t.setAttribute('y', Number(t.dataset.y) - h);
        ui.engine.querySelector(`[data-trio="${c}"]`).textContent = `${v.eng[c]}/${need}`;
      }
    }
    if (g.gears) for (let i = 0; i < g.gears; i++) { ui.engine.querySelector(`[data-socket="${i}"]`).setAttribute('opacity', i < v.gears ? 1 : 0); ui.engine.querySelector(`[data-hole="${i}"]`).style.display = i < v.gears ? 'none' : ''; }
    // 山
    ui.deck.querySelector('b').textContent = v.deck;
    ui.deck.classList.toggle('none', !v.deck);
    ui.deck.querySelector('.refill').innerHTML = v.discard ? (L.portrait ? `＋${v.discard}` : `切れたら<b>＋${v.discard}</b>`) : '';
    for (const [e, n] of [[ui.used, v.played], [ui.discard, v.discard]]) { e.querySelector('b').textContent = n; e.classList.toggle('none', !n); }
    if (ui.discard.dataset.top !== String(v.top)) { ui.discard.dataset.top = v.top; ui.discard.querySelector('.top').innerHTML = v.top ? cardArt(v.top) : ''; }
    const ex = ui.lever.querySelector('.extra');
    ex.hidden = !v.extra;
    ex.innerHTML = v.extra ? `${icon('card')}＋${v.extra}` : '';
    ui.removed.querySelector('b').textContent = v.removed;
    for (const [k, e] of Object.entries(ui.crates)) { e.querySelector('.cr-n').textContent = v.shelf[k]; e.classList.toggle('sold', !v.shelf[k]); }
    ui.count.innerHTML = v.count ? `${icon('card')}<b>${v.count}</b><span>枚出した</span>` : '';
    ui.count.classList.toggle('hot', v.count >= 10);
    // 太陽
    const t = Math.min(1, (v.over === 'lose' ? st.turns : v.turn - 1) / st.turns);
    const [x, y] = ui.sunAt(t);
    ui.sun.style.transform = `translate(${rem(x)}, ${rem(y)})`;
    const left = v.over === 'lose' ? 0 : st.turns - v.turn + 1;
    ui.left.innerHTML = `<span>日没まで</span><b>${left}</b><span>手番</span>`;
    ui.left.classList.toggle('few', left <= 2);
    sky.st.phase = v.over === 'lose' ? 1.1 : 0.05 + t * 0.95;
    sky.st.sun = { x: x * L.k, y: y * L.k };
    root.classList.toggle('dim', t > 0.7);
    syncHand(v.hand, now);
  }
  const bump = (e) => { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); };

  // ---- 手札 ----
  let from = null;
  function syncHand(hand, now) {
    const ids = new Set(hand.map((c) => c.u));
    let added = now;
    for (const [u, e] of cards) if (!ids.has(u)) { cards.delete(u); if (!e.dataset.gone) e.remove(); }
    for (const c of hand) {
      if (cards.has(c.u)) continue;
      added = true;
      const e = el(`<button class="card ${cardClass(c.k)}" data-act="card:${c.k}" data-u="${c.u}" aria-label="${CARDS[c.k].name}"><i class="hit"></i>${cardFace(c.k)}</button>`);
      e.style.width = rem(L.card.w);
      e.style.height = rem(L.card.h);
      const o = from ?? L.deck;
      if (!now) { e.style.transform = `translate(${rem(o.x)}, ${rem(o.y)}) scale(.7) rotate(-12deg)`; e.style.opacity = '.4'; }
      ui.hand.append(e);
      cards.set(c.u, e);
      dragCard(e, c);
    }
    clearTimeout(closeUp);
    if (added) { if (!now) void ui.hand.offsetWidth; placeHand(hand); return; }
    // 出しただけの時は、残りの札をすぐには動かさない（続けて押す時に、押す所が逃げる）
    closeUp = setTimeout(() => { if (s && !ui.hand.querySelector('.drag')) placeHand(s.hand.filter((c) => cards.has(c.u))); }, 520);
  }
  function placeHand(hand) {
    const n = hand.length;
    const { x0, x1, y } = L.hand;
    const w = L.card.w;
    const step = n > 1 ? Math.min(w + 5, (x1 - x0 - w) / (n - 1)) : 0;
    ui.hand.classList.toggle('packed', n > 1 && step < w * 0.78); // 重なる時は、印と名前を見えている左へ寄せる
    const all = step * (n - 1) + w;
    const start = x0 + (x1 - x0 - all) / 2;
    hand.forEach((c, i) => {
      const e = cards.get(c.u);
      const m = i - (n - 1) / 2;
      const rot = L.portrait ? 0 : Math.max(-7, Math.min(7, m * (n > 9 ? 0.7 : 1.4)));
      e.style.transform = `translate(${rem(start + i * step)}, ${rem(y + Math.min(9, m * m * (n > 9 ? 0.1 : 0.7)))}) rotate(${rot}deg)`;
      e.style.opacity = '';
      e.style.zIndex = i + 1;
    });
  }
  const centerOf = (box) => [box.x + box.w / 2, box.y + box.h / 2];
  const slotXY = (i) => [L.slots[i].x, L.slots[i].y - 10];
  const poolXY = (c) => { const i = COLORS.indexOf(c); return [L.pool.x + (L.pool.w / 3) * (i + 0.5), L.pool.y + L.pool.h / 2]; };
  const engXY = () => centerOf(L.engine);

  // 札が飛んで消える
  function flyOut(u, [x, y], { scale = 0.3, ms = 260, cls = '' } = {}) {
    const e = cards.get(u);
    if (!e) return;
    cards.delete(u);
    e.dataset.gone = '1';
    e.classList.add('gone');
    if (cls) e.classList.add(cls);
    e.style.zIndex = 60;
    e.style.transitionDuration = `${ms}ms`;
    e.style.transform = `translate(${rem(x - L.card.w / 2)}, ${rem(y - L.card.h / 2)}) scale(${scale})`;
    e.style.opacity = '0';
    setTimeout(() => e.remove(), ms + 60);
  }
  // 小さな札が飛ぶ（取った札・作った札）
  function flyCard(k, [x, y], to, ms = 380) {
    const e = el(`<div class="card fly ${cardClass(k)}">${cardFace(k)}</div>`);
    e.style.width = rem(100); e.style.height = rem(140);
    e.style.transform = `translate(${rem(x - 50)}, ${rem(y - 70)}) scale(.5)`;
    root.append(e);
    void e.offsetWidth;
    e.style.transitionDuration = `${ms}ms`;
    e.style.transform = `translate(${rem(to[0] - 50)}, ${rem(to[1] - 70)}) scale(.55) rotate(14deg)`;
    e.style.opacity = '.2';
    setTimeout(() => e.remove(), ms + 40);
  }

  // ---- 起きたことを順に見せる ----
  const waitMs = (ms) => new Promise((r) => {
    if (nowSeq <= fastTo) { r(); return; }
    const quick = Math.max(0.42, 1 / (1 + 0.045 * batchN));
    const t = setTimeout(done, ms * quick);
    function done() { clearTimeout(t); wakeUp = null; r(); }
    wakeUp = done;
  });
  let nowSeq = 0;
  async function pump() {
    if (pumping) return;
    pumping = true;
    while (queue.length) {
      const e = queue.shift();
      nowSeq = e.seq;
      if (e.first) { batchN = 0; chainN = 0; }
      batchN++;
      await show(e);
    }
    pumping = false;
    hints();
  }
  const rush = () => { fastTo = seq; wakeUp?.(); };
  const fast = () => nowSeq <= fastTo;

  async function show(e) {
    const v = e.view;
    const q = Math.max(0.42, 1 / (1 + 0.045 * batchN));
    switch (e.e) {
      case 'play': {
        const cs = COLORS.filter((c) => e.give?.[c]);
        const to = e.at != null ? slotXY(e.at) : cs.length === 1 ? poolXY(cs[0]) : [L.pool.x + L.pool.w / 2, L.pool.y + 10];
        flyOut(e.card.u, to, { ms: 230 });
        play('card', Math.min(16, v.count));
        cs.forEach((c) => fx.burst(...poolXY(c), c, 5, 0.7));
        if (e.as && !fast()) { play('echo'); flyCard(e.as, [L.VW / 2, L.hand.y - 20], centerOf(L.pool), 420); }
        paint(v);
        await waitMs(e.give && !CARDS[e.card.k].draw ? 40 : 150);
        break;
      }
      case 'pour': {
        const to = e.at === 'E' ? [L.engine.x + (L.portrait ? 54 : L.engine.w / 2), L.engine.y + L.engine.h * (L.portrait ? 0.5 : 0.3)] : slotXY(e.at);
        play(e.c);
        const p = { ...v, slots: v.slots.map((x, i) => (i === e.at ? { ...x, have: x.have - e.n } : x)), eng: e.at === 'E' ? { ...v.eng, [e.c]: v.eng[e.c] - e.n } : v.eng };
        paint(p);
        if (!fast()) fx.flow([poolXY(e.c), to], e.c, e.n, 260 * q);
        await waitMs(270 + Math.min(e.n, 14) * 14);
        paint(v);
        if (e.at === 'E') engineHit(e.c, e.n);
        break;
      }
      case 'flow': {
        const pts = [];
        let from = e.from;
        for (const k of e.path) { pts.push(...L.pipes[from]); from = k; }
        const ms = 230 + lengthOf(pts) * 0.55;
        play(e.c);
        if (!fast()) fx.flow(pts, e.c, e.n, ms * q);
        await waitMs(ms + Math.min(e.n, 14) * 12);
        if (e.path.at(-1) === 'E') {
          if (e.lost) { play('lost'); fx.puff(L.engine.x + 20, L.engine.y + 30, 6); if (!fast()) fx.text(L.engine.x + 30, L.engine.y + 26, '抜けた', '#e6ecf2', 15); } else engineHit(e.c, e.n);
        }
        paint(v);
        break;
      }
      case 'run': {
        const t = ui.slots[e.at];
        t.classList.remove('run'); void t.offsetWidth; t.classList.add('run');
        const [x, y] = slotXY(e.at);
        chainN++;
        play('run', chainN);
        play(`m-${e.m}`);
        fx.ring(x, y, MACHINES[e.m].need?.[0] ?? (e.m === 'wheel' ? 's' : '#3f8f88'), L.slots[e.at].w * 0.72);
        fx.puff(x + 14, y - L.slots[e.at].w * 0.3, 3);
        if (chainN > 1 && !fast()) fx.text(x, y - L.slots[e.at].w * 0.36, `${chainN}`, '#fff3a6', Math.min(34, 17 + chainN));
        paint(v);
        await waitMs(190);
        break;
      }
      case 'draw':
        play('draw');
        paint(v);
        e.cards.forEach((_, i) => { if (i) setTimeout(() => play('draw'), i * 60); });
        await waitMs(150 + e.cards.length * 34);
        break;
      case 'shuffle': {
        play('shuffle');
        for (let i = 0; i < 5; i++) setTimeout(() => back(centerOf(L.discard), centerOf(L.deck)), i * 40);
        paint(v);
        bump(ui.deck);
        await waitMs(330);
        break;
      }
      case 'make':
        play(e.k === 'soot' ? 'soot' : e.k === 'gear' ? 'gear' : 'stamp');
        flyCard(e.k, e.at == null ? [L.VW / 2, L.hand.y - 20] : slotXY(e.at), centerOf(L.discard), 520);
        paint(v);
        await waitMs(170);
        break;
      case 'fit': {
        const [x, y] = slotXY(e.at);
        flyOut(e.card.u, [x, y], { scale: 0.3, ms: 260 });
        await waitMs(240);
        play('gear');
        paint(v);
        const t = ui.slots[e.at];
        t.classList.remove('built'); void t.offsetWidth; t.classList.add('built');
        fx.ring(x, y, '#e2b04a', L.slots[e.at].w * 0.8);
        if (!fast()) fx.text(x, y - L.slots[e.at].w * 0.34, '強くなった', '#ffe27a', 17);
        await waitMs(260);
        break;
      }
      case 'take':
        play('take');
        from = L.discard;
        paint(v);
        from = null;
        await waitMs(170);
        break;
      case 'sweep': {
        const to = e.at == null ? [L.VW / 2, L.hand.y - 30] : slotXY(e.at);
        play('sweep');
        if (cards.has(e.card.u)) flyOut(e.card.u, to, { ms: 300, scale: 0.2, cls: 'burning' }); else flyCard('soot', centerOf(L.discard), to, 320);
        await waitMs(230);
        fx.puff(...to, 6, '110,100,115');
        paint(v);
        break;
      }
      case 'store': {
        const to = slotXY(e.at);
        play('store');
        if (!fast()) COLORS.forEach((c) => { if (e.got[c]) fx.flow([poolXY(c), to], c, e.got[c], 300 * q); });
        await waitMs(340);
        paint(v);
        bump(ui.slots[e.at]);
        break;
      }
      case 'extra': play('pick'); paint(v); bump(ui.lever); await waitMs(90); break;
      case 'spin': paint(v); await waitMs(90); break;
      case 'twice': play('pick'); paint(v); bump(ui.twice); await waitMs(90); break;
      case 'build': {
        const [x, y] = slotXY(e.at);
        flyOut(e.card.u, [x, y], { scale: 0.7, ms: 260 });
        await waitMs(240);
        play('build');
        paint(v);
        const t = ui.slots[e.at];
        t.classList.remove('built'); void t.offsetWidth; t.classList.add('built');
        fx.puff(x, y + 30, 9, '240,225,190');
        fx.shake(3);
        await waitMs(360);
        break;
      }
      case 'gear': {
        const n = ui.engine.querySelector(`[data-hole="${v.gears - 1}"]`)?.getBoundingClientRect();
        flyOut(e.card.u, n ? [(n.x + n.width / 2) / L.k, (n.y + n.height / 2) / L.k] : engXY(), { scale: 0.25, ms: 300 });
        await waitMs(280);
        play('gear');
        paint(v);
        fx.shake(4);
        if (n) fx.ring((n.x + n.width / 2) / L.k, (n.y + n.height / 2) / L.k, '#e2b04a', 34);
        await waitMs(170);
        break;
      }
      case 'buy': {
        play('buy');
        const r = ui.crates[e.k].getBoundingClientRect();
        if (r.width) flyCard(e.k, [(r.x + r.width / 2) / L.k, (r.y + r.height / 2) / L.k], centerOf(L.discard));
        paint(v);
        bump(ui.discard);
        await waitMs(120);
        break;
      }
      case 'burn': {
        const to = e.at == null ? [L.pool.x + L.pool.w / 2, L.pool.y] : slotXY(e.at);
        flyOut(e.card.u, to, { ms: 420, scale: 0.2, cls: 'burning' });
        play('burn');
        await waitMs(330);
        fx.burst(...to, 'f', 14);
        paint(v);
        break;
      }
      case 'skip': paint(v); break;
      case 'end': {
        play('lever');
        ui.lever.classList.remove('pull'); void ui.lever.offsetWidth; ui.lever.classList.add('pull');
        for (const u of [...cards.keys()]) flyOut(u, centerOf(L.discard), { scale: 0.6, ms: 300 });
        for (let i = 0; i < Math.min(3, Number(ui.used.querySelector('b').textContent)); i++) setTimeout(() => back(centerOf(L.used), centerOf(L.discard)), i * 50);
        await waitMs(260);
        paint(v);
        break;
      }
      case 'turn': play('turn'); paint(v); await waitMs(240); break;
      case 'win': {
        paint(v);
        play('win');
        root.classList.add('launch');
        fx.shake(16);
        const [x, y] = engXY();
        for (let i = 0; i < 5; i++) { fx.ring(x, y, COLORS[i % 3], 120 + i * 50); fx.burst(x, y, COLORS[i % 3], 26, 2.2); await waitMs(170); }
        sky.st.speed = 26;
        fx.confetti(L.VW, L.VH);
        await waitMs(1300);
        onEnd(s);
        break;
      }
      case 'lose':
        paint(v);
        play('lose');
        root.classList.add('night');
        await waitMs(1300);
        onEnd(s);
        break;
      case 'sync': paint(v, true); break;
      default: paint(v);
    }
  }
  function engineHit(c, n) {
    play('engine', Math.min(16, 2 + chainN + Math.floor(n / 4)));
    const [x] = engXY();
    const y = L.engine.y + (L.portrait ? 10 : 40);
    fx.burst(x, y + 50, c, Math.min(24, 5 + n), 1.2);
    if (!fast()) fx.text(x + (Math.random() - 0.5) * 60, y, `＋${n}`, { f: '#ffb27a', s: '#d8f6ff', t: '#ffe45c' }[c], Math.min(46, 20 + n * 1.4));
    fx.shake(Math.min(9, 1 + n / 3));
    bump(ui.engine);
  }
  function back(a, b) {
    const e = el('<div class="cardback"></div>');
    e.style.transform = `translate(${rem(a[0] - 26)}, ${rem(a[1] - 36)}) rotate(${Math.random() * 40 - 20}deg)`;
    root.append(e);
    void e.offsetWidth;
    e.style.transform = `translate(${rem(b[0] - 26)}, ${rem(b[1] - 36)}) rotate(${Math.random() * 20 - 10}deg)`;
    setTimeout(() => e.remove(), 330);
  }

  // ---- 手がかり（光らせる所・吹き出し） ----
  function hints() {
    if (!s || !ui.slots) return;
    const ready = new Set(s.over ? [] : readySlots(s));
    const can = new Set(s.over ? [] : affordable(s));
    const t = nextTask(s);
    const gear = armed?.k === 'gear';
    const fits = new Set(gear ? gearSlots(s, armed.u) : []);
    ui.slots.forEach((e, i) => {
      e.classList.toggle('ready', ready.has(i) && !armed);
      const target = armed && (gear ? fits.has(i) : G.canAct(s, { a: 'play', u: armed.u, at: i }));
      e.classList.toggle('target', !!target);
      // 歯車を持っている間は、付けた後の働きを札に出す
      const out = e.querySelector('.out');
      if (!out || !s.slots[i].m) return;
      e.classList.toggle('upped', fits.has(i));
      const h = machineOut(s.slots[i].m, false, fits.has(i) ? 1 : s.slots[i].gear);
      if (out.dataset.h !== h) { out.dataset.h = h; out.innerHTML = h; }
    });
    for (const [k, e] of Object.entries(ui.crates)) e.classList.toggle('can', can.has(k));
    ui.shelfBtn?.classList.toggle('can', can.size > 0);
    ui.engine.classList.toggle('ready', t.key === 'go');
    ui.engine.classList.toggle('target', gear && G.canAct(s, { a: 'gear', u: armed.u }));
    ui.lever.classList.toggle('ready', t.key === 'end');
    ui.undo.disabled = !undo.length;
    ui.skip.hidden = !s.pend;
    root.classList.toggle('picking', !!s.pend);
    for (const [u, e] of cards) {
      const c = s.hand.find((x) => x.u === Number(u));
      if (!c) continue;
      const k = CARDS[c.k];
      const use = s.pend || k.kind === 'plan' || k.target || G.canAct(s, { a: 'play', u: c.u }) || (c.k === 'gear' && canGear(c.u));
      e.classList.toggle('dull', !use);
      e.classList.toggle('armed', armed?.u === c.u);
    }
    talk();
  }
  const canGear = (u) => G.canAct(s, { a: 'gear', u }) || gearSlots(s, u).length > 0;
  function say(html) { const b = ui.bubble.firstChild; if (b.innerHTML !== html) b.innerHTML = html; }
  function talk() {
    if (hover) { const h = describe(hover); if (h) { say(h); return; } }
    if (armed) {
      const k = CARDS[armed.k];
      say(armed.k === 'gear' ? `<b>歯車</b>：機械を押すと付いて、ずっと強くなる${st.goals.gears ? '。主機関を押すと納める' : ''}` : k.build ? `<b>${k.name}</b>：建てる台を押そう。もう一度札を押すとやめる` : `<b>${k.name}</b>：動かす機械を押そう。もう一度札を押すとやめる`);
      return;
    }
    say(`<em>${nextTask(s).text}</em>`);
  }
  function describe(act) {
    const [a, x] = act.split(':');
    const name = (n, lines) => `<b>${n}</b>：${lines.filter(Boolean).join('<br>')}`;
    if (a === 'card') return name(CARDS[x].name, cardLines(x, st.goals));
    if (a === 'buy') return name(CARDS[x].name, cardLines(x, st.goals));
    if (a === 'pour' && x === 'E') return name('主機関', [`${goalLines(s).join('、または ')}`, s.pool.f + s.pool.s + s.pool.t && !s.over ? '押すと、力だめの力を全部注ぐ' : '力は手番の終わりに抜ける']);
    if (a === 'pour') {
      const m = s.slots[x]?.m;
      if (!m) return null;
      if (armed?.k === 'gear') return name(MACHINES[m].name, [machineLines(m, s.slots[x].gear)[0], s.slots[x].gear ? '歯車はもう付いている' : gearLine(m)]);
      return name(MACHINES[m].name, [machineLines(m, s.slots[x].gear)[0], s.over ? '' : previewLine(s, Number(x))]);
    }
    if (a === 'slot') return name('空いた台', ['設計図の札で機械を建てられる。管の左から右へ力が流れる'.replace('左から右', L.portrait ? '上から下' : '左から右')]);
    if (a === 'pile') return name({ deck: '山札', used: '使った札', discard: '捨て札', removed: '抜いた札' }[x], [{ deck: `押すと中身が見える。なくなると、捨て札の${s.discard.length}枚を混ぜて山にする`, used: 'この手番に出した札。手番の終わりに捨て札へ移る。それまでは引けない', discard: '山札がなくなると、混ぜて山にもどる。見えている絵は一番上の札', removed: 'もう戻らない札。設計図・使った歯車など' }[x]]);
    if (a === 'end') return name('次の手番', [`手札を全部捨てて、${G.HAND + s.extra}枚引く。力だめと主機関は空になり、機械にたまった力は残る`]);
    if (a === 'undo') return name('1つ戻す', ['1手前に戻る。札を引いた後は戻せない']);
    return null;
  }

  // ---- 押した時 ----
  function commit(a) {
    if (!G.canAct(s, a)) { play('no'); return false; }
    const before = s;
    const r = G.act(s, a);
    s = r.s;
    armed = null;
    if (G.canUndoAfter(r.ev)) undo.push(before); else undo = [];
    note('盤', `${a.a === 'gear' && a.at != null ? 'fit' : a.a}:${a.k ?? a.at ?? ''}${a.u ? `:${before.hand.find((c) => c.u === a.u)?.k ?? ''}` : ''}`);
    onAct(s, a, r.ev, before);
    r.ev.forEach((e, i) => { seq++; queue.push({ ...e, seq, first: i === 0 }); });
    pump();
    hints();
    return true;
  }
  function pressCard(u) {
    const c = s.hand.find((x) => x.u === u);
    if (!c) return;
    if (s.pend) { commit({ a: 'burn', u }); return; }
    const k = CARDS[c.k];
    const pick = k.build || k.target || c.k === 'gear';
    if (!pick) { commit({ a: 'play', u }); return; }
    if (armed?.u === u) { armed = null; play('pick'); hints(); return; }
    const ok = c.k === 'gear' ? canGear(u) : s.slots.some((_, at) => G.canAct(s, { a: 'play', u, at }));
    if (!ok) { play('no'); say(c.k === 'gear' ? '<b>付ける機械がない</b>。どの機械にも、もう歯車が付いている' : k.build ? '<b>空いた台がない</b>' : '<b>動かす機械がない</b>'); return; }
    armed = c;
    play('pick');
    hints();
  }
  const deny = (e) => { e.classList.remove('deny'); void e.offsetWidth; e.classList.add('deny'); };
  function press(act) {
    if (s.over) return;
    rush();
    const [a, x] = act.split(':');
    if (a === 'pour' || a === 'slot') {
      const at = x === 'E' ? 'E' : Number(x);
      if (armed) {
        const m = armed.k === 'gear' ? (at === 'E' ? { a: 'gear', u: armed.u } : { a: 'gear', u: armed.u, at }) : at === 'E' ? null : { a: 'play', u: armed.u, at };
        if (m && G.canAct(s, m)) { commit(m); return; }
        play('no');
        deny(at === 'E' ? ui.engine : ui.slots[at]);
        return;
      }
      if (a === 'slot') { play('no'); hints(); return; }
      if (!commit({ a: 'pour', at }) && at !== 'E') deny(ui.slots[at]);
    } else if (a === 'buy') {
      if (!commit({ a: 'buy', k: x })) deny(ui.crates[x]);
    } else if (a === 'end') commit({ a: 'end' });
    else if (a === 'skipburn') commit({ a: 'burn', u: null });
    else if (a === 'undo') {
      if (!undo.length) return;
      queue = [];
      s = undo.pop();
      armed = null;
      play('undo');
      seq++;
      queue.push({ e: 'sync', view: G.view(s), seq, first: true });
      pump();
      onAct(s, { a: 'undo' }, [], null);
      hints();
    } else if (a === 'pile') onPile(x, s);
    else if (a === 'shelf') { ui.drawer.hidden = !ui.drawer.hidden; }
  }

  // 札は押すか、引っぱって出す（台・主機関の上で放すと、そこへ注ぐ・建てる）
  function dragCard(e, c) {
    let from = null;
    let moved = false;
    let base = '';
    let t0 = 0;
    onDrag(e, {
      start: (ev) => { t0 = performance.now(); from = [ev.clientX, ev.clientY]; moved = false; base = e.style.transform; hover = `card:${c.k}`; talk(); },
      move: (ev) => {
        const dx = ev.clientX - from[0];
        const dy = ev.clientY - from[1];
        if (!moved && Math.hypot(dx, dy) < 9) return;
        if (!moved) { moved = true; e.classList.add('drag'); if (CARDS[c.k].build || CARDS[c.k].target || c.k === 'gear') { armed = c; hints(); } }
        e.style.transform = `translate(${dx}px, ${dy}px) ${base}`;
        const over = dropAt(ev);
        ui.slots.forEach((x, i) => x.classList.toggle('over', over === i));
        ui.engine.classList.toggle('over', over === 'E');
      },
      end: (ev, cancel) => {
        e.classList.remove('drag');
        ui.slots.forEach((x) => x.classList.remove('over'));
        ui.engine.classList.remove('over');
        if (cancel) { armed = null; placeHand(s.hand); hints(); return; }
        if (!moved) { rush(); pressCard(c.u); return; }
        const over = dropAt(ev);
        const up = (ev.clientY / L.k) < L.hand.y - 6;
        rush();
        const wasArmed = armed;
        armed = null;
        const k = CARDS[c.k];
        let ok = false;
        if (s.pend) ok = up && commit({ a: 'burn', u: c.u });
        else if (over != null && over !== 'E' && G.canAct(s, { a: 'play', u: c.u, at: over }) && (k.build || k.target)) ok = commit({ a: 'play', u: c.u, at: over });
        else if (over != null && c.k === 'gear') { const m = over === 'E' ? { a: 'gear', u: c.u } : { a: 'gear', u: c.u, at: over }; ok = G.canAct(s, m) && commit(m); }
        else if (up && !k.build && !k.target && G.canAct(s, { a: 'play', u: c.u })) {
          ok = commit({ a: 'play', u: c.u });
          if (ok && over != null && G.canAct(s, { a: 'pour', at: over })) commit({ a: 'pour', at: over });
        }
        // 押しながら手が少し動いただけ（すばやく放した・ほとんど動いていない）なら、押したとみなす
        const tap = !up && over == null && (performance.now() - t0 < 320 || Math.hypot(ev.clientX - from[0], ev.clientY - from[1]) < 24);
        if (!ok && tap) { placeHand(s.hand); pressCard(c.u); return; }
        if (!ok) { if (wasArmed && up) play('no'); placeHand(s.hand); hints(); }
      },
    });
  }
  function dropAt(ev) {
    const x = ev.clientX / L.k;
    const y = ev.clientY / L.k;
    for (let i = 0; i < L.slots.length; i++) { const q = L.slots[i]; if (Math.abs(x - q.x) < q.w / 2 + 8 && Math.abs(y - q.y) < q.h / 2 + 4) return i; }
    const g = L.engine;
    return x > g.x && x < g.x + g.w && y > g.y && y < g.y + g.h ? 'E' : null;
  }

  // 指した物の説明と、注いだときに力が通る所
  root.addEventListener('pointerover', (e) => {
    if (!s || root.dataset.off) return;
    const b = e.target.closest('[data-act]');
    const h = b?.dataset.act ?? null;
    if (h === hover) return;
    hover = h;
    talk();
    trace(h);
  });
  root.addEventListener('pointerleave', () => { hover = null; if (s && ui.bubble) { talk(); trace(null); } });
  function trace(h) {
    const hot = new Set();
    const at = h?.startsWith('pour:') && h !== 'pour:E' ? Number(h.slice(5)) : h?.startsWith('slot:') ? Number(h.slice(5)) : null;
    if (at != null) for (let k = at; k !== 'E'; k = st.slots[k].to) hot.add(k);
    for (const p of root.querySelectorAll('[data-pipe]')) p.classList.toggle('on', hot.has(Number(p.dataset.pipe)));
    const p = at != null && s.slots[at].m ? preview(s, { a: 'pour', at }) : null;
    ui.slots.forEach((x, i) => x.classList.toggle('will', !!p && p.at.has(i) && i !== at));
  }
  root.addEventListener('contextmenu', (e) => { if (armed) { e.preventDefault(); armed = null; play('pick'); hints(); } });

  return {
    open(state) { s = state; undo = []; queue = []; armed = null; hover = null; fastTo = seq; root.classList.remove('launch', 'night'); sky.st.speed = 1; delete root.dataset.off; build(); },
    resize() { if (s) { queue = []; build(); } },
    press,
    cancel() { if (armed) { armed = null; hints(); return true; } return false; },
    get state() { return s; },
    close() { s = null; root.innerHTML = ''; root.dataset.off = '1'; },
    // 始めの5枚を配る動きから見せる
    deal() { const v = G.view(s); for (const e of cards.values()) e.remove(); cards.clear(); v.hand = []; paint(v, true); seq++; queue.push({ e: 'draw', cards: s.hand, view: G.view(s), seq, first: true }); pump(); },
    idle: () => !pumping,
    commit(a) { rush(); return commit(a); }, // 確かめの道具用：手をそのまま渡す
    arm(k) { armed = s.hand.find((c) => c.k === k); hints(); }, // 確かめの場面（?test）用
    pips,
  };
}
