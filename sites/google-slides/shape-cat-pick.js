(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const items = await G.waitFor(() => {
		const menus = [...document.querySelectorAll('.goog-menu')].filter((m) => getComputedStyle(m).display !== 'none');
		const list = menus.length ? [...menus[menus.length - 1].querySelectorAll('.goog-menuitem')] : [];
		return list.length >= 4 ? list : null;
	}, 4000);
	if (!items) G.fail('UI_CHANGED', 'Shape category menu did not open');
	const catItem = items[R.spec.cat];
	if (!catItem) G.fail('UI_CHANGED', `Shape menu missing category index ${R.spec.cat}`);
	await G.steady(catItem);
	G.tag(catItem);
	return { cat: R.spec.cat };
})()
