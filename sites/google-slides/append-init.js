(async () => {
	const G = window.__apbGslides;
	const raw = "{{args.text}}".replace(/\r\n?/g, '\n');
	if (!raw.trim()) G.fail('BAD_ARG', '--text must not be blank');
	const html = "{{args.html}}" === 'true';
	const inline = "{{args.inline}}" === 'true';
	const targetSpec = ("{{args.target}}".trim() || 'body');
	window.__apbGslidesRun = {
		cmd: 'append',
		rawText: raw,
		text: raw,
		html,
		inline,
		targetSpec,
		slideSpec: "{{args.slide}}".trim(),
		successStatus: 'appended',
	};
	return { cmd: 'append', target: targetSpec };
})()
