let NO_DEBUGGER = false;

let terminal =
	NO_DEBUGGER?
		{ error: m => m, info: m => m, log: m => m, warn: m => m, group: m => m, groupEnd: m => m }:
	console;

let check;

check = event => {
	let video = document.querySelector('div > p + p');

	if(video && (video.src || video.textContent)) {
		let { src } = video;

		src = src || video.textContent;

		if(/^blob:/i.test(src))
			throw '<blob> URL detected. Unable to reform file.';

		try {
			top.postMessage({ href: `https://oload.fun/stream/${ src }?mime=true`, tail: 'MP4', type: 'SEND_VIDEO_LINK', from: 'oload' }, '*');
		} catch(error) {
			terminal.error('Failed to post message:', error);
		}
	} else {
		setTimeout(check, 500);
	}
};

// T22: at document_idle the frame's load event may already have fired, and body.onload is the page's own
document.readyState == 'complete'? check(): addEventListener('load', check, { once: true });
