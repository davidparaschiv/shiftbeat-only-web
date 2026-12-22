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
else if (paymentResult === 'already-active') setPurchaseStatus('You already have a subscription active. Select “Cancel anytime” to manage it in Stripe.', 'success');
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
window.addEventListener('pageshow', event => {
  if (event.persisted && checkoutBusy) {
    checkoutBusy = false;
    purchaseButton.removeAttribute('aria-busy');
    setPurchaseStatus('');
    updateSubmit();
  }
});

const mobileDevice = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const sendDialog = document.querySelector('#send');
const downloadLink = document.querySelector('link[rel=canonical]').href;
const linkStatus = document.querySelector('#link-status');
const shareButton = document.querySelector('#share');

const installers = document.querySelector('#installers');
const sendLink = document.querySelector('#send-link');

if (mobileDevice) {
  // Share one permanent page link. Keep direct installers available on request.
  const choices = sendDialog.querySelector('details');
  choices.append(installers);
  sendLink.hidden = false;
  function showDownloadLink() {
    linkStatus.textContent = '';
    choices.open = false;
    sendDialog.showModal();
  }
  sendLink.addEventListener('click', showDownloadLink);
} else {
  // Unknown systems and browsers without JavaScript keep the two static choices.
  const platform = navigator.userAgentData?.platform || navigator.userAgent;
  const preferred = /Windows/i.test(platform) ? document.querySelector('#download-windows')
    : /Macintosh|Mac OS|macOS/i.test(platform) ? document.querySelector('#download-mac') : null;
  if (preferred) {
    installers.prepend(preferred);
    preferred.classList.add('preferred');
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

sendDialog.querySelector('.close').addEventListener('click', () => sendDialog.close());
sendDialog.addEventListener('click', event => {
  if (event.target !== sendDialog) return;
  const bounds = sendDialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) sendDialog.close();
});
