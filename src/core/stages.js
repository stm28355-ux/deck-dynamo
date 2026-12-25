// 航路（面）の表。盤の形・最初の機械・荷棚・起動の道は、航路ごとに決まっている（運はない）。
// slots：x は左から右（0〜）、y は上から下。to は管の先の台（'E' は主機関）。m は最初からある機械。
// goals：開いている道。mass＝1手番で火を n／trio＝1手番で3色を n ずつ／gears＝歯車を n 枚納める
// 自由な遊びの航路は、盤と種と速さから作る（freeStage）。荷棚の組み合わせは出発の前に全部見える。
import { CARDS, START_DECK } from './content.js';
import { rand } from './rng.js';

const S = (x, y, to, m = null) => ({ x, y, to, m });
const start = (f, s, t) => [...Array(f).fill('spark'), ...Array(s).fill('mist'), ...Array(t).fill('static')];

export const STAGES = [
  {
    id: 'calm', name: '朝なぎの港', turns: 10, cols: 4, rows: 2,
    slots: [S(0, 0, 1, 'boiler'), S(1, 0, 2, 'winch'), S(2, 0, 3), S(3, 0.5, 'E'), S(2, 1, 3)],
    deck: START_DECK,
    shelf: { coal: 5, jar: 5, prism: 4, pArc: 1, pOverheat: 1 },
    goals: { mass: 16 },
  },
  {
    // 長い管：どの機械から注ぐと、どこまでつながるか
    id: 'bell', name: '鐘つき塔', turns: 9, cols: 4, rows: 2,
    slots: [S(0, 0, 1, 'boiler'), S(1, 0, 2, 'dynamo'), S(2, 0, 3, 'arc'), S(3, 0.5, 'E'), S(0, 1, 5, 'boiler'), S(1, 1, 6, 'winch'), S(2, 1, 3)],
    deck: START_DECK,
    shelf: { coal: 5, jar: 5, bolt: 4, valve: 3, pDynamo: 1, pArc: 1, pOverheat: 1 },
    goals: { mass: 56 },
  },
  {
    // 取った札をすぐ使える機械がある：今注ぐか、荷棚で取るか
    id: 'crane', name: '荷揚げの島', turns: 9, cols: 4, rows: 2,
    slots: [S(0, 0, 1, 'dynamo'), S(1, 0, 2, 'sorter'), S(2, 0, 3), S(3, 0.5, 'E'), S(0, 1, 5), S(1, 1, 6, 'winch'), S(2, 1, 3)],
    deck: start(2, 5, 3),
    shelf: { coal: 5, jar: 5, bolt: 5, oil: 4, oiler: 2, wind: 2, pArc: 1, pOverheat: 1, pCopier: 1 },
    goals: { mass: 44 },
  },
  {
    // 札を引く機械を回しきる：枚数がそのまま火になる
    id: 'mill', name: '風車の丘', turns: 10, cols: 4, rows: 2,
    slots: [S(0, 0, 1, 'wheel'), S(1, 0, 2, 'winch'), S(2, 0, 5), S(0, 1, 1), S(1, 1, 6, 'flywheel'), S(3, 0.5, 'E'), S(2, 1, 5)],
    deck: start(3, 3, 4),
    shelf: { coal: 4, jar: 5, bolt: 5, valve: 4, rivet: 4, sail: 3, wind: 2, pArc: 1, pCam: 1, pWheel: 1 },
    goals: { mass: 44 },
  },
  {
    // ほとんど空の盤：どの台に何を建てるか。設計図で山が軽くなる
    id: 'yard', name: '浮きドック', turns: 12, cols: 4, rows: 3,
    slots: [S(0, 0, 1), S(1, 0, 4), S(0, 1, 3, 'scrap'), S(1, 1, 4), S(2, 1, 7, 'winch'), S(0, 2, 6), S(1, 2, 4), S(3, 1, 'E')],
    deck: [...START_DECK, 'pBoiler', 'pDynamo', 'pArc'],
    shelf: { coal: 5, jar: 5, tongs: 3, bolt: 5, pDynamo: 1, pArc: 1, pOverheat: 1, pWhistle: 1, pCam: 1, pBoiler: 1 },
    goals: { mass: 44 },
  },
  {
    id: 'rift', name: '雲の切れ間', turns: 10, cols: 4, rows: 2,
    slots: [S(0, 0, 1), S(1, 0, 2), S(2, 0, 6, 'winch'), S(0, 1, 4, 'splitter'), S(1, 1, 5), S(2, 1, 6), S(3, 0.5, 'E')],
    deck: START_DECK,
    shelf: { coal: 5, jar: 5, bolt: 5, prism: 4, tongs: 3, echo: 3, pBoiler: 1, pTank: 1, pOverheat: 1, pFlywheel: 1 },
    goals: { mass: 60, trio: 16 },
  },
  {
    // 歯車を機械に付けるか、納めるか。すすとのつきあい
    id: 'soot', name: 'すすの谷', turns: 12, cols: 4, rows: 3,
    slots: [S(0, 0, 1, 'dynamo'), S(1, 0, 2, 'lathe'), S(2, 0, 8), S(0, 1, 4, 'sweeper'), S(1, 1, 5), S(2, 1, 8, 'winch'), S(0, 2, 7), S(1, 2, 5, 'overheat'), S(3, 1, 'E')],
    deck: [...START_DECK, 'soot', 'soot'],
    shelf: { coal: 5, jar: 5, bolt: 5, broom: 2, manual: 3, oiler: 2, pDynamo: 1, pBoiler: 1, pScrap: 1, pArc: 1 },
    goals: { mass: 32, gears: 7 },
  },
  {
    id: 'dusk', name: '夕焼けの関所', turns: 13, cols: 4, rows: 3,
    slots: [S(0, 0, 1, 'boiler'), S(1, 0, 2), S(2, 0.5, 8, 'winch'), S(0, 1, 4), S(1, 1, 2), S(0, 2, 6), S(1, 2, 7), S(2, 2, 8), S(3, 1, 'E')],
    deck: START_DECK,
    shelf: { coal: 5, jar: 5, bolt: 5, tongs: 3, oiler: 2, pSplitter: 1, pDynamo: 2, pOverheat: 1, pTank: 1, pLathe: 1 },
    goals: { mass: 52, trio: 14, gears: 10 },
  },
];

