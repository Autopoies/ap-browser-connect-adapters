(async () => {
	// Edit menu is open. For an active item tag "Select all" (it selects all text
	// in the shape); for idle slots tag the same item when usable (harmless
	// object selection cleared by the trailing Escape Escapes) or fall back to
	// an inert target so the open menu closes without changing content.
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const item = await G.waitFor(() => G.openMenuItems().find((i) => /(?:^|[+⌘])A$/i.test(G.accel(i)) && !/shift|alt|option|⌥/i.test(G.accel(i))), 4000);
	if (!item || G.disabled(item)) {
		if (R.current) {
			R.current.status = 'failed';
			R.current.error = { code: 'UI_CHANGED', message: 'Edit menu has no usable "Select all" entry' };
			R.current = null;
		}
		G.inert();
		return { skipped: true };
	}
	await G.steady(item);
	G.tag(item);
	return { tagged: 'select-all' };
})()
