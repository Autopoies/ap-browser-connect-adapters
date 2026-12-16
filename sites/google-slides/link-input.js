(async () => {
	const G = window.__apbGslides;
	const input = await G.waitFor(() => {
		const card = [...document.querySelectorAll('.appsElementsLinkInsertionCard')].find(G.shown);
		if (!card) return null;
		const inputs = [...card.querySelectorAll('input')].filter(G.shown);
		return inputs.find((i) => (i.getAttribute('aria-label') || '').toLowerCase() === 'link') || inputs[inputs.length - 1] || null;
	}, 5000);
	if (!input) G.fail('UI_CHANGED', 'Insert link popover (.appsElementsLinkInsertionCard) did not open');
	G.tag(input, 'data-apb-gslides-link');
	return { ready: true };
})()
