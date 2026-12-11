/* Marker descriptions: paragraphs, lists and italics show as such – and nothing in the text can become HTML. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './harness.mjs';

const { App } = load(['js/util.js']);
const r = (s) => App.util.richText(s);

test('paragraphs, a list and italics', () => {
  assert.equal(r('_Brian pays for loot._\n\nDrop-off Prices:\n\n- Narcotics: Low\n- Jewelry: High'),
    '<p><em>Brian pays for loot.</em></p><p>Drop-off Prices:</p><ul><li>Narcotics: Low</li><li>Jewelry: High</li></ul>');
});
test('a list right after a line, and a line break inside a paragraph', () => {
  assert.equal(r('Cost: $10  \nClass:\n- Beginner: SMG\n- Master: Shotgun\n\n_A zombie range._'),
    '<p>Cost: $10<br>Class:</p><ul><li>Beginner: SMG</li><li>Master: Shotgun</li></ul><p><em>A zombie range.</em></p>');
});
test('HTML in the text stays text; snake_case and lone underscores are left alone', () => {
  assert.equal(r('<img src=x onerror=alert(1)> **bold**'), '<p>&lt;img src=x onerror=alert(1)&gt; <strong>bold</strong></p>');
  assert.equal(r('file_name_here and a _ b'), '<p>file_name_here and a _ b</p>');
  assert.equal(r(''), '');
});
