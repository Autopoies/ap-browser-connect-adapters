(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	// Wait for the comment stream container to appear (or settle if zero comments).
	await G.waitFor(() => {
		const view = document.querySelector('.docos-stream-view, .docos-stream-empty-message, .docos-streamdocoview');
		return view && G.shown(view);
	}, 4000, 120);
	await G.sleep(250);
	const all = G.streamCards();
	const openCount = all.filter((c) => !c.resolved).length;
	const resolvedCount = all.filter((c) => c.resolved).length;
	const filtered = R.includeResolved ? all : all.filter((c) => !c.resolved);
	R.result = {
		count: filtered.length,
		open_count: openCount,
		resolved_count: resolvedCount,
		comments: filtered,
	};
	// Close the stream again unless it was already open before we ran.
	if (R.wasOpen) {
		G.inert();
	} else {
		const btn = document.querySelector('#docs-docos-commentsbutton');
		if (G.shown(btn)) G.tag(btn);
		else G.inert();
	}
	return { count: filtered.length };
})()
