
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

const cardSwipeHint = document.createElement("p");

cardSwipeHint.className = "card-swipe-hint";

cardSwipeHint.textContent =
    "Смахни, чтобы листать воспоминания";

cardFooter.appendChild(cardSwipeHint);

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
let cardSliding = false;
let cardSlideAnimation = null;


/* =========================
   Размер карточки по фотографии
========================= */

function updateCardDimensions() {

    const stage = flipCard.parentElement;

    if (cardScreen.hidden) return;

    const availableWidth = stage.clientWidth;
    const availableHeight = stage.clientHeight;

    if (!availableWidth || !availableHeight) return;

    const frame = 10;

    const maxHeight = Math.min(
        availableHeight,
        680
    );

    let width = availableWidth;
    let height = maxHeight;

    const showPhoto =
        !cardIsFlipped &&
        !flipCard.classList.contains("text-only") &&
        cardPhoto.naturalWidth > 0 &&
        cardPhoto.naturalHeight > 0;

    if (showPhoto) {

        const ratio =
            cardPhoto.naturalWidth /
            cardPhoto.naturalHeight;

        const photoWidth = Math.min(
            availableWidth - frame,
            (maxHeight - frame) * ratio
        );

        width = photoWidth + frame;

        height =
            photoWidth / ratio + frame;

    }

    flipCard.style.width = `${width}px`;
    flipCard.style.height = `${height}px`;

}

cardPhoto.addEventListener(
    "load",
    updateCardDimensions
);

window.addEventListener(
    "resize",
    updateCardDimensions
);

const cardSizeObserver = new ResizeObserver(
    updateCardDimensions
);

cardSizeObserver.observe(
    flipCard.parentElement
);

// =========================
// Открытие воспоминания
// =========================

function openMemoryCard(date) {

    const memory = memories.get(date);

    if (!memory) return;

const firstOpening = cardScreen.hidden;

if (firstOpening) {

    cardReturnScroll = window.scrollY;

    previousFocus = document.activeElement;

}

activeMemoryDate = date;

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


const memoryDateValue = new Date(
    date + "T12:00:00"
);

const noteMonth = document.createElement("span");

noteMonth.className = "card-note-month";

noteMonth.textContent =
    memoryDateValue.toLocaleDateString("ru-RU", {
        month: "long"
    });

const noteDay = document.createElement("span");

noteDay.className = "card-note-day";

noteDay.textContent =
    String(memoryDateValue.getDate())
        .padStart(2, "0") + ".";

cardNoteDate.replaceChildren(
    noteMonth,
    noteDay
);


    // Фотография

    if (hasPhoto) {

        cardPhoto.src = getMemoryPhotoUrl(memory);

    } else {

        cardPhoto.removeAttribute("src");

        flipCard.classList.add("text-only");

    }

    // Текст

    cardNote.textContent = memory.text || "";

    if (!hasText) {

        flipCard.classList.add("photo-only");

    }

    // Индикатор нужен только при двух сторонах


const canSwipe = memories.size > 1;

cardFooter.hidden = !cardCanFlip && !canSwipe;

cardFooter.querySelector(
    ".card-pagination"
).hidden = !cardCanFlip;

cardHint.hidden = !cardCanFlip;

cardSwipeHint.hidden = !canSwipe;


    cardScreen.hidden = false;

        cardNote.scrollTop = 0;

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

    if (cardSlideAnimation) {

    cardSlideAnimation.cancel();

    cardSlideAnimation = null;

}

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

if (
    !cardCanFlip ||
    cardSliding ||
    deletingMemory
) return;

    cardIsFlipped = flipped;

    updateCardSide();

}

