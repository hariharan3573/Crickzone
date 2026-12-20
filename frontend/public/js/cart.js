
// ======================================
// DOM ELEMENTS
// ======================================

const emptyCartSection = document.getElementById("emptyCartSection");
const populatedCartSection = document.getElementById("populatedCartSection");
const cartItemsContainer = document.getElementById("cartItemsContainer");

const cartSubtotal = document.getElementById("cartSubtotal");
const cartShipping = document.getElementById("cartShipping");
const cartTotal = document.getElementById("cartTotal");

const checkoutBtn = document.getElementById("checkoutBtn");


// ======================================
// STATUS MESSAGE
// ======================================

const statusMessage = document.createElement("p");
statusMessage.className = "cart-status-message";
statusMessage.setAttribute("role", "status");

document.querySelector(".cart-main").prepend(statusMessage);

function showMessage(message) {
    statusMessage.textContent = message;
}

function clearMessage() {
    statusMessage.textContent = "";
}


// ======================================
// CURRENCY FORMATTER
// ======================================

function formatPrice(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(amount);
}


// ======================================
// UPDATE CART COUNT
// ======================================

function updateCartCount(items = []) {

    const count = items.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
    );

    document.querySelectorAll(".cart-count").forEach(element => {
        element.textContent = count;
        element.hidden = false;
    });
}


// ======================================
// GET CART
// ======================================

async function loadCart() {

    try {
        clearMessage();

        emptyCartSection.hidden = true;
        populatedCartSection.hidden = true;

        showMessage("Loading your cart...");

        const response = await fetch("/api/cart", {
            method: "GET",
            credentials: "same-origin"
        });

        if (response.status === 404) {
            updateCartCount([]);
            showEmptyCart();
            return;
        }

        if (response.status === 401) {
            showMessage("Your session has expired. Please log in again.");
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to load your cart.");
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error(result.message || "Unable to load your cart.");
        }

        const items = result.items || [];

        updateCartCount(items);

        if (items.length === 0) {
            showEmptyCart();
            return;
        }

        displayCart(items, result);

    } catch (error) {
        showMessage(error.message || "Network error. Please try again.");
    }
}


// ======================================
// EMPTY CART
// ======================================

function showEmptyCart() {

    clearMessage();

    populatedCartSection.hidden = true;
    emptyCartSection.hidden = false;
}


// ======================================
// DISPLAY CART
// ======================================

function displayCart(items, result) {

    clearMessage();

    emptyCartSection.hidden = true;
    populatedCartSection.hidden = false;

    cartItemsContainer.replaceChildren();

    items.forEach(item => {

        const cartItem = createCartItem(item);

        cartItemsContainer.appendChild(cartItem);
    });

    cartSubtotal.textContent = formatPrice(result.subtotal || 0);
    cartShipping.textContent = formatPrice(result.shipping || 0);
    cartTotal.textContent = formatPrice(result.total || 0);

const hasUnavailableItems = items.some(
    item => item.isAvailable !== true
);

checkoutBtn.disabled = hasUnavailableItems;
}


// ======================================
// CREATE CART ITEM
// ======================================

