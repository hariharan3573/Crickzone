
document.addEventListener("DOMContentLoaded", () => {
    loadCheckout();
});

const checkoutStatus = document.getElementById("checkoutStatus");
const emptyCheckoutSection = document.getElementById("emptyCheckoutSection");
const checkoutContent = document.getElementById("checkoutContent");

const addressList = document.getElementById("addressList");
const addressMessage = document.getElementById("addressMessage");
const noAddressMessage = document.getElementById("noAddressMessage");

const checkoutItems = document.getElementById("checkoutItems");
const summaryItemCount = document.getElementById("summaryItemCount");
const checkoutSubtotal = document.getElementById("checkoutSubtotal");
const checkoutShipping = document.getElementById("checkoutShipping");
const checkoutTotal = document.getElementById("checkoutTotal");

const placeOrderBtn = document.getElementById("placeOrderBtn");

const addAddressBtn = document.getElementById("addAddressBtn");

const addressModal = document.getElementById("addressModal");
const addressModalTitle = document.getElementById("addressModalTitle");
const closeAddressModal = document.getElementById("closeAddressModal");
const cancelAddressBtn = document.getElementById("cancelAddressBtn");
const addressForm = document.getElementById("addressForm");
const submitAddressBtn = document.getElementById("submitAddressBtn");
const addressFormMessage = document.getElementById("addressMessage");
const addressTypeInput = document.getElementById("addressType");
const addressTypeButtons = document.querySelectorAll(".address-type-btn");

const checkoutDescription = document.getElementById("checkoutDescription");
const paymentPanel = document.getElementById("paymentPanel");
const addressActions = document.getElementById("addressActions");
const backToCartLink = document.getElementById("backToCartLink");

const checkoutTitle = document.getElementById("checkoutTitle");
const checkoutBreadcrumbPreviousLink = document.getElementById("checkoutBreadcrumbPreviousLink");
const checkoutBreadcrumbCurrent = document.getElementById("checkoutBreadcrumbCurrent");
const deliveryAddressDescription = document.getElementById("deliveryAddressDescription");

let currentAddresses = [];
let editingAddressId = null;

let selectedAddressId = null;
let cartHasUnavailableItems = false;

// Detect whether checkout was opened for retrying an existing order
const checkoutParams = new URLSearchParams(window.location.search);
const retryOrderId = checkoutParams.get("orderId");
const isRetryMode = checkoutParams.has("orderId");

let retryOrder = null;
let isRetryEligible = false;

async function loadCheckout() {
    if (isRetryMode) {
        await loadRetryCheckout();
        return;
    }

    try {
        checkoutStatus.textContent = "Loading checkout...";

        const [cartResponse, profileResponse] = await Promise.all([
            fetch("/api/cart"),
            fetch("/api/users/me")
        ]);

        if (
            cartResponse.status === 401 ||
            profileResponse.status === 401
        ) {
            window.location.href = "/login";
            return;
        }

        const cartData = await cartResponse.json();
        const profileData = await profileResponse.json();
        updateCartCount(cartData.items || []);

        if (!profileResponse.ok || !profileData.success) {
            throw new Error(
                profileData.message || "Unable to load profile."
            );
        }

        if (cartResponse.status === 404) {
            showEmptyCheckout();
            return;
        }

        if (!cartResponse.ok || !cartData.success) {
            throw new Error(
                cartData.message || "Unable to load cart."
            );
        }

        if (!cartData.items || cartData.items.length === 0) {
            showEmptyCheckout();
            return;
        }

currentAddresses = profileData.user.addresses || [];

renderCartItems(cartData.items);
renderAddresses(currentAddresses);
renderPriceSummary(cartData, cartData.items);

        checkoutStatus.textContent = "";

        checkoutContent.hidden = false;
        emptyCheckoutSection.hidden = true;

        updatePlaceOrderButton();

    } catch (error) {
        console.error("Checkout loading error:", error);
        checkoutStatus.textContent =
            error.message || "Something went wrong. Please try again.";
    }
}

