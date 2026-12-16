(async () => {
	// Edit menu is open. Pick "Delete" (immediately after "Select all" ⌘A).
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const items = await G.waitFor(() => {
		const list = G.openMenuItems();
		return list.length ? list : null;
	}, 4000);
	if (!items) G.fail('UI_CHANGED', 'Edit menu did not open');
	const saIdx = items.findIndex((i) => /(?:^|[+⌘])A$/i.test(G.accel(i)) && !/shift|alt|option|⌥/i.test(G.accel(i)));
	const del = (saIdx >= 0 ? items[saIdx + 1] : null) || items.find((i) => /^delete$/i.test(G.squash(i.textContent)));
	if (!del || G.disabled(del)) G.fail('OP_UNAVAILABLE', `Edit -> Delete is disabled for element ${R.element_id} (it may be inside text-edit mode instead of object selection)`);
	await G.steady(del);
	G.tag(del);
	return { tagged: 'delete' };
})()
