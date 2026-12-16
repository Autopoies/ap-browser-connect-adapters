(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const saved = R.createdId ? !!(await G.waitFor(() => G.saved(), 10000, 250)) : G.saved();
	const el = G.liveElements(R.slide_id).find((e) => e.element_id === R.createdId);
	return {
		...G.base(),
		status: el ? 'created' : 'unverified',
		verified: !!el,
		slide_index: R.slide_index,
		slide_id: R.slide_id,
		element_id: el?.element_id || R.createdId || '',
		kind: R.kind,
		rect: el?.rect || null,
		x_in: el?.x_in ?? null,
		y_in: el?.y_in ?? null,
		w_in: el?.w_in ?? null,
		h_in: el?.h_in ?? null,
		saved,
		hint: el ? '' : 'Shape creation could not be confirmed; check `google-slides elements`.',
	};
})()
