
// =========================
// Автономная работа Attimi
// =========================

let pwaRegistration = null;

let lastUpdateCheck = 0;

let updateCheckRunning = false;

let updateResponseTimer = null;

const UPDATE_INTERVAL = 60000;

// =========================
// Завершение проверки
// =========================

function finishUpdateCheck() {

    updateCheckRunning = false;

    if (updateResponseTimer) {

        clearTimeout(
            updateResponseTimer
        );

        updateResponseTimer = null;

    }

}

// =========================
// Проверка обновлений
// =========================

async function checkAppUpdate(

    force = false

) {

    if (!navigator.onLine) return;

    if (!pwaRegistration) return;

    if (updateCheckRunning) return;

    const now = Date.now();

    if (
        !force &&
        now - lastUpdateCheck <
            UPDATE_INTERVAL
    ) return;

    lastUpdateCheck = now;

    updateCheckRunning = true;

    try {

        await pwaRegistration.update();

    } catch {

        // Продолжаем автономную работу

    }

    const worker =
        navigator.serviceWorker.controller ||
        pwaRegistration.active;

    if (!worker) {

        finishUpdateCheck();

        return;

    }

    // Защита от зависшей проверки

    updateResponseTimer = setTimeout(

        finishUpdateCheck,

        120000

    );

    try {

        worker.postMessage({

            type: "CHECK_UPDATE"

        });

    } catch {

        finishUpdateCheck();

    }

}

// =========================
// Регистрация
// =========================

async function initializePWA() {

    if (
        !("serviceWorker" in navigator)
    ) return;

    try {

        pwaRegistration =
            await navigator.serviceWorker.register(

                "./sw.js",

                {

                    scope: "./",

                    updateViaCache: "none"

                }

            );

        await navigator.serviceWorker.ready;

        console.log(

            "Attimi: автономная работа доступна"

        );

        checkAppUpdate(true);

    } catch (error) {

        console.error(

            "Attimi: ошибка автономного режима",

            error

        );

    }

}

// =========================
// Получение результата
// =========================

if ("serviceWorker" in navigator) {

    navigator.serviceWorker.addEventListener(

        "message",

        event => {

            if (
                event.data?.type === "UPDATE_RESULT"
            ) {

                finishUpdateCheck();

                if (event.data.updated) {

                    console.log(

                        "Attimi: новая версия сохранена. " +
                        "Она будет доступна при следующей загрузке."

                    );

                }

            }

            if (
                event.data?.type === "UPDATE_ERROR"
            ) {

                finishUpdateCheck();

                console.log(

                    "Attimi: продолжаем работать " +
                    "с сохранённой версией."

                );

            }

        }

    );

}

// =========================
// Возвращение в приложение
// =========================

document.addEventListener(

    "visibilitychange",

    () => {

        if (
            document.visibilityState === "visible"
        ) {

            checkAppUpdate();

        }

    }

);

// =========================
// Возвращение интернета
// =========================

window.addEventListener(

    "online",

    () => {

        checkAppUpdate(true);

    }

);

// =========================
// Периодическая проверка
// =========================

setInterval(

    () => {

        if (
            document.visibilityState === "visible"
        ) {

            checkAppUpdate();

        }

    },

    300000

);

// =========================
// Запуск
// =========================

initializePWA();
