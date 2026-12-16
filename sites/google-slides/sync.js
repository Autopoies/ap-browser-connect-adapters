(async () => {
	const G = window.__apbGslides;
	if (!G.onPage) G.fail('NOT_OPEN', 'the presentation is not open in the operated tab; sync compares the live editor with the server view');
	const wantReload = "{{args.reload}}" === 'true';
	const checkAll = "{{args.all}}" === 'true';
	const spec = "{{args.slide}}".trim();
	const doc = await G.fetchHtmlPresent();
	const server = G.parseSlides(doc, { md: false });
	const serverById = new Map(server.map((s) => [s.slide_id, s]));
	const film = G.filmstripSlides();
	const slideListMatch = film.length === server.length && film.every((f, i) => f.index === i + 1 && f.slide_id === server[i].slide_id);
	const curId = G.currentSlideId();
	const curServer = serverById.get(curId);
	const staleSlides = [];
	const tol = 0.22; // inches; live-vs-server rounding/wrapping noise is ~0.1 in
	const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
	const bigrams = (s) => {
		const m = new Map();
		for (let i = 0; i < s.length - 1; i += 1) {
			const g = s.slice(i, i + 2);
			m.set(g, (m.get(g) || 0) + 1);
		}
		return m;
	};
	const sim = (a, b) => {
		if (!a && !b) return 1;
		if (!a || !b) return 0;
		if (a === b) return 1;
		if (a.length >= 3 && b.length >= 3 && (a.includes(b) || b.includes(a))) return 0.85;
		if (a.length < 2 || b.length < 2) return 0;
		const A = bigrams(a);
		const B = bigrams(b);
		let overlap = 0;
		let total = 0;
		for (const [g, c] of A) { total += c; overlap += Math.min(c, B.get(g) || 0); }
		for (const [, c] of B) total += c;
		return total ? (2 * overlap) / total : 0;
	};
	const serverText = (el) => G.squash((el.blocks || []).map((b) => b.type === 'table' ? (b.rows || []).flat().join(' ') : (b.plain || b.text || '')).join(' '));
	const serverBox = (el, slide) => {
		if ([el.top, el.left, el.width, el.height].some((v) => v === null || v === undefined)) return null;
		const sx = 10 / (slide.width || 960);
		const sy = 5.625 / (slide.height || 540);
		return { x: el.left * sx, y: el.top * sy, w: el.width * sx, h: el.height * sy };
	};
	const boxDist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.w - b.w), Math.abs(a.h - b.h));
	const compareSlide = (s) => {
		const live = G.liveElements(s.slide_id);
		const issues = [];
		let matched = 0;
		for (const el of s.elements) {
			const box = serverBox(el, s);
			if (!box) continue;
			const sText = norm(serverText(el));
			let best = null;
			let bestScore = Infinity;
			for (const le of live) {
				if (le.x_in === undefined) continue;
				const d = boxDist(box, { x: le.x_in, y: le.y_in, w: le.w_in, h: le.h_in });
				if (d > tol + 0.4) continue;
				const tSim = sText && le.text ? sim(sText, norm(le.text)) : (sText || le.text ? 0.5 : 1);
				const score = d + (tSim < 0.4 && d > tol ? 5 : 0);
				if (score < bestScore) { bestScore = score; best = { le, d, tSim }; }
			}
			if (best && best.d <= tol && (best.tSim >= 0.4 || !sText || !best.le.text)) {
				matched += 1;
				continue;
			}
			if (best && best.d <= tol * 2 && best.tSim >= 0.6 && el.kind !== 'table') {
				// Slight geometry drift within 2*tol on matching text is not staleness.
				matched += 1;
				continue;
			}
			if (!sText && el.kind !== 'shape' && el.kind !== 'table') continue;
			issues.push({
				kind: el.kind,
				text: serverText(el).slice(0, 60),
				server: { x_in: Math.round(box.x * 100) / 100, y_in: Math.round(box.y * 100) / 100, w_in: Math.round(box.w * 100) / 100, h_in: Math.round(box.h * 100) / 100 },
				live: best ? { x_in: best.le.x_in, y_in: best.le.y_in, w_in: best.le.w_in, h_in: best.le.h_in, delta_in: Math.round(best.d * 100) / 100, text_similarity: Math.round(best.tSim * 100) / 100 } : null,
			});
		}
		return { matched, issues };
	};
	let checked = 0;
	const targets = [];
	if (checkAll) {
		for (const s of server) targets.push(s);
	} else {
		let chosen = curServer;
		if (spec) {
			const raw = spec.toLowerCase() === 'last' ? server[server.length - 1] : /^\d+$/.test(spec)
				? server.find((s) => s.index === Number(spec))
				: serverById.get(spec.replace(/^id\./, ''));
			if (!raw) G.fail('SLIDE_NOT_FOUND', `no slide matching "${spec}"`);
			chosen = raw;
		}
		if (chosen) targets.push(chosen);
	}
	for (const s of targets) {
		await G.goToSlide(s.slide_id);
		const res = compareSlide(s);
		checked += 1;
		if (res.issues.length) {
			staleSlides.push({ slide_index: s.index, slide_id: s.slide_id, rev: s.rev, issues: res.issues.slice(0, 8), issue_count: res.issues.length });
		}
	}
	const save_state = G.saveState();
	const stale = !slideListMatch || staleSlides.length > 0;
	const safe = save_state === 'saved';
	let reloaded = false;
	let status = stale ? 'stale' : 'ok';
	let hint = '';
	if (wantReload) {
		if (!stale) {
			hint = 'Tab already matches the server view; reload skipped.';
		} else if (!safe) {
			G.fail('UNSAVED_EDITS', `reload refused because the presentation save state is "${save_state}" (not "saved"); let Drive finish saving and retry`);
		} else {
			reloaded = true;
			status = 'reloading';
			hint = 'Reloading the tab to refresh the stale view.';
			setTimeout(() => { location.reload(); }, 200);
		}
	} else if (stale) {
		hint = safe
			? 'The open tab differs from the latest server view. Re-run with --reload true to refresh (save_state is saved; no unsaved edits would be lost).'
			: `The open tab differs from the server view, but save_state is "${save_state}" — do not reload yet; let Drive finish saving first.`;
	}
	const curIdx = server.find((s) => s.slide_id === (G.currentSlideId() || curId))?.index || curServer?.index || 0;
	return {
		...G.base(),
		status,
		saved: safe,
		save_state,
		current_slide_index: curIdx,
		current_slide_id: curId,
		server_slide_count: server.length,
		tab_slide_count: film.length,
		max_rev: server.reduce((m, s) => Math.max(m, s.rev || 0), 0),
		slide_list_match: slideListMatch,
		stale,
		stale_slides: staleSlides,
		checked_slides: checked,
		recommended_action: stale ? (safe ? 'reload' : 'wait_until_saved') : 'none',
		reloaded,
		hint,
	};
})()
