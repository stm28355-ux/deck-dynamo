// 心臓部：決まりの純粋な関数。act(s, 手) は s を書き換えず、新しい state と、起きたことの列（ev）を返す。
// 画面は ev を順に見せ、ボットは ev を捨てる。乱数は山札を混ぜる所だけ（種つき。rng.js）。
//
// 1手番の形：手札を出す → 力だめに力が入る → 機械に注ぐ／荷棚の札を取る → 機械が動く → 管の先へ流れて次の機械が動く。
// 機械が出した力は、管を下手へ流れるだけで力だめには戻らない。管は輪にならないので、1回の連鎖は必ず終わる。
import { rand } from './rng.js';
import { CARDS, COLORS, MACHINES } from './content.js';
import { stageOf } from './stages.js';

export const SAVE_VERSION = 1;
export const HAND = 5;

// 遊びの区切りは手番。記録の区切りの時間と、単調さの測りに使う
export const SEGMENT = '手番';
export const segmentOf = (s) => s.turn - 1;
export const isOver = (s) => !!s.over;

const zero = () => ({ f: 0, s: 0, t: 0 });
const clone = (s) => ({
  ...s, deck: [...s.deck], hand: [...s.hand], played: [...s.played], discard: [...s.discard], removed: [...s.removed],
  pool: { ...s.pool }, eng: { ...s.eng }, slots: s.slots.map((x) => ({ ...x })), shelf: { ...s.shelf },
  q: [...s.q], stats: { ...s.stats },
});

export function newGame(stageId, seed = 1) {
  const st = stageOf(stageId);
  let u = 1;
  const s = {
    v: SAVE_VERSION, stage: stageId, seed, turn: 1, over: null, won: null,
    deck: [], hand: [], played: [], discard: st.deck.map((k) => ({ u: u++, k })), removed: [],
    pool: zero(), eng: zero(), gears: 0,
    slots: st.slots.map((x) => ({ m: x.m, have: 0, runs: 0, spin: 0 })),
    shelf: { ...st.shelf }, twice: 0, count: 0, chain: 0, pend: null, q: [], nextU: 0,
    stats: { plays: 0, runs: 0, bestPlays: 0, bestChain: 0, bestFire: 0, turnRuns: 0 },
  };
  s.nextU = u;
  draw(s, HAND, []);
  return s;
}

// ---- 起きたことの記録：その時の見える物の写しを付ける（画面が1つずつ見せるため） ----
export const view = (s) => ({
  turn: s.turn, over: s.over, shelf: { ...s.shelf }, played: s.played.length, pend: s.pend,
  pool: { ...s.pool }, eng: { ...s.eng }, gears: s.gears, twice: s.twice, count: s.count,
  slots: s.slots.map((x) => ({ ...x })), deck: s.deck.length, discard: s.discard.length, removed: s.removed.length,
  hand: s.hand.map((c) => ({ ...c })),
});
const push = (s, ev, e) => { if (ev) ev.push({ ...e, view: view(s) }); };

