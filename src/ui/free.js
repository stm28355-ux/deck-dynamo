// 自由な遊びの準備：青い設計図の上で、盤・荷棚の番号・速さをえらぶ。荷棚の中身は、出発の前に全部見える。
import { BOARDS, PACES, freeId, freeStage } from '../core/stages.js';
import { CARDS } from '../core/content.js';
import { cardArt } from './art-cards.js';
import { cardClass } from './play.js';
import { goalMarks } from './map.js';
import { machineArt } from './art-machines.js';
import { cardLines, cardMarks, machineOut } from './info.js';
import { icon } from './icons.js';
import { openDialog } from './dialog.js';
import { play } from './audio.js';

export const MAX_CODE = 9999;
export const randomCode = () => 1 + Math.floor(Math.random() * MAX_CODE);

// 盤の小さな見取り図
export function plan(b) {
  const W = 34;
  const H = 26;
  const xy = (q) => [16 + q.x * W, 16 + q.y * H];
  const ex = 16 + b.cols * W - 2;
  const w = ex + 14;
  const h = 32 + (b.rows - 1) * H;
  const line = b.slots.map((q) => { const [x, y] = xy(q); if (q.to === 'E') return `<path d="M${x} ${y}H${ex}"/>`; const [u, v] = xy(b.slots[q.to]); const m = u - W / 2; return `<path d="${y === v ? `M${x} ${y}H${u}` : u === x ? `M${x} ${y}V${v}` : `M${x} ${y}H${m}V${v}H${u}`}"/>`; }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" class="planpic"><g fill="none" stroke="#eaf5ff" stroke-width="3" stroke-linejoin="round">${line}</g>${b.slots.map((q) => { const [x, y] = xy(q); return `<rect x="${x - 10}" y="${y - 8}" width="20" height="16" rx="3" fill="${q.m ? '#ffe27a' : '#1f4f82'}" stroke="#eaf5ff" stroke-width="2.4"/>`; }).join('')}<rect x="${ex - 6}" y="6" width="14" height="${h - 12}" rx="4" fill="#d9483b" stroke="#eaf5ff" stroke-width="2.4"/></svg>`;
}

// pick：前にえらんだ物（{ board, code, pace }）。saved：続きがあれば、その手番
export function openFree(pick, { onStart, onChange, best, resume, onResume }) {
  openDialog({
    title: '自由な遊び', kind: 'free',
    body: (el) => {
      let look = null;
      const draw = () => {
        const st = freeStage(freeId(pick.board, pick.code, pick.pace));
        const kinds = Object.keys(st.shelf);
        if (!kinds.includes(look)) look = kinds[0];
        const c = CARDS[look];
        const mini = [];
        for (const q of st.slots) if (q.m) mini.push(q.m);
        el.innerHTML = `<div class="fr-row"><h4>盤</h4><div class="fr-boards">${BOARDS.map((b) => `<button data-act="fr-board:${b.id}" ${b.id === pick.board ? 'aria-current' : ''}>${plan(b)}<span>${b.name}</span></button>`).join('')}</div></div>
          <div class="fr-row"><h4>荷棚</h4><div class="fr-shelf"><div class="fr-crates">${kinds.map((k) => `<button data-act="fr-look:${k}" class="fr-crate ${cardClass(k)}" ${k === look ? 'aria-current' : ''} aria-label="${CARDS[k].name}"><span class="cr-art">${cardArt(k)}</span><b>${st.shelf[k]}</b></button>`).join('')}</div>
            <div class="fr-look"><span class="fr-pic ${cardClass(look)}">${c.build ? machineArt(c.build) : cardArt(look)}</span><p><b>${c.name}</b><span class="fr-marks">${c.build ? machineOut(c.build, true) : cardMarks(look)}</span><br>${cardLines(look, st.goals).slice(c.build ? 1 : 0).join('<br>')}</p></div>
            <div class="fr-code"><button data-act="fr-mix">${icon('undo')}<span>混ぜ直す</span></button><label>番号<input type="number" min="1" max="${MAX_CODE}" value="${pick.code}" data-code></label><small>同じ番号なら、同じ荷棚になる</small></div></div></div>
          <div class="fr-row"><h4>速さ</h4><div class="fr-pace">${Object.entries(PACES).map(([id, p]) => `<button data-act="fr-pace:${id}" ${id === pick.pace ? 'aria-current' : ''}><b>${p.name}</b><span>${icon('sun')}${p.turns}手番</span></button>`).join('')}<div class="fr-goal"><span>起動の道</span><b>${goalMarks(st.goals)}</b></div></div></div>
          <div class="fr-go">${best(pick.board) ? `<span>この盤の最短 ${best(pick.board)}手番</span>` : ''}${resume ? `<button data-act="fr-resume">続きから・${resume}手番目</button>` : ''}<button data-act="fr-start" class="go">船を出す</button></div>`;
      };
      el.addEventListener('click', (e) => {
        const a = e.target.closest('[data-act]')?.dataset.act;
        if (!a) return;
        const [k, v] = a.split(':');
        if (k === 'fr-start') { onStart(freeId(pick.board, pick.code, pick.pace)); return; }
        if (k === 'fr-resume') { onResume(); return; }
        if (k === 'fr-board') pick.board = v;
        else if (k === 'fr-pace') pick.pace = v;
        else if (k === 'fr-look') look = v;
        else if (k === 'fr-mix') { pick.code = randomCode(); play('shuffle'); } else return;
        if (k !== 'fr-mix') play('pick');
        onChange(pick);
        draw();
      });
      el.addEventListener('change', (e) => {
        if (!e.target.matches('[data-code]')) return;
        pick.code = Math.max(1, Math.min(MAX_CODE, Math.round(Number(e.target.value)) || 1));
        onChange(pick);
        draw();
      });
      draw();
    },
  });
}
