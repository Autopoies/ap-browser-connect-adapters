(async () => {
	// Write preamble. Live commands need the presentation open in the operated
	// tab. A tab showing a *different* presentation is never navigated away
	// (it may be the user's); only a non-presentation page (such as Slides home
	// from an auto-opened tab) is sent to the target.
	const G = window.__apbGslides;
	window.__apbGslidesRun = null;
	sessionStorage.setItem('__apbGslidesTarget', G.docId);
	sessionStorage.removeItem('__apbGslidesFresh');
	if (G.onPage) return { navigating: false };
	if (G.page.kind === 'presentation' && G.page.id) {
		G.fail('DOC_MISMATCH', `the operated tab shows presentation ${G.page.id}, not ${G.docId}; open the target in its own tab and pass --tab <id>`);
	}
	sessionStorage.setItem('__apbGslidesFresh', '1');
	const hash = G.target?.slide ? `#slide=id.${encodeURIComponent(G.target.slide)}` : '';
	location.assign(`https://docs.google.com/presentation/d/${G.docId}/edit${hash}`);
	return { navigating: true };
})()