function updateCardSide() { updateCardDimensions();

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

    if (
        cardSliding ||
        deletingMemory ||
        Date.now() < cardSuppressClickUntil
    ) return;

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
// Перелистывание воспоминаний
// =========================

async function slideMemory(direction) {

    if (
        cardSliding ||
        deletingMemory ||
        !activeMemoryDate ||
        cardScreen.hidden ||
        !cardMenu.hidden
    ) return;

    const dates = Array.from(
        memories.keys()
    ).sort();

    const currentIndex = dates.indexOf(
        activeMemoryDate
    );

    if (currentIndex === -1) return;

    const nextDate =
        dates[currentIndex + direction];

    const offset = direction > 0
        ? -1
        : 1;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    cardSliding = true;

    cardSuppressClickUntil =
        Date.now() + 700;

    try {

        // Достигли начала или конца

        if (!nextDate) {

            if (!reducedMotion) {

                cardSlideAnimation = flipCard.animate(
                    [
                        {
                            transform: "translateX(0)"
                        },
                        {
                            transform:
                                `translateX(${offset * 18}px)`
                        },
                        {
                            transform: "translateX(0)"
                        }
                    ],
                    {
                        duration: 230,
                        easing: "ease-out"
                    }
                );

                await cardSlideAnimation.finished;

            }

            return;

        }

        // Уход предыдущей карточки

        if (!reducedMotion) {

            cardSlideAnimation = flipCard.animate(
                [
                    {
                        transform: "translateX(0)",
                        opacity: 1
                    },
                    {
                        transform:
                            `translateX(${offset * 65}px)`,
                        opacity: 0
                    }
                ],
                {
                    duration: 150,
                    easing: "ease-in",
                    fill: "forwards"
                }
            );

            await cardSlideAnimation.finished;

        }

        if (cardScreen.hidden) return;

        // Открываем следующее воспоминание

        openMemoryCard(nextDate);

        if (cardSlideAnimation) {

            cardSlideAnimation.cancel();

        }

        // Появление новой карточки

        if (!reducedMotion) {

            cardSlideAnimation = flipCard.animate(
                [
                    {
                        transform:
                            `translateX(${-offset * 65}px)`,
                        opacity: 0
                    },
                    {
                        transform: "translateX(0)",
                        opacity: 1
                    }
                ],
                {
                    duration: 230,
                    easing:
                        "cubic-bezier(0.2, 0.7, 0.3, 1)"
                }
            );

            await cardSlideAnimation.finished;

        }

    } catch (error) {

        if (error.name !== "AbortError") {

            console.error(error);

        }

    } finally {

        if (cardSlideAnimation) {

            cardSlideAnimation.cancel();

        }

        cardSlideAnimation = null;

        cardSliding = false;

        cardSuppressClickUntil =
            Date.now() + 300;

    }

}


// =========================
// Жесты карточки
// =========================

flipCard.addEventListener(
    "touchstart",
    event => {

        if (
            event.touches.length !== 1 ||
            cardSliding ||
            deletingMemory ||
            !cardMenu.hidden
        ) {

            cardTouchStart = null;

            cardSuppressClickUntil =
                Date.now() + 400;

            return;

        }

        cardTouchStart = {

            x: event.touches[0].clientX,
            y: event.touches[0].clientY,

            axis: null

        };

    },
    { passive: true }
);

flipCard.addEventListener(
    "touchmove",
    event => {

        if (!cardTouchStart) return;

        if (event.touches.length !== 1) {

            cardTouchStart = null;

            cardSuppressClickUntil =
                Date.now() + 400;

            return;

        }

        const touch = event.touches[0];

        const dx =
            touch.clientX - cardTouchStart.x;

        const dy =
            touch.clientY - cardTouchStart.y;

        const distance = Math.hypot(dx, dy);

        if (distance > 10) {

            cardSuppressClickUntil =
                Date.now() + 400;

            if (!cardTouchStart.axis) {

                cardTouchStart.axis =
                    Math.abs(dx) >
                    Math.abs(dy) * 1.4
                        ? "horizontal"
                        : "vertical";

            }

        }

        if (
            cardTouchStart.axis === "horizontal" &&
            event.cancelable
        ) {

            event.preventDefault();

        }

    },
    { passive: false }
);

flipCard.addEventListener(
    "touchend",
    event => {

        if (!cardTouchStart) return;

        const start = cardTouchStart;

        cardTouchStart = null;

        const touch = event.changedTouches[0];

        if (!touch) return;

        const dx = touch.clientX - start.x;
        const dy = touch.clientY - start.y;

        if (Math.hypot(dx, dy) > 10) {

            cardSuppressClickUntil =
                Date.now() + 400;

        }

        if (
            start.axis !== "vertical" &&
            Math.abs(dx) >= 55 &&
            Math.abs(dx) > Math.abs(dy) * 1.4
        ) {

            slideMemory(dx < 0 ? 1 : -1);

        }

    },
    { passive: true }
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
    if (cardSliding || deletingMemory) return;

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

if (
    !activeMemoryDate ||
    deletingMemory ||
    cardSliding
) return;

    const date = activeMemoryDate;

    closeMemoryCard();

    openMemoryEditor(date);

});

// =========================
// Удаление воспоминания
// =========================

cardDeleteButton.addEventListener("click", async () => {

if (
    !activeMemoryDate ||
    deletingMemory ||
    cardSliding
) return;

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
