(async () => {
	const G = window.__apbGslides;
	const doc = await G.fetchHtmlPresent();
	const parsed = G.parseSlides(doc, { md: false });
	const base = G.base();
	const slides = parsed.map((s) => ({
		index: s.index,
		slide_id: s.slide_id,
		title: s.title,
		elements: s.elements.length,
		has_notes: !!s.notes,
		notes_preview: s.notes.slice(0, 120),
		url: s.url,
	}));
	return {
		...base,
		title: base.title || doc.title?.replace(/ - Google (Slides|幻灯片|簡報)$/, '') || '',
		count: slides.length,
		slides,
	};
})()
