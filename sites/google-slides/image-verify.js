(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const created = await G.waitFor(() => {
		const now = G.liveElements(R.slide_id);
		return now.find((e) => !R.beforeIds.includes(e.element_id)) || null;
	}, 15000, 200);
	const saved = created ? !!(await G.waitFor(() => G.saved(), 10000, 250)) : G.saved();
	await G.sleep(400);
	const el = created ? G.liveElements(R.slide_id).find((e) => e.element_id === created.element_id) : null;
	const imgNode = el?.el?.querySelector('image');
	const imgHref = imgNode ? (imgNode.getAttribute('xlink:href') || imgNode.getAttribute('href') || '') : '';
	const broken = Boolean(imgHref && /warning\.png/i.test(imgHref));
	const ok = Boolean(el && !broken);
	return {
		...G.base(),
		status: broken ? 'failed' : ok ? 'created' : 'unverified',
		verified: ok,
		slide_index: R.slide_index,
		slide_id: R.slide_id,
		element_id: el?.element_id || '',
		...(R.imageUrl ? { image_url: R.imageUrl } : {}),
		...(R.fileName ? { name: R.fileName } : {}),
		rect: el?.rect || null,
		x_in: el?.x_in ?? null,
		y_in: el?.y_in ?? null,
		w_in: el?.w_in ?? null,
		h_in: el?.h_in ?? null,
		saved,
		hint: broken
			? 'Google Slides inserted a broken-image placeholder (warning.png); check that the image bytes/URL are valid and publicly reachable.'
			: ok ? '' : 'Image insertion could not be confirmed; check `google-slides elements`.',
	};
})()
