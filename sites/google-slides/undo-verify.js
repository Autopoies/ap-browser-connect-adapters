(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.unchanged) {
		return {
			...G.base(),
			status: 'unchanged',
			verified: true,
			saved: G.saved(),
			hint: `Nothing to ${R.cmd}.`,
		};
	}
	await G.sleep(350);
	const saved = !!(await G.waitFor(() => G.saved(), 10000, 250));
	return {
		...G.base(),
		status: R.cmd === 'undo' ? 'undone' : 'redone',
		verified: saved,
		saved,
		hint: '',
	};
})()