// ---- 自由な遊び ----
// 盤は5つから選ぶ。始めの機械はボイラーと巻き上げ機だけ
export const BOARDS = [
  { id: 'line', name: '一本道', goals: { mass: 34, trio: 6, gears: 4 }, cols: 4, rows: 2, slots: [S(0, 0, 1, 'boiler'), S(1, 0, 2), S(2, 0, 3), S(3, 0, 4), S(3, 1, 'E'), S(0, 1, 6), S(1, 1, 7, 'winch'), S(2, 1, 4)] },
  { id: 'fork', name: '合わせ川', goals: { mass: 30, trio: 6, gears: 4 }, cols: 4, rows: 3, slots: [S(0, 0, 1, 'boiler'), S(1, 0, 2), S(2, 0, 6), S(0, 2, 4), S(1, 2, 5), S(2, 2, 6), S(3, 1, 'E'), S(1, 1, 8, 'winch'), S(2, 1, 6)] },
  { id: 'comb', name: 'くしの歯', goals: { mass: 56, trio: 8, gears: 5 }, cols: 4, rows: 3, slots: [S(0, 0, 1), S(1, 0, 4), S(0, 1, 3, 'boiler'), S(1, 1, 4), S(2, 1, 7, 'winch'), S(0, 2, 6), S(1, 2, 4), S(3, 1, 'E')] },
  { id: 'rows', name: '三段の甲板', goals: { mass: 34, trio: 6, gears: 4 }, cols: 4, rows: 3, slots: [S(0, 0, 1, 'boiler'), S(1, 0, 2), S(2, 0, 9), S(0, 1, 4), S(1, 1, 5, 'winch'), S(2, 1, 9), S(0, 2, 7), S(1, 2, 8), S(2, 2, 9), S(3, 1, 'E')] },
  { id: 'gate', name: '二つの口', goals: { mass: 32, trio: 6, gears: 4 }, cols: 4, rows: 2, slots: [S(0, 0, 1, 'boiler'), S(1, 0, 2), S(2, 0, 3), S(3, 0, 'E'), S(0, 1, 5), S(1, 1, 6, 'winch'), S(2, 1, 7), S(3, 1, 'E')] },
];
export const PACES = { slow: { name: 'ゆっくり', turns: 14 }, mid: { name: 'ふつう', turns: 12 }, fast: { name: 'いそぎ', turns: 10 } };
const SUPPLY = { power: 5, work: 3, plan: 1 };

