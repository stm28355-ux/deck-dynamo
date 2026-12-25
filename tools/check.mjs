// 押して通す確かめ（手順13）。本物のブラウザ（画面なし）で、始める道・閉じる道・遊ぶ手を押して通し、エラーがないかを見る。
// node tools/check.mjs（合わない所があれば終わりの番号が 1）
import { launch, attach, sleep } from './cdp.mjs';
import { serve } from './serve.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const server = await serve(5392);
const conn = await launch({ headless: true, port: 9392, userDataDir: join(tmpdir(), `pc-${Date.now()}`) });
const errors = [];
const bad = [];
const ok = (name, v) => { console.log(`${v ? '○' : '×'} ${name}`); if (!v) bad.push(name); };
// 3つの筋を別々の窓で同時に押す（続けると1分を越える。裏のタブは時計が遅くなるので、タブでなく窓）
async function part(name, run, [width, height] = [1366, 657]) {
  const { targetId } = await conn.send('Target.createTarget', { url: 'about:blank', newWindow: true });
  const p = await attach(conn, targetId);
  await p.send('Runtime.enable');
  await p.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });
  conn.on((m) => {
    if (m.sessionId && p.sessionId && m.sessionId !== p.sessionId) return;
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value).join(' '));
  });
  const open = async (q) => {
    await p.send('Page.navigate', { url: `http://localhost:5392/${q}` });
    await sleep(150);
    for (let i = 0; i < 50 && !(await p.evaluate('window.__ready === true').catch(() => false)); i++) await sleep(100);
  };
  const ev = (x) => p.evaluate(x);
  const has = (sel) => ev(`!!document.querySelector('${sel}')`);
  // 本物のマウスで押す（重なって押せない物も見つかる）
  const mouse = async (sel, n = 0) => {
    const r = await ev(`(() => { const e = document.querySelectorAll('${sel}')[${n}]; if (!e) return null; const b = e.getBoundingClientRect(); return [b.x + b.width * .4, b.y + b.height * .45]; })()`);
    if (!r) return false;
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await p.send('Input.dispatchMouseEvent', { type, x: r[0], y: r[1], button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
    await sleep(16);
    return true;
  };
  const key = (k) => p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k, windowsVirtualKeyCode: 27 });
  const st = () => ev('(() => { const s = window.__board.state; return s && { turn: s.turn, hand: s.hand.map((c) => c.k), pool: s.pool, eng: s.eng, over: s.over, count: s.count, disc: s.discard.length, used: s.played.length, geared: s.slots.map((x) => x.gear), stage: s.stage, gears: s.gears, ms: s.slots.map((x) => x.m) }; })()');
  const idle = async () => { for (let i = 0; i < 300 && !(await ev('window.__board.idle()')); i++) await sleep(20); await sleep(250); };

  const box = (q) => ev(`(() => { const b = document.querySelector('${q}').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
  const log = [];
  await run({ p, ev, open, has, mouse, key, st, idle, box, ok: (n, v) => log.push([n, v]), say: (x) => log.push([x]) });
  console.log(`【${name}】`);
  for (const [n, v] of log) if (v === undefined) console.log(`  ${n}`); else ok(n, v);
}

const startAndUndo = async ({ ev, open, has, mouse, st, idle, ok }) => {
  // 航路図 → 出発
  await open('?test');
  ok('航路図に島が8つ、始めは1つだけ開いている', (await ev('document.querySelectorAll(".isle").length')) === 8 && (await ev('document.querySelectorAll(".isle:not(.locked)").length')) === 1);
  await mouse('.isle.locked');
  ok('閉じた島は、何を起動すると開くかを言う', (await has('.toast:not([hidden])')) && (await has('.map')));
  await mouse('.compass');
  ok('自由な遊びも、まだ開かない', !(await has('.dlg')));
  await mouse('.isle');
  await idle();
  const s0 = await st();
  ok('島を押すと航路が始まり、5枚引く', s0?.turn === 1 && s0.hand.length === 5);
  // 手札を全部押す（続けて早く）
  for (let i = 0; i < 5; i++) await mouse('.hand .card:not(.gone)');
  const s = await st();
  ok('続けて押しても、全部出せる', s.hand.length === 0 && s.count === 5);
  await mouse('[data-act=undo]');
  ok('1つ戻せる', (await st()).count === 4);
  await idle();
  ok('戻した札が手札に見える', (await ev('document.querySelectorAll(".hand .card:not(.gone)").length')) === 1);
};

const playThrough = async ({ ev, open, has, mouse, st, idle, ok, say }) => {
  // 終わりぎわの3手番を、吹き出しの通りに押して最後まで遊ぶ（光っている物 → なければレバー）。全部の手番は、ボットの筋が通す
  await open('?test=nearend');
  let acts = 0;
  while (!(await st()).over && acts++ < 400) {
    const before = await st();
    if ((await ev('document.querySelectorAll(".hand .card:not(.gone)").length')) !== before.hand.length) await idle();
    if (await has('.skip:not([hidden])')) { await mouse('.skip'); continue; }
    if (await mouse('.hand .card:not(.gone):not(.dull)')) {
      if (JSON.stringify(await st()) !== JSON.stringify(before)) continue;
      if (await mouse('.slot.target')) continue; // 設計図は、光った台へ
      if (await mouse('.hand .card.armed')) continue;
    }
    if (await mouse('.engine.ready')) continue;
    if (await mouse('.slot.ready')) continue;
    if (await mouse('.crate.can')) continue;
    if (await mouse('.engine')) { if (JSON.stringify(await st()) !== JSON.stringify(before)) continue; }
    await mouse('.lever');
  }
  const s = await st();
  say(`光っている物を押すだけで ${acts} 手、${s.turn} 手番、結果 ${s.over}`);
  ok('終わりまで遊べる', !!s.over);
  await idle();
  await sleep(900);
  ok('終わりの旗が出る', await has('.banner .cloth'));
  await mouse('[data-act=fold]');
  ok('旗をたたんで盤を見られる', await has('.banner.folded'));
  await mouse('[data-act=unfold]');
  await sleep(900);
  await mouse('.banner [data-act=again]');
  await idle();
  ok('もう一度で始めから', (await st()).turn === 1 && !(await has('.banner')));
};

const dragAndDialogs = async ({ p, ev, open, has, mouse, key, st, idle, box, ok }) => {
  // 引っぱって機械の上で放す：出して注ぐ
  await open('?test=play');
  const drag = async (from, to) => {
    const a = await box(from); const b = await box(to);
    await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: a[0], y: a[1], button: 'none' });
    await p.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: a[0], y: a[1], button: 'left', clickCount: 1 });
    for (let i = 1; i <= 6; i++) await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: a[0] + ((b[0] - a[0]) * i) / 6, y: a[1] + ((b[1] - a[1]) * i) / 6, button: 'left', buttons: 1 });
    await p.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: b[0], y: b[1], button: 'left', clickCount: 1 });
    await sleep(40);
  };
  await drag('[data-act="card:pOverheat"]', '[data-act="slot:4"]');
  ok('設計図を引っぱって建てられる', (await st()).ms[4] === 'overheat');
  await idle();
  await drag('[data-act="card:gear"]', '.engine');
  ok('歯車を引っぱって納められる', (await st()).gears === 3);
  await open('?test=play');
  await drag('[data-act="card:gear"]', '[data-act="pour:3"]');
  ok('歯車を引っぱって機械に付けられる', (await st()).geared[3] === 1 && (await st()).gears === 2);
  await idle();
  ok('歯車の印が出る', (await ev('document.querySelectorAll(".geared").length')) === 2);
  await open('?test=play');
  await mouse('[data-act="card:gear"]');
  await mouse('[data-act="pour:0"]');
  ok('もう付いている機械には付かず、手に持ったまま', (await st()).hand.includes('gear') && (await has('.card.armed')));
  await mouse('[data-act="pour:5"]');
  ok('歯車は、押して、押して付けられる', (await st()).geared[5] === 1);
  await idle();
  ok('使った札と捨て札は、別に数える', (await ev('[document.querySelector(".pile.used b").textContent, document.querySelector(".pile.disc b").textContent].join()')) === [(await st()).used, (await st()).disc].join());
  await mouse('[data-act="pour:6"]');
  ok('蓄圧タンクは、押すと空になる', !(await ev('window.__board.state.slots[6].hold.f + window.__board.state.slots[6].hold.s')));
  await idle();
  const n0 = (await st()).pool.f;
  await drag('[data-act="card:coal"]', '[data-act="pour:0"]');
  ok('石炭を引っぱってボイラーに注げる', (await st()).pool.f === n0);
  await idle();
  await mouse('[data-act="card:oiler"]');
  ok('油さしは、機械をえらぶまで待つ', (await ev('document.querySelectorAll(".slot.target").length')) > 3);
  await key('Escape');
  ok('Esc でやめられる', (await ev('document.querySelectorAll(".slot.target").length')) === 0);

  // 窓を閉じる道
  await mouse('.menu [data-act=help]');
  await mouse('[data-gl="m-flywheel"]');
  ok('用語集で選べる', (await ev('document.querySelector("[data-gl-view] h3").textContent')) === 'はずみ車');
  await ev('document.querySelector(".dlg-back").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))');
  ok('窓の外で閉じる', !(await has('.dlg')));
  await mouse('[data-act="pile:discard"]');
  await key('Escape');
  await sleep(60);
  ok('捨て札の窓が Esc で閉じる', !(await has('.dlg')) && (await ev('document.body.dataset.screen')).startsWith('航路'));
};

const saveAndQuit = async ({ open, has, mouse, st, idle, ok }) => {
  // 保存して続きから・2回押し
  await open('');
  await mouse('.isle');
  await idle();
  await mouse('.hand .card:not(.gone)');
  await open('');
  ok('読み込み直すと、続きからの札が出る', await has('.i-go'));
  await mouse('.isle');
  await idle();
  ok('続きから始まる', (await st()).count === 1);
  await mouse('.menu [data-act=settings]');
  await mouse('[data-act=quit]');
  ok('やめるは1回では効かない', await has('.dlg'));
  await mouse('[data-act=quit]');
  ok('2回目で航路図へ', !(await has('.dlg')) && !(await has('.i-go')) && (await has('.isle')));
};

const stop = setTimeout(() => { console.log('× 70秒を越えたので止めた'); conn.close(); server.close(); process.exit(1); }, 70000);
// 起動して、次の航路へ
const winAndNext = async ({ ev, open, has, mouse, st, idle, ok }) => {
  await open('?test=many');
  await mouse('.engine');
  ok('主機関を押すと起動する', (await st()).over === 'win');
  for (let i = 0; i < 60 && !(await has('.banner.win')); i++) await sleep(100);
  await sleep(900);
  ok('起動の旗が出る', await has('.banner.win .cloth'));
  ok('最後の航路では「次の航路へ」を出さない', !(await has('.b-btns [data-act^="stage:"]')));
  await open('?test=win');
  await sleep(900);
  ok('初めて起動すると、仲間が乗る', await has('.joined .crew'));
  await mouse('.b-btns [data-act^="stage:"]');
  await idle();
  ok('次の航路へ進む', (await ev('document.body.dataset.screen')) === '航路:風車の丘' && !(await has('.banner')) && (await st()).turn === 1);
};

// 乗せた時に押す所が逃げないか：押せる物のふち（上と下）にカーソルを置き、乗ったままかを見る。押しながら少し動いても札が出るか
const edges = (scenes, press) => async ({ p, ev, open, idle, st, ok }) => {
  const move = (x, y, type = 'mouseMoved') => p.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mouseReleased' ? 0 : type === 'mouseMoved' ? 0 : 1, clickCount: 1 });
  const bad = []; let n = 0;
  for (const scene of scenes) {
    await open(`?test=${scene}`);
    await sleep(1700); // 旗や札が落ち着いてから
    const list = await ev(`(() => { const seen = {}; return [...document.querySelectorAll('button, [data-act]')].flatMap((e, i) => { const c = e.classList[0] ?? e.parentElement.className; seen[c] = (seen[c] ?? 0) + 1; if (seen[c] > 3) return []; // 同じ見た目の物は3つまで
      e.dataset.edge = i; const b = e.getBoundingClientRect(); if (!b.width) return []; const x = b.x + b.width * .5; return [b.top + 1.5, b.bottom - 1.5].filter((y) => y < innerHeight && document.elementFromPoint(x, y)?.closest('[data-edge]') === e).map((y) => [i, x, y]); }); })()`);
    for (const [i, x, y] of list) {
      await move(2, 300); await move(x, y); n++;
      const seen = await ev(`(async () => { const e = document.querySelector('[data-edge="${i}"]'); const o = []; for (let k = 0; k < 9; k++) { await new Promise((r) => setTimeout(r, 25)); o.push(e.matches(':hover')); } return [new Set(o.slice(1)).size === 1, e.className || e.dataset.act]; })()`);
      if (!seen[0]) bad.push(`${scene} ${seen[1]}`);
    }
  }
  ok(`押せる物のふち ${n} か所で、乗ったり外れたりが続かない ${bad.join('・')}`, n > 8 && !bad.length);
  if (!press) return;
  await open('?test=first'); await idle();
  const b = await ev(`(() => { const r = document.querySelector('.hand .card:not(.gone)').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  const n0 = (await st()).hand.length;
  await move(...b); await move(...b, 'mousePressed');
  await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: b[0] + 16, y: b[1] + 6, button: 'left', buttons: 1 });
  await move(b[0] + 16, b[1] + 6, 'mouseReleased'); await sleep(60);
  ok('押しながら手が少し動いても、札が出る', (await st()).hand.length === n0 - 1);
};

