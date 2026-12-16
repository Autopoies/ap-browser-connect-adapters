(async () => {
	const G = window.__apbGslides;
	const file = "{{args.file}}".trim();
	if (!file) G.fail('BAD_ARG', '--file must be a local path to a .pptx or .ppt file');
	const pagesRaw = "{{args.pages}}".trim();
	const pages = [];
	if (pagesRaw) {
		for (const part of pagesRaw.split(',').map((s) => s.trim()).filter(Boolean)) {
			const m = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
			if (!m) G.fail('BAD_ARG', `--pages must be comma-separated 1-based slide numbers or ranges (e.g. "1,3-5"); got "${part}"`);
			const from = Number(m[1]);
			const to = Number(m[2] || m[1]);
			if (from < 1 || to < from) G.fail('BAD_ARG', `invalid --pages range "${part}"`);
			pages.push({ from, to });
		}
	}
	const afterSpec = "{{args.after}}".trim();
	const keepTheme = "{{args.keep_theme}}" !== 'false';
	window.__apbGslidesRun = {
		cmd: 'import-slides',
		file,
		pagesSpec: pages,
		pagesRaw: pagesRaw || 'all',
		afterSpec,
		keepTheme,
	};
	return { cmd: 'import-slides', pages: pagesRaw || 'all', after: afterSpec || 'current', keep_theme: keepTheme };
})()
