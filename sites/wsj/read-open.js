(() => {
  const requested = "{{args.url}}".trim();
  if (!requested) return { navigating: false };

  const target = new URL(requested, 'https://www.wsj.com/');
  if (target.protocol !== 'https:' || !['wsj.com', 'www.wsj.com'].includes(target.hostname) || target.port || target.username || target.password) {
    throw new Error('INVALID_ARGUMENT: url must be an HTTPS article URL on www.wsj.com (or an absolute /article/path)');
  }
  if (!requested.startsWith('/') && !requested.startsWith('https://')) {
    throw new Error('INVALID_ARGUMENT: use an HTTPS WSJ URL or an absolute /article/path');
  }
  target.hostname = 'www.wsj.com';
  // A full URL cannot be placed in a goto template: its scheme/query are
  // percent-encoded by the CLI. Mark the OLD Document object (not the DOM)
  // until navigation replaces it: location may change before its body does.
  if (location.href !== target.href) {
    document.__apBrowserWsjNavigating = true;
    location.assign(target.href);
    return { navigating: true };
  }
  return { navigating: false };
})()