// ボットの手を本物の画面に通す：新しい機械・札の動きを全部見せて、終わった後の数字が決まりの数と合うか
const botRun = (ids) => async ({ ev, open, ok }) => {
  for (const [id, force] of ids) {
    await open(`?test=${id}`);
    const r = await ev(`(async () => {
      const { choose, basePolicy } = await import('/src/core/bot.js');
      const { canAct } = await import('/src/core/game.js');
      const b = window.__board; const seen = new Set(); let n = 0; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const id = b.state.stage; const p = { ...basePolicy(id), ...${JSON.stringify(force ?? {})} };
      while (!b.state.over && n++ < 700) {
        const s = b.state;
        // ときどき、ボットが選ばない手（働きの札・歯車を機械に）を先に出す
        const extra = s.pend ? null : s.hand.map((c) => c.k === 'gear' ? s.slots.map((_, at) => ({ a: 'gear', u: c.u, at })).find((a) => canAct(s, a)) : ['echo', 'sail', 'manual', 'broom'].includes(c.k) && canAct(s, { a: 'play', u: c.u }) ? { a: 'play', u: c.u } : null).find(Boolean);
        const a = extra ?? choose(s, p);
        if (!b.commit(a)) return { err: 'できない手 ' + JSON.stringify(a) };
        if (n % 6 === 0) await wait(12);
      }
      for (let i = 0; i < 400 && !b.idle(); i++) await wait(20);
      await wait(350);
      const s = b.state; const q = (x) => Number(document.querySelector(x).textContent);
      const same = q('.pile.deck b') === s.deck.length && q('.pile.disc b') === s.discard.length && q('.pile.used b') === s.played.length && document.querySelectorAll('.hand .card:not(.gone)').length === s.hand.length && document.querySelectorAll('.geared').length === s.slots.filter((x) => x.gear).length;
      return { over: s.over, n, same, left: document.querySelectorAll('.fly,.cardback').length, ms: s.slots.map((x) => x.m).filter(Boolean).length };
    })()`);
    ok(`${id}：${r.n}手・${r.over}・機械${r.ms}台で終わり、見える数が合う`, !r.err && !!r.over && r.same && !r.left);
    if (r.err) ok(r.err, false);
  }
};

