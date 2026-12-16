(async () => {
	const G = window.__apbGslides;
	const raw = "{{args.kind}}".trim().toLowerCase();
	if (!raw) G.fail('BAD_ARG', '--kind must not be empty');
	// Map friendly aliases to { cat: 0=Shapes, 1=Arrows, 2=Callouts, 3=Equation, idx?, label? }.
	const SHAPES = {
		rectangle: { cat: 0, idx: 0, label: 'Rectangle' },
		rect: { cat: 0, idx: 0, label: 'Rectangle' },
		'rounded-rectangle': { cat: 0, idx: 1, label: 'Rounded Rectangle' },
		'rounded-rect': { cat: 0, idx: 1, label: 'Rounded Rectangle' },
		oval: { cat: 0, idx: 12, label: 'Oval' },
		circle: { cat: 0, idx: 12, label: 'Oval' },
		triangle: { cat: 0, idx: 13, label: 'Triangle' },
		'right-triangle': { cat: 0, idx: 14, label: 'Right Triangle' },
		parallelogram: { cat: 0, idx: 15, label: 'Parallelogram' },
		trapezoid: { cat: 0, label: 'Trapezoid' },
		diamond: { cat: 0, label: 'Diamond' },
		pentagon: { cat: 0, label: 'Pentagon' },
		hexagon: { cat: 0, label: 'Hexagon' },
		octagon: { cat: 0, label: 'Octagon' },
		heart: { cat: 0, label: 'Heart' },
		cloud: { cat: 0, label: 'Cloud' },
		cube: { cat: 0, label: 'Cube' },
		cylinder: { cat: 0, label: 'Can' },
		'arrow-right': { cat: 1, idx: 0, label: 'Right Arrow' },
		'arrow-left': { cat: 1, idx: 1, label: 'Left Arrow' },
		'arrow-up': { cat: 1, idx: 2, label: 'Up Arrow' },
		'arrow-down': { cat: 1, idx: 3, label: 'Down Arrow' },
		'arrow-left-right': { cat: 1, idx: 4, label: 'Left-Right Arrow' },
		'arrow-up-down': { cat: 1, idx: 5, label: 'Up-Down Arrow' },
		'arrow-quad': { cat: 1, idx: 6, label: 'Quad Arrow' },
		'arrow-bent': { cat: 1, idx: 8, label: 'Bent Arrow' },
		'callout-rect': { cat: 2, label: 'Rectangular Callout' },
		'callout-rounded': { cat: 2, label: 'Rounded Rectangular Callout' },
		'callout-oval': { cat: 2, label: 'Oval Callout' },
		'callout-cloud': { cat: 2, label: 'Cloud Callout' },
		star: { cat: 2, label: '5-Point Star' },
		'star-4': { cat: 2, label: '4-Point Star' },
		'star-5': { cat: 2, label: '5-Point Star' },
		'star-6': { cat: 2, label: '6-Point Star' },
	};
	const spec = SHAPES[raw] || { cat: raw.startsWith('arrow') ? 1 : raw.startsWith('callout') ? 2 : 0, label: raw };
	window.__apbGslidesRun = {
		cmd: 'shape',
		kind: raw,
		spec,
		text: "{{args.text}}".replace(/\r\n?/g, '\n'),
		slideSpec: "{{args.slide}}".trim(),
	};
	return { cmd: 'shape', kind: raw, cat: spec.cat };
})()
