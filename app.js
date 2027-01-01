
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

    // Названия дней недели

    weekDays.forEach(weekDay => {

        const element = document.createElement("div");

        element.className = "weekday";
        element.textContent = weekDay;

        grid.appendChild(element);

    });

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
