(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.unchanged) {
		G.inert();
		return { unchanged: true };
	}
	// Submenu order: 0 = Move slide up, 1 = Move slide down,
	// 2 = Move slide to beginning, 3 = Move slide to end.
	const subItems = await G.waitFor(() => {
		const menus = [...document.querySelectorAll('.goog-menu')].filter((m) => getComputedStyle(m).display !== 'none');
		if (menus.length < 2) return null;
		const list = [...menus[menus.length - 1].querySelectorAll('.goog-menuitem')];
		return list.length >= 4 ? list : null;
	}, 4000);
	if (!subItems) G.fail('UI_CHANGED', 'Move slide submenu did not open with expected 4 items');
	const INDEX = { up: 0, down: 1, start: 2, end: 3 };
	const item = subItems[INDEX[R.dir]];
	if (!item) G.fail('UI_CHANGED', `Move slide submenu missing index ${INDEX[R.dir]}`);
	if (G.disabled(item)) {
		R.unchanged = true;
		G.inert();
		return { unchanged: true };
	}
	await G.steady(item);
	G.tag(item);
	return { tagged: R.dir };
})()
