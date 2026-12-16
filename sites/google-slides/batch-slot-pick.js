(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	R.current = null;
	const item = R.items.find((it) => it.status === 'pending');
	if (!item) {
		G.inert();
		return { skipped: 'done' };
	}
	const failItem = (code, message) => {
		item.status = 'failed';
		item.error = { code, message };
		R.current = null;
		G.inert();
		return { slot: item.slot, status: 'failed', error: item.error };
	};
	try {
		const slide = await G.resolveSlideSpec(item.slide || R.defaultSlide);
		await G.goToSlide(slide.slide_id);
		item.slide_index = slide.index;
		item.slide_id = slide.slide_id;
		const elements = G.liveElements(slide.slide_id);
		if (!elements.length) return failItem('ELEMENT_NOT_FOUND', `slide ${slide.index} (${slide.slide_id}) has no elements`);
		const spec = item.target;
		const lower = spec.toLowerCase();
		let el = elements.find((e) => e.element_id === spec || e.dom_id === spec);
		if (!el && lower === 'last') el = elements[elements.length - 1];
		if (!el && /^\d+$/.test(spec)) el = elements[Number(spec)];
		if (!el) el = elements.find((e) => (e.slot || '').toLowerCase() === lower);
		if (!el && lower === 'body') el = elements.find((e) => e.slot === 'subtitle') || elements[1];
		if (!el && lower === 'image') el = [...elements].reverse().find((e) => e.kind === 'image');
		if (!el && lower === 'table') el = [...elements].reverse().find((e) => e.kind === 'table');
		if (!el) {
			const available = elements.map((e) => `${e.index}:${e.slot || e.kind}(${e.element_id})`).join(', ');
			return failItem('ELEMENT_NOT_FOUND', `no element matching target "${spec}" on slide ${slide.index}. Available: ${available}`);
		}
		if (el.kind === 'image' || el.kind === 'table') {
			return failItem('UNSUPPORTED_TYPE', `target "${spec}" is a ${el.kind}; batch-update writes text into text shapes/placeholders (use set-cell for table cells)`);
		}
		item.element_id = el.element_id;
		item.element_kind = el.kind;
		item.was_empty = el.empty;
		const node = await G.selectSynthetic(el.el);
		if (!node) return failItem('ELEMENT_OCCLUDED', `element ${el.element_id} could not be selected on slide ${slide.index}`);
		item.status = 'active';
		R.current = item;
		return { slot: item.slot, status: 'active', element_id: item.element_id, slide_index: slide.index, slide_id: slide.slide_id };
	} catch (err) {
		const message = String(err?.message || err);
		const m = message.match(/google-slides \[([A-Z_]+)\]:\s*(.*)/);
		return failItem(m ? m[1] : 'ERROR', m ? m[2] : message);
	}
})()
