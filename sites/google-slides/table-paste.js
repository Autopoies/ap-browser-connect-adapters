(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const slide = await G.resolveSlideSpec(R.slideSpec);
	await G.goToSlide(slide.slide_id);
	R.slide_index = slide.index;
	R.slide_id = slide.slide_id;
	const countTables = (doc) => {
		const parsed = G.parseSlides(doc, { md: false });
		const s = parsed.find((x) => x.slide_id === slide.slide_id);
		return s ? s.elements.filter((e) => e.kind === 'table').length : 0;
	};
	const beforeDoc = await G.tryHtmlPresent();
	const tablesBefore = beforeDoc ? countTables(beforeDoc) : null;
	const save = G.watchSave();
	const iframe = document.querySelector('iframe.docs-texteventtarget-iframe');
	iframe?.focus();
	await G.sleep(150);
	const target = G.editorTarget();
	if (!target) G.fail('READ_ONLY', 'no text event target iframe available');
	const data = new DataTransfer();
	data.setData('text/html', `<meta charset="utf-8">${R.html}`);
	data.setData('text/plain', R.plain);
	target.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
	const deadline = Date.now() + 12000;
	let by = '';
	let nextCheck = Date.now() + 900;
	while (!by && Date.now() < deadline) {
		await G.sleep(250);
		if (tablesBefore !== null && Date.now() >= nextCheck) {
			nextCheck = Date.now() + 2000;
			const doc = await G.tryHtmlPresent();
			if (doc && countTables(doc) > tablesBefore) by = 'htmlpresent';
		}
		if (!by && save.dirtied && G.saved() && Date.now() >= nextCheck - 500) by = 'save_indicator';
	}
	R.result = {
		status: by ? 'created' : 'unverified',
		verified: !!by,
		verified_by: by,
		slide_index: slide.index,
		slide_id: slide.slide_id,
		rows: R.rows,
		cols: R.cols,
		hint: by ? '' : 'Table paste was dispatched but could not be confirmed; check with `google-slides read` before retrying.',
	};
	return R.result;
})()
