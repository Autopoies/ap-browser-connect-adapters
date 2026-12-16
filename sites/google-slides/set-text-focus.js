(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (!(await G.waitFor(() => G.editorFocused() && G.textToolbarVisible(), 4000))) {
		G.fail('FOCUS_LOST', `clicking element ${R.element_id} did not enter text-edit mode; nothing was changed`);
	}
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
	return { focused: true };
})()