async function loadRetryCheckout() {
    try {
        checkoutStatus.textContent = "Loading your order...";

        const response = await fetch(
            `/api/orders/${encodeURIComponent(retryOrderId)}`
        );

        const result = await response.json();

        if (response.status === 401) {
            window.location.href = "/login";
            return;
        }

        if (!response.ok || !result.success || !result.data) {
            throw new Error(
                result.message || "Unable to load this order."
            );
        }

        retryOrder = result.data;

        const address = retryOrder.addressId;

        if (
            !Array.isArray(retryOrder.items) ||
            retryOrder.items.length === 0
        ) {
            throw new Error("This order has no items to display.");
        }

        renderRetryOrderItems(retryOrder.items);
        renderRetryAddress(address);
        renderRetryPriceSummary(retryOrder);

// Load the customer's saved addresses.
const profileResponse = await fetch("/api/users/me");
const profileData = await profileResponse.json();

if (profileResponse.status === 401) {
    window.location.href = "/login";
    return;
}

if (!profileResponse.ok || !profileData.success) {
    throw new Error(
        profileData.message || "Unable to load saved addresses."
    );
}

// Preselect the address used by the original order.
currentAddresses = profileData.user.addresses || [];

renderAddresses(
    currentAddresses,
    retryOrder.addressId?._id
);

// Restore normal checkout features.
paymentPanel.hidden = false;
addressActions.hidden = false;
addAddressBtn.hidden = false;
addressModal.hidden = true;

        const canRetry =
            retryOrder.paymentMethod === "Razorpay" &&
            ["pending", "failed"].includes(
                String(retryOrder.paymentStatus || "").toLowerCase()
            ) &&
            String(retryOrder.status || "").toLowerCase() === "order placed";

        isRetryEligible = canRetry;

        if (!canRetry) {
            checkoutStatus.textContent =
                "This order is not eligible for payment retry.";
        } else {
            checkoutStatus.textContent = "";
        }

        checkoutContent.hidden = false;
        emptyCheckoutSection.hidden = true;

        updatePlaceOrderButton();

    } catch (error) {
        console.error("Retry checkout loading error:", error);

        checkoutContent.hidden = true;
        checkoutStatus.textContent =
            error.message || "Unable to load your order.";
    }
}

function renderRetryOrderItems(items) {
    checkoutItems.replaceChildren();

    const totalQuantity = items.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
    );

    items.forEach(item => {
        const itemElement = document.createElement("div");
        itemElement.className = "checkout-item";

        const image = document.createElement("img");
        image.className = "checkout-item-image";
        image.alt = item.productName || "Order item";

        if (item.image) {
            image.src = `/uploads/adminProducts/${encodeURIComponent(item.image)}`;
        } else {
            image.hidden = true;
        }

        const details = document.createElement("div");
        details.className = "checkout-item-details";

        const name = document.createElement("p");
        name.className = "checkout-item-name";
        name.textContent = item.productName || "Product";

        const brand = document.createElement("p");
        brand.className = "checkout-item-meta";
        brand.textContent = item.brand || "";

        const variant = document.createElement("p");
        variant.className = "checkout-item-meta";
        variant.textContent = item.variantLabel || item.variantSku || "";

        const quantity = document.createElement("p");
        quantity.className = "checkout-item-meta";
        quantity.textContent = `Quantity: ${item.quantity}`;

        const price = document.createElement("p");
        price.className = "checkout-item-price";
        price.textContent = formatPrice(Number(item.price || 0));

        details.append(name);

        if (brand.textContent) {
            details.appendChild(brand);
        }

        if (variant.textContent) {
            details.appendChild(variant);
        }

        details.append(quantity, price);
        itemElement.append(image, details);
        checkoutItems.appendChild(itemElement);
    });

    summaryItemCount.textContent = totalQuantity;
}

function renderRetryAddress(address) {
    addressList.replaceChildren();

    if (!address || typeof address !== "object") {
        const message = document.createElement("p");
        message.textContent = "Saved delivery address is unavailable.";
        addressList.appendChild(message);
        return;
    }

    const card = document.createElement("div");
    card.className = "address-card selected";

    const type = document.createElement("span");
    type.className = "address-type-label";
    type.textContent = address.addressType || "DELIVERY ADDRESS";

    const name = document.createElement("h3");
    name.className = "address-name";
    name.textContent = address.fullName || "";

    const phone = document.createElement("p");
    phone.textContent = `+91 ${address.phone || ""}`;

    const addressText = document.createElement("p");
    addressText.textContent = [
        address.addressLine1,
        address.addressLine2,
        address.landmark,
        address.city,
        address.state,
        address.pincode
    ].filter(Boolean).join(", ");

    card.append(type, name, phone, addressText);
    addressList.appendChild(card);
}

