(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const listNow = () => [...document.querySelectorAll('.appsElementsCollapsibleListItem')];
	const sections = await G.waitFor(() => {
		const list = listNow();
		return list.length >= 8 && G.shown(list[3]) ? list : null;
	}, 5000);
	if (!sections) G.fail('UI_CHANGED', 'Format options sidebar did not open');
	const sectionAt = (i) => listNow()[i] || null;
	const visibleNumbers = (sec) => {
		if (!sec) return null;
		const nums = [...sec.querySelectorAll('input[type="number"]')];
		return nums.length && nums.some(G.shown) ? nums : null;
	};
	// Expand a collapsible section and WAIT for its numeric inputs to actually
	// become visible. Hidden (--silent) tabs pause rAF, so the expand animation
	// never completes and a fixed sleep raced with the click; re-query section
	// nodes because Slides can re-render the sidebar list.
	const expand = async (index) => {
		const first = sectionAt(index);
		if (!first) G.fail('UI_CHANGED', `Format options sidebar has no section [${index}]`);
		const btn = first.querySelector('.appsElementsCollapsibleListSummaryButtonRoot');
		if (btn && btn.getAttribute('aria-expanded') !== 'true') {
			btn.click();
		}
		const ready = await G.waitFor(() => visibleNumbers(sectionAt(index)), 4000, 100);
		if (!ready) G.fail('UI_CHANGED', `Format options section [${index}] did not expand (numeric inputs are not visible)`);
		return { section: sectionAt(index), nums: ready };
	};
	const setNumber = async (input, value, label) => {
		if (!input || !G.shown(input)) G.fail('UI_CHANGED', `expected Format options numeric input${label ? ` (${label})` : ''} is not visible`);
		input.focus();
		input.select();
		document.execCommand('insertText', false, value);
		input.dispatchEvent(new Event('input', { bubbles: true }));
		input.dispatchEvent(new Event('change', { bubbles: true }));
		input.blur();
		await G.sleep(220);
	};
	const applied = [];
	const needSR = [R.width, R.height, R.scaleX, R.scaleY, R.rotate].some((v) => v !== null) || R.flip || R.lockAspect !== null;
	if (needSR) {
		let sr = sectionAt(3);
		await expand(3);
		sr = sectionAt(3);
		let nums = [...sr.querySelectorAll('input[type="number"]')];
		const checks = [...sr.querySelectorAll('input[type="checkbox"]')];
		const btns = [...sr.querySelectorAll('button')].filter((b) =>
			!b.classList.contains('appsElementsCollapsibleListSummaryButtonRoot') &&
			!/Increment|Decrement/i.test(b.getAttribute('aria-label') || ''));
		if (R.lockAspect !== null && checks[0]) {
			if (checks[0].checked !== R.lockAspect) {
				checks[0].click();
				await G.sleep(150);
			}
			applied.push({ prop: 'lock_aspect', value: R.lockAspect });
		}
		if (R.width !== null) {
			await setNumber(nums[0], R.width, 'width');
			applied.push({ prop: 'width', value: Number(nums[0].value) });
		}
		if (R.height !== null) {
			await setNumber(nums[1], R.height, 'height');
			applied.push({ prop: 'height', value: Number(nums[1].value) });
		}
		if (R.scaleX !== null) {
			await setNumber(nums[2], R.scaleX, 'scale_x');
			applied.push({ prop: 'scale_x', value: Number(nums[2].value) });
		}
		if (R.scaleY !== null) {
			await setNumber(nums[3], R.scaleY, 'scale_y');
			applied.push({ prop: 'scale_y', value: Number(nums[3].value) });
		}
		if (R.rotate !== null) {
			await setNumber(nums[4], R.rotate, 'rotate');
			applied.push({ prop: 'rotate', value: Number(nums[4].value) });
		}
		if (R.flip) {
			// Order: 0 = Rotate 90°, 1 = Flip horizontally, 2 = Flip vertically.
			const flipBtn = R.flip === 'horizontal' ? btns[1] : btns[2];
			if (!flipBtn) G.fail('UI_CHANGED', `Format options has no "${R.flip}" flip button`);
			flipBtn.click();
			await G.sleep(220);
			applied.push({ prop: 'flip', value: R.flip });
		}
	}
	// Apply Position AFTER size/rotation so final top-left (x, y) is exact.
	if (R.x !== null || R.y !== null) {
		await expand(4);
		const pos = sectionAt(4);
		const nums = [...pos.querySelectorAll('input[type="number"]')];
		if (R.x !== null) {
			await setNumber(nums[0], R.x, 'x');
			applied.push({ prop: 'x', value: Number(nums[0].value) });
		}
		if (R.y !== null) {
			await setNumber(nums[1], R.y, 'y');
			applied.push({ prop: 'y', value: Number(nums[1].value) });
		}
	}
	if (R.opacity !== null) {
		const adj = sectionAt(7);
		if (!G.shown(adj)) G.fail('FORMAT_UNAVAILABLE', '--opacity is only available for image elements');
		await expand(7);
		const adjPos = sectionAt(7);
		const nums = [...adjPos.querySelectorAll('input[type="number"]')];
		await setNumber(nums[0], R.opacity, 'opacity');
		applied.push({ prop: 'opacity', value: Number(nums[0].value) });
	}
	await G.sleep(300);
	const srNums = [...(sectionAt(3)?.querySelectorAll('input[type="number"]') || [])];
	const posNums = [...(sectionAt(4)?.querySelectorAll('input[type="number"]') || [])];
	R.applied = applied;
	R.finalMetrics = {
		x_in: Number(posNums[0]?.value),
		y_in: Number(posNums[1]?.value),
		w_in: Number(srNums[0]?.value),
		h_in: Number(srNums[1]?.value),
		angle: Number(srNums[4]?.value || 0),
	};
	// Close Format options sidebar again unless it was already open.
	if (!R.sidebarWasOpen) {
		const closeBtn = document.querySelector('.docs-sidebar-gm-close-button');
		if (G.shown(closeBtn)) {
			await G.steady(closeBtn);
			G.tag(closeBtn);
			return { applied: applied.length, closing: true };
		}
	}
	G.inert();
	return { applied: applied.length, closing: false };
})()
