
/* ======================================
   DOM ELEMENTS
====================================== */

const emptyWishlistSection = document.getElementById("emptyWishlistSection");
const populatedWishlistSection = document.getElementById("populatedWishlistSection");
const wishlistItemsContainer = document.getElementById("wishlistItemsContainer");
const wishlistHeading = document.getElementById("wishlistHeading");
const wishlistStatus = document.getElementById("wishlistStatus");


/* ======================================
   STATUS MESSAGE
====================================== */

function showMessage(message) {
    wishlistStatus.textContent = message;
}

function clearMessage() {
    wishlistStatus.textContent = "";
}


/* ======================================
   CURRENCY FORMATTER
====================================== */

function formatPrice(amount) {

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(amount);
}


/* ======================================
   RESPONSE HANDLER
====================================== */

async function getResponseData(response) {

    try {
        return await response.json();
    } catch (error) {
        throw new Error("Invalid response from server.");
    }
}


/* ======================================
   UPDATE WISHLIST COUNT
====================================== */

function updateWishlistCount(items) {

    wishlistHeading.textContent = `MY WISHLIST (${items.length} ITEMS)`;
}


/* ======================================
   UPDATE CART COUNT
====================================== */

function updateCartCount(items = []) {

    const count = items.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
    );

    document.querySelectorAll(".wishlist-cart-count").forEach(element => {
        element.textContent = count;
    });
}


/* ======================================
   LOAD CART COUNT
====================================== */

async function loadCartCount() {

    try {

        const response = await fetch("/api/cart", {
            method: "GET",
            credentials: "same-origin"
        });

        if (response.status === 404) {
            updateCartCount([]);
            return;
        }

        if (!response.ok) {
            return;
        }

        const result = await getResponseData(response);

        if (!result.success) {
            return;
        }

        updateCartCount(result.items || []);

    } catch (error) {

        console.error("Unable to load cart count:", error);
    }
}


/* ======================================
   LOAD WISHLIST
====================================== */

async function loadWishlist() {

    try {

        clearMessage();

        emptyWishlistSection.hidden = true;
        populatedWishlistSection.hidden = true;

        showMessage("Loading your wishlist...");

        const response = await fetch("/api/wishlist", {
            method: "GET",
            credentials: "same-origin"
        });

        if (response.status === 401) {
            showMessage("Your session has expired. Please log in again.");
            return;
        }

        if (response.status === 404) {

            updateWishlistCount([]);

            showEmptyWishlist();

            return;
        }

        if (!response.ok) {
            throw new Error("Unable to load your wishlist.");
        }

        const result = await getResponseData(response);

        if (!result.success) {
            throw new Error(result.message || "Unable to load your wishlist.");
        }

        const items = result.items || [];

        if (!Array.isArray(items)) {
            throw new Error("Invalid wishlist response from server.");
        }

        updateWishlistCount(items);

        if (items.length === 0) {

            showEmptyWishlist();

            return;
        }

        displayWishlist(items);

    } catch (error) {

        showMessage(error.message || "Network error. Please try again.");
    }
}


/* ======================================
   EMPTY WISHLIST
====================================== */

function showEmptyWishlist() {

    clearMessage();

    populatedWishlistSection.hidden = true;
    emptyWishlistSection.hidden = false;

    wishlistItemsContainer.replaceChildren();
}


/* ======================================
   DISPLAY WISHLIST
====================================== */

function displayWishlist(items) {

    clearMessage();

    emptyWishlistSection.hidden = true;
    populatedWishlistSection.hidden = false;

    wishlistItemsContainer.replaceChildren();

    items.forEach(item => {

        const card = createWishlistItem(item);

        wishlistItemsContainer.appendChild(card);
    });
}


/* ======================================
   CREATE WISHLIST ITEM
====================================== */

