// 絵の見張り：まわる飾り（a-turn・a-swing）は、置き場所（translate）の中に入れる。
// 外にあると、絵の左上を軸に回ってしまう（1回目の人の確認で、太陽の飾りが言われた）
import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, MACHINES } from '../src/core/content.js';
import { STAGES } from '../src/core/stages.js';
import { STORY } from '../src/core/story.js';
import { CREW } from '../src/ui/art-crew.js';
import * as SHIP from '../src/ui/art-ship.js';
import { cardArt } from '../src/ui/art-cards.js';
import { machineArt } from '../src/ui/art-machines.js';

// 入れ子をたどり、外側に translate のない「まわる飾り」を数える
export function offCenter(svg) {
  const stack = [];
  let bad = 0;
  for (const [tag, close, name] of svg.matchAll(/<(\/?)([a-zA-Z]+)[^>]*>/g)) {
    if (close) { stack.pop(); continue; }
    if (/class="a-(turn|swing)/.test(tag) && !stack.some((x) => /translate\(/.test(x))) bad++;
    if (!tag.endsWith('/>')) stack.push(name === 'g' ? tag : '');
  }
  return bad;
}

test('まわる飾りは、置き場所の中にある', () => {
  assert.equal(offCenter('<svg><g class="a-turn"><path d=""/></g></svg>'), 1);
  assert.equal(offCenter('<svg><g transform="translate(2 2)"><g class="a-turn"><path d=""/></g></g></svg>'), 0);
  for (const m of Object.keys(MACHINES)) assert.equal(offCenter(machineArt(m)), 0, m);
  for (const k of Object.keys(CARDS)) assert.equal(offCenter(cardArt(k)), 0, k);
  for (const [k, v] of Object.entries(SHIP.ISLAND)) assert.equal(offCenter(v), 0, k);
  for (const k of ['sunIcon', 'otter', 'shipOutside']) assert.equal(offCenter(SHIP[k]), 0, k);
});

test('機械・札・島・仲間は、全部に絵がある', () => {
  for (const m of Object.keys(MACHINES)) assert.match(machineArt(m), /<svg/, m);
  for (const k of Object.keys(CARDS)) { assert.match(cardArt(k), /<svg/, k); assert.doesNotMatch(cardArt(k), /undefined/, k); }
  for (const s of STAGES) { assert.ok(SHIP.ISLAND[s.id], s.id); assert.ok(CREW[s.id], s.id); assert.ok(STORY[s.id].say, s.id); assert.equal(CREW[s.id].name, STORY[s.id].who); }
  assert.ok(SHIP.ISLAND.free);
});
