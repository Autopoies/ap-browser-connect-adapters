(async () => {
	const G = window.__apbGslides;
	const setText = "{{args.set}}".replace(/\r\n?/g, '\n');
	const appendText = "{{args.append}}".replace(/\r\n?/g, '\n');
	const clear = "{{args.clear}}" === 'true';
	const actions = [Boolean(setText), Boolean(appendText), clear].filter(Boolean).length;
	if (actions > 1) G.fail('BAD_ARG', 'pass at most one of --set, --append, or --clear');
	const action = clear ? 'clear' : setText ? 'set' : appendText ? 'append' : 'read';
	window.__apbGslidesRun = {
		cmd: 'notes',
		action,
		slideSpec: "{{args.slide}}".trim(),
		setText,
		appendText,
		skipSelectAll: action === 'read',
	};
	return { cmd: 'notes', action };
})()
