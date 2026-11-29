const CACHE_NAME = 'lps-cookbook-v1';

const CORE_ASSETS = [
    './',
    './index.html',
    './recette.html',
    './style.css',
    './script.js',
    './manifest.json',
    './recettes.json',
    './icons/icon-192x192.png',
    './icons/icon-512x512.png'
];

// Installation : mise en cache de l'application + toutes les images des recettes
self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);

        // 1. Mise en cache des fichiers principaux (tolérant aux fichiers optionnels manquants)
        await Promise.allSettled(
            CORE_ASSETS.map((url) => cache.add(url))
        );

        // 2. Récupération de la liste des recettes pour pré-cacher toutes les images (images/1.png, etc.)
        try {
            const response = await fetch('./recettes.json');
            if (response.ok) {
                const data = await response.json();
                const imageUrls = (data.recettes || []).map((r) => `./images/${r.id}.png`);
                await Promise.allSettled(
                    imageUrls.map((imgUrl) => cache.add(imgUrl))
                );
            }
        } catch (err) {
            // Repli : pré-cache des IDs 1 à 53 si recettes.json n'a pas pu être lu
            const fallbackImages = Array.from({ length: 53 }, (_, i) => `./images/${i + 1}.png`);
            await Promise.allSettled(
                fallbackImages.map((imgUrl) => cache.add(imgUrl))
            );
        }

        await self.skipWaiting();
    })());
});

// Activation : nettoyage des anciens caches
self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(
            keys
                .filter((key) => key !== CACHE_NAME)
                .map((key) => caches.delete(key))
        );
        await self.clients.claim();
    })());
});

// Interception des requêtes : Cache-First avec ignoreSearch pour recette.html?id=...
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    const url = new URL(event.request.url);
    if (url.origin !== self.location.origin) return;

    if (url.searchParams.has('nocache') || event.request.cache === 'no-store') {
        event.respondWith(fetch(event.request));
        return;
    }

    event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);

        // ignoreSearch: true permet de retrouver recette.html même avec ?id=12
        const cachedResponse = await cache.match(event.request, { ignoreSearch: true });
        if (cachedResponse) {
            return cachedResponse;
        }

        try {
            const networkResponse = await fetch(event.request);
            if (networkResponse && networkResponse.ok) {
                cache.put(event.request, networkResponse.clone());
            }
            return networkResponse;
        } catch (error) {
            // Repli vers l'accueil en cas de navigation hors ligne vers une page inconnue
            if (event.request.mode === 'navigate') {
                return cache.match('./index.html');
            }
            return new Response('', { status: 404, statusText: 'Hors ligne' });
        }
    })());
});