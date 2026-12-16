(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const ok = await G.waitFor(() => (document.querySelector('.docs-title-input')?.value || '').trim() === R.want, 5000, 150);
	const saved = ok ? !!(await G.waitFor(() => G.saved(), 10000, 250)) : G.saved();
	return {
		...G.base(),
		status: ok ? 'updated' : 'unverified',
		verified: !!ok,
		previous_title: R.previous_title,
		saved,
		hint: ok ? '' : 'Title input did not settle to the requested value.',
	};
})()
