// Режим роботи: true — локальні дані (localStorage), false — реальний сервер (localhost:8090)
const USE_MOCK_DATA = false;

// Базова адреса сервера та шлях до API книг
const BACKEND_URL = "http://localhost:8080";
const API_BASE_URL = BACKEND_URL + "/api/books";

// Палітра кольорових тем (градієнт, корінець та ілюстрація) для книжкових обкладинок
const BOOK_THEMES = [
    { top: "#e0f2fe", bottom: "#fef3c7", spine: "#991b1b", text: "#1e293b", sub: "#475569", art: "prince" },
    { top: "#7c2d12", bottom: "#451a03", spine: "#facc15", text: "#fef3c7", sub: "#fde68a", art: "kobzar" },
    { top: "#0f172a", bottom: "#334155", spine: "#dc2626", text: "#f8fafc", sub: "#cbd5e1", art: "eye" },
    { top: "#064e3b", bottom: "#065f46", spine: "#a7f3d0", text: "#ecfdf5", sub: "#a7f3d0", art: "forest" },
    { top: "#1e3a8a", bottom: "#312e81", spine: "#f59e0b", text: "#ffffff", sub: "#dbeafe", art: "mountains" },
    { top: "#4c1d95", bottom: "#1e1b4b", spine: "#fbbf24", text: "#fef3c7", sub: "#ddd6fe", art: "magic" },
    { top: "#78350f", bottom: "#451a03", spine: "#d97706", text: "#fef3c7", sub: "#fde68a", art: "dune" },
    { top: "#1f2937", bottom: "#111827", spine: "#10b981", text: "#f9fafb", sub: "#d1d5db", art: "classic" }
];

