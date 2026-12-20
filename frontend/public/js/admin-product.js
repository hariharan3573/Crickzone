
document.addEventListener("DOMContentLoaded", () => {
    const searchInput = document.getElementById("product-search-input");
    const searchClear = document.getElementById("product-search-clear");

    const categoryFilter = document.getElementById("product-category-filter");
    const brandFilter = document.getElementById("product-brand-filter");
    const formatFilter = document.getElementById("product-format-filter");
    const stockFilter = document.getElementById("product-stock-filter");

    const loading = document.getElementById("product-loading");
    const errorBox = document.getElementById("product-error");
    const tableBody = document.getElementById("product-table-body");
    const emptyState = document.getElementById("product-empty");
    const pagination = document.getElementById("product-pagination");
    const pageInfo = document.getElementById("product-page-info");

    const state = {
        page: 1,
        limit: 3,
        search: "",
        categoryId: "",
        brandId: "",
        formatId: "",
        stockStatus: "",
        sortBy: "newest",
        totalPages: 0
    };

    let searchTimer;

    // Escape dynamic values before inserting them into HTML.
    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]);
    }

    function showLoading() {
        if (loading) loading.hidden = false;
        if (errorBox) errorBox.hidden = true;
        if (emptyState) emptyState.hidden = true;
    }

    function hideLoading() {
        if (loading) loading.hidden = true;
    }

    function showError(message) {
        if (!errorBox) return;

        errorBox.textContent = message;
        errorBox.hidden = false;
    }

    function formatPrice(price) {
        if (typeof price !== "number" || !Number.isFinite(price)) {
            return "—";
        }

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(price);
    }

async function loadFilterOptions(selectElement, endpoint, responseKeys) {
    if (!selectElement) return;

    const placeholder = selectElement.options[0]?.textContent || "All";

    selectElement.replaceChildren(new Option(placeholder, ""));
    selectElement.disabled = true;

    try {
let page = 1;
let items = [];
let totalPages = 1;

while (page <= totalPages) {
    const url = new URL(endpoint, window.location.origin);
    url.searchParams.set("page", page);
    url.searchParams.set("limit", "20");

    const response = await fetch(url, {
        method: "GET",
        credentials: "same-origin",
        headers: { Accept: "application/json" }
    });

    if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
    }

    const result = await response.json();

    let pageItems = [];

    if (Array.isArray(result)) {
        pageItems = result;
    } else {
        for (const key of responseKeys) {
            if (Array.isArray(result[key])) {
                pageItems = result[key];
                break;
            }

            if (Array.isArray(result.data?.[key])) {
                pageItems = result.data[key];
                break;
            }
        }

        if (!pageItems.length && Array.isArray(result.data)) {
            pageItems = result.data;
        }
    }

    items.push(...pageItems);

    totalPages = result.pagination?.totalPages || 1;
    page++;
}

items = items.filter(item => {
    return item?._id && item.name;
});

        // Handle empty Brand and Format data.
        if (items.length === 0) {
            let message = "No options available";

            if (endpoint.includes("/brands")) {
                message = "No brands available";
            } else if (endpoint.includes("/formats")) {
                message = "No formats available";
            } else if (endpoint.includes("/categories")) {
                message = "No categories available";
            }

            selectElement.replaceChildren(
                new Option(placeholder, ""),
                new Option(message, "")
            );

            return;
        }

        // Display available options.
        items.forEach(item => {
            selectElement.add(new Option(item.name, item._id));
        });

    } catch (error) {
        console.error(`Failed to load filter options from ${endpoint}:`, error);

        let message = "Failed to load options";

        if (endpoint.includes("/brands")) {
            message = "Failed to load brands";
        } else if (endpoint.includes("/formats")) {
            message = "Failed to load formats";
        } else if (endpoint.includes("/categories")) {
            message = "Failed to load categories";
        }

        selectElement.replaceChildren(
            new Option(placeholder, ""),
            new Option(message, "")
        );

    } finally {
        selectElement.disabled = false;
    }
}

async function loadProductFilters() {
    await Promise.all([
        loadFilterOptions(
            categoryFilter,
            "/api/admin/categories",
            ["categories", "category"]
        ),
        loadFilterOptions(
            brandFilter,
            "/api/admin/brands",
            ["brands", "brand"]
        ),
        loadFilterOptions(
            formatFilter,
            "/api/admin/formats",
            ["formats", "format"]
        )
    ]);
}

