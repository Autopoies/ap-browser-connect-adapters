(async () => {
	const G = window.__apbGslides;
	const surface = [...document.querySelectorAll('.javascriptMaterialdesignGm3WizDialog-dialog__surface')]
		.find((el) => G.shown(el) && /Import slides/i.test(el.querySelector('.javascriptMaterialdesignGm3WizDialog-dialog__title')?.textContent || ''));
	if (!surface) G.fail('UI_CHANGED', 'Import slides preview dialog is not open');
	const button = await G.waitFor(() => {
		const buttons = [...surface.querySelectorAll('button')].filter((b) => /^Import slides$/i.test((b.innerText || '').trim()));
		return buttons.find((b) => !b.disabled && G.shown(b)) || null;
	}, 4000, 120);
	if (!button) G.fail('UI_CHANGED', 'Import slides button is missing or disabled');
	await G.steady(button);
	G.tag(button);
	return { ready: true };
})()
