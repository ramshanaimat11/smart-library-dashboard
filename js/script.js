// ==========================================
// SMART LIBRARY DASHBOARD
// Complete JavaScript
// ==========================================

// HTML ELEMENTS

const booksContainer = document.getElementById("booksContainer");
const favoritesContainer = document.getElementById("favoritesContainer");

const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");

const subjectFilter = document.getElementById("subjectFilter");
const yearFilter = document.getElementById("yearFilter");
const clearFilters = document.getElementById("clearFilters");

const totalBooks = document.getElementById("totalBooks");
const totalAuthors = document.getElementById("totalAuthors");
const totalCategories = document.getElementById("totalCategories");

const resultCount = document.getElementById("resultCount");
const favoriteCount = document.getElementById("favoriteCount");
const pageTitle = document.getElementById("pageTitle");

let allBooks = [];
let chartInstance = null;

let favoriteBooks = JSON.parse(
    localStorage.getItem("smartLibraryFavorites") || "[]"
);

// ==========================================
// SIDEBAR NAVIGATION
// ==========================================

const navLinks = document.querySelectorAll(".nav-link");

navLinks.forEach(link => {
    link.addEventListener("click", () => {

        navLinks.forEach(item => item.classList.remove("active"));

        link.classList.add("active");

        const sectionName = link.getAttribute("href").replace("#", "");

        const titles = {
            dashboard: "Dashboard",
            books: "Explore Books",
            categories: "Categories",
            analytics: "Library Analytics",
            favorites: "My Favorites"
        };

        pageTitle.textContent = titles[sectionName] || "Dashboard";
    });
});

// ==========================================
// BOOK DETAILS MODAL
// ==========================================

function createDetailsModal() {

    if (document.getElementById("bookModal")) return;

    const modal = document.createElement("div");

    modal.id = "bookModal";
    modal.className = "book-modal";

    modal.innerHTML = `
        <div class="modal-content">

            <button class="modal-close" id="modalClose">&times;</button>

            <div id="modalDetails">
                Loading book details...
            </div>

        </div>
    `;

    document.body.appendChild(modal);

    document.getElementById("modalClose").addEventListener(
        "click",
        closeModal
    );

    modal.addEventListener("click", event => {
        if (event.target === modal) closeModal();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") closeModal();
    });
}

function closeModal() {
    const modal = document.getElementById("bookModal");

    if (modal) modal.style.display = "none";
}

// ==========================================
// SHOW BOOK DETAILS
// ==========================================

async function showBookDetails(book) {

    createDetailsModal();

    const modal = document.getElementById("bookModal");
    const details = document.getElementById("modalDetails");

    modal.style.display = "flex";
    details.innerHTML = "<p>Loading book details...</p>";

    if (!book.key) {
        details.innerHTML = "<p>Book details are not available.</p>";
        return;
    }

    const data = await getBookDetails(book.key);

    if (!data) {
        details.innerHTML = "<p>Unable to load book details.</p>";
        return;
    }

    let description = data.description || "No description available.";

    if (typeof description === "object") {
        description = description.value || "No description available.";
    }

    const title = data.title || book.title || "Unknown Title";

    const author = (book.author_name || []).join(", ") ||
        "Unknown Author";

    const year = book.first_publish_year || "Not available";

    const cover = getBookCover(book.cover_i);

    const subjects = (
        data.subjects || book.subject || []
    ).slice(0, 8);

    details.innerHTML = `
        <div class="modal-book-info">

            <img src="${escapeHTML(cover)}" alt="Book Cover">

            <div class="modal-book-text">

                <h2>${escapeHTML(title)}</h2>

                <p><strong>Author:</strong> ${escapeHTML(author)}</p>

                <p><strong>First Published:</strong> ${escapeHTML(year)}</p>

                <h3>Description</h3>

                <p>${escapeHTML(description)}</p>

                <h3>Categories</h3>

                <p>
                    ${subjects.length
                        ? subjects.map(s => escapeHTML(s)).join(", ")
                        : "Not available"}
                </p>

                <a
                    class="book-link"
                    href="https://openlibrary.org${encodeURI(book.key)}"
                    target="_blank"
                    rel="noopener noreferrer">
                    View on Open Library
                </a>

            </div>
        </div>
    `;
}

// ==========================================
// LOAD BOOKS FROM API
// ==========================================

async function loadBooks(query = "programming") {

    booksContainer.innerHTML = "<p>Loading books...</p>";

    resultCount.textContent = "Fetching data...";

    const books = await searchBooks(query);

    allBooks = books;

    applyFilters();
}

// ==========================================
// DISPLAY BOOKS
// ==========================================

function displayBooks(books, container, showFavoriteButton = true) {

    container.innerHTML = "";

    if (books.length === 0) {

        container.innerHTML = `
            <p class="empty-message">
                No books found.
            </p>
        `;

        return;
    }

    books.forEach(book => {

        const card = document.createElement("div");

        card.className = "book-card";

        const title = book.title || "Unknown Title";

        const author = book.author_name?.[0] || "Unknown Author";

        const year = book.first_publish_year || "Not available";

        const cover = getBookCover(book.cover_i);

        const isFavorite = favoriteBooks.some(
            item => item.key === book.key
        );

        card.innerHTML = `
            <img src="${cover}" alt="Book Cover">

            <h3>${escapeHTML(title)}</h3>

            <p>By ${escapeHTML(author)}</p>

            <p class="book-year">Year: ${escapeHTML(year)}</p>

            <p class="click-hint">Click to view details</p>

            ${showFavoriteButton ? `
                <button class="favorite-btn">
                    ${isFavorite ? "★ Remove Favorite" : "☆ Add Favorite"}
                </button>
            ` : ""}
        `;

        card.addEventListener("click", () => {
            showBookDetails(book);
        });

        if (showFavoriteButton) {

            const favoriteButton = card.querySelector(".favorite-btn");

            favoriteButton.addEventListener("click", event => {

                event.stopPropagation();

                toggleFavorite(book);

            });
        }

        container.appendChild(card);

    });
}

