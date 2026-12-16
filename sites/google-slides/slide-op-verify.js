(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.op === 'duplicate') {
		const newId = await G.waitFor(() => {
			const cur = G.currentSlideId();
			return cur && !R.beforeIds.includes(cur) ? cur : null;
		}, 6000, 120);
		const saved = !!(await G.waitFor(() => G.saved(), 10000, 250));
		const list = await G.slideList();
		const created = list.find((s) => s.slide_id === newId);
		const ok = Boolean(created && list.length === R.beforeCount + 1);
		return {
			...G.base(),
			status: ok ? 'duplicated' : 'unverified',
			verified: ok,
			slide_index: created?.index || 0,
			slide_id: newId || '',
			source_slide_id: R.target.slide_id,
			slide_count: list.length,
			saved,
			hint: ok ? '' : 'Duplicate slide could not be confirmed; check `google-slides outline`.',
		};
	}
	if (R.op === 'delete') {
		const gone = await G.waitFor(() => !G.filmstripSlides().some((s) => s.slide_id === R.target.slide_id), 6000, 120);
		const saved = !!(await G.waitFor(() => G.saved(), 10000, 250));
		const list = await G.slideList();
		const ok = Boolean(gone && !list.some((s) => s.slide_id === R.target.slide_id));
		return {
			...G.base(),
			status: ok ? 'deleted' : 'unverified',
			verified: ok,
			deleted_slide_index: R.target.index,
			deleted_slide_id: R.target.slide_id,
			slide_count: list.length,
			saved,
			hint: ok ? '' : 'Delete slide could not be confirmed; check `google-slides outline`.',
		};
	}
	if (R.op === 'skip') {
		if (R.unchanged) {
			return {
				...G.base(),
				status: 'unchanged',
				verified: true,
				slide_index: R.target.index,
				slide_id: R.target.slide_id,
				skipped: R.wantSkip,
				saved: G.saved(),
				hint: '',
			};
		}
		const saved = !!(await G.waitFor(() => G.saved(), 10000, 250));
		return {
			...G.base(),
			status: R.wantSkip ? 'skipped' : 'unskipped',
			verified: true,
			slide_index: R.target.index,
			slide_id: R.target.slide_id,
			skipped: R.wantSkip,
			saved,
			hint: '',
		};
	}
	G.fail('INTERNAL', `unknown slide op "${R.op}"`);
})()
