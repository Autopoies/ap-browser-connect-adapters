(async () => {
	const G = window.__apbGslides;
	const inp = document.querySelector('[data-apb-gslides-link]');
	if (inp) {
		inp.dispatchEvent(new Event('input', { bubbles: true }));
		inp.dispatchEvent(new Event('change', { bubbles: true }));
	}
	const apply = await G.waitFor(() => {
		const card = [...document.querySelectorAll('.appsElementsLinkInsertionCard')].find(G.shown);
		if (!card) return null;
		const btn = [...card.querySelectorAll('button')].find((b) => G.shown(b) && !b.disabled);
		return btn || null;
	}, 4000);
	if (!apply) G.fail('UI_CHANGED', 'Insert link Apply button did not become enabled');
	await G.steady(apply);
	G.tag(apply);
	return { ready: true };
})()
