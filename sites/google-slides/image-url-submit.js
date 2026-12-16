(async () => {
	// Wait for the By URL picker dialog, paste the URL (Google's URL picker
	// listens specifically for the `paste` event to trigger preview validation),
	// then wait for the Insert button to become enabled and tag it.
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const input = await G.waitFor(() => {
		const list = [...document.querySelectorAll('.picker-urlview-inner-input')];
		return list.find((el) => G.shown(el) && !el.disabled) || null;
	}, 6000);
	if (!input) G.fail('UI_CHANGED', 'Insert image by URL dialog did not open');
	input.focus();
	const dt = new DataTransfer();
	dt.setData('text/plain', R.imageUrl);
	input.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
	document.execCommand('insertText', false, R.imageUrl);
	input.dispatchEvent(new Event('input', { bubbles: true }));
	const btn = await G.waitFor(() => {
		const list = [...document.querySelectorAll('.picker-urlview-insertbutton')];
		const el = list.find((b) => G.shown(b));
		if (!el) return null;
		if (el.disabled || el.getAttribute('aria-disabled') === 'true' || el.classList.contains('goog-button-disabled')) return null;
		return el;
	}, 15000, 200);
	if (!btn) {
		const err = G.squash(document.querySelector('.picker-urlview-error-container')?.textContent);
		document.querySelector('.picker-urlview-cancelbutton')?.click();
		G.fail('IMAGE_INVALID', `Google Slides could not load an image from "${R.imageUrl}"${err ? ` (${err})` : ' (ensure it is a direct, publicly reachable image URL)'}`);
	}
	await G.steady(btn);
	G.tag(btn);
	return { ready: true };
})()
