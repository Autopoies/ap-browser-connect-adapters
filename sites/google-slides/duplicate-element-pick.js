(async () => {
	// Edit menu is open. Pick "Duplicate" by its accelerator (⌘D / Ctrl+D).
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const item = await G.waitFor(() => G.openMenuItems().find((i) => /(?:^|[+⌘])D$/i.test(G.accel(i)) && !/shift|alt|option|⌥/i.test(G.accel(i))), 4000);
	if (!item) G.fail('UI_CHANGED', 'Edit menu has no "Duplicate" entry');
	if (G.disabled(item)) G.fail('OP_UNAVAILABLE', `Edit -> Duplicate is disabled for element ${R.element_id}`);
	await G.steady(item);
	G.tag(item);
	return { tagged: 'duplicate' };
})()
