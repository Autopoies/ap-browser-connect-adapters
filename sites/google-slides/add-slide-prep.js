(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const after = await G.resolveSlideSpec(R.afterSpec);
	await G.goToSlide(after.slide_id);
	R.beforeIds = (await G.slideList()).map((s) => s.slide_id);
	R.beforeCount = R.beforeIds.length;
	R.afterIndex = after.index;
	return { after_index: after.index, before_count: R.beforeCount };
})()
