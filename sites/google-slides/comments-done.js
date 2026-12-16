(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	return {
		...G.base(),
		...(R?.result || { count: 0, open_count: 0, resolved_count: 0, comments: [] }),
	};
})()
