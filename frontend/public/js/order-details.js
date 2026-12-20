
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
const refundMethod = document.getElementById("refundMethod");
const refundTransactionId = document.getElementById("refundTransactionId");
const refundDate = document.getElementById("refundDate");
const refundAmount = document.getElementById("refundAmount");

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

        items.forEach((item) => {
            console.log("Order item image path:", item.image);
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
setText(brandElement, item.brand ? `Brand: ${item.brand}` : "Brand unavailable");

const variantElement = document.createElement("p");
variantElement.className = "order-item-variant";
setText(
    variantElement,
    item.variantLabel || "Variant details unavailable"
);

            const quantityElement = document.createElement("p");
            quantityElement.className = "order-item-quantity";
            setText(quantityElement, `Quantity: ${item.quantity}`);

            const priceElement = document.createElement("p");
            priceElement.className = "order-item-price";
            setText(priceElement, formatCurrency(item.price));

infoElement.append(
    nameElement,
    brandElement,
    variantElement,
    quantityElement
);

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
const isReturnCompleted = returnStatus === "completed";

// Hide order tracker after return completion or cancellation
document.querySelector(".order-tracker-card").hidden =
    isReturnCompleted || orderStatus === "cancelled";

returnStatusSection.hidden = !(
    isReturnRequested || isReturnCompleted
);

if (isReturnRequested) {
    returnStatusTitle.textContent = "Return Requested";

    setText(returnReasonDisplay, order.returnReason);
    setText(returnStatusDate, formatDate(order.returnRequestedAt));

} else if (isReturnCompleted) {
    returnStatusTitle.textContent = "Return Completed";

    setText(returnReasonDisplay, order.returnReason);
    setText(returnStatusDate, formatDate(order.returnedAt));
}

// Cancellation Status
const isCancelled = orderStatus === "cancelled";

cancelStatusSection.hidden = !isCancelled;

if (isCancelled) {
    setText(cancelStatusDate, formatDate(order.cancelledAt));
}

// Refund Details
const refund = order.refund;

refundDetailsSection.hidden = !refund;

if (refund) {
    setText(refundMethod, refund.method);
    setText(refundTransactionId, refund.transactionId);
    setText(refundAmount, formatCurrency(refund.amount));
    setText(refundDate, formatDate(refund.refundedAt));
}

    setText(orderIdElement, order._id);
    setText(orderDateElement, formatDate(order.createdAt));

    const displayStatus = order.status === "order placed"
        ? "Order Placed"
        : order.status.charAt(0).toUpperCase() + order.status.slice(1);

    setText(orderStatusElement, displayStatus);

    updateOrderTracker(order.status);
        setText(paymentMethodElement, order.paymentMethod);
        setText(paymentStatusElement, order.paymentStatus);
        setText(
            estimatedDeliveryElement,
            formatDate(order.estimatedDelivery)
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

        setText(
            itemsTotalElement,
            formatCurrency(order.itemsTotal)
        );

        setText(
            discountAmountElement,
            formatCurrency(order.discountAmount)
        );

        setText(
            shippingFeeElement,
            formatCurrency(order.shippingFee)
        );

        setText(
            finalTotalElement,
            formatCurrency(order.finalTotal)
        );

        renderOrderItems(order.items || []);

        messageElement.hidden = true;
        contentElement.hidden = false;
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

        renderOrder(result.data);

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
returnOrderButton.addEventListener("click", returnOrder);
downloadInvoiceButton.addEventListener("click", downloadInvoice);

   loadCartCount();

loadOrderDetails();
});
