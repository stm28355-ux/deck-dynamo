// 画面の入口：航路図（map）と遊ぶ画面（play）の行き来・保存・記録・窓。
import * as G from '../core/game.js';
import { CARDS } from '../core/content.js';
import { STAGES, stageOf } from '../core/stages.js';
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
import { buildMap } from './map.js';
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
});

function finish(s) {
  saved = null;
  if (!TEST) wipe();
  if (s.over !== 'win') return;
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
  const i = STAGES.findIndex((x) => x.id === s.stage);
  const next = STAGES[i + 1];
  const num = (label, v, ic) => `<li>${icon(ic)}<span>${label}</span><b>${v}</b></li>`;
  banner = document.createElement('div');
  banner.className = `banner ${win ? 'win' : 'lose'}`;
  banner.innerHTML = `<div class="cloth"><h2>${win ? '起動！' : '日が沈んだ'}</h2><p>${win ? `${GOAL[s.won]}、${s.turn}手番目に飛び立った${s.isBest ? '<em>最短</em>' : ''}` : '主機関は目を覚まさなかった。機械と札の組み方を変えて、もう一度'}</p>
    <ul>${num('1手番に出した札', s.stats.bestPlays, 'card')}${num('機械が動いた数', s.stats.runs, 'gear')}${num('1手番の火', s.stats.bestFire, 'f')}</ul>
    <div class="b-btns">${win && next ? `<button data-act="stage:${next.id}" class="go">次の航路へ</button>` : ''}<button data-act="again" class="${win && next ? '' : 'go'}">もう一度</button><button data-act="tomap">航路図</button><button data-act="fold">盤を見る</button></div></div><button class="mini" data-act="unfold">${win ? '起動！' : '日が沈んだ'}<span>結果を開く</span></button>`;
  banner.dataset.stage = s.stage;
  document.getElementById('shaker').append(banner);
}
function closeBanner() { banner?.remove(); banner = null; }

