(async () => {
	// One formatting stage per call; the following native click presses
	// whatever this tags. Unused stages rest on an inert toolbar separator.
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const settle = async () => {
		const last = R.done[R.done.length - 1];
		if (last?.toggle && last.verified === undefined) {
			last.verified = !!(await G.waitFor(() => (document.querySelector(last.button)?.getAttribute('aria-pressed') === 'true') === last.want, 3000));
		}
		if (last?.menu && last.verified === undefined) {
			const shownVal = () => last.menu === 'size'
				? document.querySelector('#fontSizeSelect input')?.value
				: G.squash(document.querySelector(last.button)?.textContent);
			last.verified = !!(await G.waitFor(() => shownVal() === last.applied, 3000));
		}
	};
	R.settle = settle;
	const strip = ({ prop, want, value, color, listStyle, applied, changed, verified }) => ({
		prop,
		...(want !== undefined && { value: want }),
		...(value !== undefined && { requested: value }),
		...(listStyle !== undefined && { requested: listStyle }),
		...(color && { requested: color === 'none' ? 'none' : `#${color}` }),
		...(applied && { applied }),
		...(changed !== undefined && { changed }),
		...(verified !== undefined && { verified }),
	});
	R.strip = strip;
	if (!R.baseline) {
		const before = await G.tryHtmlPresent();
		R.save = G.watchSave();
		R.baseline = { html: before ? before.documentElement.outerHTML : null };
	}
	// Stage 2 of font/size dropdown menu.
	if (R.current?.menu) {
		const action = R.current;
		R.current = null;
		const label = (item) => G.squash((item.querySelector('.goog-menuitem-content span') || item.querySelector('.goog-menuitem-content') || item).textContent.replace('►', ''));
		const options = await G.waitFor(() => {
			const list = G.openMenuItems().filter((item) => action.menu === 'size' ? /^\d+$/.test(label(item)) : item.classList.contains('goog-option'));
			return list.length ? list : null;
		}, 4000);
		if (!options) G.fail('UI_CHANGED', `${action.prop} menu did not open`);
		const target = options.find((item) => label(item).toLowerCase() === action.value.toLowerCase());
		if (!target || G.disabled(target)) {
			G.editorTarget()?.focus();
			G.fail('FORMAT_UNAVAILABLE', `${action.prop} "${action.value}" is not in this presentation's ${action.prop} menu. Available: ${options.map(label).join(', ')}. Earlier formatting in this call: ${JSON.stringify(R.done.map(strip))}`);
		}
		action.applied = label(target);
		await G.steady(target);
		G.tag(target);
		R.done.push(action);
		return { stage: 'option', ...strip(action) };
	}
	// Stage 2 of line spacing dropdown.
	if (R.current?.spacingIndex !== undefined) {
		const action = R.current;
		R.current = null;
		const items = await G.waitFor(() => {
			const list = G.openMenuItems();
			return list.length >= 4 ? list : null;
		}, 4000);
		if (!items) G.fail('UI_CHANGED', 'line spacing menu did not open');
		const item = items[action.spacingIndex];
		if (!item || G.disabled(item)) G.fail('FORMAT_UNAVAILABLE', `line_spacing "${action.value}" is not available here`);
		action.applied = action.value;
		await G.steady(item);
		G.tag(item);
		R.done.push(action);
		return { stage: 'spacing', ...strip(action) };
	}
	// Stage 2 of alignment dropdown.
	if (R.current?.alignIcon) {
		const action = R.current;
		R.current = null;
		const cell = await G.waitFor(() => {
			const cells = [...document.querySelectorAll('.goog-menu .goog-palette-cell')].filter(G.shown);
			return cells.find((c) => c.querySelector(action.alignIcon)) || null;
		}, 4000);
		if (!cell) G.fail('UI_CHANGED', `alignment menu option for "${action.value}" did not open`);
		action.applied = action.value;
		await G.steady(cell);
		G.tag(cell);
		R.done.push(action);
		return { stage: 'align', ...strip(action) };
	}
	// Stage 2 of color palette.
	if (R.current?.color) {
		const action = R.current;
		R.current = null;
		const swatches = await G.waitFor(() => {
			const list = [...document.querySelectorAll('.docs-material-colorpalette-colorswatch')].filter(G.shown);
			return list.length ? list : null;
		}, 4000);
		if (!swatches) G.fail('UI_CHANGED', `color palette for ${action.prop} did not open`);
		const rgb = (text) => (text.match(/\d+/g) || []).slice(0, 3).map(Number);
		let target;
		if (action.color === 'none') {
			target = [...document.querySelectorAll('.colormenuitems-no-color')].find(G.shown);
			if (!target) G.fail('UI_CHANGED', `palette for ${action.prop} has no "none" entry`);
			action.applied = 'none';
		} else {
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
			action.exact = best === 0;
		}
		await G.steady(target);
		G.tag(target);
		R.done.push(action);
		return { stage: 'swatch', ...strip(action) };
	}

	await settle();
	await G.steady(document.querySelector('#docs-toolbar'));
	const action = R.queue.shift();
	if (!action) {
		G.inert();
		return { stage: 'idle' };
	}
	if (action.listStyle) {
		const bulletBtn = document.querySelector('#addBulletButton');
		const numBtn = document.querySelector('#addNumberedBulletButton');
		const bulletOn = bulletBtn?.getAttribute('aria-pressed') === 'true';
		const numOn = numBtn?.getAttribute('aria-pressed') === 'true';
		let targetBtn = null;
		let wantState = true;
		if (action.listStyle === 'bullet') {
			if (bulletOn) {
				R.done.push({ ...action, applied: 'bullet', changed: false, verified: true });
				G.inert();
				return { stage: 'noop', prop: 'list' };
			}
			targetBtn = bulletBtn;
		} else if (action.listStyle === 'numbered') {
			if (numOn) {
				R.done.push({ ...action, applied: 'numbered', changed: false, verified: true });
				G.inert();
				return { stage: 'noop', prop: 'list' };
			}
			targetBtn = numBtn;
		} else {
			if (!bulletOn && !numOn) {
				R.done.push({ ...action, applied: 'none', changed: false, verified: true });
				G.inert();
				return { stage: 'noop', prop: 'list' };
			}
			targetBtn = bulletOn ? bulletBtn : numBtn;
			wantState = false;
		}
		if (!G.shown(targetBtn) || targetBtn.classList.contains('goog-toolbar-button-disabled')) {
			G.fail('FORMAT_UNAVAILABLE', `list button is not available here; widen the window if the toolbar is collapsed`);
		}
		action.button = `#${targetBtn.id}`;
		action.toggle = true;
		action.want = wantState;
		action.applied = action.listStyle;
		action.changed = true;
		R.done.push(action);
		await G.steady(targetBtn);
		G.tag(targetBtn);
		return { stage: 'button', prop: 'list' };
	}

	const button = document.querySelector(action.button);
	if (!G.shown(button) || button.classList.contains('goog-toolbar-button-disabled') || button.classList.contains('goog-toolbar-menu-button-disabled')) {
		G.fail('FORMAT_UNAVAILABLE', `${action.prop} is not available here; if the toolbar is collapsed, widen the window. Earlier formatting in this call: ${JSON.stringify(R.done.map(strip))}`);
	}
	if (action.toggle) {
		const pressed = button.getAttribute('aria-pressed') === 'true';
		if (pressed === action.want) {
			R.done.push({ ...action, changed: false, verified: true });
			G.inert();
			return { stage: 'noop', prop: action.prop };
		}
		action.changed = true;
		R.done.push(action);
	} else if (action.color || action.menu || action.alignIcon || action.spacingIndex !== undefined) {
		R.current = action;
	} else {
		R.done.push(action);
	}
	await G.steady(button);
	G.tag(button);
	return { stage: 'button', prop: action.prop };
})()
