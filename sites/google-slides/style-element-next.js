(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.current?.color) {
		const action = R.current;
		R.current = null;
		const swatches = await G.waitFor(() => {
			const list = [...document.querySelectorAll('.docs-material-colorpalette-colorswatch')].filter(G.shown);
			return list.length ? list : null;
		}, 4000);
		if (!swatches) G.fail('UI_CHANGED', `color palette for ${action.prop} did not open`);
		let target;
		if (action.color === 'none') {
			target = [...document.querySelectorAll('.colormenuitems-no-color')].find(G.shown);
			if (!target) G.fail('UI_CHANGED', `palette for ${action.prop} has no transparent entry`);
			action.applied = 'transparent';
		} else {
			const rgb = (t) => (t.match(/\d+/g) || []).slice(0, 3).map(Number);
			const want = [0, 2, 4].map((i) => parseInt(action.color.slice(i, i + 2), 16));
			let best = Infinity;
			for (const swatch of swatches) {
				const c = rgb(swatch.style.backgroundColor);
				if (c.length !== 3) continue;
				const d = c.reduce((sum, v, i) => sum + (v - want[i]) ** 2, 0);
				if (d < best) {
					best = d;
					target = swatch;
				}
			}
			if (!target) G.fail('UI_CHANGED', 'palette swatches expose no colors');
			action.applied = `#${rgb(target.style.backgroundColor).map((v) => v.toString(16).padStart(2, '0')).join('')}`;
		}
		await G.steady(target);
		G.tag(target);
		R.done.push({ prop: action.prop, applied: action.applied });
		return { stage: 'swatch', prop: action.prop, applied: action.applied };
	}
	if (R.current?.menuIndex !== undefined) {
		const action = R.current;
		R.current = null;
		const items = await G.waitFor(() => {
			const list = G.openMenuItems();
			return list.length > action.menuIndex ? list : null;
		}, 4000);
		if (!items) G.fail('UI_CHANGED', `${action.prop} menu did not open`);
		const item = items[action.menuIndex];
		if (!item || G.disabled(item)) G.fail('FORMAT_UNAVAILABLE', `${action.prop} "${action.value}" is not available`);
		await G.steady(item);
		G.tag(item);
		R.done.push({ prop: action.prop, applied: action.value });
		return { stage: 'option', prop: action.prop, applied: action.value };
	}
	const action = R.queue.shift();
	if (!action) {
		G.inert();
		return { stage: 'idle' };
	}
	const btn = await G.waitFor(() => {
		const el = document.querySelector(action.button);
		if (!el || !G.shown(el)) return null;
		if (el.classList.contains('goog-toolbar-button-disabled') || el.classList.contains('goog-toolbar-menu-button-disabled')) return null;
		return el;
	}, 3000);
	if (!btn) G.fail('FORMAT_UNAVAILABLE', `${action.prop} (${action.button}) is not available on element ${R.element_id} (for images, set --border_color before --border_weight/--border_dash)`);
	R.current = action;
	await G.steady(btn);
	G.tag(btn);
	return { stage: 'button', prop: action.prop };
})()
