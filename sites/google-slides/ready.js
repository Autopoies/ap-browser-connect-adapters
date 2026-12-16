(() => {
	const id = sessionStorage.getItem('__apbGslidesTarget');
	return !!id && location.pathname.includes(`/d/${id}/`) &&
		document.readyState === 'complete' &&
		!!document.querySelector('#workspace svg') &&
		!!document.querySelector('#docs-edit-menu') &&
		!!document.querySelector('#punch-slide-menu') &&
		!!document.querySelector('.docs-title-input') &&
		!!document.querySelector('iframe.docs-texteventtarget-iframe') &&
		!!document.querySelector('.punch-filmstrip-thumbnail');
})()