const cache = new Map();
export const freeId = (board, code, pace) => `free:${board}:${code}:${pace}`;
export function freeStage(id) {
  if (cache.has(id)) return cache.get(id);
  const [, board, code, pace] = id.split(':');
  const b = BOARDS.find((x) => x.id === board);
  let r = Number(code) * 7919 + 13;
  const pick = (list, n) => { const l = [...list]; const out = []; while (out.length < n && l.length) { const [v, next] = rand(r); r = next; out.push(l.splice(Math.floor(v * l.length), 1)[0]); } return out; };
  const all = Object.keys(CARDS).filter((k) => CARDS[k].cost);
  const of = (kind) => all.filter((k) => CARDS[k].kind === kind);
  // 3色のどれかを出す札を2〜3、働き3、設計図4〜5。最初の3色の札があるので、どの組み合わせでも払える
  const chosen = [...pick(of('power'), 3), ...pick(of('work').filter((k) => k !== 'broom'), 3), ...pick(of('plan').filter((k) => k !== 'pSweeper' && !(k === 'pWinch' && b.id === 'comb')), 4)];
  const soot = chosen.some((k) => CARDS[k].soot || (CARDS[k].build === 'overheat'));
  // すすが出る組み合わせの時だけ、すすの相棒を混ぜる
  if (soot && chosen.includes('valve') && code % 2) chosen[chosen.indexOf('valve')] = 'broom';
  if (soot) { const i = chosen.findLastIndex((k) => CARDS[k].kind === 'plan' && k !== 'pOverheat'); const [v, next] = rand(r); r = next; if (v < 0.5) chosen[i] = 'pSweeper'; }
  const order = Object.keys(CARDS);
  const shelf = Object.fromEntries(chosen.sort((a, c) => order.indexOf(a) - order.indexOf(c)).map((k) => [k, SUPPLY[CARDS[k].kind] + (['pDynamo', 'pArc', 'pBoiler'].includes(k) ? 1 : 0)]));
  const goals = { mass: b.goals.mass, trio: b.goals.trio, ...(shelf.pLathe ? { gears: b.goals.gears } : {}) };
  const st = { id, free: true, board, code: Number(code), pace, name: `自由な空・${b.name}`, turns: PACES[pace].turns, cols: b.cols, rows: b.rows, slots: b.slots, deck: START_DECK, shelf, goals };
  cache.set(id, st);
  return st;
}

export const stageOf = (id) => STAGES.find((x) => x.id === id) ?? (id.startsWith('free:') ? freeStage(id) : undefined);

// 台 i から先へたどった順（主機関は 'E'）
export function pathFrom(stage, i) {
  const out = [];
  for (let k = stage.slots[i].to; k !== 'E'; k = stage.slots[k].to) out.push(k);
  return out;
}
// 台 i へ管がつながっている、すぐ手前の台
export const feeders = (stage, i) => stage.slots.flatMap((x, k) => (x.to === i ? [k] : []));
