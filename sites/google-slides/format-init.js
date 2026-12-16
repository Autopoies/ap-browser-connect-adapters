(async () => {
	const G = window.__apbGslides;
	const on = "{{args.on}}";
	if (!on || /[\r\n]/.test(on) || on !== on.trim()) {
		G.fail('BAD_ARG', '--on must be a non-empty single line without surrounding whitespace');
	}
	const queue = [];
	if ("{{args.clear}}" === 'true') queue.push({ prop: 'clear', button: '#clearFormattingButton' });
	const font = "{{args.font}}".trim();
	if (font) queue.push({ prop: 'font', button: '#docs-font-family', menu: 'font', value: font });
	const size = "{{args.size}}".trim();
	if (size) {
		if (!/^\d{1,2}$/.test(size)) G.fail('BAD_ARG', '--size must be a whole number from the size menu (6 7 8 9 10 11 12 14 18 24 30 36 48 60 72 96)');
		queue.push({ prop: 'size', button: '#fontSizeSelect', menu: 'size', value: size });
	}
	const toggle = (prop, button, raw) => {
		const value = raw.trim().toLowerCase();
		if (!value) return;
		if (!['true', 'false'].includes(value)) G.fail('BAD_ARG', `--${prop} must be true or false`);
		queue.push({ prop, button, toggle: true, want: value === 'true' });
	};
	toggle('bold', '#boldButton', "{{args.bold}}");
	toggle('italic', '#italicButton', "{{args.italic}}");
	toggle('underline', '#underlineButton', "{{args.underline}}");
	const color = (prop, button, raw, allowNone) => {
		const value = raw.trim().toLowerCase();
		if (!value) return;
		if (value === 'none') {
			if (!allowNone) G.fail('BAD_ARG', `--${prop} does not support "none"; pass a 6-digit hex color such as #cc0000`);
			queue.push({ prop, button, color: 'none' });
			return;
		}
		if (!/^#?[0-9a-f]{6}$/.test(value)) G.fail('BAD_ARG', `--${prop} must be a 6-digit hex color such as #fff2cc${allowNone ? ', or none' : ''}`);
		queue.push({ prop, button, color: value.replace('#', '') });
	};
	color('text_color', '#textColorButton', "{{args.text_color}}", false);
	color('highlight', '#bgColorButton', "{{args.highlight}}", true);
	const align = "{{args.align}}".trim().toLowerCase();
	if (align) {
		const ALIGNS = { left: '.docs-icon-align-left-20', center: '.docs-icon-align-center-20', right: '.docs-icon-align-right-20', justify: '.docs-icon-align-justify-20' };
		if (!ALIGNS[align]) G.fail('BAD_ARG', '--align must be one of: left, center, right, justify');
		queue.push({ prop: 'align', button: '#alignButton', alignIcon: ALIGNS[align], value: align });
	}
	const valign = "{{args.valign}}".trim().toLowerCase();
	if (valign) {
		const VALIGNS = { top: '.docs-icon-valign-top-20', middle: '.docs-icon-valign-middle-20', bottom: '.docs-icon-valign-bottom-20' };
		if (!VALIGNS[valign]) G.fail('BAD_ARG', '--valign must be one of: top, middle, bottom');
		queue.push({ prop: 'valign', button: '#alignButton', alignIcon: VALIGNS[valign], value: valign });
	}
	const list = "{{args.list}}".trim().toLowerCase();
	if (list) {
		if (!['bullet', 'numbered', 'none'].includes(list)) G.fail('BAD_ARG', '--list must be one of: bullet, numbered, none');
		queue.push({ prop: 'list', listStyle: list });
	}
	const spacing = "{{args.line_spacing}}".trim().toLowerCase();
	if (spacing) {
		const SPACINGS = { '1': 0, '1.0': 0, single: 0, '1.15': 1, '1.5': 2, '2': 3, '2.0': 3, double: 3 };
		if (SPACINGS[spacing] === undefined) G.fail('BAD_ARG', '--line_spacing must be one of: single (1), 1.15, 1.5, double (2)');
		queue.push({ prop: 'line_spacing', button: '#lineSpacingMenuButton', spacingIndex: SPACINGS[spacing], value: spacing });
	}
	if (!queue.length) {
		G.fail('BAD_ARG', 'nothing to format: pass at least one of --font --size --bold --italic --underline --text_color --highlight --align --valign --list --line_spacing --clear');
	}
	window.__apbGslidesRun = {
		cmd: 'format',
		find: on,
		queue,
		done: [],
		requireMatch: true,
		requireUnique: true,
		requireTextMode: true,
	};
	return { cmd: 'format', actions: queue.length };
})()
