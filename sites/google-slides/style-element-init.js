(async () => {
	const G = window.__apbGslides;
	const targetSpec = "{{args.target}}".trim();
	if (!targetSpec) G.fail('BAD_ARG', '--target must not be empty');
	const queue = [];
	const parseColor = (prop, button, raw) => {
		const v = raw.trim().toLowerCase();
		if (!v) return;
		if (v === 'transparent' || v === 'none') {
			queue.push({ prop, button, color: 'none' });
			return;
		}
		if (!/^#?[0-9a-f]{6}$/.test(v)) G.fail('BAD_ARG', `--${prop} must be a 6-digit hex color such as #1a73e8, or transparent`);
		queue.push({ prop, button, color: v.replace('#', '') });
	};
	parseColor('fill', '#fillColorMenuButton', "{{args.fill}}");
	parseColor('border_color', '#lineColorMenuButton', "{{args.border_color}}");
	const bw = "{{args.border_weight}}".trim().toLowerCase().replace(/px$/, '');
	if (bw) {
		const WEIGHTS = { '1': 0, '2': 1, '3': 2, '4': 3, '8': 4, '12': 5, '16': 6, '24': 7 };
		if (WEIGHTS[bw] === undefined) G.fail('BAD_ARG', '--border_weight must be one of: 1, 2, 3, 4, 8, 12, 16, 24');
		queue.push({ prop: 'border_weight', button: '#lineWidthMenuButton', menuIndex: WEIGHTS[bw], value: `${bw}px` });
	}
	const bd = "{{args.border_dash}}".trim().toLowerCase();
	if (bd) {
		const DASHES = { solid: 0, dot: 1, dotted: 1, dash: 2, dashed: 2, 'dash-dot': 3, 'long-dash': 4, 'long-dash-dot': 5 };
		if (DASHES[bd] === undefined) G.fail('BAD_ARG', '--border_dash must be one of: solid, dot, dash, dash-dot, long-dash, long-dash-dot');
		queue.push({ prop: 'border_dash', button: '#lineDashingMenuButton', menuIndex: DASHES[bd], value: bd });
	}
	if (!queue.length) G.fail('BAD_ARG', 'nothing to style: pass at least one of --fill --border_color --border_weight --border_dash');
	window.__apbGslidesRun = {
		cmd: 'style-element',
		targetSpec,
		slideSpec: "{{args.slide}}".trim(),
		queue,
		done: [],
	};
	return { cmd: 'style-element', actions: queue.length };
})()