function getProductImage(product) {
    const image = product.images?.[0];

    if (typeof image !== "string" || !image.trim()) {
        return "";
    }

    return `/uploads/adminProducts/${encodeURIComponent(image)}`;
}

function renderProducts(products) {
    tableBody.replaceChildren();

    if (!Array.isArray(products) || products.length === 0) {
        emptyState.hidden = false;
        return;
    }

    emptyState.hidden = true;

    products.forEach(product => {
        const row = document.createElement("tr");
        const image = getProductImage(product);
        const listed = product.isListed === true;

        const category = product.categoryId?.name ?? "—";
        const brand = product.brandId?.name ?? "—";
        const variantCount = product.variantCount ?? 0;
        const lowestPrice = formatPrice(product.lowestPrice);
        const totalStock = product.totalStock ?? 0;

row.innerHTML = `
    <td>
        ${
            image
                ? `<img
                    src="${escapeHTML(image)}"
                    alt="${escapeHTML(product.name)}"
                    width="50"
                    height="50"
                    style="object-fit: contain;"
                >`
                : "—"
        }
    </td>

    <td>${escapeHTML(variantCount)}</td>
    <td>${escapeHTML(product.name)}</td>
    <td>${escapeHTML(category)}</td>
    <td>${escapeHTML(brand)}</td>
    <td>${escapeHTML(lowestPrice)}</td>
    <td>${escapeHTML(totalStock)}</td>
    <td>${product.isPopular === true ? "Yes" : "No"}</td>

    <td>
        <span class="${listed ? "text-success" : "text-danger"}">
            ${listed ? "Listed" : "Unlisted"}
        </span>
    </td>

    <td>
        <div class="d-flex flex-column align-items-start gap-2">
            <button
                type="button"
                class="btn btn-sm btn-primary product-action-btn"
                data-action="edit"
                data-id="${escapeHTML(product._id)}"
            >
                Edit
            </button>

            ${
                listed
                    ? `<button
                        type="button"
                        class="btn btn-sm btn-danger product-action-btn"
                        data-action="unlist"
                        data-id="${escapeHTML(product._id)}"
                    >
                        Unlist
                    </button>`
                    : `<button
                        type="button"
                        class="btn btn-sm btn-success product-action-btn"
                        data-action="restore"
                        data-id="${escapeHTML(product._id)}"
                    >
                        Restore
                    </button>`
            }

            <button
                type="button"
                class="btn btn-sm btn-info product-action-btn"
                data-action="view"
                data-id="${escapeHTML(product._id)}"
            >
                View
            </button>
        </div>
    </td>
`;

        tableBody.appendChild(row);
    });
}

    function renderPagination(paginationData) {
        pagination.replaceChildren();

        state.totalPages = paginationData.totalPages;

        const currentPage = paginationData.currentPage;
        const totalPages = paginationData.totalPages;
        const totalProducts = paginationData.totalProducts;

        pageInfo.textContent =
            `Page ${currentPage} of ${totalPages} · ${totalProducts} products`;

        if (totalPages <= 1) return;

        function createPageButton(
            label,
            page,
            disabled,
            active = false
        ) {
            const button = document.createElement("button");

            button.type = "button";
            button.textContent = label;
            button.disabled = disabled;
            button.className = active
                ? "btn btn-primary"
                : "btn btn-outline-secondary";

            button.addEventListener("click", () => {
                state.page = page;
                fetchProducts();
            });

            pagination.appendChild(button);
        }

        createPageButton(
            "Previous",
            currentPage - 1,
            currentPage === 1
        );

        for (let page = 1; page <= totalPages; page++) {
            createPageButton(
                String(page),
                page,
                false,
                page === currentPage
            );
        }

        createPageButton(
            "Next",
            currentPage + 1,
            currentPage === totalPages
        );
    }

    async function fetchProducts() {
        showLoading();
        tableBody.replaceChildren();
        pagination.replaceChildren();

        const query = new URLSearchParams();

        query.set("page", String(state.page));
        query.set("limit", String(state.limit));
        query.set("sortBy", state.sortBy);

        if (state.search) {
            query.set("search", state.search);
        }

        if (state.categoryId) {
            query.set("categoryId", state.categoryId);
        }

        if (state.brandId) {
            query.set("brandId", state.brandId);
        }

        if (state.formatId) {
            query.set("formatId", state.formatId);
        }

        if (state.stockStatus) {
            query.set("stockStatus", state.stockStatus);
        }

        try {
            const response = await fetch(
                `/api/admin/products?${query.toString()}`,
                {
                    method: "GET",
                    headers: {
                        Accept: "application/json"
                    },
                    credentials: "same-origin"
                }
            );

            const result = await response.json();

            if (!response.ok) {
                if (response.status === 401) {
                    throw new Error(
                        "Your session has expired. Please sign in again."
                    );
                }

                if (response.status === 403) {
                    throw new Error(
                        "You are not authorized to view these products."
                    );
                }

                throw new Error(
                    result.message || "Failed to load products."
                );
            }

            if (!result.success || !result.data) {
                throw new Error(
                    "The server returned an unexpected response."
                );
            }

            renderProducts(result.data.products);
            renderPagination(result.data.pagination);

        } catch (error) {
            showError(
                error.message || "Network error. Please try again."
            );

            emptyState.hidden = true;
            pageInfo.textContent = "";

        } finally {
            hideLoading();
        }
    }

    // Update a product's listing status.
