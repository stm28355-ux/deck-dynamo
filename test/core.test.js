import test from 'node:test';
import assert from 'node:assert/strict';
import { act, canAct, canUndoAfter, goalsOf, isOver, newGame, segmentOf } from '../src/core/game.js';
import { CARDS, COLORS, MACHINES } from '../src/core/content.js';
import { STAGES, pathFrom } from '../src/core/stages.js';
import { basePolicy, playThrough } from '../src/core/bot.js';
import { rand } from '../src/core/rng.js';
import { kindsRun } from '../src/core/game.js';
import { crewOf, freeOpen, isOpen } from '../src/core/story.js';
import { BOARDS, PACES, freeId, freeStage, stageOf } from '../src/core/stages.js';
import { specOf } from '../src/core/content.js';

// 手札と盤を決めた形を作る
const make = (stage, hand, over = {}) => {
  const s = newGame(stage, 1);
  let u = 900;
  return { ...s, hand: hand.map((k) => ({ u: u++, k })), ...over };
};
const go = (s, ...list) => list.reduce((x, a) => { const r = act(x, a); assert.notEqual(r.s, x, `できない手 ${JSON.stringify(a)}`); return r.s; }, s);
const all = (s) => [...s.deck, ...s.hand, ...s.played, ...s.discard, ...s.removed];

test('act は state を書き換えず、できない手は同じ state を返す', () => {
  const s = newGame('calm', 1);
  const copy = JSON.stringify(s);
  act(s, { a: 'play', u: s.hand[0].u });
  act(s, { a: 'end' });
  assert.equal(JSON.stringify(s), copy);
  assert.equal(act(s, { a: 'buy', k: 'coal' }).s, s);
  assert.equal(act(s, { a: 'play', u: -1 }).s, s);
});

test('同じ種なら同じ結果', () => {
  assert.deepEqual(playThrough('dusk', 7), playThrough('dusk', 7));
});

test('札を出すと力だめに入り、注ぐと機械が動いて管の先の機械へ流れる', () => {
  // 朝なぎの港：台0 ボイラー（火2→蒸気3）→ 台1 巻き上げ機（蒸気2→札2枚）
  let s = make('calm', ['spark', 'spark']);
  s = go(s, { a: 'play', u: 900 }, { a: 'play', u: 901 });
  assert.equal(s.pool.f, 2);
  const r = act(s, { a: 'pour', at: 0 });
  assert.deepEqual(r.ev.map((e) => e.e), ['pour', 'run', 'flow', 'run', 'draw']);
  assert.equal(r.s.pool.f, 0);
  assert.equal(r.s.slots[1].have, 1);
  assert.equal(r.s.hand.length, 2);
  assert.equal(canUndoAfter(r.ev), false);
});

test('足りない力は機械にたまったままで、次の手番にも残る。力だめと主機関は手番の終わりに空になる', () => {
  let s = make('calm', ['spark', 'coal']);
  s = go(s, { a: 'play', u: 900 }, { a: 'pour', at: 0 });
  assert.equal(s.slots[0].have, 1);
  s = go(s, { a: 'play', u: 901 }, { a: 'pour', at: 'E' });
  assert.equal(s.eng.f, 2);
  s = go(s, { a: 'end' });
  assert.equal(s.slots[0].have, 1);
  assert.equal(s.eng.f + s.pool.f, 0);
  assert.equal(s.turn, 2);
  assert.equal(s.hand.length, 5);
});

test('受け取れない機械は通りぬけ、主機関が受け取らない色は煙突から出る', () => {
  const s = make('calm', [], { pool: { f: 0, s: 0, t: 2 } });
  s.slots = s.slots.map((x) => ({ ...x }));
  s.slots[2].m = 'dynamo';
  s.slots[2].have = 1;
  s.pool.s = 1;
  const r = act(s, { a: 'pour', at: 2 });
  const flow = r.ev.find((e) => e.e === 'flow');
  assert.deepEqual(flow.path, [3, 'E']);
  assert.equal(flow.lost, true);
  assert.equal(r.s.eng.t, 0);
});

test('荷棚の札は力を払って捨て札に入り、設計図は建てると山から抜ける', () => {
  let s = make('calm', ['pArc'], { pool: { f: 2, s: 0, t: 0 } });
  s = go(s, { a: 'buy', k: 'coal' });
  assert.equal(s.pool.f, 0);
  assert.equal(s.discard.at(-1).k, 'coal');
  assert.equal(canAct(s, { a: 'play', u: 900, at: 0 }), false); // 機械のある台には建たない
  s = go(s, { a: 'play', u: 900, at: 2 });
  assert.equal(s.slots[2].m, 'arc');
  assert.equal(s.removed.at(-1).k, 'pArc');
});

