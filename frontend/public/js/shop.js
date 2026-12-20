const productList = document.getElementById("productList");
const productStatus = document.getElementById("productStatus");
const productCount = document.getElementById("productCount");
const emptyState = document.getElementById("emptyState");
const couponBanner = document.getElementById("couponBanner");
const couponList = document.getElementById("couponList");

const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");

const sortSelect = document.getElementById("sortSelect");

const categoryPills = document.getElementById("categoryPills");
const categoryNotice = document.getElementById("categoryNotice");

const brandList = document.getElementById("brandList");
const formatList = document.getElementById("formatList");

const minPriceInput = document.getElementById("minPrice");
const maxPriceInput = document.getElementById("maxPrice");
const priceError = document.getElementById("priceError");

const stockFilter = document.getElementById("stockFilter");

const filterToggle = document.getElementById("filterToggle");
const filterPanel = document.getElementById("filterPanel");

const applyFilterBtn = document.getElementById("applyFilter");
const clearFiltersBtn = document.getElementById("clearFiltersBtn");
const emptyClearBtn = document.getElementById("emptyClear");

const pagination = document.getElementById("pagination");

const ITEMS_PER_PAGE = 4;

let searchTimer;
let requestController;

let selectedCategoryId = "";
let selectedBrandId = "";
let selectedFormatId = "";

let filtersLoaded = false;

// --------------------------------------------------
// WISHLIST STATE
// --------------------------------------------------

let wishlistItems = new Set();

function getWishlistKey(productId, variantSku) {
    return `${productId}::${variantSku}`;
}

// --------------------------------------------------
// FETCH JSON
// --------------------------------------------------

async function fetchJson(url, options = {}) {

    const response = await fetch(url, {
        credentials: "same-origin",
        ...options
    });

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error("The server returned an invalid response.");
    }

    if (!response.ok || data.success === false) {
        throw new Error(data.message || "Request failed.");
    }

    return data;
}

// --------------------------------------------------
// LOAD ACTIVE COUPONS
// --------------------------------------------------

async function loadActiveCoupons() {

    try {

        const data = await fetchJson("/api/coupons/active");

        if (!Array.isArray(data.coupons)) {
            throw new Error("Invalid coupon response.");
        }

        // No active coupons: keep the banner hidden.
        if (data.coupons.length === 0) {
            couponBanner.hidden = true;
            return;
        }

        couponList.replaceChildren();

        data.coupons.forEach(coupon => {

            const couponItem = document.createElement("article");
            couponItem.className = "coupon-item";

            const code = document.createElement("h3");
            code.className = "coupon-code";
            code.textContent = coupon.coupon;

const details = document.createElement("p");
details.className = "coupon-details";

const expiryDate = new Date(coupon.expiryDate);

const expiryText = Number.isNaN(expiryDate.getTime())
    ? "Validity unavailable"
    : `Valid until: ${expiryDate.toLocaleDateString("en-IN")}`;

details.textContent = `Use this coupon · ${expiryText}`;

couponItem.append(code, details);

            couponList.appendChild(couponItem);

        });

        couponBanner.hidden = false;

    } catch (error) {

        // Coupon failure must not interrupt product loading.
        couponBanner.hidden = true;

        console.error("Coupon loading error:", error);

    }
}

// --------------------------------------------------
// FORMAT PRICE
// --------------------------------------------------

function formatPrice(price) {

    const amount = Number(price);

    if (!Number.isFinite(amount)) {
        return "Price unavailable";
    }

    return amount.toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    });
}

async function refreshCartCount() {

    const countElements = document.querySelectorAll(".cart-count");

    try {

        const response = await fetch("/api/cart", {
            credentials: "same-origin"
        });

        if (response.status === 401 ||
            response.status === 403 ||
            response.status === 404) {

            countElements.forEach(element => {
                element.textContent = "0";
                element.hidden = false;
            });

            return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error("Unable to load cart count.");
        }

        const count = (result.items || []).reduce(
            (total, item) => total + Number(item.quantity || 0),
            0
        );

        countElements.forEach(element => {
            element.textContent = count;
            element.hidden = false;
        });

    } catch (error) {
        console.error("Cart count error:", error);
    }
}

