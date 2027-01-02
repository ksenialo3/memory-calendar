
// =========================
// Элементы экрана воспоминания
// =========================

const memoryScreen = document.getElementById("memory-screen");
const memoryDate = document.getElementById("memory-date");
const memoryText = document.getElementById("memory-text");
const memoryHeading = document.getElementById("memory-heading");
const memoryError = document.getElementById("memory-error");

const photoPreview = document.getElementById("memory-photo-preview");
const photoPlaceholder = document.getElementById("photo-placeholder");
const removePhotoButton = document.getElementById("remove-photo");

const cameraInput = document.getElementById("camera-input");
const galleryInput = document.getElementById("gallery-input");

const saveMemoryButton = document.getElementById("save-memory");
const saveMemoryTop = document.getElementById("save-memory-top");

// =========================
// Состояние воспоминаний
// =========================

const memories = new Map();
const photoUrls = new Map();

let selectedPhoto = null;
let previewUrl = null;
let returnScreen = "year";
let returnScroll = 0;
let originalDate = null;
let initialText = "";
let initialPhoto = null;

let savingMemory = false;
let processingPhoto = false;
let databaseReady = false;

// =========================
// Вспомогательные функции
// =========================

function formatMemoryDate(date) {

    return new Date(date + "T12:00:00")
        .toLocaleDateString("ru-RU", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });

}

function showMemoryError(message) {

    memoryError.textContent = message;
    memoryError.hidden = !message;

}

function updateSaveButtons() {

    const disabled =
        !databaseReady ||
        savingMemory ||
        processingPhoto;

    saveMemoryButton.disabled = disabled;
    saveMemoryTop.disabled = disabled;

}

function getMemoryPhotoUrl(memory) {

    if (!memory.photo) return null;

    if (!photoUrls.has(memory.date)) {

        photoUrls.set(
            memory.date,
            URL.createObjectURL(memory.photo)
        );

    }

    return photoUrls.get(memory.date);

}

// =========================
// Открытие формы
// =========================
function populateMemoryDates(minDate, maxDate) {

    memoryDate.replaceChildren();

    const start = new Date(minDate + "T12:00:00");
    const end = new Date(maxDate + "T12:00:00");

    for (
        let date = new Date(end);
        date >= start;
        date.setDate(date.getDate() - 1)
    ) {

        const key = getDateKey(
            date.getFullYear(),
            date.getMonth(),
            date.getDate()
        );

        const option = document.createElement("option");

        option.value = key;
        option.textContent = formatMemoryDate(key);

        memoryDate.appendChild(option);

    }

}


// =========================
// Доступный диапазон дат
// =========================

function updateMemoryDateBounds() {

    let minDate = getDateKey(
        displayedYear,
        0,
        1
    );

    let maxDate = getDateKey(
        displayedYear,
        11,
        31
    );

    // Если редактор открыт из месяца,
    // ограничиваем даты этим месяцем

    if (returnScreen === "month") {

        minDate = getDateKey(
            selectedYear,
            selectedMonth,
            1
        );

        const lastDay = new Date(
            selectedYear,
            selectedMonth + 1,
            0
        ).getDate();

        maxDate = getDateKey(
            selectedYear,
            selectedMonth,
            lastDay
        );

    }

    // Исключаем будущие даты

    if (maxDate > todayKey) {

        maxDate = todayKey;

    }

    memoryDate.min = minDate;
    memoryDate.max = maxDate;

}

// =========================
// Обновление дат в редакторе
// =========================

function refreshMemoryDateOptions() {

    if (
        memoryScreen.hidden ||
        savingMemory ||
        processingPhoto ||
        originalDate
    ) return;

    const previousDate = memoryDate.value;

    updateMemoryDateBounds();

    populateMemoryDates(
        memoryDate.min,
        memoryDate.max
    );

    // Сохраняем выбранную дату,
    // не затрагивая текст и фотографию

    if (
        previousDate >= memoryDate.min &&
        previousDate <= memoryDate.max
    ) {

        memoryDate.value = previousDate;

    } else {

        memoryDate.value = memoryDate.max;

    }

}


function openMemoryEditor(date) {

    refreshCurrentDate();

    if (!databaseReady) {

        alert(
            "Хранилище воспоминаний пока недоступно."
        );

        return;

    }

    if (date > todayKey) {

        alert(
            "Воспоминания можно создавать " +
            "только за прошедшие дни и сегодня."
        );

        return;

    }

    returnScreen = monthScreen.hidden
        ? "year"
        : "month";

    returnScroll = window.scrollY;

    updateMemoryDateBounds();

    populateMemoryDates(
        memoryDate.min,
        memoryDate.max
    );

    loadMemoryDraft(date);

    yearScreen.hidden = true;
    monthScreen.hidden = true;
    memoryScreen.hidden = false;

    window.scrollTo(0, 0);

}