// 自由な遊び：えらぶ・混ぜ直す・出る
const freePlay = async ({ ev, open, has, mouse, st, idle, ok }) => {
  await open('?test=mapwon');
  await mouse('.compass');
  ok('全部起動すると、自由な遊びが開く', await has('.dlg[data-kind=free]'));
  await mouse('[data-act="fr-board:gate"]');
  await mouse('[data-act="fr-pace:fast"]');
  const shelf = () => ev('[...document.querySelectorAll(".fr-crate")].map((e) => e.dataset.act).join()');
  const a = await shelf();
  await mouse('[data-act=fr-mix]');
  ok('混ぜ直すと、荷棚が変わる', a !== (await shelf()));
  const code = await ev('document.querySelector("[data-code]").value');
  await mouse('[data-act=fr-start]');
  await idle();
  ok('えらんだ盤・番号・速さで出る', (await st()).stage === `free:gate:${code}:fast`);
  await open('?test=freewin');
  await sleep(900);
  await mouse('[data-act=free-next]');
  await idle();
  ok('混ぜ直して、続けて出られる', (await st()).stage.startsWith('free:rows:') && (await st()).turn === 1);
  await open('?test=ending');
  await sleep(900);
  await mouse('.banner [data-act=free]');
  ok('締めの場面から、自由な遊びへ行ける', await has('.dlg[data-kind=free]'));
};