// --------------------------------------------------
// LOAD WISHLIST
// --------------------------------------------------

async function loadWishlistState() {

    wishlistItems.clear();

    try {

        const response = await fetch("/api/wishlist", {
            credentials: "same-origin"
        });

        // No wishlist or user not logged in.
        if ([401, 403, 404].includes(response.status)) {
            return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to load wishlist.");
        }

        // Supports both an array and the current controller's
        // populated Wishlist document response.
        const items = Array.isArray(result.items)
            ? result.items
            : Array.isArray(result.items?.items)
                ? result.items.items
                : [];

        items.forEach(item => {

            const productId =
                typeof item.productId === "object"
                    ? item.productId?._id
                    : item.productId;

            if (productId && item.variantSku) {
                wishlistItems.add(
                    getWishlistKey(productId, item.variantSku)
                );
            }

        });

    } catch (error) {

        console.error("Wishlist loading error:", error);
    }
}

// --------------------------------------------------
// CATEGORY LOADING
// --------------------------------------------------

function loadCategories(categories) {

    if (!Array.isArray(categories)) {
        throw new Error("Invalid category data.");
    }

    categoryPills.replaceChildren();

    createCategoryButton("All", "", selectedCategoryId === "");

categories.forEach(category => {
    createCategoryButton(
        category.name,
        category._id,
        category._id === selectedCategoryId
    );
});

    categoryNotice.hidden = true;
}

// --------------------------------------------------
// CREATE CATEGORY BUTTON
// --------------------------------------------------

function createCategoryButton(name, id, active = false) {

    const button = document.createElement("button");

    button.type = "button";
    button.className = active ? "pill active" : "pill";
    button.textContent = name;
    button.dataset.category = id;

    button.addEventListener("click", () => {

        selectedCategoryId = id;

        categoryPills
            .querySelectorAll(".pill")
            .forEach(pill => pill.classList.remove("active"));

        button.classList.add("active");

        loadProducts(1);

    });

    categoryPills.appendChild(button);

}

// --------------------------------------------------
// BRAND LOADING
// --------------------------------------------------

function loadBrands(brands) {

    if (!Array.isArray(brands)) {
        throw new Error("Invalid brand data.");
    }

    brandList.replaceChildren();

    if (brands.length === 0) {
        const message = document.createElement("p");
        message.className = "filter-placeholder";
        message.textContent = "No brands available.";
        brandList.appendChild(message);
        return;
    }

    brands.forEach(brand => {

        const label = document.createElement("label");
        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.value = brand._id;

        checkbox.addEventListener("change", () => {

            if (checkbox.checked) {
                brandList
                    .querySelectorAll('input[type="checkbox"]')
                    .forEach(input => {
                        if (input !== checkbox) {
                            input.checked = false;
                        }
                    });
            }

        });

        label.append(
            checkbox,
            document.createTextNode(` ${brand.name}`)
        );

        brandList.appendChild(label);

    });
}

// --------------------------------------------------
// FORMAT LOADING
// --------------------------------------------------

function loadFormats(formats) {

    if (!Array.isArray(formats)) {
        throw new Error("Invalid format data.");
    }

    formatList.replaceChildren();

    if (formats.length === 0) {
        const message = document.createElement("p");
        message.className = "filter-placeholder";
        message.textContent = "No formats available.";
        formatList.appendChild(message);
        return;
    }

    formats.forEach(format => {

        const label = document.createElement("label");
        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.value = format._id;

        checkbox.addEventListener("change", () => {

            if (checkbox.checked) {
                formatList
                    .querySelectorAll('input[type="checkbox"]')
                    .forEach(input => {
                        if (input !== checkbox) {
                            input.checked = false;
                        }
                    });
            }

        });

        label.append(
            checkbox,
            document.createTextNode(` ${format.name}`)
        );

        formatList.appendChild(label);

    });
}

