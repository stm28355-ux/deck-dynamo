// 物の説明の文。数は表から作る。力は印＋数で見せる（文字を読まなくても分かるように）。
import { CARDS, COLORS, MACHINES, POWER, specOf } from '../core/content.js';
import { CUT, act, canAct, needOf, useful } from '../core/game.js';
import { icon } from './icons.js';

export const pw = (c, n) => `<span class="pw" title="${POWER[c].name}${n}">${icon(c)}<b>${n}</b></span>`;
export const powers = (o) => COLORS.filter((c) => o?.[c]).map((c) => pw(c, o[c])).join('');

// 機械の働きの文。m は表の値（歯車が付いた時は up を重ねた物）
function does(m) {
  const out = [];
  if (m.out) out.push(`${m.out.map(([c, n]) => pw(c, n)).join('')} を管の先へ流す`);
  if (m.kinds) out.push(`この手番に動いた機械の種類1つにつき ${pw(...m.kinds)} を管の先へ流す`);
  if (m.dawn) out.push(`手番の始めに ${pw(...m.dawn)} を管の先へ流す`);
  if (m.hold) out.push(`手番の終わりに余った力を <b>${m.hold}</b> までしまう。押すと全部、管の先へ流す`);
  if (m.sweep) out.push(`すすの札を1枚抜いて、${pw(...m.sweep)} を管の先へ流す`);
  if (m.again) out.push('管のすぐ手前の機械を、力なしでもう1回動かす');
  if (m.take) out.push(`捨て札の上から${m.take}枚を手札に入れる。取ったばかりの札が一番上`);
  if (m.copy) out.push(`直前に出した札の写しを${m.copy}枚、捨て札に入れる`);
  if (m.spin) out.push(`この手番、札を出すたびに ${pw(...m.spin)} を管の先へ流す。回すほど重なる`);
  if (m.make) out.push(`${CARDS[m.make].name}の札を1枚作り、捨て札に入れる`);
  if (m.draw) out.push(`札を${m.draw}枚引く`);
  if (m.burn) out.push(`手札を1枚抜いて、${pw(...m.burn)} を管の先へ流す。すすなら ${pw(...m.burnSoot)}`);
  if (m.soot) out.push('すすの札が1枚、捨て札に入る');
  return out.join('。');
}
// 歯車で変わる所だけを短く
export function gearLine(id) {
  const { up } = MACHINES[id];
  const p = [];
  if (up.out) p.push(up.out.map(([c, n]) => pw(c, n)).join(''));
  for (const k of ['spin', 'sweep', 'dawn', 'burn']) if (up[k]) p.push(pw(...up[k]));
  if (up.kinds) p.push(`1種類につき ${pw(...up.kinds)}`);
  if (up.draw && !MACHINES[id].draw) return `${icon('gear')} を付けると、札も${up.draw}枚引く`;
  if (up.draw) p.push(`札${up.draw}枚`);
  if (up.hold) p.push(`しまえる力が ${up.hold}`);
  if (up.take) p.push(`${up.take}枚`);
  if (up.copy) p.push(`写し${up.copy}枚`);
  return `${icon('gear')} を付けると、${p.join('・')} になる`;
}
export function machineLines(id, gear = 0) {
  const m = specOf({ m: id, gear });
  return [`${m.need ? `${pw(...m.need)} で動く。` : ''}${does(m)}`];
}
export function cardLines(k, goals = null) {
  const c = CARDS[k];
  if (k === 'soot') return ['何もできない札。手札の場所をとる'];
  if (k === 'gear') return ['機械に付けると、その機械がずっと強くなる。1台に1枚まで', goals && !goals.gears ? '' : '主機関に納めると、札を1枚引く。ほかの道にいる力も減る'].filter(Boolean);
  if (c.build) return ['空いた台に建つ。建つと、この札は山から抜ける', machineLines(c.build)[0]];
  const out = [];
  if (c.give) out.push(`${powers(c.give)} がたまる`);
  if (c.per) out.push(`この手番に出した札${c.per[1]}枚ごとに ${pw(c.per[0], 1)} がたまる。この札も数える`);
  if (c.echo) out.push('直前に出した札と、同じ働きをする');
  if (c.target) out.push('機械を1台えらび、力なしで動かす');
  if (c.twice) out.push('次に動く機械が2回動く');
  if (c.next) out.push(`次の手番、札を${c.next}枚多く引く`);
  if (c.drawKinds) out.push(`この手番に動いた機械の種類の数だけ、札を引く。${c.drawKinds}枚まで`);
  if (c.broom) out.push('すすの札を全部抜き、抜いた数だけ札を引く。そのあと、もう1枚引く');
  else if (c.draw) out.push(`札を${c.draw}枚引く`);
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
  if (c.echo) h += icon('echo');
  if (c.next) h += `${icon('sun')}${icon('card')}<b>＋${c.next}</b>`;
  if (c.drawKinds) h += `${icon('mach')}${icon('arrow', 'sm')}${icon('card')}`;
  if (c.broom) h += icon('nosoot');
  if (c.target) h += icon('fire');
  if (c.twice) h += `${icon('twice')}<b>×2</b>`;
  if (c.scrap) h += icon('scrap');
  if (c.draw) h += `${icon('card')}<b>＋${c.draw}</b>`;
  if (c.build) h += machineOut(c.build, true);
  if (c.soot) h += icon('soot');
  if (k === 'gear') h += icon('gear');
  if (k === 'soot') h += icon('soot');
  return h;
}
// 機械の働きの印（いる力 → 出る物）
export function machineOut(id, withNeed = false, gear = 0) {
  const m = specOf({ m: id, gear });
  const cn = ([c, n]) => `${icon(c)}<b>${n}</b>`;
  let h = withNeed ? (m.need ? `${icon(m.need[0])}<b>${m.need[1]}</b>${icon('arrow', 'sm')}` : `${icon(m.dawn ? 'sun' : 'moon')}${icon('arrow', 'sm')}`) : '';
  if (m.out) h += m.out.length > 1 ? `<span class="tri">${m.out.map(([c]) => icon(c)).join('')}</span><b>各${m.out[0][1]}</b>` : m.out.map(cn).join('');
  if (m.kinds) h += `${icon('mach')}<b>×</b>${cn(m.kinds)}`;
  if (m.dawn) h += cn(m.dawn);
  if (m.hold) h += `${icon('tank')}<b>${m.hold}</b>`;
  if (m.sweep) h += `${icon('nosoot')}${cn(m.sweep)}`;
  if (m.again) h += icon('back');
  if (m.take) h += `${icon('take')}<b>${m.take}</b>`;
  if (m.copy) h += `${icon('copy')}<b>${m.copy}</b>`;
  if (m.spin) h += `${icon('card')}${icon('arrow', 'sm')}${cn(m.spin)}`;
  if (m.make) h += `${icon(m.make)}<b>1</b>`;
  if (m.draw) h += `${icon('card')}<b>＋${m.draw}</b>`;
  if (m.burn) h += `${icon('scrap')}${cn(m.burn)}`;
  if (m.soot) h += icon('soot');
  return h;
}

