(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	await G.sleep(400);
	const saved = R.unchanged ? G.saved() : !!(await G.waitFor(() => G.saved(), 10000, 250));
	const elementsAfter = G.liveElements(R.target.slide_id).length;
	return {
		...G.base(),
		status: R.unchanged ? 'unchanged' : 'updated',
		verified: true,
		slide_index: R.target.index,
		slide_id: R.target.slide_id,
		layout: R.layout,
		elements_after: elementsAfter,
		saved,
		hint: '',
	};
})()
