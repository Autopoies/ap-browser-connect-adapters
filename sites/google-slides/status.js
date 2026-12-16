(async () => {
	const G = window.__apbGslides;
	const doc = await G.tryHtmlPresent();
	const slides = doc ? G.parseSlides(doc, { md: false }) : [];
	const title = G.base().title || doc?.title?.replace(/ - Google (Slides|幻灯片|簡報)$/, '') || '';
	const width = slides[0]?.width || 0;
	const height = slides[0]?.height || 0;
	if (!G.onPage) {
		return {
			...G.base(),
			title,
			open: false,
			slide_count: slides.length,
			width,
			height,
			note: 'Presentation is not open in the operated tab; read/outline still work by ID, live commands need the tab.',
		};
	}
	const curId = G.currentSlideId();
	const list = slides.length ? slides : G.filmstripSlides();
	const cur = list.find((s) => s.slide_id === curId);
	return {
		...G.base(),
		title,
		open: true,
		editable: G.editable(),
		saved: G.saved(),
		save_state: G.saveState(),
		slide_count: list.length,
		current_slide: cur?.index || 0,
		current_slide_id: curId,
		width,
		height,
		comment_threads: G.anchoredCards().length,
		visible: !document.hidden,
	};
})()
