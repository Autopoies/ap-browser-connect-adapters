(async () => {
	const G = window.__apbGdocs;
	const M = window.__apbGdocsMany;
	const idx = {{edit._index}};
	const edit = M.edits[idx];
	// The live match counter is the oracle: a replaced unique anchor must stop
	// matching. Self-matching replacements cannot be confirmed this way.
	const after = await G.waitFor(
		() => {
			const c = G.matchCount();
			return c !== null && c !== 1 ? { c } : null;
		},
		edit.selfMatching ? 1500 : 6000,
	);
	const remaining = after ? after.c : G.matchCount();
	edit.matches_after = remaining;
	if (edit.selfMatching) {
		edit.status = 'unverified';
		edit.verified = false;
		edit.reason = 'self_matching_replacement';
		M.stop = true;
	} else if (remaining === 0) {
		edit.status = 'replaced';
		edit.verified = true;
		M.applied += 1;
	} else {
		edit.status = 'unverified';
		edit.verified = false;
		edit.reason = remaining === null ? 'count_unavailable' : 'count_did_not_drop';
		M.stop = true;
	}
	return { index: idx, status: edit.status, matches_after: remaining };
})()
