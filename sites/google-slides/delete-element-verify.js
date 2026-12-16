(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const gone = await G.waitFor(() => !G.liveElements(R.slide_id).some((e) => e.element_id === R.element_id), 6000, 120);
	const saved = gone ? !!(await G.waitFor(() => G.saved(), 10000, 250)) : G.saved();
	const remaining = G.liveElements(R.slide_id).length;
	return {
		...G.base(),
		status: gone ? 'deleted' : 'unverified',
		verified: !!gone,
		slide_index: R.slide_index,
		slide_id: R.slide_id,
		deleted_element_id: R.element_id,
		elements_remaining: remaining,
		saved,
		hint: gone ? '' : 'Element deletion could not be confirmed; check `google-slides elements`.',
	};
})()
