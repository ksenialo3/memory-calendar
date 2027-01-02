
// =========================
// Основные данные
// =========================

let today = new Date();

let currentYear = today.getFullYear();

let displayedYear = currentYear;

const MIN_YEAR = 1900;

const monthNames = [
    "Январь",
    "Февраль",
    "Март",
    "Апрель",
    "Май",
    "Июнь",
    "Июль",
    "Август",
    "Сентябрь",
    "Октябрь",
    "Ноябрь",
    "Декабрь"
];

// =========================
// Элементы интерфейса
// =========================

const yearTitle = document.getElementById(
    "current-year"
);

const yearCalendar = document.getElementById(
    "year-calendar"
);

const yearScreen = document.getElementById(
    "year-screen"
);

const monthScreen = document.getElementById(
    "month-screen"
);

const monthPhotoGrid = document.getElementById(
    "month-photo-grid"
);

const monthWeekdays = document.getElementById(
    "month-weekdays"
);

const selectedMonthName = document.getElementById(
    "selected-month-name"
);

const selectedMonthYear = document.getElementById(
    "selected-month-year"
);

const monthCounter = document.getElementById(
    "month-counter"
);

const backToYear = document.getElementById(
    "back-to-year"
);

const gestureArea = document.getElementById(
    "month-gesture-area"
);

const latestMemory = document.getElementById(
    "latest-memory"
);

const latestMemoryContent = document.getElementById(
    "latest-memory-content"
);

// =========================
// Состояние приложения
// =========================

let selectedMonth = today.getMonth();

let selectedYear = currentYear;

// Доступные масштабы

const scaleLevels = [7, 5, 3, 1];

let scaleIndex = 0;

// =========================
// Формирование даты
// =========================

function getDateKey(year, month, day) {

    const formattedMonth = String(month + 1)
        .padStart(2, "0");

    const formattedDay = String(day)
        .padStart(2, "0");

    return `${year}-${formattedMonth}-${formattedDay}`;
}

let todayKey = getDateKey(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
);

// =========================
// Годовой календарь
// =========================

function renderYear(year) {

    displayedYear = year;

    yearTitle.textContent = year;

    yearCalendar.innerHTML = "";

    for (let month = 0; month < 12; month++) {

        yearCalendar.appendChild(
            createMonth(year, month)
        );

    }
}

function createMonth(year, month) {

    const monthElement = document.createElement("div");

    monthElement.className = "month";
    monthElement.dataset.month = month;

    const title = document.createElement("h2");

    title.className = "month-title";
    title.textContent = monthNames[month];

    monthElement.appendChild(title);

    const grid = document.createElement("div");

    grid.className = "month-grid";

    const firstDay = new Date(year, month, 1);

    const startOffset =
        (firstDay.getDay() + 6) % 7;

    const daysInMonth = new Date(
        year,
        month + 1,
        0
    ).getDate();

    // Пустые ячейки

    for (let i = 0; i < startOffset; i++) {

        const empty = document.createElement("div");

        empty.className = "day empty";

        grid.appendChild(empty);

    }

    // Дни месяца

    for (let day = 1; day <= daysInMonth; day++) {

        const element = document.createElement("div");

        const dateKey = getDateKey(year, month, day);

        element.className = "day";
        element.textContent = day;
        element.dataset.date = dateKey;

        if (dateKey === todayKey) {

            element.classList.add("today");

        }

        if (dateKey > todayKey) {

            element.classList.add("future");

        }

        grid.appendChild(element);

    }

    monthElement.appendChild(grid);

    return monthElement;
}

// =========================
// Открытие месяца
// =========================

function openMonth(year, month) {

    selectedYear = year;
    selectedMonth = month;

    // При входе из годового календаря
    // устанавливаем стандартный масштаб

    scaleIndex = 0;

    yearScreen.hidden = true;
    monthScreen.hidden = false;

    renderPhotoMonth(year, month);

    window.scrollTo(0, 0);

}

// =========================
// Возвращение к году
// =========================

function openYear() {

    renderYear(selectedYear);

    monthScreen.hidden = true;
    yearScreen.hidden = false;

    window.scrollTo(0, 0);

}

backToYear.addEventListener("click", openYear);

// =========================
// Нажатие на месяц
// =========================

yearCalendar.addEventListener("click", (event) => {

    const monthElement = event.target.closest(".month");

    if (!monthElement) return;

    const month = Number(monthElement.dataset.month);

    openMonth(displayedYear, month);

});

// =========================
// Формирование фотокалендаря
// =========================

