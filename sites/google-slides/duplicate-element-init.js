(async () => {
	const G = window.__apbGslides;
	const targetSpec = "{{args.target}}".trim();
	if (!targetSpec) G.fail('BAD_ARG', '--target must not be empty');
	window.__apbGslidesRun = {
		cmd: 'duplicate-element',
		targetSpec,
		slideSpec: "{{args.slide}}".trim(),
	};
	return { cmd: 'duplicate-element', target: targetSpec };
})()
