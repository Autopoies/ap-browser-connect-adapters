(async () => {
	// Final step after Escape: confirm Find & Replace is gone, wait for Drive
	// to acknowledge the save when a change occurred, and return the outcome.
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	await G.waitFor(() => !G.dialog(), 3000);
	if (R.error) G.fail(R.error.code, R.error.message);
	const changed = ['replaced', 'inserted', 'appended', 'updated', 'created', 'commented', 'formatted', 'unverified'].includes(R.result?.status);
	const saved = changed ? !!(await G.waitFor(() => G.saved(), 10000, 250)) : G.saved();
	return {
		...G.base(),
		...(R.result || { status: 'failed' }),
		saved,
	};
})()
