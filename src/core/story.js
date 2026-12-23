// 物語：航路を1つ飛ぶたびに、仲間が1匹乗ってくる。せりふは、次の航路で新しく増えることを1つだけ言う。
import { STAGES } from './stages.js';

export const STORY = {
  calm: { who: 'ペンギン', say: 'つぎは鐘つき塔。管は長いよ。いちばん手前の機械から注ぐと、奥まで回るんだ' },
  bell: { who: 'フクロウ', say: '荷揚げの島の仕分け機はな、捨て札の一番上を手札に戻す。取ったばかりの札が、すぐ使えるぞ' },
  crane: { who: 'くま', say: '風車の丘じゃ、札をたくさん出した手番に火が増える。一気に回せ！' },
  mill: { who: 'ひつじ', say: 'つぎの浮きドックは、ほとんど空っぽ。どこに何を建てるか、えらべるよ…ふわあ' },
  yard: { who: 'ビーバー', say: '雲の切れ間には、起動の道が2つある。火でも、3色でも、好きな方でいいよ' },
  rift: { who: 'ねこ', say: 'すすの谷では歯車が作れるの。機械に付けるか、主機関に納めるか。なやむわね' },
  soot: { who: 'たぬき', say: 'さいごは夕焼けの関所。道は3つとも開いてる。すきな回し方で行こう' },
  dusk: { who: 'きつね', say: 'おみごと。門を開けましょう。この先の空は、どこへ飛んでもかまいません' },
};

export const won = (rec, id) => (rec.counts[`win:${id}`] ?? 0) > 0;
export const LOSSES = 2; // 同じ航路でこの回数だけ日が沈んだら、次の航路も開く
// 航路は順に開く。前に起動した航路は、いつでも開いている
export function isOpen(rec, id) {
  const i = STAGES.findIndex((x) => x.id === id);
  if (i <= 0 || won(rec, id)) return true;
  const prev = STAGES[i - 1].id;
  return won(rec, prev) || (rec.counts[`lose:${prev}`] ?? 0) >= LOSSES;
}
export const freeOpen = (rec) => won(rec, STAGES.at(-1).id);
export const crewOf = (rec) => STAGES.map((x) => x.id).filter((id) => won(rec, id));
