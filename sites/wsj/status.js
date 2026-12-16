(() => {
  const login_url = 'https://www.wsj.com/client/login';
  const blocked = !!document.querySelector('iframe[src*="captcha-delivery.com"], #px-captcha, #challenge-running');
  const account = !!document.querySelector('header [class*="-CustomerNavWrapper"] button[class*="-NavButton"]');
  const signIn = !!document.querySelector('header [class*="-CustomerNavWrapper"] a[href*="/client/login"]');
  const logged_in = blocked ? null : account ? true : signIn ? false : null;
  return {
    status: blocked ? 'blocked' : logged_in === true ? 'logged_in' : logged_in === false ? 'login_required' : 'unknown',
    logged_in,
    url: location.href,
    login_url,
    message: blocked ? 'Complete the browser challenge manually, then retry.'
      : logged_in === false ? 'Sign in manually in this Chrome profile, then retry. Select another profile with --profile if needed.'
      : logged_in === true ? 'Logged in. Subscription entitlement is checked per article by wsj read.'
      : 'No recognized login indicator; do not assume this profile is signed in.',
  };
})()
