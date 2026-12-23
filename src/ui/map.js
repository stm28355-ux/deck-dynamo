// 航路図（始まりの画面）：空に浮かぶ島を押すと、船が出る。題名は空にかかる旗。
// 左に船（乗ってきた仲間が甲板に並ぶ）、右に8つの島、左の下に自由な遊びの羅針盤。
import { STAGES } from '../core/stages.js';
import { crewOf, freeOpen, isOpen } from '../core/story.js';
import { ISLAND, shipOutside } from './art-ship.js';
import { CREW } from './art-crew.js';
import { icon } from './icons.js';
import { pw } from './info.js';
import { screenK } from './layout.js';

const rem = (n) => `${n / 10}rem`;
// 島の場所（画面の幅・高さに対する割合）。横長は下の段を右へ、上の段を左へ戻る。縦長は2列をジグザグに下る
const PLACE = {
  wide: [[0.425, 0.735], [0.58, 0.765], [0.74, 0.73], [0.9, 0.765], [0.9, 0.35], [0.74, 0.295], [0.58, 0.335], [0.425, 0.295]],
  tall: [[0.27, 0], [0.74, 0.1], [0.74, 1], [0.27, 1.1], [0.27, 2.1], [0.74, 2.2], [0.74, 3.1], [0.27, 3.2]],
};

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
export const flag = '<svg viewBox="0 0 40 54"><path d="M8 4v48" stroke="#3b2a30" stroke-width="5" stroke-linecap="round"/><path d="M8 6h28l-8 9 8 9H8z" fill="#f4c216" stroke="#3b2a30" stroke-width="3" stroke-linejoin="round"/></svg>';

// 外から見た船。仲間は甲板の手すりの上から顔を出す（% は船の絵の中の場所。まん中はカワウソ）
const SEAT = [[53.5, 65], [61, 65], [68.5, 65], [27.5, 65], [76, 63.5], [20.5, 62], [46.500, 65], [83, 60.5]];
export const shipWith = (crew) => `<div class="shipart">${crew.map((id, i) => `<span class="seat" style="left:${SEAT[i][0]}%;top:${SEAT[i][1]}%;--d:${-i * 0.41}s">${CREW[id].art}</span>`).join('')}${shipOutside}</div>`;

export function buildMap(root, { rec, saved }) {
  const { portrait, VW, VH } = screenK();
  root.className = `map ${portrait ? 'tall' : 'wide'}`;
  const pl = PLACE[portrait ? 'tall' : 'wide'];
  const top = 218;
  const row = (VH - top - 76) / 3.2;
  const at = (i) => (portrait ? [pl[i][0] * VW, top + pl[i][1] * row] : [pl[i][0] * VW, pl[i][1] * VH]);
  const ship = portrait ? [VW * 0.77, 108] : [VW * 0.16, VH * 0.48];
  const wins = rec.counts;
  const crew = crewOf(rec);
  const pts = STAGES.map((_, i) => at(i));
  // 開いている所までの道は濃く、先の道は薄く
  const seg = (a, b, on) => `<path class="${on ? '' : 'far'}" d="M${a[0]} ${a[1]}Q${(a[0] + b[0]) / 2} ${Math.min(a[1], b[1]) - 26} ${b[0]} ${b[1]}"/>`;
  const line = [ship, ...pts];
  const last = STAGES.findLast((x) => isOpen(rec, x.id));
  const free = freeOpen(rec);
  const savedFree = saved?.stage.startsWith('free:');
  root.innerHTML = `<svg class="route" viewBox="0 0 ${VW} ${VH}">${line.slice(1).map((b, i) => seg(line[i], b, isOpen(rec, STAGES[i].id))).join('')}</svg>
    <div class="titlebox">${title}<p>札で力をためて、機械を回し、船を飛ばす</p></div>
    <div class="shipbox" style="left:${rem(ship[0])};top:${rem(ship[1])}">${shipWith(crew)}</div>
    ${STAGES.map((st, i) => {
      const [x, y] = at(i);
      const best = rec.max[`best:${st.id}`];
      const on = isOpen(rec, st.id);
      return `<button class="isle ${wins[`win:${st.id}`] ? 'won' : ''} ${on ? '' : 'locked'} ${on && st === last && !wins[`win:${st.id}`] ? 'next' : ''}" data-act="${on ? 'stage' : 'locked'}:${st.id}" style="left:${rem(x)};top:${rem(y)}">
        <span class="i-art" style="animation-delay:${-i * 1.7}s">${ISLAND[st.id]}${on ? '' : `<span class="i-lock">${icon('lock')}</span>`}</span>
        <span class="i-tag"><b><i>${i + 1}</i>${st.name}</b><span class="i-goal">${goalMarks(st.goals)}</span><span class="i-turn">${icon('sun')}<b>${st.turns}</b>手番${best ? `<em>最短 ${best}</em>` : ''}</span></span>
        ${wins[`win:${st.id}`] ? `<span class="i-flag">${flag}</span>` : ''}
        ${saved?.stage === st.id ? `<span class="i-go">続きから・${saved.turn}手番目</span>` : ''}</button>`;
    }).join('')}
    <button class="compass ${free ? '' : 'locked'}" data-act="${free ? 'free' : 'locked:free'}"><span class="i-art">${ISLAND.free}${free ? '' : `<span class="i-lock">${icon('lock')}</span>`}</span><span class="i-tag"><b>自由な遊び</b><span>${savedFree ? `<em>続きから・${saved.turn}手番目</em>` : free ? '盤と荷棚が毎回変わる' : `${STAGES.at(-1).name}の先`}</span></span></button>
    <div class="toast" hidden></div>
    <div class="menu mapmenu"><button data-act="help" aria-label="遊び方">${icon('help')}</button><button data-act="records" aria-label="記録">${icon('log')}</button><button data-act="settings" aria-label="設定">${icon('set')}</button></div>`;
}
