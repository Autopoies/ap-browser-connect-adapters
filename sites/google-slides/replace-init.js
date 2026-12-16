(async () => {
	const G = window.__apbGslides;
	const regex = "{{args.regex}}" === 'true';
	const find = "{{args.find}}";
	if (!find) G.fail('BAD_ARG', '--find must not be empty');
	if (/[\r\n]/.test(find)) {
		G.fail('BAD_ARG', '--find must not contain raw newlines (pass --regex true with \\n escape to match across paragraphs)');
	}
	if (!regex && !find.trim()) {
		G.fail('BAD_ARG', '--find must not be blank (pass --regex true to match whitespace)');
	}
	const replacement = "{{args.with}}";
	const remove = "{{args.delete}}" === 'true';
	if (remove && replacement) G.fail('BAD_ARG', 'pass either --with or --delete, not both');
	if (!remove && !replacement) G.fail('BAD_ARG', '--with is required (use --delete true to remove the match)');
	if (/[\r\n]/.test(replacement)) {
		G.fail('BAD_ARG', regex ? '--with must not contain raw newlines (use \\n escape in --regex mode)' : '--with must be a single line; use insert or set-text for multi-paragraph text or pass --regex true with \\n');
	}
	window.__apbGslidesRun = {
		cmd: 'replace',
		regex,
		find,
		with: replacement,
		all: "{{args.all}}" === 'true',
		requireMatch: true,
		requireUnique: "{{args.all}}" !== 'true',
	};
	return { cmd: 'replace' };
})()
