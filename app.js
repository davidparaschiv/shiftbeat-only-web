// Keep existing shared links and Stripe returns working after moving the form.
function followDownloadLink() {
  const { hash, search } = location;
  const payment = new URLSearchParams(search).get('payment');
  const returning = ['success', 'cancelled', 'already-active'].includes(payment);
  if (!returning && hash !== '#pricing' && hash !== '#download') return false;
  const target = new URL('download.html', location.href);
  target.search = search;
  if (returning || hash === '#pricing') target.hash = 'pricing';
  location.replace(target.href);
  return true;
}

if (!followDownloadLink()) {
  window.addEventListener('load', () => record('visits-sb'), { once: true });
  window.addEventListener('hashchange', followDownloadLink);
}

const shot = document.querySelector('#shot');
const steps = document.querySelectorAll('[data-shot]');
steps.forEach(step => {
  step.addEventListener('click', () => {
    steps.forEach(item => item.setAttribute('aria-pressed', String(item === step)));
    shot.src = 'assets/app-' + step.dataset.shot + '.webp';
    shot.alt = step.querySelector('strong').textContent;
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
