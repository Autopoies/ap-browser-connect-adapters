(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const closed = await G.waitFor(() => {
		const inp = document.querySelector('[data-apb-gslides-link]');
		return !inp || !G.shown(inp);
	}, 4000);
	const saved = !!(await G.waitFor(() => G.saved(), 10000, 250));
	return {
		...G.base(),
		status: closed ? 'updated' : 'unverified',
		verified: Boolean(closed && saved),
		slide_index: R.slide_index,
		slide_id: R.slide_id,
		element_id: R.element_id,
		link_url: R.linkUrl,
		saved,
		hint: closed ? '' : 'Link dialog did not close cleanly; inspect the element.',
	};
})()
