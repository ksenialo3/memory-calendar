
// =========================
// Настройки хранилища
// =========================

const CACHE_PREFIX = "attimi-app-";

const META_CACHE = "attimi-metadata";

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
    "./pwa.js",
    "./fonts/Rubik.ttf"

];

const APP_URLS = new Set(
    APP_FILES.map(
        path => new URL(path, ROOT).href
    )
);

let refreshPromise = null;

let operationQueue = Promise.resolve();

// =========================
// Очередь операций
// =========================

function runExclusive(operation) {

    const result = operationQueue.then(
        operation
    );

    operationQueue = result.catch(
        () => {}
    );

    return result;

}

// =========================
// Служебные данные
// =========================

async function readMetadata(key) {

    const metadata = await caches.open(
        META_CACHE
    );

    const response = await metadata.match(
        new URL(key, ROOT).href
    );

    return response
        ? await response.text()
        : null;

}

async function writeMetadata(key, value) {

    const metadata = await caches.open(
        META_CACHE
    );

    await metadata.put(

        new URL(key, ROOT).href,

        new Response(value)

    );

}

async function getActiveCacheName() {

    return await readMetadata(
        "__active_cache__"
    );

}

async function getPreviousCacheName() {

    return await readMetadata(
        "__previous_cache__"
    );

}

// =========================
// Привязка страницы к версии
// =========================

function getClientKey(clientId) {

    return "__client__/" + clientId;

}

async function getClientCache(clientId) {

    if (!clientId) return null;

    return await readMetadata(
        getClientKey(clientId)
    );

}

async function setClientCache(
    clientId,
    cacheName
) {

    if (!clientId || !cacheName) return;

    await writeMetadata(

        getClientKey(clientId),

        cacheName

    );

}

// =========================
// Проверка полноты кеша
// =========================

async function isCacheComplete(cacheName) {

    if (!cacheName) return false;

    if (!await caches.has(cacheName)) {

        return false;

    }

    const cache = await caches.open(
        cacheName
    );

    for (const url of APP_URLS) {

        if (!await cache.match(url)) {

            return false;

        }

    }

    return true;

}

// =========================
// Очистка старых версий
// =========================

async function cleanupOldCaches() {

    const activeCache =
        await getActiveCacheName();

    // Не очищаем кеш, если рабочая
    // версия недоступна

    if (
        !await isCacheComplete(activeCache)
    ) return;

    const previousCache =
        await getPreviousCacheName();

    const protectedCaches = new Set(

        [
            activeCache,
            previousCache
        ].filter(Boolean)

    );

    const clients = await self.clients.matchAll({

        type: "window",

        includeUncontrolled: true

    });

    const activeClientIds = new Set(

        clients.map(client => client.id)

    );

    const metadata = await caches.open(
        META_CACHE
    );

    const clientPrefix = new URL(
        "__client__/",
        ROOT
    ).href;

    const metadataKeys =
        await metadata.keys();

    for (const request of metadataKeys) {

        if (
            !request.url.startsWith(
                clientPrefix
            )
        ) continue;

        const clientId = request.url.slice(
            clientPrefix.length
        );

        if (activeClientIds.has(clientId)) {

            const response =
                await metadata.match(request);

            if (response) {

                protectedCaches.add(
                    await response.text()
                );

            }

        } else {

            await metadata.delete(request);

        }

    }

    const cacheNames = await caches.keys();

    for (const cacheName of cacheNames) {

        // Удаляем исключительно старые
        // программные кеши Attimi

        if (
            cacheName.startsWith(
                CACHE_PREFIX
            ) &&
            !protectedCaches.has(cacheName)
        ) {

            await caches.delete(cacheName);

        }

    }

}

// =========================
// Вычисление версии
// =========================

async function calculateHash(buffer) {

    const digest = await crypto.subtle.digest(

        "SHA-256",

        buffer

    );

    return Array.from(

        new Uint8Array(digest)

    )
        .map(byte =>
            byte.toString(16).padStart(2, "0")
        )
        .join("");

}

// =========================
// Загрузка файлов
// =========================

async function downloadAppFiles() {

    const responses = [];

    const hashes = [];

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

                "Не удалось загрузить: " +
                path

            );

        }

        const contentType =
            response.headers.get(
                "content-type"
            ) || "";

        // Защита от сохранения страницы
        // ошибки вместо программного файла

        if (
            !path.endsWith(".html") &&
            contentType.includes("text/html")
        ) {

            throw new Error(

                "Получен неверный файл: " +
                path

            );

        }

        const buffer = await response
            .clone()
            .arrayBuffer();

        if (!buffer.byteLength) {

            throw new Error(

                "Получен пустой файл: " +
                path

            );

        }

        hashes.push(

            await calculateHash(buffer)

        );

        responses.push({

            url,

            response

        });

    }

    const version = await calculateHash(

        new TextEncoder().encode(
            hashes.join("|")
        )

    );

    return {

        responses,

        cacheName: CACHE_PREFIX + version

    };

}

