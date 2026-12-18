(async () => {
	const G = window.__apbGdocs;
	const dialog = await G.waitFor(() => G.dialog(), 6000);
	if (!dialog) G.fail('UI_CHANGED', 'Find and replace dialog did not open');
	if (!dialog.matchCase.checked) dialog.matchCase.click();
	if (!(await G.waitFor(() => G.dialog()?.matchCase.checked, 2000))) {
		G.fail('UI_CHANGED', 'could not enable "Match case"');
	}
	if (dialog.matchRegex?.checked) {
		dialog.matchRegex.click();
		if (!(await G.waitFor(() => G.dialog()?.matchRegex?.checked === false, 2000))) {
			G.fail('UI_CHANGED', 'could not reset the regex checkbox');
		}
		await G.sleep(120);
	}
	G.tag(dialog.find, 'data-apb-gdocs-find');
	G.tag(dialog.replace, 'data-apb-gdocs-replace');
	return { dialog: true };
})()
