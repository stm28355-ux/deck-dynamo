// 通しのボット。心臓部と同じ関数で遊ぶ。
// 1手先だけを見て、「札を引ける・力が残る・主機関に近づく」を足した値が一番上がる手を選ぶ（人が画面を見て決めるのに近い）。
// 方針（policy）は、荷棚の札への欲しさ want・機械を建てる台の順 place・目指す道 goal。探すボット（tools/search.mjs）が方針を変えて試す。
import { CARDS, COLORS, MACHINES, specOf } from './content.js';
import { feeders, pathFrom, stageOf } from './stages.js';
import { act, canAct, goalsOf, isOver, kindsRun, needOf, newGame } from './game.js';

const quiet = (s, a) => act(s, a, false).s;
const powerOf = (k) => Object.values(CARDS[k].give ?? {}).reduce((a, b) => a + b, 0) + (CARDS[k].draw ?? 0) * 1.3 + (CARDS[k].next ?? 0) + (CARDS[k].kind === 'work' ? 1 : 0) + (CARDS[k].kind === 'plan' ? 2 : 0);
const WEAK = { soot: -1, spark: 1, mist: 1.1, static: 1.1 };
// 歯車を付けたい機械の順（納める道でない時、または方針が決めた時）
const FIT = ['winch', 'boiler', 'splitter', 'dynamo', 'overheat', 'flywheel', 'arc', 'whistle', 'wheel', 'lathe', 'sorter', 'sweeper', 'cam', 'scrap', 'tank', 'copier'];

export const GOAL = { mass: '量', trio: '3色', gears: '歯車' };
export function basePolicy(stageId) {
  const st = stageOf(stageId);
  const want = {};
  for (const k of Object.keys(st.shelf)) want[k] = 3;
  return { want, place: st.slots.map((_, i) => i), goal: Object.keys(st.goals)[0], spinAt: 5, thin: 9, dig: 0.5, fit: st.goals.gears ? 0 : 9 };
}

// 主機関にどれだけ近いか（0〜1）
function near(s, goal) {
  const g = goalsOf(s);
  if (goal === 'mass') return Math.min(1, s.eng.f / needOf(s, 'mass'));
  if (goal === 'trio') return COLORS.reduce((a, c) => a + Math.min(1, s.eng[c] / needOf(s, 'trio')), 0) / 3;
  return Math.min(1, s.gears / g.gears);
}

// 今ある力を全部、主機関へ向けて注いだら起動できるか（できるなら、その手の列）
export const reach = { best: 0 }; // その道に一番近づいた割合（探すボットが、負けた遊びどうしを比べるため）
export function burst(s0, aim = null) {
  const g = goalsOf(s0);
  for (const goal of Object.keys(g)) {
    if (goal === 'gears') continue;
    let s = s0;
    const list = [];
    for (let i = 0; i < 40 && !s.over; i++) {
      let best = null;
      for (let at = 0; at < s.slots.length; at++) {
        const a = { a: 'pour', at };
        if (!canAct(s, a)) continue;
        const t = quiet(s, a);
        if (t.pend) continue;
        const spent = COLORS.reduce((x, c) => x + s.pool[c] - t.pool[c], 0);
        const v = (near(t, goal) - near(s, goal)) / Math.max(spent, 0.5);
        if (v > 1e-9 && (!best || v > best.v)) best = { v, a, t };
      }
      const e = { a: 'pour', at: 'E' };
      if (!best) { if (!canAct(s, e)) break; best = { a: e, t: quiet(s, e) }; }
      list.push(best.a);
      s = best.t;
    }
    if (s.over === 'win') return list;
    if (goal === aim) reach.best = Math.max(reach.best, near(s, goal));
  }
  return null;
}

// 札を1枚引く値打ち（山と捨て札の平均の強さ）
const rest = (s) => s.deck.length + s.discard.length;
const avg = (s) => {
  const l = [...s.deck, ...s.discard];
  return l.length ? l.reduce((a, c) => a + powerOf(c.k), 0) / l.length : 0;
};

