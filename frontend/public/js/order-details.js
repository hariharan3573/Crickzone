
document.addEventListener("DOMContentLoaded", () => {


async function loadCartCount() {
    const cartCountElement = document.getElementById("cartCount");

    try {
        const response = await fetch("/api/cart", {
            method: "GET",
            credentials: "same-origin"
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            return;
        }

        const count = (result.items || []).reduce(
            (total, item) => total + Number(item.quantity || 0),
            0
        );

        cartCountElement.textContent = count;
        cartCountElement.hidden = count === 0;

    } catch (error) {
        console.error("Unable to load cart count:", error);
    }
}

    const messageElement = document.getElementById("orderDetailsMessage");
    const contentElement = document.getElementById("orderDetailsContent");

    const orderIdElement = document.getElementById("orderId");
    const orderDateElement = document.getElementById("orderDate");
    const orderStatusElement = document.getElementById("orderStatus");
    const paymentMethodElement = document.getElementById("paymentMethod");
    const paymentStatusElement = document.getElementById("paymentStatus");
    const estimatedDeliveryElement = document.getElementById("estimatedDelivery");

    const addressNameElement = document.getElementById("addressName");
    const addressPhoneElement = document.getElementById("addressPhone");
    const addressFullElement = document.getElementById("addressFull");

    const itemsTotalElement = document.getElementById("itemsTotal");
    const discountAmountElement = document.getElementById("discountAmount");
    const shippingFeeElement = document.getElementById("shippingFee");
    const finalTotalElement = document.getElementById("finalTotal");

    const orderItemsCountElement = document.getElementById("orderItemsCount");
    const orderItemsListElement = document.getElementById("orderItemsList");
const cancelOrderButton = document.getElementById("cancelOrderButton");
const cancelOrderWrapper = document.getElementById("cancelOrderWrapper");

const returnOrderWrapper = document.getElementById("returnOrderWrapper");
const returnReasonElement = document.getElementById("returnReason");
const returnOrderButton = document.getElementById("returnOrderButton");
const returnRequestMessage = document.getElementById("returnRequestMessage");

// Return Status Elements
const returnStatusSection = document.getElementById("returnStatusSection");
const returnStatusTitle = document.getElementById("returnStatusTitle");
const returnStatusDate = document.getElementById("returnStatusDate");
const returnReasonDisplay = document.getElementById("returnReasonDisplay");

// Refund Details Elements
const refundDetailsSection = document.getElementById("refundDetailsSection");
const refundTransactionsList = document.getElementById("refundTransactionsList");
const viewRefundDetailsButton = document.getElementById("viewRefundDetailsButton");
const refundDetailsModal = document.getElementById("refundDetailsModal");
const closeRefundModalButton = document.getElementById("closeRefundModalButton");

// Cancellation Status Elements
const cancelStatusSection = document.getElementById("cancelStatusSection");
const cancelStatusDate = document.getElementById("cancelStatusDate");

const downloadInvoiceWrapper = document.getElementById("downloadInvoiceWrapper");
const downloadInvoiceButton = document.getElementById("downloadInvoiceButton");

    let currentOrder = null;

    const orderId = window.location.pathname
        .split("/")
        .filter(Boolean)
        .pop();

    function showMessage(message) {
        messageElement.textContent = message;
        messageElement.hidden = false;
        contentElement.hidden = true;
    }

    function formatCurrency(amount) {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(Number(amount) || 0);
    }

    function formatDate(dateValue) {
        if (!dateValue) {
            return "Not available";
        }

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "Not available";
        }

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function setText(element, value) {
        element.textContent =
            value === undefined || value === null || value === ""
                ? "Not available"
                : value;
    }

    function updateOrderTracker(status) {
    const steps = document.querySelectorAll(".tracker-step");

const statusOrder = {
    "order placed": 0,
    shipped: 1,
    "out for delivery": 2,
    delivered: 3
};

if (String(status).toLowerCase() === "cancelled") {
    steps.forEach((step) => {
        step.classList.remove("completed", "current");

        const icon = step.querySelector(".tracker-icon");
        icon.style.visibility = "hidden";
    });

    return;
}

    const currentIndex = statusOrder[String(status).toLowerCase()] ?? 0;

    steps.forEach((step, index) => {
        step.classList.remove("completed", "current");

        const icon = step.querySelector(".tracker-icon");

        if (index <= currentIndex) {
            step.classList.add("completed");
            icon.style.visibility = "visible";
        } else {
            icon.style.visibility = "hidden";
        }

        if (index === currentIndex) {
            step.classList.add("current");
        }
    });
}

function renderOrderItems(items) {
    orderItemsListElement.replaceChildren();

    orderItemsCountElement.textContent =
        `${items.length} item${items.length === 1 ? "" : "s"}`;

    const orderStatus = String(currentOrder?.status || "").toLowerCase();
    const paymentStatus = String(currentOrder?.paymentStatus || "").toLowerCase();
    const paymentMethod = String(currentOrder?.paymentMethod || "").toLowerCase();

    const canCancelItems =
        orderStatus === "order placed" &&
        (
            paymentMethod === "cod" ||
            (paymentMethod === "razorpay" && paymentStatus === "paid")
        );

    items.forEach((item) => {
        const itemElement = document.createElement("div");
        itemElement.className = "order-item";

        const imageElement = document.createElement("img");
        imageElement.className = "order-item-image";
        imageElement.alt = item.productName || "Product image";

        if (item.image) {
            const imagePath = item.image
                .trim()
                .replace(/\\/g, "/")
                .replace(/^\/+/, "");

            if (imagePath.startsWith("http")) {
                imageElement.src = imagePath;
            } else if (imagePath.startsWith("uploads/")) {
                imageElement.src = `/${imagePath}`;
            } else if (imagePath.startsWith("adminProducts/")) {
                imageElement.src = `/uploads/${imagePath}`;
            } else {
                imageElement.src = `/uploads/adminProducts/${imagePath}`;
            }
        }

        const infoElement = document.createElement("div");
        infoElement.className = "order-item-info";

        const nameElement = document.createElement("p");
        nameElement.className = "order-item-name";
        setText(nameElement, item.productName);

        const brandElement = document.createElement("p");
        brandElement.className = "order-item-brand";
        setText(
            brandElement,
            item.brand ? `Brand: ${item.brand}` : "Brand unavailable"
        );

        const variantElement = document.createElement("p");
        variantElement.className = "order-item-variant";
        setText(
            variantElement,
            item.variantLabel || "Variant details unavailable"
        );

        const quantityElement = document.createElement("p");
        quantityElement.className = "order-item-quantity";

        const orderedQuantity = Number(item.quantity) || 0;
        const cancelledQuantity = Number(item.cancelledQuantity) || 0;
        const remainingQuantity = Math.max(
            0,
            orderedQuantity - cancelledQuantity
        );

        setText(
            quantityElement,
            `Ordered: ${orderedQuantity} | Cancelled: ${cancelledQuantity} | Remaining: ${remainingQuantity}`
        );

        const priceElement = document.createElement("p");
        priceElement.className = "order-item-price";
        setText(priceElement, formatCurrency(item.price));

        infoElement.append(
            nameElement,
            brandElement,
            variantElement,
            quantityElement
        );

        // Add cancellation controls only when this item has active quantity.
        if (
            canCancelItems &&
            remainingQuantity > 0 &&
            item._id
        ) {
           const cancellationControls = document.createElement("div");
cancellationControls.className = "item-cancellation-controls";

const quantityStepper = document.createElement("div");
quantityStepper.className = "cancel-quantity-stepper";

const decreaseButton = document.createElement("button");
decreaseButton.type = "button";
decreaseButton.className = "quantity-stepper-button";
decreaseButton.textContent = "−";
decreaseButton.setAttribute("aria-label", "Decrease quantity");

const quantityInput = document.createElement("input");
quantityInput.type = "text";
quantityInput.className = "cancel-item-quantity";
quantityInput.value = "1";
quantityInput.readOnly = true;
quantityInput.dataset.itemId = item._id;

const increaseButton = document.createElement("button");
increaseButton.type = "button";
increaseButton.className = "quantity-stepper-button";
increaseButton.textContent = "+";
increaseButton.setAttribute("aria-label", "Increase quantity");

const quantityMessage = document.createElement("p");
quantityMessage.className = "cancel-quantity-message";
quantityMessage.hidden = true;
quantityMessage.setAttribute("role", "status");

let messageTimer;

function showQuantityMessage(message) {
    quantityMessage.textContent = message;
    quantityMessage.hidden = false;

    clearTimeout(messageTimer);

    messageTimer = setTimeout(() => {
        quantityMessage.hidden = true;
        quantityMessage.textContent = "";
    }, 2500);
}

decreaseButton.addEventListener("click", () => {
    const currentQuantity = Number(quantityInput.value);

    if (currentQuantity <= 1) {
        showQuantityMessage("You cannot go below 1 item.");
        return;
    }

    quantityInput.value = String(currentQuantity - 1);
    quantityMessage.hidden = true;
});

increaseButton.addEventListener("click", () => {
    const currentQuantity = Number(quantityInput.value);

    if (currentQuantity >= remainingQuantity) {
        showQuantityMessage(
            "You cannot cancel more items than you ordered."
        );
        return;
    }

    quantityInput.value = String(currentQuantity + 1);
    quantityMessage.hidden = true;
});

quantityStepper.append(
    decreaseButton,
    quantityInput,
    increaseButton
);

const cancelItemButton = document.createElement("button");
cancelItemButton.type = "button";
cancelItemButton.className = "cancel-item-button";
cancelItemButton.textContent = "Cancel Item";
cancelItemButton.dataset.itemId = item._id;

cancellationControls.append(
    quantityStepper,
    cancelItemButton,
    quantityMessage
);

infoElement.appendChild(cancellationControls);
        } else if (remainingQuantity === 0) {
            const cancelledLabel = document.createElement("p");
            cancelledLabel.className = "item-cancelled-label";
            cancelledLabel.textContent = "This item is fully cancelled.";
            infoElement.appendChild(cancelledLabel);
        }

        itemElement.append(
            imageElement,
            infoElement,
            priceElement
        );

        orderItemsListElement.appendChild(itemElement);
    });
}


function renderOrder(order) {
    currentOrder = order;

const orderStatus = String(order.status || "").toLowerCase().trim();
const returnStatus = String(order.returnStatus || "").toLowerCase().trim();
const paymentStatus = String(order.paymentStatus || "").toLowerCase().trim();
const paymentMethod = String(order.paymentMethod || "").toLowerCase().trim();

downloadInvoiceWrapper.hidden = !(
    orderStatus === "delivered" &&
    paymentStatus === "paid"
);

cancelOrderWrapper.hidden = !(
    orderStatus === "order placed" &&
    (
        paymentMethod === "cod" ||
        (paymentMethod === "razorpay" && paymentStatus === "paid")
    )
);

returnOrderWrapper.hidden = !(
    orderStatus === "delivered" &&
    paymentStatus === "paid" &&
    order.returnStatus == null
);


// Return Status
const isReturnRequested = returnStatus === "requested";
const isReturnApproved = returnStatus === "approved";
const isReturnRejected = returnStatus === "rejected";
const isReturnCompleted = returnStatus === "completed";

const hasReturnStatus =
    isReturnRequested ||
    isReturnApproved ||
    isReturnRejected ||
    isReturnCompleted;

// Hide order tracker after return completion or cancellation
document.querySelector(".order-tracker-card").hidden =
    isReturnCompleted || orderStatus === "cancelled";

// Show return status for every recognized return state
returnStatusSection.hidden = !hasReturnStatus;

if (hasReturnStatus) {

    if (isReturnRequested) {
        returnStatusTitle.textContent =
            "Your return request is under review.";

    } else if (isReturnApproved) {
        returnStatusTitle.textContent =
            "Your return request has been approved.";

    } else if (isReturnRejected) {
        returnStatusTitle.textContent =
            "Your return request has been rejected.";

    } else if (isReturnCompleted) {
        returnStatusTitle.textContent =
            "Your return has been completed and the refund has been processed.";
    }

    setText(returnReasonDisplay, order.returnReason);

    const returnDate = isReturnCompleted
        ? order.returnedAt
        : order.returnRequestedAt;

    setText(returnStatusDate, formatDate(returnDate));
}

// Cancellation Status
const isCancelled = orderStatus === "cancelled";

cancelStatusSection.hidden = !isCancelled;

if (isCancelled) {
    setText(cancelStatusDate, formatDate(order.cancelledAt));
}

// Refund Details
const refunds = Array.isArray(order.refunds)
    ? order.refunds
    : [];

refundTransactionsList.replaceChildren();

refundDetailsSection.hidden = refunds.length === 0;

for (const [index, refund] of refunds.entries()) {

    const transactionElement = document.createElement("div");
    transactionElement.className = "refund-transaction";

    const titleElement = document.createElement("h4");
    titleElement.textContent = `Refund ${index + 1}`;

    const refundDetails = [
        {
            label: "Refund Method",
            value: refund.method || "CRICKZONE WALLET"
        },
        {
            label: "Transaction ID",
            value: refund.transactionId || "Not available"
        },
        {
            label: "Refund Amount",
            value: formatCurrency(refund.amount)
        },
        {
            label: "Refund Date",
            value: formatDate(refund.refundedAt)
        }
    ];

    transactionElement.appendChild(titleElement);

    for (const detail of refundDetails) {
        const row = document.createElement("div");
        row.className = "payment-summary-row";

        const label = document.createElement("span");
        label.textContent = detail.label;

        const value = document.createElement("strong");
        value.textContent = detail.value;

        row.append(label, value);
        transactionElement.appendChild(row);
    }

    refundTransactionsList.appendChild(transactionElement);
}

    setText(orderIdElement, order._id);
    setText(orderDateElement, formatDate(order.createdAt));

const isPaymentFailed =
    String(order.paymentStatus).toLowerCase() === "failed";

const displayStatus = isPaymentFailed
    ? "Payment Failed"
    : order.status === "order placed"
        ? "Order Placed"
        : order.status.charAt(0).toUpperCase() + order.status.slice(1);

setText(orderStatusElement, displayStatus);

// Hide delivery progress when payment has failed.
const orderTrackerCard = document
    .getElementById("orderTracker")
    .closest(".order-tracker-card");

orderTrackerCard.hidden = isPaymentFailed;

if (!isPaymentFailed) {
    updateOrderTracker(order.status);
}
        setText(paymentMethodElement, order.paymentMethod);
        setText(paymentStatusElement, order.paymentStatus);
setText(
    estimatedDeliveryElement,
    isPaymentFailed
        ? "Not applicable"
        : formatDate(order.estimatedDelivery)
);

        const address = order.addressId;

        if (address && typeof address === "object") {
            setText(addressNameElement, address.fullName);
            setText(addressPhoneElement, address.phone);

            const addressParts = [
                address.addressLine1,
                address.addressLine2,
                address.city,
                address.state,
                address.pincode
            ].filter(Boolean);

            setText(
                addressFullElement,
                addressParts.join(", ")
            );
        } else {
            setText(addressNameElement, "Address unavailable");
            setText(addressPhoneElement, "");
            setText(addressFullElement, "");
        }


        // Calculate the payment summary using remaining quantities.
        let remainingItemsTotal = 0;
        let remainingDiscountAmount = 0;
        let hasRemainingItems = false;

        for (const item of order.items || []) {
            const remainingQuantity = Math.max(
                0,
                Number(item.quantity || 0) -
                Number(item.cancelledQuantity || 0)
            );

            if (remainingQuantity > 0) {
                hasRemainingItems = true;
            }

            remainingItemsTotal +=
                Number(item.originalPrice || 0) * remainingQuantity;

            remainingDiscountAmount +=
                (Number(item.originalPrice || 0) -
                 Number(item.price || 0)) * remainingQuantity;
        }

        const remainingShippingFee = hasRemainingItems
            ? Number(order.shippingFee || 0)
            : 0;

        const remainingFinalTotal =
            remainingItemsTotal -
            remainingDiscountAmount +
            remainingShippingFee;

        setText(
            itemsTotalElement,
            formatCurrency(remainingItemsTotal)
        );

        setText(
            discountAmountElement,
            formatCurrency(remainingDiscountAmount)
        );

        setText(
            shippingFeeElement,
            formatCurrency(remainingShippingFee)
        );

        setText(
            finalTotalElement,
            formatCurrency(remainingFinalTotal)
        );


        renderOrderItems(order.items || []);

        messageElement.hidden = true;
        contentElement.hidden = false;
    }

    function openRefundModal() {
    if (!refundDetailsSection.hidden) {
        refundDetailsModal.hidden = false;
        closeRefundModalButton.focus();
    }
}

function closeRefundModal() {
    refundDetailsModal.hidden = true;
    viewRefundDetailsButton.focus();
}

    async function cancelOrder() {
        if (!currentOrder || cancelOrderButton.disabled) {
    return;
}
const confirmed = await showConfirm({
    title: "Cancel Order",
    message: "Are you sure you want to cancel this order?",
    confirmText: "Yes, Cancel Order",
    cancelText: "No, Keep Order"
});

if (!confirmed) {
    return;
}

    cancelOrderButton.disabled = true;
    cancelOrderButton.textContent = "Cancelling...";

    try {
        const response = await fetch(
            `/api/orders/${encodeURIComponent(orderId)}/cancel`,
            {
                method: "PUT",
                credentials: "same-origin"
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            messageElement.textContent =
                result.message || "Unable to cancel this order.";

            messageElement.hidden = false;
            return;
        }

        await loadOrderDetails();

        messageElement.textContent = result.message;
        messageElement.hidden = false;

    } catch (error) {
        messageElement.textContent =
            "Network error. Please try again.";

        messageElement.hidden = false;

    } finally {
        cancelOrderButton.disabled = false;
        cancelOrderButton.textContent = "Cancel Order";
    }
}

async function cancelOrderItem(button) {
    if (!currentOrder || button.disabled) {
        return;
    }

    const itemId = button.dataset.itemId;

    const quantityInput = orderItemsListElement.querySelector(
        `.cancel-item-quantity[data-item-id="${itemId}"]`
    );

    const quantity = Number(quantityInput?.value);

    const item = currentOrder.items.find(
        (orderItem) => String(orderItem._id) === String(itemId)
    );

    if (!item) {
        messageElement.textContent = "Order item not found.";
        messageElement.hidden = false;
        return;
    }

    const remainingQuantity =
        Number(item.quantity) - Number(item.cancelledQuantity || 0);

    if (
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > remainingQuantity
    ) {
        messageElement.textContent =
            `Enter a quantity between 1 and ${remainingQuantity}.`;

        messageElement.hidden = false;
        return;
    }

    const confirmed = await showConfirm({
        title: "Cancel Item",
        message: `Are you sure you want to cancel ${quantity} unit(s) of ${item.productName}?`,
        confirmText: "Yes, Cancel Item",
        cancelText: "No, Keep Item"
    });

    if (!confirmed) {
        return;
    }

    button.disabled = true;
    button.textContent = "Cancelling...";

    try {
        const response = await fetch(
            `/api/orders/${encodeURIComponent(orderId)}/cancel`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "same-origin",
                body: JSON.stringify({
                    itemId,
                    quantity
                })
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Unable to cancel this item."
            );
        }

        await loadOrderDetails();

        messageElement.textContent =
            result.message || "Item cancelled successfully.";

        messageElement.hidden = false;

    } catch (error) {
        messageElement.textContent =
            error.message || "Network error. Please try again.";

        messageElement.hidden = false;

    } finally {
        button.disabled = false;
        button.textContent = "Cancel Item";
    }
}

async function returnOrder() {
    if (!currentOrder || returnOrderButton.disabled) {
        return;
    }

    const returnReason = returnReasonElement.value;

    if (!returnReason) {
        returnRequestMessage.textContent = "Please select a return reason.";
        returnRequestMessage.hidden = false;
        return;
    }

    const confirmed = await showConfirm({
        title: "Return Order",
        message: "Are you sure you want to return this order?",
        confirmText: "Yes, Return Order",
        cancelText: "No, Keep Order"
    });

    if (!confirmed) {
        return;
    }

    returnOrderButton.disabled = true;
    returnOrderButton.textContent = "Submitting...";
    returnRequestMessage.hidden = true;

    try {
        const response = await fetch(
            `/api/orders/${encodeURIComponent(orderId)}/return`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "same-origin",
                body: JSON.stringify({ returnReason })
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Unable to submit return request."
            );
        }

renderOrder(result.data);

        returnRequestMessage.textContent = result.message;
        returnRequestMessage.hidden = false;

    } catch (error) {
        returnRequestMessage.textContent = error.message;
        returnRequestMessage.hidden = false;

    } finally {
        returnOrderButton.disabled = false;
        returnOrderButton.innerHTML =
            '<i class="bi bi-arrow-counterclockwise"></i> Return Order';
    }
}

async function downloadInvoice() {
    if (!currentOrder) {
        return;
    }

    downloadInvoiceButton.disabled = true;
    downloadInvoiceButton.innerHTML = "Preparing Invoice...";

    try {
        const response = await fetch(
            `/api/orders/${encodeURIComponent(orderId)}/invoice`,
            {
                method: "GET",
                credentials: "same-origin"
            }
        );

        if (!response.ok) {
            let errorMessage = "Unable to download invoice.";

            try {
                const result = await response.json();
                errorMessage = result.message || errorMessage;
            } catch (error) {
                // Keep the default error message.
            }

            throw new Error(errorMessage);
        }

        const blob = await response.blob();
        const fileURL = URL.createObjectURL(blob);

        const downloadLink = document.createElement("a");

        downloadLink.href = fileURL;
        downloadLink.download =
            `CRICKZONE-Invoice-${currentOrder._id}.pdf`;

        document.body.appendChild(downloadLink);
        downloadLink.click();
        downloadLink.remove();

        setTimeout(() => {
            URL.revokeObjectURL(fileURL);
        }, 1000);

    } catch (error) {
        messageElement.textContent = error.message;
        messageElement.hidden = false;

    } finally {
        downloadInvoiceButton.disabled = false;
        downloadInvoiceButton.innerHTML =
            '<i class="bi bi-download"></i> Download Invoice';
    }
}

    async function loadOrderDetails() {
        if (!orderId) {
            showMessage("Order ID is missing from the URL.");
            return;
        }

        try {
            const response = await fetch(
                `/api/orders/${encodeURIComponent(orderId)}`,
                {
                    method: "GET",
                    credentials: "same-origin"
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                showMessage(
                    result.message || "Unable to load order details."
                );
                return;
            }

            renderOrder(result.data);
        } catch (error) {
            showMessage(
                "Network error. Please refresh and try again."
            );
        }
    }

cancelOrderButton.addEventListener("click", cancelOrder);
viewRefundDetailsButton.addEventListener("click", openRefundModal);

closeRefundModalButton.addEventListener("click", closeRefundModal);

refundDetailsModal.addEventListener("click", (event) => {
    if (event.target === refundDetailsModal) {
        closeRefundModal();
    }
});

refundDetailsModal.addEventListener("click", (event) => {
    if (event.target === refundDetailsModal) {
        closeRefundModal();
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !refundDetailsModal.hidden) {
        closeRefundModal();
    }
});
returnOrderButton.addEventListener("click", returnOrder);
downloadInvoiceButton.addEventListener("click", downloadInvoice);

orderItemsListElement.addEventListener("click", (event) => {
    const button = event.target.closest(".cancel-item-button");

    if (!button) {
        return;
    }

    cancelOrderItem(button);
});

   loadCartCount();

loadOrderDetails();
});
