import test from 'node:test';
import assert from 'node:assert/strict';
import { GLOSSARY, usedCards, usedMachines } from '../src/ui/glossary-data.js';
import { CARDS, MACHINES, POWER } from '../src/core/content.js';
import { STAGES } from '../src/core/stages.js';
import { cardLines, machineLines } from '../src/ui/info.js';

const items = GLOSSARY.flatMap((g) => g.items);

test('用語集の項目は、図があり、説明は3行まで', () => {
  for (const it of items) {
    assert.match(it.fig(), /<(svg|img|canvas)/, it.name);
    assert.ok(it.tile, it.name);
    const text = it.text.filter(Boolean);
    assert.ok(text.length >= 1 && text.length <= 3, `${it.name} ${text.length}行`);
    for (const x of text) assert.doesNotMatch(x, /undefined|NaN|\[object/, it.name);
  }
});

test('先頭は遊びのひとまわり', () => assert.equal(items[0].id, 'cycle'));

test('航路に出る機械・力・札は全部、用語集にある（設計図の札は機械の項目で見る）', () => {
  for (const s of STAGES) for (const k of Object.keys(s.shelf)) assert.ok(CARDS[k].build ? usedMachines.includes(CARDS[k].build) : usedCards.includes(k), k);
  for (const m of usedMachines) assert.ok(items.some((it) => it.id === `m-${m}`), m);
  for (const p of Object.values(POWER)) assert.ok(items.some((it) => it.name === p.name), p.name);
  for (const k of usedCards) assert.ok(items.some((it) => it.id === `c-${k}`), k);
});

test('名前は重ならず、説明の文は物ごとに違う', () => {
  const names = items.map((it) => it.name);
  assert.equal(new Set(names).size, names.length);
  const lines = [...Object.keys(CARDS).map((k) => cardLines(k, { gears: 1 }).join('')), ...Object.keys(MACHINES).map((m) => machineLines(m).join(''))];
  assert.equal(new Set(lines).size, lines.length);
});
