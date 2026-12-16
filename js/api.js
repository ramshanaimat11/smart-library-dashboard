// Open Library API

const API_BASE_URL = "https://openlibrary.org";

// Fetch books from API
async function searchBooks(query = "programming") {

    try {

        const url = `${API_BASE_URL}/search.json?q=${encodeURIComponent(query)}&fields=key,title,author_name,first_publish_year,cover_i,subject&limit=20`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Unable to fetch books");
        }

        const data = await response.json();

        return data.docs || [];

    } catch (error) {

        console.error("API Error:", error);
        return [];

    }
}

// Search books by subject
async function getBooksBySubject(subject) {

    try {

        const url = `${API_BASE_URL}/subjects/${encodeURIComponent(subject)}.json?limit=20`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Unable to fetch subject books");
        }

        const data = await response.json();

        return data.works || [];

    } catch (error) {

        console.error("Subject API Error:", error);
        return [];

    }
}

// Get book cover image
function getBookCover(coverId) {

    if (!coverId) {
        return "https://placehold.co/180x240?text=No+Cover";
    }

    return `https://covers.openlibrary.org/b/id/${coverId}-M.jpg`;
}

// Get detailed book information
async function getBookDetails(bookKey) {

    try {

        const response = await fetch(
            `${API_BASE_URL}${bookKey}.json`
        );

        if (!response.ok) {
            throw new Error("Unable to fetch book details");
        }

        return await response.json();

    } catch (error) {

        console.error("Book Details Error:", error);
        return null;

    }
}