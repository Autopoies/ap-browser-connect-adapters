(async () => {
	// After Escape (find dialog): confirm the editor regained focus with text
	// editing active, and snapshot the verification baseline.
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (!(await G.waitFor(() => !G.dialog() && !G.openMenuItems().length, 5000))) {
		G.fail('FOCUS_LOST', 'Find and replace dialog did not close; nothing was changed');
	}
	if (R.error) G.fail(R.error.code, R.error.message);
	// Closing Find and replace when opened from the Edit menu returns focus to
	// #docs-menubar while keeping the match selected in the text box; hand
	// focus straight back to the editor iframe without disturbing the selection.
	if (!G.editorFocused()) {
		document.querySelector('iframe.docs-texteventtarget-iframe')?.focus();
		G.editorTarget()?.focus();
	}
	if (!(await G.waitFor(() => G.editorFocused(), 3000))) {
		G.fail('FOCUS_LOST', 'the presentation editor did not regain focus; nothing was changed');
	}
	if (R.requireTextMode && !(await G.waitFor(() => G.textToolbarVisible(), 3000))) {
		G.fail('FOCUS_LOST', 'the match is not selected in text-edit mode; nothing was changed');
	}
	R.slide_id = G.currentSlideId();
	if (R.text !== undefined) {
		const plain = R.html
			? R.text.replace(/<(style|script)[\s\S]*?<\/\1>/gi, '').split(/<\/(?:p|div|h[1-6]|li|td|th|tr)>|<br\s*\/?>/i)
				.map((chunk) => chunk.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"))
			: R.text.split('\n');
		R.probe = G.squash(plain.find((line) => G.squash(line)) || '').slice(0, 60);
		if (!R.probe) G.fail('BAD_ARG', '--text has no visible text to insert');
		const occurrences = (doc) => G.squash(doc.body.textContent).split(R.probe).length - 1;
		R.occurrences = occurrences;
		const before = await G.tryHtmlPresent();
		R.exportBefore = before ? occurrences(before) : null;
		R.save = G.watchSave();
	}
	return { focused: true, slide_id: R.slide_id };
})()
