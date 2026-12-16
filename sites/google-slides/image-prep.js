(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const slide = await G.resolveSlideSpec(R.slideSpec);
	await G.goToSlide(slide.slide_id);
	R.slide_index = slide.index;
	R.slide_id = slide.slide_id;
	R.beforeIds = G.liveElements(slide.slide_id).map((e) => e.element_id);
	R.save = G.watchSave();
	return { slide_index: slide.index, slide_id: slide.slide_id, before_count: R.beforeIds.length };
})()
