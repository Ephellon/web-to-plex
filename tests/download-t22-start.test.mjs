/*** /tests/download-t22-start.test.mjs
 * T22: the download/*.js scripts started with `check = document.body.onload = …`. They run at `document_idle`, which
 * Chrome may pick after the frame's `load` event, so `check` could never run; the assignment also replaced the page's
 * own `body.onload`. They now call `check` at once when the page has loaded, and otherwise on `load`.
 */

import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const FILES = ['consistent', 'fembed', 'gounlimited', 'oload', 'plex'];

/**
 * Runs a download script with a stub page; `check` looks for its element once.
 * @param {string} name - The script name
 * @param {string} readyState - `document.readyState`
 * @returns {{ looked: number, listeners: object[], onload: * }} How often `check` ran, `load` listeners, `body.onload`
 */
function run(name, readyState) {
    const state = { looked: 0, listeners: [] }
        , body = { onload: 'page handler' }
        , document = {
            readyState, body,
            querySelector: () => (state.looked++, null),
            querySelectorAll: () => (state.looked++, []),
        };

    new Function('document', 'addEventListener', 'setTimeout', 'top', 'console', fs.readFileSync(`src/download/${ name }.js`, 'utf8'))(
        document,
        (type, listener, options) => state.listeners.push({ type, listener, options }),
        () => 0,
        { postMessage() {} },
        { error() {}, log() {}, warn() {}, info() {}, group() {}, groupEnd() {} },
    );

    return { ...state, onload: body.onload };
}

for(const name of FILES) {
    test(`T22: ${ name }.js checks at once on a loaded page, and keeps the page's body.onload`, () => {
        const state = run(name, 'complete');

        assert.ok(state.looked > 0);
        assert.deepEqual(state.listeners, []);
        assert.equal(state.onload, 'page handler');
    });

    test(`T22: ${ name }.js waits for load on a loading page`, () => {
        const state = run(name, 'interactive');

        assert.equal(state.listeners.length, 1);
        assert.equal(state.listeners[0].type, 'load');
        assert.deepEqual(state.listeners[0].options, { once: true });
    });
}