test('はずみ車は札を出すたびに先へ火を流し、重なる。追い風は次の機械を2回動かす', () => {
  let s = make('dusk', ['spark', 'spark'], { pool: { f: 0, s: 0, t: 6 } });
  s.slots[8].m = 'flywheel';
  s = go(s, { a: 'pour', at: 8 }, { a: 'pour', at: 8 });
  assert.equal(s.slots[8].spin, 2);
  s = go(s, { a: 'play', u: 900 });
  assert.equal(s.eng.f, 2);
  let w = make('dusk', [], { pool: { f: 0, s: 0, t: 3 }, twice: 1 });
  w.slots[8].m = 'flywheel';
  w = go(w, { a: 'pour', at: 8 });
  assert.equal(w.slots[8].spin, 2);
  assert.equal(w.twice, 0);
});

test('くず炉は手札を1枚抜くまで止まり、すすなら多く燃える。抜かなくてもよい', () => {
  const s = make('calm', ['soot', 'mist'], { pool: { f: 1, s: 0, t: 0 } });
  s.slots[3].m = 'scrap';
  const p = go(s, { a: 'pour', at: 3 });
  assert.equal(p.pend.kind, 'burn');
  assert.equal(canAct(p, { a: 'end' }), false);
  assert.equal(go(p, { a: 'burn', u: 900 }).eng.f, MACHINES.scrap.burnSoot[1]);
  assert.equal(go(p, { a: 'burn', u: 901 }).eng.f, MACHINES.scrap.burn[1]);
  assert.equal(go(p, { a: 'burn', u: null }).eng.f, 0);
});

test('起動の道は3本とも勝てる。歯車を納めると、ほかの道にいる力が減る', () => {
  const g = goalsOf(newGame('dusk', 1));
  const pool = (f, s, t) => make('dusk', ['gear'], { pool: { f, s, t } });
  const mass = act(pool(g.mass, 0, 0), { a: 'pour', at: 'E' });
  assert.equal(mass.s.won, 'mass');
  assert.equal(mass.ev.at(-1).e, 'win');
  assert.equal(act(pool(g.trio, g.trio, g.trio), { a: 'pour', at: 'E' }).s.won, 'trio');
  assert.equal(act(pool(g.mass - 1, 0, 0), { a: 'pour', at: 'E' }).s.over, null);
  const one = go(pool(g.mass - 3, 0, 0), { a: 'gear', u: 900 }, { a: 'pour', at: 'E' });
  assert.equal(one.won, 'mass');
  const parts = make('dusk', ['gear'], { gears: g.gears - 1 });
  assert.equal(go(parts, { a: 'gear', u: 900 }).won, 'gears');
});

test('日が沈むまでに起動できなければ終わり（勝ちは先に見る）', () => {
  let s = newGame('calm', 1);
  while (!isOver(s)) s = go(s, { a: 'end' });
  assert.equal(s.over, 'lose');
  assert.equal(s.turn, STAGES[0].turns);
  assert.equal(segmentOf(s), STAGES[0].turns - 1);
});

test('でたらめに遊んでも止まらず、札の数が合う（航路8つと、自由な遊びの組み合わせ）', () => {
  const free = BOARDS.flatMap((b, i) => [1, 2, 3, 4].map((n) => freeStage(freeId(b.id, n * 37 + i, Object.keys(PACES)[n % 3]))));
  for (const st of [...STAGES, ...free]) for (let seed = 1; seed <= (st.free ? 5 : 25); seed++) {
    let s = newGame(st.id, seed);
    let r = seed * 99;
    const rnd = (n) => { const [v, next] = rand(r); r = next; return Math.floor(v * n); };
    let made = st.deck.length;
    for (let i = 0; i < 3000 && !isOver(s); i++) {
      const list = [];
      if (s.pend) list.push({ a: 'burn', u: null }, ...s.hand.map((c) => ({ a: 'burn', u: c.u })));
      else {
        for (const c of s.hand) { list.push({ a: 'play', u: c.u }, { a: 'gear', u: c.u }); s.slots.forEach((_, at) => list.push({ a: 'play', u: c.u, at }, { a: 'gear', u: c.u, at })); }
        s.slots.forEach((_, at) => list.push({ a: 'pour', at }));
        list.push({ a: 'pour', at: 'E' }, ...Object.keys(s.shelf).map((k) => ({ a: 'buy', k })));
      }
      const ok = list.filter((a) => canAct(s, a));
      const a = ok.length && rnd(12) ? ok[rnd(ok.length)] : s.pend ? { a: 'burn', u: null } : { a: 'end' };
      const { s: t, ev } = act(s, a);
      made += ev.filter((e) => e.e === 'make' || e.e === 'buy').length;
      assert.equal(all(t).length, made, `${st.id} ${seed}`);
      assert.ok(COLORS.every((c) => t.pool[c] >= 0));
      s = t;
    }
    assert.ok(isOver(s), `${st.id} ${seed}`);
  }
});

