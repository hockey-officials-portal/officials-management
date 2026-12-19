// Replace the former offline demo worker without caching authenticated data.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('um-feedback-'))await caches.delete(k);await self.clients.claim();await self.registration.unregister()})()));