function renderRetryPriceSummary(order) {
    const itemsTotal = Number(order.itemsTotal || 0);
    const discountAmount = Number(order.discountAmount || 0);
    const shippingFee = Number(order.shippingFee || 0);

    checkoutSubtotal.textContent = formatPrice(itemsTotal);
    checkoutShipping.textContent = formatPrice(shippingFee);
    checkoutTotal.textContent = formatPrice(Number(order.finalTotal || 0));

    const discountRow = document.getElementById("discountRow");
    const checkoutDiscount = document.getElementById("checkoutDiscount");

    if (discountAmount > 0) {
        discountRow.hidden = false;
        checkoutDiscount.textContent = `− ${formatPrice(discountAmount)}`;
    } else {
        discountRow.hidden = true;
    }
}

function showEmptyCheckout() {
    checkoutStatus.textContent = "";
    checkoutContent.hidden = true;
    emptyCheckoutSection.hidden = false;
}

function formatPrice(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(amount);
}

function updateCartCount(items = []) {
    const count = items.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
    );

    const cartCount = document.getElementById("cartCount");

    cartCount.textContent = count;
    cartCount.hidden = count === 0;
}




function renderCartItems(items) {
    checkoutItems.replaceChildren();

    cartHasUnavailableItems = items.some(
        item => item.isAvailable !== true
    );

    let totalQuantity = 0;

    items.forEach(item => {
        totalQuantity += item.quantity;

        const itemElement = document.createElement("div");
        itemElement.className = "checkout-item";

const productUrl =
    `/product/${encodeURIComponent(item.productId)}?variantSku=${encodeURIComponent(item.variantSku)}`;

        // Product image
        const imageLink = document.createElement("a");
        imageLink.href = productUrl;

        const image = document.createElement("img");
        image.className = "checkout-item-image";
        image.src = `/uploads/adminProducts/${encodeURIComponent(item.images[0])}`;
        image.alt = item.productName;

        imageLink.appendChild(image);

        // Product details
        const details = document.createElement("div");
        details.className = "checkout-item-details";

        const name = document.createElement("a");
        name.href = productUrl;
        name.className = "checkout-item-name";
        name.textContent = item.productName || "Unavailable product";

        const brand = document.createElement("p");
        brand.className = "checkout-item-meta";
        brand.textContent = item.brandName || "";

        // Selected variant details
const variant = document.createElement("p");
variant.className = "checkout-item-meta";

const variantDetails = [
    ["Grade", item.grade],
    ["Weight", item.weight],
    ["Size", item.size],
    ["Color", item.color],
    ["Type", item.type]
];

const availableVariantDetails = variantDetails
    .filter(([label, value]) =>
        value !== undefined &&
        value !== null &&
        String(value).trim() !== ""
    )
    .map(([label, value]) => `${label}: ${value}`);

variant.textContent = availableVariantDetails.join(" · ");

        const quantity = document.createElement("p");
        quantity.className = "checkout-item-meta";
        quantity.textContent = `Quantity: ${item.quantity}`;

        const price = document.createElement("p");
        price.className = "checkout-item-price";

        if (item.isAvailable) {
            price.textContent = formatPrice(item.discountedPrice);
        } else {
            price.textContent = "Currently unavailable";
            price.classList.add("text-danger");
        }

details.append(name, brand);

if (availableVariantDetails.length > 0) {
    details.appendChild(variant);
}

details.append(quantity, price);

        itemElement.append(imageLink, details);
        checkoutItems.appendChild(itemElement);
    });

    summaryItemCount.textContent = totalQuantity;
}







