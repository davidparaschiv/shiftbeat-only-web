(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const credentials = $('#credentials');
  const password = credentials.elements.password;
  const email = credentials.elements.email;
  const query = new URLSearchParams(location.search);
  const fragment = new URLSearchParams(location.hash.slice(1));
  const confirmationError = fragment.has('error') || fragment.has('error_code') || query.get('confirmation') === 'expired';
  const confirmed = fragment.has('access_token') || query.get('confirmation') === 'received';
  // A return URL is a one-time notice, never proof of payment or access.
  let paymentReturn = query.get('payment');
  let awaitingPayment = false;
  let existingSubscription = false;
  let registering = query.get('mode') === 'register';
  let busy = false;
  const activationKey = 'shiftbeat.pending.v1';
  const requestId = fragment.get('activate');
  const validId = value => typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value);
  let pending = null;
  try {
    // Only the tab opened from the desktop app can show the approval action.
    // Keep the ID through signup and Stripe redirects, never the app's secret.
    pending = JSON.parse(sessionStorage.getItem(activationKey));
    if (requestId !== null) {
      pending = validId(requestId) ? {id:requestId, expires:Date.now() + 600000} : null;
      sessionStorage.setItem(activationKey, JSON.stringify(pending));
    }
  } catch { pending = null; }
  if (!validId(pending?.id) || !(pending.expires > Date.now())) pending = null;

  function clearActivation() {
    pending = null;
    $('#activation').hidden = true;
    try { sessionStorage.removeItem(activationKey); } catch { /* No pending request. */ }
  }
  function showActivation(canApprove) {
    $('#activation').hidden = !pending;
    $('#approve').hidden = !pending || !canApprove;
    if (pending) $('#user-code').textContent = pending.id.slice(0, 8).toUpperCase();
  }
  $('#dismiss').addEventListener('click', () => {
    clearActivation();
    location.replace('account.html');
  });

  // Confirmation links prove control of an inbox to Supabase. Always ask for
  // a fresh login here instead of adopting credentials supplied in a URL.
  if (location.hash || query.has('confirmation') || query.has('code')) {
    history.replaceState(null, '', 'account.html');
  }

  function storedSession() {
    try {
      const session = JSON.parse(localStorage.getItem(sessionKey));
      return session?.refresh && session?.access ? session : null;
    } catch { return null; }
  }
  let session = storedSession();

  function saveSession(data) {
    if (!data.access_token || !data.refresh_token || !(data.expires_in > 0)) throw new Error('Invalid sign-in response.');
    const next = { access: data.access_token, refresh: data.refresh_token, expires: Date.now() + data.expires_in * 1000 };
    try { localStorage.setItem(sessionKey, JSON.stringify(next)); }
    catch { throw new Error('Allow site storage in this browser to sign in.'); }
    session = next;
  }

  function notice(text = '', error = false) {
    $('#notice').textContent = text;
    $('#notice').toggleAttribute('data-error', error);
  }
  function show(view, heading, intro) {
    $('#account-title').textContent = heading;
    $('#intro').textContent = intro;
    for (const id of ['credentials', 'confirmation', 'member']) $('#' + id).hidden = view !== id;
    $('#switch').hidden = view !== 'credentials';
    notice();
  }
  function mask(visible) {
    password.type = visible ? 'text' : 'password';
    $('#reveal').setAttribute('aria-pressed', String(visible));
    $('#reveal').setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
  }
  $('#reveal').addEventListener('click', () => mask(password.type === 'password'));

  const country = credentials.elements.country;
  const retryCountries = $('#retry-countries');
  async function loadCountries() {
    if (country.options.length > 1) return;
    retryCountries.hidden = true;
    country.options[0].text = 'Loading…';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(supabaseUrl + '/functions/v1/get-countries', {
        headers: { apikey: supabasePublishableKey }, signal: controller.signal,
      });
      if (!response.ok) throw new Error();
      const items = await response.json();
      const options = items.filter(item => /^[A-Z]{2}$/.test(item.code) && item.name)
        .map(item => new Option(item.name, item.code));
      if (!options.length) throw new Error();
      country.options[0].text = 'Select country';
      country.append(...options);
    } catch {
      country.options[0].text = 'Unavailable';
      retryCountries.hidden = false;
    } finally { clearTimeout(timeout); }
  }
  retryCountries.addEventListener('click', loadCountries);

  function form(signup = false) {
    registering = signup;
    showActivation(false);
    show('credentials', signup ? 'Create your account' : 'Sign in',
      signup ? 'Choose your email carefully. You can’t change it after verification.' :
        pending ? 'Sign in to approve your computer.' : 'View your SHIFT Beat subscription.');
    $('.names').hidden = !signup;
    $('.location').hidden = !signup;
    for (const input of document.querySelectorAll('.names input, .location input, .location select')) input.disabled = !signup;
    if (signup) loadCountries();
    password.value = '';
    mask(false);
    password.autocomplete = signup ? 'new-password' : 'current-password';
    $('#password-hint').hidden = !signup;
    if (signup) password.setAttribute('aria-describedby', 'password-hint');
    else password.removeAttribute('aria-describedby');
    $('#submit-account').textContent = signup ? 'Create account' : 'Sign in';
    $('#switch span').textContent = signup ? 'Already have an account?' : 'New to SHIFT Beat?';
    $('#switch a').textContent = signup ? 'Sign in' : 'Create account';
    $('#switch a').href = signup ? 'account.html' : 'account.html?mode=register';
  }
  function signedOut(message) {
    session = null;
    try { localStorage.removeItem(sessionKey); } catch { /* Storage is unavailable. */ }
    credentials.reset();
    paymentReturn = null;
    awaitingPayment = false;
    existingSubscription = false;
    history.replaceState(null, '', 'account.html');
    form();
    notice(message);
  }

  async function run(task) {
    if (busy) return;
    busy = true;
    const buttons = document.querySelectorAll('#account button');
    buttons.forEach(button => { button.disabled = true; });
    notice();
    try { await task(); }
    catch (error) {
      if (error.code === 'login_required') signedOut('Your session ended. Please sign in again.');
      else notice(error.message || 'Please try again.', true);
    } finally {
      busy = false;
      buttons.forEach(button => { button.disabled = false; });
    }
  }

  async function post(path, body, bearer) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const headers = { apikey: supabasePublishableKey, 'Content-Type': 'application/json' };
      if (bearer) headers.Authorization = 'Bearer ' + bearer;
      // Measurement is optional. Do not wait for configuration, a tag or a network call.
      if (path === '/functions/v1/register' || path === '/functions/v1/create-checkout') {
        try {
          const advertising = window.shiftBeatAdContext?.();
          if (advertising) body = {...body, advertising};
        } catch { /* Continue without attribution. */ }
      }
      const response = await fetch(supabaseUrl + path, {
        method: 'POST', headers, body: JSON.stringify(body), cache: 'no-store',
        redirect: 'error', signal: controller.signal,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = response.status === 429 ? 'Too many requests. Please try again later.' :
          (typeof data.error === 'string' ? data.error : 'The account service is temporarily unavailable.');
        throw Object.assign(new Error(message), { status: response.status, code: data.code });
      }
      return data;
    } catch (error) {
      if (error.status) throw error;
      throw new Error('Couldn’t reach SHIFT Beat. Check your connection and try again.');
    } finally { clearTimeout(timeout); }
  }
  const loginRequired = () => Object.assign(new Error(), {code:'login_required'});
  async function refreshSession() {
    const refresh = async () => {
      const current = storedSession();
      if (!current) throw loginRequired();
      if (current.refresh !== session.refresh) {
        session = current;
        return;
      }
      await rotateSession();
    };
    return navigator.locks ? navigator.locks.request(sessionKey, refresh) : refresh();
  }
  async function rotateSession() {
    try {
      const result = await post('/auth/v1/token?grant_type=refresh_token', {refresh_token: session.refresh});
      if (storedSession()?.refresh !== session.refresh) throw loginRequired();
      saveSession(result);
    } catch (error) {
      if ([400,401,403].includes(error.status)) throw loginRequired();
      throw error;
    }
  }
  async function authenticated(endpoint, body = {}) {
    if (!session) throw loginRequired();
    if (Date.now() + 45000 >= session.expires) await refreshSession();
    const send = () => post('/functions/v1/' + endpoint, body, session.access);
    try { return await send(); }
    catch (error) {
      if (error.status !== 401) throw error;
      await refreshSession();
      try { return await send(); }
      catch (retry) {
        if (retry.status === 401) throw loginRequired();
        throw retry;
      }
    }
  }

  function confirmAddress() {
    $('#activation').hidden = true;
    show('confirmation', 'Check your inbox', 'Open the verification link sent to ' + email.value.trim() + ', then sign in.');
    $('#account-title').focus();
  }
  credentials.addEventListener('submit', event => {
    event.preventDefault();
    run(async () => {
      const input = Object.fromEntries(new FormData(credentials));
      input.email = input.email.trim();
      if (registering) {
        if (!input.firstname.trim() || !input.lastname.trim()) throw new Error('Enter your first and last names.');
        input.city = input.city.trim().replace(/\s+/g, ' ');
        if (!input.country || !/\p{L}/u.test(input.city)) throw new Error('Select your country and enter your city.');
        if ([...input.password].length < 12 || new TextEncoder().encode(input.password).length > 72) {
          throw new Error('Use at least 12 characters and no more than 72 UTF-8 bytes.');
        }
      }
      notice(registering ? 'Creating account…' : 'Signing in…');
      let result;
      try {
        result = await post('/functions/v1/' + (registering ? 'register' : 'login'), input);
      } catch (error) {
        if (error.code === 'email_not_confirmed') return confirmAddress();
        throw error;
      } finally { password.value = ''; mask(false); }
      if (registering) return confirmAddress();
      saveSession(result);
      credentials.reset();
      await loadAccount();
    });
  });
  $('#back-login').addEventListener('click', () => {
    history.replaceState(null, '', 'account.html');
    form();
    password.focus();
  });
  $('#resend').addEventListener('click', () => run(async () => {
    await post('/functions/v1/resend-verification', { email: email.value.trim() });
    notice('If your account needs verification, check your inbox for a new link.');
  }));

  async function loadAccount() {
    show('member', 'My account', 'Checking your subscription…');
    $('#membership').hidden = true;
    $('#activation').hidden = true;
    const returned = paymentReturn;
    paymentReturn = null;
    if (location.search) history.replaceState(null, '', 'account.html');
    if (returned === 'success') awaitingPayment = true;
    if (returned === 'already-active') existingSubscription = true;
    let state;
    try {
      state = await authenticated('subscription-access');
      if (returned === 'success' && !state.active) {
        $('#intro').textContent = 'Waiting for Stripe confirmation…';
        for (let attempt = 0; attempt < 4 && !state.active; attempt++) {
          await new Promise(resolve => setTimeout(resolve, 2000));
          state = await authenticated('subscription-access');
        }
      }
      if (!state.user?.email || typeof state.active !== 'boolean') throw new Error('Refresh your subscription status.');
    } catch (error) {
      $('#intro').textContent = 'Subscription status unavailable.';
      throw error;
    }
    const active = state.active;
    if (active) {
      awaitingPayment = false;
      existingSubscription = false;
    }
    const overdue = state.status === 'past_due';
    $('#intro').textContent = state.user.email;
    showActivation(active);
    $('#membership').hidden = Boolean(pending && active);
    $('#status-pill').textContent = active ? 'Active' : awaitingPayment ? 'Pending' : existingSubscription ? 'Check status' : overdue ? 'Past due' :
      ({canceled:'Canceled', expired:'Expired'})[state.status] || 'Not active';
    $('#status-pill').classList.toggle('active', active);
    $('#price').hidden = active || awaitingPayment || existingSubscription || overdue;
    $('#get-app').hidden = !active;
    $('#checkout').hidden = active || awaitingPayment;
    $('#payment-note').hidden = existingSubscription || overdue;
    $('#subscribe').textContent = existingSubscription ? 'Check Stripe and continue' :
      overdue ? 'Resolve payment' : 'Subscribe for €25/month';
    if (active) {
      const date = new Date(state.expires_at).toLocaleDateString('en', {dateStyle:'long'});
      $('#plan-copy').textContent = 'Current period ends ' + date + '. To activate a computer, open SHIFT Beat and follow the instructions.';
    } else if (awaitingPayment) {
      $('#plan-copy').textContent = 'We haven’t received payment confirmation yet. Refresh your status in a moment. If you’ve paid and access is still pending, contact support.';
    } else if (existingSubscription) {
      $('#plan-copy').textContent = 'Stripe found a subscription for this email, but this account doesn’t have access yet. We’ll only open checkout if Stripe confirms you can subscribe.';
    } else {
      $('#plan-copy').textContent = overdue ? 'Your last payment didn’t go through. Check your billing details with Stripe to restore access.' :
        'Activate one Mac or Windows PC. Your subscription renews monthly until you cancel.';
    }
    if (!active && returned === 'cancelled') notice('Checkout cancelled. You can try again.');
  }

  $('#approve').addEventListener('click', () => run(async () => {
    if (!pending) return;
    try {
      const result = await authenticated('activate-license', {action:'approve', requestId:pending.id});
      if (result.approved !== true) throw new Error('Activation unavailable. Try again.');
      clearActivation();
      show('member', 'Activation approved', 'Return to SHIFT Beat and keep the app open while it finishes activating.');
    } catch (error) {
      if (error.code === 'approval_pending') {
        notice('Another activation is in progress. Return to the app or wait one minute and try again.', true);
        return;
      }
      if (!['already_activated','expired_request','subscription_required'].includes(error.code)) throw error;
      if (error.code !== 'subscription_required') clearActivation();
      await loadAccount();
      if (error.code === 'already_activated') {
        notice('You already have an activated computer. Remove the activation in that app before switching computers.', true);
      } else if (error.code === 'expired_request') {
        notice('This request has expired or was already used. Start activation again in the app.', true);
      }
    }
  }));
  $('#refresh').addEventListener('click', () => run(loadAccount));
  $('#subscribe').addEventListener('click', () => run(async () => {
    notice('Checking your subscription with Stripe…');
    const data = await authenticated('create-checkout', {plan:'monthly'});
    const target = new URL(data.url, location.href);
    if (target.origin === 'https://shift-beat.com' && target.pathname === '/account.html' &&
        target.search === '?payment=already-active') {
      // A duplicate-subscription redirect isn't a payment attempt. Recheck
      // account access once and let the next click check Stripe again.
      const rechecking = existingSubscription;
      existingSubscription = true;
      await loadAccount();
      if (rechecking && existingSubscription) {
        notice('Stripe still shows a subscription. Contact support@shift-beat.com for help with access.');
      }
      return;
    }
    if (!['https://checkout.stripe.com','https://billing.stripe.com'].includes(target.origin)) {
      throw new Error('Checkout is temporarily unavailable.');
    }
    location.assign(target.href);
  }));
  $('#logout').addEventListener('click', () => run(async () => {
    clearActivation();
    try {
      if (Date.now() + 45000 >= session.expires) await refreshSession();
      await post('/auth/v1/logout?scope=local', {}, session.access);
      signedOut('You’re signed out.');
    } catch (error) {
      signedOut(error.code === 'login_required' ? 'You’re signed out.' : 'Signed out of this browser. The server couldn’t confirm sign-out.');
    }
  }));
  window.addEventListener('hashchange', () => {
    const params = new URLSearchParams(location.hash.slice(1));
    if (['activate','access_token','error','error_code'].some(key => params.has(key))) location.reload();
  });
  window.addEventListener('storage', event => {
    if (event.key === sessionKey || event.key === null) location.reload();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) location.reload();
  });
  if (session) run(loadAccount);
  else {
    form(registering && !confirmationError && !confirmed);
    if (requestId && !pending) notice('Invalid activation link. Start activation again in the app.', true);
    else if (confirmationError) notice('This link is invalid or expired. Sign in to request a new verification email.', true);
    else if (confirmed) notice('Sign in to continue after email verification.');
    else if (paymentReturn === 'success' || paymentReturn === 'already-active') notice('Sign in to check your payment status.');
  }
})();
