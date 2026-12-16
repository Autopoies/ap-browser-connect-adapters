(async () => {
	const G = window.__apbGslides;
	const spec = "{{args.slide}}".trim();
	if (/\d\s*-\s*\d/.test(spec)) G.fail('BAD_ARG', 'render-slide renders one slide; pass a single slide index, "last", or a slide_id');
	const doc = await G.fetchHtmlPresent();
	const all = G.parseSlides(doc, { md: false });
	if (!all.length) G.fail('NO_SLIDES', 'presentation has no slides');
	let slide = null;
	if (!spec) {
		const cur = G.onPage ? G.currentSlideId() : '';
		slide = (cur && all.find((s) => s.slide_id === cur)) || all[0];
	} else if (spec.toLowerCase() === 'last') {
		slide = all[all.length - 1];
	} else if (/^\d+$/.test(spec)) {
		const idx = Number(spec);
		slide = all.find((s) => s.index === idx) || null;
		if (!slide) G.fail('SLIDE_NOT_FOUND', `slide ${idx} out of range (presentation has ${all.length} slides)`);
	} else {
		const cleanId = spec.replace(/^id\./, '');
		slide = all.find((s) => s.slide_id === cleanId) || null;
		if (!slide) G.fail('SLIDE_NOT_FOUND', `no slide with id "${cleanId}"`);
	}
	const png = await G.fetchSlidePng(slide.slide_id);
	const base = G.base();
	return {
		...base,
		title: base.title || doc.title?.replace(/ - Google (Slides|幻灯片|簡報)$/, '') || '',
		status: 'ok',
		slide_index: slide.index,
		slide_id: slide.slide_id,
		rev: slide.rev,
		width: png.width,
		height: png.height,
		mime: 'image/png',
		bytes: png.bytes.length,
		png_b64: png.png_b64,
		hint: '',
	};
})()
