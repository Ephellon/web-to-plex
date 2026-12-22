/*** /tests/options-s33-erase-cache.test.mjs
 * S33: options/index.js "Erase cache" removed every `~/cache/` key, including `~/cache/has/*` and `~/cache/get/*` (the
 * permissions given to site scripts), and then called `saveOptions`, which can raise a confirm. It now keeps the
 * permission keys and saves nothing. The handler runs against a stub storage.
 */

import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const SOURCE = fs.readFileSync('src/options/index.js', 'utf8').replace(/\r\n/g, '\n');

test('S33: Erase cache removes cached searches but keeps script permissions, and does not save', () => {
    const start = SOURCE.indexOf('/* Erase Cached Searches')
        , end = SOURCE.indexOf('\n});\n', start)
        , items = {
            '~/cache/tt0111161': '{}',
            '~/cache/search/matrix': '{}',
            '~/cache/has/imdb': 'true',
            '~/cache/get/imdb': '["storage"]',
            '~/cache/HAS/tmdb': 'true',
            'plexToken': 'x',
        }
        , removed = []
        , calls = { save: 0 };
    let handler;

    new Function('addListener', '$', 'Notification', 'storage', 'saveOptions', 'getOptionValues', SOURCE.slice(start, end + 4))(
        (element, type, callback) => (handler = callback),
        () => ({}),
        class {},
        { get: (keys, callback) => callback(items), remove: key => removed.push(key) },
        () => calls.save++,
        () => ({}),
    );

    handler({});

    assert.deepEqual(removed.sort(), ['~/cache/search/matrix', '~/cache/tt0111161']);
    assert.equal(calls.save, 0);
});

test('S33: the page says permissions are kept', () => {
    const html = fs.readFileSync('src/options/index.html', 'utf8');

    assert.match(html, /Permissions you gave to site scripts are kept\./);
});
