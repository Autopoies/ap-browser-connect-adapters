(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.queue.length || R.current) G.fail('INTERNAL', 'style-element queue was not drained');
	await G.sleep(350);
	const saved = !!(await G.waitFor(() => G.saved(), 10000, 250));
	return {
		...G.base(),
		status: 'updated',
		verified: saved,
		slide_index: R.slide_index,
		slide_id: R.slide_id,
		element_id: R.element_id,
		applied: R.done,
		saved,
		hint: saved ? '' : 'Style clicks were sent but Drive save was not confirmed.',
	};
})()
