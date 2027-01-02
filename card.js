
// =========================
// Элементы карточки
// =========================

const cardScreen = document.getElementById("card-screen");
const flipCard = document.getElementById("memory-flip-card");

const cardPhoto = document.getElementById("card-photo");
const cardDate = document.getElementById("card-date");

const cardFront = document.getElementById("card-front");
const cardBack = document.getElementById("card-back");

const cardNote = document.getElementById("card-note");
const cardNoteDate = document.getElementById("card-note-date");

const cardMenu = document.getElementById("card-menu");
const cardMenuButton = document.getElementById("card-menu-button");
const cardCloseButton = document.getElementById("card-close");

const cardEditButton = document.getElementById("card-edit");
const cardDeleteButton = document.getElementById("card-delete");

const cardFooter = document.getElementById("card-footer");
const cardHint = document.getElementById("card-hint");

const cardDotFront = document.getElementById("card-dot-front");
const cardDotBack = document.getElementById("card-dot-back");

// =========================
// Состояние карточки
// =========================

let activeMemoryDate = null;
let cardIsFlipped = false;
let cardCanFlip = false;

let cardReturnScroll = 0;
let deletingMemory = false;

let cardTouchStart = null;
let cardSuppressClickUntil = 0;

let previousFocus = null;

// =========================
// Открытие воспоминания
// =========================

function openMemoryCard(date) {

    const memory = memories.get(date);

    if (!memory) return;

    activeMemoryDate = date;

    cardReturnScroll = window.scrollY;

    previousFocus = document.activeElement;

    cardIsFlipped = false;

    const hasPhoto = Boolean(memory.photo);

    const hasText = Boolean(
        memory.text && memory.text.trim()
    );

    cardCanFlip = hasPhoto && hasText;

    closeCardMenu();

    // Сбрасываем предыдущее состояние

    flipCard.classList.add("no-transition");

    flipCard.classList.remove(
        "flipped",
        "text-only",
        "photo-only"
    );

    // Дата воспоминания

    cardDate.textContent = formatMemoryDate(date);

    cardNoteDate.textContent = new Date(
        date + "T12:00:00"
    ).toLocaleDateString("ru-RU", {
        day: "numeric",
        month: "long"
    });

    // Фотография

    if (hasPhoto) {

        cardPhoto.src = getMemoryPhotoUrl(memory);

    } else {

        cardPhoto.removeAttribute("src");

        flipCard.classList.add("text-only");

    }

    // Текст

    cardNote.textContent = memory.text || "";

    cardNote.scrollTop = 0;

    if (!hasText) {

        flipCard.classList.add("photo-only");

    }

    // Индикатор нужен только при двух сторонах

    cardFooter.hidden = !cardCanFlip;

    cardScreen.hidden = false;

    document.body.classList.add("card-open");

    yearScreen.inert = true;
    monthScreen.inert = true;

    updateCardSide();

    // Применяем начальное состояние
    // без анимации переворачивания

    void flipCard.offsetWidth;

    flipCard.classList.remove("no-transition");

    cardCloseButton.focus({
        preventScroll: true
    });

}

// =========================
// Закрытие воспоминания
// =========================

function closeMemoryCard() {

    if (deletingMemory) return;

    closeCardMenu();

    cardScreen.hidden = true;

    document.body.classList.remove("card-open");

    yearScreen.inert = false;
    monthScreen.inert = false;

    activeMemoryDate = null;

    cardPhoto.removeAttribute("src");

    cardNote.textContent = "";

    cardTouchStart = null;

    window.scrollTo(0, cardReturnScroll);

    if (previousFocus?.isConnected) {

        previousFocus.focus({
            preventScroll: true
        });

    }

}

cardCloseButton.addEventListener(
    "click",
    closeMemoryCard
);

// =========================
// Переворачивание карточки
// =========================

function setCardSide(flipped) {

    if (!cardCanFlip) return;

    cardIsFlipped = flipped;

    updateCardSide();

}

function updateCardSide() {

    flipCard.classList.toggle(
        "flipped",
        cardIsFlipped
    );

    cardDotFront.classList.toggle(
        "active",
        !cardIsFlipped
    );

    cardDotBack.classList.toggle(
        "active",
        cardIsFlipped
    );

    const textVisible =
        cardIsFlipped ||
        flipCard.classList.contains("text-only");

    cardFront.setAttribute(
        "aria-hidden",
        String(textVisible)
    );

    cardBack.setAttribute(
        "aria-hidden",
        String(!textVisible)
    );

    cardHint.textContent = cardIsFlipped
        ? "Коснись, чтобы увидеть фотографию"
        : "Коснись, чтобы прочитать воспоминание";

}