function value(s, p, w) {
  let v = 0;
  for (const c of COLORS) v += s.pool[c];
  v += s.hand.reduce((a, c) => a + (CARDS[c.k].kind === 'soot' ? 0 : Math.max(0.3, w.avg) + (p.dig ?? 0)), 0);
  s.slots.forEach((x) => { if (x.m) v += x.have * 0.55 + (x.hold.f + x.hold.s + x.hold.t) * 0.6; });
  v += s.extra * 1.2;
  const more = Math.min(rest(s), 6) + s.hand.length;
  v += s.slots.reduce((a, x) => a + x.spin, 0) * Math.max(0, more - p.spinAt) * 0.9;
  v += s.gears * 4;
  v += [...s.discard, ...s.deck, ...s.played].filter((c) => c.k === 'gear').length * (p.goal === 'gears' ? 4 : 0.4);
  v -= [...s.discard, ...s.deck, ...s.hand, ...s.played].filter((c) => c.k === 'soot').length * 0.8;
  return v;
}

const owned = (s, k) => [...s.deck, ...s.hand, ...s.played, ...s.discard].filter((c) => c.k === k).length;

// 建てる台の点：管の先に受け取る機械があるか・手前から力が来るか・カムの手前に働く機械があるか
const GOOD = { winch: 4, overheat: 5, splitter: 5, boiler: 2, dynamo: 2, arc: 2, whistle: 3, flywheel: 3, lathe: 4, sweeper: 2 };
function siteScore(s, st, at, m) {
  const M = MACHINES[m];
  const ms = (i) => s.slots[i].m && MACHINES[s.slots[i].m];
  let v = 0;
  if (M.again) { const l = feeders(st, at).map((k) => GOOD[s.slots[k].m] ?? (s.slots[k].m ? 0 : -3)); v += l.length ? Math.max(...l) * 2 : -9; }
  const outs = [...(M.out ?? []), ...(M.kinds ? [M.kinds] : []), ...(M.dawn ? [M.dawn] : []), ...(M.sweep ? [M.sweep] : []), ...(M.burn ? [M.burn] : [])].map((x) => x[0]);
  const next = pathFrom(st, at);
  for (const c of outs) if (next.some((k) => ms(k)?.need?.[0] === c)) v += 2;
  if (M.hold) v += next.filter((k) => ms(k)).length;
  if (M.need) s.slots.forEach((_, k) => { if (ms(k) && pathFrom(st, k).includes(at) && (ms(k).out ?? []).some(([c]) => c === M.need[0])) v += 1.5; });
  // 引く機械の手前で、その力を横取りしない
  if (M.need && !M.draw && next.some((k) => ms(k)?.draw && ms(k).need[0] === M.need[0])) v -= 2;
  return v;
}