// スマホの大きさ：荷棚は引き出し
const phone = async ({ ev, open, has, mouse, st, idle, ok }) => {
  await open('?test=play');
  await mouse('.shelfbtn');
  ok('荷棚の引き出しが開く', !(await ev('document.querySelector(".drawer").hidden')));
  const n = (await st()).disc;
  await mouse('.drawer .crate.can');
  ok('引き出しから札を取れる', (await st()).disc === n + 1);
  await idle();
  await mouse('.shelfbtn');
  ok('引き出しが閉じる', await ev('document.querySelector(".drawer").hidden'));
  await mouse('[data-act="card:pOverheat"]');
  await mouse('.slot.target');
  ok('押して、押して、機械を建てられる', (await st()).ms.filter((x) => x === 'overheat').length === 1);
  await idle();
  await mouse('.lever');
  await idle();
  ok('次の手番へ進む', (await st()).turn === 7);
};

try {
  await Promise.all([part('始める・戻す', startAndUndo), part('起動・次の航路', winAndNext), part('スマホ', phone, [375, 812]), part('終わりまで', playThrough), part('引っぱる・窓', dragAndDialogs), part('続きから・やめる', saveAndQuit), part('自由な遊び', freePlay), part('ふち1', edges(['play'], true)), part('ふち2', edges(['whole', 'win'])), part('ふち3', edges(['free', 'mapmid'])), part('ボット1', botRun([['bell'], ['crane'], ['mill'], ['yard'], ['rift']])), part('ボット2', botRun([['soot'], ['dusk0'], ['whole'], ['play'], ['freego']]))]);
  ok(`エラー 0（${errors.length}）`, !errors.length);
  if (errors.length) console.log(errors.slice(0, 5).join('\n'));
} finally { clearTimeout(stop); await conn.close(); server.close(); }
process.exitCode = bad.length ? 1 : 0;
