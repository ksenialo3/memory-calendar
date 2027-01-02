
// =========================
// Элементы настроек
// =========================

const settingsScreen =
    document.getElementById("settings-screen");

const openSettingsButton =
    document.getElementById("open-settings");

const closeSettingsButton =
    document.getElementById("close-settings");

const storageCount =
    document.getElementById("storage-count");

const storageSize =
    document.getElementById("storage-size");

const exportButton =
    document.getElementById("export-memories");

const importButton =
    document.getElementById("import-memories");

const backupFileInput =
    document.getElementById("backup-file-input");

const backupStatus =
    document.getElementById("backup-status");

let backupBusy = false;
let settingsReturnScroll = 0;

// =========================
// Открытие настроек
// =========================

function openSettings() {

    if (!databaseReady) return;

    settingsReturnScroll = window.scrollY;

    yearScreen.hidden = true;

    settingsScreen.hidden = false;

    updateStorageInfo();

    showBackupStatus("");

    window.scrollTo(0, 0);

}

function closeSettings() {

    if (backupBusy) return;

    settingsScreen.hidden = true;

    yearScreen.hidden = false;

    window.scrollTo(0, settingsReturnScroll);

}

openSettingsButton.addEventListener(
    "click",
    openSettings
);

closeSettingsButton.addEventListener(
    "click",
    closeSettings
);

// =========================
// Склонение слова
// =========================

function memoryWord(count) {

    const last = count % 10;
    const lastTwo = count % 100;

    if (lastTwo >= 11 && lastTwo <= 14) {

        return "воспоминаний";

    }

    if (last === 1) {

        return "воспоминание";

    }

    if (last >= 2 && last <= 4) {

        return "воспоминания";

    }

    return "воспоминаний";

}

// =========================
// Форматирование объёма
// =========================

function formatStorageSize(bytes) {

    if (bytes === 0) return "0 МБ";

    if (bytes < 1024) {

        return bytes + " Б";

    }

    if (bytes < 1024 * 1024) {

        return (
            bytes / 1024
        ).toLocaleString("ru-RU", {
            maximumFractionDigits: 1
        }) + " КБ";

    }

    if (bytes < 1024 * 1024 * 1024) {

        return (
            bytes / 1024 / 1024
        ).toLocaleString("ru-RU", {
            maximumFractionDigits: 1
        }) + " МБ";

    }

    return (
        bytes / 1024 / 1024 / 1024
    ).toLocaleString("ru-RU", {
        maximumFractionDigits: 2
    }) + " ГБ";

}

// =========================
// Статистика хранилища
// =========================

function updateStorageInfo() {

    const count = memories.size;

    let bytes = 0;

    for (const memory of memories.values()) {

        if (memory.photo) {

            bytes += memory.photo.size;

        }

        bytes += new Blob([
            memory.text || "",
            memory.date || ""
        ]).size;

    }

    storageCount.textContent =
        count + " " + memoryWord(count);

    storageSize.textContent =
        "Занимают около " +
        formatStorageSize(bytes);

}

// =========================
// Сообщения и блокировка
// =========================

function showBackupStatus(message, error = false) {

    backupStatus.textContent = message;

    backupStatus.hidden = !message;

    backupStatus.classList.toggle(
        "error",
        error
    );

}

function setBackupBusy(value) {

    backupBusy = value;

    exportButton.disabled = value;
    importButton.disabled = value;
    closeSettingsButton.disabled = value;

}

// =========================
// Преобразование фотографии
//==========================

function photoToDataUrl(photo) {

    if (!photo) {

        return Promise.resolve(null);

    }

    return new Promise((resolve, reject) => {

        const reader = new FileReader();

        reader.onload = () => {

            resolve(reader.result);

        };

        reader.onerror = () => {

            reject(reader.error);

        };

        reader.readAsDataURL(photo);

    });

}

// =========================
// Создание резервной копии
// =========================

