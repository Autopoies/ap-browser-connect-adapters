(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const surface = [...document.querySelectorAll('.javascriptMaterialdesignGm3WizDialog-dialog__surface')]
		.find((el) => G.shown(el) && /Import slides/i.test(el.querySelector('.javascriptMaterialdesignGm3WizDialog-dialog__title')?.textContent || ''));
	if (!surface) G.fail('UI_CHANGED', 'Import slides preview dialog is not open');
	const previews = [...surface.querySelectorAll('.appsSketchyIntelligenceImportslidesWizSlidepreviewThumbnailCheckboxContainer')];
	const total = previews.length;
	if (!total) G.fail('UI_CHANGED', 'Import slides preview dialog has no slide thumbnails');
	const want = new Set();
	if (R.pagesSpec.length) {
		for (const { from, to } of R.pagesSpec) {
			if (to > total) G.fail('BAD_ARG', `--pages range ${from}-${to} exceeds the source slide count (${total})`);
			for (let i = from; i <= to; i += 1) want.add(i);
		}
	} else {
		for (let i = 1; i <= total; i += 1) want.add(i);
	}
	const isChecked = (el) => el.getAttribute('aria-checked') === 'true' || /ThumbnailCheckboxSelected/.test(el.className || '');
	const counterText = () => surface.querySelector('.appsSketchyIntelligenceImportslidesWizSlidepreviewSelectionCounter')?.textContent?.replace(/\s+/g, ' ').trim() || '';
	const currentCount = () => {
		const nums = (counterText().match(/\d+/g) || []).map(Number);
		return nums.length >= 2 ? { selected: nums[0], total: nums[1] } : null;
	};
	// Normalize selection state first: Clear when anything is already selected.
	if (previews.some(isChecked)) {
		const clearBtn = [...surface.querySelectorAll('button')].find((b) => /^Clear$/i.test((b.innerText || '').trim()) && !b.disabled);
		if (clearBtn) {
			clearBtn.click();
			await G.waitFor(() => currentCount()?.selected === 0, 2000, 100);
		} else {
			for (const el of previews) {
				if (isChecked(el)) {
					el.click();
					await G.sleep(80);
				}
			}
		}
	}
	for (let i = 1; i <= total; i += 1) {
		const el = previews[i - 1];
		if (want.has(i) === isChecked(el)) continue;
		el.click();
		await G.sleep(120);
	}
	const expectedCount = want.size;
	const selectionOk = await G.waitFor(() => {
		const c = currentCount();
		return c && c.selected === expectedCount && c.total === total;
	}, 3000, 120);
	if (!selectionOk) G.fail('UI_CHANGED', `slide selection did not reach ${expectedCount} of ${total} (counter: "${counterText()}")`);
	const themeInput = surface.querySelector('.appsSketchyIntelligenceImportslidesWizSlidepreviewPreserveThemeCheckbox input[type=checkbox]') || surface.querySelector('input[type=checkbox]');
	if (!themeInput) G.fail('UI_CHANGED', 'Import slides dialog has no "Keep original theme" checkbox');
	if (themeInput.checked !== R.keepTheme) {
		themeInput.click();
		await G.sleep(150);
		if (themeInput.checked !== R.keepTheme) G.fail('UI_CHANGED', `could not set "Keep original theme" to ${R.keepTheme}`);
	}
	R.pages_selected = [...want].sort((a, b) => a - b);
	R.pages_total = total;
	R.theme_applied = themeInput.checked;
	return { selected: R.pages_selected, total, keep_theme: R.theme_applied };
})()
