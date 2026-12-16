(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	R.beforeIds = G.liveElements(R.slide_id).map((e) => e.element_id);
	return { before_count: R.beforeIds.length };
})()
