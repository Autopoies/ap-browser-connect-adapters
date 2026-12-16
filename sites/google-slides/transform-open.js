(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	// Check if Format options sidebar is already open.
	const foSidebarVisible = () => {
		const items = document.querySelectorAll('.appsElementsCollapsibleListItem');
		return items.length >= 5 && G.shown(items[3]);
	};
	R.sidebarWasOpen = foSidebarVisible();
	if (R.sidebarWasOpen) {
		G.inert();
		return { opening: false };
	}
	const btn = await G.waitFor(() => {
		const el = document.querySelector('#formatOptionsButton');
		return G.shown(el) ? el : null;
	}, 4000);
	if (!btn) G.fail('UI_CHANGED', 'Format options button (#formatOptionsButton) did not appear after selecting the element');
	await G.steady(btn);
	G.tag(btn);
	return { opening: true };
})()