// --------------------------------------------------
// GET SELECTED BRAND
// --------------------------------------------------

function getSelectedBrand() {

    const selected = brandList.querySelector(
        'input[type="checkbox"]:checked'
    );

    return selected ? selected.value : "";

}

// --------------------------------------------------
// GET SELECTED FORMAT
// --------------------------------------------------

function getSelectedFormat() {

    const selected = formatList.querySelector(
        'input[type="checkbox"]:checked'
    );

    return selected ? selected.value : "";

}

// --------------------------------------------------
// VALIDATE PRICE
// --------------------------------------------------

function validatePriceRange() {

    const min = minPriceInput.value.trim();
    const max = maxPriceInput.value.trim();

    if (min !== "" && Number(min) < 0) {
        return false;
    }

    if (max !== "" && Number(max) < 0) {
        return false;
    }

    if (min !== "" && max !== "" && Number(min) > Number(max)) {
        return false;
    }

    return true;

}

// --------------------------------------------------
// LOAD PRODUCTS
// --------------------------------------------------

async function loadProducts(page = 1) {

    if (requestController) {
        requestController.abort();
    }

    requestController = new AbortController();

    productStatus.className = "product-status loading";
    productStatus.textContent = "Loading products...";

    productCount.textContent = "";

    productList.replaceChildren();
    pagination.replaceChildren();

    emptyState.hidden = true;

    if (!validatePriceRange()) {

        productStatus.textContent = "";

        priceError.hidden = false;

        return;
    }

    priceError.hidden = true;

    const params = new URLSearchParams();

    const search = searchInput.value.trim();

    if (search) {
        params.set("search", search);
    }

    // CATEGORY FILTER

    if (selectedCategoryId) {
        params.set("categoryId", selectedCategoryId);
    }

    // BRAND FILTER

    selectedBrandId = getSelectedBrand();

    if (selectedBrandId) {
        params.set("brandId", selectedBrandId);
    }

    // FORMAT FILTER

    selectedFormatId = getSelectedFormat();

    if (selectedFormatId) {
        params.set("formatId", selectedFormatId);
    }

    // PRICE FILTER

    if (minPriceInput.value.trim() !== "") {
        params.set("minPrice", minPriceInput.value.trim());
    }

    if (maxPriceInput.value.trim() !== "") {
        params.set("maxPrice", maxPriceInput.value.trim());
    }

    // STOCK FILTER

    if (stockFilter.value) {
        params.set("stockStatus", stockFilter.value);
    }

    // SORTING

    params.set("sortBy", sortSelect.value || "newest");

    // PAGINATION

    params.set("page", String(page));

    params.set("limit", String(ITEMS_PER_PAGE));

    clearSearchBtn.hidden = search === "";

    try {

        const data = await fetchJson(
            `/api/products?${params.toString()}`,
            {
                signal: requestController.signal
            }
        );

        if (!Array.isArray(data.products)) {
            throw new Error("Unexpected product response.");
        }

        const pageInfo = data.pagination || {};

        const totalProducts =
            pageInfo.totalProducts ?? data.products.length;

        productCount.textContent =
            `${totalProducts} product(s) found`;

if (data.filters && !filtersLoaded) {

    loadCategories(data.filters.categories);
    loadBrands(data.filters.brands);
    loadFormats(data.filters.formats);

    filtersLoaded = true;
}

if (data.products.length === 0) {

    productStatus.textContent = "";

    emptyState.hidden = false;

    return;
}

renderProducts(data.products);

productStatus.textContent = "";
productStatus.className = "product-status";

renderPagination(pageInfo);

    } catch (error) {

        if (error.name === "AbortError") {
            return;
        }

        productStatus.className = "product-status error";

        productStatus.textContent =
            error.message || "Unable to load products.";

        productCount.textContent = "";

    }

}

