(async () => {
	const G = window.__apbGslides;
	const name = "{{args.name}}".trim();
	if (!name) G.fail('BAD_ARG', '--name must not be empty (pass a theme name or "list")');
	window.__apbGslidesRun = {
		cmd: 'theme',
		want: name,
		listOnly: name.toLowerCase() === 'list',
	};
	return { cmd: 'theme', want: name };
})()
