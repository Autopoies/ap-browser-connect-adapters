(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const slide = await G.resolveSlideSpec(R.slideSpec);
	await G.goToSlide(slide.slide_id);
	R.slide_index = slide.index;
	R.slide_id = slide.slide_id;
	const elements = G.liveElements(slide.slide_id);
	if (!elements.length) {
		G.fail('ELEMENT_NOT_FOUND', `slide ${slide.index} (${slide.slide_id}) has no text shapes; use \`textbox\` or apply a layout first`);
	}
	const spec = R.targetSpec;
	const lower = spec.toLowerCase();
	let item = elements.find((e) => e.element_id === spec || e.dom_id === spec);
	if (!item && /^\d+$/.test(spec)) item = elements[Number(spec)];
	if (!item) item = elements.find((e) => (e.slot || '').toLowerCase() === lower);
	if (!item && lower === 'body') item = elements.find((e) => e.slot === 'subtitle') || elements[1];
	if (!item) {
		const available = elements.map((e) => `${e.index}:${e.slot || e.kind}(${e.element_id})`).join(', ');
		G.fail('ELEMENT_NOT_FOUND', `no element matching --target "${spec}" on slide ${slide.index}. Available: ${available}`);
	}
	let hit = G.clickableTarget(item.el);
	R.syntheticSelect = false;
	if (!hit) {
		if (item.kind === 'table') {
			G.fail('ELEMENT_OCCLUDED', `table ${item.element_id} is covered by another overlapping shape on slide ${slide.index}`);
		}
		hit = await G.selectSynthetic(item.el);
		if (!hit) {
			G.fail('ELEMENT_OCCLUDED', `element ${item.element_id} (${item.slot || item.index}) is covered by another overlapping shape on slide ${slide.index} and could not be selected`);
		}
		R.syntheticSelect = true;
	}
	R.element_id = item.element_id;
	R.element_slot = item.slot || String(item.index);
	R.elementEl = item.el;
	R.hitEl = hit;
	R.wasEmpty = item.empty;
	R.skipSelectAll = false;
	await G.steady(hit);
	if (R.syntheticSelect) G.inert();
	else G.tag(hit);
	return { slide_index: slide.index, slide_id: slide.slide_id, element_id: item.element_id, empty: item.empty, synthetic: R.syntheticSelect };
})()
