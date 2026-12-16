(async () => {
	const G = window.__apbGslides;
	const dlg = document.querySelector('.appsPunchUiBackgroundWizOptionsdialogContainer');
	const doneBtn = [...(dlg?.querySelectorAll('button.javascriptMaterialdesignGm3WizButtonFilled-button') || [])].filter(G.shown).pop();
	if (!doneBtn) G.fail('UI_CHANGED', 'Background dialog has no Done button');
	await G.steady(doneBtn);
	G.tag(doneBtn);
	return { stage: 'done' };
})()
