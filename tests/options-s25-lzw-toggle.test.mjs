/*** /tests/options-s25-lzw-toggle.test.mjs
 * S25: the UseLZW toggle in options/index.js called `getOptionValues` and (de)compressed every `__` option into a local
 * `options` that was never saved or used. Saving already writes `__caught` and `__theme` in the right form, so the dead
 * work is gone. The toggle keeps its notices and `ToggleConfigurationAvailability`.
 */

import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const SOURCE = fs.readFileSync('src/options/index.js', 'utf8').replace(/\r\n/g, '\n')
    , START = SOURCE.indexOf("\t\t\t\tcase 'use-lzw':")
    , CASE = SOURCE.slice(START, SOURCE.indexOf('break;', START));

test('S25: the UseLZW toggle does no unused (de)compression', () => {
    assert.ok(START > 0);
    assert.doesNotMatch(CASE, /getOptionValues\(\)/);
    assert.doesNotMatch(CASE, /compress\(|decompress\(/);
});

test('S25: the toggle still shows its notice and updates the configuration controls', () => {
    assert.match(CASE, /Compressing data\.\.\./);
    assert.match(CASE, /Recall\.ToggleConfigurationAvailability\(enabled\);/);
});

test('S25: saving still compresses __caught and __theme when UseLZW is on', () => {
    assert.match(SOURCE, /options\.__caught = \(COM\? compress\(zip\(BWT\(_c\)\)\): _c\);/);
    assert.match(SOURCE, /options\.__theme = \(COM\? compress\(zip\(BWT\(_t\)\)\): _t\);/);
});
