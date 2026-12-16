(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const items = await G.waitFor(() => {
		const menus = [...document.querySelectorAll('.goog-menu')].filter((m) => getComputedStyle(m).display !== 'none' && G.shown(m));
		const menu = menus.find((m) => m.querySelectorAll('.goog-menuitem').length >= 8);
		return menu ? [...menu.querySelectorAll('.goog-menuitem')] : null;
	}, 4000);
	if (!items) G.fail('UI_CHANGED', 'Transition dropdown menu did not open');
	const item = items[R.effectIndex];
	if (!item || G.disabled(item)) G.fail('UI_CHANGED', `Transition dropdown missing index ${R.effectIndex}`);
	R.applied = G.squash(item.textContent);
	await G.steady(item);
	G.tag(item);
	return { picked: R.applied };
})()
