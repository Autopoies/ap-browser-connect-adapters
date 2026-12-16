(async () => {
	// After the upload step, Google Slides opens the GM3 preview dialog listing
	// every source slide with a checkbox, theme toggle, and Import slides button.
	const G = window.__apbGslides;
	const dlg = await G.waitFor(() => {
		const surfaces = [...document.querySelectorAll('.javascriptMaterialdesignGm3WizDialog-dialog__surface')]
			.filter((el) => G.shown(el) && /Import slides/i.test(el.querySelector('.javascriptMaterialdesignGm3WizDialog-dialog__title')?.textContent || ''));
		for (const surface of surfaces) {
			const previews = surface.querySelectorAll('.appsSketchyIntelligenceImportslidesWizSlidepreviewThumbnailCheckboxContainer');
			const counter = surface.querySelector('.appsSketchyIntelligenceImportslidesWizSlidepreviewSelectionCounter');
			if (previews.length && counter) return { surface, previews };
		}
		return null;
	}, 25000, 250);
	if (!dlg) G.fail('UI_CHANGED', 'Import slides preview dialog did not open after upload (upload failed, or the file is not a supported .pptx/.ppt)');
	const sourceTitle = dlg.surface.querySelector('.appsSketchyIntelligenceImportslidesWizSlidepreviewDocumentTitle')?.textContent?.trim() || '';
	return { previews: dlg.previews.length, source_title: sourceTitle };
})()