function renderAddresses(addresses, preferredAddressId = selectedAddressId) {

    addressList.replaceChildren();
    currentAddresses = addresses;

    if (addresses.length === 0) {
        selectedAddressId = null;
        noAddressMessage.hidden = false;
        updatePlaceOrderButton();
        return;
    }

    noAddressMessage.hidden = true;

    const preferredAddress = addresses.find(
        address => String(address._id) === String(preferredAddressId)
    );

    const defaultAddress = addresses.find(
        address => address.isDefault === true
    );

    const selectedAddress = preferredAddress || defaultAddress || addresses[0];

    selectedAddressId = selectedAddress._id;

    addresses.forEach(address => {

        const card = document.createElement("div");
        card.className = "address-card";

        if (String(address._id) === String(selectedAddressId)) {
            card.classList.add("selected");
        }

        const cardTop = document.createElement("div");
        cardTop.className = "address-card-top";

        const selectControl = document.createElement("label");
        selectControl.className = "address-select-control";

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "selectedAddress";
        radio.value = address._id;
        radio.checked = String(address._id) === String(selectedAddressId);

        radio.addEventListener("change", () => {
            selectedAddressId = address._id;

            document.querySelectorAll(".address-card").forEach(element => {
                element.classList.remove("selected");
            });

            card.classList.add("selected");
            updatePlaceOrderButton();
        });

        const type = document.createElement("span");
        type.className = "address-type-label";
        type.textContent = address.addressType || "ADDRESS";

        selectControl.append(radio, type);
        cardTop.appendChild(selectControl);

        if (address.isDefault) {
            const defaultLabel = document.createElement("span");
            defaultLabel.className = "default-address-label";
            defaultLabel.textContent = "DEFAULT";
            cardTop.appendChild(defaultLabel);
        }

        const name = document.createElement("h3");
        name.className = "address-name";
        name.textContent = address.fullName || "";

        const phone = document.createElement("p");
        phone.textContent = `+91 ${address.phone || ""}`;

        const addressText = document.createElement("p");
        addressText.textContent = [
            address.addressLine1,
            address.addressLine2,
            address.landmark,
            address.city,
            address.state,
            address.pincode
        ].filter(Boolean).join(", ");

        const actions = document.createElement("div");
        actions.className = "address-card-actions";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "EDIT";
        editButton.dataset.id = address._id;
        editButton.className = "edit-checkout-address";

        actions.appendChild(editButton);

        card.append(cardTop, name, phone, addressText, actions);
        addressList.appendChild(card);
    });

    updatePlaceOrderButton();
}

/* =====================================
   ADDRESS MODAL
===================================== */

function clearAddressErrors() {
    document.querySelectorAll(".address-error").forEach(error => {
        error.textContent = "";
    });
}

function showAddressError(elementId, message) {
    document.getElementById(elementId).textContent = message;
}

function setActiveAddressType(type) {
    addressTypeInput.value = type;

    addressTypeButtons.forEach(button => {
        button.classList.toggle("active", button.dataset.type === type);
    });
}

function openAddAddressModal() {
    editingAddressId = null;

    addressForm.reset();
    clearAddressErrors();

    addressModalTitle.textContent = "ADD NEW ADDRESS";
    submitAddressBtn.textContent = "SAVE ADDRESS";

    addressFormMessage.textContent = "";
    addressFormMessage.className = "address-message";

    setActiveAddressType("home");

    addressModal.hidden = false;
}

function openEditAddressModal(address) {
    editingAddressId = address._id;

    addressForm.reset();
    clearAddressErrors();

    addressModalTitle.textContent = "EDIT ADDRESS";
    submitAddressBtn.textContent = "UPDATE ADDRESS";

    document.getElementById("fullName").value = address.fullName || "";
    document.getElementById("phone").value = address.phone || "";
    document.getElementById("addressLine1").value = address.addressLine1 || "";
    document.getElementById("addressLine2").value = address.addressLine2 || "";
    document.getElementById("city").value = address.city || "";
    document.getElementById("state").value = address.state || "";
    document.getElementById("pincode").value = address.pincode || "";
    document.getElementById("landmark").value = address.landmark || "";
    document.getElementById("isDefault").checked = Boolean(address.isDefault);

    setActiveAddressType(address.addressType || "home");

    addressFormMessage.textContent = "";
    addressFormMessage.className = "address-message";

    addressModal.hidden = false;
}

