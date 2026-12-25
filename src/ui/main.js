// 画面の入口：航路図（map）と遊ぶ画面（play）の行き来・保存・記録・窓。
import * as G from '../core/game.js';
import { CARDS } from '../core/content.js';
import { STAGES, freeId, stageOf } from '../core/stages.js';
import { STORY, crewOf, freeOpen, isOpen, won } from '../core/story.js';
import { VERSION } from '../version.js';
import { TEST, SCENE, SCENES, scene, now, loop } from './test.js';
import { load, save, wipe, loadSettings, saveSettings, loadRecords, saveRecords, addCount, setMax, exportText, importText } from './store.js';
import { wake, play as sound, setAudio } from './audio.js';
import { openDialog, closeDialog, dialogOpen, setDialogFace } from './dialog.js';
import { openGlossary } from './glossary.js';
import { DEFS, icon } from './icons.js';
import { screenK } from './layout.js';
import { makeSky } from './sky.js';
import { makeFx } from './fx.js';
import { buildMap, flag } from './map.js';
import { openFree, randomCode } from './free.js';
import { CREW } from './art-crew.js';
import { ISLAND, otter } from './art-ship.js';
import { cardClass, cardFace, makePlay } from './play.js';
import { time } from './format.js';
import { startPlaylog, exportPlaylog } from './playlog.js';

document.body.insertAdjacentHTML('afterbegin', DEFS);
const $app = document.getElementById('app');
const $shaker = document.getElementById('shaker');
const sky = makeSky(document.getElementById('sky'));
const fx = makeFx(document.getElementById('fx'));
let rec = loadRecords();
let saved = load();
// 荷棚の中身が変わった航路の続きは、始めからにする（版を上げた時）
if (saved && Object.keys(stageOf(saved.stage)?.shelf ?? {}).join() !== Object.keys(saved.shelf).join()) saved = null;
const settings = loadSettings();
setAudio(settings);
let lapStart = now();
let mode = 'map';
let banner = null;

setDialogFace(({ title }) => `<header><h2>${title}</h2><button data-act="close" aria-label="閉じる">×</button></header><div data-dlg="body"></div><footer data-dlg="foot"></footer>`);

const board = makePlay({
  root: $app, fx, sky,
  menu: [['tomap', 'map', '航路図'], ['help', 'help', '遊び方'], ['settings', 'set', '設定']],
  onAct(s, a, ev, before) {
    if (a.a === 'end') { rec.laps.push(Math.round((now() - lapStart) / 1000)); if (rec.laps.length > 400) rec.laps.shift(); lapStart = now(); }
    if (before) { setMax(rec, 'plays', s.over ? s.stats.bestPlays : Math.max(s.count, before.count)); setMax(rec, 'chain', Math.max(ev.filter((e) => e.e === 'run').length, 0)); setMax(rec, 'fire', Math.max(s.eng.f, s.stats.bestFire)); }
    if (s.over) finish(s); else { saved = s; if (!TEST) save(s); }
    if (!TEST) saveRecords(rec);
  },
  onEnd: (s) => showBanner(s),
  onPile: (which, s) => openPile(which, s),
  crewOf: () => crewOf(rec),
});

function finish(s) {
  saved = null;
  if (!TEST) wipe();
  const free = s.stage.startsWith('free:');
  if (s.over !== 'win') { if (!free) { const n = STAGES[STAGES.findIndex((x) => x.id === s.stage) + 1]; const was = !n || isOpen(rec, n.id); addCount(rec, `lose:${s.stage}`); s.opened = !was && isOpen(rec, n.id); } return; }
  s.joins = !free && !won(rec, s.stage);
  if (free) { addCount(rec, 'win:free'); const k = `best:free:${stageOf(s.stage).board}`; s.isBest = !rec.max[k] || s.turn < rec.max[k]; if (s.isBest) rec.max[k] = s.turn; addCount(rec, `goal:${s.won}`); return; }
  addCount(rec, `win:${s.stage}`);
  addCount(rec, `goal:${s.won}`);
  const k = `best:${s.stage}`;
  s.isBest = !rec.max[k] || s.turn < rec.max[k];
  if (s.isBest) rec.max[k] = s.turn; // 少ないほどよい数なので、setMax は使わない
}

