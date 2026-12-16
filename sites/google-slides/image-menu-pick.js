(async () => {
	const G = window.__apbGslides;
	const item = await G.waitFor(() => G.openMenuItems().find((i) => i.querySelector('.docs-icon-editors-ia-photo-image')), 4000);
	if (!item || G.disabled(item)) G.fail('UI_CHANGED', 'Insert menu has no usable "Image" submenu');
	await G.steady(item);
	G.tag(item);
	return { tagged: 'image-submenu' };
})()
