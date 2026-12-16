(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.action === 'read') {
		G.inert();
		return { openEdit: false };
	}
	if (!(await G.waitFor(() => G.editorFocused(), 3000))) {
		G.fail('FOCUS_LOST', 'speaker notes did not acquire focus; nothing was changed');
	}
	if (R.skipSelectAll) {
		G.tag(R.hitEl);
		return { openEdit: false };
	}
	const editMenu = document.querySelector('#docs-edit-menu');
	await G.steady(editMenu);
	G.tag(editMenu);
	return { openEdit: true };
})()