// =========================
// Подготовка новой версии
// =========================

async function refreshApp() {

    if (refreshPromise) {

        return refreshPromise;

    }

    refreshPromise = (async () => {

        const downloaded =
            await downloadAppFiles();

        return await runExclusive(async () => {

            const cacheName =
                downloaded.cacheName;

            const activeCache =
                await getActiveCacheName();

            if (
                activeCache === cacheName &&
                await isCacheComplete(cacheName)
            ) {

                await cleanupOldCaches();

                return false;

            }

            // Если такой комплект файлов
            // ещё не сохранён

            if (
                !await isCacheComplete(cacheName)
            ) {

                const cache = await caches.open(
                    cacheName
                );

                for (
                    const item of downloaded.responses
                ) {

                    await cache.put(

                        item.url,

                        item.response

                    );

                }

            }

            // Проверяем наличие всех файлов

            if (
                !await isCacheComplete(cacheName)
            ) {

                throw new Error(

                    "Новая версия загружена не полностью"

                );

            }

            // Запоминаем предыдущую
            // рабочую версию

            if (
                activeCache &&
                activeCache !== cacheName &&
                await isCacheComplete(activeCache)
            ) {

                await writeMetadata(

                    "__previous_cache__",

                    activeCache

                );

            }

            // Назначаем новую версию рабочей

            await writeMetadata(

                "__active_cache__",

                cacheName

            );

            await cleanupOldCaches();

            return true;

        });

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

        event.waitUntil((async () => {

            const activeCache =
                await getActiveCacheName();

            // При первой установке
            // загружаем приложение целиком

            if (
                !await isCacheComplete(activeCache)
            ) {

                await refreshApp();

            }

            // Не прерываем работу
            // предыдущего обработчика

        })());

    }

);

// =========================
// Активация
// =========================

self.addEventListener(

    "activate",

    event => {

        event.waitUntil((async () => {

            await runExclusive(

                cleanupOldCaches

            );

            await self.clients.claim();

        })());

    }

);

// =========================
// Загрузка приложения
// =========================

async function serveNavigation(event) {

    const response = await runExclusive(

        async () => {

            let cacheName =
                await getActiveCacheName();

            // Запасная рабочая версия

            if (
                !await isCacheComplete(cacheName)
            ) {

                const previousCache =
                    await getPreviousCacheName();

                if (
                    await isCacheComplete(
                        previousCache
                    )
                ) {

                    cacheName = previousCache;

                    await writeMetadata(

                        "__active_cache__",

                        cacheName

                    );

                } else {

                    return null;

                }

            }

            const clientId =
                event.resultingClientId ||
                event.clientId;

            // Закрепляем одну версию
            // за загружаемой страницей

            await setClientCache(

                clientId,

                cacheName

            );

            const cache = await caches.open(
                cacheName
            );

            return await cache.match(
                INDEX_URL
            );

        }

    );

    return response || fetch(event.request);

}

// =========================
// Загрузка программных файлов
// =========================

async function serveAppFile(event, url) {

    const response = await runExclusive(

        async () => {

            let cacheName =
                await getClientCache(
                    event.clientId
                );

            if (!cacheName) {

                cacheName =
                    await getActiveCacheName();

                await setClientCache(

                    event.clientId,

                    cacheName

                );

            }

            if (!cacheName) return null;

            if (!await caches.has(cacheName)) {

                return null;

            }

            const cache = await caches.open(
                cacheName
            );

            return await cache.match(url);

        }

    );

    return response || fetch(event.request);

}

// =========================
// Обработка запросов
// =========================

self.addEventListener(

    "fetch",

    event => {

        const request = event.request;

        if (request.method !== "GET") return;

        const url = new URL(request.url);

        if (url.origin !== ROOT.origin) return;

        if (
            !url.pathname.startsWith(
                ROOT.pathname
            )
        ) return;

        if (request.mode === "navigate") {

            event.respondWith(

                serveNavigation(event)

            );

            return;

        }

        const normalizedUrl = new URL(

            url.pathname,

            url.origin

        ).href;

        if (
            !APP_URLS.has(normalizedUrl)
        ) return;

        event.respondWith(

            serveAppFile(

                event,

                normalizedUrl

            )

        );

    }

);

// =========================
// Сообщения от приложения
// =========================

self.addEventListener(

    "message",

    event => {

        if (
            event.data?.type !== "CHECK_UPDATE"
        ) return;

        event.waitUntil((async () => {

            try {

                const updated =
                    await refreshApp();

                event.source?.postMessage({

                    type: "UPDATE_RESULT",

                    updated

                });

            } catch (error) {

                event.source?.postMessage({

                    type: "UPDATE_ERROR"

                });

                // Продолжаем работать
                // с сохранённой версией

            }

        })());

    }

);
