
// =========================
// Основные данные
// =========================

const today = new Date();

const currentYear = today.getFullYear();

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

const weekDays = [
    "П", "В", "С", "Ч", "П", "С", "В"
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

const todayKey = getDateKey(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
);

// =========================
// Формирование календаря
// =========================

function renderYear(year) {

    yearTitle.textContent = year;
    yearCalendar.innerHTML = "";

    for (let month = 0; month < 12; month++) {

        const monthElement = createMonth(year, month);

        yearCalendar.appendChild(monthElement);

    }
}

// =========================
// Формирование месяца
// =========================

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

    // Первый день месяца

    const firstDay = new Date(year, month, 1);

    const startOffset = (firstDay.getDay() + 6) % 7;

    // Количество дней в месяце

    const daysInMonth = new Date(
        year,
        month + 1,
        0
    ).getDate();

    // Пустые ячейки перед началом месяца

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

        // Сегодняшний день

        if (dateKey === todayKey) {

            element.classList.add("today");

        }

        // Будущие дни

        if (dateKey > todayKey) {

            element.classList.add("future");

        }

        grid.appendChild(element);

    }

    monthElement.appendChild(grid);

    return monthElement;
}

// =========================
// Запуск приложения
// =========================

renderYear(currentYear);


// =========================
// Экран отдельного месяца
// =========================

const yearScreen = document.getElementById(
    "year-screen"
);

const monthScreen = document.getElementById(
    "month-screen"
);

const monthPhotoGrid = document.getElementById(
    "month-photo-grid"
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

// =========================
// Выбранный месяц и год
// =========================

let selectedMonth = today.getMonth();

let selectedYear = currentYear;

// =========================
// Открытие месяца
// =========================

function openMonth(year, month) {

    selectedYear = year;
    selectedMonth = month;

    renderPhotoMonth(year, month);

    yearScreen.hidden = true;
    monthScreen.hidden = false;

    window.scrollTo(0, 0);

}

// =========================
// Возвращение к году
// =========================

function openYear() {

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

    openMonth(currentYear, month);

});

// =========================
// Формирование фотокалендаря
// =========================

function renderPhotoMonth(year, month) {

    selectedMonthName.textContent = monthNames[month];

    selectedMonthYear.textContent = year;

    monthPhotoGrid.innerHTML = "";

    const firstDay = new Date(year, month, 1);

    const startOffset = (firstDay.getDay() + 6) % 7;

    const daysInMonth = new Date(
        year,
        month + 1,
        0
    ).getDate();

    // Пустые ячейки перед первым числом

    for (let i = 0; i < startOffset; i++) {

        const empty = document.createElement("div");

        empty.className = "photo-day empty";

        monthPhotoGrid.appendChild(empty);

    }

    // Ячейки календаря

    for (let day = 1; day <= daysInMonth; day++) {

        const dateKey = getDateKey(year, month, day);

        const cell = document.createElement("button");

        cell.type = "button";

        cell.className = "photo-day";

        cell.dataset.date = dateKey;

        cell.setAttribute(
            "aria-label",
            `${day} ${monthNames[month]}, ${year}`
        );

        // Число внутри ячейки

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

    // Счётчик воспоминаний

    monthCounter.textContent =
        `0 из ${daysInMonth} воспоминаний`;

}