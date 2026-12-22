// optional
// "Web to Plex" requires: api
// 'Friendly Name' requires permissions...

let script = {
	// The comment above, as data for lib/site-runner.js
	requires: ['api'],
	requiresName: "Web to Plex",

	// required
	"url": "*://(ephellon|webtoplex).github.io/web[\\w\\.]*/(?!test|login)",
	// Example: *://*.amazon.com/*/video/(detail|buy)/*
	// *://         - match any protocol (http, https, etc.)
	// *.amazon.com - match any sub-domain (www, ww5, etc.)
	// /*           - match any path
	// (detail|buy) - match one of the items

	// optional
	// T16: every element read here may be missing (the page builds them after its own lookup); never throw
	"ready": () => location.search && location.search.length > 1 && $('#tmdb').first?.textContent,

	// optional
	"timeout": 5000, // if the script fails to complete, retry after ... milliseconds

	// required
	"init": (ready) => {
		let _title, _year, _image, R = RegExp;

		let title = $('#title').first,
			year  = $('#year').first,
			image = $('#poster').first,
			type  = script.getType(), // described below
			IMDbID = script.getID('imdb')||"",
			TMDbID = script.getID('tmdb')|0;

		if(!title)
			return script.timeout;

		title = title.textContent;
		year  = year?.textContent|0;
		image = image?.src;

		return { type, title, year, image, IMDbID, TMDbID };
	},

	// optional | functionality only
	"getType": () => ($('#info').first?.getAttribute('type') == 'movie'? 'movie': 'show'),

	"getID": (provider) => $(`#${provider}`).first?.textContent,
};

// Pre-fill the TMDb key on the login page. The `url` glob already keeps the script itself off that page; the `return -1`s
// this callback had were discarded by setTimeout and stopped nothing (T26)
setTimeout(() => {
	let apikey = $('#apikey').first;

	if(/\blogin\b/.test(location.pathname) && configuration.TMDbAPI && apikey && !apikey.value)
		apikey.value = configuration.TMDbAPI;
}, 1000);
