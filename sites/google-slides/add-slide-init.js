(async () => {
	const G = window.__apbGslides;
	const LAYOUTS = {
		title: 0, 'title-slide': 0,
		section: 1, 'section-header': 1,
		'title-body': 2, body: 2, 'title-and-body': 2,
		'two-columns': 3, 'two-col': 3, 'title-and-two-columns': 3,
		'title-only': 4,
		'one-column': 5, 'one-column-text': 5,
		'main-point': 6,
		'section-description': 7, 'section-title-and-description': 7,
		caption: 8,
		'big-number': 9,
		blank: 10,
	};
	const rawLayout = "{{args.layout}}".trim().toLowerCase();
	if (rawLayout && LAYOUTS[rawLayout] === undefined) {
		G.fail('BAD_ARG', `--layout "${rawLayout}" is unknown. Supported: title, section, title-body, two-columns, title-only, one-column, main-point, section-description, caption, big-number, blank`);
	}
	window.__apbGslidesRun = {
		cmd: 'add-slide',
		afterSpec: "{{args.after}}".trim(),
		layout: rawLayout,
		layoutIndex: rawLayout ? LAYOUTS[rawLayout] : -1,
	};
	return { cmd: 'add-slide', layout: rawLayout };
})()
