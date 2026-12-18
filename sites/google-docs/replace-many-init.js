(async () => {
	const G = window.__apbGdocs;
	const rawEdits = {{args.edits}};
	const resume = {{args.resume}};
	const pickMode = (value) => {
		const mode = (String(value || '').trim() || 'suggest').toLowerCase();
		if (!['suggest', 'edit'].includes(mode)) G.fail('BAD_ARG', 'mode must be one of: suggest, edit');
		return mode;
	};
	const mode = pickMode("{{args.mode}}");
	if (!Array.isArray(rawEdits) || rawEdits.length === 0) {
		G.fail('BAD_ARG', '--edits must be a non-empty JSON array of {find, with} objects');
	}
	if (rawEdits.length > 200) G.fail('BAD_ARG', '--edits supports at most 200 edits per call');
	if (!resume || typeof resume !== 'object' || Array.isArray(resume)) {
		G.fail('BAD_ARG', '--resume must be a JSON object');
	}
	if (resume.doc_id && resume.doc_id !== G.docId) {
		G.fail('RESUME_MISMATCH', `resume state belongs to document ${resume.doc_id}, not ${G.docId}`);
	}
	if (resume.mode && resume.mode !== mode) {
		G.fail('RESUME_MISMATCH', `resume state mode '${resume.mode}' does not match --mode '${mode}'`);
	}
	const completedIds = new Set(
		Array.isArray(resume.completed_ids) ? resume.completed_ids.map((id) => String(id)) : [],
	);
	const ids = new Set();
	const anchors = new Set();
	const edits = rawEdits.map((raw, i) => {
		if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
			G.fail('BAD_ARG', `edits[${i}] must be an object with find/with`);
		}
		const find = typeof raw.find === 'string' ? raw.find : '';
		if (!find) G.fail('BAD_ARG', `edits[${i}].find must be a non-empty string`);
		if (/[\r\n]/.test(find)) {
			G.fail('BAD_ARG', `edits[${i}].find must not contain raw newlines (use \\n escape with --regex true)`);
		}
		const regex = raw.regex === true;
		if (!regex && !find.trim()) {
			G.fail('BAD_ARG', `edits[${i}].find must not be blank (use regex true to match whitespace)`);
		}
		if (raw.all === true) {
			G.fail('BAD_ARG', `edits[${i}].all is not supported by replace-many; anchors must be unique`);
		}
		const withText = raw.with == null ? '' : String(raw.with);
		if (/[\r\n]/.test(withText)) {
			G.fail('BAD_ARG', `edits[${i}].with must not contain raw newlines (use \\n escape with --regex true)`);
		}
		if (regex) {
			try {
				new RegExp(find);
			} catch (_) {
				G.fail('BAD_ARG', `edits[${i}].find is not a valid Docs regular expression`);
			}
		}
		const id = raw.id == null || raw.id === '' ? `edit_${i}` : String(raw.id);
		if (ids.has(id)) G.fail('BAD_ARG', `duplicate edit id '${id}'`);
		ids.add(id);
		const anchorKey = `${regex ? 'r' : 't'}:${find}`;
		if (anchors.has(anchorKey)) {
			G.fail('BAD_ARG', `duplicate edit anchor '${find}'`);
		}
		anchors.add(anchorKey);
		const selfMatching = regex
			? !!withText && new RegExp(find).test(withText)
			: !!withText && withText.includes(find);
		return {
			id,
			find,
			with: withText,
			regex,
			selfMatching,
			_index: i,
			_completed: completedIds.has(id),
			status: 'pending',
			apply: false,
			count: null,
			matches_before: null,
			matches_after: null,
			verified: false,
			reason: '',
		};
	});
	window.__apbGdocsRun = { cmd: 'replace-many', mode, edits: [], previous_mode: null };
	window.__apbGdocsMany = {
		edits,
		mode,
		canApply: false,
		stop: false,
		applied: 0,
		resume: { doc_id: resume.doc_id || G.docId, completed_ids: [...completedIds] },
	};
	return {
		cmd: 'replace-many',
		count: edits.length,
		completed: edits.filter((e) => e._completed).length,
	};
})()
