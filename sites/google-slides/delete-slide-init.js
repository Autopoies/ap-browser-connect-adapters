(async () => {
	window.__apbGslidesRun = {
		cmd: 'delete-slide',
		op: 'delete',
		slideSpec: "{{args.slide}}".trim(),
	};
	return { cmd: 'delete-slide' };
})()
