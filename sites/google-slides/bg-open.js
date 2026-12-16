(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const target = await G.resolveSlideSpec(R.slideSpec);
	await G.goToSlide(target.slide_id);
	R.target = target;
	R.save = G.watchSave();
	const btn = await G.waitFor(() => {
		const el = document.querySelector('#slideBackgroundButton');
		return G.shown(el) ? el : null;
	}, 4000);
	if (!btn) G.fail('UI_CHANGED', 'Change background button (#slideBackgroundButton) is not visible');
	await G.steady(btn);
	G.tag(btn);
	return { slide_index: target.index, slide_id: target.slide_id };
})()
