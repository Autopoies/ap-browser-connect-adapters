(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const item = R.current;
	if (!item) {
		G.inert();
		return { idle: true };
	}
	if (!G.editorFocused() || !G.textToolbarVisible()) {
		item.status = 'failed';
		item.error = { code: 'FOCUS_LOST', message: 'text selection was lost before paste; nothing was changed for this item' };
		R.current = null;
		G.inert();
		return { slot: item.slot, status: 'failed' };
	}
	const target = G.editorTarget();
	if (!target) {
		item.status = 'failed';
		item.error = { code: 'READ_ONLY', message: 'no text event target iframe available' };
		R.current = null;
		G.inert();
		return { slot: item.slot, status: 'failed' };
	}
	const data = new DataTransfer();
	if (item.html) {
		data.setData('text/html', `<meta charset="utf-8">${item.text}`);
		data.setData('text/plain', item.expected);
	} else {
		data.setData('text/plain', item.text);
	}
	target.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
	await G.sleep(350);
	item.status = 'dispatched';
	R.current = null;
	return { slot: item.slot, dispatched: true };
})()
