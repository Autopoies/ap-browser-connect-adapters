(async () => {
	const G = window.__apbGslides;
	await G.sleep(350);
	const closeBtn = [
		...document.querySelectorAll('.docs-sidebar-gm-close-button, button[aria-label="Close side sheet"]'),
	].find(G.shown);
	if (closeBtn) {
		await G.steady(closeBtn);
		G.tag(closeBtn);
		return { closing: true };
	}
	G.inert();
	return { closing: false };
})()
