// 航路図（始まりの画面）：空に浮かぶ島を押すと、船が出る。題名は空にかかる旗。
import { STAGES } from '../core/stages.js';
import { ISLAND, otter, shipOutside } from './art-ship.js';
import { icon } from './icons.js';
import { pw } from './info.js';
import { screenK } from './layout.js';

const rem = (n) => `${n / 10}rem`;
// 島の場所（画面の幅・高さに対する割合）。船は左の下、島は右へ登っていく
const PLACE = { wide: [[0.47, 0.60], [0.655, 0.37], [0.86, 0.55]], tall: [[0.27, 0.47], [0.72, 0.58], [0.31, 0.77]] };

export const goalMarks = (g) => [
  g.mass ? pw('f', g.mass) : '',
  g.trio ? `<span class="pw">${icon('f')}${icon('s')}${icon('t')}<b>${g.trio}</b></span>` : '',
  g.gears ? `<span class="pw">${icon('gear')}<b>${g.gears}</b></span>` : '',
].filter(Boolean).join('<i class="or"></i>');

// 題名：空にかかる旗
const title = `<svg viewBox="0 0 520 130" class="title" role="img" aria-label="Deck Dynamo">
  <path d="M6 16h508l-22 40 22 40H6l22-40z" fill="#d9483b" stroke="#3b2a30" stroke-width="5" stroke-linejoin="round"/><path d="M34 26h450M34 86h450" stroke="#f7ecd4" stroke-width="3" stroke-dasharray="9 7"/>
  <text x="260" y="73" text-anchor="middle" class="t-main" textLength="400" lengthAdjust="spacingAndGlyphs">DECK DYNAMO</text>
  <path d="M60 96v22M460 96v22" stroke="#3b2a30" stroke-width="4"/></svg>`;

export function buildMap(root, { rec, saved, open }) {
  const { portrait, VW, VH } = screenK();
  root.className = `map ${portrait ? 'tall' : 'wide'}`;
  const pl = PLACE[portrait ? 'tall' : 'wide'];
  const at = (i) => [pl[i][0] * VW, pl[i][1] * VH];
  const ship = portrait ? [VW * 0.66, VH * 0.315] : [VW * 0.205, VH * 0.56];
  const line = [ship, ...STAGES.map((_, i) => at(i))];
  const wins = rec.counts;
  root.innerHTML = `<svg class="route" viewBox="0 0 ${VW} ${VH}"><path d="${line.map(([x, y], i) => (i ? `Q${(line[i - 1][0] + x) / 2} ${Math.min(line[i - 1][1], y) - 26} ${x} ${y}` : `M${x} ${y}`)).join('')}"/></svg>
    <div class="titlebox">${title}<p>札で力をためて、機械を回し、船を飛ばす</p></div>
    <div class="shipbox" style="left:${rem(ship[0])};top:${rem(ship[1])}">${shipOutside}</div>
    ${STAGES.map((st, i) => {
      const [x, y] = at(i);
      const best = rec.max[`best:${st.id}`];
      return `<button class="isle ${wins[`win:${st.id}`] ? 'won' : ''}" data-act="stage:${st.id}" style="left:${rem(x)};top:${rem(y)}">
        <span class="i-art" style="animation-delay:${-i * 1.7}s">${ISLAND[st.id]}</span>
        <span class="i-tag"><b>${st.name}</b><span class="i-goal">${goalMarks(st.goals)}</span><span class="i-turn">${icon('sun')}<b>${st.turns}</b>手番${best ? `<em>最短 ${best}</em>` : ''}</span></span>
        ${wins[`win:${st.id}`] ? '<span class="i-flag"><svg viewBox="0 0 40 54"><path d="M8 4v48" stroke="#3b2a30" stroke-width="5" stroke-linecap="round"/><path d="M8 6h28l-8 9 8 9H8z" fill="#f4c216" stroke="#3b2a30" stroke-width="3" stroke-linejoin="round"/></svg></span>' : ''}
        ${saved?.stage === st.id ? `<span class="i-go">続きから・${saved.turn}手番目</span>` : ''}</button>`;
    }).join('')}
    <div class="menu mapmenu"><button data-act="help" aria-label="遊び方">${icon('help')}</button><button data-act="records" aria-label="記録">${icon('gear')}</button><button data-act="settings" aria-label="設定">${icon('set')}</button></div>`;
  void otter; void open;
}
