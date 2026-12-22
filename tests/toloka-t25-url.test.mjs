/*** /tests/toloka-t25-url.test.mjs
 * T25: cloud/plugin/toloka.js had `url: *://*.toloka.to/*`, so the plugin ran on the forum index, sections and search,
 * which have no release heading. It now matches topic pages (`/t<number>`) only. The host match pattern is unchanged.
 */

import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { GlobToRegExp } from '../src/lib/site-runner.js';
import { PLUGINS, MatchesFor } from '../src/background/plugins.js';

const TOLOKA = PLUGINS.find(plugin => plugin.name == 'toloka');

test('T25: the toloka glob matches topic pages only', () => {
    const pattern = GlobToRegExp(TOLOKA.url);

    for(const url of ['https://toloka.to/t702563', 'https://toloka.to/t702563#2186226', 'https://www.toloka.to/t1?start=20'])
        assert.ok(pattern.test(url), url);

    for(const url of ['https://toloka.to/', 'https://toloka.to/f205', 'https://toloka.to/tracker.php?nm=matrix', 'https://toloka.to/u974233', 'https://toloka.to/viewonline.php'])
        assert.ok(!pattern.test(url), url);
});

test('T25: the plugin file and the plugin table agree, and the host pattern still covers toloka.to', () => {
    assert.ok(fs.readFileSync('src/cloud/plugin/toloka.js', 'utf8').includes('"url": "*://*.toloka.to/t\\\\d+"'));
    assert.deepEqual(MatchesFor(TOLOKA), ['*://*.toloka.to/*']);
});
