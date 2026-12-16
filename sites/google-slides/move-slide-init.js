(async () => {
	const G = window.__apbGslides;
	const raw = "{{args.to}}".trim().toLowerCase();
	const ALIAS = { up: 'up', down: 'down', start: 'start', beginning: 'start', first: 'start', top: 'start', end: 'end', last: 'end', bottom: 'end' };
	const dir = ALIAS[raw];
	if (!dir) G.fail('BAD_ARG', '--to must be one of: up, down, start, end');
	window.__apbGslidesRun = {
		cmd: 'move-slide',
		op: 'move',
		dir,
		slideSpec: "{{args.slide}}".trim(),
	};
	return { cmd: 'move-slide', dir };
})()
