/*** /tests/popup-s31b-logos.test.mjs
 * S31b: the popup tiles added in S31 used img/null.png. My Anime List and Toloka now have their sites' own icons, as
 * 128×128 PNGs like the other tiles. Free Movies Cinema keeps the placeholder: its site serves only a bot-check page.
 */

import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const HTML = fs.readFileSync('src/popup/index.html', 'utf8');

/**
 * The width and height of a PNG, from its IHDR chunk.
 * @param {string} path - The file
 * @returns {number[]} `[width, height]`
 */
function size(path) {
    const data = fs.readFileSync(path);

    assert.equal(data.toString('latin1', 1, 4), 'PNG', path);

    return [data.readUInt32BE(16), data.readUInt32BE(20)];
}

test('S31b: the My Anime List and Toloka tiles use their own 128×128 logos', () => {
    for(const id of ['myanimelist', 'toloka']) {
        assert.match(HTML, RegExp(`<td id="${ id }">\\s*<a [^>]+>\\s*<img alt="[^"]+" src="\\.\\./img/${ id }\\.png"\\s*/>`), id);
        assert.deepEqual(size(`src/img/${ id }.png`), [128, 128], id);
    }
});
