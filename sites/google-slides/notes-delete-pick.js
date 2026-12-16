(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.action !== 'clear' || !R.existingNotes) {
		G.inert();
		return { clearPick: false };
	}
	// In Edit menu, "Delete" sits immediately after "Select all" (⌘A).
	const items = await G.waitFor(() => {
		const list = G.openMenuItems();
		return list.length ? list : null;
	}, 4000);
	if (!items) G.fail('UI_CHANGED', 'Edit menu did not open for clearing speaker notes');
	const saIdx = items.findIndex((i) => /(?:^|[+⌘])A$/i.test(G.accel(i)) && !/shift|alt|option|⌥/i.test(G.accel(i)));
	const del = (saIdx >= 0 ? items[saIdx + 1] : null) || items.find((i) => /^delete$/i.test(G.squash(i.textContent)));
	if (!del || G.disabled(del)) G.fail('UI_CHANGED', 'Edit menu has no enabled Delete item for clearing speaker notes');
	await G.steady(del);
	G.tag(del);
	return { clearPick: true };
})()
