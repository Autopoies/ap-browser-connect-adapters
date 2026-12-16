(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const bin = atob(R.b64);
	const bytes = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
	const file = new File([bytes], R.fileName, { type: R.mime });
	const iframe = document.querySelector('iframe.docs-texteventtarget-iframe');
	iframe?.focus();
	await G.sleep(150);
	const target = G.editorTarget();
	if (!target) G.fail('READ_ONLY', 'no text event target iframe available');
	const dt = new DataTransfer();
	dt.items.add(file);
	target.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
	return { pasted: true, bytes: bytes.length };
})()
