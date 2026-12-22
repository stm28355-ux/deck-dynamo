// 遊び方と用語集：青い設計図の1枚の紙。上が図と説明、下は絵のタイル。押しても並びは変わらない。
import { GLOSSARY } from './glossary-data.js';
import { openDialog } from './dialog.js';
import { play } from './audio.js';

export const items = () => GLOSSARY.flatMap((g) => g.items);
export function openGlossary(first = 'cycle', onClose) {
  const body = (el) => {
    el.innerHTML = `<div class="gl-view" data-gl-view></div><div class="gl-list">${GLOSSARY.map((g) => `<div class="gl-cat"><h4>${g.cat}</h4><div>${g.items.map((it) => `<button data-act="gl:${it.id}" data-gl="${it.id}" aria-label="${it.name}"><span class="gl-tile">${it.tile}</span><span>${it.name}</span></button>`).join('')}</div></div>`).join('')}</div>`;
    const view = el.querySelector('[data-gl-view]');
    const show = (id) => {
      const it = items().find((x) => x.id === id) ?? items()[0];
      view.innerHTML = `${it.fig()}<div><h3>${it.name}</h3>${it.text.map((t) => `<p>${t}</p>`).join('')}</div>`;
      for (const b of el.querySelectorAll('[data-gl]')) b.toggleAttribute('aria-current', b.dataset.gl === it.id);
    };
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-gl]'); if (b) { play('pick'); show(b.dataset.gl); } });
    show(first);
  };
  return openDialog({ title: '遊び方と用語集', kind: 'glossary', body, onClose });
}
