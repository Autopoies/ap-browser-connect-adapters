(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.unchanged) {
		G.inert();
		return { unchanged: true };
	}
	const subItems = await G.waitFor(() => {
		const menus = [...document.querySelectorAll('.goog-menu')].filter((m) => getComputedStyle(m).display !== 'none');
		if (menus.length < 2) return null;
		const list = [...menus[menus.length - 1].querySelectorAll('.goog-menuitem')];
		return list.length > R.subIdx ? list : null;
	}, 4000);
	if (!subItems) G.fail('UI_CHANGED', `Arrange -> ${R.action} submenu did not open`);
	const item = subItems[R.subIdx];
	if (!item) G.fail('UI_CHANGED', `Arrange -> ${R.action} missing item index ${R.subIdx}`);
	if (G.disabled(item)) {
		R.unchanged = true;
		G.inert();
		return { unchanged: true };
	}
	await G.steady(item);
	G.tag(item);
	return { picked: R.value };
})()
