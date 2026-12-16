(async () => {
	// Focus the visible Find & replace dialog (if any) so the following native
	// Escape reliably closes a stale dialog before a new command opens one.
	const G = window.__apbGslides;
	const dlg = G.dialog();
	if (dlg?.find) {
		try { dlg.find.focus(); } catch (_) {}
	}
	return { dialog: !!dlg };
})()
