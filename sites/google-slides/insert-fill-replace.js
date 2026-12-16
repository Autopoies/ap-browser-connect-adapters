(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const dialog = G.dialog();
	if (!dialog) {
		if (R.error) {
			G.inert();
			return { skipped: true };
		}
		G.fail('UI_CHANGED', 'Find and replace dialog closed unexpectedly');
	}
	G.tag(dialog.replace, 'data-apb-gslides-replace');
	return { ready: true };
})()
