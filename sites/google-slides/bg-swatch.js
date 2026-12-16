(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const dlg = document.querySelector('.appsPunchUiBackgroundWizOptionsdialogContainer');
	if (R.reset) {
		G.inert();
		return { stage: 'skip-swatch' };
	}
	const swatches = await G.waitFor(() => {
		if (!dlg) return null;
		const list = [...dlg.querySelectorAll('button.javascriptMaterialdesignGm3WizIconButtonFilled-icon-button')].filter((b) => {
			if (!G.shown(b)) return false;
			const r = b.getBoundingClientRect();
			const bg = getComputedStyle(b).backgroundColor;
			return r.width >= 14 && r.width <= 36 && r.height >= 14 && r.height <= 36 && bg && bg !== 'rgba(0, 0, 0, 0)';
		});
		return list.length >= 20 ? list : null;
	}, 4000);
	if (!swatches) G.fail('UI_CHANGED', 'Background color palette did not open');
	const rgb = (text) => (text.match(/\d+/g) || []).slice(0, 3).map(Number);
	const want = [0, 2, 4].map((i) => parseInt(R.color.slice(i, i + 2), 16));
	let best = Infinity;
	let chosen = null;
	for (const swatch of swatches) {
		const c = rgb(getComputedStyle(swatch).backgroundColor);
		if (c.length !== 3) continue;
		const d = c.reduce((sum, v, i) => sum + (v - want[i]) ** 2, 0);
		if (d < best) {
			best = d;
			chosen = swatch;
		}
	}
	if (!chosen) G.fail('UI_CHANGED', 'Background palette swatches expose no RGB colors');
	const pickedRgb = rgb(getComputedStyle(chosen).backgroundColor);
	R.applied = `#${pickedRgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
	await G.steady(chosen);
	G.tag(chosen);
	return { stage: 'swatch', applied: R.applied };
})()
