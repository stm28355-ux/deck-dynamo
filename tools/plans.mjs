// 航路ごとの荷棚の物の値打ち：「必ず取る人」と「取らない人」で、起動の手番の差を出す（＋なら取ると早い）。
// 0.3 手番より遅くなるだけの物は、その航路に置く理由が薄い。 node tools/plans.mjs [--part 0/16] [--stage mill] [--all]（--all は設計図のほかの札も）
import { basePolicy } from '../src/core/bot.js';
import { CARDS } from '../src/core/content.js';
import { STAGES } from '../src/core/stages.js';
import { mutate, score } from './search.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const [part, parts] = arg('--part', '0/1').split('/').map(Number);
const only = arg('--stage', '');
const all = process.argv.includes('--all');
const jobs = STAGES.filter((s) => !only || s.id === only).flatMap((s) => Object.keys(s.shelf).filter((k) => all || CARDS[k].build).map((k) => [s, k]));
for (const [st, k] of jobs.filter((_, i) => i % parts === part)) {
  const best = (w) => {
    let b = null;
    for (const goal of Object.keys(st.goals)) {
      let mine = null;
      for (let i = 0; i < 24; i++) {
        const p = i ? mutate(mine.p, st.id) : { ...basePolicy(st.id), goal };
        p.goal = goal; p.want[k] = w;
        const r = score(st.id, p, 1, 10);
        if (!mine || r.avg < mine.avg) mine = { avg: r.avg, p, goal, n: r.buy[k] ?? 0 };
      }
      if (!b || mine.avg < b.avg) b = mine;
    }
    return b;
  };
  const yes = best(14);
  const no = best(-99);
  const d = no.avg - yes.avg;
  console.log(`${st.name}\t${d >= 0 ? '＋' : '−'}${Math.abs(d).toFixed(2)}\t取った ${yes.n.toFixed(1)}\t${CARDS[k].name}`);
}