flipCard.addEventListener("click", () => {

    if (Date.now() < cardSuppressClickUntil) return;

    if (!cardMenu.hidden) {

        closeCardMenu();
        return;

    }

    setCardSide(!cardIsFlipped);

});

cardDotFront.addEventListener("click", () => {

    setCardSide(false);

});

cardDotBack.addEventListener("click", () => {

    setCardSide(true);

});

// =========================
// Отличаем касание от прокрутки
// =========================

flipCard.addEventListener(
    "touchstart",
    event => {

        if (event.touches.length !== 1) {

            cardTouchStart = null;

            cardSuppressClickUntil =
                Date.now() + 400;

            return;

        }

        cardTouchStart = {

            x: event.touches[0].clientX,
            y: event.touches[0].clientY

        };

    },
    { passive: true }
);

flipCard.addEventListener(
    "touchmove",
    event => {

        if (!cardTouchStart) return;

        if (event.touches.length !== 1) {

            cardSuppressClickUntil =
                Date.now() + 400;

            return;

        }

        const touch = event.touches[0];

        const distance = Math.hypot(
            touch.clientX - cardTouchStart.x,
            touch.clientY - cardTouchStart.y
        );

        if (distance > 10) {

            cardSuppressClickUntil =
                Date.now() + 400;

        }

    },
    { passive: true }
);

flipCard.addEventListener(
    "touchend",
    () => {

        cardTouchStart = null;

    }
);

flipCard.addEventListener(
    "touchcancel",
    () => {

        cardTouchStart = null;

        cardSuppressClickUntil =
            Date.now() + 400;

    }
);

// =========================
// Меню действий
// =========================

function closeCardMenu() {

    cardMenu.hidden = true;

    cardMenuButton.setAttribute(
        "aria-expanded",
        "false"
    );

}

cardMenuButton.addEventListener("click", () => {

    cardMenu.hidden = !cardMenu.hidden;

    cardMenuButton.setAttribute(
        "aria-expanded",
        String(!cardMenu.hidden)
    );

});

cardScreen.addEventListener("click", event => {

    if (
        !cardMenu.contains(event.target) &&
        !cardMenuButton.contains(event.target)
    ) {

        closeCardMenu();

    }

});

// =========================
// Редактирование воспоминания
// =========================

cardEditButton.addEventListener("click", () => {

    if (!activeMemoryDate || deletingMemory) return;

    const date = activeMemoryDate;

    closeMemoryCard();

    openMemoryEditor(date);

});

// =========================
// Удаление воспоминания
// =========================

cardDeleteButton.addEventListener("click", async () => {

    if (!activeMemoryDate || deletingMemory) return;

    const date = activeMemoryDate;

    closeCardMenu();

    const confirmed = confirm(
        "Удалить воспоминание за " +
        formatMemoryDate(date) +
        "? Восстановить его не получится."
    );

    if (!confirmed) return;

    deletingMemory = true;

    cardDeleteButton.disabled = true;
    cardEditButton.disabled = true;
    cardCloseButton.disabled = true;

    try {

        // Удаляем из локальной базы

        await memoryDB.remove(date);

        // Удаляем из памяти приложения

        memories.delete(date);

        // Освобождаем адрес фотографии

        if (photoUrls.has(date)) {

            URL.revokeObjectURL(
                photoUrls.get(date)
            );

            photoUrls.delete(date);

        }

        // Обновляем календари

        renderYear(displayedYear);

        if (!monthScreen.hidden) {

            renderPhotoMonth(
                selectedYear,
                selectedMonth
            );

        }

        deletingMemory = false;

        closeMemoryCard();

    } catch (error) {

        alert(
            "Не удалось удалить воспоминание. " +
            "Попробуй ещё раз."
        );

    } finally {

        deletingMemory = false;

        cardDeleteButton.disabled = false;
        cardEditButton.disabled = false;
        cardCloseButton.disabled = false;

    }

});

// =========================
// Закрытие с клавиатуры
// =========================

document.addEventListener("keydown", event => {

    if (cardScreen.hidden) return;

    if (event.key === "Escape") {

        if (!cardMenu.hidden) {

            closeCardMenu();

        } else {

            closeMemoryCard();

        }

    }

});
