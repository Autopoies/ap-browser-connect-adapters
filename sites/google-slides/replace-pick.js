(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.error) {
		G.inert();
		return { skipped: true };
	}
	const abort = (code, message) => G.softAbort(code, message);
	const dialog = G.dialog();
	if (!dialog) G.fail('UI_CHANGED', 'Find and replace dialog closed unexpectedly');
	if (dialog.find.value !== R.find || dialog.replace.value !== R.with) return abort('INPUT_MISMATCH', 'dialog fields do not hold the requested text; nothing was changed');
	if ((dialog.matchRegex?.checked || false) !== !!R.regex) return abort('INPUT_MISMATCH', 'dialog regex toggle does not match requested mode; nothing was changed');
	if ((await G.settledCount(3000)) !== R.count) return abort('CHANGED', 'match count changed while preparing (someone else is editing); nothing was changed');
	const button = R.all ? dialog.replaceAll : dialog.replaceOne;
	if (button.disabled) return abort('UI_CHANGED', `${R.all ? 'Replace all' : 'Replace'} button is disabled`);
	await G.steady(button);
	G.tag(button);
	return { tagged: R.all ? 'replace-all' : 'replace' };
})()
