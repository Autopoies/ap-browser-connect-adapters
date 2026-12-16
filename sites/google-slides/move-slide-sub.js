(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const items = await G.waitFor(() => {
		const list = G.openMenuItems();
		return list.length ? list : null;
	}, 4000);
	if (!items) G.fail('UI_CHANGED', 'Slide menu (#punch-slide-menu) did not open');
	const move = items.find((i) => i.querySelector('.docs-icon-editors-ia-swap-vertical'));
	if (!move) G.fail('UI_CHANGED', 'Slide menu has no "Move slide" submenu');
	if (G.disabled(move)) {
		R.unchanged = true;
		G.inert();
		return { unchanged: true };
	}
	await G.steady(move);
	G.tag(move);
	return { tagged: 'move-slide-submenu' };
})()
