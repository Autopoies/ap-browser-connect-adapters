(async () => {
	window.__apbGslidesRun = {
		cmd: 'duplicate-slide',
		op: 'duplicate',
		slideSpec: "{{args.slide}}".trim(),
	};
	return { cmd: 'duplicate-slide' };
})()