async function updateProductStatus(url, method) {
    try {
        const response = await fetch(url, {
            method,
            credentials: "same-origin",
            headers: {
                Accept: "application/json"
            }
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Failed to update product status."
            );
        }

showToast(
    result.message || "Product status updated successfully.",
    "success"
);

        await fetchProducts();

    } catch (error) {
        console.error("Product status update failed:", error);

showToast(
    error.message || "Network error. Please try again.",
    "error"
);
    }
}

    // Search with a delay to avoid a request on every keystroke.
    searchInput.addEventListener("input", () => {
        clearTimeout(searchTimer);

        searchClear.hidden = !searchInput.value;

        searchTimer = setTimeout(() => {
            state.search = searchInput.value.trim();
            state.page = 1;
            fetchProducts();
        }, 300);
    });

    // Clear the search input.
    searchClear.addEventListener("click", () => {
        clearTimeout(searchTimer);

        searchInput.value = "";
        searchClear.hidden = true;
        state.search = "";
        state.page = 1;

        fetchProducts();
    });

    // Apply a filter and return to page one.
    function applyFilter(filterElement, stateKey) {
        filterElement.addEventListener("change", () => {
            state[stateKey] = filterElement.value;
            state.page = 1;
            fetchProducts();
        });
    }

    // Handle product action buttons.
tableBody.addEventListener("click", async event => {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    const productId = button.dataset.id;
    const action = button.dataset.action;

    if (!productId) return;

    if (action === "view") {
    window.location.href =
        `/admin/products/view/${encodeURIComponent(productId)}`;
    return;
}

    if (action === "edit") {
        // Verify this route matches your existing edit-product page.
        window.location.href =
            `/admin/products/edit/${encodeURIComponent(productId)}`;

        return;
    }

if (action === "unlist") {
    const confirmed = await showConfirm({
        title: "Unlist Product",
        message: "Are you sure you want to unlist this product?",
        confirmText: "Unlist",
        cancelText: "Cancel",
        confirmClass: "btn-danger"
    });

    if (!confirmed) return;

    await updateProductStatus(
        `/api/admin/products/${encodeURIComponent(productId)}`,
        "DELETE"
    );

    return;
}

if (action === "restore") {
    const confirmed = await showConfirm({
        title: "Restore Product",
        message: "Are you sure you want to restore this product?",
        confirmText: "Restore",
        cancelText: "Cancel",
        confirmClass: "btn-success"
    });

    if (!confirmed) return;

    await updateProductStatus(
        `/api/admin/products/${encodeURIComponent(productId)}/restore`,
        "PATCH"
    );
}
});

    applyFilter(categoryFilter, "categoryId");
    applyFilter(brandFilter, "brandId");
    applyFilter(formatFilter, "formatId");
    applyFilter(stockFilter, "stockStatus");

    // Initialize the page.
    searchClear.hidden = !searchInput.value;

    loadProductFilters();
    fetchProducts();
});
