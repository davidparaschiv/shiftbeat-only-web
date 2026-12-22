document.querySelector('#year').textContent = new Date().getFullYear();

const supabaseUrl = 'https://mjksxhimhginciznfksv.supabase.co';
const supabasePublishableKey = 'sb_publishable_FT5nLM-081hjs68xD0dy2A_97cGMK3T';
function record(event) {
  if (location.hostname !== 'shift-beat.com' && location.hostname !== 'www.shift-beat.com') return;
  void fetch(`${supabaseUrl}/functions/v1/${event}`, {
    keepalive: true,
    cache: 'no-store',
    credentials: 'omit',
  }).catch(() => {});
}
window.addEventListener('load', () => record('visits-sb'), { once: true });

const purchaseForm = document.querySelector('#purchase-form');
const purchaseEmail = document.querySelector('#purchase-email');
const purchaseButton = document.querySelector('#purchase-button');
const purchaseStatus = document.querySelector('#purchase-status');
let checkoutBusy = false;

function setPurchaseStatus(message, type = '') {
  purchaseStatus.textContent = message;
  purchaseStatus.dataset.type = type;
}
function updateSubmit() {
  purchaseButton.disabled = checkoutBusy;
}

const paymentResult = new URLSearchParams(window.location.search).get('payment');
if (paymentResult === 'success') setPurchaseStatus('Payment received. Your license is being sent by email.', 'success');
else if (paymentResult === 'already-active') setPurchaseStatus('You already have a subscription active. Check manage subscription.', 'success');
else if (paymentResult === 'cancelled') setPurchaseStatus('Payment cancelled. You were not charged.', 'neutral');

purchaseForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (purchaseButton.disabled) return;
  if (!purchaseForm.checkValidity()) { purchaseForm.reportValidity(); return; }
  checkoutBusy = true;
  updateSubmit();
  purchaseButton.setAttribute('aria-busy', 'true');
  setPurchaseStatus('Opening secure checkout…', 'neutral');
  try {
    const response = await fetch(`${supabaseUrl}/functions/v1/create-checkout`, {
      method: 'POST', headers: { apikey: supabasePublishableKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: purchaseEmail.value.trim(), plan: 'monthly' }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.url) throw new Error(result.error || 'Checkout is temporarily unavailable.');
    const target = new URL(result.url);
    if (target.protocol !== 'https:') throw new Error('Invalid checkout address.');
    window.location.assign(target.href);
  } catch (error) {
    setPurchaseStatus(error.message || 'Checkout is temporarily unavailable.', 'error');
    checkoutBusy = false;
    purchaseButton.removeAttribute('aria-busy');
    updateSubmit();
  }
});
updateSubmit();

const mobileDevice = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const sendDialog = document.querySelector('#send');
const downloadLink = 'https://shift-beat.com/#download';
const linkStatus = document.querySelector('#link-status');
const shareButton = document.querySelector('#share');

const installers = document.querySelector('#installers');
const shortcuts = document.querySelectorAll('.download-shortcut');
const sendLink = document.querySelector('#send-link');

if (mobileDevice) {
  // Share one permanent page link. Keep direct installers available on request.
  const choices = sendDialog.querySelector('details');
  choices.append(installers);
  sendLink.hidden = false;
  function showDownloadLink(event) {
    event.preventDefault();
    linkStatus.textContent = '';
    choices.open = false;
    sendDialog.showModal();
  }
  sendLink.addEventListener('click', showDownloadLink);
  shortcuts.forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    if (link.classList.contains('compact')) link.querySelector('span').textContent = 'Get link';
    else link.setAttribute('aria-label', 'Get the download link for Mac & Windows');
    link.addEventListener('click', showDownloadLink);
  });
} else {
  // Unknown systems and browsers without JavaScript keep the two static choices.
  const platform = navigator.userAgentData?.platform || navigator.userAgent;
  const preferred = /Windows/i.test(platform) ? document.querySelector('#download-windows')
    : /Macintosh|Mac OS|macOS/i.test(platform) ? document.querySelector('#download-mac') : null;
  if (preferred) {
    installers.prepend(preferred);
    preferred.nextElementSibling.classList.remove('primary');
    shortcuts.forEach(link => {
      link.href = preferred.href;
      link.classList.add('release-download');
      link.setAttribute('aria-label', preferred.textContent.trim());
      if (!link.classList.contains('compact')) {
        link.replaceChildren(...preferred.cloneNode(true).children);
      }
    });
  }
}

document.querySelectorAll('.release-download').forEach(link => {
  link.addEventListener('click', () => record('downloads'));
});

shareButton.hidden = !navigator.share;
shareButton.addEventListener('click', async () => {
  try {
    await navigator.share({ title: 'SHIFT Beat for Mac and Windows', url: downloadLink });
  } catch (error) {
    if (error.name !== 'AbortError') linkStatus.textContent = 'Copy the link to share it.';
  }
});
document.querySelector('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(downloadLink);
    linkStatus.textContent = 'Download link copied.';
  } catch {
    linkStatus.textContent = downloadLink;
    const selection = window.getSelection();
    selection.selectAllChildren(linkStatus);
  }
});

