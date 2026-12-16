(async () => {
	window.__apbGslidesRun = {
		cmd: 'skip-slide',
		op: 'skip',
		wantSkip: "{{args.skip}}" !== 'false',
		slideSpec: "{{args.slide}}".trim(),
	};
	return { cmd: 'skip-slide', wantSkip: "{{args.skip}}" !== 'false' };
})()
