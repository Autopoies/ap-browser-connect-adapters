(async () => {
	const G = window.__apbGslides;
	const item = await G.waitFor(() => {
		const menus = [...document.querySelectorAll('.goog-menu')].filter((m) => getComputedStyle(m).display !== 'none');
		if (menus.length < 2) return null;
		return [...menus[menus.length - 1].querySelectorAll('.goog-menuitem')].find((i) => i.querySelector('.docs-icon-editors-ia-link')) || null;
	}, 4000);
	if (!item || G.disabled(item)) G.fail('UI_CHANGED', 'Insert -> Image submenu has no "By URL" entry');
	await G.steady(item);
	G.tag(item);
	return { tagged: 'by-url' };
})()