// 注ぐと何が起きるか（引く札の中身は見せない）
export function preview(s, a) {
  if (!canAct(s, a)) return null;
  const { ev } = act(s, a);
  const o = { runs: 0, draw: 0, eng: { f: 0, s: 0, t: 0 }, at: new Set(), win: false, make: 0, spin: 0, take: 0 };
  for (const e of ev) {
    if (e.e === 'run') { o.runs++; o.at.add(e.at); }
    if (e.e === 'draw') o.draw += e.cards.length;
    if (e.e === 'make' && e.k === 'gear') o.make++;
    if (e.e === 'take') o.take++;
    if (e.e === 'spin') o.spin++;
    if (e.e === 'flow' && e.path.at(-1) === 'E' && !e.lost) o.eng[e.c] += e.n;
    if (e.e === 'win') o.win = true;
  }
  return o;
}
export function previewLine(s, at) {
  const x = s.slots[at];
  const m = specOf(x);
  if (m.dawn) return '次の手番の始めに回る';
  if (m.hold) {
    const e = powers(x.hold);
    if (!e) return '今は空。余った力があると、手番の終わりに入る';
    const p = preview(s, { a: 'pour', at });
    return `中身 ${e}。${tell(p)}`;
  }
  if (!useful(s, at)) return { sweep: 'すすの札がないので、今は受け取らない', take: '捨て札がないので、今は受け取らない', copy: '札を出してから動かせる', again: '管のすぐ手前に、動かせる機械がない', burn: '手札がないので、今は受け取らない' }[Object.keys(m).find((k) => ['sweep', 'take', 'copy', 'again', 'burn'].includes(k))];
  if (m.take) { const top = s.discard.findLast((c) => c.k !== 'soot'); const [c, need] = m.need; if (s.pool[c] + (x.have % need) >= need) return `今押すと：${icon('take')}<b>${CARDS[top.k].name}</b> が手札に来る`; }
  const [c, need] = m.need;
  const lack = need - (x.have % need);
  if (s.pool[c] < lack) return s.pool[c] ? `注ぐと ${pw(c, s.pool[c])} たまる。動くには あと ${pw(c, lack - s.pool[c])}` : `あと ${pw(c, lack)} で動く`;
  return tell(preview(s, { a: 'pour', at }));
}
function tell(p) {
  const parts = [`${p.runs}回動く`];
  if (p.draw) parts.push(`${icon('card')}<b>＋${p.draw}</b>`);
  if (p.take) parts.push(`${icon('take')}<b>＋${p.take}</b>`);
  if (p.make) parts.push(`${icon('gear')}<b>＋${p.make}</b>`);
  const e = powers(p.eng);
  if (e) parts.push(`主機関へ ${e}`);
  return `今押すと：${parts.join('・')}`;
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
