// 乗せた時に、押す所そのものを動かさない（手順27）。ふちにカーソルがあると「乗る → ずれる → 外れる → 戻る」が続く。
// 動かすなら中の絵だけ。どうしても動かす物は、押せる所を反対側へのばして、ここの表に書く。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const EXTENDED = ['.hand .card']; // .hit で下へのばしてある
test('乗せた時に、押す所が動かない', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const bad = [];
  for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/(^|[;\s])(transform|translate|scale|rotate|margin[a-z-]*|top|left|bottom|right|inset)\s*:/.test(body)) continue;
    for (const s of sel.split(',').map((x) => x.trim())) {
      const m = s.match(/^(.*?):hover(:[\w-]+(\([^)]*\))?)*$/);
      if (m && !EXTENDED.includes(m[1])) bad.push(s);
    }
  }
  assert.deepEqual(bad, []);
});
