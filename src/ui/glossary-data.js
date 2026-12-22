// 遊び方と用語集の中身（手順10）。図が先、文は3行まで。数は表から作る。
// 画面に依らない文字列だけなので、node のテストで中身を確かめられる（test/glossary.test.js）。
import { CARDS, MACHINES, POWER } from '../core/content.js';
import { START_DECK } from '../core/content.js';
import { STAGES } from '../core/stages.js';
import { icon } from './icons.js';
import { machineArt } from './art-machines.js';
import { cardArt } from './art-cards.js';
import { cardLines, cutLine, machineLines, machineOut, pw } from './info.js';

const box = (h, cls = '') => `<div class="gl-fig ${cls}">${h}</div>`;
const mini = (k) => `<span class="gl-card">${cardArt(k)}</span>`;
const arrow = icon('arrow');
const plate = (m) => `<span class="gl-mach">${machineArt(m)}<span>${machineOut(m, true)}</span></span>`;

// 今の航路に出る物だけを載せる（始めの山札・荷棚・始めの台・機械が作る札）
const inDeck = new Set([...(Array.isArray(START_DECK) ? START_DECK : Object.keys(START_DECK)), ...STAGES.flatMap((s) => Object.keys(s.shelf))]);
export const usedMachines = Object.keys(MACHINES).filter((m) => STAGES.some((s) => s.slots.some((q) => q.m === m)) || [...inDeck].some((k) => CARDS[k].build === m));
for (const m of usedMachines) { if (MACHINES[m].make) inDeck.add(MACHINES[m].make); if (MACHINES[m].soot) inDeck.add('soot'); }
export const usedCards = Object.keys(CARDS).filter((k) => inDeck.has(k) && !CARDS[k].build);

// 分類 → 項目。項目は { id, name, tile: 一覧の絵, fig: () => HTML, text: [最大3行] }。先頭は遊びのひとまわり
export const GLOSSARY = [
  { cat: '遊び方', items: [
    { id: 'cycle', name: 'ひとまわり', tile: icon('card'), fig: () => box(`${mini('spark')}${mini('spark')}${arrow}${pw('f', 2)}${arrow}${plate('boiler')}${arrow}${plate('winch')}${arrow}${icon('card')}<b>＋2</b>`), text: ['手札を押すと、力が力だめにたまる。', '機械を押すと力を注ぐ。動いた機械の力は、管の先の機械へ流れる。', '引いた札をまた出して、日が沈むまでに主機関を起動する。'] },
    { id: 'goal', name: '起動の道', tile: icon('f'), fig: () => box(`${pw('f', 36)}<i class="or"></i>${icon('f')}${icon('s')}${icon('t')}<b>9</b><i class="or"></i>${icon('gear')}<b>6</b>`), text: ['主機関の計器のうち、どれか1つを満たせば起動する。', '火と3色は、1つの手番の間に入れる。手番が終わると抜ける。', `歯車は納めたまま残る。${cutLine()}。`] },
    { id: 'pour', name: '注ぐ', tile: icon('arrow'), fig: () => box(`${pw('f', 2)}${arrow}${plate('boiler')}`), text: ['機械を押すと、1回動く分だけ力だめから入る。', '足りない分はたまったまま、次の手番にも残る。', '札を引っぱって機械の上で放すと、出すのと注ぐのを一度にできる。'] },
    { id: 'pipe', name: '管', tile: icon('arrow'), fig: () => box(`${plate('boiler')}${arrow}${plate('winch')}${arrow}${plate('dynamo')}`), text: ['機械が出した力は、管の先で最初に受け取れる機械に入る。', '受け取れる機械がなければ、主機関まで流れる。', '力だめには戻らない。力を増やす機械は、手前の台ほど長くつながる。'] },
    { id: 'shelf', name: '荷棚', tile: icon('build'), fig: () => box(`${icon('f')}${icon('f')}${arrow}${mini('coal')}${arrow}${icon('card')}`), text: ['下に出ている力を払うと、その札が捨て札に入る。', '山札がなくなると、捨て札を混ぜて山にする。その時から引ける。', '同じ札は、左上の数だけ取れる。'] },
  ] },
  { cat: '力', items: Object.keys(POWER).map((c) => ({ id: `p-${c}`, name: POWER[c].name, tile: icon(c), fig: () => box(`${icon(c)}${arrow}${usedMachines.filter((m) => MACHINES[m].need[0] === c).slice(0, 3).map(plate).join('')}`), text: [`${pw(c, 1)} は、札を出すとたまる力。右の機械が受け取る。`, '注ぐ・荷棚の札を取る、のどちらにも使える。'] })) },
  { cat: '機械', items: usedMachines.map((m) => ({ id: `m-${m}`, name: MACHINES[m].name, tile: machineArt(m), fig: () => box(plate(m), 'one'), text: machineLines(m) })) },
  { cat: '札', items: usedCards.map((k) => ({ id: `c-${k}`, name: CARDS[k].name, tile: cardArt(k), fig: () => box(mini(k), 'one'), text: cardLines(k, { gears: 1 }) })) },
];
