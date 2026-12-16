(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const btn = document.querySelector(R.button);
	if (!G.shown(btn)) G.fail('UI_CHANGED', `${R.cmd} button (${R.button}) is not visible`);
	if (btn.classList.contains('goog-toolbar-button-disabled') || btn.getAttribute('aria-disabled') === 'true') {
		R.unchanged = true;
		G.inert();
		return { unchanged: true };
	}
	R.save = G.watchSave();
	await G.steady(btn);
	G.tag(btn);
	return { tagged: R.cmd };
})()
