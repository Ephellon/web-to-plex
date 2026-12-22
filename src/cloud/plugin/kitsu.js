// Web to Plex - Kitsu Plugin
// Aurthor(s) - @ephellon (2019)

/** Kitsu moved from kitsu.io (which now redirects) to kitsu.app (K1). Anime pages carry JSON-LD (`CreativeWorkSeries`:
 * name, startDate, image) and `og:` meta (`og:type`, `og:url`). The year is the first aired date; the old row parser
 * took the last year of "Aired Apr 3, 1998 to Apr 24, 1999". The page is an Ember app, so the meta can lag a route
 * change: `og:url` must name this page.
**/

let plugin = {
    url: '*://*.kitsu.app/anime/*',

    init: () => {
        // The anime list, search and the rest of the site are not one item
        if(!/^\/anime\/[^/]+/.test(location.pathname))
            return -1;

        const data = plugin.getData()
            , page = plugin.meta('og:url');

        // Still loading, or the meta is the previous route's
        if(!data || !page || new URL(page, location.href).pathname.split('/')[2] != location.pathname.split('/')[2])
            return 1000;

        const type = ({ 'video.movie': 'movie', 'video.tv_show': 'show' })[plugin.meta('og:type')]
            , names = [].concat(data.name || [])
            // The English title matches Plex and TMDb best; the first JSON-LD name is the canonical (often romanised) one
            , title = (plugin.info('English') || names[0] || plugin.meta('og:title') || '').trim()
            , year = parseInt(data.startDate) || +(/\b(\d{4})\b/.exec(plugin.info('Aired') || '') || [])[1] || 0
            , image = (typeof data.image == 'string' ? data.image : data.image?.url) || plugin.meta('og:image');

        if(!title)
            return 1000;

        // OVAs, specials and music videos carry other og:types: nothing to show there
        if(!type)
            return -1;

        return { type, title, year, image };
    },

    getData: () => {
        for(const element of document.querySelectorAll('script[type="application/ld+json"]')) {
            let data;

            try {
                data = JSON.parse(element.textContent);
            } catch {
                continue;
            }

            if(data && data['@type'] == 'CreativeWorkSeries')
                return data;
        }

        return null;
    },

    meta: property => document.querySelector(`meta[property="${ property }"]`)?.content ?? null,

    // The value of an information row such as `<li><strong>English</strong> <span>Cowboy Bebop</span></li>`
    info: label => {
        for(const row of document.querySelectorAll('.media--information li')) {
            const match = RegExp(`^\\s*${ label }\\s+(.+?)\\s*$`, 'i').exec(row.textContent.replace(/\s+/g, ' '));

            if(match)
                return match[1];
        }

        return null;
    },
};
