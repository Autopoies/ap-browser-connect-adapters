(async () => {
	const G = window.__apbGslides;
	const raw = "{{args.effect}}".trim().toLowerCase();
	const EFFECTS = {
		none: 0,
		dissolve: 1,
		fade: 2,
		'slide-right': 3, 'slide-from-right': 3,
		'slide-left': 4, 'slide-from-left': 4,
		flip: 5,
		cube: 6,
		gallery: 7,
	};
	if (EFFECTS[raw] === undefined) {
		G.fail('BAD_ARG', '--effect must be one of: none, dissolve, fade, slide-right, slide-left, flip, cube, gallery');
	}
	window.__apbGslidesRun = {
		cmd: 'transition',
		effect: raw,
		effectIndex: EFFECTS[raw],
		applyAll: "{{args.apply_all}}" === 'true',
		slideSpec: "{{args.slide}}".trim(),
	};
	return { cmd: 'transition', effect: raw };
})()
