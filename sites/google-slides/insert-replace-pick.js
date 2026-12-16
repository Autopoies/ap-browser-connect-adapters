(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.error) {
		G.inert();
		return { skipped: true };
	}
	const dialog = G.dialog();
	if (!dialog) G.fail('UI_CHANGED', 'Find and replace dialog closed unexpectedly');
	if (dialog.find.value !== R.find || dialog.replace.value !== R.with) {
		return G.softAbort('INPUT_MISMATCH', 'dialog fields do not hold the expected anchor/replacement; nothing was changed');
	}
	if (dialog.replaceOne.disabled) return G.softAbort('UI_CHANGED', 'Replace button is disabled');
	await G.steady(dialog.replaceOne);
	G.tag(dialog.replaceOne);
	return { tagged: 'replace' };
})()
