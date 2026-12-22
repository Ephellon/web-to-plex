/*** /tests/webtoplex-t26-login.test.mjs
 * T26: cloud/webtoplex.js pre-fills the TMDb key on the login page from a `setTimeout` callback. That callback had
 * `return -1` lines that setTimeout discards, and it threw when the page had no `#apikey`. The `url` glob already keeps
 * the script off the login page. The callback now only pre-fills, null-safe. `$` is a stub keyed by selector, and the
 * timer runs at once.
 */

import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { GlobToRegExp } from '../src/lib/site-runner.js';

const SOURCE = fs.readFileSync('src/cloud/webtoplex.js', 'utf8');

/**
 * Runs cloud/webtoplex.js on a page and its timer.
 * @param {string} pathname - The page path
 * @param {object|null} apikey - The `#apikey` input, or null when the page has none
 * @param {string} [TMDbAPI] - The saved key
 * @returns {object} The script
 */
function run(pathname, apikey, TMDbAPI = 'saved-key') {
    const $ = selector => ({ first: selector == '#apikey' ? apikey ?? void null : void null });

    return new Function('$', 'location', 'setTimeout', 'configuration', `${ SOURCE }\nreturn script;`)($, { pathname, search: '' }, callback => callback(), { TMDbAPI });
}

test('T26: the login page gets the saved TMDb key when its field is empty', () => {
    const apikey = { value: '' };

    run('/web/login', apikey);
    assert.equal(apikey.value, 'saved-key');
});

test('T26: a typed key, another page, no saved key or no field change nothing and do not throw', () => {
    const typed = { value: 'typed' }
        , other = { value: '' }
        , unsaved = { value: '' };

    run('/web/login', typed);
    run('/web/', other);
    run('/web/login', unsaved, '');

    assert.deepEqual([typed.value, other.value, unsaved.value], ['typed', '', '']);
    assert.doesNotThrow(() => run('/web/login', null));
});

test('T26: no discarded return -1 in the timer, and the url glob keeps init off the login page', () => {
    const timer = SOURCE.slice(SOURCE.lastIndexOf('setTimeout(() => {'));

    assert.doesNotMatch(timer, /return -1/);
    assert.ok(!GlobToRegExp(run('/web/', null).url).test('https://webtoplex.github.io/web/login'));
});