// ==========================================
// FILTER BOOKS
// ==========================================

function applyFilters() {

    const year = yearFilter.value.trim();

    const filteredBooks = allBooks.filter(book => {

        return !year ||
            String(book.first_publish_year || "") === year;

    });

    displayBooks(filteredBooks, booksContainer);

    resultCount.textContent =
        `${filteredBooks.length} books found`;

    updateStatistics(filteredBooks);

    updateChart(filteredBooks);
}

// ==========================================
// UPDATE STATISTICS
// ==========================================

function updateStatistics(books) {

    const authors = new Set();
    const categories = new Set();

    books.forEach(book => {

        (book.author_name || []).forEach(author => {
            authors.add(author);
        });

        (book.subject || []).slice(0, 5).forEach(subject => {
            categories.add(subject);
        });

    });

    totalBooks.textContent = books.length;

    totalAuthors.textContent = authors.size;

    totalCategories.textContent = categories.size;
}

// ==========================================
// SEARCH BOOKS
// ==========================================

searchBtn.addEventListener("click", () => {

    const query = searchInput.value.trim();

    if (query) {

        subjectFilter.value = "";
        yearFilter.value = "";

        loadBooks(query);

    }

});

searchInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {
        searchBtn.click();
    }

});

// ==========================================
// SUBJECT FILTER
// ==========================================

subjectFilter.addEventListener("change", async () => {

    const subject = subjectFilter.value;

    if (!subject) {

        loadBooks(searchInput.value.trim() || "programming");

        return;
    }

    booksContainer.innerHTML = "<p>Loading subject books...</p>";

    resultCount.textContent = "Fetching subject books...";

    const books = await getBooksBySubject(subject);

    allBooks = books.map(book => ({

        key: book.key,

        title: book.title,

        author_name: book.authors
            ? book.authors.map(author => author.name)
            : [],

        first_publish_year: book.first_publish_year,

        cover_i: book.cover_id,

        subject: book.subject || []

    }));

    applyFilters();
});

// ==========================================
// YEAR FILTER
// ==========================================

yearFilter.addEventListener("input", () => {
    applyFilters();
});

// ==========================================
// CLEAR FILTERS
// ==========================================

clearFilters.addEventListener("click", () => {

    subjectFilter.value = "";
    yearFilter.value = "";

    searchInput.value = "";

    loadBooks("programming");

});

// ==========================================
// FAVORITES SYSTEM
// ==========================================

function saveFavorites() {

    localStorage.setItem(
        "smartLibraryFavorites",
        JSON.stringify(favoriteBooks)
    );

    displayFavorites();
    applyFilters();
}

function toggleFavorite(book) {

    if (!book.key) {
        alert("This book cannot be saved.");
        return;
    }

    const existingIndex = favoriteBooks.findIndex(
        item => item.key === book.key
    );

    if (existingIndex !== -1) {

        favoriteBooks.splice(existingIndex, 1);

    } else {

        favoriteBooks.push({

            key: book.key,

            title: book.title,

            author_name: book.author_name || [],

            first_publish_year: book.first_publish_year,

            cover_i: book.cover_i,

            subject: book.subject || []

        });

    }

    saveFavorites();
}

function displayFavorites() {

    displayBooks(
        favoriteBooks,
        favoritesContainer,
        false
    );

    favoriteCount.textContent =
        `${favoriteBooks.length} favorites`;
}

// ==========================================
// LIBRARY ANALYTICS CHART
// ==========================================

function updateChart(books) {

    const canvas = document.getElementById("booksChart");

    if (!canvas || typeof Chart === "undefined") return;

    const categoryCounts = {};

    books.forEach(book => {

        const subjects = (book.subject || []).slice(0, 5);

        subjects.forEach(subject => {

            categoryCounts[subject] =
                (categoryCounts[subject] || 0) + 1;

        });

    });

    let chartData = Object.entries(categoryCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6);

    if (chartData.length === 0) {
        chartData = [["No categories", 0]];
    }

    const labels = chartData.map(item => item[0]);

    const values = chartData.map(item => item[1]);

    if (chartInstance) {
        chartInstance.destroy();
    }

    chartInstance = new Chart(canvas, {

        type: "bar",

        data: {

            labels: labels,

            datasets: [{

                label: "Number of Books",

                data: values,

                backgroundColor: [
                    "#6841a5",
                    "#8860c2",
                    "#a88bd5",
                    "#c1a9e4",
                    "#d6c7ed",
                    "#e7def4"
                ],

                borderRadius: 7,

                borderWidth: 0

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {
                    display: false
                }

            },

            scales: {

                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }

            }

        }

    });
}

// ==========================================
// HTML TEXT SAFETY
// ==========================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, char => ({

        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"

    })[char]);

}

// ==========================================
// INITIAL DASHBOARD
// ==========================================

displayFavorites();

loadBooks();