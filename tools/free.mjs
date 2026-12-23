// 自由な遊びの釣り合い：盤ごとに、荷棚の組み合わせをいくつか作り、道ごとの早い手番を測る。
// bash tools/free.sh（盤5つ×組を4つに分けて同時に測り、最後に1つの表にする）
// node tools/free.mjs <盤> --code 番号 → 1組ぶんの結果を1行の JSON で出す ／ node tools/free.mjs --sum < 行 → 表
import { basePolicy } from '../src/core/bot.js';
import { freeId, freeStage } from '../src/core/stages.js';
import { mutate, score } from './search.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
if (process.argv.includes('--sum')) {
  let text = '';
  for await (const x of process.stdin) text += x;
  const rows = text.trim().split('\n').map((l) => JSON.parse(l));
  for (const board of [...new Set(rows.map((r) => r.board))]) {
    const list = rows.filter((r) => r.board === board);
    const goals = [...new Set(list.flatMap((r) => Object.keys(r.avg)))];
    const line = goals.map((g) => { const l = list.filter((r) => r.avg[g]).map((r) => r.avg[g]); return `${g} ${(l.reduce((a, b) => a + b, 0) / l.length).toFixed(1)}（${Math.min(...l).toFixed(1)}〜${Math.max(...l).toFixed(1)}）`; }).join('  ');
    const best = list.map((r) => Object.entries(r.avg).sort((a, b) => a[1] - b[1])[0]);
    const first = {};
    for (const [g] of best) first[g] = (first[g] ?? 0) + 1;
    console.log(`${board}\t${line}\n\t一番早い道 ${JSON.stringify(first)}　その平均 ${(best.reduce((a, b) => a + b[1], 0) / best.length).toFixed(1)}手番　11手番を越える組 ${best.filter((b) => b[1] > 11).map((_, i) => i).length}/${list.length}`);
  }
} else {
  const board = process.argv[2];
  for (const code of arg('--code', '1').split(',').map(Number)) {
    const id = freeId(board, code, 'mid');
    const st = freeStage(id);
    const all = { ...st.goals };
    const avg = {};
    for (const goal of Object.keys(all)) {
      st.goals = { [goal]: all[goal] };
      let b = { p: { ...basePolicy(id), goal } };
      b.r = score(id, b.p, 1, 8);
      for (let i = 0; i < Number(arg('--rounds', 40)); i++) { const p = mutate(b.p, id); const r = score(id, p, 1, 8); if (r.avg < b.r.avg) b = { p, r }; }
      avg[goal] = b.r.avg;
    }
    st.goals = all;
    console.log(JSON.stringify({ board, code, avg }));
  }
}
