
// =========================
// Автономная работа Attimi
// =========================

let pwaRegistration = null;

let lastUpdateCheck = 0;

// =========================
// Проверка обновлений
// =========================

async function checkAppUpdate() {

    if (!navigator.onLine) return;

    if (!pwaRegistration) return;

    const now = Date.now();

    // Не проверяем слишком часто

    if (
        now - lastUpdateCheck < 60000
    ) return;

    lastUpdateCheck = now;

    try {

        await pwaRegistration.update();

    } catch {

        // Продолжаем автономную работу

    }

    const worker =
        pwaRegistration.active;

    if (!worker) return;

    worker.postMessage({

        type: "CHECK_UPDATE"

    });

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

        checkAppUpdate();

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
                event.data?.type === "UPDATE_RESULT" &&
                event.data.updated
            ) {

                console.log(

                    "Attimi: новая версия сохранена. " +
                    "Она будет доступна при следующем запуске."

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

    checkAppUpdate

);

// =========================
// Запуск
// =========================

initializePWA();
