(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const dlg = document.querySelector('.appsPunchUiBackgroundWizOptionsdialogContainer');
	if (!R.applyAll) {
		G.inert();
		return { stage: 'skip-apply-all' };
	}
	const addBtn = [...(dlg?.querySelectorAll('button.javascriptMaterialdesignGm3WizButtonText-button') || [])].filter(G.shown).pop();
	if (!addBtn) {
		G.inert();
		return { stage: 'no-apply-all' };
	}
	await G.steady(addBtn);
	G.tag(addBtn);
	return { stage: 'apply-all' };
})()
