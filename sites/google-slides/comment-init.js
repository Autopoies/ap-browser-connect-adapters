(async () => {
	const G = window.__apbGslides;
	const on = "{{args.on}}";
	if (!on || /[\r\n]/.test(on) || on !== on.trim()) {
		G.fail('BAD_ARG', '--on must be a non-empty single line without surrounding whitespace');
	}
	const text = "{{args.text}}".trim();
	if (!text) G.fail('BAD_ARG', '--text must not be blank');
	if (/[\r\n]/.test(text)) G.fail('BAD_ARG', '--text must be a single line');
	window.__apbGslidesRun = {
		cmd: 'comment',
		find: on,
		text,
		requireMatch: true,
		requireUnique: true,
	};
	return { cmd: 'comment' };
})()
