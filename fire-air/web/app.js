// App shell: a hash router for the pages and the connection status in the top bar.
import { renderFarmer } from './views/farmer.js';
import { renderHome } from './views/home.js';
import { renderSchool } from './views/school.js';

// Keyed by location.hash. An empty or unknown hash shows the home page.
const routes = {
  '': renderHome,
  '#/': renderHome,
  '#/school': renderSchool,
  '#/farmer': renderFarmer,
};

const root = document.getElementById('view');
const netStatus = document.getElementById('net-status');
let cleanup = null;

function render() {
  try {
    cleanup?.();
  } catch (err) {
    console.error(err); // a page that fails to clean up must not block the next one
  }
  cleanup = null;
  root.replaceChildren();
  const view = routes[location.hash] ?? renderHome;
  const result = view(root);
  cleanup = typeof result === 'function' ? result : null;
}

function showNetStatus() {
  const online = navigator.onLine;
  netStatus.textContent = online ? 'ออนไลน์' : 'ออฟไลน์ · ใช้ข้อมูลที่เก็บไว้';
  netStatus.classList.toggle('status--offline', !online);
}

window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0); // a new page starts at its top
});
window.addEventListener('fireair:rerender', render);
window.addEventListener('online', showNetStatus);
window.addEventListener('offline', showNetStatus);

showNetStatus();
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