// ---- 画面の行き来 ----
function toMap() {
  closeBanner();
  board.close();
  fx.clear();
  mode = 'map';
  document.body.dataset.screen = 'map';
  sky.st.phase = 0.12;
  sky.st.speed = 1;
  const { k, VW } = screenK();
  sky.st.sun = { x: VW * k * 0.93, y: 70 * k };
  $app.removeAttribute('style');
  buildMap($app, { rec, saved });
}
function start(id, state = null) {
  closeBanner();
  mode = 'play';
  document.body.dataset.screen = `航路:${stageOf(id).name}`;
  if (id.startsWith('free:')) document.body.dataset.screen += `:${id.slice(5)}`;
  const s = state ?? G.newGame(id, Math.floor(Math.random() * 1e9));
  lapStart = now();
  board.open(s);
  if (!state) { board.deal(); sound('shuffle'); saved = s; if (!TEST) save(s); }
}

// ---- 起動・日没の旗（盤の上に下がる。閉じると小さな旗になって残る） ----
const GOAL = { mass: '火の力で', trio: '3色をそろえて', gears: '歯車を納めて' };
function showBanner(s) {
  closeBanner();
  const win = s.over === 'win';
  const free = s.stage.startsWith('free:');
  const i = STAGES.findIndex((x) => x.id === s.stage);
  const next = free ? null : STAGES[i + 1];
  const go = next && isOpen(rec, next.id);
  const end = win && s.joins && !next && !free; // 最後の航路を初めて起動した：締めの場面
  const num = (label, v, ic) => `<li>${icon(ic)}<span>${label}</span><b>${v}</b></li>`;
  const btn = (act, label, main) => `<button data-act="${act}" class="${main ? 'go' : ''}">${label}</button>`;
  banner = document.createElement('div');
  banner.className = `banner ${win ? 'win' : 'lose'} ${end ? 'ending' : ''}`;
  const mate = !win || !s.joins || free ? '' : end
    ? `<div class="crewrow">${STAGES.map((x, k) => `<span style="--d:${-k * 0.17}s">${CREW[x.id].art}</span>`).join('')}<span class="cap">${otter}</span></div><p class="told">8つの島をこえて、船は夕焼けの向こうへ。甲板はもう、にぎやかだ。<br>これからは、行き先を自分でえらべる。</p>`
    : `<div class="joined"><span>${CREW[s.stage].art}</span><p><b>${STORY[s.stage].who}が仲間になった</b><br>「${STORY[s.stage].say}」</p></div>`;
  banner.innerHTML = `<div class="cloth"><h2>${end ? '夜の空へ！' : win ? '起動！' : '日が沈んだ'}</h2><p>${win ? `${GOAL[s.won]}、${s.turn}手番目に飛び立った${s.isBest ? '<em>最短</em>' : ''}` : s.opened ? '風が変わった。次の航路にも、もう行ける' : '主機関は目を覚まさなかった。機械と札の組み方を変えて、もう一度'}</p>
    ${mate}<ul>${num('1手番に出した札', s.stats.bestPlays, 'card')}${num('機械が動いた数', s.stats.runs, 'mach')}${num('1手番の火', s.stats.bestFire, 'f')}</ul>
    <div class="b-btns">${end ? btn('free', '自由な遊びへ', true) : ''}${win && go ? btn(`stage:${next.id}`, '次の航路へ', true) : ''}${free ? btn('free-next', '荷棚を混ぜ直して出る', win) : ''}${btn('again', 'もう一度', !end && !(win && (go || free)))}${!win && go ? btn(`stage:${next.id}`, '次の航路へ') : ''}${btn('tomap', '航路図')}${btn('fold', '盤を見る')}</div></div><button class="mini" data-act="unfold">${win ? '起動！' : '日が沈んだ'}<span>結果を開く</span></button>`;
  banner.dataset.stage = s.stage;
  document.getElementById('shaker').append(banner);
  if (win && s.joins) sound('join');
}
function closeBanner() { banner?.remove(); banner = null; }