function shuffle(s) {
  const a = s.discard;
  for (let i = a.length - 1; i > 0; i--) {
    const [r, next] = rand(s.seed);
    s.seed = next;
    const j = Math.floor(r * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  s.deck = a;
  s.discard = [];
}

function draw(s, n, ev) {
  const got = [];
  for (let i = 0; i < n; i++) {
    if (!s.deck.length) {
      if (!s.discard.length) break;
      if (got.length) push(s, ev, { e: 'draw', cards: got.splice(0) });
      shuffle(s);
      push(s, ev, { e: 'shuffle' });
    }
    const c = s.deck.pop();
    s.hand.push(c);
    got.push(c);
  }
  if (got.length) push(s, ev, { e: 'draw', cards: got });
}

const addCard = (s, k) => { const c = { u: s.nextU++, k }; s.discard.push(c); return c; };

// ---- 主機関 ----
export const goalsOf = (s) => stageOf(s.stage).goals;
export function engineTakes(s, c) {
  const g = goalsOf(s);
  return (c === 'f' && !!g.mass) || !!g.trio;
}
// 歯車を納めるごとに、ほかの道にいる力も減る（道を混ぜてよい）
export const CUT = { mass: 3, trio: 1 };
export const needOf = (s, goal) => {
  const n = goalsOf(s)[goal];
  return goal === 'gears' || !goalsOf(s).gears ? n : Math.max(1, n - CUT[goal] * s.gears);
};
export const goalDone = (s) => {
  const g = goalsOf(s);
  if (g.mass && s.eng.f >= needOf(s, 'mass')) return 'mass';
  if (g.trio && COLORS.every((c) => s.eng[c] >= needOf(s, 'trio'))) return 'trio';
  if (g.gears && s.gears >= g.gears) return 'gears';
  return null;
};

// ---- 流れ ----
// q の1つ：{ from: 台, c, n, d: 連鎖の深さ } 台 from の先へ流す
export const accepts = (slot, c) => !!slot.m && MACHINES[slot.m].need[0] === c;

function run(s, ev) {
  const st = stageOf(s.stage);
  while (s.q.length && !s.pend) {
    const x = s.q.shift();
    if (x.run) { runMachine(s, x.at, x.d, ev); continue; }
    const path = [];
    let k = st.slots[x.from].to;
    while (k !== 'E' && !accepts(s.slots[k], x.c)) { path.push(k); k = st.slots[k].to; }
    path.push(k);
    if (k === 'E') {
      const ok = engineTakes(s, x.c);
      if (ok) s.eng[x.c] += x.n;
      push(s, ev, { e: 'flow', from: x.from, path, c: x.c, n: x.n, lost: !ok });
    } else {
      s.slots[k].have += x.n;
      push(s, ev, { e: 'flow', from: x.from, path, c: x.c, n: x.n });
      settle(s, k, x.d + 1);
    }
  }
  if (!s.q.length && !s.pend && !s.over) {
    const g = goalDone(s);
    if (g) {
      s.over = 'win';
      s.won = g;
      tally(s);
      push(s, ev, { e: 'win', goal: g });
    }
  }
}

// たまった分だけ動く予定を、列の先頭に入れる（深い方を先に片づけると、目で追いやすい）
function settle(s, i, d) {
  const slot = s.slots[i];
  const need = MACHINES[slot.m].need[1];
  const n = Math.floor(slot.have / need);
  const list = [];
  for (let j = 0; j < n; j++) list.push({ run: true, at: i, d, pay: need });
  s.q.unshift(...list);
}

function runMachine(s, i, d, ev, free = false) {
  const slot = s.slots[i];
  const m = MACHINES[slot.m];
  if (!free) slot.have -= m.need[1];
  const times = s.twice > 0 ? 2 : 1;
  if (times === 2) s.twice--;
  for (let t = 0; t < times; t++) {
    slot.runs++;
    s.stats.runs++;
    s.stats.turnRuns++;
    s.chain = Math.max(s.chain, d);
    push(s, ev, { e: 'run', at: i, m: slot.m, d, again: t > 0 });
    if (m.soot) for (let k = 0; k < m.soot; k++) { addCard(s, 'soot'); push(s, ev, { e: 'make', at: i, k: 'soot' }); }
    if (m.make) { addCard(s, m.make); push(s, ev, { e: 'make', at: i, k: m.make }); }
    if (m.spin) { slot.spin += m.spin[1]; push(s, ev, { e: 'spin', at: i }); }
    if (m.draw) draw(s, m.draw, ev);
    for (const [c, n] of m.out ?? []) s.q.push({ from: i, c, n, d });
    if (m.burn && s.hand.length) s.pend = { kind: 'burn', at: i, d, left: (s.pend?.left ?? 0) + 1 };
  }
}

// ---- できること ----
export const costOf = (k) => CARDS[k].cost ?? null;
export const canPay = (s, cost) => !!cost && COLORS.every((c) => s.pool[c] >= (cost[c] ?? 0));
const free = (s) => !s.over && !s.pend;

export function canAct(s, a) {
  if (s.over) return false;
  if (a.a === 'burn') return !!s.pend && (a.u == null || s.hand.some((c) => c.u === a.u));
  if (!free(s)) return false;
  if (a.a === 'end') return true;
  if (a.a === 'buy') return s.shelf[a.k] > 0 && canPay(s, costOf(a.k));
  if (a.a === 'pour') {
    if (a.at === 'E') return COLORS.some((c) => s.pool[c] > 0 && engineTakes(s, c));
    const x = s.slots[a.at];
    return !!x?.m && s.pool[MACHINES[x.m].need[0]] > 0;
  }
  const c = s.hand.find((x) => x.u === a.u);
  if (!c) return false;
  const k = CARDS[c.k];
  if (a.a === 'gear') return c.k === 'gear' && !!goalsOf(s).gears;
  if (a.a !== 'play') return false;
  if (k.kind === 'soot') return false;
  if (k.kind === 'plan') return a.at != null && !!s.slots[a.at] && !s.slots[a.at].m;
  if (k.target === 'fire') return a.at != null && !!s.slots[a.at]?.m;
  return true;
}

// ---- 1つの手 ----
export function act(s0, a, log = true) {
  if (!canAct(s0, a)) return { s: s0, ev: [] };
  const s = clone(s0);
  const ev = log ? [] : null;
  if (a.a === 'play') playCard(s, a, ev);
  else if (a.a === 'gear') {
    const i = s.hand.findIndex((c) => c.u === a.u);
    const [c] = s.hand.splice(i, 1);
    s.removed.push(c);
    s.gears++;
    push(s, ev, { e: 'gear', card: c });
    draw(s, 1, ev);
  } else if (a.a === 'pour') pour(s, a.at, ev);
  else if (a.a === 'buy') {
    const cost = costOf(a.k);
    for (const c of COLORS) s.pool[c] -= cost[c] ?? 0;
    s.shelf[a.k]--;
    const card = addCard(s, a.k);
    push(s, ev, { e: 'buy', k: a.k, card });
  } else if (a.a === 'burn') burn(s, a.u, ev);
  else if (a.a === 'end') endTurn(s, ev);
  run(s, ev);
  return { s, ev: ev ?? [] };
}

function playCard(s, a, ev) {
  const i = s.hand.findIndex((c) => c.u === a.u);
  const [card] = s.hand.splice(i, 1);
  const k = CARDS[card.k];
  s.count++;
  s.stats.plays++;
  if (k.kind === 'plan') {
    s.removed.push(card);
    s.slots[a.at] = { m: k.build, have: 0, runs: 0, spin: 0 };
    push(s, ev, { e: 'build', at: a.at, card, m: k.build });
  } else {
    s.played.push(card);
    if (k.give) for (const c of COLORS) s.pool[c] += k.give[c] ?? 0;
    if (k.per) s.pool[k.per[0]] += Math.floor(s.count / k.per[1]);
    push(s, ev, { e: 'play', card, give: k.per ? { [k.per[0]]: Math.floor(s.count / k.per[1]) } : k.give ?? null, at: a.at });
  }
  if (k.soot) for (let j = 0; j < k.soot; j++) { addCard(s, 'soot'); push(s, ev, { e: 'make', at: null, k: 'soot' }); }
  if (k.twice) { s.twice += k.twice; push(s, ev, { e: 'twice' }); }
  if (k.draw) draw(s, k.draw, ev);
  // はずみ車：札を出すたびに、先へ流れる
  s.slots.forEach((x, at) => { if (x.spin) s.q.push({ from: at, c: 'f', n: x.spin, d: 1 }); });
  if (k.target === 'fire') runMachine(s, a.at, 1, ev, true);
  if (k.scrap && s.hand.length) s.pend = { kind: 'burn', at: null, give: k.scrap, d: 0, left: 1 };
}

function pour(s, at, ev) {
  if (at === 'E') {
    for (const c of COLORS) {
      if (!s.pool[c] || !engineTakes(s, c)) continue;
      const n = s.pool[c];
      s.pool[c] = 0;
      s.eng[c] += n;
      push(s, ev, { e: 'pour', at, c, n });
    }
    return;
  }
  const slot = s.slots[at];
  const [c, need] = MACHINES[slot.m].need;
  const n = Math.min(s.pool[c], need - (slot.have % need)); // 1回動く分だけ
  s.pool[c] -= n;
  slot.have += n;
  push(s, ev, { e: 'pour', at, c, n });
  settle(s, at, 1);
}

function burn(s, u, ev) {
  const p = s.pend;
  const left = p.left - 1;
  s.pend = null;
  if (u != null) {
    const i = s.hand.findIndex((c) => c.u === u);
    const [card] = s.hand.splice(i, 1);
    s.removed.push(card);
    push(s, ev, { e: 'burn', card, at: p.at });
    if (p.at == null) for (const c of COLORS) s.pool[c] += p.give[c] ?? 0;
    else {
      const m = MACHINES[s.slots[p.at].m];
      const [c, n] = card.k === 'soot' ? m.burnSoot : m.burn;
      s.q.unshift({ from: p.at, c, n, d: p.d });
    }
  } else push(s, ev, { e: 'skip' });
  if (left > 0 && s.hand.length) s.pend = { ...p, left };
}

function tally(s) {
  s.stats.bestPlays = Math.max(s.stats.bestPlays, s.count);
  s.stats.bestChain = Math.max(s.stats.bestChain, s.chain);
  s.stats.bestFire = Math.max(s.stats.bestFire, s.eng.f);
}

function endTurn(s, ev) {
  tally(s);
  s.discard.push(...s.played, ...s.hand);
  s.played = [];
  s.hand = [];
  s.pool = zero();
  s.eng = zero();
  s.twice = 0;
  s.count = 0;
  s.chain = 0;
  s.stats.turnRuns = 0;
  for (const x of s.slots) { x.spin = 0; x.runs = 0; }
  push(s, ev, { e: 'end' });
  if (s.turn >= stageOf(s.stage).turns) {
    s.over = 'lose';
    push(s, ev, { e: 'lose' });
    return;
  }
  s.turn++;
  push(s, ev, { e: 'turn' });
  draw(s, HAND, ev);
}

// 札を引いた・混ぜた手は戻せない（引き直しで運を消せないように）
export const canUndoAfter = (ev) => !ev.some((x) => x.e === 'draw' || x.e === 'shuffle' || x.e === 'end' || x.e === 'win');
