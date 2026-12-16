(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.afterSpec) {
		const slide = await G.resolveSlideSpec(R.afterSpec);
		await G.goToSlide(slide.slide_id);
		R.anchor_index = slide.index;
		R.anchor_slide_id = slide.slide_id;
	} else {
		R.anchor_slide_id = G.currentSlideId();
	}
	R.beforeFilmIds = G.filmstripSlides().map((s) => s.slide_id);
	const doc = await G.tryHtmlPresent();
	if (doc) {
		const parsed = G.parseSlides(doc, { md: false });
		R.beforeSlideIds = parsed.map((s) => s.slide_id);
		R.slide_count_before = parsed.length;
	} else {
		R.beforeSlideIds = [...R.beforeFilmIds];
		R.slide_count_before = R.beforeFilmIds.length;
	}
	return {
		anchor_slide_id: R.anchor_slide_id,
		slide_count_before: R.slide_count_before,
	};
})()
