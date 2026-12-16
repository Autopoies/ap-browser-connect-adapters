(async () => {
	// Slide menu (#punch-slide-menu) is open. Identify the target action by its
	// language-agnostic icon class.
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const items = await G.waitFor(() => {
		const list = G.openMenuItems();
		return list.length ? list : null;
	}, 4000);
	if (!items) G.fail('UI_CHANGED', 'Slide menu (#punch-slide-menu) did not open');
	let item = null;
	if (R.op === 'duplicate') {
		item = items.find((i) => i.querySelector('.docs-icon-editors-ia-control-point-duplicate'));
	} else if (R.op === 'delete') {
		item = items.find((i) => i.querySelector('.docs-icon-editors-ia-delete-trash'));
	} else if (R.op === 'skip') {
		const skipItem = items.find((i) => i.querySelector('.docs-icon-editors-ia-view-show'));
		const unskipItem = items.find((i) => i.querySelector('.docs-icon-editors-ia-hide-invisible'));
		const currentlySkipped = Boolean(unskipItem && !skipItem);
		if (currentlySkipped === R.wantSkip) {
			R.unchanged = true;
			G.inert();
			return { unchanged: true, skipped: currentlySkipped };
		}
		item = R.wantSkip ? skipItem : unskipItem;
	}
	if (!item) G.fail('UI_CHANGED', `Slide menu has no entry for "${R.op}"`);
	if (G.disabled(item)) G.fail('OP_UNAVAILABLE', `"${R.op}" slide is disabled here (e.g. cannot delete the only slide)`);
	await G.steady(item);
	G.tag(item);
	return { tagged: R.op };
})()
