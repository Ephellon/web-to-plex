/*** /tests/popup-s31-tiles.test.mjs
 * S31: the popup had no tile for Google, Toloka, My Anime List or Free Movies Cinema, and it listed showRSS, which has no
 * site script. Each tile is a `<td id>` with a link, an image and a label, and its image must exist.
 */

import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const HTML = fs.readFileSync('src/popup/index.html', 'utf8')
    , TILES = [...HTML.matchAll(/<td id="([\w-]+)"[^>]*>\s*<a href="([^"]+)"[^>]*>\s*<img alt="[^"]+" src="([^"]+)"\s*\/>\s*<label>[^<]+<\/label>/g)]
        .map(([, id, href, src]) => ({ id, href, src }));

test('S31: the popup has tiles for google, toloka, myanimelist, freemoviescinema and myshows', () => {
    const ids = TILES.map(tile => tile.id);

    for(const id of ['google', 'toloka', 'myanimelist', 'freemoviescinema', 'myshows'])
        assert.ok(ids.includes(id), `${ id } tile`);
});

test('S31: the popup has no showRSS tile', () => {
    assert.ok(!/id="showrss"/.test(HTML));
});

test('S31: every tile links over http(s) and its image exists', () => {
    for(const { id, href, src } of TILES) {
        assert.match(href, /^https?:\/\//, id);
        assert.ok(fs.existsSync(new URL(src, 'file:///x/src/popup/').pathname.replace(/^\/x\//, '')), `${ id } image ${ src }`);
    }
});
