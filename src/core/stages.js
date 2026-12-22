// 航路（面）の表。盤の形・最初の機械・荷棚・起動の道は、航路ごとに決まっている（運はない）。
// slots：x は左から右（0〜）、y は上から下。to は管の先の台（'E' は主機関）。m は最初からある機械。
// goals：開いている道。mass＝1手番で火を n／trio＝1手番で3色を n ずつ／gears＝歯車を n 枚納める
import { START_DECK } from './content.js';

export const STAGES = [
  {
    id: 'calm', name: '朝なぎの港', turns: 8,
    cols: 4, rows: 2,
    slots: [
      { x: 0, y: 0, to: 1, m: 'boiler' }, { x: 1, y: 0, to: 2, m: 'winch' }, { x: 2, y: 0, to: 3, m: null },
      { x: 3, y: 0.5, to: 'E', m: null }, { x: 2, y: 1, to: 3, m: null },
    ],
    deck: START_DECK,
    shelf: { coal: 5, jar: 5, prism: 4, pArc: 1, pOverheat: 1 },
    goals: { mass: 16 },
  },
  {
    id: 'rift', name: '雲の切れ間', turns: 10,
    cols: 4, rows: 2,
    slots: [
      { x: 0, y: 0, to: 1, m: 'boiler' }, { x: 1, y: 0, to: 2, m: null }, { x: 2, y: 0, to: 6, m: 'winch' },
      { x: 0, y: 1, to: 4, m: null }, { x: 1, y: 1, to: 5, m: null }, { x: 2, y: 1, to: 6, m: null },
      { x: 3, y: 0.5, to: 'E', m: null },
    ],
    deck: START_DECK,
    shelf: { coal: 5, jar: 5, bolt: 5, valve: 4, tongs: 3, wind: 3, pArc: 1, pSplitter: 1, pOverheat: 1, pFlywheel: 1 },
    goals: { mass: 36, trio: 9 },
  },
  {
    id: 'dusk', name: '夕焼けの関所', turns: 12,
    cols: 4, rows: 3,
    slots: [
      { x: 0, y: 0, to: 1, m: 'boiler' }, { x: 1, y: 0, to: 2, m: null }, { x: 2, y: 0.5, to: 8, m: 'winch' },
      { x: 0, y: 1, to: 4, m: null }, { x: 1, y: 1, to: 2, m: null },
      { x: 0, y: 2, to: 6, m: null }, { x: 1, y: 2, to: 7, m: null }, { x: 2, y: 2, to: 8, m: null },
      { x: 3, y: 1, to: 'E', m: null },
    ],
    deck: START_DECK,
    shelf: { coal: 5, jar: 5, bolt: 5, tongs: 3, oiler: 3, pSplitter: 2, pDynamo: 2, pOverheat: 1, pFlywheel: 2, pLathe: 2 },
    goals: { mass: 60, trio: 13, gears: 6 },
  },
];

export const stageOf = (id) => STAGES.find((x) => x.id === id);

// 台 i から先へたどった順（主機関は 'E'）
export function pathFrom(stage, i) {
  const out = [];
  for (let k = stage.slots[i].to; k !== 'E'; k = stage.slots[k].to) out.push(k);
  return out;
}