function renderPhotoMonth(year, month) {

    const columns = scaleLevels[scaleIndex];

    selectedMonthName.textContent = monthNames[month];

    selectedMonthYear.textContent = year;

    monthPhotoGrid.innerHTML = "";

    monthPhotoGrid.style.setProperty(
        "--columns",
        columns
    );

    // Дни недели показываем
    // только в стандартном масштабе

    monthWeekdays.hidden = columns !== 7;

    const firstDay = new Date(year, month, 1);

    const startOffset =
        (firstDay.getDay() + 6) % 7;

    const daysInMonth = new Date(
        year,
        month + 1,
        0
    ).getDate();

    // Пустые ячейки нужны
    // только для обычного календаря

    if (columns === 7) {

        for (let i = 0; i < startOffset; i++) {

            const empty = document.createElement("div");

            empty.className = "photo-day empty";

            monthPhotoGrid.appendChild(empty);

        }

    }

    // Дни месяца

    for (let day = 1; day <= daysInMonth; day++) {

        const dateKey = getDateKey(year, month, day);

        const cell = document.createElement("button");

        cell.type = "button";
        cell.className = "photo-day";
        cell.dataset.date = dateKey;

        cell.setAttribute(
            "aria-label",
            new Date(year, month, day)
                .toLocaleDateString("ru-RU", {
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                })
        );

        const number = document.createElement("span");

        number.className = "photo-day-number";
        number.textContent = day;

        cell.appendChild(number);

        // Сегодняшний день

        if (dateKey === todayKey) {

            cell.classList.add("today");

        }

        // Будущие дни

        if (dateKey > todayKey) {

            cell.classList.add("future");
            cell.disabled = true;

        }

        monthPhotoGrid.appendChild(cell);

    }

    monthCounter.textContent =
        `0 из ${daysInMonth}`;


    renderLatestMemory();

}

// =========================
// Изменение масштаба
// =========================

function setScale(newIndex) {

    const safeIndex = Math.max(
        0,
        Math.min(scaleLevels.length - 1, newIndex)
    );

    if (safeIndex === scaleIndex) return;

    // Запоминаем положение экрана

    const oldScroll = window.scrollY;

    scaleIndex = safeIndex;

    renderPhotoMonth(
        selectedYear,
        selectedMonth
    );

    window.scrollTo(0, oldScroll);

    animateGrid();

}

// =========================
// Анимация фотосетки
// =========================

function animateGrid() {

    if (
        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches
    ) return;

    monthPhotoGrid.getAnimations()
        .forEach(animation => animation.cancel());

    monthPhotoGrid.animate(
        [
            {
                opacity: 0.65,
                transform: "scale(0.985)"
            },
            {
                opacity: 1,
                transform: "scale(1)"
            }
        ],
        {
            duration: 180,
            easing: "ease-out"
        }
    );

}

// =========================
// Переключение месяцев
// =========================


function changeMonth(direction) {

    const nextDate = new Date(
        selectedYear,
        selectedMonth + direction,
        1
    );

    const nextYear = nextDate.getFullYear();

    if (
        nextYear < MIN_YEAR ||
        nextYear > currentYear + 1
    ) return;

    selectedYear = nextYear;
    selectedMonth = nextDate.getMonth();

    renderPhotoMonth(
        selectedYear,
        selectedMonth
    );

    window.scrollTo(0, 0);

    if (
        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches
    ) return;

    monthPhotoGrid.getAnimations()
        .forEach(animation => animation.cancel());

    monthPhotoGrid.animate(
        [
            {
                opacity: 0.4,
                transform: `translateX(${direction * 20}px)`
            },
            {
                opacity: 1,
                transform: "translateX(0)"
            }
        ],
        {
            duration: 200,
            easing: "ease-out"
        }
    );

}


// =========================
// Управление касаниями
// =========================

let gesture = null;

let suppressClickUntil = 0;

function getTouchDistance(touches) {

    const first = touches[0];
    const second = touches[1];

    return Math.hypot(
        second.clientX - first.clientX,
        second.clientY - first.clientY
    );

}

// =========================
// Начало касания
// =========================

gestureArea.addEventListener(
    "touchstart",
    (event) => {

        if (event.touches.length === 2) {

            gesture = {
                type: "pinch",
                distance: getTouchDistance(
                    event.touches
                ),
                startScale: scaleIndex
       };

            if (event.cancelable) {

                event.preventDefault();

            }

            return;

        }

        if (event.touches.length === 1) {

            gesture = {
                type: "swipe",
                x: event.touches[0].clientX,
                y: event.touches[0].clientY
            };

        } else {

            gesture = null;

        }

    },
    { passive: false }
);