// ---- 窓 ----
function openPile(which, s) {
  const list = { deck: s.deck, discard: [...s.discard, ...s.played], removed: s.removed }[which];
  const name = { deck: '山札', discard: '捨て札', removed: '抜いた札' }[which];
  const order = Object.keys(CARDS);
  const by = {};
  for (const c of list) by[c.k] = (by[c.k] ?? 0) + 1;
  const html = Object.entries(by).sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).map(([k, n]) => `<div class="p-one"><div class="card still ${cardClass(k)}">${cardFace(k)}</div><b>×${n}</b></div>`).join('');
  openDialog({ title: `${name}　${list.length}枚`, kind: 'pile', body: `<div class="p-list">${html || '<p>まだない</p>'}</div>` });
}
function openRecords() {
  const row = (n, v) => `<div class="row"><span>${n}</span><b>${v}</b></div>`;
  openDialog({ title: '記録', kind: 'records', body: `${STAGES.map((st) => row(st.name, rec.counts[`win:${st.id}`] ? `起動 ${rec.counts[`win:${st.id}`]}回・最短 ${rec.max[`best:${st.id}`]}手番` : 'まだ')).join('')}
    ${row('1手番に出した札の最多', rec.max.plays ?? 0)}${row('1回の連鎖で動いた機械の最多', rec.max.chain ?? 0)}${row('1手番の火の最多', rec.max.fire ?? 0)}
    ${row('火の力で起動', `${rec.counts['goal:mass'] ?? 0}回`)}${row('3色で起動', `${rec.counts['goal:trio'] ?? 0}回`)}${row('歯車で起動', `${rec.counts['goal:gears'] ?? 0}回`)}${row('遊んだ時間', time(rec.playSec))}` });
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
        <p>版 ${VERSION}（試作）</p>`;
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
      twice('[data-act=reset]', () => { saved = null; wipe(); rec = { counts: {}, max: {}, playSec: 0, laps: [] }; saveRecords(rec); closeDialog('reset'); toMap(); });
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
const mk = (id, over) => { const s = G.newGame(id, 3); let u = 900; const c = (ks) => ks.map((k) => ({ u: u++, k })); const o = over(c); if (o.m) { o.m.forEach((m, i) => { if (m) s.slots[i] = { m, have: 0, runs: 0, spin: 0 }; }); delete o.m; } return { ...s, ...o, nextU: 2000 }; };
scene('start', '始まり', () => toMap);
scene('play', '遊んでいる所', () => () => start('dusk', mk('dusk', (c) => ({ turn: 6, hand: c(['coal', 'jar', 'bolt', 'pOverheat', 'oiler', 'gear']), pool: { f: 3, s: 2, t: 1 }, eng: { f: 24, s: 3, t: 5 }, gears: 2, count: 7, m: ['boiler', 'flywheel', 'winch', 'arc', null, 'splitter', 'dynamo', 'lathe', null], discard: c(['spark', 'mist', 'soot', 'coal']) }))));
scene('first', 'はじめの航路の始まり', () => () => start('calm', G.newGame('calm', 5)));
scene('rift', '2つめの航路', () => () => start('rift', mk('rift', (c) => ({ turn: 8, hand: c(['prism', 'valve', 'wind', 'tongs', 'pFlywheel']), pool: { f: 2, s: 3, t: 3 }, m: [null, 'arc', null, 'splitter', null, 'overheat', null] }))));
scene('many', '手札が多い・数が大きい', () => () => start('dusk', mk('dusk', (c) => ({ turn: 12, hand: c(['coal', 'jar', 'bolt', 'pOverheat', 'oiler', 'gear', 'spark', 'spark', 'mist', 'static', 'soot', 'soot', 'tongs', 'coal', 'coal', 'jar', 'pLathe', 'pSplitter', 'pDynamo', 'bolt', 'bolt']), pool: { f: 23, s: 18, t: 31 }, eng: { f: 51, s: 12, t: 11 }, gears: 5, count: 28, twice: 1, m: ['boiler', 'overheat', 'winch', 'flywheel', 'flywheel', 'splitter', 'dynamo', 'lathe', 'overheat'] }))));
scene('drawer', 'スマホの荷棚（横長では play と同じ）', () => () => { SCENES.play.setup()(); if (document.querySelector('.shelfbtn')) board.press('shelf'); });
scene('win', '起動した旗', () => () => { const s = { ...G.newGame('rift', 3), over: 'win', won: 'mass', isBest: true, turn: 10 }; s.stats = { ...s.stats, bestPlays: 128, runs: 1234, bestFire: 999 }; start('rift', s); showBanner(s); });
scene('lose', '日が沈んだ旗', () => () => { const s = { ...G.newGame('dusk', 3), over: 'lose', turn: 12 }; start('dusk', s); showBanner(s); });
scene('pile', '捨て札の中身', () => () => { const s = mk('dusk', (c) => ({ discard: c(Object.keys(CARDS)) })); start('dusk', s); openPile('discard', s); });
scene('help', '遊び方と用語集', () => () => { toMap(); openGlossary(); });
scene('help2', '用語集の機械', () => () => { toMap(); openGlossary('m-flywheel'); });
scene('settings', '設定', () => () => { toMap(); openSettings(); });
scene('records', '記録（一番長くなる）', () => () => { rec = { counts: { 'win:calm': 1234, 'win:rift': 999, 'win:dusk': 999, 'goal:mass': 1234, 'goal:trio': 999, 'goal:gears': 999 }, max: { 'best:calm': 8, 'best:rift': 10, 'best:dusk': 12, plays: 1234, chain: 999, fire: 9999 }, playSec: 5000, laps: [] }; toMap(); openRecords(); });
scene('mapwon', '全部起動した航路図', () => () => { rec = { counts: { 'win:calm': 1, 'win:rift': 2, 'win:dusk': 3 }, max: { 'best:calm': 4, 'best:rift': 7, 'best:dusk': 12 }, playSec: 0, laps: [] }; saved = { ...G.newGame('rift', 1), turn: 10 }; toMap(); });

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
