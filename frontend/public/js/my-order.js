
"use strict";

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

    const ordersList = document.getElementById("ordersList");
    const statusMessage = document.getElementById("ordersStatusMessage");
    const emptyState = document.getElementById("ordersEmptyState");
    const pagination = document.getElementById("ordersPagination");

    const tabsContainer = document.getElementById("orderStatusTabs");
    const searchForm = document.getElementById("orderSearchForm");
    const searchInput = document.getElementById("orderSearchInput");
    const clearSearchBtn = document.getElementById("clearOrderSearchBtn");
    const searchBtn = document.getElementById("orderSearchBtn");

    const API_URL = "/api/orders/my-order";
    const ORDERS_PER_PAGE = 3;

    let currentPage = 1;
    let currentStatus = "all";
    let currentSearch = "";

    function showMessage(message) {
        statusMessage.textContent = message;
        statusMessage.hidden = false;
    }

    function hideMessage() {
        statusMessage.textContent = "";
        statusMessage.hidden = true;
    }

    function setLoading(isLoading) {
        searchBtn.disabled = isLoading;

        tabsContainer.querySelectorAll("button").forEach((tab) => {
            tab.disabled = isLoading;
        });

        pagination.querySelectorAll("button").forEach((button) => {
            button.disabled = isLoading;
        });
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, (character) => {
            const characters = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return characters[character];
        });
    }

    function formatCurrency(amount) {
        const value = Number(amount);

        if (!Number.isFinite(value)) {
            return "₹0";
        }

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(value);
    }

    function formatDate(dateValue) {
        if (!dateValue) {
            return "Date not available";
        }

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "Date not available";
        }

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

function getDisplayStatus(order) {
    if (order.paymentStatus === "failed") {
        return "Payment Failed";
    }

    if (
        order.paymentMethod === "Razorpay" &&
        order.paymentStatus === "pending"
    ) {
        return "Payment Pending";
    }

    const status = String(order.status || "").toLowerCase();

    const statusLabels = {
        "order placed": "Order Placed",
        shipped: "Shipped",
        "out for delivery": "Out for Delivery",
        delivered: "Delivered",
        cancelled: "Cancelled",
        "partially cancelled": "Partially Cancelled",
        returned: "Returned"
    };

    return statusLabels[status] || status || "Unknown";
}

    function getStatusClass(order) {
        if (order.paymentStatus === "failed") {
            return "failed";
        }

        const status = String(order.status || "").toLowerCase();

        const statusClasses = {
"order placed": "placed",
            shipped: "shipped",
            "out for delivery": "shipped",
            delivered: "delivered",
            cancelled: "cancelled",
            "partially cancelled": "partially-cancelled",
            returned: "returned"
        };

        return statusClasses[status] || "unknown";
    }

    function getOrderDateHTML(order) {
    const status = String(order.status || "").toLowerCase();

    // Payment failed
    if (order.paymentStatus === "failed") {
        if (!order.paymentFailedAt) {
            return "";
        }

        return `
            <p class="order-delivery-date">
                Payment failed on: ${escapeHTML(formatDate(order.paymentFailedAt))}
            </p>
        `;
    }

    // Delivered
    if (status === "delivered") {
        if (!order.deliveredAt) {
            return "";
        }

        return `
            <p class="order-delivery-date">
                Delivered on: ${escapeHTML(formatDate(order.deliveredAt))}
            </p>
        `;
    }

    // Cancelled
    if (status === "cancelled") {
        if (!order.cancelledAt) {
            return "";
        }

        return `
            <p class="order-delivery-date">
                Cancelled on: ${escapeHTML(formatDate(order.cancelledAt))}
            </p>
        `;
    }

    // Returned
    if (status === "returned") {
        if (!order.returnedAt) {
            return "";
        }

        return `
            <p class="order-delivery-date">
                Returned on: ${escapeHTML(formatDate(order.returnedAt))}
            </p>
        `;
    }

    // Partially cancelled
    if (status === "partially cancelled") {
        const hasActiveItems = Array.isArray(order.items) &&
            order.items.some(item => item.itemStatus === "Active");

        if (!hasActiveItems) {
            return "";
        }
    }

    // Placed, Shipped, Out for Delivery,
    // and Partially Cancelled with active items
    if (
        ["order placed", "shipped", "out for delivery", "partially cancelled"]
            .includes(status)
    ) {
        if (!order.estimatedDelivery) {
            return "";
        }

        return `
            <p class="order-delivery-date">
                Estimated delivery: ${escapeHTML(formatDate(order.estimatedDelivery))}
            </p>
        `;
    }

    return "";
}

    function getOrderId(order) {
        return order.orderId || order._id || "N/A";
    }


