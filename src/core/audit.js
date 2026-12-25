// 見せる物の総点検（手順22）。遊ぶ人に見せる物が使える物だけか・余分がないか・決まりの前提が守られているかを調べる。
// 問題の一覧を返す。test/audit.test.js が「空であること」を見張る。
import { CARDS, COLORS, MACHINES } from './content.js';
import { BOARDS, PACES, STAGES, freeId, freeStage, pathFrom } from './stages.js';

export function auditShown() {
  const out = [];
  const names = new Set();
  for (const [id, x] of [...Object.entries(CARDS), ...Object.entries(MACHINES)]) {
    if (!x.name) out.push(`${id}：名前がない`);
    if (names.has(x.name)) out.push(`${x.name}：同じ名前が2つある`);
    names.add(x.name);
  }
  for (const [id, c] of Object.entries(CARDS)) {
    if (c.build && !MACHINES[c.build]) out.push(`${id}：建てる機械がない`);
    if (c.build && c.name !== `${MACHINES[c.build].name}の設計図`) out.push(`${id}：設計図の名前が機械と違う`);
    if (c.cost && !COLORS.some((k) => c.cost[k] > 0)) out.push(`${id}：払う力がない`);
  }
  const free = BOARDS.flatMap((b) => Array.from({ length: 30 }, (_, i) => freeStage(freeId(b.id, i + 1, Object.keys(PACES)[i % 3]))));
  for (const st of [...STAGES, ...free]) {
    const has = new Set(st.slots.map((x) => x.m).filter(Boolean));
    for (const k of Object.keys(st.shelf)) {
      if (!CARDS[k]?.cost) out.push(`${st.name}：${k} は荷棚に置けない`);
      if (CARDS[k]?.build) has.add(CARDS[k].build);
    }
    if (Object.keys(st.shelf).length > 10) out.push(`${st.name}：荷棚は10種まで`);
    // 管は輪にならず、必ず主機関に着く（1回の連鎖が必ず終わる）
    st.slots.forEach((_, i) => { if (pathFrom(st, i).length > st.slots.length) out.push(`${st.name}：台${i} の管が輪になっている`); });
    if (st.goals.gears && ![...has].some((m) => MACHINES[m].make === 'gear')) out.push(`${st.name}：歯車の道があるのに、歯車を作る機械がない`);
    // カムが2台あると、互いに動かし合って止まらない
    const cams = st.slots.filter((x) => x.m === 'cam').length + (st.shelf.pCam ?? 0) + st.deck.filter((k) => k === 'pCam').length;
    if (cams > 1) out.push(`${st.name}：カムは1台まで`);
    // 機械は何回でも動くので、2台目は、流す先に相手がいるか、別の管で力を受けられる時だけ意味がある（1.0.0。人が見つけた）
    for (const k of Object.keys(st.shelf)) if (CARDS[k].build && !usefulTwin(st, CARDS[k].build)) out.push(`${st.name}：${CARDS[k].name} は、建てても今ある機械と同じ働きしかしない`);
    // すすの相棒は、すすが出る航路だけに置く
    const makesSoot = st.deck.includes('soot') || Object.keys(st.shelf).some((k) => CARDS[k].soot) || [...has].some((m) => MACHINES[m].soot);
    if (!makesSoot && (has.has('sweeper') || st.shelf.broom)) out.push(`${st.name}：すすが出ないのに、すすを取る物がある`);
    // その航路で出せない色を払う札・使わない機械がないか
    const colors = new Set();
    for (const k of [...st.deck, ...Object.keys(st.shelf)]) for (const c of COLORS) if (CARDS[k].give?.[c] || CARDS[k].per?.[0] === c) colors.add(c);
    for (const k of Object.keys(st.shelf)) for (const c of COLORS) if (CARDS[k].cost[c] && !colors.has(c)) out.push(`${st.name}：${CARDS[k].name} の払う色が出せない`);
  }
  return out;
}

// 2台目に使い道があるか：始めの機械と同じ物を建てる時、力を作る機械の先に、今ある台には届かず、空いた台に届く物があるか
export function usefulTwin(st, m) {
  const M = MACHINES[m];
  const at = st.slots.flatMap((x, i) => (x.m === m ? [i] : []));
  if (!at.length || !M.need) return true;
  const outs = (id) => { const x = MACHINES[id]; return x.hold ? COLORS : [...(x.out ?? []), x.kinds, x.dawn, x.sweep, x.burn, x.spin].filter(Boolean).map((o) => o[0]); };
  // 流す先に受け取る機械（か、もう1回動かすカム）があるなら、建てる場所で働きが変わる
  const others = [...st.slots.map((x) => x.m), ...[...st.deck, ...Object.keys(st.shelf)].map((k) => CARDS[k].build)].filter((x) => x && x !== m);
  if (outs(m).length && others.some((x) => MACHINES[x].again || outs(m).includes(MACHINES[x].need?.[0]))) return true;
  const gives = (id) => outs(id).includes(M.need[0]);
  const later = [...st.deck, ...Object.keys(st.shelf)].map((k) => CARDS[k].build).filter(Boolean).some(gives);
  return st.slots.some((x, u) => {
    if (x.m ? !gives(x.m) : !later) return false;
    const path = pathFrom(st, u);
    return !path.some((k) => at.includes(k)) && path.some((k) => !st.slots[k].m);
  });
}
