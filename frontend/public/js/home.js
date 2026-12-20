
const searchInput = document.getElementById("homeSearchInput");
const suggestionsBox = document.getElementById("homeSearchSuggestions");

let searchTimer;
let activeRequest;

function hideSuggestions() {
    suggestionsBox.innerHTML = "";
    suggestionsBox.hidden = true;
    searchInput.setAttribute("aria-expanded", "false");
}

function showSuggestions() {
    suggestionsBox.hidden = false;
    searchInput.setAttribute("aria-expanded", "true");
}

function displayMessage(message) {
    suggestionsBox.innerHTML = "";

    const messageElement = document.createElement("div");
    messageElement.className = "search-message";
    messageElement.textContent = message;

    suggestionsBox.appendChild(messageElement);
    showSuggestions();
}

function displayProducts(products) {
    suggestionsBox.innerHTML = "";

    if (products.length === 0) {
        displayMessage("No products found");
        return;
    }

    products.forEach((product) => {
        const suggestion = document.createElement("a");

        suggestion.className = "search-suggestion";
        suggestion.href = `/product/${encodeURIComponent(product._id)}`;
        suggestion.textContent = product.name;
        suggestion.setAttribute("role", "option");

        suggestionsBox.appendChild(suggestion);
    });

    showSuggestions();
}

async function searchProducts(searchValue) {
    if (activeRequest) {
        activeRequest.abort();
    }

    activeRequest = new AbortController();

    try {
        displayMessage("Searching...");

        const response = await fetch(
            `/api/products?search=${encodeURIComponent(searchValue)}&limit=5`,
            { signal: activeRequest.signal }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            displayMessage("Unable to search products");
            return;
        }

        displayProducts(result.products || []);

    } catch (error) {
        if (error.name === "AbortError") {
            return;
        }

        displayMessage("Something went wrong. Please try again.");
    }
}

searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);

    const searchValue = searchInput.value.trim();

    if (searchValue.length < 2) {
        if (activeRequest) {
            activeRequest.abort();
        }

        hideSuggestions();
        return;
    }

    searchTimer = setTimeout(() => {
        searchProducts(searchValue);
    }, 300);
});

document.addEventListener("click", (event) => {
    if (!event.target.closest(".search-box")) {
        hideSuggestions();
    }
});

searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        hideSuggestions();
    }
});
