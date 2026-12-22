// 中身の表：力・機械・札。数はここに1回だけ書き、画面・用語集・テストは表から作る。
// 力は3つ：f 火・s 蒸気・t 雷。

export const COLORS = ['f', 's', 't'];
export const POWER = { f: { name: '火' }, s: { name: '蒸気' }, t: { name: '雷' } };

// ---- 機械 ----
// need：たまると動く色と量。動くたびに out（下手の管へ流す）・draw（札を引く）などが起きる
export const MACHINES = {
  boiler: { name: 'ボイラー', need: ['f', 2], out: [['s', 3]] },
  winch: { name: '巻き上げ機', need: ['s', 2], draw: 2 },
  dynamo: { name: '発電機', need: ['s', 2], out: [['t', 3]] },
  arc: { name: 'アーク炉', need: ['t', 2], out: [['f', 3]] },
  overheat: { name: '過熱炉', need: ['f', 3], out: [['f', 6]], soot: 1 },
  flywheel: { name: 'はずみ車', need: ['t', 3], spin: ['f', 1] },
  splitter: { name: '三つ又管', need: ['t', 2], out: [['f', 2], ['s', 2], ['t', 2]] },
  scrap: { name: 'くず炉', need: ['f', 1], burn: ['f', 2], burnSoot: ['f', 4] },
  lathe: { name: '旋盤', need: ['t', 3], make: 'gear' },
};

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
  valve: { name: '予備の弁', kind: 'work', draw: 2, cost: { s: 3 } },
  tongs: { name: '火ばさみ', kind: 'work', scrap: { f: 1 }, draw: 1, cost: { f: 1, t: 1 } },
  oiler: { name: '油さし', kind: 'work', target: 'fire', cost: { s: 1, t: 2 } },
  wind: { name: '追い風', kind: 'work', twice: 1, draw: 1, cost: { s: 2, t: 1 } },
  rivet: { name: '早打ちリベット', kind: 'work', per: ['f', 2], cost: { f: 2, t: 1 } },
  // 設計図：機械が建つと、札は山から抜ける
  pBoiler: { name: 'ボイラーの設計図', kind: 'plan', build: 'boiler', cost: { f: 2, s: 1 } },
  pWinch: { name: '巻き上げ機の設計図', kind: 'plan', build: 'winch', cost: { s: 3, t: 1 } },
  pDynamo: { name: '発電機の設計図', kind: 'plan', build: 'dynamo', cost: { s: 2, t: 1 } },
  pArc: { name: 'アーク炉の設計図', kind: 'plan', build: 'arc', cost: { f: 1, t: 2 } },
  pOverheat: { name: '過熱炉の設計図', kind: 'plan', build: 'overheat', cost: { f: 4, t: 1 } },
  pFlywheel: { name: 'はずみ車の設計図', kind: 'plan', build: 'flywheel', cost: { s: 1, t: 3 } },
  pSplitter: { name: '三つ又管の設計図', kind: 'plan', build: 'splitter', cost: { f: 1, s: 1, t: 1 } },
  pScrap: { name: 'くず炉の設計図', kind: 'plan', build: 'scrap', cost: { f: 2 } },
  pLathe: { name: '旋盤の設計図', kind: 'plan', build: 'lathe', cost: { f: 1, t: 2 } },
  // 荷棚にない札（機械などが作る）
  gear: { name: '歯車', kind: 'part', give: { t: 1 } },
  soot: { name: 'すす', kind: 'soot' },
};

export const START_DECK = ['spark', 'spark', 'spark', 'spark', 'mist', 'mist', 'mist', 'static', 'static', 'static'];
