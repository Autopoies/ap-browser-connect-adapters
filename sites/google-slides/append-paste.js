(async () => {
	// Caret is at the very end of the target shape (after Select all -> ArrowRight).
	// If the shape already had text and --inline is false, open a new line first.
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
	const needsNewline = !R.inline && !R.wasEmpty;
	if (R.html) {
		if (needsNewline) {
			paste({ 'text/plain': '\n' });
			await G.sleep(250);
		}
		paste({ 'text/html': `<meta charset="utf-8">${R.rawText}`, 'text/plain': R.probe });
	} else {
		paste({ 'text/plain': needsNewline ? `\n${R.rawText}` : R.rawText });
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
		if (!by && R.save?.dirtied && G.saved() && Date.now() >= nextCheck - 500) by = 'save_indicator';
	}
	R.result = {
		status: by ? 'appended' : 'unverified',
		verified: !!by,
		verified_by: by,
		slide_index: R.slide_index,
		slide_id: R.slide_id || G.currentSlideId(),
		element_id: R.element_id,
		chars: R.rawText.length,
		format: R.html ? 'html' : 'text',
		hint: by ? '' : 'Append paste was dispatched but could not be confirmed; check with `google-slides read` before retrying.',
	};
	return R.result;
})()
