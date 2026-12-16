(async () => {
	// Wait for the new shape to appear, and optionally paste text inside it.
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const created = await G.waitFor(() => {
		const now = G.liveElements(R.slide_id);
		return now.find((e) => !R.beforeIds.includes(e.element_id)) || null;
	}, 6000, 150);
	R.createdId = created?.element_id || '';
	if (created && R.text.trim()) {
		const iframe = document.querySelector('iframe.docs-texteventtarget-iframe');
		iframe?.focus();
		const target = G.editorTarget();
		if (target) {
			const dt = new DataTransfer();
			dt.setData('text/plain', R.text);
			target.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
			await G.sleep(400);
		}
	}
	return { element_id: R.createdId };
})()
