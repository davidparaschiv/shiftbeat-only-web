// Optional measurement. Account pages never load third-party scripts.
(() => {
  'use strict';
  const key = 'shiftbeat.ad-choice.v1';
  const withdrawKey = 'shiftbeat.withdraw.';
  const day = 86400000;
  const landing = ['/', '/index.html', '/download.html'].includes(location.pathname);
  const settings = document.querySelector('#advertising-settings');
  let pixel = null;
  let loaded = false;
  let activeReceipt;
  let expiryTimer;
  let banner;
  let reopen;

  async function service(body) {
    const response = await fetch(supabaseUrl + '/functions/v1/advertising', {
      method: 'POST', headers: { apikey: supabasePublishableKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(body), cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
      redirect: 'error', keepalive: true, signal: AbortSignal.timeout(4500),
    });
    if (!response.ok) throw new Error();
    return response;
  }

  function choice() {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      const age = Date.now() - value?.time;
      return value?.version === 1 && age >= 0 && age < 90 * day ? value : null;
    } catch { return null; }
  }

  function withdraw(receipt) {
    if (!receipt) return;
    // Keep only the cancellation receipt so a lost request can be retried.
    const pending = withdrawKey + receipt;
    try { if (!localStorage.getItem(pending)) localStorage.setItem(pending, String(Date.now())); } catch { /* Best effort. */ }
    service({action:'withdraw', receipt}).then(() => localStorage.removeItem(pending)).catch(() => {});
  }

  function clearCookies() {
    for (const pair of document.cookie.split(';')) {
      const name = pair.split('=')[0].trim();
      if (!/^(_ttp|_tt_enable_cookie|ttclid|ttcsid(?:_[a-zA-Z0-9_-]+)?)$/.test(name)) continue;
      for (const domain of ['', '; Domain=shift-beat.com', '; Domain=' + location.hostname]) {
        document.cookie = name + '=; Max-Age=0; Path=/; Secure' + domain;
      }
    }
  }

  function stop() {
    if (loaded) {
      try { window.ttq?.revokeConsent?.(); window.ttq?.disableCookie?.(); } catch { /* Optional. */ }
    }
    clearCookies();
  }

  function allowed(value) {
    return !!pixel && value?.allowed === true && value.pixel === pixel && typeof value.receipt === 'string';
  }

  // Never send a page containing email verification, payment or device links.
  function safeLanding() {
    if (!landing || hasSession() || location.hash.includes('=') || window.top !== window) return false;
    return [...new URLSearchParams(location.search).keys()].every(name =>
      /^(ttclid|utm_source|utm_medium|utm_campaign|utm_content|utm_term)$/.test(name));
  }

  function startPixel() {
    if (loaded || !safeLanding() || !allowed(choice())) return;
    const queue = window.ttq = [];
    window.TiktokAnalyticsObject = 'ttq';
    queue.methods = ['page','track','identify','instances','debug','on','off','once','ready','alias',
      'group','enableCookie','disableCookie','holdConsent','revokeConsent','grantConsent'];
    queue.setAndDefer = (target, method) => {
      target[method] = (...args) => target.push([method, ...args]);
    };
    for (const name of queue.methods) queue.setAndDefer(queue, name);
    queue.instance = id => {
      const instance = queue._i[id] || [];
      for (const name of queue.methods) queue.setAndDefer(instance, name);
      return instance;
    };
    queue.load = id => {
      const sdk = 'https://analytics.tiktok.com/i18n/pixel/events.js';
      queue._i = { [id]: Object.assign([], {_u:sdk}) };
      queue._t = { [id]: Date.now() };
      queue._o = { [id]: {} };
      const script = document.createElement('script');
      script.async = true;
      script.referrerPolicy = 'no-referrer';
      script.src = sdk + '?sdkid=' + encodeURIComponent(id) + '&lib=ttq';
      document.head.append(script);
    };
    queue.load(pixel);
    loaded = true;
    queue.grantConsent();
    queue.page();
    queue.track('ViewContent', {content_name:'SHIFT Beat', content_type:'product', content_ids:['shift-beat']});
  }

  // Pass only approved match identifiers to our own server. Never include a
  // URL, the query string, account identity or the session in the ad context.
  window.shiftBeatAdContext = () => {
    try {
      const value = choice();
      if (!allowed(value)) return;
      const ttp = document.cookie.match(/(?:^|;\s*)_ttp=([a-zA-Z0-9_.~-]{1,256})(?:;|$)/)?.[1];
      const ttclid = Date.now() - value.clickTime < 7 * day &&
        /^[a-zA-Z0-9_.~-]{1,512}$/.test(value.click || '') ? value.click : undefined;
      if (!ttp && !ttclid) return;
      return {allowed:true, pixel, receipt:value.receipt, grantedAt:value.time, ttclid, ttp};
    } catch { return; }
  };

  function update() {
    const value = choice();
    banner.hidden = !landing || !!value || !pixel;
    banner.querySelector('strong').textContent = 'Your privacy choices';
    reopen.hidden = !banner.hidden;
    clearTimeout(expiryTimer);
    if (!allowed(value)) {
      if (activeReceipt || value?.allowed === false) stop();
      activeReceipt = null;
      return;
    }
    if (loaded && !activeReceipt) {
      try { window.ttq?.grantConsent?.(); } catch { return; }
    }
    activeReceipt = value.receipt;
    // Timers are capped to avoid overflowing the browser timeout range.
    expiryTimer = setTimeout(update, Math.min(20 * day, value.time + 90 * day - Date.now() + 1));
    const click = new URLSearchParams(location.search).get('ttclid');
    if (landing && !location.hash.includes('=') && click && /^[A-Za-z0-9_.~-]{1,512}$/.test(click) && click !== value.click) {
      localStorage.setItem(key, JSON.stringify({...value, click, clickTime:Date.now()}));
    } else if (value.click && Date.now() - value.clickTime >= 7 * day) {
      delete value.click;
      delete value.clickTime;
      localStorage.setItem(key, JSON.stringify(value));
    }
    startPixel();
  }

  function decide(accept) {
    const previous = choice();
    if (accept && allowed(previous)) { banner.hidden = true; reopen.hidden = false; return; }
    const next = {version:1, time:Date.now(), allowed:accept};
    if (accept) Object.assign(next, {pixel, receipt:crypto.randomUUID()});
    try { localStorage.setItem(key, JSON.stringify(next)); }
    catch {
      try { localStorage.removeItem(key); } catch { /* Storage blocked. */ }
      pixel = null;
      banner.hidden = true;
      stop();
    }
    if (previous?.receipt) withdraw(previous.receipt);
    if (pixel) update();
    else { banner.hidden = true; reopen.hidden = true; }
  }

  function controls() {
    banner = document.createElement('aside');
    banner.className = 'privacy-choice';
    banner.hidden = true;
    banner.setAttribute('aria-labelledby', 'choice-title');
    banner.innerHTML = '<strong id="choice-title">Your privacy choices</strong>' +
      '<p>May we use cookies and share visits, signups and purchases with our partner to improve ads? ' +
      '<a href="privacy.html#advertising">Details</a></p>' +
      '<div><button type="button">Decline</button><button type="button">Allow</button></div>';
    const [decline, accept] = banner.querySelectorAll('button');
    if (!pixel) {
      banner.querySelector('p').textContent = 'Would you like to withdraw your saved permission for advertising on this browser?';
      decline.textContent = 'Withdraw';
      accept.textContent = 'Keep choice';
    }
    for (const button of [decline, accept]) button.addEventListener('click', () => {
      if (button === accept && !pixel) { banner.hidden = true; return; }
      try { decide(button === accept); } catch { banner.hidden = true; }
    });
    reopen = settings || document.createElement('button');
    if (!settings) {
      reopen.className = 'privacy-settings';
      reopen.textContent = 'Privacy choices';
      document.body.append(reopen);
    }
    reopen.addEventListener('click', () => {
      document.body.append(banner);
      banner.classList.add('reopened');
      const current = choice();
      banner.querySelector('strong').textContent = current && pixel
        ? 'Advertising cookies are ' + (allowed(current) ? 'on' : 'off') : 'Your privacy choices';
      banner.hidden = false;
      decline.focus({preventScroll:true});
    });
    const intro = document.querySelector('.download-intro');
    const pitch = document.querySelector('.home .pitch');
    if (intro) intro.after(banner);
    else if (pitch) {
      const compact = matchMedia('(max-height: 550px) and (max-width: 960px)');
      const place = () => {
        if (compact.matches && !banner.classList.contains('reopened')) pitch.after(banner);
        else document.body.append(banner);
      };
      place();
      compact.addEventListener('change', place);
    } else document.body.append(banner);
  }

  async function init() {
    for (const name of Object.keys(localStorage).filter(name => name.startsWith(withdrawKey))) {
      if (Date.now() - Number(localStorage.getItem(name)) > 8 * day) localStorage.removeItem(name);
      else withdraw(name.slice(withdrawKey.length));
    }
    const config = await service({action:'config'}).then(response => response.json()).catch(() => null);
    const saved = choice();
    if (!saved && localStorage.getItem(key)) {
      localStorage.removeItem(key);
      clearCookies();
    }
    if (/^[a-zA-Z0-9_-]{8,64}$/.test(config?.pixel || '')) pixel = config.pixel;
    if (!pixel && !saved?.allowed) return;
    if (pixel && saved?.allowed && saved.pixel !== pixel) {
      withdraw(saved.receipt);
      localStorage.removeItem(key);
      clearCookies();
    }
    // A blocked stylesheet must not leave unstyled controls on the website.
    await new Promise((resolve, reject) => {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = 'privacy-choice.css?v=1';
      css.onload = resolve;
      css.onerror = reject;
      document.head.append(css);
    });
    controls();
    update();
    window.addEventListener('storage', event => {
      if (event.key === key || event.key === null) {
        try { update(); } catch { stop(); }
      }
    });
    window.addEventListener('pageshow', event => { if (event.persisted) update(); });
  }
  init().catch(() => {});
})();