// 次の手
export function choose(s, p) {
  if (s.pend) {
    const total = rest(s) + s.hand.length + s.played.length;
    const c = [...s.hand].filter((x) => x.k in WEAK).sort((a, b) => WEAK[a.k] - WEAK[b.k])[0];
    return { a: 'burn', u: c && (c.k === 'soot' || total > p.thin) ? c.u : null };
  }
  const gear = s.hand.find((c) => c.k === 'gear');
  if (gear) {
    // fit 台までは機械に付け、そのあとは納める
    const on = s.slots.filter((x) => x.gear).length;
    const list = (p.fitOrder ?? FIT).flatMap((m) => s.slots.flatMap((x, at) => (x.m === m && !x.gear ? [at] : [])));
    const put = list.length ? { a: 'gear', u: gear.u, at: list[0] } : null;
    if (put && on < p.fit) return put;
    if (canAct(s, { a: 'gear', u: gear.u })) return { a: 'gear', u: gear.u };
    if (put) return put;
  }
  // まっすぐな札を出す。雷の札があるなら先に（はずみ車を先に回すため）
  const plain = s.hand.filter((c) => canAct(s, { a: 'play', u: c.u }));
  const spinner = s.slots.some((x) => x.m && MACHINES[x.m].spin);
  const order = (c) => (CARDS[c.k].give?.t ? (spinner ? 0 : 2) : CARDS[c.k].draw ? 1 : CARDS[c.k].echo ? (s.last && powerOf(s.last) >= 2 ? -1 : 8) : CARDS[c.k].per ? 9 : 3);
  plain.sort((a, b) => order(a) - order(b));
  if (plain.length && spinner && order(plain[0]) > 0) {
    const at = s.slots.findIndex((x) => x.m && MACHINES[x.m].spin);
    const need = MACHINES[s.slots[at].m].need;
    if (s.pool[need[0]] + s.slots[at].have >= need[1] && s.hand.length + Math.min(rest(s), 6) >= p.spinAt + 2) return { a: 'pour', at };
  }
  // 手引書は、機械が動いてから。先に動かせる物があれば後回し
  const book = plain.length && CARDS[plain[0].k].drawKinds && kindsRun(s) < 3 && !p.late ? plain.find((c) => !CARDS[c.k].drawKinds) : plain[0];
  if (book && !(CARDS[book.k].drawKinds && kindsRun(s) === 0)) return { a: 'play', u: book.u };
  const plan = s.hand.find((c) => CARDS[c.k].kind === 'plan');
  if (plan) {
    const m = CARDS[plan.k].build;
    const pl = p.places?.[m] ?? p.place.map((i, j) => [i, siteScore(s, stageOf(s.stage), i, m) - j * 0.01]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
    const at = pl.find((i) => s.slots[i] && !s.slots[i].m);
    if (at != null) return { a: 'play', u: plan.u, at };
  }
  const go = burst(s, p.goal);
  if (go) return go[0];
  // 力の使い道：注ぐ・取る・油さし のうち、値が一番上がる手
  const w = { avg: avg(s) };
  const v0 = value(s, p, w);
  let best = null;
  const tryIt = (a, extra = 0) => {
    if (!canAct(s, a)) return;
    const v = value(quiet(s, a), p, w) + extra - v0;
    if (v > 0.01 && (!best || v > best.v)) best = { v, a };
  };
  s.slots.forEach((x, at) => { if (x.m) tryIt({ a: 'pour', at }, specOf(x).copy && s.last ? powerOf(s.last) + 1.5 : specOf(x).take ? 1.5 : 0); });
  for (const c of s.hand) if (CARDS[c.k].drawKinds) tryIt({ a: 'play', u: c.u }, 0.1);
  for (const c of s.hand) if (CARDS[c.k].target === 'fire') s.slots.forEach((x, at) => { if (x.m) tryIt({ a: 'play', u: c.u, at }, 1.2); });
  const left = stageOf(s.stage).turns - s.turn;
  for (const k of Object.keys(s.shelf)) {
    const n = owned(s, k) + (CARDS[k].build ? s.slots.filter((x) => x.m === CARDS[k].build).length : 0);
    const room = CARDS[k].build ? s.slots.some((x) => !x.m) : true;
    if (left < 1 || !room) continue;
    const want = (p.want[k] ?? 0) - n * (CARDS[k].build ? 2.5 : 0.9);
    const cost = Object.values(CARDS[k].cost).reduce((a, b) => a + b, 0);
    if (want > 0) tryIt({ a: 'buy', k }, cost + want);
  }
  if (best) return best.a;
  const any = plain[0];
  return any ? { a: 'play', u: any.u } : { a: 'end' };
}

export function playThrough(stageId, seed = 1, policy = basePolicy(stageId), maxActs = 4000) {
  let s = newGame(stageId, seed);
  const segs = [];
  const bought = {};
  const built = {};
  let acts = 0;
  let fire = [];
  reach.best = 0;
  while (!isOver(s) && acts < maxActs) {
    const a = choose(s, policy);
    const i = s.turn - 1;
    segs[i] ??= { name: `${i + 1}手番`, turns: 0, plays: 0, runs: 0, actions: {} };
    const add = (k) => { segs[i].actions[k] = (segs[i].actions[k] ?? 0) + 1; };
    if (a.a === 'buy') { add(`取る:${CARDS[a.k].name}`); bought[a.k] = (bought[a.k] ?? 0) + 1; }
    if (a.a === 'play') {
      const k = s.hand.find((c) => c.u === a.u).k;
      segs[i].plays++;
      if (CARDS[k].kind === 'plan') { add(`建てる:${MACHINES[CARDS[k].build].name}`); built[`${CARDS[k].build}@${a.at}`] = 1; }
    }
    if (a.a === 'pour' && a.at !== 'E') add(`注ぐ:${MACHINES[s.slots[a.at].m].name}`);
    if (a.a === 'gear') add(a.at == null ? '歯車を納める' : `歯車を付ける:${MACHINES[s.slots[a.at].m].name}`);
    const before = s;
    s = quiet(s, a);
    if (s === before) throw new Error(`できない手：${JSON.stringify(a)}`);
    segs[i].turns++;
    segs[i].runs += s.stats.runs - before.stats.runs;
    fire[i] = Math.max(fire[i] ?? 0, s.eng.f);
    acts++;
  }
  return { win: s.over === 'win', goal: s.won, turn: s.turn, acts, fire, stats: s.stats, segs, bought, built, end: s, reach: policy.goal === 'gears' ? s.gears / (goalsOf(s).gears || 1) : reach.best };
}
