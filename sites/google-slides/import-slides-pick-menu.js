(async () => {
	// File menu is open. Tag "Import slides".
	const G = window.__apbGslides;
	const item = await G.waitFor(() => G.openMenuItems().find((i) => /^Import slides/i.test(G.squash(i.textContent))), 4000);
	if (!item || G.disabled(item)) G.fail('UI_CHANGED', 'File menu has no usable "Import slides" entry');
	await G.steady(item);
	G.tag(item);
	return { tagged: 'import-slides' };
})()
