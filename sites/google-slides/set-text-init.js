(async () => {
	const G = window.__apbGslides;
	const text = "{{args.text}}".replace(/\r\n?/g, '\n');
	if (!text.trim()) G.fail('BAD_ARG', '--text must not be blank');
	const targetSpec = ("{{args.target}}".trim() || 'title');
	const slideSpec = "{{args.slide}}".trim();
	const html = "{{args.html}}" === 'true';
	window.__apbGslidesRun = {
		cmd: 'set-text',
		text,
		html,
		targetSpec,
		slideSpec,
		successStatus: 'updated',
	};
	return { cmd: 'set-text', target: targetSpec };
})()