// --------------------------------------------------
// PRODUCT STOCK
// --------------------------------------------------

function getDefaultVariant(product) {
    return product.variants?.find(
        variant => variant.variantSku
    ) || null;
}

function getProductStock(product) {
    const defaultVariant = getDefaultVariant(product);

    return Number(defaultVariant?.stock) || 0;
}

function showCartMessage(message, text, type) {

    message.textContent = text;
    message.className = `cart-message ${type}`;

    setTimeout(() => {
        message.textContent = "";
        message.className = "cart-message";
    }, 3000);
}

// --------------------------------------------------
// TOGGLE WISHLIST
// --------------------------------------------------

async function toggleWishlist(product, button, message) {

const selectedVariant = getDefaultVariant(product);
    if (!selectedVariant) {
        showCartMessage(message,"No valid product variant is available.","error");
        return;
    }

    const productId = product._id;
    const variantSku = selectedVariant.variantSku;
    const key = getWishlistKey(productId, variantSku);
    const alreadySaved = wishlistItems.has(key);

if (alreadySaved) {
    const confirmation = await showConfirm({
        title: "Remove from Wishlist?",
        message: "Are you sure you want to remove this product from your wishlist?",
        confirmText: "Remove",
        cancelText: "Cancel",
        type: "warning"
    });

    if (!confirmation) {
        return;
    }
}

    try {
        button.disabled = true;
        const response = await fetch(
            alreadySaved
                ? `/api/wishlist/${encodeURIComponent(productId)}/${encodeURIComponent(variantSku)}`
                : "/api/wishlist/add",
            {
                method: alreadySaved ? "DELETE" : "POST",
                credentials: "same-origin",
                headers: alreadySaved
                    ? {}
                    : { "Content-Type": "application/json" },
                body: alreadySaved
                    ? undefined
                    : JSON.stringify({
                        productId,
                        variantSku
                    })
            }
        );

        const result = await response.json();
        if (response.status === 401 || response.status === 403) {
            throw new Error("Please log in to manage your wishlist.");
        }
        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Unable to update wishlist."
            );
        }
        if (alreadySaved) {
            wishlistItems.delete(key);
            showCartMessage(
                message,"Product removed from wishlist.","success");
        } else {
            wishlistItems.add(key);
            showCartMessage(message,"Product added to wishlist.","success");
        }
        updateWishlistButton(button, wishlistItems.has(key));
    } catch (error) {
        showCartMessage(message,error.message || "Something went wrong.","error");
    } finally {
        button.disabled = false;
    }
}


// --------------------------------------------------
// UPDATE WISHLIST BUTTON
// --------------------------------------------------

function updateWishlistButton(button, isSaved) {

    button.innerHTML = isSaved
        ? '<i class="bi bi-heart-fill"></i>'
        : '<i class="bi bi-heart"></i>';

    button.classList.toggle("active", isSaved);

    button.setAttribute(
        "aria-label",
        isSaved ? "Remove from wishlist" : "Add to wishlist"
    );

    button.setAttribute("aria-pressed", String(isSaved));
}

async function addProductToCart(product, button, message) {

    const selectedVariant = getDefaultVariant(product);

    if (!selectedVariant || Number(selectedVariant.stock) <= 0) {
        showCartMessage(
            message,
            "This product is out of stock.",
            "error"
        );
        return;
    }

    try {

        button.disabled = true;
        button.textContent = "ADDING...";

        message.textContent = "";

        const response = await fetch("/api/cart/add", {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                productId: product._id,
                variantSku: selectedVariant.variantSku,
                quantity: 1
            })
        });

        const result = await response.json();

        if (response.status === 401 || response.status === 403) {
            throw new Error("Please log in to add products to your cart.");
        }

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to add product to cart.");
        }