async function exportMemories() {

    if (backupBusy) return;

    if (memories.size === 0) {

        showBackupStatus(
            "Пока нет воспоминаний для сохранения."
        );

        return;

    }

    setBackupBusy(true);

    showBackupStatus(
        "Подготавливаем резервную копию..."
    );

    try {

        const records = [];

        for (const memory of memories.values()) {

            records.push({

                date: memory.date,

                text: memory.text || "",

                photo: await photoToDataUrl(
                    memory.photo
                ),

                createdAt: memory.createdAt,

                updatedAt: memory.updatedAt

            });

        }

        records.sort(
            (a, b) => a.date.localeCompare(b.date)
        );

        const backup = {

            format: "memory-calendar-backup",

            version: 1,

            exportedAt: new Date().toISOString(),

            memories: records

        };

        const blob = new Blob(
            [JSON.stringify(backup)],
            { type: "application/json" }
        );

        const filename =
            "Воспоминания-" +
            getDateKey(
                new Date().getFullYear(),
                new Date().getMonth(),
                new Date().getDate()
            ) +
            ".json";

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download = filename;

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(() => {

            URL.revokeObjectURL(url);

        }, 60000);

        showBackupStatus(

            "Копия подготовлена: " +
            records.length + " " +
            memoryWord(records.length) +
            ". Проверь, что файл сохранён."

        );

    } catch (error) {

        console.error(error);

        showBackupStatus(
            "Не удалось создать копию. " +
            "Попробуй ещё раз.",
            true
        );

    } finally {

        setBackupBusy(false);

    }

}

exportButton.addEventListener(
    "click",
    exportMemories
);

// =========================
// Проверка даты
// =========================