function loadMemoryDraft(date) {

    const existing = memories.get(date);

    originalDate = existing ? date : null;

    memoryDate.value = date;
    memoryDate.disabled = Boolean(existing);

    memoryText.value = existing?.text || "";

    selectedPhoto = existing?.photo || null;

    initialText = memoryText.value;
    initialPhoto = selectedPhoto;

    memoryHeading.textContent = existing
        ? "Редактировать воспоминание"
        : "Новое воспоминание";

    cameraInput.value = "";
    galleryInput.value = "";

    showMemoryError("");

    renderPhotoPreview();
    updateSaveButtons();

}

// =========================
// Закрытие формы
// =========================

function closeMemoryEditor(force = false) {

    if (savingMemory || processingPhoto) return;

    const changed =
        memoryText.value !== initialText ||
        selectedPhoto !== initialPhoto;

    if (!force && changed) {

        const confirmed = confirm(
            "Закрыть без сохранения изменений?"
        );

        if (!confirmed) return;

    }

    if (previewUrl) {

        URL.revokeObjectURL(previewUrl);
        previewUrl = null;

    }

    photoPreview.removeAttribute("src");

    selectedPhoto = null;
    initialPhoto = null;

    memoryScreen.hidden = true;

    yearScreen.hidden = returnScreen !== "year";
    monthScreen.hidden = returnScreen !== "month";

    window.scrollTo(0, returnScroll);

}

document.getElementById("close-memory")
    .addEventListener("click", () => closeMemoryEditor());

// =========================
// Кнопки создания
// =========================


document.getElementById("create-memory")
    .addEventListener("click", () => {

        refreshCurrentDate();

        // Будущий год

        if (displayedYear > currentYear) {

            alert(
                "Этот год ещё не наступил."
            );

            return;

        }

        // Текущий год

        if (displayedYear === currentYear) {

            openMemoryEditor(todayKey);

            return;

        }

        // Прошедший год

        const date = getDateKey(
            displayedYear,
            11,
            31
        );

        openMemoryEditor(date);

    });

document.getElementById("create-month-memory")
    .addEventListener("click", () => {

        refreshCurrentDate();

        const firstDate = getDateKey(
            selectedYear,
            selectedMonth,
            1
        );

        if (firstDate > todayKey) {

            alert("Этот месяц ещё не наступил.");
            return;

        }

        const isCurrentMonth =
            selectedYear === today.getFullYear() &&
            selectedMonth === today.getMonth();

        const date = isCurrentMonth
            ? todayKey
            : firstDate;

        openMemoryEditor(date);

    });

// =========================
// Нажатие на день
// =========================

monthPhotoGrid.addEventListener("click", (event) => {

    const cell = event.target.closest(".photo-day");

    if (!cell || !cell.dataset.date || cell.disabled) return;

    const date = cell.dataset.date;

    if (memories.has(date)) {

        openMemoryCard(date);

    } else {

        openMemoryEditor(date);

    }

});

// =========================
// Изменение даты
// =========================

memoryDate.addEventListener("change", () => {

    const date = memoryDate.value;

    if (
        !date ||
        date < memoryDate.min ||
        date > memoryDate.max
    ) {

        showMemoryError("Выбери доступную дату.");
        return;

    }

    if (memories.has(date)) {

        showMemoryError(
            "За этот день уже есть воспоминание. Выбери другую дату."
        );

        return;

    }

    showMemoryError("");

});

// =========================
// Камера и галерея
// =========================

document.getElementById("choose-camera")
    .addEventListener("click", () => {

        if (!processingPhoto && !savingMemory) {

            cameraInput.click();

        }

    });

document.getElementById("choose-gallery")
    .addEventListener("click", () => {

        if (!processingPhoto && !savingMemory) {

            galleryInput.click();

        }

    });

photoPlaceholder.addEventListener("click", () => {

    if (!processingPhoto && !savingMemory) {

        galleryInput.click();

    }

});

cameraInput.addEventListener("change", handlePhoto);
galleryInput.addEventListener("change", handlePhoto);

// =========================
// Оптимизация фотографии
// =========================

