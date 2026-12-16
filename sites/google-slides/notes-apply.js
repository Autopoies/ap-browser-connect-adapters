(async () => {
	// Runs immediately after Select all (while speaker notes still own focus
	// and selection). Pastes for set/append; opens Edit menu for clear.
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.action === 'read' || (R.action === 'clear' && !R.existingNotes)) {
		G.inert();
		return { stage: 'noop' };
	}
	if (R.action === 'clear') {
		const editMenu = document.querySelector('#docs-edit-menu');
		await G.steady(editMenu);
		G.tag(editMenu);
		return { stage: 'open-delete-menu' };
	}
	if (!G.editorFocused()) G.fail('FOCUS_LOST', 'speaker notes lost focus before paste; nothing was changed');
	const target = G.editorTarget();
	const data = new DataTransfer();
	data.setData('text/plain', R.wantNotes);
	target.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
	G.inert();
	return { stage: 'pasted' };
})()