function closeAddressFormModal() {
    addressModal.hidden = true;
    addressForm.reset();
    clearAddressErrors();

    addressFormMessage.textContent = "";
    addressFormMessage.className = "address-message";

    editingAddressId = null;
    setActiveAddressType("home");
}

/* Open Add modal */
addAddressBtn.addEventListener("click", openAddAddressModal);

/* Open Edit modal using event delegation */
addressList.addEventListener("click", event => {
    const editButton = event.target.closest(".edit-checkout-address");

    if (!editButton) {
        return;
    }

    const address = currentAddresses.find(
        item => String(item._id) === String(editButton.dataset.id)
    );

    if (address) {
        openEditAddressModal(address);
    }
});

/* Close modal */
closeAddressModal.addEventListener("click", closeAddressFormModal);
cancelAddressBtn.addEventListener("click", closeAddressFormModal);

/* Close when clicking the dark background */
addressModal.addEventListener("click", event => {
    if (event.target === addressModal) {
        closeAddressFormModal();
    }
});

/* Close with Escape key */
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !addressModal.hidden) {
        closeAddressFormModal();
    }
});

/* Address type buttons */
addressTypeButtons.forEach(button => {
    button.addEventListener("click", () => {
        setActiveAddressType(button.dataset.type);
        document.getElementById("addressTypeError").textContent = "";
    });
});

/* Refresh addresses from the existing profile API */
async function refreshCheckoutAddresses(preferredAddressId) {
    const response = await fetch("/api/users/me");
    const data = await response.json();

    if (response.status === 401) {
        window.location.href = "/login";
        return false;
    }

    if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to refresh addresses.");
    }

    currentAddresses = data.user.addresses || [];
    renderAddresses(currentAddresses, preferredAddressId);

    return true;
}

/* Validate and save address */
addressForm.addEventListener("submit", async event => {
    event.preventDefault();

    clearAddressErrors();
    addressFormMessage.textContent = "";

    const fullName = document.getElementById("fullName").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const addressLine1 = document.getElementById("addressLine1").value.trim();
    const addressLine2 = document.getElementById("addressLine2").value.trim();
    const city = document.getElementById("city").value.trim();
    const state = document.getElementById("state").value;
    const pincode = document.getElementById("pincode").value.trim();
    const landmark = document.getElementById("landmark").value.trim();
    const addressType = addressTypeInput.value;
    const isDefault = document.getElementById("isDefault").checked;

    let isValid = true;

if (!fullName) {
    showAddressError("fullNameError", "Full name is required.");
    isValid = false;
} else if (!/^[\p{L} ]+$/u.test(fullName)) {
    showAddressError(
        "fullNameError",
        "Name must contain only letters and spaces."
    );
    isValid = false;
}

    if (!phone) {
        showAddressError("phoneError", "Phone number is required.");
        isValid = false;
    } else if (!/^[6-9]\d{9}$/.test(phone)) {
        showAddressError("phoneError", "Enter a valid 10-digit phone number.");
        isValid = false;
    }

    if (!addressLine1) {
        showAddressError("addressLine1Error", "Address line 1 is required.");
        isValid = false;
    }

    if (!city) {
        showAddressError("cityError", "City is required.");
        isValid = false;
    }

    if (!state) {
        showAddressError("stateError", "Select a state.");
        isValid = false;
    }

    if (!pincode) {
        showAddressError("pincodeError", "Pincode is required.");
        isValid = false;
    } else if (!/^\d{6}$/.test(pincode)) {
        showAddressError("pincodeError", "Enter a valid 6-digit pincode.");
        isValid = false;
    }

    if (!addressType) {
        showAddressError("addressTypeError", "Select an address type.");
        isValid = false;
    }

    if (!isValid) {
        return;
    }

    const addressData = {
        fullName,
        phone,
        addressLine1,
        addressLine2,
        city,
        state,
        pincode,
        landmark,
        addressType,
        isDefault
    };

    submitAddressBtn.disabled = true;
    submitAddressBtn.textContent = editingAddressId
        ? "UPDATING..."
        : "SAVING...";

    try {
        const isEditing = Boolean(editingAddressId);

        const url = isEditing
            ? `/api/addresses/${editingAddressId}`
            : "/api/addresses";

        const response = await fetch(url, {
            method: isEditing ? "PUT" : "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(addressData)
        });

        const data = await response.json();

        if (response.status === 401) {
            window.location.href = "/login";
            return;
        }

        if (!response.ok) {
            throw new Error(data.message || "Unable to save address.");
        }

        const savedAddressId = data.address?._id || editingAddressId;

        const refreshed = await refreshCheckoutAddresses(savedAddressId);

        if (!refreshed) {
            return;
        }

        document.getElementById("checkoutAddressMessage").textContent =
            data.message || "Address saved successfully.";

        closeAddressFormModal();

    } catch (error) {
        console.error("Address save error:", error);

        addressFormMessage.textContent =
            error.message || "Something went wrong. Please try again.";

        addressFormMessage.className = "address-message error";

    } finally {
        submitAddressBtn.disabled = false;
        submitAddressBtn.textContent = editingAddressId
            ? "UPDATE ADDRESS"
            : "SAVE ADDRESS";
    }
});




