(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.queue.length || R.current) G.fail('INTERNAL', 'formatting queue was not drained');
	if (R.settle) await R.settle();
	const strip = R.strip || ((a) => ({ prop: a.prop, changed: a.changed, verified: a.verified }));
	const expectChange = R.done.some((a) => a.changed !== false);
	let by = '';
	const deadline = Date.now() + (expectChange ? 12000 : 0);
	let nextCheck = Date.now() + 1000;
	while (!by && Date.now() < deadline) {
		await G.sleep(250);
		if (R.baseline.html !== null && Date.now() >= nextCheck) {
			nextCheck = Date.now() + 2000;
			const doc = await G.tryHtmlPresent();
			if (doc && doc.documentElement.outerHTML !== R.baseline.html) by = 'htmlpresent';
		}
		if (!by && R.save?.dirtied && G.saved()) by = 'save_indicator';
	}
	if (!by && expectChange && R.done.every((a) => a.verified === true)) by = 'toolbar';
	const saved = expectChange ? !!(await G.waitFor(() => G.saved(), 10000, 250)) : G.saved();
	return {
		...G.base(),
		status: !expectChange ? 'unchanged' : by ? 'formatted' : 'unverified',
		verified: !expectChange || !!by,
		verified_by: by,
		on: R.find,
		slide_id: R.slide_id || G.currentSlideId(),
		applied: R.done.map(strip),
		saved,
		hint: !expectChange || by ? '' : 'Formatting clicks were sent but no change was observed; inspect the slide before retrying.',
	};
})()
