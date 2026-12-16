(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const slide = await G.resolveSlideSpec(R.slideSpec);
	await G.goToSlide(slide.slide_id);
	R.slide_index = slide.index;
	R.slide_id = slide.slide_id;
	const doc = await G.tryHtmlPresent();
	const parsed = doc ? G.parseSlides(doc, { md: false }).find((s) => s.slide_id === slide.slide_id) : null;
	R.existingNotes = parsed ? parsed.notes : '';
	if (R.action === 'read') {
		G.inert();
		return { action: 'read' };
	}
	const box = document.querySelector('#speakernotes-workspace');
	if (!G.shown(box)) {
		G.fail('NOTES_HIDDEN', 'Speaker notes panel (#speakernotes-workspace) is hidden; enable View -> Show speaker notes first');
	}
	R.wantNotes = R.action === 'clear'
		? ''
		: R.action === 'set'
			? R.setText
			: (R.existingNotes ? `${R.existingNotes}\n${R.appendText}` : R.appendText);
	R.hitEl = box;
	R.skipSelectAll = !R.existingNotes;
	R.save = G.watchSave();
	await G.steady(box);
	G.tag(box);
	return { action: R.action, slide_index: slide.index, slide_id: slide.slide_id };
})()
