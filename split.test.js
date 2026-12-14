import test from 'node:test';
import assert from 'node:assert/strict';
import { splitText } from './public/assets/split.js';

test('Parçalar kayıpsız birleşir ve emoji bölünmez', () => {
  for (const input of ['', 'a'.repeat(60000), 'a'.repeat(59999) + '🌍' + 'ö'.repeat(60001), 'Deneme.\n\n'.repeat(12000)]) {
    const parts = splitText(input, 60000);
    assert.equal(parts.join(''), input);
    assert.ok(parts.every(p => p.length > 0 && p.length <= 60000 && p.isWellFormed()));
  }
});
test('Sınıra yakın paragraf sonu boşluğa tercih edilir', () => {
  assert.deepEqual(splitText('123456\n\na bc', 10), ['123456\n\n', 'a bc']);
  assert.throws(() => splitText('abc', 0), RangeError);
});