async function optimizePhoto(file) {

    const url = URL.createObjectURL(file);

    try {

        const image = new Image();

        await new Promise((resolve, reject) => {

            image.onload = resolve;
            image.onerror = reject;
            image.src = url;

        });

        const maxSize = 1600;

        const ratio = Math.min(
            1,
            maxSize / Math.max(
                image.naturalWidth,
                image.naturalHeight
            )
        );

        const canvas = document.createElement("canvas");

        canvas.width = Math.max(
            1,
            Math.round(image.naturalWidth * ratio)
        );

        canvas.height = Math.max(
            1,
            Math.round(image.naturalHeight * ratio)
        );

        const context = canvas.getContext("2d");

        context.fillStyle = "#ffffff";

        context.fillRect(
            0,
            0,
            canvas.width,
            canvas.height
        );

        context.drawImage(
            image,
            0,
            0,
            canvas.width,
            canvas.height
        );

        return await new Promise((resolve, reject) => {

            canvas.toBlob(
                blob => {

                    if (blob) resolve(blob);

                    else reject(
                        new Error("Не удалось обработать фотографию")
                    );

                },
                "image/jpeg",
                0.85
            );

        });

    } finally {

        URL.revokeObjectURL(url);

    }

}

// =========================
// Загрузка фотографии
// =========================

async function handlePhoto(event) {

    const file = event.target.files[0];

    if (!file || processingPhoto || savingMemory) return;

    processingPhoto = true;

    updateSaveButtons();
    showMemoryError("");

    try {

        selectedPhoto = await optimizePhoto(file);

        renderPhotoPreview();

    } catch (error) {

        showMemoryError(
            "Не удалось открыть фотографию. Попробуй выбрать другое изображение."
        );

    } finally {

        processingPhoto = false;

        event.target.value = "";

        updateSaveButtons();

    }

}

// =========================
// Предварительный просмотр
// =========================

function renderPhotoPreview() {

    if (previewUrl) {

        URL.revokeObjectURL(previewUrl);
        previewUrl = null;

    }

    if (selectedPhoto) {

        previewUrl = URL.createObjectURL(selectedPhoto);

        photoPreview.src = previewUrl;

        photoPreview.hidden = false;
        photoPlaceholder.hidden = true;
        removePhotoButton.hidden = false;

    } else {

        photoPreview.removeAttribute("src");

        photoPreview.hidden = true;
        photoPlaceholder.hidden = false;
        removePhotoButton.hidden = true;

    }

}

removePhotoButton.addEventListener("click", () => {

    if (processingPhoto || savingMemory) return;

    selectedPhoto = null;

    renderPhotoPreview();

});

// =========================
// Сохранение воспоминания
// =========================

async function saveMemory() {

    if (
        !databaseReady ||
        savingMemory ||
        processingPhoto
    ) return;

    refreshCurrentDate();

updateMemoryDateBounds();

const date = memoryDate.value;
const text = memoryText.value.trim();

    if (
        !date ||
        date < memoryDate.min ||
        date > memoryDate.max
    ) {

        showMemoryError("Выбери доступную дату.");
        return;

    }

    if (!selectedPhoto && !text) {

        showMemoryError(
            "Добавь фотографию или напиши несколько слов."
        );

        return;

    }

    if (memories.has(date) && date !== originalDate) {

        showMemoryError(
            "За этот день уже сохранено воспоминание."
        );

        return;

    }

    const existing = memories.get(date);

    const memory = {
        date: date,
        text: text,
        photo: selectedPhoto,
        createdAt: existing?.createdAt || Date.now(),
        updatedAt: Date.now()
    };

    savingMemory = true;

    memoryDate.disabled = true;
    memoryText.readOnly = true;

    updateSaveButtons();

    showMemoryError("");

    try {

        await memoryDB.save(memory);

    } catch (error) {

        savingMemory = false;

        memoryDate.disabled = Boolean(originalDate);
        memoryText.readOnly = false;

        updateSaveButtons();

        showMemoryError(
            "Не удалось сохранить воспоминание. Проверь доступное место на устройстве и попробуй снова."
        );

        return;

    }

    // Обновляем сохранённые данные

    if (photoUrls.has(date)) {

        URL.revokeObjectURL(photoUrls.get(date));
        photoUrls.delete(date);

    }

    memories.set(date, memory);

    savingMemory = false;

    memoryText.readOnly = false;

    updateSaveButtons();

    renderYear(displayedYear);

    if (returnScreen === "month") {

        renderPhotoMonth(
            selectedYear,
            selectedMonth
        );

    }

    closeMemoryEditor(true);

}

saveMemoryButton.addEventListener("click", saveMemory);
saveMemoryTop.addEventListener("click", saveMemory);

// =========================
// Обновление годового календаря
// =========================

