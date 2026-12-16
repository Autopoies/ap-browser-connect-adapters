(async () => {
	const G = window.__apbGslides;
	const btn = await G.waitFor(() => {
		const el = document.querySelector('#insertLinkButton');
		if (!el || !G.shown(el) || el.classList.contains('goog-toolbar-button-disabled')) return null;
		return el;
	}, 4000);
	if (!btn) G.fail('OP_UNAVAILABLE', 'Insert link button (#insertLinkButton) is not available on this selection');
	await G.steady(btn);
	G.tag(btn);
	return { opening: true };
})()