// =========================
// Движение пальцев
// =========================


gestureArea.addEventListener(
    "touchmove",
    (event) => {

        if (!gesture) return;

        // Масштабирование двумя пальцами

        if (gesture.type === "pinch") {

            if (event.cancelable) {

                event.preventDefault();

            }

            if (event.touches.length !== 2) return;

            const distance = getTouchDistance(
                event.touches
            );

            const ratio = distance / gesture.distance;

            const steps = Math.round(
                Math.log(ratio) / Math.log(1.6)
            );

            const targetScale =
                gesture.startScale + steps;

            setScale(targetScale);

            return;

        }

        // Горизонтальное смахивание

        if (
            gesture.type === "swipe" &&
            event.touches.length === 1
        ) {

            const dx =
                event.touches[0].clientX - gesture.x;

            const dy =
                event.touches[0].clientY - gesture.y;

            if (
                Math.abs(dx) > 15 &&
                Math.abs(dx) > Math.abs(dy) * 1.5
            ) {

                if (event.cancelable) {

                    event.preventDefault();

                }

            }

        }

    },
    { passive: false }
);


// =========================
// Завершение касания
// =========================

gestureArea.addEventListener(
    "touchend",
    (event) => {

        if (!gesture) return;

        if (gesture.type === "pinch") {

            suppressClickUntil =
                Date.now() + 350;

            if (event.touches.length === 0) {

                gesture = null;

            }

            return;

        }

        if (
            gesture.type === "swipe" &&
            event.touches.length === 0
        ) {

            const touch = event.changedTouches[0];

            const dx = touch.clientX - gesture.x;

            const dy = touch.clientY - gesture.y;

            // Смахивание должно быть
            // преимущественно горизонтальным

            if (
                Math.abs(dx) > 65 &&
                Math.abs(dx) > Math.abs(dy) * 1.5
            ) {

                suppressClickUntil =
                    Date.now() + 350;

                if (dx < 0) {

                    changeMonth(1);

                } else {

                    changeMonth(-1);

                }

            }

            gesture = null;

        }

    }
);

// =========================
// Отмена касания
// =========================

gestureArea.addEventListener(
    "touchcancel",
    () => {

        gesture = null;

        suppressClickUntil =
            Date.now() + 350;

    }
);

// =========================
// Защита от случайного нажатия
// после масштабирования
// =========================

gestureArea.addEventListener(
    "click",
    (event) => {

        if (Date.now() < suppressClickUntil) {

            event.preventDefault();

            event.stopImmediatePropagation();

        }

    },
    true
);

// =========================
// Последнее воспоминание
// =========================

function renderLatestMemory() {

    const columns = scaleLevels[scaleIndex];

    const firstDate = getDateKey(
        selectedYear,
        selectedMonth,
        1
    );

    const isFutureMonth = firstDate > todayKey;

    // Скрываем блок при увеличении
    // и в будущих месяцах

    latestMemory.hidden =
        columns !== 7 || isFutureMonth;

    if (latestMemory.hidden) return;

    // Временное состояние.
    // Позже подключим базу данных.

    latestMemoryContent.innerHTML = `
        <div class="latest-memory-empty">
            Здесь появится последнее
            воспоминание месяца.
        </div>
    `;

}

// =========================
// Запуск приложения
// =========================

renderYear(currentYear);

// Блокировка системного масштабирования

document.addEventListener(
    "touchmove",
    (event) => {

        if (
            event.touches.length > 1 &&
            event.cancelable
        ) {

            event.preventDefault();

        }

    },
    { passive: false }
);

// Дополнительная защита для Сафари

["gesturestart", "gesturechange", "gestureend"]
    .forEach(type => {

        document.addEventListener(
            type,
            (event) => {

                if (event.cancelable) {

                    event.preventDefault();

                }

            },
            { passive: false }
        );

    });


// =========================
// Выбор календарного года
// =========================

function chooseYear() {

    const value = prompt(

        "Выбери год от " +
        MIN_YEAR +
        " до " +
        (currentYear + 1),

        String(displayedYear)

    );

    if (value === null) return;

    const year = Number(value.trim());

    if (
        !Number.isInteger(year) ||
        year < MIN_YEAR ||
        year > currentYear + 1
    ) {

        alert("Выбери доступный календарный год.");

        return;

    }

    renderYear(year);

    window.scrollTo(0, 0);

}

yearTitle.style.cursor = "pointer";

yearTitle.setAttribute(
    "role",
    "button"
);

yearTitle.setAttribute(
    "tabindex",
    "0"
);

