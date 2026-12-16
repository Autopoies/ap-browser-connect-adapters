(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const slide = await G.resolveSlideSpec(R.slideSpec);
	await G.goToSlide(slide.slide_id);
	R.slide_index = slide.index;
	R.slide_id = slide.slide_id;
	const btn = document.querySelector('#textboxButton');
	if (!G.shown(btn) || btn.classList.contains('goog-toolbar-button-disabled')) {
		G.fail('UI_CHANGED', 'Text box button (#textboxButton) is not available');
	}
	await G.steady(btn);
	G.tag(btn);
	return { slide_index: slide.index, slide_id: slide.slide_id };
})()
