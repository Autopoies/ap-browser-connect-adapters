(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.action === 'read') {
		R.result = {
			status: 'ok',
			verified: true,
			verified_by: 'htmlpresent',
			slide_index: R.slide_index,
			slide_id: R.slide_id,
			notes: R.existingNotes,
			hint: '',
		};
		return R.result;
	}
	if (R.action === 'clear' && !R.existingNotes) {
		R.result = {
			status: 'unchanged',
			verified: true,
			verified_by: 'htmlpresent',
			slide_index: R.slide_index,
			slide_id: R.slide_id,
			notes: '',
			hint: '',
		};
		return R.result;
	}
	const wantNorm = G.squash(R.wantNotes);
	const deadline = Date.now() + 12000;
	let by = '';
	let latestNotes = R.wantNotes;
	let nextCheck = Date.now() + 900;
	while (!by && Date.now() < deadline) {
		await G.sleep(250);
		if (Date.now() >= nextCheck) {
			nextCheck = Date.now() + 2000;
			const doc = await G.tryHtmlPresent();
			if (doc) {
				const s = G.parseSlides(doc, { md: false }).find((x) => x.slide_id === R.slide_id);
				if (s && G.squash(s.notes) === wantNorm) {
					latestNotes = s.notes;
					by = 'htmlpresent';
				}
			}
		}
		if (!by && R.save?.dirtied && G.saved() && Date.now() >= nextCheck - 500) by = 'save_indicator';
	}
	R.result = {
		status: by ? 'updated' : 'unverified',
		verified: !!by,
		verified_by: by,
		slide_index: R.slide_index,
		slide_id: R.slide_id,
		notes: latestNotes,
		hint: by ? '' : 'Speaker notes update could not be confirmed; check with `google-slides notes` or `read` before retrying.',
	};
	return R.result;
})()
