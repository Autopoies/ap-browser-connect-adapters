(async () => {
	const G = window.__apbGslides;
	const after = "{{args.after}}";
	if (!after || /[\r\n]/.test(after) || after !== after.trim()) {
		G.fail('BAD_ARG', '--after must be a non-empty single line without surrounding whitespace');
	}
	const rawText = "{{args.text}}".replace(/\r\n?/g, '\n');
	if (!rawText.trim()) G.fail('BAD_ARG', '--text must not be blank');
	const hasNewline = rawText.includes('\n');
	// Single-line inserts use plain Find & Replace (fast, zero escaping issues).
	// Multi-line inserts use regex mode only if we rewrite the find/replace values,
	// so keep single-line exact in insert and guide multi-line/HTML to append/set-text.
	if (hasNewline) {
		G.fail('BAD_ARG', '--text in `insert` must be a single line; use `append` or `set-text` for multi-paragraph or rich HTML content');
	}
	window.__apbGslidesRun = {
		cmd: 'insert',
		regex: false,
		find: after,
		text: rawText,
		with: `${after}${rawText}`,
		requireMatch: true,
		requireUnique: true,
	};
	return { cmd: 'insert' };
})()
