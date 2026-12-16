(async () => {
	const G = window.__apbGslides;
	const text = "{{args.text}}".replace(/\r\n?/g, '\n');
	if (!text.trim()) G.fail('BAD_ARG', '--text must not be blank');
	window.__apbGslidesRun = {
		cmd: 'textbox',
		text,
		html: "{{args.html}}" === 'true',
		slideSpec: "{{args.slide}}".trim(),
		requireTextMode: true,
		successStatus: 'created',
	};
	return { cmd: 'textbox' };
})()