test('ふつうに遊ぶボットが、はじめの航路は必ず起動できる', () => {
  for (let seed = 1; seed <= 20; seed++) assert.ok(playThrough('calm', seed, basePolicy('calm')).win, `種 ${seed}`);
});

test('札の働きは、どれか1つ以上ある（すすは何もなく、歯車は機械か主機関へ）', () => {
  for (const [k, c] of Object.entries(CARDS)) assert.equal(!!(c.give || c.draw || c.build || c.per || c.target || c.scrap || c.echo || c.drawKinds), !['soot', 'gear'].includes(k), k);
});

// 台を決めた盤（自由な遊びの「三段の甲板」：0→1→2→9、3→4→5→9、6→7→8→9、9→主機関）
const ROWS = 'free:rows:7:mid';
const rows = (ms, hand = [], over = {}) => { const s = make(ROWS, hand, over); s.slots = s.slots.map((x, i) => ({ ...x, have: 0, runs: 0, m: ms[i] ?? null })); return s; };
const pool = (f, s, t) => ({ pool: { f, s, t } });

test('歯車を機械に付けると、その機械がずっと強くなる。1台に1枚まで。歯車の道がない航路では納められない', () => {
  let s = rows({ 0: 'boiler' }, ['gear', 'gear'], pool(4, 0, 0));
  assert.equal(canAct(s, { a: 'gear', u: 900 }), !!goalsOf(s).gears);
  assert.equal(canAct(s, { a: 'gear', u: 900, at: 1 }), false); // 空いた台
  s = go(s, { a: 'gear', u: 900, at: 0 });
  assert.equal(canAct(s, { a: 'gear', u: 901, at: 0 }), false);
  const f = act(s, { a: 'pour', at: 0 }).ev.find((e) => e.e === 'flow');
  assert.equal(f.n, MACHINES.boiler.up.out[0][1]);
  assert.equal(go(s, { a: 'end' }).slots[0].gear, 1);
  assert.equal(s.removed.at(-1).k, 'gear');
  assert.equal(act(make('dusk', ['gear']), { a: 'gear', u: 900 }).s.gears, 1);
});

test('歯車は、どの機械でも何かを大きくする', () => {
  for (const m of Object.keys(MACHINES)) assert.notDeepEqual(specOf({ m, gear: 1 }), specOf({ m, gear: 0 }), m);
});

test('カムは手前の機械を力なしで動かし、自分には戻らない', () => {
  const s = rows({ 0: 'arc', 1: 'cam' }, [], pool(0, 0, 2));
  const r = act(s, { a: 'pour', at: 1 });
  assert.deepEqual(r.ev.filter((e) => e.e === 'run').map((e) => e.m), ['cam', 'arc']);
  assert.equal(r.s.eng.f, 3);
  // 手前が雷を出す発電機でも、カムを素通りして先へ流れる（輪にならない）
  const d = act(rows({ 0: 'dynamo', 1: 'cam' }, [], pool(0, 0, 2)), { a: 'pour', at: 1 });
  assert.equal(d.ev.filter((e) => e.e === 'run').length, 2);
  // 手前に何もなければ、力を受け取らない
  assert.equal(canAct(rows({ 1: 'cam' }, [], pool(0, 0, 2)), { a: 'pour', at: 1 }), false);
});

test('汽笛と手引書は、この手番に動いた機械の種類を数える', () => {
  let s = rows({ 0: 'boiler', 3: 'boiler', 6: 'arc', 5: 'whistle' }, ['manual'], pool(4, 2, 2));
  s = go(s, { a: 'pour', at: 0 }, { a: 'pour', at: 3 }, { a: 'pour', at: 6 });
  const runs = s.slots.filter((x) => x.runs).map((x) => x.m);
  assert.equal(kindsRun(s), new Set(runs).size);
  const n = s.hand.length;
  assert.equal(go(s, { a: 'play', u: 900 }).hand.length, n - 1 + kindsRun(s));
});

