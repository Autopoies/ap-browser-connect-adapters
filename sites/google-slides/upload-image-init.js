(async () => {
	const G = window.__apbGslides;
	let raw = "{{args.b64}}".trim();
	if (!raw) G.fail('BAD_ARG', '--b64 must not be empty');
	let mime = "{{args.mime}}".trim().toLowerCase();
	const dataUri = raw.match(/^data:([^;]+);base64,([\s\S]+)$/i);
	if (dataUri) {
		if (!mime) mime = dataUri[1].toLowerCase();
		raw = dataUri[2];
	}
	const fileName = ("{{args.name}}".trim() || 'image.png');
	if (!mime) {
		const ext = fileName.split('.').pop()?.toLowerCase() || 'png';
		const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };
		mime = MIME[ext] || 'image/png';
	}
	if (!/^image\/(png|jpeg|webp|gif)$/.test(mime)) {
		G.fail('BAD_ARG', `--mime "${mime}" is not supported; use image/png, image/jpeg, image/webp, or image/gif`);
	}
	const cleaned = raw.replace(/\s+/g, '');
	let bin;
	try {
		bin = atob(cleaned);
	} catch (_) {
		G.fail('BAD_ARG', '--b64 is not valid base64');
	}
	if (!bin.length) G.fail('BAD_ARG', '--b64 decoded to 0 bytes');
	window.__apbGslidesRun = {
		cmd: 'upload-image',
		b64: cleaned,
		mime,
		fileName,
		slideSpec: "{{args.slide}}".trim(),
	};
	return { cmd: 'upload-image', name: fileName, mime, bytes: bin.length };
})()
