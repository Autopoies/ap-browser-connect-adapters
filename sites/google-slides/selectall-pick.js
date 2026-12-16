(async () => {
	// Edit menu is open. Tag "Select all" (⌘A / Ctrl+A) unless skipped.
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R?.skipSelectAll) {
		if (R.hitEl && R.hitEl.isConnected) G.tag(R.hitEl);
		else G.inert();
		return { tagged: 'keep-focus' };
	}
	const item = await G.waitFor(() => G.openMenuItems().find((i) => /(?:^|[+⌘])A$/i.test(G.accel(i)) && !/shift|alt|option|⌥/i.test(G.accel(i))), 4000);
	if (!item || G.disabled(item)) G.fail('UI_CHANGED', 'Edit menu has no usable "Select all" entry');
	await G.steady(item);
	G.tag(item);
	return { tagged: 'select-all' };
})()