function createCartItem(item) {

    const card = document.createElement("div");

    card.className = "cart-item";

    if (!item.isAvailable) {
        card.classList.add("cart-item-unavailable");
    }


// PRODUCT IMAGE

const imageLink = document.createElement("a");
imageLink.className = "cart-item-image-link";
imageLink.href = `/product/${encodeURIComponent(item.productId)}`;

const image = document.createElement("img");

image.className = "cart-item-image";
image.alt = item.productName || "Cricket product";

if (item.images && item.images.length > 0) {
    image.src = `/uploads/adminProducts/${item.images[0]}`;
} else {
    image.alt = "Product image unavailable";
}

imageLink.appendChild(image);


    // PRODUCT DETAILS

    const details = document.createElement("div");

    details.className = "cart-item-details";


    // BRAND NAME

    if (item.brandName) {

        const brandName = document.createElement("p");

        brandName.className = "cart-item-brand";
        brandName.textContent = item.brandName;

        details.appendChild(brandName);
    }


// PRODUCT NAME

if (item.productName) {

    const productName = document.createElement("h3");
    productName.className = "cart-item-name";

    const productLink = document.createElement("a");
    productLink.href = `/product/${encodeURIComponent(item.productId)}`;
    productLink.textContent = item.productName;

    productName.appendChild(productLink);

    details.appendChild(productName);
}

// VIEW PRODUCT DETAILS

const viewDetails = document.createElement("a");

viewDetails.href = `/product/${encodeURIComponent(item.productId)}`;
viewDetails.className = "view-product-details";
viewDetails.textContent = "View Details →";

details.appendChild(viewDetails);

    // VARIANT DETAILS

    const variantDetails = [];

    if (item.weight) {
        variantDetails.push(`Weight: ${item.weight}`);
    }

    if (item.size) {
        variantDetails.push(`Size: ${item.size}`);
    }

    if (item.grade !== undefined) {
        variantDetails.push(`Grade: ${item.grade}`);
    }

    if (item.color) {
        variantDetails.push(`Color: ${item.color}`);
    }

    if (item.type) {
        variantDetails.push(`Type: ${item.type}`);
    }

    if (variantDetails.length > 0) {

        const variant = document.createElement("p");

        variant.className = "cart-item-variant";
        variant.textContent = variantDetails.join(" | ");

        details.appendChild(variant);
    }


// PRICE

if (item.discountedPrice !== undefined) {

    const priceContainer = document.createElement("div");
    priceContainer.className = "cart-price-container";

    const discountedPrice = document.createElement("p");
    discountedPrice.className = "cart-item-price";
    discountedPrice.textContent = formatPrice(item.discountedPrice);

    const originalPrice = document.createElement("span");
    originalPrice.className = "cart-item-old-price";
    originalPrice.textContent = formatPrice(item.originalPrice);

    const discountBadge = document.createElement("span");
    discountBadge.className = "cart-item-discount";
    discountBadge.textContent = `${item.discountPercentage}% OFF`;

    priceContainer.append(
        discountedPrice,
        originalPrice,
        discountBadge
    );

    details.appendChild(priceContainer);
}


    // UNAVAILABLE MESSAGE

    if (!item.isAvailable) {

        const unavailable = document.createElement("p");

        unavailable.className = "unavailable-message";
        unavailable.textContent = "This product is currently unavailable.";

        details.appendChild(unavailable);
    }


    // ACTIONS

    const actions = document.createElement("div");

    actions.className = "cart-item-actions";


    // REMOVE BUTTON

    const removeButton = document.createElement("button");

    removeButton.type = "button";
    removeButton.className = "remove-cart-item";
    removeButton.innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg"
         width="18"
         height="18"
         viewBox="0 0 24 24"
         fill="none"
         stroke="currentColor"
         stroke-width="2"
         stroke-linecap="round"
         stroke-linejoin="round">
        <path d="M3 6h18"/>
        <path d="M8 6V4h8v2"/>
        <path d="M19 6l-1 14H6L5 6"/>
        <path d="M10 11v5"/>
        <path d="M14 11v5"/>
    </svg>
`;
    removeButton.setAttribute("aria-label", "Remove product");

    removeButton.dataset.action = "remove";
    removeButton.dataset.productId = item.productId;
    removeButton.dataset.variantSku = item.variantSku;

    actions.appendChild(removeButton);


    // QUANTITY CONTROLS

    if (item.isAvailable) {

        const quantityControl = document.createElement("div");

        quantityControl.className = "quantity-control";


        // DECREASE BUTTON

        const decreaseButton = document.createElement("button");

        decreaseButton.type = "button";
        decreaseButton.textContent = "−";
        decreaseButton.disabled = item.quantity <= 1;

        decreaseButton.dataset.action = "decrease";
        decreaseButton.dataset.productId = item.productId;
        decreaseButton.dataset.variantSku = item.variantSku;
        decreaseButton.dataset.quantity = item.quantity;


        // CURRENT QUANTITY

        const quantityValue = document.createElement("span");

        quantityValue.className = "quantity-value";
        quantityValue.textContent = item.quantity;


        // INCREASE BUTTON

        const increaseButton = document.createElement("button");

        increaseButton.type = "button";
        increaseButton.textContent = "+";
        increaseButton.disabled = item.quantity >= item.stock;

        increaseButton.dataset.action = "increase";
        increaseButton.dataset.productId = item.productId;
        increaseButton.dataset.variantSku = item.variantSku;
        increaseButton.dataset.quantity = item.quantity;


        quantityControl.append(
            decreaseButton,
            quantityValue,
            increaseButton
        );

        actions.appendChild(quantityControl);
    }


    // APPEND ALL ELEMENTS

card.append(imageLink, details, actions);

    return card;
}


// ======================================
// UPDATE QUANTITY
// ======================================

async function updateQuantity(productId, variantSku, quantity) {

    try {
        clearMessage();

        const response = await fetch(
            `/api/cart/${encodeURIComponent(productId)}/${encodeURIComponent(variantSku)}`,
            {
                method: "PATCH",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ quantity })
            }
        );

        if (response.status === 401) {
            showMessage("Your session has expired. Please log in again.");
            return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to update quantity.");
        }

        await loadCart();

    } catch (error) {
        showMessage(error.message || "Network error. Please try again.");
    }
}


// ======================================
// REMOVE CART ITEM
// ======================================

async function removeCartItem(productId, variantSku) {

    // Mandatory confirmation before deletion.

// Mandatory confirmation before deletion.

const confirmation = await showConfirm({
    title: "Remove Cart Item",
    message: "Are you sure you want to remove this product from your cart?",
    confirmText: "Remove",
    cancelText: "Cancel",
    confirmClass: "btn-danger"
});

if (!confirmation) {
    return;
}

    try {
        clearMessage();

        const response = await fetch(
            `/api/cart/${encodeURIComponent(productId)}/${encodeURIComponent(variantSku)}`,
            {
                method: "DELETE",
                credentials: "same-origin"
            }
        );

        if (response.status === 401) {
            showMessage("Your session has expired. Please log in again.");
            return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to remove product.");
        }

        await loadCart();

    } catch (error) {
        showMessage(error.message || "Network error. Please try again.");
    }
}


// ======================================
// EVENT DELEGATION
// ======================================

cartItemsContainer.addEventListener("click", function (event) {

    const button = event.target.closest("button[data-action]");

    if (!button) {
        return;
    }

    const productId = button.dataset.productId;
    const variantSku = button.dataset.variantSku;


    if (button.dataset.action === "remove") {

        removeCartItem(productId, variantSku);
    }


    if (button.dataset.action === "increase") {

        const quantity = Number(button.dataset.quantity);

        updateQuantity(productId, variantSku, quantity + 1);
    }


    if (button.dataset.action === "decrease") {

        const quantity = Number(button.dataset.quantity);

        if (quantity > 1) {
            updateQuantity(productId, variantSku, quantity - 1);
        }
    }

});


// ======================================
// CHECKOUT NAVIGATION
// ======================================

checkoutBtn.addEventListener("click", () => {
    window.location.href = "/checkout";
});


// ======================================
// INITIAL LOAD
// ======================================

loadCart();
