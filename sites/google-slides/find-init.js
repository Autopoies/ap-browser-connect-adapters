(async () => {
	const G = window.__apbGslides;
	const regex = "{{args.regex}}" === 'true';
	const text = "{{args.text}}";
	if (!text) G.fail('BAD_ARG', '--text must not be empty');
	if (/[\r\n]/.test(text)) {
		G.fail('BAD_ARG', '--text must not contain raw newlines (pass --regex true with \\n escape to match across paragraphs)');
	}
	if (!regex && !text.trim()) {
		G.fail('BAD_ARG', '--text must not be blank (pass --regex true to match whitespace)');
	}
	window.__apbGslidesRun = { cmd: 'find', regex, find: text };
	return { cmd: 'find' };
})()
