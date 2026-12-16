(async () => {
	const G = window.__apbGslides;
	if (!G.onPage) G.fail('NOT_OPEN', 'the presentation is not open in the operated tab');
	const target = await G.resolveSlideSpec("{{args.slide}}");
	await G.goToSlide(target.slide_id);
	const items = G.liveElements(target.slide_id).map(({ el: _el, dom_id: _dom, ...rest }) => rest);
	return {
		...G.base(),
		slide_index: target.index,
		slide_id: target.slide_id,
		count: items.length,
		elements: items,
	};
})()
