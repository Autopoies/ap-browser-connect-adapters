(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (!R.applyAll) {
		G.inert();
		return { applyAll: false };
	}
	await G.sleep(250);
	const btn = document.querySelector('.punch-transition-tile-apply-all');
	if (!G.shown(btn)) {
		G.inert();
		return { applyAll: false };
	}
	await G.steady(btn);
	G.tag(btn);
	return { applyAll: true };
})()
