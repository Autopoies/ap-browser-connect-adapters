(async () => {
	// Paste text or rich HTML into the focused Google Slides text target.
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (!G.editorFocused()) G.fail('FOCUS_LOST', 'the presentation editor lost focus; nothing was changed');
	const target = G.editorTarget();
	if (!target) G.fail('READ_ONLY', 'no text event target iframe available');
	const paste = (items) => {
		const data = new DataTransfer();
		for (const [type, value] of Object.entries(items)) data.setData(type, value);
		target.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
	};
	if (R.html) {
		paste({ 'text/html': `<meta charset="utf-8">${R.text}`, 'text/plain': R.probe });
	} else {
		paste({ 'text/plain': R.text });
	}
	const deadline = Date.now() + 12000;
	let by = '';
	let nextCheck = Date.now() + 900;
	while (!by && Date.now() < deadline) {
		await G.sleep(250);
		if (R.exportBefore !== null && Date.now() >= nextCheck) {
			nextCheck = Date.now() + 2000;
			const doc = await G.tryHtmlPresent();
			if (doc && R.occurrences(doc) > R.exportBefore) by = 'htmlpresent';
		}
		if (!by && R.save?.dirtied && G.saved() && Date.now() >= nextCheck - 500) {
			// Double-check htmlpresent once saved if not throttled.
			if (!G.throttled) {
				const doc = await G.tryHtmlPresent();
				if (doc && R.exportBefore !== null && R.occurrences(doc) > R.exportBefore) {
					by = 'htmlpresent';
					break;
				}
			}
			by = 'save_indicator';
		}
	}
	R.result = {
		status: by ? (R.successStatus || 'inserted') : 'unverified',
		verified: !!by,
		verified_by: by,
		...(R.find ? { after: R.find } : {}),
		...(R.slide_index !== undefined ? { slide_index: R.slide_index } : {}),
		slide_id: R.slide_id || G.currentSlideId(),
		...(R.element_id ? { element_id: R.element_id } : {}),
		chars: R.text.length,
		format: R.html ? 'html' : 'text',
		hint: by ? '' : 'The paste was dispatched but could not be confirmed; check with `google-slides read` or `find` before retrying.',
	};
	return R.result;
})()
