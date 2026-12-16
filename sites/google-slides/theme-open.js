(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	R.save = G.watchSave();
	const btn = await G.waitFor(() => {
		const el = document.querySelector('#slideThemeButton');
		return G.shown(el) ? el : null;
	}, 4000);
	if (!btn) G.fail('UI_CHANGED', 'Change theme button (#slideThemeButton) is not visible');
	await G.steady(btn);
	G.tag(btn);
	return { opening: true };
})()
