/*** /tests/kitsu-k1.test.mjs
 * K1: cloud/plugin/kitsu.js. Kitsu moved from kitsu.io (which now redirects) to kitsu.app, and the old year parser took
 * the last year of "Aired Apr 3, 1998 to Apr 24, 1999". The data below is the live JSON-LD, `og:` meta and information
 * rows of kitsu.app/anime/cowboy-bebop and /anime/akira (2026-12-22), trimmed. `document` is a stub keyed by selector.
 */

import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { GlobToRegExp } from '../src/lib/site-runner.js';

const BEBOP = {
        ld: { '@context': 'http://schema.org', '@type': 'CreativeWorkSeries', name: ['Cowboy Bebop', 'カウボーイビバップ'], startDate: '1998-04-03', endDate: '1999-04-24', image: 'https://media.kitsu.app/anime/poster_images/1/large.jpg' },
        og: { 'og:url': 'https://kitsu.app/anime/cowboy-bebop', 'og:title': 'Cowboy Bebop', 'og:type': 'video.tv_show', 'og:image': 'https://media.kitsu.app/anime/poster_images/1/tiny.jpg' },
        info: ['English Cowboy Bebop', 'Japanese カウボーイビバップ', 'Japanese (Romaji) Cowboy Bebop', 'Type TV', 'Aired Apr 3, 1998 to Apr 24, 1999'],
    }
    , AKIRA = {
        ld: { '@context': 'http://schema.org', '@type': 'CreativeWorkSeries', name: ['Akira', 'AKIRA（アキラ）'], startDate: '1988-07-16', image: 'https://media.kitsu.app/anime/poster_images/29/large.jpg' },
        og: { 'og:url': 'https://kitsu.app/anime/akira', 'og:title': 'Akira', 'og:type': 'video.movie' },
        info: ['English Akira', 'Japanese AKIRA（アキラ）', 'Type Movie', 'Aired Jul 16, 1988'],
    }
    , BREADCRUMB = { '@context': 'http://schema.org', '@type': 'BreadcrumbList', itemListElement: [] };

/**
 * Loads cloud/plugin/kitsu.js against a page.
 * @param {string} pathname - The page path
 * @param {object} [page] - `ld`, `og` and `info` of the page; omitted while the app is loading
 * @returns {object} The plugin
 */
function load(pathname, { ld, og = {}, info = [] } = {}) {
    const document = {
            querySelectorAll: selector => ({
                'script[type="application/ld+json"]': ld ? [BREADCRUMB, ld].map(data => ({ textContent: JSON.stringify(data) })) : [],
                '.media--information li': info.map(textContent => ({ textContent: `\n  ${ textContent }\n` })),
            })[selector] ?? [],
            querySelector: selector => {
                const property = /^meta\[property="([^"]+)"\]$/.exec(selector)?.[1];

                return property && property in og ? { content: og[property] } : null;
            },
        }
        , location = { pathname, href: `https://kitsu.app${ pathname }` }
        , source = fs.readFileSync('src/cloud/plugin/kitsu.js', 'utf8');

    return new Function('document', 'location', `${ source }\nreturn plugin;`)(document, location);
}

test('K1: the glob matches kitsu.app anime pages', () => {
    const glob = GlobToRegExp(load('/').url);

    assert.ok(glob.test('https://kitsu.app/anime/cowboy-bebop'));
    assert.ok(glob.test('https://kitsu.app/anime/akira/episodes'));
    assert.ok(!glob.test('https://kitsu.app/manga/akira'));
    assert.ok(!glob.test('https://kitsu.io/anime/akira'));
});

test('K1: a series gives the show and its first aired year', () => {
    assert.deepEqual(load('/anime/cowboy-bebop', BEBOP).init(), { type: 'show', title: 'Cowboy Bebop', year: 1998, image: BEBOP.ld.image });
});

test('K1: a movie gives the movie', () => {
    assert.deepEqual(load('/anime/akira', AKIRA).init(), { type: 'movie', title: 'Akira', year: 1988, image: AKIRA.ld.image });
});

test('K1: still loading, or meta from the previous route, asks for a retry', () => {
    assert.equal(load('/anime/akira').init(), 1000);
    assert.equal(load('/anime/akira', BEBOP).init(), 1000);
});

test('K1: pages that are not one anime, and other og:types, show nothing', () => {
    assert.equal(load('/anime').init(), -1);
    assert.equal(load('/anime/', AKIRA).init(), -1);
    assert.equal(load('/anime/akira', { ...AKIRA, og: { ...AKIRA.og, 'og:type': 'video.other' } }).init(), -1);
});
