(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const target = await G.resolveSlideSpec(R.slideSpec);
	await G.goToSlide(target.slide_id);
	R.slide_index = target.index;
	R.slide_id = target.slide_id;
	R.save = G.watchSave();
	// If the Motion/Transition sidebar is already open, don't toggle it closed.
	const existing = document.querySelector('.punch-sidebar-tile-type-select');
	if (existing && G.shown(existing)) {
		G.inert();
		return { opening: false };
	}
	const btn = await G.waitFor(() => {
		const el = document.querySelector('#slideTransitionButton');
		return G.shown(el) ? el : null;
	}, 4000);
	if (!btn) G.fail('UI_CHANGED', 'Change transition button (#slideTransitionButton) is not visible');
	await G.steady(btn);
	G.tag(btn);
	return { opening: true };
})()
