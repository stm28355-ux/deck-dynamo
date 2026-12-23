// 探すボット：方針（欲しい札・建てる台・目指す道）を少しずつ変え、早く起動できる方針を探す。数字を合わせるための道具。
// node tools/search.mjs <航路> [--rounds 200] [--seeds 24] [--goal mass|trio|gears]
import { STAGES, stageOf } from '../src/core/stages.js';
import { basePolicy, playThrough } from '../src/core/bot.js';
import { CARDS } from '../src/core/content.js';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ids = process.argv[2] && !process.argv[2].startsWith('--') ? [process.argv[2]] : STAGES.map((x) => x.id);
const rounds = Number(arg('--rounds', 200));
const seeds = Number(arg('--seeds', 24));
let r = 12345;
const rnd = () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216; };
const pick = (a) => a[Math.floor(rnd() * a.length)];

export function score(id, p, from, n) {
  let win = 0; let turn = 0; const goals = {}; const buy = {}; let plays = 0; let runs = 0; const per = [];
  const T = stageOf(id).turns;
  for (let i = 0; i < n; i++) {
    const g = playThrough(id, from + i, p);
    if (g.win) { win++; turn += g.turn; goals[g.goal] = (goals[g.goal] ?? 0) + 1; } else turn += T + 1 + (1 - Math.min(1, g.reach));
    for (const [k, v] of Object.entries(g.bought)) buy[k] = (buy[k] ?? 0) + v / n;
    g.segs.forEach((x, j) => { per[j] ??= { n: 0, p: 0, r: 0 }; per[j].n++; per[j].p += x.plays; per[j].r += x.runs; }); plays += g.stats.bestPlays / n; runs += g.stats.runs / n;
  }
  return { avg: turn / n, win: win / n, goals, buy, plays, runs, per: per.map((x) => `${(x.p / x.n).toFixed(0)}/${(x.r / x.n).toFixed(0)}`).join(' ') };
}
export function mutate(p, id) {
  const q = structuredClone(p);
  const ks = Object.keys(q.want);
  for (let i = 0; i < 1 + Math.floor(rnd() * 3); i++) {
    const x = rnd();
    if (x < 0.5) q.want[pick(ks)] = pick([0, 0, 1, 2, 3, 4, 5, 6, 8, 10]);
    else if (x < 0.62) { const a = Math.floor(rnd() * q.place.length); const b = Math.floor(rnd() * q.place.length); [q.place[a], q.place[b]] = [q.place[b], q.place[a]]; }
    else if (x < 0.9 && ks.some((k) => CARDS[k].build)) q.places = { ...(q.places ?? {}), [pick(ks.filter((k) => CARDS[k].build)).replace(/^p(.)/, (_, c) => c.toLowerCase())]: q.place.map((_, i) => i).sort(() => rnd() - 0.5) };
    else if (x < 0.95) q.spinAt = pick([2, 3, 4, 5, 6, 7]);
    else if (x < 0.96) q.fit = pick([0, 0, 1, 2, 3, 9]);
    else if (x < 0.985) q.dig = pick([0, 0.3, 0.6, 1, 1.5, 2.5]);
    else q.thin = pick([5, 6, 7, 8, 9, 12, 99]);
  }
  return q;
}
export function search(id, goal, n = rounds) {
  let best = { p: { ...basePolicy(id), goal } };
  best.r = score(id, best.p, 1, seeds);
  for (let i = 0; i < n; i++) {
    const p = i % 25 === 24 ? mutate(mutate(mutate(best.p, id), id), id) : mutate(best.p, id);
    const res = score(id, p, 1, seeds);
    if (res.avg < best.r.avg) best = { p, r: res };
  }
  best.check = score(id, best.p, 1000, 100);
  return best;
}
const short = process.argv.includes('--short');
const show = (x) => short ? `${x.avg.toFixed(2)}手番 ${(x.win * 100).toFixed(0)}% 札${x.plays.toFixed(0)} 機${x.runs.toFixed(0)} | ${x.per}` : `平均 ${x.avg.toFixed(2)} 手番・勝ち ${(x.win * 100).toFixed(0)}%・道 ${JSON.stringify(x.goals)}・1手番の札の最多 ${x.plays.toFixed(1)}・動いた ${x.runs.toFixed(0)}\n    手番ごとの 札/機械 ${x.per}`;
if (process.argv[1].endsWith('search.mjs')) {
  for (const id of ids) {
    const st = stageOf(id);
    const only = arg('--only', null); // その道だけを開けて測る
    if (only) { if (!st.goals[only]) continue; st.goals = { [only]: Number(arg('--need', st.goals[only])) }; }
    console.log(`\n■ ${st.name}（${st.turns}手番）${JSON.stringify(st.goals)}`);
    console.log(`  何でも同じくらい欲しい人：${show(score(id, basePolicy(id), 1000, 100))}`);
    for (const goal of arg('--goal', null) ? [arg('--goal')] : Object.keys(st.goals)) {
      const b = search(id, goal);
      console.log(`  探した方針（${goal}）：${show(b.check)}`);
      console.log(`    取った札 ${Object.entries(b.check.buy).sort((a, c) => c[1] - a[1]).map(([k, v]) => `${CARDS[k].name}${v.toFixed(1)}`).join('・')}`);
      if (!short) console.log(`    引く気 ${b.p.dig} 付ける歯車 ${b.p.fit} 台の順 ${b.p.place.join('')} ${JSON.stringify(b.p.places ?? {})}`);
    }
  }
}
