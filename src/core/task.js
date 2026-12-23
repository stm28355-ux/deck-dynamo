// 「今やること」：次にすることを1行で。at は光らせる所（hand・slot:台・engine・shelf・lever）
import { CARDS, specOf } from './content.js';
import { act, canAct } from './game.js';

// 今押すと1回は動く機械（蓄圧タンクは、中身があれば）
export const readySlots = (s) => s.slots.flatMap((x, at) => {
  if (!x.m || !canAct(s, { a: 'pour', at })) return [];
  const m = specOf(x);
  return m.hold || s.pool[m.need[0]] + (x.have % m.need[1]) >= m.need[1] ? [at] : [];
});
export const affordable = (s) => Object.keys(s.shelf).filter((k) => canAct(s, { a: 'buy', k }));
export const gearSlots = (s, u) => s.slots.flatMap((_, at) => (canAct(s, { a: 'gear', u, at }) ? [at] : []));

export function nextTask(s) {
  if (s.over) return { key: 'over', text: s.over === 'win' ? '起動した！' : '日が沈んだ', at: [] };
  if (s.pend) return { key: 'burn', text: '抜く札を1枚えらぼう。抜かなくてもよい', at: ['hand'] };
  const e = { a: 'pour', at: 'E' };
  if (canAct(s, e) && act(s, e, false).s.over === 'win') return { key: 'go', text: '力が足りた！ 主機関を押して、起動しよう', at: ['engine'] };
  const gear = s.hand.find((c) => c.k === 'gear');
  const g = gear && { put: gearSlots(s, gear.u).length > 0, give: canAct(s, { a: 'gear', u: gear.u }) };
  if (g?.put || g?.give) return { key: 'gear', text: g.give ? (g.put ? '歯車を押して、機械に付けるか、主機関に納めよう' : '歯車を押してから、主機関に納めよう') : '歯車を押して、強くしたい機械に付けよう', at: ['hand'] };
  if (s.hand.some((c) => canAct(s, { a: 'play', u: c.u }))) return { key: 'play', text: '手札を押して、力をためよう', at: ['hand'] };
  if (s.hand.some((c) => CARDS[c.k].build) && s.slots.some((x) => !x.m)) return { key: 'plan', text: '設計図を押して、空いた台に機械を建てよう', at: ['hand'] };
  const r = readySlots(s);
  const more = s.deck.length + s.discard.length > 0;
  if (r.length && more) return { key: 'pour', text: '光っている機械を押して、力を注ごう', at: r.map((i) => `slot:${i}`) };
  if (affordable(s).length) return { key: 'buy', text: '残った力で、荷棚の札が取れる。力は手番の終わりに消える', at: ['shelf'] };
  if (r.length) return { key: 'pour', text: '光っている機械を押して、力を注ごう', at: r.map((i) => `slot:${i}`) };
  return { key: 'end', text: 'レバーを引いて、次の手番へ。日が沈むまでに起動しよう', at: ['lever'] };
}
