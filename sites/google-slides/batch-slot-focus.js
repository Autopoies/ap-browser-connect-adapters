(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const item = R.current;
	if (!item) {
		G.inert();
		return { idle: true };
	}
	const ok = await G.waitFor(() => G.editorFocused() && G.textToolbarVisible(), 3000, 100);
	if (!ok) {
		item.status = 'failed';
		item.error = { code: 'FOCUS_LOST', message: `clicking element ${item.element_id} did not enter text-edit mode; nothing was changed for this item` };
		R.current = null;
		G.inert();
		return { slot: item.slot, status: 'failed' };
	}
	return { slot: item.slot, focused: true };
})()
