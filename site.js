document.querySelector('#year').textContent = new Date().getFullYear();

const supabaseUrl = 'https://mjksxhimhginciznfksv.supabase.co';
const supabasePublishableKey = 'sb_publishable_FT5nLM-081hjs68xD0dy2A_97cGMK3T';

const menu = document.querySelector('.site-menu');
document.addEventListener('click', event => {
  if (!menu.contains(event.target) || event.target.closest('nav a')) menu.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
menu.addEventListener('focusout', event => {
  if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
});
window.addEventListener('pageshow', () => { menu.open = false; });

// This flag only changes navigation copy. The server verifies each account request.
const sessionKey = 'shiftbeat.session.v1';
function hasSession() {
  try { return Boolean(localStorage.getItem(sessionKey)); }
  catch { return false; }
}
function updateAccountNav() {
  const link = document.querySelector('.account-link');
  if (link) link.textContent = hasSession() ? 'My account' : 'Sign in';
}
updateAccountNav();
window.addEventListener('pageshow', updateAccountNav);
window.addEventListener('storage', updateAccountNav);

// Handle links sent before the account page became the redirect destination.
// Never use a token in a URL to switch the visitor's account.
if (!document.querySelector('#account')) {
  const payment = new URLSearchParams(location.search).get('payment');
  const auth = new URLSearchParams(location.hash.slice(1));
  if (auth.has('access_token') || auth.has('error_code')) {
    location.replace('account.html?confirmation=' + (auth.has('error_code') ? 'expired' : 'received'));
  } else if (['success','cancelled','already-active'].includes(payment)) {
    location.replace('account.html?payment=' + payment);
  }
}

// Optional controls and measurement must never delay the site's own scripts.
if (['https://shift-beat.com','https://www.shift-beat.com'].includes(location.origin)) {
  const script = document.createElement('script');
  script.async = true;
  script.src = 'advertising.js?v=3';
  document.head.append(script);
}
