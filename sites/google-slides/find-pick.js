(async () => {
	// Edit menu is open. Tag "Find and replace" by its accelerator (⌘+Shift+H / Ctrl+H).
	const G = window.__apbGslides;
	const item = await G.waitFor(() => G.openMenuItems().find((i) => /(?:^|\+)H$/i.test(G.accel(i)) && !/alt|option|⌥/i.test(G.accel(i))), 4000);
	if (!item || G.disabled(item)) G.fail('UI_CHANGED', 'Edit menu has no usable "Find and replace" entry');
	await G.steady(item);
	G.tag(item);
	return { tagged: 'find-and-replace' };
})()