// ---- 窓 ----
function openPile(which, s) {
  const list = { deck: s.deck, used: s.played, discard: s.discard, removed: s.removed }[which];
  const name = { deck: '山札', used: '使った札', discard: '捨て札', removed: '抜いた札' }[which];
  const order = Object.keys(CARDS);
  const by = {};
  for (const c of list) by[c.k] = (by[c.k] ?? 0) + 1;
  const html = Object.entries(by).sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).map(([k, n]) => `<div class="p-one"><div class="card still ${cardClass(k)}">${cardFace(k)}</div><b>×${n}</b></div>`).join('');
  openDialog({ title: `${name}　${list.length}枚`, kind: 'pile', body: `<div class="p-list">${html || '<p>まだない</p>'}</div>` });
}
function openRecords() {
  const row = (n, v) => `<div class="row"><span>${n}</span><b>${v}</b></div>`;
  const isle = (st) => { const n = rec.counts[`win:${st.id}`] ?? 0; return `<div class="r-isle ${n ? '' : 'yet'}"><span class="r-art">${ISLAND[st.id]}${n ? `<i>${flag}</i>` : ''}</span><b>${st.name}</b><span>${n ? `最短 ${rec.max[`best:${st.id}`] ?? '−'}手番<br>起動 ${n}回` : 'まだ'}</span></div>`; };
  openDialog({ title: '記録', kind: 'records', body: `<div class="r-isles">${STAGES.map(isle).join('')}</div><div class="r-rows">
    ${row('1手番に出した札の最多', rec.max.plays ?? 0)}${row('1回の連鎖で動いた機械の最多', rec.max.chain ?? 0)}${row('1手番の火の最多', rec.max.fire ?? 0)}${row('自由な遊びで起動', `${rec.counts['win:free'] ?? 0}回`)}
    ${row('火の力で起動', `${rec.counts['goal:mass'] ?? 0}回`)}${row('3色で起動', `${rec.counts['goal:trio'] ?? 0}回`)}${row('歯車で起動', `${rec.counts['goal:gears'] ?? 0}回`)}${row('遊んだ時間', time(rec.playSec))}</div>` });
}
// 自由な遊び：えらんだ盤・番号・速さは記録と一緒に覚えておく
function freeSetup() {
  rec.free ??= { board: 'line', code: randomCode(), pace: 'mid' };
  openFree(rec.free, {
    best: (b) => rec.max[`best:free:${b}`],
    resume: saved?.stage.startsWith('free:') && mode === 'map' ? saved.turn : 0,
    onChange: () => { if (!TEST) saveRecords(rec); },
    onStart: (id) => { closeDialog('start'); start(id); },
    onResume: () => { closeDialog('start'); start(saved.stage, saved); },
  });
}
let toastOff = 0;
function lockedNote(b, id) {
  b.classList.remove('deny'); void b.offsetWidth; b.classList.add('deny');
  sound('no');
  const i = STAGES.findIndex((x) => x.id === id);
  const el = document.querySelector('.toast');
  el.textContent = id === 'free' ? `${STAGES.at(-1).name}を起動すると開く` : `先に${STAGES[i - 1].name}を起動しよう`;
  el.hidden = false;
  clearTimeout(toastOff);
  toastOff = setTimeout(() => { el.hidden = true; }, 2200);
}
function openSettings() {
  openDialog({
    title: '設定', kind: 'settings',
    body: (el) => {
      el.innerHTML = `
        <label class="row"><span>音量</span><input type="range" min="0" max="1" step="0.05" value="${settings.volume}" data-act="volume"></label>
        <label class="row"><span>音を切る</span><input type="checkbox" ${settings.mute ? 'checked' : ''} data-act="mute"></label>
        <div class="row"><span>保存</span><span><button data-act="export">書き出す</button><button data-act="import">読み込む</button></span></div>
        <textarea data-io rows="2" placeholder="書き出した文字列"></textarea>
        <div class="row"><span>操作の記録</span><button data-act="playlog">書き出す</button></div>
        <div class="row"><span>今の航路をやめる</span><button data-act="quit">やめて航路図へ</button></div>
        <div class="row"><span>記録を全部消す</span><button data-act="reset">消して始める</button></div>
        <p>版 ${VERSION}</p>`;
      const io = el.querySelector('[data-io]');
      el.querySelector('[data-act=volume]').addEventListener('input', (e) => { settings.volume = Number(e.target.value); setAudio(settings); saveSettings(settings); sound('pick'); });
      el.querySelector('[data-act=mute]').addEventListener('change', (e) => { settings.mute = e.target.checked; setAudio(settings); saveSettings(settings); });
      el.querySelector('[data-act=export]').addEventListener('click', () => { io.value = saved ? exportText(saved) : ''; io.placeholder = saved ? '' : '続きの航路がない'; io.select(); });
      el.querySelector('[data-act=import]').addEventListener('click', () => {
        try { saved = importText(io.value); save(saved); closeDialog('import'); toMap(); } catch { io.value = ''; io.placeholder = 'このゲームの書き出しではない'; }
      });
      el.querySelector('[data-act=playlog]').addEventListener('click', exportPlaylog);
      const twice = (sel, fn) => {
        const b = el.querySelector(sel);
        let armed = -1e9; // 初めを 0 にすると、読み込んでから3秒以内は1回で効いてしまう
        b.addEventListener('click', () => { if (performance.now() - armed > 3000) { armed = performance.now(); b.textContent = 'もう一度押すと決まる'; return; } fn(); });
      };
      twice('[data-act=quit]', () => { saved = null; wipe(); closeDialog('quit'); toMap(); });
      twice('[data-act=reset]', () => { saved = null; wipe(); rec = { counts: {}, max: {}, playSec: 0, laps: [], v: 2 }; saveRecords(rec); closeDialog('reset'); toMap(); });
    },
  });
}

