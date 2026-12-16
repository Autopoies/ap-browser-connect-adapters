(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	await G.sleep(350);
	const saved = R.unchanged ? G.saved() : !!(await G.waitFor(() => G.saved(), 10000, 250));
	const el = G.liveElements(R.slide_id).find((e) => e.element_id === R.element_id);
	return {
		...G.base(),
		status: R.unchanged ? 'unchanged' : 'updated',
		verified: true,
		slide_index: R.slide_index,
		slide_id: R.slide_id,
		element_id: R.element_id,
		action: R.action,
		value: R.value,
		rect: el?.rect || null,
		x_in: el?.x_in ?? null,
		y_in: el?.y_in ?? null,
		saved,
		hint: R.unchanged ? 'Element is already at the requested boundary or cannot perform this arrange action.' : '',
	};
})()