function renderPriceSummary(cart, items) {

    // Calculate original subtotal before product discounts
    const originalSubtotal = items.reduce((total, item) => {
        return total + (item.originalPrice * item.quantity);
    }, 0);

    // Calculate total product discount
    const totalDiscount = items.reduce((total, item) => {
        const discount = item.originalPrice - item.discountedPrice;

        return total + (Math.max(0, discount) * item.quantity);
    }, 0);

    checkoutSubtotal.textContent = formatPrice(originalSubtotal);
    checkoutShipping.textContent = formatPrice(cart.shipping);
    checkoutTotal.textContent = formatPrice(cart.total);

    const discountRow = document.getElementById("discountRow");
    const checkoutDiscount = document.getElementById("checkoutDiscount");

    if (totalDiscount > 0) {
        discountRow.hidden = false;
        checkoutDiscount.textContent = `− ${formatPrice(totalDiscount)}`;
    } else {
        discountRow.hidden = true;
    }
}


let isOrderPlaced = false;

function updatePlaceOrderButton() {

    // Retry payment mode
    if (isRetryMode) {
        placeOrderBtn.disabled =
            !isRetryEligible ||
            isOrderPlaced;

        return;
    }

    // Normal checkout mode
    const hasAddress = Boolean(selectedAddressId);

    placeOrderBtn.disabled =
        !hasAddress ||
        cartHasUnavailableItems ||
        isOrderPlaced;
}


function resetPlaceOrderButton() {
    placeOrderBtn.textContent = isRetryMode
        ? "PAY NOW"
        : "PLACE ORDER";

    updatePlaceOrderButton();
}

async function startRazorpayPayment() {
    placeOrderBtn.disabled = true;
    placeOrderBtn.textContent = "CREATING PAYMENT...";
    checkoutStatus.textContent = "";

    try {
        // Step 1: Ask backend to create the order.
        const response = await fetch("/api/payment/create-order", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                addressId: selectedAddressId
            })
        });

        const result = await response.json();

        if (response.status === 401) {
            window.location.href = "/login";
            return;
        }

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Unable to create payment order."
            );
        }

        const { order, razorpayOrder, keyId } = result.data;

        if (!order || !razorpayOrder || !keyId) {
            throw new Error("Invalid payment details received from server.");
        }

        // Step 2: Configure Razorpay Checkout.
        const options = {
            key: keyId,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            name: "CRICKZONE",
            description: "Cricket Equipment Order",
            order_id: razorpayOrder.id,

            // Step 3: Receive payment response.
            handler: async function (paymentResponse) {
                placeOrderBtn.textContent = "VERIFYING PAYMENT...";
                checkoutStatus.textContent = "";

                try {
                    // Step 4: Verify payment through our backend.
                    const verifyResponse = await fetch("/api/payment/verify", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            razorpayOrder: paymentResponse.razorpay_order_id,
                            razorpayPayment: paymentResponse.razorpay_payment_id,
                            razorpaySignature: paymentResponse.razorpay_signature
                        })
                    });

                    const verifyResult = await verifyResponse.json();

                    if (verifyResponse.status === 401) {
                        window.location.href = "/login";
                        return;
                    }

                    if (!verifyResponse.ok || !verifyResult.success) {
                        throw new Error(
                            verifyResult.message || "Payment verification failed."
                        );
                    }

                    // Step 5: Use only the backend-verified order.
                    const orderData =
                        verifyResult.data.order || verifyResult.data;

                    if (!orderData || !orderData._id) {
                        throw new Error(
                            "Payment verified, but order details were not returned."
                        );
                    }

                    orderData.orderId = orderData._id;

                    sessionStorage.setItem(
                        "crickzoneLastOrder",
                        JSON.stringify(orderData)
                    );

                    isOrderPlaced = true;

                    window.location.href = "/order-success";

                } catch (error) {
                    console.error("Payment verification error:", error);

                    checkoutStatus.textContent =
                        error.message || "Payment verification failed.";

                    resetPlaceOrderButton();
                }
            },

            modal: {
                ondismiss: function () {
                    checkoutStatus.textContent =
                        "Payment was not completed. You can try again.";

                    resetPlaceOrderButton();
                }
            },

            theme: {
                color: "#1B5E20"
            }
        };

        // Step 6: Open Razorpay Checkout.
        const razorpay = new Razorpay(options);


