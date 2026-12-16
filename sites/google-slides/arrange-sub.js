(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const item = await G.waitFor(() => G.openMenuItems().find((i) => i.querySelector(R.subIcon)), 4000);
	if (!item) G.fail('UI_CHANGED', `Arrange menu has no "${R.action}" submenu`);
	if (G.disabled(item)) {
		R.unchanged = true;
		G.inert();
		return { unchanged: true };
	}
	await G.steady(item);
	G.tag(item);
	return { tagged: R.action };
})()