const originalRenderYear = renderYear;

renderYear = function (year) {

    originalRenderYear(year);

    yearCalendar.querySelectorAll(".day[data-date]")
        .forEach(day => {

            day.classList.toggle(
                "has-memory",
                memories.has(day.dataset.date)
            );

        });

};

// =========================
// Обновление фотокалендаря
// =========================

const originalRenderPhotoMonth = renderPhotoMonth;

renderPhotoMonth = function (year, month) {

    originalRenderPhotoMonth(year, month);

    let count = 0;

    monthPhotoGrid
        .querySelectorAll(".photo-day[data-date]")
        .forEach(cell => {

            const memory = memories.get(cell.dataset.date);

            if (!memory) return;

            count++;

            cell.classList.add("has-memory");

            if (memory.photo) {

                const image = document.createElement("img");

                image.src = getMemoryPhotoUrl(memory);
                image.alt = "";
                image.loading = "lazy";

                cell.prepend(image);

            } else {

                cell.classList.add("text-only");

                const icon = document.createElementNS(
                    "http://www.w3.org/2000/svg",
                    "svg"
                );

                icon.setAttribute("viewBox", "0 0 24 24");
                icon.setAttribute("class", "text-memory-icon");

                icon.innerHTML = `
                    <rect x="5" y="3"
                          width="14" height="18"
                          rx="1"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="1.5"/>
                    <path d="M8 8H16 M8 12H16 M8 16H13"
                          stroke="currentColor"
                          stroke-width="1.5"
                          stroke-linecap="round"/>
                `;

                cell.prepend(icon);

            }

        });

    const daysInMonth = new Date(
        year,
        month + 1,
        0
    ).getDate();


monthCounter.textContent =
    `${count} / ${daysInMonth}`;

const progressFill = document.getElementById(
    "month-progress-fill"
);

if (progressFill) {

    progressFill.style.width =
        `${count / daysInMonth * 100}%`;

}

};

// =========================
// Последнее воспоминание
// =========================

renderLatestMemory = function () {

    const columns = scaleLevels[scaleIndex];

    const firstDate = getDateKey(
        selectedYear,
        selectedMonth,
        1
    );

    latestMemory.hidden =
        columns !== 7 || firstDate > todayKey;

    latestMemoryContent.replaceChildren();

    latestMemoryContent.onclick = null;

    if (latestMemory.hidden) return;

    const prefix = firstDate.slice(0, 7);

    const monthMemories = Array.from(memories.values())

        .filter(memory => memory.date.startsWith(prefix))

        .sort((a, b) => b.date.localeCompare(a.date));

    const memory = monthMemories[0];

    if (!memory) {

        const empty = document.createElement("div");

        empty.className = "latest-memory-empty";

        empty.textContent =
            "У этого месяца ещё нет воспоминаний. Создай первое.";

        latestMemoryContent.appendChild(empty);

        latestMemoryContent.onclick = () => {

            document.getElementById(
                "create-month-memory"
            ).click();

        };

        return;

    }

    if (memory.photo) {

        const image = document.createElement("img");

        image.src = getMemoryPhotoUrl(memory);
        image.alt = "Последнее воспоминание месяца";

        latestMemoryContent.appendChild(image);

    } else {

        const note = document.createElement("div");

        note.className = "latest-memory-note";

        const paragraph = document.createElement("p");

        paragraph.textContent = memory.text;

        note.appendChild(paragraph);

        latestMemoryContent.appendChild(note);

    }

    const date = document.createElement("p");

    date.className = "latest-memory-date";
    date.textContent = formatMemoryDate(memory.date);

    latestMemoryContent.appendChild(date);

    if (memory.photo && memory.text) {

        const text = document.createElement("p");

        text.className = "latest-memory-text";
        text.textContent = memory.text;

        latestMemoryContent.appendChild(text);

    }

    latestMemoryContent.onclick = () => {

    openMemoryCard(memory.date);

};

};

// =========================
// Загрузка сохранённых данных
// =========================

async function initializeMemories() {

    updateSaveButtons();

    try {

        const savedMemories = await memoryDB.getAll();

        savedMemories.forEach(memory => {

            memories.set(memory.date, memory);

        });

        databaseReady = true;

        renderYear(displayedYear);

        if (!monthScreen.hidden) {

            renderPhotoMonth(
                selectedYear,
                selectedMonth
            );

        }

    } catch (error) {

        alert(
            "Не удалось открыть локальное хранилище воспоминаний."
        );

    } finally {

        updateSaveButtons();

    }

}

initializeMemories();