// Малює об'ємну ілюстровану книжкову обкладинку на Canvas із корінцем та переносом назви
function makeCover(title, author, themeOrColor) {
    const theme = typeof themeOrColor === "object" && themeOrColor !== null
        ? themeOrColor
        : BOOK_THEMES.at(0);

    const c = document.createElement("canvas");
    c.width = 300;
    c.height = 420;
    const ctx = c.getContext("2d");

    // 1. Вертикальний градієнт фону обкладинки
    const grad = ctx.createLinearGradient(0, 0, 0, 420);
    grad.addColorStop(0, theme.top);
    grad.addColorStop(1, theme.bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 300, 420);

    // 2. Лівий книжковий корінець та тінь згину сторінки
    ctx.fillStyle = theme.spine;
    ctx.fillRect(0, 0, 22, 420);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(22, 0, 6, 420);

    // 3. Тематична ілюстрація знизу обкладинки
    ctx.save();
    if (theme.art === "prince") {
        ctx.fillStyle = "#f59e0b";
        const stars = [{x: 65, y: 48}, {x: 115, y: 36}, {x: 245, y: 52}, {x: 265, y: 115}, {x: 58, y: 145}];
        stars.forEach(s => { ctx.beginPath(); ctx.arc(s.x, s.y, 4, 0, Math.PI * 2); ctx.fill(); });
        ctx.fillStyle = "#94a3b8";
        ctx.beginPath(); ctx.arc(215, 345, 95, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#64748b";
        ctx.beginPath(); ctx.arc(185, 330, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#16a34a";
        ctx.fillRect(202, 222, 12, 28);
        ctx.fillStyle = "#facc15";
        ctx.beginPath(); ctx.arc(208, 214, 8, 0, Math.PI * 2); ctx.fill();
    } else if (theme.art === "mountains") {
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.beginPath(); ctx.moveTo(22, 420); ctx.lineTo(130, 270); ctx.lineTo(230, 420); ctx.fill();
        ctx.beginPath(); ctx.moveTo(110, 420); ctx.lineTo(225, 250); ctx.lineTo(300, 420); ctx.fill();
    } else if (theme.art === "magic" || theme.art === "forest") {
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath(); ctx.arc(225, 310, 34, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = theme.bottom;
        ctx.beginPath(); ctx.arc(212, 302, 30, 0, Math.PI * 2); ctx.fill();
    } else if (theme.art === "dune") {
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath(); ctx.arc(220, 290, 32, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#b45309";
        ctx.beginPath(); ctx.moveTo(22, 420); ctx.quadraticCurveTo(160, 300, 300, 390); ctx.lineTo(300, 420); ctx.fill();
    } else {
        ctx.strokeStyle = "rgba(255,255,255,0.25)";
        ctx.lineWidth = 2;
        ctx.strokeRect(42, 32, 236, 356);
    }
    ctx.restore();

    // 4. Виведення автора та назви книги з переносом довгих рядків
    ctx.fillStyle = theme.sub;
    ctx.font = "15px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(author, 162, 72);

    ctx.fillStyle = theme.text;
    ctx.font = "bold 23px Georgia, serif";
    const words = title.split(" ");
    let line = "";
    let y = 122;
    for (let i = 0; i < words.length; i++) {
        const test = line + words.at(i) + " ";
        if (ctx.measureText(test).width > 220 && i > 0) {
            ctx.fillText(line.trim(), 162, y);
            line = words.at(i) + " ";
            y += 32;
        } else {
            line = test;
        }
    }
    ctx.fillText(line.trim(), 162, y);

    return c.toDataURL();
}
// Стартовий список книг для автономного mock-режиму
const DEFAULT_MOCK_BOOKS = [
    {
        id: 1,
        title: "Маленький принц",
        author: "Антуан де Сент-Екзюпері",
        genre: "Філософська казка",
        cover: "",
        description: "Історія про дружбу, любов і відповідальність."
    },
    {
        id: 2,
        title: "Кобзар",
        author: "Тарас Шевченко",
        genre: "Поезія",
        cover: "",
        description: "Збірка поетичних творів видатного українського письменника."
    },
    {
        id: 3,
        title: "1984",
        author: "Джордж Орвелл",
        genre: "Антиутопія",
        cover: "",
        description: "Роман-попередження про тоталітарне суспільство та контроль."
    }
];

// Зчитує список книг із пам'яті браузера (localStorage) для mock-режиму
function getLocalBooks() {
    const saved = localStorage.getItem("bookworld_mock_books");
    if (saved) return JSON.parse(saved);
    localStorage.setItem("bookworld_mock_books", JSON.stringify(DEFAULT_MOCK_BOOKS));
    return DEFAULT_MOCK_BOOKS;
}

// Зберігає оновлений список книг у пам'ять браузера (localStorage)
function saveLocalBooks(books) {
    localStorage.setItem("bookworld_mock_books", JSON.stringify(books));
}

// Приводить об'єкт книги до стандартного формату та додає обкладинку
function normalizeBook(book) {
    const numId = Number(book.id) || 1;
    const title = book.title || "";
    const author = book.author || "";
    const theme = BOOK_THEMES.at((numId - 1) % BOOK_THEMES.length);
    const cover = book.cover && book.cover.trim() !== ""
        ? book.cover
        : makeCover(title, author, theme);

    return {
        id: numId,
        title: title,
        author: author,
        genre: book.genre || "",
        description: book.description || "",
        cover: cover
    };
}

// Безпечно розбирає JSON-відповідь сервера
async function parseJsonSafe(response) {
    const text = await response.text();
    if (!text) return null;
    try {
        return JSON.parse(text);
    } catch (e) {
        return null;
    }
}

// 1. GET /api/books — отримати повний каталог книг
async function fetchAllBooks() {
    if (USE_MOCK_DATA) {
        return getLocalBooks().map(normalizeBook);
    }
    const response = await fetch(API_BASE_URL);
    const data = await parseJsonSafe(response);
    if (!response.ok) {
        const msg = data && data.error ? data.error : "Не вдалося завантажити каталог";
        throw new Error(msg);
    }
    return Array.isArray(data) ? data.map(normalizeBook) : [];
}

// 2. GET /api/books/{id} — отримати одну книгу за її ID
async function fetchBookById(id) {
    const all = await fetchAllBooks();
    return all.find(book => book.id === Number(id)) || null;
}


// 3. POST /api/books — додати нову книгу до каталогу
async function createBook(bookData) {
    if (USE_MOCK_DATA) {
        const books = getLocalBooks();
        const nextId = books.length > 0 ? Math.max(...books.map(b => b.id)) + 1 : 1;
        const theme = BOOK_THEMES.at((nextId - 1) % BOOK_THEMES.length);
        const newBook = normalizeBook({
            id: nextId,
            title: bookData.title,
            author: bookData.author,
            genre: bookData.genre,
            description: bookData.description,
            cover: bookData.cover ? bookData.cover : makeCover(bookData.title, bookData.author, theme)
        });
        books.push(newBook);
        saveLocalBooks(books);
        return newBook;
    }
    const response = await fetch(API_BASE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bookData)
    });
    const data = await parseJsonSafe(response);
    if (!response.ok) {
        const msg = data && data.error ? data.error : "Помилка під час додавання книги";
        throw new Error(msg);
    }
    return data ? normalizeBook(data) : normalizeBook({ id: 0, ...bookData });
}

// 4. PUT /api/books/{id} — оновити дані існуючої книги за її ID
async function updateBook(id, bookData) {
    if (USE_MOCK_DATA) {
        const books = getLocalBooks();
        const index = books.findIndex(b => b.id === Number(id));
        if (index === -1) {
            throw new Error("Книгу для редагування не знайдено");
        }
        const theme = BOOK_THEMES.at((Number(id) - 1) % BOOK_THEMES.length);
        const updated = normalizeBook({
            id: Number(id),
            title: bookData.title,
            author: bookData.author,
            genre: bookData.genre,
            description: bookData.description,
            cover: bookData.cover ? bookData.cover : makeCover(bookData.title, bookData.author, theme)
        });
        books.splice(index, 1, updated);
        saveLocalBooks(books);
        return updated;
    }
    const url = API_BASE_URL + "/" + encodeURIComponent(id);
    const response = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bookData)
    });
    const data = await parseJsonSafe(response);
    if (!response.ok) {
        const msg = data && data.error ? data.error : "Помилка під час оновлення книги";
        throw new Error(msg);
    }
    return data ? normalizeBook(data) : normalizeBook({ id: Number(id), ...bookData });
}

// 5. DELETE /api/books/{id} — видалити книгу з каталогу за її ID
async function deleteBook(id) {
    if (USE_MOCK_DATA) {
        const filtered = getLocalBooks().filter(b => b.id !== Number(id));
        saveLocalBooks(filtered);
        return true;
    }
    const url = API_BASE_URL + "/" + encodeURIComponent(id);
    const response = await fetch(url, {
        method: "DELETE"
    });
    const data = await parseJsonSafe(response);
    if (!response.ok) {
        const msg = data && data.error ? data.error : "Помилка під час видалення книги";
        throw new Error(msg);
    }
    return true;
}

