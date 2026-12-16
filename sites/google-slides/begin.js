(async () => {
	// Shared write preflight, run after the command's init step.
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (!R) G.fail('INTERNAL', 'run state missing');
	// A freshly loaded editor reports ready before its menus are wired up.
	if (sessionStorage.getItem('__apbGslidesFresh')) {
		sessionStorage.removeItem('__apbGslidesFresh');
		await G.sleep(2500);
	}
	G.requireEditor();
	if (G.openMenuItems().length) G.fail('BUSY_UI', 'a menu is open in the presentation tab; close it and retry');
	if (G.dialog()) G.fail('BUSY_UI', 'the Find and replace dialog is open in the presentation tab; close it (Escape) and retry');
	const draft = document.querySelector('.docos-draftdiscussionview-input-pane .docos-input-textarea');
	if (draft && G.shown(draft)) G.fail('BUSY_UI', 'an unsent comment draft is open in the presentation tab; post or cancel it and retry');
	const bgDlg = document.querySelector('.appsPunchUiBackgroundWizOptionsdialogContainer');
	if (bgDlg && G.shown(bgDlg)) G.fail('BUSY_UI', 'the Background dialog is open in the presentation tab; close it and retry');
	const modalScrim = document.querySelector('.javascriptMaterialdesignGm3WizDialog-dialog__scrim');
	if (modalScrim && G.shown(modalScrim)) G.fail('BUSY_UI', 'a modal dialog is open in the presentation tab; close it and retry');
	const urlPicker = document.querySelector('.picker-urlview-cancelbutton');
	if (urlPicker && G.shown(urlPicker)) G.fail('BUSY_UI', 'the Insert image by URL dialog is open in the presentation tab; close it and retry');
	return { ready: true, slide_id: G.currentSlideId() };
})()
