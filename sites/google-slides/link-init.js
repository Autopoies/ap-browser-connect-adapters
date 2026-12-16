(async () => {
	const G = window.__apbGslides;
	const linkUrl = "{{args.url}}".trim();
	if (!/^https?:\/\//i.test(linkUrl)) G.fail('BAD_ARG', '--url must be a valid http(s) URL');
	const targetSpec = "{{args.target}}".trim();
	if (!targetSpec) G.fail('BAD_ARG', '--target is required (pass element_id, slot, "last", or 0-based index)');
	window.__apbGslidesRun = {
		cmd: 'link',
		linkUrl,
		targetSpec,
		slideSpec: "{{args.slide}}".trim(),
	};
	return { cmd: 'link', target: targetSpec };
})()
