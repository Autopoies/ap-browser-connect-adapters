(async () => {
	// After clicking an element and pressing Escape once:
	// - Non-empty text shapes have exited text-caret mode into object selection.
	// - Images, tables, and empty shapes were deselected by Escape, so re-select
	//   them once to get a clean object selection.
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.element_kind === 'image' || R.element_kind === 'table' || R.element_empty) {
		if (R.syntheticSelect && R.elementEl?.isConnected) {
			const node = await G.selectSynthetic(R.elementEl);
			if (!node) G.fail('ELEMENT_OCCLUDED', `element ${R.element_id} could not be re-selected after Escape`);
			G.inert();
			return { reselect: true, synthetic: true };
		}
		if (R.hitEl && R.hitEl.isConnected) {
			await G.steady(R.hitEl);
			G.tag(R.hitEl);
			return { reselect: true };
		}
	}
	G.inert();
	return { reselect: false };
})()
