(async () => {
	const G = window.__apbGslides;
	const url = "{{args.url}}".trim();
	if (!/^https?:\/\//i.test(url)) G.fail('BAD_ARG', '--url must be a valid http(s) image URL');
	window.__apbGslidesRun = {
		cmd: 'image',
		imageUrl: url,
		slideSpec: "{{args.slide}}".trim(),
	};
	return { cmd: 'image' };
})()
