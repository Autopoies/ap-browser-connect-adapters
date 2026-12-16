(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const dispatched = R.items.filter((i) => i.status === 'dispatched');
	if (dispatched.length) await G.waitFor(() => G.saved(), 15000, 300);
	const elementText = (el) => {
		const parts = [];
		for (const b of el.blocks || []) {
			if (b.type === 'table') parts.push(...(b.rows || []).flat());
			else if (b.plain) parts.push(b.plain);
			else if (b.text) parts.push(b.text);
		}
		return G.squash(parts.join(' '));
	};
	const slideTexts = (doc) => {
		const map = new Map();
		for (const s of G.parseSlides(doc, { md: false })) {
			map.set(s.slide_id, s.elements.map(elementText).filter(Boolean));
		}
		return map;
	};
	let texts = null;
	if (dispatched.length) {
		const deadline = Date.now() + 12000;
		let nextCheck = 0;
		for (;;) {
			const unresolved = dispatched.filter((i) => !i._matched);
			if (!unresolved.length || Date.now() >= deadline) break;
			if (Date.now() >= nextCheck) {
				nextCheck = Date.now() + 1000;
				const doc = await G.tryHtmlPresent();
				if (doc) {
					texts = slideTexts(doc);
					for (const item of unresolved) {
						const list = texts.get(item.slide_id);
						if (!list) continue;
						const hit = list.some((t) => t === item.expected || t.includes(item.expected));
						if (hit) item._matched = true;
					}
				}
			}
			await G.sleep(200);
		}
	}
	const saved = G.saved();
	const results = R.items.map((item) => {
		let status = item.status;
		if (status === 'pending' || status === 'active') status = 'not_executed';
		else if (status === 'dispatched') status = item._matched ? 'ok' : 'unverified';
		const out = {
			index: item.slot,
			status,
			slide: item.slide || '',
			slide_index: item.slide_index || null,
			slide_id: item.slide_id || '',
			target: item.target,
			element_id: item.element_id || '',
			chars: item.text.length,
			format: item.html ? 'html' : 'text',
		};
		if (item.error) out.error = item.error;
		if (status === 'unverified') out.hint = 'Paste was dispatched but the new text was not observed in the rendered slide; check `google-slides read`.';
		return out;
	});
	const count = (s) => results.filter((r) => r.status === s).length;
	const ok = count('ok');
	const unverified = count('unverified');
	const failed = count('failed');
	const notExecuted = count('not_executed');
	const status = failed === 0 && notExecuted === 0 && unverified === 0
		? 'ok'
		: (ok > 0 || unverified > 0 ? 'partial' : 'failed');
	return {
		...G.base(),
		status,
		verified: ok === results.length && results.length > 0,
		total: results.length,
		succeeded: ok,
		unverified,
		failed,
		not_executed: notExecuted,
		results,
		saved,
		hint: status === 'ok'
			? ''
			: `${ok}/${results.length} edits verified, ${unverified} unverified, ${failed} failed, ${notExecuted} not executed.${failed ? ' Re-run failed items after fixing their errors.' : ''}`,
	};
})()
