// 札ごとの値打ち（手順16）：自由な遊びの荷棚で「必ず取る人」と「絶対に取らない人」を比べ、起動の手番の差を出す。
// 差が 0 に近い・マイナスの札は、選ぶ理由が薄い。 node tools/worth.mjs [--part 0/6] [--stages 8] [--rounds 12]
import { basePolicy } from '../src/core/bot.js';
import { CARDS } from '../src/core/content.js';
import { BOARDS, freeId, freeStage } from '../src/core/stages.js';
import { mutate, score } from './search.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const [part, parts] = arg('--part', '0/1').split('/').map(Number);
const want = Number(arg('--stages', 8));
const rounds = Number(arg('--rounds', 12));
const seeds = 8;
const cards = Object.keys(CARDS).filter((k) => CARDS[k].cost).filter((_, i) => i % parts === part);
for (const k of cards) {
  const diffs = []; let taken = 0;
  for (let code = 1; diffs.length < want && code < 900; code++) {
    const id = freeId(BOARDS[code % BOARDS.length].id, code, 'slow');
    const st = freeStage(id);
    if (!st.shelf[k]) continue;
    const best = (w) => {
      let b = null;
      for (const goal of Object.keys(st.goals)) {
        for (let i = 0; i < rounds; i++) {
          const p = i ? mutate(b?.goal === goal ? b.p : { ...basePolicy(id), goal }, id) : { ...basePolicy(id), goal };
          p.want[k] = w;
          const r = score(id, p, 1, seeds);
          if (!b || r.avg < b.avg) b = { avg: r.avg, p, goal, n: r.buy[k] ?? 0 };
        }
      }
      return b;
    };
    const yes = best(4);
    diffs.push(best(-99).avg - yes.avg);
    taken += yes.n;
  }
  const m = diffs.reduce((a, b) => a + b, 0) / diffs.length;
  console.log(`${m >= 0 ? '＋' : '−'}${Math.abs(m).toFixed(2)}\t得した組 ${diffs.filter((x) => x > 0.1).length}/${diffs.length}\t取った ${(taken / diffs.length).toFixed(1)}\t${CARDS[k].name}`);
}
