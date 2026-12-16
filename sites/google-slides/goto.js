(async () => {
	const G = window.__apbGslides;
	if (sessionStorage.getItem('__apbGslidesFresh')) {
		sessionStorage.removeItem('__apbGslidesFresh');
		await G.sleep(1500);
	}
	const spec = "{{args.slide}}".trim();
	if (!spec) G.fail('BAD_ARG', '--slide must not be empty');
	const target = await G.resolveSlideSpec(spec);
	await G.goToSlide(target.slide_id);
	const base = G.base();
	return {
		...base,
		status: 'ok',
		slide_index: target.index,
		slide_id: target.slide_id,
		slide_count: target.total,
		slide_url: `${base.url}#slide=id.${target.slide_id}`,
	};
})()
