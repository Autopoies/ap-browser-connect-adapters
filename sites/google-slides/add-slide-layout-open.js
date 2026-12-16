(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const created = await G.waitFor(() => {
		const cur = G.currentSlideId();
		return cur && !R.beforeIds.includes(cur) ? cur : null;
	}, 6000, 120);
	R.newSlideId = created || G.currentSlideId();
	if (!R.layout) {
		G.inert();
		return { applyLayout: false, new_slide_id: R.newSlideId };
	}
	const btn = await G.waitFor(() => {
		const el = document.querySelector('#slideLayoutMenuButton');
		return G.shown(el) ? el : null;
	}, 4000);
	if (!btn) G.fail('UI_CHANGED', 'Apply layout button (#slideLayoutMenuButton) is not visible');
	await G.steady(btn);
	G.tag(btn);
	return { applyLayout: true, new_slide_id: R.newSlideId };
})()
