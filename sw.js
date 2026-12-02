// Minimal service worker so Edge/Chrome treat Jarvis as an installable app. No caching: always live.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
