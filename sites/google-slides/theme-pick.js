(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const cards = await G.waitFor(() => {
		const list = [...document.querySelectorAll('[role="list"] [role="button"][aria-label]')].filter((el) => {
			if (!G.shown(el)) return false;
			const r = el.getBoundingClientRect();
			return r.x > 800 && r.width > 60 && el.className.includes('Card');
		});
		return list.length >= 5 ? list : null;
	}, 5000);
	if (!cards) G.fail('UI_CHANGED', 'Themes sidebar did not open with theme cards');
	const names = cards.map((c) => c.getAttribute('aria-label')?.trim() || '').filter(Boolean);
	R.available = names;
	if (R.listOnly) {
		G.inert();
		return { listed: names.length };
	}
	const want = R.want.toLowerCase();
	const target = cards.find((c) => (c.getAttribute('aria-label') || '').trim().toLowerCase() === want)
		|| cards.find((c) => (c.getAttribute('aria-label') || '').trim().toLowerCase().includes(want));
	if (!target) {
		document.querySelector('.docs-sidebar-gm-close-button')?.click();
		G.fail('BAD_ARG', `theme "${R.want}" not found. Available: ${names.join(', ')}`);
	}
	R.applied = target.getAttribute('aria-label')?.trim() || R.want;
	await G.steady(target);
	G.tag(target);
	return { picked: R.applied };
})()
