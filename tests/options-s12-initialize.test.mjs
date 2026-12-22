/*** /tests/options-s12-initialize.test.mjs
 * S12: when the configuration could not be read, utils.js opened the options page in a hidden frame (`sFrame`,
 * `#!/~save`). The frame was removed as soon as it loaded, a second before its save ran, and its `INITIALIZE` went to
 * its own window, where nothing listens. Now the frame stays until it posts `INITIALIZE` to its parent (or 15 s pass),
 * and the page's window listener takes `INITIALIZE` from that frame only: it removes the frame and starts over.
 */

import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const UTILS = fs.readFileSync('src/utils.js', 'utf8').replace(/\r\n/g, '\n')
    , OPTIONS = fs.readFileSync('src/options/index.js', 'utf8').replace(/\r\n/g, '\n');

/**
 * The source between two markers.
 * @param {string} source - The file
 * @param {string} from - Where to start
 * @param {string} to - What ends it (searched after `from`)
 * @returns {string} The slice
 */
function between(source, from, to) {
    const start = source.indexOf(from);

    assert.ok(start >= 0, from);

    return source.slice(start, source.indexOf(to, start));
}

test('S12: the hidden frame posts INITIALIZE to its parent after saving', () => {
    const save = between(OPTIONS, "case '~save': {", 'break;');

    assert.match(save, /await saveOptions\(\);\n\n[^\n]*\n\t+return parent\.postMessage\(\{ type: 'INITIALIZE' \}, '\*'\);/);
    assert.doesNotMatch(save, /window\.postMessage/);
});

test('S12: the frame is not removed on load', () => {
    const success = between(UTILS, "sFrame(extURL(`options/index.html#!/~save`), {", 'error: async');

    assert.doesNotMatch(success, /\n\t+self\.remove\(\);/);
    assert.match(success, /setTimeout\(\(\) => self\.remove\(\), 15000\);/);
});

test('S12: the window listener takes INITIALIZE from the hidden frame only, removes it and starts over', () => {
    const listener = between(UTILS, "top.addEventListener('message', async request => {", '} catch(error) {')
        , handler = between(listener, "case 'INITIALIZE':", 'return true;');

    assert.match(listener, /let \{ source \} = request;\n\n\t+request = request\.data;/);
    assert.match(handler, /if\(!frame \|\| source !== frame\.contentWindow\)\n\t+return false;/);
    assert.match(handler, /frame\.remove\(\);/);
    assert.match(handler, /await ParsedOptions\(\);\n\t+INITIALIZE\(new Date\);\n\t+init && init\(\);/);
});
