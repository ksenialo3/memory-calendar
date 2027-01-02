
// =========================
// Настройки хранилища
// =========================

const CACHE_PREFIX = "attimi-app-";

const ROOT = new URL(
    "./",
    self.location.href
);

const INDEX_URL = new URL(
    "index.html",
    ROOT
).href;

const APP_FILES = [

    "./index.html",
    "./style.css",
    "./memory.css",
    "./card.css",
    "./settings.css",
    "./db.js",
    "./app.js",
    "./memory.js",
    "./card.js",
    "./settings.js",
    "./manifest.json",
    "./pwa.js"

];

let refreshPromise = null;

// =========================
// Получение рабочей копии
// =========================

async function getActiveCacheName() {

    const metadata = await caches.open(
        "attimi-metadata"
    );

    const response = await metadata.match(
        new URL("__active_cache__", ROOT).href
    );

    return response
        ? await response.text()
        : null;

}

// =========================
// Проверка обновлений
// =========================

async function refreshApp() {

    if (refreshPromise) {

        return refreshPromise;

    }

    refreshPromise = (async () => {

        const responses = [];

        const hashes = [];

        // Загружаем все файлы

        for (const path of APP_FILES) {

            const url = new URL(
                path,
                ROOT
            ).href;

            const response = await fetch(url, {

                cache: "no-store"

            });

            if (!response.ok) {

                throw new Error(
                    "Не удалось загрузить: " + path
                );

            }

            const buffer = await response
                .clone()
                .arrayBuffer();

            const digest = await crypto.subtle.digest(
                "SHA-256",
                buffer
            );

            const hash = Array.from(
                new Uint8Array(digest)
            )
                .map(byte =>
                    byte.toString(16).padStart(2, "0")
                )
                .join("");

            hashes.push(hash);

            responses.push({

                url,
                response

            });

        }

        // Определяем версию по содержимому файлов

        const versionBuffer = new TextEncoder()
            .encode(hashes.join("|"));

        const versionDigest =
            await crypto.subtle.digest(
                "SHA-256",
                versionBuffer
            );

        const version = Array.from(
            new Uint8Array(versionDigest)
        )
            .map(byte =>
                byte.toString(16).padStart(2, "0")
            )
            .join("");

        const cacheName =
            CACHE_PREFIX + version;

        const previousCache =
            await getActiveCacheName();

        // Если ничего не изменилось

        if (
            previousCache === cacheName &&
            await caches.has(cacheName)
        ) {

            return false;

        }

        // Сохраняем новую версию

        const cache = await caches.open(
            cacheName
        );

        try {

            for (const item of responses) {

                await cache.put(

                    item.url,
                    item.response

                );

            }

            // Назначаем новую версию рабочей
            // только после сохранения всех файлов

            const metadata = await caches.open(
                "attimi-metadata"
            );

            await metadata.put(

                new URL(
                    "__active_cache__",
                    ROOT
                ).href,

                new Response(cacheName)

            );

        } catch (error) {

            await caches.delete(cacheName);

            throw error;

        }

        return true;

    })();

    try {

        return await refreshPromise;

    } finally {

        refreshPromise = null;

    }

}

// =========================
// Установка
// =========================

self.addEventListener(
    "install",
    event => {

        event.waitUntil(

            refreshApp()

        );

    }
);

// =========================
// Активация
// =========================

self.addEventListener(
    "activate",
    event => {

        event.waitUntil(

            self.clients.claim()

        );

    }
);

// =========================
// Получение файлов
// =========================

self.addEventListener(
    "fetch",
    event => {

        const request = event.request;

        if (request.method !== "GET") return;

        const url = new URL(request.url);

        if (url.origin !== ROOT.origin) return;

        if (!url.pathname.startsWith(
            ROOT.pathname
        )) return;

        // Запуск приложения

        if (request.mode === "navigate") {

            event.respondWith((async () => {

                const cacheName =
                    await getActiveCacheName();

                if (cacheName) {

                    const cache = await caches.open(
                        cacheName
                    );

                    const saved = await cache.match(
                        INDEX_URL
                    );

                    if (saved) return saved;

                }

                return fetch(request);

            })());

            return;

        }

        // Остальные файлы приложения

        const normalizedUrl = new URL(
            url.pathname,
            url.origin
        ).href;

        const isAppFile = APP_FILES.some(

            path =>
                new URL(path, ROOT).href ===
                normalizedUrl

        );

        if (!isAppFile) return;

        event.respondWith((async () => {

            const cacheName =
                await getActiveCacheName();

            if (cacheName) {

                const cache = await caches.open(
                    cacheName
                );

                const saved = await cache.match(
                    normalizedUrl
                );

                if (saved) return saved;

            }

            return fetch(request);

        })());

    }
);

// =========================
// Проверка обновлений
// по запросу приложения
// =========================

self.addEventListener(
    "message",
    event => {

        if (
            event.data?.type !== "CHECK_UPDATE"
        ) return;

        event.waitUntil((async () => {

            try {

                const updated = await refreshApp();

                event.source?.postMessage({

                    type: "UPDATE_RESULT",

                    updated

                });

            } catch {

                // При отсутствии интернета
                // продолжаем работать со старой копией

            }

        })());

    }
);