const menu = document.querySelector('#menu-button');
function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
}
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});

const shot = document.querySelector('#shot');
const steps = document.querySelectorAll('[data-shot]');
steps.forEach(step => {
  step.addEventListener('click', () => {
    steps.forEach(item => item.setAttribute('aria-pressed', String(item === step)));
    shot.src = 'assets/app-' + step.dataset.shot + '.webp';
    shot.alt = step.querySelector('strong').textContent;
  });
});
const zoom = document.querySelector('#zoom');
document.querySelector('.screenshot').addEventListener('click', () => {
  const full = zoom.querySelector('img');
  full.src = shot.src;
  full.alt = shot.alt;
  zoom.showModal();
  zoom.querySelector('.pan').scrollLeft = 0;
});
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
});

const clip = document.querySelector('#clip');
const plays = document.querySelectorAll('[data-play]');
const seek = document.querySelector('#seek');
const elapsed = document.querySelector('#elapsed');
const mute = document.querySelector('#mute');
const audioError = document.querySelector('#audio-error');
let frame;
function clock(seconds) {
  return '0:' + String(Math.floor(seconds)).padStart(2, '0');
}
function drawPosition() {
  const seconds = Math.min(Number(seek.max), clip.currentTime);
  seek.value = seconds;
  seek.setAttribute('aria-valuetext', clock(seconds));
  seek.parentElement.style.setProperty('--progress', seconds / Number(seek.max) * 100 + '%');
  elapsed.textContent = clock(seconds);
}
function tick() {
  drawPosition();
  if (!clip.paused) frame = requestAnimationFrame(tick);
}
function playbackState() {
  const playing = !clip.paused;
  plays.forEach(button => {
    button.querySelector('path').setAttribute('d', playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M6 4v16l14-8Z');
    const label = button.querySelector('span');
    if (label) label.textContent = playing ? 'Pause demo' : 'Hear demo';
    else button.setAttribute('aria-label', playing ? 'Pause transition' : 'Play transition');
  });
  cancelAnimationFrame(frame);
  tick();
}
clip.addEventListener('play', playbackState);
clip.addEventListener('pause', playbackState);
clip.addEventListener('ended', playbackState);
plays.forEach(button => {
  button.addEventListener('click', async () => {
    audioError.textContent = '';
    if (!clip.paused) return clip.pause();
    if (clip.error) clip.load();
    if (clip.ended || clip.currentTime >= Number(seek.max)) clip.currentTime = 0;
    try {
      await clip.play();
    } catch (error) {
      if (error.name !== 'AbortError') audioError.textContent = 'Couldn’t load the preview. Tap play to retry.';
      playbackState();
    }
  });
});
seek.addEventListener('input', () => {
  clip.currentTime = seek.valueAsNumber;
  drawPosition();
});
mute.addEventListener('click', () => {
  clip.muted = !clip.muted;
  mute.classList.toggle('is-muted', clip.muted);
  mute.setAttribute('aria-label', clip.muted ? 'Unmute demo' : 'Mute demo');
});

// Trace fine lines behind the preview, once per layout change.
const ribbons = document.querySelector('#ribbons');
function drawRibbons() {
  const width = ribbons.clientWidth;
  const height = ribbons.clientHeight;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  ribbons.width = width * ratio;
  ribbons.height = height * ratio;
  const context = ribbons.getContext('2d');
  if (!context) return;
  const stacked = width <= 960;
  context.scale(width * ratio / 1440, height * ratio / 660);
  const color = context.createLinearGradient(0,0,1440,0);
  color.addColorStop(0, '#1666aa');
  color.addColorStop(0.35, '#037dff');
  color.addColorStop(0.57, '#19dcff');
  color.addColorStop(0.83, '#00eec9');
  color.addColorStop(1, '#66ffb0');
  context.strokeStyle = color;
  context.lineWidth = stacked ? 1.4 : 0.9;
  for (let i=0; i<85; i++) {
    const t = i/84;
    context.globalAlpha = (0.09 + 0.28 * Math.pow(t,3)) * (stacked ? 0.55 : 1);
    context.beginPath();
    if (stacked) {
      context.moveTo(-20,410-90*t);
      context.bezierCurveTo(180,530+210*t,730,270+250*t,1470,625-270*t);
    } else {
      context.moveTo(-20,595-92*t);
      context.bezierCurveTo(260,475+290*t,480,810-235*t,800,230+264*t);
      context.bezierCurveTo(1040,-170+270*t,1220,610-135*t,1460,52+253*t);
    }
    context.stroke();
  }
}
new ResizeObserver(drawRibbons).observe(ribbons);