yearTitle.setAttribute(
    "aria-label",
    "Выбрать календарный год"
);

yearTitle.addEventListener(
    "click",
    chooseYear
);

yearTitle.addEventListener(
    "keydown",
    event => {

        if (
            event.key === "Enter" ||
            event.key === " "
        ) {

            event.preventDefault();

            chooseYear();

        }

    }
);


// =========================
// Автоматическое обновление даты
// =========================

function refreshCurrentDate() {

    const now = new Date();

    const newTodayKey = getDateKey(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    if (newTodayKey === todayKey) return;

    const previousYear = currentYear;

    today = now;

    currentYear = now.getFullYear();

    todayKey = newTodayKey;

    // Если наступил новый год
    // и открыт актуальный годовой календарь

    if (
        currentYear !== previousYear &&
        displayedYear === previousYear &&
        !yearScreen.hidden
    ) {

        displayedYear = currentYear;

    }

    // Обновляем календарь

    renderYear(displayedYear);

    if (!monthScreen.hidden) {

        renderPhotoMonth(
            selectedYear,
            selectedMonth
        );

    }

    // Обновляем доступные даты
    // в открытом редакторе

    if (
        typeof refreshMemoryDateOptions === "function"
    ) {

        refreshMemoryDateOptions();

    }

}

// Проверяем дату каждую секунду

setInterval(
    refreshCurrentDate,
    1000
);

// Проверяем при возвращении в приложение

document.addEventListener(

    "visibilitychange",

    () => {

        if (
            document.visibilityState === "visible"
        ) {

            refreshCurrentDate();

        }

    }

);

window.addEventListener(

    "pageshow",

    refreshCurrentDate

);

window.addEventListener(

    "focus",

    refreshCurrentDate

);


// =========================
// Перелистывание годов
// =========================

function changeYear(direction) {

    const nextYear = displayedYear + direction;

    if (
        nextYear < MIN_YEAR ||
        nextYear > currentYear + 1
    ) return;

    renderYear(nextYear);

    window.scrollTo(0, 0);

    if (
        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches
    ) return;

    yearCalendar.getAnimations()
        .forEach(animation => animation.cancel());

    yearCalendar.animate(
        [
            {
                opacity: 0.4,
                transform: `translateX(${direction * 20}px)`
            },
            {
                opacity: 1,
                transform: "translateX(0)"
            }
        ],
        {
            duration: 200,
            easing: "ease-out"
        }
    );

}

// =========================
// Управление жестами года
// =========================

let yearGesture = null;

let yearSuppressClickUntil = 0;

// Начало касания

yearScreen.addEventListener(
    "touchstart",
    event => {

        if (
            event.touches.length !== 1 ||
            event.target.closest("button")
        ) {

            yearGesture = null;

            return;

        }

        yearGesture = {

            x: event.touches[0].clientX,

            y: event.touches[0].clientY

        };

    },
    { passive: true }
);

// Движение пальца

yearScreen.addEventListener(
    "touchmove",
    event => {

        if (!yearGesture) return;

        if (event.touches.length !== 1) {

            yearGesture = null;

            return;

        }

        const dx =
            event.touches[0].clientX -
            yearGesture.x;

        const dy =
            event.touches[0].clientY -
            yearGesture.y;

        if (
            Math.abs(dx) > 15 &&
            Math.abs(dx) > Math.abs(dy) * 1.5
        ) {

            if (event.cancelable) {

                event.preventDefault();

            }

        }

    },
    { passive: false }
);

// Завершение касания

yearScreen.addEventListener(
    "touchend",
    event => {

        if (!yearGesture) return;

        if (event.touches.length !== 0) {

            yearGesture = null;

            return;

        }

        const touch = event.changedTouches[0];

        const dx =
            touch.clientX - yearGesture.x;

        const dy =
            touch.clientY - yearGesture.y;

        yearGesture = null;

        if (
            Math.abs(dx) > 65 &&
            Math.abs(dx) > Math.abs(dy) * 1.5
        ) {

            yearSuppressClickUntil =
                Date.now() + 350;

            changeYear(dx < 0 ? 1 : -1);

        }

    }
);

// Отмена касания

yearScreen.addEventListener(
    "touchcancel",
    () => {

        yearGesture = null;

    }
);

// Защита от случайного открытия месяца
// или окна выбора года после смахивания

yearScreen.addEventListener(
    "click",
    event => {

        if (
            Date.now() < yearSuppressClickUntil
        ) {

            event.preventDefault();

            event.stopImmediatePropagation();

        }

    },
    true
);