showCartMessage(
    message,
    "Product added to cart successfully.",
    "success"
);

await refreshCartCount();

    } catch (error) {

showCartMessage(
    message,
    error.message || "Something went wrong.",
    "error"
);

    } finally {

        button.disabled = false;
        button.innerHTML = '<i class="bi bi-bag"></i> Add to Cart';

    }
}

// --------------------------------------------------
// PRODUCT CARD
// --------------------------------------------------


function createProductCard(product) {

    const card = document.createElement("article");
    card.className = "product-card";

    const stock = getProductStock(product);
    const isOutOfStock = stock <= 0;

if (isOutOfStock) {
    card.classList.add("out-of-stock");
} else {
    card.classList.add("in-stock");
}

    // IMAGE SECTION

    const imageContainer = document.createElement("div");
    imageContainer.className = "card-img";

const stockTag = document.createElement("span");

stockTag.className = isOutOfStock
    ? "stock-tag out-of-stock-tag"
    : "stock-tag in-stock-tag";

stockTag.textContent = isOutOfStock
    ? "Out of Stock"
    : "In Stock";

imageContainer.appendChild(stockTag);

    const imageLink = document.createElement("a");
    imageLink.href = `/product/${encodeURIComponent(product._id)}`;

    const image = document.createElement("img");

    image.alt = product.name || "Cricket equipment";

    image.src =
        Array.isArray(product.images) && product.images[0]
            ? `/uploads/adminProducts/${product.images[0]}`
            : "/images/product-placeholder.png";

    image.addEventListener("error", () => {

        image.removeAttribute("src");
        image.alt = "Product image unavailable";

    }, { once: true });

    imageLink.appendChild(image);
    imageContainer.appendChild(imageLink);

// WISHLIST BUTTON

const wishlistButton = document.createElement("button");

wishlistButton.type = "button";
wishlistButton.className = "card-wishlist";

const defaultVariant = getDefaultVariant(product);

const isSaved = defaultVariant
    ? wishlistItems.has(
        getWishlistKey(product._id, defaultVariant.variantSku)
    )
    : false;

updateWishlistButton(wishlistButton, isSaved);

wishlistButton.addEventListener("click", () => {
    toggleWishlist(product, wishlistButton, cartMessage);
});

imageContainer.appendChild(wishlistButton);

    // CARD BODY

    const body = document.createElement("div");
    body.className = "card-body";

    const brand = document.createElement("p");
    brand.className = "card-brand";

brand.textContent =
    (typeof product.brand === "string"
        ? product.brand
        : product.brand?.name) ||
    product.brandId?.name ||
    product.brandName ||
    "";

    const name = document.createElement("h3");
    name.className = "card-name";

    const nameLink = document.createElement("a");

    nameLink.href = imageLink.href;
    nameLink.textContent = product.name || "Unnamed product";

    name.appendChild(nameLink);

// PRODUCT PRICE

const price = document.createElement("p");
price.className = "card-price";

// Discounted price
price.textContent = formatPrice(product.discountedListingPrice);

// Original price
const oldPrice = document.createElement("span");
oldPrice.className = "card-old-price";
oldPrice.textContent = formatPrice(product.listingPrice);

// Discount percentage
const discountBadge = document.createElement("span");
discountBadge.className = "offer-badge";
discountBadge.textContent = `${product.discountPercentage}% OFF`;

// Add all prices to the price element
price.append(oldPrice, discountBadge);

    // ADD TO CART BUTTON

    const cartButton = document.createElement("button");

    cartButton.type = "button";
    cartButton.className = "btn-card-cart";
    cartButton.disabled = isOutOfStock;

    // CART MESSAGE

    const cartMessage = document.createElement("p");

    cartMessage.className = "cart-message";
    cartMessage.setAttribute("role", "status");
    cartMessage.setAttribute("aria-live", "polite");

    if (isOutOfStock) {

        cartButton.innerHTML =
            '<i class="bi bi-bag"></i> Out of Stock';

    } else {

        cartButton.innerHTML =
            '<i class="bi bi-bag"></i> Add to Cart';

        cartButton.addEventListener("click", () => {
            addProductToCart(product, cartButton, cartMessage);
        });
    }

    body.append(brand, name, price, cartButton, cartMessage);

    card.append(imageContainer, body);

    return card;
}


