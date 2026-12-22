/*** /tests/options-s13-caught.test.mjs
 * S13: options/index.js reads the saved `__caught` once, at load. IDs that content scripts saved while the page was open
 * (utils.js `CAUGHT.bump`) were dropped by the next Save, which wrote the session copy back. The page now merges every
 * stored change into its copy. The listener runs against a stub `chrome.storage.onChanged`.
 */

import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const SOURCE = fs.readFileSync('src/options/index.js', 'utf8').replace(/\r\n/g, '\n');

/**
 * Registers the listener and returns it with the page's `__caught`.
 * @returns {{ listener: Function, __caught: object }} The `onChanged` listener and the session copy
 */
function load() {
    const start = SOURCE.indexOf('// IDs the content scripts save while this page is open')
        , end = SOURCE.indexOf('\n});\n', start)
        , __caught = { imdb: ['tt0000001'], tmdb: [], tvdb: [] };
    let listener;

    new Function('chrome', '__caught', 'unxip', SOURCE.slice(start, end + 4))(
        { storage: { onChanged: { addListener: callback => (listener = callback) } } },
        __caught,
        value => value.replace(/^LZW:/, ''),
    );

    return { listener, __caught };
}

test('S13: a stored __caught change joins the session copy', () => {
    const { listener, __caught } = load();

    listener({ __caught: { newValue: JSON.stringify({ imdb: ['tt0111161'], tmdb: [278], tvdb: [], NO_CACHE: {} }) } });

    assert.deepEqual(__caught, { imdb: ['tt0000001', 'tt0111161'], tmdb: [278], tvdb: [] });
});

test('S13: a compressed (UseLZW) value is read too', () => {
    const { listener, __caught } = load();

    listener({ __caught: { newValue: 'LZW:' + JSON.stringify({ tvdb: [81189] }) } });

    assert.deepEqual(__caught.tvdb, [81189]);
});

test('S13: other keys, removals and junk change nothing', () => {
    const { listener, __caught } = load();

    listener({ plexToken: { newValue: 'x' } });
    listener({ __caught: { oldValue: '{}' } });
    listener({ __caught: { newValue: 'not json' } });

    assert.deepEqual(__caught, { imdb: ['tt0000001'], tmdb: [], tvdb: [] });
});
