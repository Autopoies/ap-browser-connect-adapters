(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const target = await G.resolveSlideSpec(R.slideSpec);
	await G.goToSlide(target.slide_id);
	R.target = target;
	R.beforeIds = (await G.slideList()).map((s) => s.slide_id);
	R.beforeCount = R.beforeIds.length;
	R.save = G.watchSave();
	return { slide_index: target.index, slide_id: target.slide_id, before_count: R.beforeCount };
})()
