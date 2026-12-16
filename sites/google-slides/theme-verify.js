(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const saved = R.listOnly ? G.saved() : !!(await G.waitFor(() => G.saved(), 10000, 250));
	return {
		...G.base(),
		status: R.listOnly ? 'ok' : 'updated',
		verified: R.listOnly ? true : saved,
		theme: R.listOnly ? '' : (R.applied || R.want),
		available: R.available || [],
		saved,
		hint: '',
	};
})()
