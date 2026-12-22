// 「今やること」：次にすることを1行で。at は光らせる所（hand・slot:台・engine・shelf・lever）
import { CARDS, MACHINES } from './content.js';
import { act, canAct } from './game.js';

export const readySlots = (s) => s.slots.flatMap((x, at) => (x.m && canAct(s, { a: 'pour', at }) && s.pool[MACHINES[x.m].need[0]] >= MACHINES[x.m].need[1] - x.have ? [at] : []));
export const affordable = (s) => Object.keys(s.shelf).filter((k) => canAct(s, { a: 'buy', k }));

export function nextTask(s) {
  if (s.over) return { key: 'over', text: s.over === 'win' ? '起動した！' : '日が沈んだ', at: [] };
  if (s.pend) return { key: 'burn', text: '抜く札を1枚えらぼう。抜かなくてもよい', at: ['hand'] };
  const e = { a: 'pour', at: 'E' };
  if (canAct(s, e) && act(s, e, false).s.over === 'win') return { key: 'go', text: '力が足りた！ 主機関を押して、起動しよう', at: ['engine'] };
  if (s.hand.some((c) => canAct(s, { a: 'gear', u: c.u }))) return { key: 'gear', text: '歯車を押してから主機関を押すと、納められる', at: ['hand', 'engine'] };
  if (s.hand.some((c) => canAct(s, { a: 'play', u: c.u }))) return { key: 'play', text: '手札を押して、力をためよう', at: ['hand'] };
  if (s.hand.some((c) => CARDS[c.k].build) && s.slots.some((x) => !x.m)) return { key: 'plan', text: '設計図を押して、空いた台に機械を建てよう', at: ['hand'] };
  const r = readySlots(s);
  const more = s.deck.length + s.discard.length > 0;
  if (r.length && more) return { key: 'pour', text: '光っている機械を押して、力を注ごう', at: r.map((i) => `slot:${i}`) };
  if (affordable(s).length) return { key: 'buy', text: '残った力で、荷棚の札が取れる。力は手番の終わりに消える', at: ['shelf'] };
  if (r.length) return { key: 'pour', text: '光っている機械を押して、力を注ごう', at: r.map((i) => `slot:${i}`) };
  return { key: 'end', text: 'レバーを引いて、次の手番へ。日が沈むまでに起動しよう', at: ['lever'] };
}
