// 物の説明の文。数は表から作る。力は印＋数で見せる（文字を読まなくても分かるように）。
import { CARDS, COLORS, MACHINES, POWER } from '../core/content.js';
import { CUT, act, canAct, needOf } from '../core/game.js';
import { icon } from './icons.js';

export const pw = (c, n) => `<span class="pw" title="${POWER[c].name}${n}">${icon(c)}<b>${n}</b></span>`;
export const powers = (o) => COLORS.filter((c) => o?.[c]).map((c) => pw(c, o[c])).join('');

export function machineLines(id) {
  const m = MACHINES[id];
  const out = [];
  if (m.out) out.push(`${m.out.map(([c, n]) => pw(c, n)).join('')} を管の先へ流す`);
  if (m.draw) out.push(`札を${m.draw}枚引く`);
  if (m.spin) out.push(`この手番、札を出すたびに ${pw(...m.spin)} を管の先へ流す。回すほど重なる`);
  if (m.make) out.push(`${CARDS[m.make].name}の札を1枚作り、捨て札に入れる`);
  if (m.burn) out.push(`手札を1枚抜いて、${pw(...m.burn)} を管の先へ流す`);
  if (m.soot) out.push('すすの札が1枚、捨て札に入る');
  return [`${pw(...m.need)} で動く。${out.join('。')}`];
}
export function cardLines(k, goals = null) {
  const c = CARDS[k];
  if (k === 'soot') return ['何もできない札。手札の場所をとる'];
  if (k === 'gear') return [goals && !goals.gears ? '' : '主機関に納めると、札を1枚引く。ほかの道にいる力も減る', `納めずに出せば ${powers(c.give)}`].filter(Boolean);
  if (c.build) return [`空いた台に建つ。建つと、この札は山から抜ける`, machineLines(c.build)[0]];
  const out = [];
  if (c.give) out.push(`${powers(c.give)} がたまる`);
  if (c.per) out.push(`この手番に出した札${c.per[1]}枚ごとに ${pw(c.per[0], 1)} がたまる。この札も数える`);
  if (c.target) out.push('機械を1台えらび、力なしで動かす');
  if (c.twice) out.push('次に動く機械が2回動く');
  if (c.draw) out.push(`札を${c.draw}枚引く`);
  if (c.scrap) out.push(`手札を1枚抜いてよい。抜いたら ${powers(c.scrap)} がたまる`);
  if (c.soot) out.push('すすの札が1枚、捨て札に入る');
  return [out.join('。')];
}
// 札の上に出す、効き目の印
export function cardMarks(k) {
  const c = CARDS[k];
  let h = '';
  if (c.give) h += COLORS.map((x) => (c.give[x] > 3 ? `${icon(x)}<b>${c.give[x]}</b>` : icon(x).repeat(c.give[x] ?? 0))).join('');
  if (c.per) h += `${icon('card')}<b>${c.per[1]}</b>${icon('arrow', 'sm')}${icon(c.per[0])}`;
  if (c.target) h += icon('fire');
  if (c.twice) h += `${icon('twice')}<b>×2</b>`;
  if (c.scrap) h += icon('scrap');
  if (c.draw) h += `${icon('card')}<b>＋${c.draw}</b>`;
  if (c.build) h += machineOut(c.build, true);
  if (k === 'gear') h += icon('gear');
  if (k === 'soot') h += icon('soot');
  return h;
}
// 機械の働きの印（いる力 → 出る物）
export function machineOut(id, withNeed = false) {
  const m = MACHINES[id];
  let h = withNeed ? `${icon(m.need[0])}<b>${m.need[1]}</b>${icon('arrow', 'sm')}` : '';
  if (m.out) h += m.out.length > 1 ? `<span class="tri">${m.out.map(([c]) => icon(c)).join('')}</span><b>各${m.out[0][1]}</b>` : m.out.map(([c, n]) => `${icon(c)}<b>${n}</b>`).join('');
  if (m.draw) h += `${icon('card')}<b>＋${m.draw}</b>`;
  if (m.spin) h += `${icon('card')}${icon('arrow', 'sm')}${icon(m.spin[0])}`;
  if (m.make) h += `${icon(m.make)}<b>1</b>`;
  if (m.burn) h += icon('scrap');
  if (m.soot) h += icon('soot');
  return h;
}

// 注ぐと何が起きるか（引く札の中身は見せない）
export function preview(s, a) {
  if (!canAct(s, a)) return null;
  const { ev } = act(s, a);
  const o = { runs: 0, draw: 0, eng: { f: 0, s: 0, t: 0 }, at: new Set(), win: false, make: 0, spin: 0 };
  for (const e of ev) {
    if (e.e === 'run') { o.runs++; o.at.add(e.at); }
    if (e.e === 'draw') o.draw += e.cards.length;
    if (e.e === 'make' && e.k !== 'soot') o.make++;
    if (e.e === 'spin') o.spin++;
    if (e.e === 'flow' && e.path.at(-1) === 'E' && !e.lost) o.eng[e.c] += e.n;
    if (e.e === 'win') o.win = true;
  }
  return o;
}
export function previewLine(s, at) {
  const m = MACHINES[s.slots[at].m];
  const [c, need] = m.need;
  const lack = need - s.slots[at].have;
  if (s.pool[c] < lack) return s.pool[c] ? `注ぐと ${pw(c, s.pool[c])} たまる。動くには あと ${pw(c, lack - s.pool[c])}` : `あと ${pw(c, lack)} で動く`;
  const p = preview(s, { a: 'pour', at });
  const parts = [`${p.runs}回動く`];
  if (p.draw) parts.push(`${icon('card')}<b>＋${p.draw}</b>`);
  if (p.make) parts.push(`${icon('gear')}<b>＋${p.make}</b>`);
  const e = powers(p.eng);
  if (e) parts.push(`主機関へ ${e}`);
  return `今注ぐと：${parts.join('・')}`;
}
export function goalLines(s) {
  const g = needOf;
  const out = [];
  const st = s;
  const goals = ['mass', 'trio', 'gears'].filter((x) => needOf(st, x));
  if (goals.includes('mass')) out.push(`1手番で ${pw('f', g(s, 'mass'))} を入れる`);
  if (goals.includes('trio')) out.push(`1手番で ${pw('f', g(s, 'trio'))}${pw('s', g(s, 'trio'))}${pw('t', g(s, 'trio'))} をそろえる`);
  if (goals.includes('gears')) out.push(`${icon('gear')}<b>${g(s, 'gears')}</b> 枚を納める`);
  return out;
}
export const cutLine = () => `歯車を1枚納めるごとに、いる力が ${pw('f', CUT.mass)} と、3色は1ずつ減る`;
