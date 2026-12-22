// 通しのボットを航路ごとに回し、勝ち・手番・使われ方を出す。--mono <ファイル> で単調さの記録も書く。
// node tools/bot.mjs [--seeds 40] [--mono <scratchpad>/mono.json]
import { writeFileSync } from 'node:fs';
import { basePolicy, playThrough } from '../src/core/bot.js';
import { STAGES } from '../src/core/stages.js';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const seeds = Number(arg('--seeds', 40));
const mono = arg('--mono', null);
const segments = [];
for (const st of STAGES) {
  const runs = Array.from({ length: seeds }, (_, i) => playThrough(st.id, i + 1, basePolicy(st.id)));
  const won = runs.filter((r) => r.win);
  const avg = (f, l = runs) => (l.reduce((a, r) => a + f(r), 0) / (l.length || 1)).toFixed(1);
  console.log(`${st.name}：起動 ${won.length}/${seeds}、平均 ${avg((r) => r.turn, won)} 手番、押す数 ${avg((r) => r.acts)}、1手番の札の最多 ${avg((r) => r.stats.bestPlays)}、火の最大 ${avg((r) => r.stats.bestFire)}`);
  const actions = {};
  for (const r of runs) for (const g of r.segs) for (const [k, v] of Object.entries(g.actions)) actions[k] = (actions[k] ?? 0) + v;
  segments.push({ name: st.name, actions });
}
if (mono) {
  writeFileSync(mono, JSON.stringify({ game: 'Deck Dynamo', unit: '航路', segments }, null, 1));
  console.log(`単調さの記録：${mono}`);
}