function createProductHTML(item) {
    const productName = escapeHTML(item.productName || "Product");

    const image = item.image
        ? escapeHTML(`/uploads/adminProducts/${encodeURIComponent(item.image)}`)
        : "";

    const quantity = Number(item.quantity) || 0;
    const variantLabel = escapeHTML(item.variantLabel || "");

    return `
        <div class="order-product">
            <div class="order-product-image">
                ${
                    image
                        ? `<img src="${image}" alt="${productName}" loading="lazy">`
                        : `<i class="bi bi-image" aria-hidden="true"></i>`
                }
            </div>

            <div class="order-product-info">
                <h3>${productName}</h3>
                ${variantLabel ? `<p>${variantLabel}</p>` : ""}
                <p>Qty: ${quantity}</p>
            </div>
        </div>
    `;
}

function canRetryPayment(order) {
    return (
        order.paymentMethod === "Razorpay" &&
        ["pending", "failed"].includes(order.paymentStatus) &&
        typeof order._id === "string"
    );
}


    function createOrderHTML(order) {
        const orderId = escapeHTML(getOrderId(order));
        const rawOrderId = getOrderId(order);
const detailsUrl = `/order-details/${encodeURIComponent(rawOrderId)}`;
        const status = escapeHTML(getDisplayStatus(order));
        const statusClass = escapeHTML(getStatusClass(order));
        const orderDate = formatDate(order.createdAt);
        
        const total = formatCurrency(order.finalTotal);

        const items = Array.isArray(order.items) ? order.items : [];

        const productsHTML = items.map(createProductHTML).join("");

const deliveryHTML = getOrderDateHTML(order);

const retryButtonHTML = canRetryPayment(order)
    ? `
        <button
            type="button"
            class="retry-payment-btn"
            data-order-id="${escapeHTML(order._id)}"
        >
            Retry Payment
            <i class="bi bi-arrow-repeat" aria-hidden="true"></i>
        </button>
    `
    : "";

        return `
            <article class="order-card">
                <div class="order-card-header">
                    <div class="order-meta">
                        <p>Order ID: <strong>${orderId}</strong></p>
                        <p>Order Date: <strong>${escapeHTML(orderDate)}</strong></p>
                    </div>

                    <span class="order-status-badge status-${statusClass}">
                        ${status}
                    </span>
                </div>

                <div class="order-products">
                    ${productsHTML}
                </div>

<div class="order-card-footer">
    <div class="order-total">
        <p>Total</p>
        <strong>${escapeHTML(total)}</strong>
        ${deliveryHTML}
    </div>

    <div class="order-card-actions">
        ${retryButtonHTML}

        <a
            href="${escapeHTML(detailsUrl)}"
            class="view-details-btn"
        >
            View Details
            <i class="bi bi-arrow-right" aria-hidden="true"></i>
        </a>
    </div>
</div>
</article>
        `;
    }

    function renderOrders(orders) {
        ordersList.innerHTML = "";

        if (!Array.isArray(orders) || orders.length === 0) {
            emptyState.hidden = false;
            ordersList.hidden = true;
            return;
        }

        emptyState.hidden = true;
        ordersList.hidden = false;

        ordersList.innerHTML = orders.map(createOrderHTML).join("");
    }

    function renderPagination(page, totalPages) {
        pagination.innerHTML = "";

        if (!Number.isFinite(totalPages) || totalPages <= 1) {
            pagination.hidden = true;
            return;
        }

        pagination.hidden = false;

        const previousButton = document.createElement("button");
        previousButton.type = "button";
        previousButton.textContent = "Previous";
        previousButton.disabled = page <= 1;
        previousButton.addEventListener("click", () => {
            if (currentPage > 1) {
                currentPage--;
                loadOrders();
            }
        });

        pagination.appendChild(previousButton);

        for (let pageNumber = 1; pageNumber <= totalPages; pageNumber++) {
            const pageButton = document.createElement("button");

            pageButton.type = "button";
            pageButton.textContent = pageNumber;
            pageButton.classList.toggle("active", pageNumber === page);
            pageButton.setAttribute(
                "aria-current",
                pageNumber === page ? "page" : "false"
            );

            pageButton.addEventListener("click", () => {
                currentPage = pageNumber;
                loadOrders();
            });

            pagination.appendChild(pageButton);
        }

        const nextButton = document.createElement("button");
        nextButton.type = "button";
        nextButton.textContent = "Next";
        nextButton.disabled = page >= totalPages;
        nextButton.addEventListener("click", () => {
            if (currentPage < totalPages) {
                currentPage++;
                loadOrders();
            }
        });

        pagination.appendChild(nextButton);
    }

    function updateActiveTab(selectedTab) {
        tabsContainer.querySelectorAll("button").forEach((tab) => {
            const isActive = tab === selectedTab;

            tab.classList.toggle("active", isActive);
            tab.setAttribute("aria-selected", String(isActive));
        });
    }

    async function loadOrders() {
        setLoading(true);
        hideMessage();
        emptyState.hidden = true;
        ordersList.hidden = true;
        pagination.hidden = true;

        showMessage("Loading your orders...");

        const queryParams = new URLSearchParams({
            page: String(currentPage),
            limit: String(ORDERS_PER_PAGE),
            status: currentStatus,
            search: currentSearch
        });

        try {
            const response = await fetch(`${API_URL}?${queryParams.toString()}`, {
                method: "GET",
                headers: {
                    Accept: "application/json"
                },
                credentials: "same-origin"
            });

            const result = await response.json();

            if (response.status === 401 || response.status === 403) {
                showMessage("Please sign in to view your orders.");
                return;
            }

            if (!response.ok || result.success !== true) {
                throw new Error(result.message || "Unable to load your orders.");
            }

            const orders = Array.isArray(result.data) ? result.data : [];
            const pageInfo = result.pagination || {};

            const page = Number(
                pageInfo.page || pageInfo.currentPage || currentPage
            );

            const totalPages = Number(
                pageInfo.totalPages || pageInfo.pages || 0
            );

            hideMessage();
            renderOrders(orders);
            renderPagination(page, totalPages);

        } catch (error) {
            console.error("Load orders error:", error);

            ordersList.innerHTML = "";
            ordersList.hidden = true;
            emptyState.hidden = true;
            pagination.hidden = true;

            showMessage(
                error.message || "Network error. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }

    tabsContainer.addEventListener("click", (event) => {
        const selectedTab = event.target.closest("[data-status]");

        if (!selectedTab) {
            return;
        }

        currentStatus = selectedTab.dataset.status;
        currentPage = 1;

        updateActiveTab(selectedTab);
        loadOrders();
    });

    searchForm.addEventListener("submit", (event) => {
        event.preventDefault();

        currentSearch = searchInput.value.trim();
        currentPage = 1;

        clearSearchBtn.hidden = currentSearch.length === 0;

        loadOrders();
    });

    clearSearchBtn.addEventListener("click", () => {
        searchInput.value = "";
        currentSearch = "";
        currentPage = 1;

        clearSearchBtn.hidden = true;

        loadOrders();
    });

    searchInput.addEventListener("input", () => {
        clearSearchBtn.hidden = searchInput.value.length === 0;
    });

ordersList.addEventListener("click", (event) => {
    const retryButton = event.target.closest(".retry-payment-btn");

    if (!retryButton) {
        return;
    }

    const orderId = retryButton.dataset.orderId;

    if (!orderId) {
        showMessage("Invalid order. Please refresh and try again.");
        return;
    }

    window.location.href = `/checkout?orderId=${encodeURIComponent(orderId)}`;
});

    loadCartCount();
loadOrders();
});
