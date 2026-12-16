(async () => {
	// The cell's text is selected (Edit -> Select all inside a table cell).
	// Paste plain text / rich HTML into the focused editor target.
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (!G.editorFocused()) G.fail('FOCUS_LOST', 'the presentation editor lost focus before pasting; nothing was changed');
	const target = G.editorTarget();
	if (!target) G.fail('READ_ONLY', 'no text event target iframe available');
	const paste = (items) => {
		const data = new DataTransfer();
		for (const [type, value] of Object.entries(items)) data.setData(type, value);
		target.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
	};
	const plain = R.expected.slice(0, 60);
	if (R.html) {
		paste({ 'text/html': `<meta charset="utf-8">${R.text}`, 'text/plain': plain });
	} else {
		paste({ 'text/plain': R.text });
	}
	R.dispatched = true;
	// Give Slides a moment to commit the paste and flush the save indicator.
	const deadline = Date.now() + 4000;
	while (Date.now() < deadline) {
		await G.sleep(150);
		if (R.save?.dirtied && G.saved()) break;
	}
	R.result = {
		status: 'unverified',
		verified: false,
		verified_by: '',
		format: R.html ? 'html' : 'text',
		chars: R.text.length,
		hint: '',
	};
	return { dispatched: true };
})()