test('仕分け機は捨て札の一番上（すすを飛ばす）、写し機は直前の札の写し', () => {
  let s = rows({ 0: 'sorter', 3: 'copier' }, ['coal'], { ...pool(0, 0, 4), discard: [{ u: 800, k: 'jar' }, { u: 801, k: 'soot' }] });
  s = go(s, { a: 'pour', at: 0 });
  assert.equal(s.hand.at(-1).k, 'jar');
  assert.equal(canAct(s, { a: 'pour', at: 0 }), false); // すすだけになった
  assert.equal(canAct(s, { a: 'pour', at: 3 }), false); // まだ札を出していない
  s = go(s, { a: 'play', u: 900 }, { a: 'pour', at: 3 });
  assert.equal(s.discard.at(-1).k, 'coal');
});

test('風車は手番の始めに回り、蓄圧タンクは余った力をしまって、押すと全部流す', () => {
  let s = rows({ 0: 'wheel', 5: 'tank' }, [], pool(3, 1, 0));
  s = go(s, { a: 'end' });
  assert.deepEqual(s.slots[5].hold, { f: 3, s: 1, t: 0 });
  assert.equal(s.slots[0].runs, 1);
  const r = go({ ...s }, { a: 'pour', at: 5 });
  assert.equal(r.eng.f, 3);
  assert.deepEqual(r.slots[5].hold, { f: 0, s: 0, t: 0 });
  assert.equal(canAct(r, { a: 'pour', at: 5 }), false);
  // しまえる数まで
  const full = go(rows({ 5: 'tank' }, [], pool(9, 9, 9)), { a: 'end' });
  assert.equal(Object.values(full.slots[5].hold).reduce((a, b) => a + b), MACHINES.tank.hold);
});

test('すす取りとほうきは、どの山にあるすすも抜く。すすがなければ力を受け取らない', () => {
  const s = rows({ 0: 'sweeper' }, ['broom'], { ...pool(0, 1, 0), discard: [{ u: 800, k: 'soot' }, { u: 801, k: 'soot' }] });
  const r = go(s, { a: 'pour', at: 0 });
  assert.equal(r.discard.length, 1);
  assert.equal(r.eng.f, MACHINES.sweeper.sweep[1]);
  const b = go(r, { a: 'play', u: 900 });
  assert.equal(all(b).filter((c) => c.k === 'soot' && !b.removed.includes(c)).length, 0);
  assert.equal(canAct({ ...b, pool: { f: 0, s: 1, t: 0 } }, { a: 'pour', at: 0 }), false);
});

test('こだまは直前の札と同じ働き。帆布は次の手番に2枚多く引く', () => {
  let s = rows({ 0: 'boiler' }, ['coal', 'echo', 'echo', 'sail']);
  assert.equal(canAct(s, { a: 'play', u: 901 }), false);
  s = go(s, { a: 'play', u: 900 }, { a: 'play', u: 901 }, { a: 'play', u: 902 });
  assert.equal(s.pool.f, 6);
  s = go(s, { a: 'play', u: 903 }, { a: 'end' });
  assert.equal(s.hand.length, 7);
  assert.equal(go(s, { a: 'end' }).hand.length, 5);
});

test('自由な遊びは、番号が同じなら同じ荷棚。荷棚は10種で、どの色の札もある', () => {
  for (const b of BOARDS) for (let n = 1; n <= 40; n++) {
    const id = freeId(b.id, n, 'mid');
    const st = stageOf(id);
    assert.deepEqual(freeStage(id).shelf, st.shelf);
    assert.equal(Object.keys(st.shelf).length, 10, id);
    assert.equal(!!st.goals.gears, !!st.shelf.pLathe);
  }
});

test('航路は順に開く。2回日が沈んでも次が開き、起動した航路は開いたまま', () => {
  const rec = (counts) => ({ counts });
  assert.deepEqual(STAGES.map((x) => isOpen(rec({}), x.id)), STAGES.map((_, i) => i === 0));
  assert.equal(isOpen(rec({ 'win:calm': 1 }), 'bell'), true);
  assert.equal(isOpen(rec({ 'lose:calm': 1 }), 'bell'), false);
  assert.equal(isOpen(rec({ 'lose:calm': 2 }), 'bell'), true);
  assert.equal(isOpen(rec({ 'win:rift': 1 }), 'rift'), true);
  assert.equal(freeOpen(rec({ 'win:dusk': 1 })), true);
  assert.deepEqual(crewOf(rec({ 'win:dusk': 1, 'win:calm': 3 })), ['calm', 'dusk']);
});
