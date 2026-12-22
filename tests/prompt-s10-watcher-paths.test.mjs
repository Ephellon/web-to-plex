/*** /tests/prompt-s10-watcher-paths.test.mjs
 * S10: the options page once saved `watcherStoragePaths` as one path string or one object. It now saves an array, but a
 * value saved before that fix still reached utils.js `Prompt`, which called `.map` on it and threw. The movie folders
 * now go through `StoragePathList`, which takes all three forms.
 */

import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const SOURCE = fs.readFileSync('src/utils.js', 'utf8').replace(/\r\n/g, '\n')
    , START = SOURCE.indexOf('\tfunction StoragePathList(')
    , StoragePathList = new Function(`return (${ SOURCE.slice(START + 1, SOURCE.indexOf('\n\t}\n', START) + 3) })`)();

test('S10: an array of folders is kept', () => {
    assert.deepEqual(StoragePathList('[{"path":"/movies","id":1},{"path":"/4k","id":2}]'), [{ path: '/movies', id: 1 }, { path: '/4k', id: 2 }]);
});

test('S10: an old single path or single object becomes a one-item list', () => {
    assert.deepEqual(StoragePathList('"/movies"'), [{ path: '/movies', id: 0 }]);
    assert.deepEqual(StoragePathList('{"path":"[Default Location]","id":0}'), [{ path: '[Default Location]', id: 0 }]);
});

test('S10: nothing saved is an empty list', () => {
    for(const json of [void null, '', 'null', '[]'])
        assert.deepEqual(StoragePathList(json), [], String(json));
});

test('S10: the prompt reads its movie folders through StoragePathList', () => {
    assert.match(SOURCE, /locations = \{\n\t+movie: StoragePathList\(/);
});
