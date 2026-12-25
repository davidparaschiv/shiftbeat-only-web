function updateAccountLink() {
  const link = document.querySelector('#start-account');
  const signedIn = hasSession();
  link.textContent = signedIn ? 'View my account' : 'Create account';
  link.href = signedIn ? 'account.html' : 'account.html?mode=register';
  document.querySelector('#returning-user').hidden = signedIn;
}
updateAccountLink();
window.addEventListener('pageshow', updateAccountLink);
window.addEventListener('storage', updateAccountLink);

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
