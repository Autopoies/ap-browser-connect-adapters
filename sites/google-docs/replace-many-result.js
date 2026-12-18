(async () => {
	const G = window.__apbGdocs;
	const M = window.__apbGdocsMany;
	const R = window.__apbGdocsRun;
	await G.waitFor(() => !G.dialog(), 3000);
	for (const e of M.edits) {
		if (!['replaced', 'conflict', 'unverified'].includes(e.status)) {
			e.status = 'not_executed';
			e.reason = e.reason || (M.canApply ? (M.stop ? 'stopped_after_conflict' : 'not_reached') : 'preflight_failed');
		}
	}
	const completed = M.edits.filter((e) => e.status === 'replaced').length;
	const failed = M.edits.filter((e) => e.status === 'conflict' || e.status === 'unverified').length;
	const notExecuted = M.edits.filter((e) => e.status === 'not_executed').length;
	const changed = completed > 0;
	const saved = changed ? !!(await G.waitFor(() => G.saved(), 10000, 250)) : G.saved();
	const results = M.edits.map((e) => ({
		id: e.id,
		find: e.find,
		with: e.with,
		status: e.status,
		verified: !!e.verified,
		resumed: !!e.resumed,
		reason: e.reason || '',
		matches_before: e.matches_before ?? e.count ?? null,
		matches_after: e.matches_after ?? null,
	}));
	let status = 'replaced';
	if (M.edits.some((e) => e.status === 'conflict')) status = 'conflict';
	else if (M.edits.some((e) => e.status === 'unverified')) status = 'unverified';
	else if (!M.edits.every((e) => e.status === 'replaced')) status = 'not_executed';
	const verified = M.edits.every((e) => e.status === 'replaced' && e.verified);
	const resume_state = {
		version: 1,
		doc_id: G.docId,
		mode: R.mode,
		completed_ids: M.edits.filter((e) => e.status === 'replaced').map((e) => e.id),
	};
	const hint = verified
		? ''
		: `Stopped at a conflict/unverified item; verified edits are kept. Re-run google-docs replace-many with the same edits plus --resume '${JSON.stringify(resume_state)}' to verify completed ids and continue remaining edits.`;
	return {
		...G.base(),
		status,
		verified,
		mode: G.mode(),
		previous_mode: R.previous_mode,
		total: M.edits.length,
		completed,
		failed,
		not_executed: notExecuted,
		results,
		saved,
		resume_state,
		hint,
	};
})()