function createWishlistItem(item) {

    const product = item.productId;
    const variant = item.variantDetails;

    const card = document.createElement("article");
    card.className = "wishlist-item-card";

    // PRODUCT WAS DELETED
    if (!product || typeof product !== "object") {

        const details = document.createElement("div");
        details.className = "wishlist-item-details";

        const message = document.createElement("p");
        message.className = "wishlist-unavailable-message";
        message.textContent = "This product is no longer available.";

        details.appendChild(message);
        card.appendChild(details);

        return card;
    }

// PRODUCT IMAGE
const imageContainer = document.createElement("div");
imageContainer.className = "wishlist-item-image-container";

const imageLink = document.createElement("a");
imageLink.href = `/product/${encodeURIComponent(product._id)}`;

const image = document.createElement("img");
image.className = "wishlist-item-image";
image.alt = product.name || "Cricket product";

if (product.images && product.images.length > 0) {
    image.src = `/uploads/adminProducts/${encodeURIComponent(product.images[0])}`;
} else {
    image.alt = "Product image unavailable";
}

imageLink.appendChild(image);
imageContainer.appendChild(imageLink);

    // REMOVE BUTTON
    const removeButton = document.createElement("button");

    removeButton.type = "button";
    removeButton.className = "remove-wishlist-item";
    removeButton.textContent = "REMOVE";
    removeButton.setAttribute("aria-label", "Remove from wishlist");

    removeButton.dataset.action = "remove";
    removeButton.dataset.productId = product._id;
    removeButton.dataset.variantSku = item.variantSku;

    imageContainer.appendChild(removeButton);

    // PRODUCT DETAILS
    const details = document.createElement("div");
    details.className = "wishlist-item-details";

    // BRAND NAME
    if (product.brandId?.name) {

        const brand = document.createElement("p");
        brand.className = "wishlist-item-brand";
        brand.textContent = product.brandId.name;

        details.appendChild(brand);
    }

// PRODUCT NAME
const productName = document.createElement("h3");
productName.className = "wishlist-item-name";

const productNameLink = document.createElement("a");

productNameLink.href = `/product/${encodeURIComponent(product._id)}`;
productNameLink.textContent = product.name || "Product name unavailable";

productName.appendChild(productNameLink);

details.appendChild(productName);

    // SELECTED VARIANT DETAILS
    if (variant) {

        const variantDetails = [];

        if (variant.weight) {
            variantDetails.push(`Weight: ${variant.weight}`);
        }

        if (variant.size) {
            variantDetails.push(`Size: ${variant.size}`);
        }

        if (variant.grade) {
            variantDetails.push(`Grade: ${variant.grade}`);
        }

        if (variant.color) {
            variantDetails.push(`Color: ${variant.color}`);
        }

        if (variant.type) {
            variantDetails.push(`Type: ${variant.type}`);
        }

        if (variantDetails.length > 0) {

            const variantText = document.createElement("p");

            variantText.className = "wishlist-item-variant";
            variantText.textContent = variantDetails.join(" | ");

            details.appendChild(variantText);
        }
    }

    // DISCOUNT PRICES
    if (
        typeof item.originalPrice === "number" &&
        typeof item.discountedPrice === "number"
    ) {

        const priceContainer = document.createElement("div");
        priceContainer.className = "wishlist-price-container";

        const discountedPrice = document.createElement("p");
        discountedPrice.className = "wishlist-item-discounted-price";
        discountedPrice.textContent = formatPrice(item.discountedPrice);

        const originalPrice = document.createElement("p");
        originalPrice.className = "wishlist-item-original-price";
        originalPrice.textContent = formatPrice(item.originalPrice);

        const discountBadge = document.createElement("span");
        discountBadge.className = "wishlist-discount-badge";
        discountBadge.textContent = `${item.discountPercentage}% OFF`;

        priceContainer.append(
            discountedPrice,
            originalPrice,
            discountBadge
        );

        details.appendChild(priceContainer);
    }

    // AVAILABILITY
    const isAvailable =
        product.isListed === true &&
        variant !== null &&
        variant !== undefined &&
        Number(variant.stock) > 0;

    // SHOW UNAVAILABLE REASON
    if (!product.isListed) {

        const unavailableMessage = document.createElement("p");
        unavailableMessage.className = "wishlist-unavailable-message";
        unavailableMessage.textContent = "This product is currently unavailable.";

        details.appendChild(unavailableMessage);

    } else if (!variant) {

        const unavailableMessage = document.createElement("p");
        unavailableMessage.className = "wishlist-unavailable-message";
        unavailableMessage.textContent = "This selected variant is no longer available.";

        details.appendChild(unavailableMessage);

    } else if (Number(variant.stock) <= 0) {

        const unavailableMessage = document.createElement("p");
        unavailableMessage.className = "wishlist-unavailable-message";
        unavailableMessage.textContent = "Currently out of stock.";

        details.appendChild(unavailableMessage);
    }

    // ADD TO CART BUTTON
    const addToCartButton = document.createElement("button");

    addToCartButton.type = "button";
    addToCartButton.className = "wishlist-add-cart-btn";
    addToCartButton.dataset.action = "add-to-cart";

    addToCartButton.dataset.productId = product._id;
    addToCartButton.dataset.variantSku = item.variantSku;

    if (isAvailable) {

        addToCartButton.textContent = "ADD TO CART";

    } else {

        addToCartButton.textContent = "UNAVAILABLE";
        addToCartButton.disabled = true;
    }

    details.appendChild(addToCartButton);

    // APPEND CARD CONTENT
    card.append(imageContainer, details);

    return card;
}


