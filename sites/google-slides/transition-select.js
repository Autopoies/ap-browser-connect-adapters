(async () => {
	const G = window.__apbGslides;
	// Wait for the Motion sidebar header and expand Slide Transition if collapsed.
	const header = await G.waitFor(() => {
		const el = document.querySelector('.punch-sidebar-tile-header.goog-zippy-header');
		return G.shown(el) ? el : null;
	}, 5000);
	if (header && header.getAttribute('aria-expanded') !== 'true') {
		header.click();
		await G.sleep(300);
	}
	const sel = await G.waitFor(() => {
		const list = [...document.querySelectorAll('.punch-sidebar-tile-type-select')];
		return list.find(G.shown) || null;
	}, 5000);
	if (!sel) G.fail('UI_CHANGED', 'Motion/Transition sidebar dropdown (.punch-sidebar-tile-type-select) did not open');
	await G.sleep(250);
	await G.steady(sel);
	G.tag(sel);
	return { openingSelect: true };
})()