// --------------------------------------------------
// RENDER PRODUCTS
// --------------------------------------------------

function renderProducts(products) {

    const fragment = document.createDocumentFragment();

    products.forEach(product => {

        fragment.appendChild(createProductCard(product));

    });

    productList.replaceChildren(fragment);

}

// --------------------------------------------------
// PAGINATION
// --------------------------------------------------

function renderPagination(pageInfo) {

    pagination.replaceChildren();

    const currentPage = Number(pageInfo.currentPage || 1);

    const totalPages = Number(pageInfo.totalPages || 0);

    if (totalPages <= 1) {
        return;
    }

    function createPageButton(label, page, disabled, active = false) {

        const button = document.createElement("button");

        button.type = "button";

        button.className = active
            ? "page-btn active"
            : "page-btn";

        button.textContent = label;

        button.disabled = disabled;

        button.addEventListener("click", () => {

            loadProducts(page);

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        });

        pagination.appendChild(button);

    }

    createPageButton(
        "Previous",
        currentPage - 1,
        currentPage <= 1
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
        currentPage >= totalPages
    );

}

// --------------------------------------------------
// CLEAR FILTERS
// --------------------------------------------------

function clearFilters() {

    clearTimeout(searchTimer);

    searchInput.value = "";

    minPriceInput.value = "";

    maxPriceInput.value = "";

    stockFilter.value = "";

    sortSelect.value = "newest";

    selectedCategoryId = "";

    selectedBrandId = "";

    selectedFormatId = "";

    // CLEAR BRAND CHECKBOX

    brandList
        .querySelectorAll('input[type="checkbox"]')
        .forEach(input => {
            input.checked = false;
        });

    // CLEAR FORMAT CHECKBOX

    formatList
        .querySelectorAll('input[type="checkbox"]')
        .forEach(input => {
            input.checked = false;
        });

    // RESET CATEGORY BUTTON

    categoryPills
        .querySelectorAll(".pill")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.category === ""
            );

        });

    priceError.hidden = true;

    loadProducts(1);

}

// --------------------------------------------------
// EVENT LISTENERS
// --------------------------------------------------

// SEARCH WITH DEBOUNCE

searchInput.addEventListener("input", () => {

    clearTimeout(searchTimer);

    clearSearchBtn.hidden = searchInput.value.trim() === "";

    searchTimer = setTimeout(() => {
        loadProducts(1);
    }, 350);

});

// CLEAR SEARCH

clearSearchBtn.addEventListener("click", () => {

    searchInput.value = "";

    clearTimeout(searchTimer);

    loadProducts(1);

});

// SORTING

sortSelect.addEventListener("change", () => {

    loadProducts(1);

});

// OPEN / CLOSE FILTER PANEL

filterToggle.addEventListener("click", () => {

    const isOpen = filterPanel.classList.toggle("open");

    filterToggle.setAttribute("aria-expanded", String(isOpen));

});

// APPLY FILTERS

applyFilterBtn.addEventListener("click", () => {

    loadProducts(1);

});

// CLEAR FILTERS

clearFiltersBtn.addEventListener("click", clearFilters);

emptyClearBtn.addEventListener("click", clearFilters);

// --------------------------------------------------
// INITIALIZE
// --------------------------------------------------

async function initializeShop() {

    // Load coupons independently.
    loadActiveCoupons();

    await refreshCartCount();

    await loadWishlistState();

    await loadProducts(1);

}

initializeShop();