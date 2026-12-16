(async () => {
	const G = window.__apbGslides;
	if (sessionStorage.getItem('__apbGslidesFresh')) {
		sessionStorage.removeItem('__apbGslidesFresh');
		await G.sleep(2000);
	}
	const btn = document.querySelector('#docs-docos-commentsbutton');
	if (!G.shown(btn)) G.fail('UI_CHANGED', 'Show all comments button (#docs-docos-commentsbutton) not found');
	const alreadyOpen = !!document.querySelector('.docos-stream-view') && G.shown(document.querySelector('.docos-stream-view'));
	window.__apbGslidesRun = {
		cmd: 'comments',
		includeResolved: "{{args.include_resolved}}" === 'true',
		wasOpen: alreadyOpen,
	};
	if (alreadyOpen) {
		G.inert();
		return { opening: false };
	}
	await G.steady(btn);
	G.tag(btn);
	return { opening: true };
})()
