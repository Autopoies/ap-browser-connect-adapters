(async () => {
	const G = window.__apbGslides;
	const next = "{{args.text}}".trim();
	if (!next) G.fail('BAD_ARG', '--text must not be empty');
	if (/[\r\n]/.test(next)) G.fail('BAD_ARG', '--text must be a single line');
	const input = document.querySelector('.docs-title-input');
	if (!G.shown(input)) G.fail('UI_CHANGED', 'title input (.docs-title-input) is not visible');
	const prev = input.value || '';
	G.tag(input, 'data-apb-gslides-title');
	window.__apbGslidesRun = {
		cmd: 'title',
		want: next,
		previous_title: prev,
		save: G.watchSave(),
	};
	return { cmd: 'title', previous_title: prev };
})()
