(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const dlg = await G.waitFor(() => {
		const el = document.querySelector('.appsPunchUiBackgroundWizOptionsdialogContainer');
		return G.shown(el) ? el : null;
	}, 5000);
	if (!dlg) G.fail('UI_CHANGED', 'Background dialog did not open');
	if (R.reset) {
		// Outlined buttons in order: Choose image, Reset.
		const outlined = [...dlg.querySelectorAll('button.javascriptMaterialdesignGm3WizButtonOutlined-button')].filter(G.shown);
		const resetBtn = outlined[outlined.length - 1];
		if (!resetBtn) G.fail('UI_CHANGED', 'Background dialog has no Reset button');
		R.applied = 'reset';
		await G.steady(resetBtn);
		G.tag(resetBtn);
		return { stage: 'reset' };
	}
	const dropdown = dlg.querySelector('button.javascriptMaterialdesignGm3WizButtonDropdownOutlined-button');
	if (!G.shown(dropdown)) G.fail('UI_CHANGED', 'Background dialog has no Color dropdown button');
	await G.steady(dropdown);
	G.tag(dropdown);
	return { stage: 'open-palette' };
})()