// ---- 押した時 ----
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  wake();
  const a = b.dataset.act;
  if (a.startsWith('stage:')) { const id = a.slice(6); start(id, saved?.stage === id && mode === 'map' ? saved : null); return; }
  if (a.startsWith('locked:')) { lockedNote(b, a.slice(7)); return; }
  if (a === 'free') { sound('pick'); if (mode === 'play') toMap(); freeSetup(); return; }
  if (a === 'free-next') { rec.free.code = randomCode(); start(freeId(rec.free.board, rec.free.code, rec.free.pace)); return; }
  if (a === 'again') { start(banner.dataset.stage); return; }
  if (a === 'tomap') { toMap(); sound('pick'); return; }
  if (a === 'fold') { banner.classList.add('folded'); return; }
  if (a === 'unfold') { banner.classList.remove('folded'); return; }
  if (a === 'help') { sound('pick'); openGlossary(); return; }
  if (a === 'settings') { sound('pick'); openSettings(); return; }
  if (a === 'records') { sound('pick'); openRecords(); return; }
  if (mode === 'play' && !b.closest('.dlg') && !a.startsWith('card:')) board.press(a);
});
document.addEventListener('pointerdown', wake, { capture: true });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !dialogOpen()) board.cancel(); });

// ---- 確かめの場面（?test=名前）。tools/shots.mjs が全部を4つの大きさで撮る ----
const mk = (id, over) => { const s = G.newGame(id, 3); let u = 900; const c = (ks) => ks.map((k) => ({ u: u++, k })); const o = over(c); if (o.m) { o.m.forEach((m, i) => { s.slots[i] = { m, have: 0, runs: 0, spin: 0, gear: 0, hold: { f: 0, s: 0, t: 0 } }; }); delete o.m; } if (o.gearAt) { for (const i of o.gearAt) s.slots[i].gear = 1; delete o.gearAt; } if (o.hold) { s.slots[o.hold[0]].hold = o.hold[1]; delete o.hold; } return { ...s, ...o, nextU: 2000 }; };
scene('start', '始まり', () => toMap);
const allWon = () => ({ counts: Object.fromEntries(STAGES.map((x, i) => [`win:${x.id}`, i + 1])), max: Object.fromEntries(STAGES.map((x) => [`best:${x.id}`, x.turns])), playSec: 0, laps: [], v: 2 });
const midWay = () => ({ counts: { 'win:calm': 1, 'win:bell': 2, 'win:crane': 1 }, max: { 'best:calm': 4, 'best:bell': 7, 'best:crane': 9 }, playSec: 0, laps: [], v: 2 });
scene('play', '遊んでいる所', () => () => { rec = midWay(); start('dusk', mk('dusk', (c) => ({ turn: 6, hand: c(['coal', 'jar', 'bolt', 'pOverheat', 'oiler', 'gear']), pool: { f: 3, s: 2, t: 1 }, eng: { f: 24, s: 3, t: 5 }, gears: 2, count: 7, extra: 2, m: ['boiler', 'flywheel', 'winch', 'arc', null, 'splitter', 'tank', 'lathe', null], gearAt: [0], hold: [6, { f: 5, s: 2, t: 0 }], played: c(['spark', 'coal', 'mist']), discard: c(['spark', 'mist', 'soot', 'coal']) }))); });
scene('first', 'はじめの航路の始まり', () => () => { rec = { counts: {}, max: {}, playSec: 0, laps: [], v: 2 }; start('calm', G.newGame('calm', 5)); });
STAGES.slice(1).forEach((x) => scene(x.id === 'dusk' ? 'dusk0' : x.id, `${x.name}の始まり`, () => () => { rec = midWay(); start(x.id, G.newGame(x.id, 5)); }));
scene('many', '手札が多い・数が大きい', () => () => { rec = allWon(); start('dusk', mk('dusk', (c) => ({ turn: 12, hand: c(['coal', 'jar', 'bolt', 'pOverheat', 'oiler', 'gear', 'spark', 'spark', 'mist', 'static', 'soot', 'soot', 'tongs', 'coal', 'coal', 'jar', 'pLathe', 'pSplitter', 'pDynamo', 'bolt', 'bolt']), pool: { f: 23, s: 18, t: 31 }, eng: { f: 51, s: 12, t: 11 }, gears: 5, count: 28, twice: 1, extra: 6, m: ['boiler', 'overheat', 'winch', 'flywheel', 'tank', 'splitter', 'dynamo', 'lathe', 'overheat'], gearAt: [0, 1, 2, 3, 4], hold: [4, { f: 11, s: 10, t: 3 }], played: c(Array(28).fill('coal')), discard: c(Array(17).fill('jar')) }))); });
scene('whole', '新しい機械がならんだ盤', () => () => { rec = allWon(); start('free:rows:7:mid', mk('free:rows:7:mid', (c) => ({ turn: 3, hand: c(['echo', 'sail', 'manual', 'broom', 'gear', 'rivet']), pool: { f: 2, s: 4, t: 5 }, m: ['wheel', 'whistle', 'cam', 'sorter', 'copier', 'tank', 'sweeper', 'scrap', 'arc', 'overheat'], discard: c(['coal', 'soot', 'prism']) }))); });
scene('nearend', 'はじめの航路の終わりぎわ', () => () => { rec = { counts: {}, max: {}, playSec: 0, laps: [], v: 2 }; start('calm', { ...G.newGame('calm', 5), turn: 8 }); });
scene('freego', '自由な遊びの始まり', () => () => { rec = allWon(); start('free:gate:21:slow', G.newGame('free:gate:21:slow', 9)); });
scene('gear', '歯車を持って、機械をえらぶ所', () => () => { SCENES.play.setup()(); board.arm('gear'); });
scene('drawer', 'スマホの荷棚（横長では play と同じ）', () => () => { SCENES.play.setup()(); if (document.querySelector('.shelfbtn')) board.press('shelf'); });
scene('win', '起動した旗', () => () => { rec = midWay(); const s = { ...G.newGame('crane', 3), over: 'win', won: 'mass', isBest: true, joins: true, turn: 9 }; s.stats = { ...s.stats, bestPlays: 128, runs: 1234, bestFire: 999 }; start('crane', s); showBanner(s); });
scene('winagain', '2回目の起動の旗', () => () => { rec = midWay(); const s = { ...G.newGame('calm', 3), over: 'win', won: 'mass', isBest: false, turn: 7 }; start('calm', s); showBanner(s); });
scene('ending', '最後の航路の後', () => () => { rec = allWon(); const s = { ...G.newGame('dusk', 3), over: 'win', won: 'trio', isBest: true, joins: true, turn: 11 }; s.stats = { ...s.stats, bestPlays: 41, runs: 230, bestFire: 96 }; start('dusk', s); showBanner(s); });
scene('lose', '日が沈んだ旗', () => () => { rec = midWay(); rec.counts['lose:mill'] = 2; const s = { ...G.newGame('mill', 3), over: 'lose', opened: true, turn: 9 }; start('mill', s); showBanner(s); });
scene('freewin', '自由な遊びの起動の旗', () => () => { rec = allWon(); rec.free = { board: 'rows', code: 7, pace: 'mid' }; const s = { ...G.newGame('free:rows:7:mid', 3), over: 'win', won: 'gears', isBest: true, turn: 10 }; start(s.stage, s); showBanner(s); });
scene('pile', '捨て札の中身', () => () => { const s = mk('dusk', (c) => ({ discard: c(Object.keys(CARDS)) })); start('dusk', s); openPile('discard', s); });
scene('help', '遊び方と用語集', () => () => { toMap(); openGlossary(); });
scene('help2', '用語集の機械', () => () => { toMap(); openGlossary('m-flywheel'); });
scene('settings', '設定', () => () => { toMap(); openSettings(); });
scene('records', '記録（一番長くなる）', () => () => { rec = allWon(); rec.counts = { ...Object.fromEntries(STAGES.map((x) => [`win:${x.id}`, 1234])), 'goal:mass': 1234, 'goal:trio': 999, 'goal:gears': 999, 'win:free': 1234 }; Object.assign(rec.max, { plays: 1234, chain: 999, fire: 9999 }); rec.playSec = 5000; toMap(); openRecords(); });
scene('mapmid', '半分まで進んだ航路図', () => () => { rec = midWay(); saved = { ...G.newGame('mill', 1), turn: 5 }; toMap(); });
scene('mapwon', '全部起動した航路図', () => () => { rec = allWon(); saved = { ...G.newGame('rift', 1), turn: 10 }; toMap(); });
scene('free', '自由な遊びの準備', () => () => { rec = allWon(); rec.free = { board: 'fork', code: 1234, pace: 'mid' }; rec.max['best:free:fork'] = 9; saved = { ...G.newGame('free:line:5:slow', 1), turn: 5 }; toMap(); freeSetup(); });

// ---- 始める ----
function fit() {
  const { k } = screenK();
  document.documentElement.style.fontSize = `${10 * k}px`;
  sky.resize(k);
  fx.resize(k);
}
let resizeIn = 0;
addEventListener('resize', () => { clearTimeout(resizeIn); resizeIn = setTimeout(() => { fit(); if (mode === 'map') toMap(); else board.resize(); }, 120); });
fit();
if (TEST && SCENES[SCENE]) SCENES[SCENE].setup()(); else toMap();
if (!TEST) startPlaylog();
window.__scenes = Object.entries(SCENES).map(([name, v]) => ({ name, note: v.note }));
window.__board = board;
window.__ready = true;

let saveIn = 5000;
loop((dt) => {
  if (!document.hidden) { sky.frame(dt); }
  fx.frame(dt);
  const v = fx.getShake();
  $shaker.style.transform = v > 0.2 ? `translate(${(Math.random() - 0.5) * v}px, ${(Math.random() - 0.5) * v}px)` : '';
  if (document.hidden) return;
  rec.playSec += Math.min(dt, 1000) / 1000;
  saveIn -= dt;
  if (saveIn <= 0) { saveIn = 5000; if (!TEST) saveRecords(rec); }
});
