(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.unchanged) {
		return {
			...G.base(),
			status: 'unchanged',
			verified: true,
			slide_id: R.target.slide_id,
			from_index: R.target.index,
			to_index: R.target.index,
			direction: R.dir,
			saved: G.saved(),
			hint: 'Slide is already at the requested boundary (or presentation has only 1 slide).',
		};
	}
	const wantIndex = R.dir === 'up'
		? Math.max(1, R.target.index - 1)
		: R.dir === 'down'
			? Math.min(R.beforeCount, R.target.index + 1)
			: R.dir === 'start'
				? 1
				: R.beforeCount;
	const moved = await G.waitFor(() => {
		const found = G.filmstripSlides().find((s) => s.slide_id === R.target.slide_id);
		return found && found.index === wantIndex ? found : null;
	}, 6000, 120);
	const saved = !!(await G.waitFor(() => G.saved(), 10000, 250));
	const list = await G.slideList();
	const now = list.find((s) => s.slide_id === R.target.slide_id) || moved;
	const ok = Boolean(now && now.index === wantIndex);
	return {
		...G.base(),
		status: ok ? 'moved' : 'unverified',
		verified: ok,
		slide_id: R.target.slide_id,
		from_index: R.target.index,
		to_index: now?.index || R.target.index,
		direction: R.dir,
		saved,
		hint: ok ? '' : 'Slide reorder could not be confirmed; check `google-slides outline`.',
	};
})()
