// 中身の表：力・機械・札。数はここに1回だけ書き、画面・用語集・テストは表から作る。
// 力は3つ：f 火・s 蒸気・t 雷。

export const COLORS = ['f', 's', 't'];
export const POWER = { f: { name: '火' }, s: { name: '蒸気' }, t: { name: '雷' } };

// ---- 機械 ----
// need：たまると動く色と量（null は力を受け取らない機械）。動くたびに out（下手の管へ流す）・draw（札を引く）などが起きる。
// up：歯車を付けた時に変わる所（1台に1枚まで。ずっと続く）
export const MACHINES = {
  boiler: { name: 'ボイラー', need: ['f', 2], out: [['s', 3]], up: { out: [['s', 4]] } },
  winch: { name: '巻き上げ機', need: ['s', 2], draw: 2, up: { draw: 3 } },
  dynamo: { name: '発電機', need: ['s', 2], out: [['t', 3]], up: { out: [['t', 4]] } },
  arc: { name: 'アーク炉', need: ['t', 2], out: [['f', 3]], up: { out: [['f', 4]] } },
  overheat: { name: '溶鉱炉', need: ['f', 3], out: [['f', 6]], soot: 1, up: { out: [['f', 8]] } },
  flywheel: { name: 'はずみ車', need: ['t', 3], spin: ['f', 1], up: { spin: ['f', 2] } },
  splitter: { name: '三つ又管', need: ['t', 2], out: [['f', 2], ['s', 2], ['t', 2]], up: { out: [['f', 3], ['s', 3], ['t', 3]] } },
  lathe: { name: '旋盤', need: ['t', 3], make: 'gear', up: { draw: 1 } },
  scrap: { name: 'くず炉', need: ['f', 1], burn: ['f', 2], burnSoot: ['f', 4], up: { burn: ['f', 3], burnSoot: ['f', 6] } },
  sweeper: { name: 'すす取り', need: ['s', 1], sweep: ['f', 4], up: { sweep: ['f', 6] } },
  whistle: { name: '汽笛', need: ['s', 2], kinds: ['f', 1], up: { kinds: ['f', 2] } },
  cam: { name: 'カム', need: ['t', 2], again: true, up: { draw: 1 } },
  sorter: { name: '仕分け機', need: ['t', 1], take: 1, up: { take: 2 } },
  copier: { name: '写し機', need: ['t', 3], copy: 1, up: { copy: 2 } },
  wheel: { name: '風車', need: null, dawn: ['s', 2], up: { dawn: ['s', 4] } },
  tank: { name: '蓄圧タンク', need: null, hold: 12, up: { hold: 24 } },
};
// 台にある機械の今の力（歯車が付いていれば up を重ねる）
export const specOf = (x) => (x.gear ? { ...MACHINES[x.m], ...MACHINES[x.m].up } : MACHINES[x.m]);

// ---- 札 ----
// give：出すと力だめに入る力。draw：引く枚数。cost：荷棚から取るときに払う力
export const CARDS = {
  // 最初から持っている札
  spark: { name: '火花', kind: 'power', give: { f: 1 } },
  mist: { name: '湯気', kind: 'power', give: { s: 1 } },
  static: { name: '静電気', kind: 'power', give: { t: 1 } },
  // 荷棚の札：力
  coal: { name: '石炭', kind: 'power', give: { f: 2 }, cost: { f: 2 } },
  jar: { name: '蒸気びん', kind: 'power', give: { s: 2 }, cost: { s: 2 } },
  bolt: { name: '稲妻びん', kind: 'power', give: { t: 2 }, cost: { t: 2 } },
  prism: { name: '三色ガラス', kind: 'power', give: { f: 1, s: 1, t: 1 }, cost: { f: 1, s: 1, t: 1 } },
  oil: { name: '油つぼ', kind: 'power', give: { f: 4 }, soot: 1, cost: { f: 3 } },
  // 荷棚の札：働き
  valve: { name: '予備の弁', kind: 'work', draw: 2, cost: { s: 2 } },
  tongs: { name: '火ばさみ', kind: 'work', scrap: { f: 1 }, draw: 1, cost: { f: 1, t: 1 } },
  oiler: { name: '油さし', kind: 'work', target: 'fire', cost: { s: 2, t: 2 } },
  wind: { name: '追い風', kind: 'work', twice: 1, draw: 1, cost: { s: 1, t: 1 } },
  rivet: { name: '早打ちリベット', kind: 'work', per: ['f', 2], cost: { f: 2 } },
  echo: { name: 'こだま', kind: 'work', echo: true, cost: { t: 1 } },
  sail: { name: '帆布', kind: 'work', next: 2, give: { s: 1 }, cost: { s: 2 } },
  manual: { name: '手引書', kind: 'work', drawKinds: 4, cost: { s: 1, t: 1 } },
  broom: { name: 'ほうき', kind: 'work', broom: true, draw: 1, cost: { s: 2 } },
  // 設計図：機械が建つと、札は山から抜ける
  pBoiler: { name: 'ボイラーの設計図', kind: 'plan', build: 'boiler', cost: { f: 2, s: 1 } },
  pWinch: { name: '巻き上げ機の設計図', kind: 'plan', build: 'winch', cost: { s: 3, t: 1 } },
  pDynamo: { name: '発電機の設計図', kind: 'plan', build: 'dynamo', cost: { s: 2, t: 1 } },
  pArc: { name: 'アーク炉の設計図', kind: 'plan', build: 'arc', cost: { f: 1, t: 2 } },
  pOverheat: { name: '溶鉱炉の設計図', kind: 'plan', build: 'overheat', cost: { f: 4, t: 1 } },
  pFlywheel: { name: 'はずみ車の設計図', kind: 'plan', build: 'flywheel', cost: { s: 1, t: 3 } },
  pSplitter: { name: '三つ又管の設計図', kind: 'plan', build: 'splitter', cost: { f: 1, s: 1, t: 1 } },
  pLathe: { name: '旋盤の設計図', kind: 'plan', build: 'lathe', cost: { f: 1, t: 2 } },
  pScrap: { name: 'くず炉の設計図', kind: 'plan', build: 'scrap', cost: { f: 2 } },
  pSweeper: { name: 'すす取りの設計図', kind: 'plan', build: 'sweeper', cost: { f: 1, s: 2 } },
  pWhistle: { name: '汽笛の設計図', kind: 'plan', build: 'whistle', cost: { f: 1, s: 3 } },
  pCam: { name: 'カムの設計図', kind: 'plan', build: 'cam', cost: { f: 1, s: 1, t: 2 } },
  pSorter: { name: '仕分け機の設計図', kind: 'plan', build: 'sorter', cost: { s: 1, t: 2 } },
  pCopier: { name: '写し機の設計図', kind: 'plan', build: 'copier', cost: { t: 3 } },
  pWheel: { name: '風車の設計図', kind: 'plan', build: 'wheel', cost: { s: 4 } },
  pTank: { name: '蓄圧タンクの設計図', kind: 'plan', build: 'tank', cost: { f: 1, s: 2 } },
  // 荷棚にない札（機械などが作る）
  gear: { name: '歯車', kind: 'part' },
  soot: { name: 'すす', kind: 'soot' },
};

export const START_DECK = ['spark', 'spark', 'spark', 'spark', 'mist', 'mist', 'mist', 'static', 'static', 'static'];
