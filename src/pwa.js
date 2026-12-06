export function setupPwa() {
  if (!import.meta.env.PROD) return;

  const install = document.querySelector('#install-app');
  const status = document.querySelector('#offline-status');
  let invitation;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    invitation = event;
    install.hidden = false;
  });

  install.addEventListener('click', async () => {
    if (!invitation) return;
    const prompt = invitation;
    invitation = undefined;
    install.hidden = true;
    try {
      await prompt.prompt();
    } catch (error) {
      console.warn('The browser could not show the install prompt.', error);
    }
  });

  window.addEventListener('appinstalled', () => {
    invitation = undefined;
    install.hidden = true;
  });

  if (!('serviceWorker' in navigator)) return;
  const showStatus = () => {
    status.textContent = navigator.onLine ? '已可離線使用' : '離線模式';
    status.hidden = false;
  };

  navigator.serviceWorker.ready.then(() => {
    showStatus();
    window.addEventListener('online', showStatus);
    window.addEventListener('offline', showStatus);
  });
  navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js')
    .catch((error) => console.warn('Offline files could not be prepared.', error));
}
