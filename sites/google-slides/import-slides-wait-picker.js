(async () => {
	const G = window.__apbGslides;
	const picker = await G.waitFor(() => {
		const frames = [...document.querySelectorAll('iframe')].filter((f) => (f.src || '').includes('/picker/v2/home'));
		const visible = frames.find((f) => {
			const r = f.getBoundingClientRect();
			return r.width > 100 && r.height > 100;
		});
		return visible || frames[frames.length - 1] || null;
	}, 8000, 150);
	if (!picker) G.fail('UI_CHANGED', 'Import slides picker did not open');
	const pickerDoc = () => {
		try {
			return picker.contentDocument;
		} catch (_) {
			return null;
		}
	};
	const uploadTab = await G.waitFor(() => {
		const doc = pickerDoc();
		if (!doc) return null;
		return [...doc.querySelectorAll('button')].find((b) => /^Upload$/i.test((b.innerText || '').trim())) || null;
	}, 6000, 150);
	if (!uploadTab) G.fail('UI_CHANGED', 'Import slides picker has no Upload tab');
	uploadTab.click();
	const input = await G.waitFor(() => {
		const doc = pickerDoc();
		return doc?.querySelector('input[type=file]') || null;
	}, 5000, 150);
	if (!input) G.fail('UI_CHANGED', 'Import slides picker Upload tab has no file input');
	return { picker_ready: true, accept: input.accept || '' };
})()
