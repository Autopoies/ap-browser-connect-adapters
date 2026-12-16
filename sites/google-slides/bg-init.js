(async () => {
	const G = window.__apbGslides;
	const raw = "{{args.color}}".trim().toLowerCase();
	if (raw !== 'reset' && !/^#?[0-9a-f]{6}$/.test(raw)) {
		G.fail('BAD_ARG', '--color must be a 6-digit hex color such as #1a73e8, or "reset"');
	}
	window.__apbGslidesRun = {
		cmd: 'background',
		reset: raw === 'reset',
		color: raw === 'reset' ? 'reset' : raw.replace('#', ''),
		applyAll: "{{args.apply_all}}" === 'true',
		slideSpec: "{{args.slide}}".trim(),
	};
	return { cmd: 'background', color: raw };
})()
