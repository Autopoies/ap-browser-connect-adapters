(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const saved = !!(await G.waitFor(() => G.saved(), 10000, 250));
	const el = G.liveElements(R.slide_id).find((e) => e.element_id === R.element_id);
	return {
		...G.base(),
		status: R.applied?.length ? 'updated' : 'unchanged',
		verified: Boolean(R.applied?.length && saved),
		slide_index: R.slide_index,
		slide_id: R.slide_id,
		element_id: R.element_id,
		x_in: Number.isFinite(R.finalMetrics?.x_in) ? R.finalMetrics.x_in : (el?.x_in ?? null),
		y_in: Number.isFinite(R.finalMetrics?.y_in) ? R.finalMetrics.y_in : (el?.y_in ?? null),
		w_in: Number.isFinite(R.finalMetrics?.w_in) ? R.finalMetrics.w_in : (el?.w_in ?? null),
		h_in: Number.isFinite(R.finalMetrics?.h_in) ? R.finalMetrics.h_in : (el?.h_in ?? null),
		angle: R.finalMetrics?.angle ?? 0,
		rect: el?.rect || null,
		applied: R.applied || [],
		saved,
		hint: '',
	};
})()
