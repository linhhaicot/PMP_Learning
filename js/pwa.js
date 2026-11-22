let deferredPrompt = null;
const listeners = new Set();
const notify = () => listeners.forEach((cb) => cb());

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  notify();
});
window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  notify();
});

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

export function installState() {
  if (isStandalone()) return 'none';
  if (deferredPrompt) return 'available';
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) return 'ios';
  return 'none';
}

export async function promptInstall() {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  notify();
}

export function onInstallChange(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