razorpay.on("payment.failed", async function (response) {
    checkoutStatus.textContent =
        response.error?.description || "Payment failed. Please try again.";

    const paymentId = response.error?.metadata?.payment_id;

    if (!paymentId) {
        console.error("Razorpay did not provide a payment ID:", response.error);
        checkoutStatus.textContent =
            "Payment failed. We could not confirm the failure details. Please contact support.";
        resetPlaceOrderButton();
        return;
    }

    try {
        const failureResponse = await fetch("/api/payment/failure", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                orderId: order._id,
                paymentId
            })
        });

        const failureResult = await failureResponse.json();

        if (!failureResponse.ok || !failureResult.success) {
            throw new Error(
                failureResult.message || "Unable to record payment failure."
            );
        }

        checkoutStatus.textContent =
            "Payment failed. You can try again from My Orders.";

    } catch (error) {
        console.error("Payment failure recording error:", error);

        checkoutStatus.textContent =
            "Payment failed, but we could not update its status. Please check My Orders.";
    } finally {
        resetPlaceOrderButton();
    }
});


        razorpay.open();

        placeOrderBtn.textContent = "PAYMENT IN PROGRESS...";

    } catch (error) {
        console.error("Razorpay order creation error:", error);

        checkoutStatus.textContent =
            error.message || "Unable to start payment. Please try again.";

        resetPlaceOrderButton();
    }
}

async function startRetryRazorpayPayment(paymentMethod) {
    if (!retryOrder || !isRetryEligible) {
        checkoutStatus.textContent =
    "This order is not eligible for payment retry.";
        return;
    }

    try {
        placeOrderBtn.disabled = true;
        placeOrderBtn.textContent = "PROCESSING...";

        const response = await fetch("/api/payment/retry", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
body: JSON.stringify({
    orderId: retryOrder._id,
    addressId: selectedAddressId,
    paymentMethod
})
        });

const result = await response.json();

if (response.status === 401) {
    window.location.href = "/login";
    return;
}

if (!response.ok || !result.success) {
    throw new Error(
        result.message || "Unable to retry payment."
    );
}

const { order, razorpayOrder, keyId } = result.data || {};

if (!order || !order._id) {
    throw new Error("Invalid order details received from server.");
}

// COD: Update the existing order and skip Razorpay.
if (paymentMethod === "COD") {
    order.orderId = order._id;

    sessionStorage.setItem(
        "crickzoneLastOrder",
        JSON.stringify(order)
    );

    isOrderPlaced = true;
    window.location.href = "/order-success";
    return;
}

// Razorpay: Continue with the existing popup flow.
if (!razorpayOrder || !razorpayOrder.id || !keyId) {
    throw new Error("Invalid Razorpay payment details.");
}

        const options = {
            key: keyId,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            name: "CRICKZONE",
            description: "Retry Order Payment",
            order_id: razorpayOrder.id,

            handler: async function (paymentResponse) {
                try {
                    const verifyResponse = await fetch(
                        "/api/payment/verify",
                        {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({
                                razorpayOrder: paymentResponse.razorpay_order_id,
                                razorpayPayment: paymentResponse.razorpay_payment_id,
                                razorpaySignature: paymentResponse.razorpay_signature
                            })
                        }
                    );

                    const verifyResult = await verifyResponse.json();

                    if (!verifyResponse.ok || !verifyResult.success) {
                        throw new Error(
                            verifyResult.message || "Payment verification failed."
                        );
                    }

const orderData = verifyResult.data.order || verifyResult.data;

if (!orderData || !orderData._id) {
    throw new Error(
        "Payment verified, but order details were not returned."
    );
}

orderData.orderId = orderData.orderId || orderData._id;

sessionStorage.setItem(
    "crickzoneLastOrder",
    JSON.stringify(orderData)
);

window.location.href = "/order-success";

                } catch (error) {
                    console.error("Payment verification error:", error);
                   checkoutStatus.textContent = error.message;
                    resetPlaceOrderButton();
                }
            },

            modal: {
                ondismiss: function () {
                    resetPlaceOrderButton();
                }
            },

            theme: {
                color: "#D4AF37"
            }
        };

        const razorpay = new Razorpay(options);

        razorpay.on("payment.failed", async function (paymentResponse) {
            try {
                await fetch("/api/payment/failure", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        orderId: order._id,
                        paymentId: paymentResponse.error.metadata?.payment_id
                    })
                });
            } catch (error) {
                console.error("Payment failure update error:", error);
            }

           checkoutStatus.textContent =
    "Payment failed. Please try again.";
            resetPlaceOrderButton();
        });

        razorpay.open();

    } catch (error) {
        console.error("Retry payment error:", error);
        checkoutStatus.textContent =
    error.message || "Unable to retry payment.";
        resetPlaceOrderButton();
    }
}


