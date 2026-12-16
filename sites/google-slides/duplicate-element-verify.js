(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const created = await G.waitFor(() => {
		const now = G.liveElements(R.slide_id);
		return now.find((e) => !R.beforeIds.includes(e.element_id)) || null;
	}, 6000, 120);
	const saved = created ? !!(await G.waitFor(() => G.saved(), 10000, 250)) : G.saved();
	return {
		...G.base(),
		status: created ? 'duplicated' : 'unverified',
		verified: !!created,
		slide_index: R.slide_index,
		slide_id: R.slide_id,
		source_element_id: R.element_id,
		element_id: created?.element_id || '',
		rect: created?.rect || null,
		x_in: created?.x_in ?? null,
		y_in: created?.y_in ?? null,
		w_in: created?.w_in ?? null,
		h_in: created?.h_in ?? null,
		saved,
		hint: created ? '' : 'Element duplication could not be confirmed; check `google-slides elements`.',
	};
})()
