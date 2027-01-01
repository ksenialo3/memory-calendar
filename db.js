
// =========================
// Локальная база воспоминаний
// =========================

const memoryDB = (() => {

    const DB_NAME = "memory-calendar";
    const STORE_NAME = "memories";

    let databasePromise;

    function open() {

        if (!databasePromise) {

            databasePromise = new Promise((resolve, reject) => {

                const request = indexedDB.open(DB_NAME, 1);

                request.onupgradeneeded = () => {

                    const db = request.result;

                    if (!db.objectStoreNames.contains(STORE_NAME)) {

                        db.createObjectStore(STORE_NAME, {
                            keyPath: "date"
                        });

                    }

                };

                request.onsuccess = () => resolve(request.result);

                request.onerror = () => {

                    databasePromise = null;
                    reject(request.error);

                };

            });

        }

        return databasePromise;

    }

    // Получение всех воспоминаний

    async function getAll() {

        const db = await open();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                STORE_NAME,
                "readonly"
            );

            const request = transaction
                .objectStore(STORE_NAME)
                .getAll();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);

        });

    }

    // Сохранение воспоминания

    async function save(memory) {

        const db = await open();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                STORE_NAME,
                "readwrite"
            );

            transaction.objectStore(STORE_NAME).put(memory);

            transaction.oncomplete = () => resolve(memory);

            transaction.onerror = () => reject(transaction.error);

            transaction.onabort = () => reject(transaction.error);

        });

    }

// Удаление воспоминания

async function remove(date) {

    const db = await open();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            STORE_NAME,
            "readwrite"
        );

        transaction
            .objectStore(STORE_NAME)
            .delete(date);

        transaction.oncomplete = () => resolve();

        transaction.onerror = () =>
            reject(transaction.error);

        transaction.onabort = () =>
            reject(transaction.error);

    });

}


// Сохранение нескольких воспоминаний

async function saveMany(records) {

    const db = await open();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            STORE_NAME,
            "readwrite"
        );

        const store = transaction.objectStore(
            STORE_NAME
        );

        transaction.oncomplete = () => resolve();

        transaction.onerror = () =>
            reject(transaction.error);

        transaction.onabort = () =>
            reject(transaction.error);

        try {

            for (const record of records) {

                store.put(record);

            }

        } catch (error) {

            transaction.abort();

            reject(error);

        }

    });

}

return {
    getAll,
    save,
    remove,
    saveMany
};

})();
