(async () => {
	const G = window.__apbGslides;
	const targetSpec = "{{args.target}}".trim();
	if (!targetSpec) G.fail('BAD_ARG', '--target must not be empty');
	const order = "{{args.order}}".trim().toLowerCase();
	const center = "{{args.center}}".trim().toLowerCase();
	const rotate = "{{args.rotate}}".trim().toLowerCase();
	const chosen = [order && 'order', center && 'center', rotate && 'rotate'].filter(Boolean);
	if (chosen.length !== 1) G.fail('BAD_ARG', 'pass exactly one of --order, --center, or --rotate');
	let subIcon = '';
	let subIdx = -1;
	let value = '';
	if (order) {
		const ORDERS = { front: 0, 'bring-to-front': 0, forward: 1, 'bring-forward': 1, backward: 2, 'send-backward': 2, back: 3, 'send-to-back': 3 };
		if (ORDERS[order] === undefined) G.fail('BAD_ARG', '--order must be one of: front, forward, backward, back');
		subIcon = '.docs-icon-editors-ia-flip-to-front';
		subIdx = ORDERS[order];
		value = order;
	} else if (center) {
		const CENTERS = { horizontal: 0, horizontally: 0, h: 0, vertical: 1, vertically: 1, v: 1 };
		if (CENTERS[center] === undefined) G.fail('BAD_ARG', '--center must be horizontal or vertical');
		subIcon = '.docs-icon-editors-ia-focus-center';
		subIdx = CENTERS[center];
		value = CENTERS[center] === 0 ? 'horizontal' : 'vertical';
	} else if (rotate) {
		const ROTS = { cw90: 0, cw: 0, '90': 0, ccw90: 1, ccw: 1, '-90': 1, 'flip-h': 2, horizontal: 2, 'flip-v': 3, vertical: 3 };
		if (ROTS[rotate] === undefined) G.fail('BAD_ARG', '--rotate must be one of: cw90, ccw90, flip-h, flip-v');
		subIcon = '.docs-icon-editors-ia-rotate-right-clockwise';
		subIdx = ROTS[rotate];
		value = rotate;
	}
	window.__apbGslidesRun = {
		cmd: 'arrange',
		targetSpec,
		slideSpec: "{{args.slide}}".trim(),
		action: chosen[0],
		value,
		subIcon,
		subIdx,
	};
	return { cmd: 'arrange', action: chosen[0], value };
})()