function isValidBackupDate(value) {

    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {

        return false;

    }

    const date = new Date(
        value + "T12:00:00"
    );

    if (Number.isNaN(date.getTime())) {

        return false;

    }

    const normalized = getDateKey(
        date.getFullYear(),
        date.getMonth(),
        date.getDate()
    );

    const now = new Date();

    const maxDate = getDateKey(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    return (
        normalized === value &&
        value <= maxDate
    );

}

// =========================
// Восстановление фотографии
// =========================

async function restoreBackupPhoto(value) {

    if (value === null) return null;

    if (
        typeof value !== "string" ||
        !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
    ) {

        throw new Error(
            "Некорректная фотография в копии."
        );

    }

    const response = await fetch(value);

    const photo = await response.blob();

    if (!photo.size) {

        throw new Error(
            "Пустая фотография в копии."
        );

    }

    // Проверяем, открывается ли изображение

    const url = URL.createObjectURL(photo);

    try {

        await new Promise((resolve, reject) => {

            const image = new Image();

            image.onload = resolve;

            image.onerror = () => reject(
                new Error(
                    "Повреждённая фотография."
                )
            );

            image.src = url;

        });

    } finally {

        URL.revokeObjectURL(url);

    }

    return photo;

}

// =========================
// Проверка резервной копии
// =========================

async function validateBackup(backup) {

    if (
        !backup ||
        backup.format !== "memory-calendar-backup" ||
        backup.version !== 1 ||
        !Array.isArray(backup.memories)
    ) {

        throw new Error(
            "Этот файл не является подходящей " +
            "резервной копией календаря."
        );

    }

    const records = [];

    const dates = new Set();

    for (const item of backup.memories) {

        if (
            !item ||
            !isValidBackupDate(item.date) ||
            typeof item.text !== "string" ||
            dates.has(item.date)
        ) {

            throw new Error(
                "В копии обнаружены " +
                "некорректные записи."
            );

        }

        dates.add(item.date);

        const photo = await restoreBackupPhoto(
            item.photo
        );

        if (!photo && !item.text.trim()) {

            throw new Error(
                "В копии обнаружено " +
                "пустое воспоминание."
            );

        }

        records.push({

            date: item.date,

            text: item.text,

            photo: photo,

            createdAt:
                Number.isFinite(item.createdAt)
                    ? item.createdAt
                    : Date.now(),

            updatedAt:
                Number.isFinite(item.updatedAt)
                    ? item.updatedAt
                    : Date.now()

        });

    }

    return records;

}

// =========================
// Выбор файла
// =========================

importButton.addEventListener("click", () => {

    if (backupBusy) return;

    backupFileInput.value = "";

    backupFileInput.click();

});

// =========================
// Восстановление
// =========================

backupFileInput.addEventListener(
    "change",
    async () => {

        const file = backupFileInput.files[0];

        if (!file || backupBusy) return;

        setBackupBusy(true);

        showBackupStatus(
            "Проверяем резервную копию..."
        );

        try {

            let backup;

            try {

                backup = JSON.parse(
                    await file.text()
                );

            } catch {

                throw new Error(
                    "Не удалось прочитать файл. " +
                    "Возможно, он повреждён."
                );

            }

            const records = await validateBackup(
                backup
            );

            if (records.length === 0) {

                showBackupStatus(
                    "В этой копии нет воспоминаний."
                );

                return;

            }

            const confirmed = confirm(

                "Найдено " +
                records.length + " " +
                memoryWord(records.length) +
                ".\n\n" +

                "Восстановить их?\n" +

                "Существующие записи " +
                "не будут удалены."

            );

            if (!confirmed) {

                showBackupStatus(
                    "Восстановление отменено."
                );

                return;

            }

            const recordsToSave = [];

            let added = 0;
            let replaced = 0;
            let skipped = 0;

            for (const record of records) {

                const existing = memories.get(
                    record.date
                );

                if (existing) {

                    const replace = confirm(

                        "За " +
                        formatMemoryDate(record.date) +
                        " уже есть воспоминание.\n\n" +

                        "На устройстве:\n" +
                        (
                            existing.text
                                ? existing.text.slice(0, 150)
                                : "Без текста"
                        ) +

                        (existing.photo
                            ? "\nЕсть фотография"
                            : "\nБез фотографии") +

                        "\n\nВ резервной копии:\n" +

                        (
                            record.text
                                ? record.text.slice(0, 150)
                                : "Без текста"
                        ) +

                        (record.photo
                            ? "\nЕсть фотография"
                            : "\nБез фотографии") +

                        "\n\nЗаменить воспоминание " +
                        "версией из копии?\n\n" +

                        "Отмена — оставить " +
                        "текущую версию."

                    );

                    if (!replace) {

                        skipped++;

                        continue;

                    }

                    replaced++;

                } else {

                    added++;

                }

                recordsToSave.push(record);

            }

            showBackupStatus(
                "Восстанавливаем воспоминания..."
            );

            // Сохраняем всё одной операцией

            if (recordsToSave.length > 0) {

                await memoryDB.saveMany(
                    recordsToSave
                );

            }

            // Обновляем данные приложения

            for (const record of recordsToSave) {

                if (photoUrls.has(record.date)) {

                    URL.revokeObjectURL(
                        photoUrls.get(record.date)
                    );

                    photoUrls.delete(record.date);

                }

                memories.set(
                    record.date,
                    record
                );

            }

            renderYear(displayedYear);

            if (!monthScreen.hidden) {

                renderPhotoMonth(
                    selectedYear,
                    selectedMonth
                );

            }

            updateStorageInfo();

            showBackupStatus(

                "Восстановление завершено. " +

                "Добавлено: " + added +

                ". Заменено: " + replaced +

                ". Оставлено без изменений: " +
                skipped + "."

            );

        } catch (error) {

            console.error(error);

            showBackupStatus(

                error.message ||
                "Не удалось восстановить копию.",

                true

            );

        } finally {

            setBackupBusy(false);

            backupFileInput.value = "";

        }

    }
);


// =========================
// Персонализация Attimi
// =========================

const APPEARANCE_KEY = "attimi-appearance";

const appearanceRoot =
    document.documentElement;

const themePalette =
    document.getElementById("theme-palette");

const customThemeColor =
    document.getElementById("custom-theme-color");

const themeOptions =
    document.querySelectorAll(".theme-option");

// =========================
// Готовые цвета
// =========================

const appearanceColors = [

    { name: "Малиновый", color: "#ec629d" },

    { name: "Персиковый", color: "#f59b72" },

    { name: "Лимонный", color: "#eac74e" },

    { name: "Фисташковый", color: "#a5be65" },

    { name: "Мятный", color: "#62bba9" },

    { name: "Голубой", color: "#75a9e9" },

    { name: "Лавандовый", color: "#a18be8" },

    { name: "Вишнёвый", color: "#c94e65" }

];

let appearance = {

    mode: "light",

    color: "#ec629d"

};

// =========================
// Проверка цвета
// =========================

function isAppearanceColor(value) {

    return (
        typeof value === "string" &&
        /^#[0-9a-fA-F]{6}$/.test(value)
    );

}

// =========================
// Преобразование цвета
// =========================

function appearanceHexToHsl(hex) {

    const r =
        parseInt(hex.slice(1, 3), 16) / 255;

    const g =
        parseInt(hex.slice(3, 5), 16) / 255;

    const b =
        parseInt(hex.slice(5, 7), 16) / 255;

    const max = Math.max(r, g, b);

    const min = Math.min(r, g, b);

    const delta = max - min;

    let h = 0;

    let s = 0;

    const l = (max + min) / 2;

    if (delta !== 0) {

        s = delta /
            (1 - Math.abs(2 * l - 1));

        switch (max) {

            case r:

                h = ((g - b) / delta) % 6;

                break;

            case g:

                h = (b - r) / delta + 2;

                break;

            case b:

                h = (r - g) / delta + 4;

                break;

        }

        h *= 60;

        if (h < 0) h += 360;

    }

    return {

        h: Math.round(h),

        s: Math.round(s * 100),

        l: Math.round(l * 100)

    };

}

// =========================
// Контрастный цвет текста
// =========================

function getAppearanceTextColor(hex) {

    const channels = [

        parseInt(hex.slice(1, 3), 16),

        parseInt(hex.slice(3, 5), 16),

        parseInt(hex.slice(5, 7), 16)

    ].map(value => {

        const channel = value / 255;

        return channel <= 0.04045

            ? channel / 12.92

            : Math.pow(
                (channel + 0.055) / 1.055,
                2.4
            );

    });

    const luminance =

        channels[0] * 0.2126 +

        channels[1] * 0.7152 +

        channels[2] * 0.0722;

    const whiteContrast =
        1.05 / (luminance + 0.05);

    const blackContrast =
        (luminance + 0.05) / 0.05;

    return whiteContrast > blackContrast

        ? "#ffffff"

        : "#000000";

}

// =========================
// Применение оформления
// =========================

function applyAppearance() {

    const color = appearance.color;

    const dark =
        appearance.mode === "dark";

    const { h, s } =
        appearanceHexToHsl(color);

    const secondaryHue =
        (h + 35) % 360;

    const saturation =
        Math.min(s, 85);

    appearanceRoot.dataset.theme =
        appearance.mode;

    
const variables = {

    "--accent": color,

    "--on-accent":
        getAppearanceTextColor(color),

    "--background": dark
    ? "#121116"
    : "#fffdfc",

    "--accent-soft": dark

        ? `hsl(${h}, ${saturation}%, 38%)`

        : `hsl(${h}, ${saturation}%, 72%)`,

    "--accent-secondary": dark

        ? `hsl(${secondaryHue}, ${saturation}%, 30%)`

        : `hsl(${secondaryHue}, ${saturation}%, 76%)`,

    "--accent-ink": dark

        ? `hsl(${h}, ${saturation}%, 85%)`

        : `hsl(${h}, ${saturation}%, 23%)`,

    "--surface-soft": dark

        ? `hsl(${h}, ${saturation * 0.3}%, 17%)`

        : `hsl(${h}, ${saturation * 0.5}%, 91%)`,

    "--surface-solid": dark

        ? `hsl(${h}, ${saturation * 0.2}%, 16%)`

        : "#ffffff",

    "--glow-primary":
    `hsl(${h}, ${saturation}%, ${dark ? 39 : 70}%)`,

"--glow-secondary":
    `hsl(${secondaryHue}, ${saturation}%, ${dark ? 32 : 75}%)`,

"--glow-third":
    `hsl(${(h + 320) % 360}, ${saturation}%, ${dark ? 29 : 76}%)`,

    "--glass": dark

        ? `linear-gradient(
            145deg,
            hsla(${h}, ${saturation * 0.5}%, 65%, 0.19),
            rgba(255, 255, 255, 0.045)
        )`

        : `linear-gradient(
            145deg,
            rgba(255, 255, 255, 0.46),
            rgba(255, 255, 255, 0.12)
        )`,

    "--glass-border": dark

        ? "rgba(255, 255, 255, 0.22)"

        : "rgba(255, 255, 255, 0.65)"

};


    for (
        const [name, value]
        of Object.entries(variables)
    ) {

        appearanceRoot.style.setProperty(
            name,
            value
        );

    }

    // Цвет системной области

    const themeMeta =
        document.querySelector(
            'meta[name="theme-color"]'
        );

    if (themeMeta) {

        themeMeta.setAttribute(

            "content",

            variables["--background"]

        );

    }

    updateAppearanceControls();

}

// =========================
// Сохранение оформления
// =========================

function saveAppearance() {

    try {

        localStorage.setItem(

            APPEARANCE_KEY,

            JSON.stringify(appearance)

        );

    } catch (error) {

        console.warn(
            "Не удалось сохранить оформление",
            error
        );

    }

}

// =========================
// Обновление элементов
// =========================

function updateAppearanceControls() {

    themeOptions.forEach(button => {

        const active =
            button.dataset.mode ===
            appearance.mode;

        button.classList.toggle(
            "active",
            active
        );

        button.setAttribute(
            "aria-pressed",
            String(active)
        );

    });

    themePalette
        .querySelectorAll(".theme-color-button")
        .forEach(button => {

            const active =
                button.dataset.color ===
                appearance.color.toLowerCase();

            button.classList.toggle(
                "active",
                active
            );

            button.setAttribute(
                "aria-pressed",
                String(active)
            );

        });

    customThemeColor.value =
        appearance.color;

}

// =========================
// Создание палитры
// =========================

function renderAppearancePalette() {

    themePalette.replaceChildren();

    for (const item of appearanceColors) {

        const button =
            document.createElement("button");

        button.type = "button";

        button.className =
            "theme-color-button";

        button.dataset.color =
            item.color;

        button.style.setProperty(
            "--swatch",
            item.color
        );

        button.style.setProperty(

            "--swatch-text",

            getAppearanceTextColor(item.color)

        );

        button.setAttribute(
            "aria-label",
            item.name
        );

        button.title = item.name;

        button.addEventListener(
            "click",
            () => {

                appearance.color =
                    item.color;

                applyAppearance();

                saveAppearance();

            }
        );

        themePalette.appendChild(button);

    }

}

// =========================
// Переключение оформления
// =========================

themeOptions.forEach(button => {

    button.addEventListener(
        "click",
        () => {

            appearance.mode =
                button.dataset.mode === "dark"

                    ? "dark"

                    : "light";

            applyAppearance();

            saveAppearance();

        }
    );

});

// =========================
// Собственный цвет
// =========================

customThemeColor.addEventListener(
    "input",
    event => {

        const color =
            event.target.value;

        if (!isAppearanceColor(color)) {

            return;

        }

        appearance.color =
            color.toLowerCase();

        applyAppearance();

    }
);

customThemeColor.addEventListener(
    "change",
    saveAppearance
);

// =========================
// Загрузка оформления
// =========================

function initializeAppearance() {

    try {

        const saved = JSON.parse(

            localStorage.getItem(
                APPEARANCE_KEY
            )

        );

        if (saved) {

            appearance.mode =
                saved.mode === "dark"

                    ? "dark"

                    : "light";

            if (
                isAppearanceColor(saved.color)
            ) {

                appearance.color =
                    saved.color.toLowerCase();

            }

        }

    } catch (error) {

        // Используем стандартное оформление

    }

    renderAppearancePalette();

    applyAppearance();

}

initializeAppearance();
