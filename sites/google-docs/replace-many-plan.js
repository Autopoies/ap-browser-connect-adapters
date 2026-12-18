(() => {
	const M = window.__apbGdocsMany;
	const conflicts = M.edits.filter((e) => e.status === 'conflict');
	if (conflicts.length) {
		M.canApply = false;
		for (const e of M.edits) {
			if (e.status === 'ready' || e.status === 'pending') {
				e.status = 'not_executed';
				e.reason = 'preflight_failed';
			}
		}
		return { can_apply: false, conflicts: conflicts.length };
	}
	M.canApply = true;
	for (const e of M.edits) {
		if (e.status === 'ready') e.apply = true;
	}
	return {
		can_apply: true,
		ready: M.edits.filter((e) => e.apply).length,
		already_replaced: M.edits.filter((e) => e.status === 'replaced').length,
	};
})()