/* ======================================
   DELETE WISHLIST ITEM
====================================== */

async function deleteWishlistItem(productId, variantSku) {

    const response = await fetch(
        `/api/wishlist/${encodeURIComponent(productId)}/${encodeURIComponent(variantSku)}`,
        {
            method: "DELETE",
            credentials: "same-origin"
        }
    );

    if (response.status === 401) {
        throw new Error("Your session has expired. Please log in again.");
    }

    const result = await getResponseData(response);

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to remove product.");
    }

    return true;
}


/* ======================================
   REMOVE WISHLIST ITEM
====================================== */

async function removeWishlistItem(productId, variantSku, button) {

    // Mandatory confirmation before deletion.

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

    try {

        clearMessage();

        button.disabled = true;

        await deleteWishlistItem(productId, variantSku);

        showMessage("Product removed from your wishlist.");

        await loadWishlist();

    } catch (error) {

        showMessage(error.message || "Unable to remove product.");

        button.disabled = false;
    }
}


/* ======================================
   ADD TO CART
====================================== */

async function addToCart(productId, variantSku, button) {

    try {

        clearMessage();

        button.disabled = true;

        button.textContent = "ADDING...";

        const response = await fetch("/api/cart/add", {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                productId,
                variantSku,
                quantity: 1
            })
        });

        if (response.status === 401) {
            throw new Error("Your session has expired. Please log in again.");
        }

        const result = await getResponseData(response);

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to add product to cart.");
        }

        await loadCartCount();

        showMessage("Product added to your cart successfully.");

        // Ask before also removing the product from Wishlist.

const confirmation = await showConfirm({
    title: "Remove from Wishlist?",
    message: "Product added to your cart successfully. Do you also want to remove it from your wishlist?",
    confirmText: "Remove",
    cancelText: "Keep",
    type: "warning"
});

        if (confirmation) {

            await deleteWishlistItem(productId, variantSku);

            await loadWishlist();

            showMessage("Product added to cart and removed from wishlist.");

        } else {

            button.disabled = false;

            button.textContent = "ADD TO CART";
        }

    } catch (error) {

        showMessage(error.message || "Unable to add product to cart.");

        button.disabled = false;

        button.textContent = "ADD TO CART";
    }
}


/* ======================================
   EVENT DELEGATION
====================================== */

wishlistItemsContainer.addEventListener("click", function (event) {

    const button = event.target.closest("button[data-action]");

    if (!button || button.disabled) {
        return;
    }

    const productId = button.dataset.productId;

    const variantSku = button.dataset.variantSku;


    if (button.dataset.action === "remove") {

        removeWishlistItem(productId, variantSku, button);
    }


    if (button.dataset.action === "add-to-cart") {

        addToCart(productId, variantSku, button);
    }

});


/* ======================================
   INITIAL LOAD
====================================== */

loadWishlist();

loadCartCount();
