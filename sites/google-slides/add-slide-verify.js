(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const settled = await G.waitFor(() => {
		const thumbs = G.filmstripSlides();
		return thumbs.length > R.beforeCount ? thumbs : null;
	}, 6000, 150);
	const saved = !!(await G.waitFor(() => G.saved(), 10000, 250));
	const list = await G.slideList();
	const created = list.find((s) => s.slide_id === R.newSlideId) || (settled && settled.find((s) => s.slide_id === R.newSlideId));
	const ok = Boolean(created && list.length > R.beforeCount);
	return {
		...G.base(),
		status: ok ? 'created' : 'unverified',
		verified: ok,
		slide_index: created?.index || 0,
		slide_id: R.newSlideId || '',
		slide_count: list.length,
		layout: R.layout || 'default',
		saved,
		hint: ok ? '' : 'New slide creation could not be confirmed; check `google-slides outline`.',
	};
})()