placeOrderBtn.addEventListener("click", async () => {

if (isRetryMode) {
    const selectedPayment = document.querySelector(
        'input[name="paymentMethod"]:checked'
    );

    if (!selectedPayment) {
        checkoutStatus.textContent = "Please select a payment method.";
        return;
    }

    if (!selectedAddressId) {
        checkoutStatus.textContent = "Please select a delivery address.";
        return;
    }

    const paymentMethod =
        selectedPayment.value === "RAZORPAY"
            ? "Razorpay"
            : selectedPayment.value;

    if (!["COD", "Razorpay"].includes(paymentMethod)) {
        checkoutStatus.textContent = "Invalid payment method.";
        return;
    }

    await startRetryRazorpayPayment(paymentMethod);
    return;
}


    if (!selectedAddressId) {
        checkoutStatus.textContent =
            "Please select a delivery address.";
        return;
    }

    if (cartHasUnavailableItems) {
        checkoutStatus.textContent =
            "Remove unavailable products before placing the order.";
        return;
    }

    const selectedPayment = document.querySelector(
        'input[name="paymentMethod"]:checked'
    );

    if (!selectedPayment) {
        checkoutStatus.textContent =
            "Please select a payment method.";
        return;
    }

    // Razorpay payment
    if (selectedPayment.value === "RAZORPAY") {
        await startRazorpayPayment();
        return;
    }

    // Existing COD payment
    if (selectedPayment.value !== "COD") {
        checkoutStatus.textContent = "Invalid payment method.";
        return;
    }

    placeOrderBtn.disabled = true;
    placeOrderBtn.textContent = "PLACING ORDER...";
    checkoutStatus.textContent = "";

    try {
        const response = await fetch("/api/orders/place-cod", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                addressId: selectedAddressId
            })
        });

        const result = await response.json();

        if (response.status === 401) {
            window.location.href = "/login";
            return;
        }

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Unable to place your order."
            );
        }

        const orderData = result.data || result.order;

        if (!orderData || !orderData._id) {
            throw new Error(
                "Order was placed, but order details were not returned by the server."
            );
        }

        orderData.orderId = orderData._id;

        sessionStorage.setItem(
            "crickzoneLastOrder",
            JSON.stringify(orderData)
        );

        isOrderPlaced = true;

        window.location.href = "/order-success";

    } catch (error) {
        console.error("Place COD order error:", error);

        checkoutStatus.textContent =
            error.message || "Something went wrong. Please try again.";

    } finally {
        placeOrderBtn.textContent = "PLACE ORDER";
        updatePlaceOrderButton();
    }
});
