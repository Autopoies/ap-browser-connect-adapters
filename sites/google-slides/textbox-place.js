(async () => {
	const G = window.__apbGslides;
	const checked = await G.waitFor(() => document.querySelector('#textboxButton')?.classList.contains('goog-toolbar-button-checked'), 3000);
	if (!checked) G.fail('UI_CHANGED', 'Text box tool did not activate');
	const ws = document.querySelector('#workspace');
	if (!G.shown(ws)) G.fail('UI_CHANGED', 'slide workspace (#workspace) not visible');
	await G.steady(ws);
	G.tag(ws);
	return { readyToPlace: true };
})()
