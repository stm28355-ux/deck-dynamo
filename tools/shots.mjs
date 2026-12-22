// 本物の大きさの画面写真と、はみ出しの測り（手順34）。?test=場面 を全部、5つの大きさで撮る。
// node tools/shots.mjs <出力フォルダ（scratchpad に）> [--browser chrome|edge] [--only 場面,場面]
// 幅 375 は、ブラウザの画面の大きさの差し替え（スマホ扱い）で撮る。写真は PNG、測りは画面に出す。
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { launch, attach, sleep } from './cdp.mjs';
import { serve } from './serve.mjs';

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const out = args[0] && !args[0].startsWith('--') ? args[0] : join(tmpdir(), `shots-${Date.now()}`);
const browser = arg('--browser', 'chrome');
const only = arg('--only', null)?.split(',');
// 1366×657 は、1366×768 のノートPCでブラウザの枠を引いた中身（Rucksack Relay で、768 では収まり 657 で切れた）
const SIZES = [[1920, 1080, false], [1366, 657, false], [1024, 768, false], [375, 812, true], [812, 375, true]];
const PORT = 5390;
const base = `http://localhost:${PORT}`;
mkdirSync(out, { recursive: true });

// はみ出し・切れた文字・小さすぎる文字
const CHECK = `(() => {
  const out = [];
  const W = innerWidth;
  const H = innerHeight;
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\\s+/).join('.') : '';
    const name = el.tagName.toLowerCase() + cls + (el.dataset.act ? '[' + el.dataset.act + ']' : '');
    const fixed = el.closest('.dlg');
    // 流す欄・切る欄の中の物は、外側の欄の枠を全部重ねて切ってから測る（隠れた物は数えない。Glimmer Glade の用語集で、隠れた項目を「窓から出る」と数えた）
    const q = { left: -1e9, right: 1e9, top: -1e9, bottom: 1e9 };
    for (let clip = el.parentElement; clip && clip !== document.body; clip = clip.parentElement) {
      const o = getComputedStyle(clip);
      if (!/(auto|scroll|hidden|clip)/.test(o.overflowY + o.overflowX)) continue;
      const cr = clip.getBoundingClientRect();
      q.left = Math.max(q.left, cr.left); q.right = Math.min(q.right, cr.right); q.top = Math.max(q.top, cr.top); q.bottom = Math.min(q.bottom, cr.bottom);
    }
    if (r.top >= q.bottom - 1 || r.bottom <= q.top + 1 || r.left >= q.right - 1 || r.right <= q.left + 1) continue;
    if (Math.min(r.right, q.right) > W + 1 || Math.max(r.left, q.left) < -1) out.push(name + ' 画面の横から出る');
    if (fixed && (Math.min(r.bottom, q.bottom) > H + 1 || Math.max(r.top, q.top) < -1)) out.push(name + ' 窓が画面の縦から出る');
    if (['hidden', 'clip'].includes(cs.overflowX) && el.scrollWidth > el.clientWidth + 1 && el.textContent.trim()) out.push(name + ' 文字が切れる');
    const fs = parseFloat(cs.fontSize);
    if (fs < 11 && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) out.push(name + ' 文字が小さい ' + fs + 'px');
  }
  return [...new Set(out)].slice(0, 15);
})()`;

async function open(p, url) {
  await p.send('Page.navigate', { url });
  for (let i = 0; i < 100; i++) {
    await sleep(100);
    try { if (await p.evaluate('window.__ready === true && document.readyState === "complete"')) return; } catch { /* 読み込み中 */ }
  }
  throw new Error(`開けない：${url}`);
}

const server = await serve(PORT);
const prof = join(tmpdir(), `shots-prof-${Date.now()}`);
const conn = await launch({ browser, headless: true, port: 9390, userDataDir: prof });
try {
  const page = async () => { const { targetId } = await conn.send('Target.createTarget', { url: 'about:blank', newWindow: true }); const p = await attach(conn, targetId); await p.send('Page.enable'); return p; };
  const first = await page();
  await open(first, `${base}/?test`);
  const scenes = (await first.evaluate('window.__scenes')).filter((s) => !only || only.includes(s.name));
  let bad = 0;
  // 大きさごとに窓を分けて、同時に撮る
  await Promise.all(SIZES.map(async ([w, h, mobile]) => {
    const p = await page();
    await p.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
    if (mobile) await p.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    for (const sc of scenes) {
      await open(p, `${base}/?test=${sc.name}`);
      await sleep(300);
      const { data } = await p.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(out, `${w}x${h}-${sc.name}.png`), Buffer.from(data, 'base64'));
      const issues = await p.evaluate(CHECK);
      bad += issues.length;
      console.log(`${issues.length ? '×' : '○'} ${w}x${h} ${sc.name}（${sc.note}）${issues.length ? '\n    ' + issues.join('\n    ') : ''}`);
    }
  }));
  console.log(`\n写真：${out}（${SIZES.length * scenes.length} 枚）。見つかったこと ${bad} 件`);
} finally {
  await conn.close();
  server.close();
  try { rmSync(prof, { recursive: true, force: true }); } catch { /* 使用中 */ }
}
