(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const slide = await G.resolveSlideSpec(R.slideSpec);
	await G.goToSlide(slide.slide_id);
	R.slide_index = slide.index;
	R.slide_id = slide.slide_id;
	const item = G.resolveElement(slide.slide_id, R.targetSpec, slide.index);
	R.element_id = item.element_id;
	R.element_kind = item.kind;
	R.element_empty = item.empty;
	R.elementEl = item.el;
	let hit = G.clickableTarget(item.el);
	if (hit) {
		R.syntheticSelect = false;
	} else {
		// Fully/partially covered elements: synthetic mouse events dispatched on
		// the element's own SVG node still select it (see lib.js selectSynthetic).
		if (item.kind === 'table') {
			G.fail('ELEMENT_OCCLUDED', `table ${item.element_id} is covered by another overlapping shape on slide ${slide.index}`);
		}
		hit = await G.selectSynthetic(item.el);
		if (!hit) G.fail('ELEMENT_OCCLUDED', `element ${item.element_id} is covered by another overlapping shape on slide ${slide.index} and could not be selected`);
		R.syntheticSelect = true;
	}
	R.hitEl = hit;
	R.beforeRect = item.rect;
	R.save = G.watchSave();
	await G.steady(hit);
	if (R.syntheticSelect) G.inert();
	else G.tag(hit);
	return { element_id: item.element_id, kind: item.kind, synthetic: !!R.syntheticSelect };
})()
