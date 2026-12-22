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
