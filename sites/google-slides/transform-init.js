(async () => {
	const G = window.__apbGslides;
	const targetSpec = "{{args.target}}".trim();
	if (!targetSpec) G.fail('BAD_ARG', '--target must not be empty');
	const num = (name, raw, { min = -1000, max = 10000 } = {}) => {
		const v = String(raw ?? '').trim();
		if (!v) return null;
		const n = Number(v);
		if (!Number.isFinite(n) || n < min || n > max) G.fail('BAD_ARG', `--${name} must be a finite number between ${min} and ${max}`);
		return String(n);
	};
	const x = num('x', "{{args.x}}", { min: -50, max: 100 });
	const y = num('y', "{{args.y}}", { min: -50, max: 100 });
	const width = num('width', "{{args.width}}", { min: 0.05, max: 100 });
	const height = num('height', "{{args.height}}", { min: 0.05, max: 100 });
	const scaleX = num('scale_x', "{{args.scale_x}}", { min: 1, max: 5000 });
	const scaleY = num('scale_y', "{{args.scale_y}}", { min: 1, max: 5000 });
	const rotate = num('rotate', "{{args.rotate}}", { min: -360, max: 360 });
	const opacity = num('opacity', "{{args.opacity}}", { min: 0, max: 100 });
	const flip = "{{args.flip}}".trim().toLowerCase();
	if (flip && !['horizontal', 'vertical'].includes(flip)) G.fail('BAD_ARG', '--flip must be horizontal or vertical');
	const lockRaw = "{{args.lock_aspect}}".trim().toLowerCase();
	if (lockRaw && !['true', 'false'].includes(lockRaw)) G.fail('BAD_ARG', '--lock_aspect must be true or false');
	const lockAspect = lockRaw ? lockRaw === 'true' : (width !== null && height !== null ? false : null);
	if ([x, y, width, height, scaleX, scaleY, rotate, opacity].every((v) => v === null) && !flip && lockAspect === null) {
		G.fail('BAD_ARG', 'nothing to transform: pass at least one of --x --y --width --height --scale_x --scale_y --rotate --flip --opacity');
	}
	window.__apbGslidesRun = {
		cmd: 'transform',
		targetSpec,
		slideSpec: "{{args.slide}}".trim(),
		x, y, width, height, scaleX, scaleY, rotate, flip, lockAspect, opacity,
	};
	return { cmd: 'transform', target: targetSpec };
})()
