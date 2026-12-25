
const ordersTableBody = document.getElementById("ordersTableBody");
const orderSearch = document.getElementById("orderSearch");
const clearSearchButton = document.getElementById("clearSearchButton");
const orderStatusFilter = document.getElementById("orderStatusFilter");
const paymentMethodFilter = document.getElementById("paymentMethodFilter");

const ordersMessage = document.getElementById("ordersMessage");
const ordersRange = document.getElementById("ordersRange");
const ordersPagination = document.getElementById("ordersPagination");

const orderModal = document.getElementById("orderModal");
const orderModalBody = document.getElementById("orderModalBody");
const modalOrderTitle = document.getElementById("orderModalTitle");
const modalOrderStatus = document.getElementById("modalOrderStatus");
const modalOrderDate = document.getElementById("modalOrderDate");

const updateOrderStatus = document.getElementById("updateOrderStatus");
const saveOrderStatus = document.getElementById("saveOrderStatus");
const orderSortFilter = document.getElementById("orderSortFilter");

const ordersPerPage = 5;

let currentPage = 1;
let totalPages = 1;
let totalOrders = 0;
let currentOrderId = null;
let canUpdateOrderStatus = false;
let searchTimer = null;

// Prevent HTML injection when displaying API values.
function escapeHtml(value) {
    if (value === null || value === undefined) return "";

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function formatCurrency(value) {
    return `₹${(Number(value) || 0).toLocaleString("en-IN")}`;
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function readableStatus(status) {
    return String(status || "unknown")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

function statusClass(status) {
    return String(status || "").toLowerCase().replace(/\s+/g, "-");
}

function showOrdersMessage(message, type = "error") {
    ordersMessage.textContent = message;

    ordersMessage.style.color =
        type === "success" ? "#23823b" : "#b42318";
}

// Build the backend query string.
function buildOrdersUrl() {
    const params = new URLSearchParams({
        page: String(currentPage),
        limit: String(ordersPerPage),
        orderStatus: orderStatusFilter.value,
        paymentMethod: paymentMethodFilter.value,
        paymentStatus: "all",
        sortBy: orderSortFilter.value
    });

    const search = orderSearch.value.trim();

    if (search) {
        params.set("search", search);
    }

    return `/api/admin/orders?${params.toString()}`;
}

function showTableMessage(message) {
    ordersTableBody.innerHTML = `
        <tr>
            <td colspan="7" class="table-message">
                ${escapeHtml(message)}
            </td>
        </tr>
    `;
}

// Display the orders returned by the backend.
function renderOrders(orders) {
    if (!Array.isArray(orders) || orders.length === 0) {
        showTableMessage("No orders found.");
        return;
    }

    ordersTableBody.innerHTML = orders.map(order => {
        const customerName = order.userId?.name || "Customer";

        const paymentMethod =
            order.paymentMethod === "COD"
                ? "Cash on Delivery"
                : order.paymentMethod || "—";

        return `
            <tr>
                <td class="order-id">
                    #${escapeHtml(order._id)}
                </td>

                <td>${escapeHtml(customerName)}</td>

                <td>${formatDate(order.createdAt)}</td>

                <td>
                    <strong>${formatCurrency(order.finalTotal)}</strong>
                </td>

                <td>${escapeHtml(paymentMethod)}</td>

                <td>
<span class="status-badge ${
    order.paymentStatus === "failed"
        ? "payment-failed"
        : statusClass(order.status)
}">
    ${escapeHtml(
        order.paymentStatus === "failed"
            ? "Payment Failed"
            : readableStatus(order.status)
    )}
</span>
                </td>

                <td>

<button
    type="button"
    class="view-order-button"
    data-order-id="${escapeHtml(order._id)}"
    aria-label="Manage order"
    title="Manage Order">

    <svg
        xmlns="http://www.w3.org/2000/svg"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round">

        <line x1="4" y1="21" x2="4" y2="14"/>
        <line x1="4" y1="10" x2="4" y2="3"/>
        <line x1="12" y1="21" x2="12" y2="12"/>
        <line x1="12" y1="8" x2="12" y2="3"/>
        <line x1="20" y1="21" x2="20" y2="16"/>
        <line x1="20" y1="12" x2="20" y2="3"/>
        <line x1="2" y1="14" x2="6" y2="14"/>
        <line x1="10" y1="8" x2="14" y2="8"/>
        <line x1="18" y1="16" x2="22" y2="16"/>
    </svg>
</button>

                </td>
            </tr>
        `;
    }).join("");
}

// Display backend pagination.
function renderPagination() {
    if (totalPages <= 1) {
        ordersPagination.innerHTML = "";
        return;
    }

    let html = `
        <button
            class="pagination-button"
            data-page="${currentPage - 1}"
            ${currentPage === 1 ? "disabled" : ""}>
            Previous
        </button>
    `;

    const start = Math.max(1, currentPage - 2);
    const end = Math.min(totalPages, currentPage + 2);

    for (let page = start; page <= end; page++) {
        html += `
            <button
                class="pagination-button ${page === currentPage ? "active" : ""}"
                data-page="${page}">
                ${page}
            </button>
        `;
    }

    html += `
        <button
            class="pagination-button"
            data-page="${currentPage + 1}"
            ${currentPage === totalPages ? "disabled" : ""}>
            Next
        </button>
    `;

    ordersPagination.innerHTML = html;
}

// Fetch orders from the backend.
async function loadOrders() {
    showOrdersMessage("");
    showTableMessage("Loading orders...");

    try {
        const response = await fetch(buildOrdersUrl(), {
            method: "GET",
            credentials: "same-origin"
        });

        const result = await response.json();

        if (response.status === 401 || response.status === 403) {
            window.location.href = "/admin/login";
            return;
        }

        if (!response.ok || result.success !== true) {
            throw new Error(result.message || "Unable to load orders.");
        }

        const pagination = result.pagination || {};

        totalOrders = Number(pagination.totalOrders) || 0;
        totalPages = Math.max(1, Number(pagination.totalPages) || 1);
        currentPage = Number(pagination.currentPage) || currentPage;

        const orders = Array.isArray(result.data) ? result.data : [];

        renderOrders(orders);

        const firstItem =
            totalOrders === 0 ? 0 : ((currentPage - 1) * ordersPerPage) + 1;

        const lastItem =
            Math.min(currentPage * ordersPerPage, totalOrders);

        ordersRange.textContent =
            `Showing ${firstItem} to ${lastItem} of ${totalOrders} orders`;

        renderPagination();

    } catch (error) {
        console.error(error);

        showTableMessage("Unable to load orders.");
        ordersRange.textContent = "";
        ordersPagination.innerHTML = "";

        showOrdersMessage(
            error.message || "Unable to connect to the server."
        );

    }
}

function openOrderModal() {
    orderModal.classList.add("active");
    orderModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
}

function closeOrderModal() {
    orderModal.classList.remove("active");
    orderModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";

    currentOrderId = null;
}

function detailLine(label, value) {
    return `
        <div class="detail-line">
            <span>${escapeHtml(label)}</span>
            <strong>${escapeHtml(value ?? "—")}</strong>
        </div>
    `;
}

// Display the complete order details.
function renderOrderDetails(order) {
    const customer = order.userId || {};
    const address = order.addressId || {};
    const items = Array.isArray(order.items) ? order.items : [];

    const addressParts = [
        address.addressLine1,
        address.addressLine2,
        address.city,
        address.state,
        address.pincode,
        address.landmark
    ].filter(Boolean);

const subtotal = items.reduce((sum, item) => {
    return sum +
        ((Number(item.originalPrice) || 0) *
         (Number(item.quantity) || 0));
}, 0);

    const itemMarkup = items.map(item => `
        <article class="order-item">
            <div class="order-item-info">
                <strong>${escapeHtml(item.productName)}</strong>

                <span>
                    Variant:
                    ${escapeHtml(item.variantLabel || item.variantSku || "—")}
                </span>
            </div>

            <div class="order-item-price">
                ${formatCurrency(item.price)}

                <small>
                    Qty: ${Number(item.quantity) || 0}
                </small>
            </div>
        </article>
    `).join("");

    modalOrderTitle.textContent = `ORDER ID: #${order._id || ""}`;

    modalOrderStatus.textContent = readableStatus(order.status);

    modalOrderStatus.className =
        `status-badge ${statusClass(order.status)}`;

    modalOrderDate.textContent =
        `Date: ${formatDate(order.createdAt)}`;

    orderModalBody.innerHTML = `
        <div class="order-detail-grid">
            <div>
                <section class="detail-section">
                    <h3>CUSTOMER INFORMATION</h3>

                    ${detailLine("Name", customer.name)}
                    ${detailLine("Email", customer.email)}
                    ${detailLine("Phone", address.phone)}
                </section>

                <section class="detail-section">
                    <h3>SHIPPING ADDRESS</h3>

                    <p class="address-text">
                        ${addressParts.map(escapeHtml).join("<br>") ||
                            "Address information unavailable"}
                    </p>
                </section>
            </div>

            <div>
                <section class="detail-section">
                    <h3>PAYMENT DETAILS</h3>

                    ${detailLine(
                        "Payment Method",
                        order.paymentMethod === "COD"
                            ? "Cash on Delivery"
                            : order.paymentMethod
                    )}

                    ${detailLine(
                        "Payment Status",
                        readableStatus(order.paymentStatus)
                    )}
                </section>

                <section class="detail-section">
                    <h3>ORDER SUMMARY</h3>

                    ${detailLine("Subtotal", formatCurrency(subtotal))}
                    ${detailLine("Discount", formatCurrency(order.discountAmount))}
                    ${detailLine("Shipping Fee", formatCurrency(order.shippingFee))}

                    <div class="detail-line summary-total">
                        <span>Total</span>
                        <strong>${formatCurrency(order.finalTotal)}</strong>
                    </div>
                </section>
            </div>
        </div>

        <section class="detail-section">
            <h3>ORDERED ITEMS</h3>
            ${itemMarkup || "No item information available."}
        </section>


<section class="detail-section return-section">
    <h3>RETURN REQUEST</h3>

    ${
        order.returnStatus
            ? `
                ${detailLine(
                    "Return Status",
                    readableStatus(order.returnStatus)
                )}

                ${detailLine(
                    "Return Reason",
                    order.returnReason
                )}

                ${detailLine(
                    "Requested On",
                    formatDate(order.returnRequestedAt)
                )}

                ${detailLine(
                    "Returned On",
                    formatDate(order.returnedAt)
                )}

                ${
                    order.returnStatus === "requested"
                        ? `
                            <div class="return-actions">
                                <button
                                    type="button"
                                    class="approve-return-button"
                                    data-return-status="approved">
                                    Approve Return
                                </button>

                                <button
                                    type="button"
                                    class="reject-return-button"
                                    data-return-status="rejected">
                                    Reject Return
                                </button>
                            </div>
                        `
                        : ""
                }
            `
            : `
                <p class="no-return-request">
                    No return request has been submitted for this order.
                </p>
            `
    }
</section>
    `;

    

const allowedTransitions = {
    "order placed": "shipped",
    "shipped": "out for delivery",
    "out for delivery": "delivered"
};

// COD can proceed with pending payment.
// Razorpay can proceed only after successful payment.
const paymentAllowed =
    order.paymentMethod === "COD" ||
    order.paymentStatus === "paid";

const nextStatus = allowedTransitions[order.status];

if (!paymentAllowed) {
    updateOrderStatus.innerHTML = `
        <option value="">
            Payment not completed
        </option>
    `;

    canUpdateOrderStatus = false;

} else if (nextStatus) {
    updateOrderStatus.innerHTML = `
        <option value="${nextStatus}">
            ${readableStatus(nextStatus)}
        </option>
    `;

    canUpdateOrderStatus = true;

} else {
    updateOrderStatus.innerHTML = `
        <option value="">No further status update</option>
    `;

    canUpdateOrderStatus = false;
}

updateOrderStatus.disabled = !canUpdateOrderStatus;
saveOrderStatus.disabled = !canUpdateOrderStatus;
}

// Fetch one order.
async function viewOrder(orderId) {
    if (!orderId) return;

    currentOrderId = orderId;

    modalOrderTitle.textContent = "ORDER DETAILS";
    modalOrderStatus.textContent = "Loading";

    orderModalBody.innerHTML = `
        <p class="modal-message">Loading order details...</p>
    `;

    openOrderModal();

    try {
        const response = await fetch(
            `/api/admin/orders/${encodeURIComponent(orderId)}`,
            {
                method: "GET",
                credentials: "same-origin"
            }
        );

        const result = await response.json();

        if (response.status === 401 || response.status === 403) {
            window.location.href = "/admin/login";
            return;
        }

        if (!response.ok || result.success !== true || !result.data) {
            throw new Error(
                result.message || "Unable to load order details."
            );
        }

        renderOrderDetails(result.data);

    } catch (error) {
        console.error(error);

        orderModalBody.innerHTML = `
            <p class="modal-message">
                ${escapeHtml(error.message)}
            </p>
        `;
    }
}

// Update order status.
async function updateStatus() {
    if (!currentOrderId || !canUpdateOrderStatus) return;

    saveOrderStatus.disabled = true;
    saveOrderStatus.textContent = "Updating...";

    try {
        const response = await fetch(
            `/api/admin/orders/${encodeURIComponent(currentOrderId)}/status`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "same-origin",
                body: JSON.stringify({
                    status: updateOrderStatus.value
                })
            }
        );

        const result = await response.json();

        if (response.status === 401 || response.status === 403) {
            window.location.href = "/admin/login";
            return;
        }

        if (!response.ok || result.success !== true) {
            throw new Error(
                result.message || "Unable to update order status."
            );
        }

        showOrdersMessage(
            result.message || "Order status updated successfully.",
            "success"
        );

        await viewOrder(currentOrderId);
        await loadOrders();

    } catch (error) {
        showOrdersMessage(error.message);

    }finally {
    saveOrderStatus.disabled = !canUpdateOrderStatus;
    saveOrderStatus.textContent = "Update";
}
}

// Approve or reject a customer's return request.
async function updateReturnStatus(status) {
    if (!currentOrderId) return;

    const action = status === "approved" ? "approve" : "reject";

    const confirmed = window.confirm(
        `Are you sure you want to ${action} this return request?`
    );

    if (!confirmed) return;

    const buttons = orderModalBody.querySelectorAll(
        "[data-return-status]"
    );

    buttons.forEach(button => {
        button.disabled = true;
    });

    try {
        const response = await fetch(
            `/api/admin/orders/${encodeURIComponent(currentOrderId)}/returnStatus`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "same-origin",
                body: JSON.stringify({
                    returnStatus: status
                })
            }
        );

        const result = await response.json();

        if (response.status === 401 || response.status === 403) {
            window.location.href = "/admin/login";
            return;
        }

        if (!response.ok || result.success !== true) {
            throw new Error(
                result.message || "Unable to update return request."
            );
        }

await viewOrder(currentOrderId);
await loadOrders();

showOrdersMessage(
    result.message || "Return request updated successfully.",
    "success"
);

    } catch (error) {
        showOrdersMessage(error.message);
        buttons.forEach(button => {
            button.disabled = false;
        });
    }
}

// Event listeners.

orderModalBody.addEventListener("click", event => {
    const button = event.target.closest("[data-return-status]");

    if (!button) return;

    updateReturnStatus(button.dataset.returnStatus);
});


orderStatusFilter.addEventListener("change", () => {
    currentPage = 1;
    loadOrders();
});

paymentMethodFilter.addEventListener("change", () => {
    currentPage = 1;
    loadOrders();
});

orderSortFilter.addEventListener("change", () => {
    currentPage = 1;
    loadOrders();
});

orderSearch.addEventListener("input", () => {
    clearTimeout(searchTimer);

    searchTimer = setTimeout(() => {
        currentPage = 1;
        loadOrders();
    }, 400);
});

clearSearchButton.addEventListener("click", () => {
    orderSearch.value = "";
    currentPage = 1;
    loadOrders();
});

ordersTableBody.addEventListener("click", event => {
    const button = event.target.closest(".view-order-button");

    if (button) {
        viewOrder(button.dataset.orderId);
    }
});

ordersPagination.addEventListener("click", event => {
    const button = event.target.closest("[data-page]");

    if (!button || button.disabled) return;

    const page = Number(button.dataset.page);

    if (
        !Number.isInteger(page) ||
        page < 1 ||
        page > totalPages ||
        page === currentPage
    ) {
        return;
    }

    currentPage = page;
    loadOrders();
});

saveOrderStatus.addEventListener("click", updateStatus);

document.getElementById("closeOrderModal")
    .addEventListener("click", closeOrderModal);

document.getElementById("closeOrderModalFooter")
    .addEventListener("click", closeOrderModal);

document.getElementById("orderModalOverlay")
    .addEventListener("click", closeOrderModal);

document.addEventListener("keydown", event => {
    if (
        event.key === "Escape" &&
        orderModal.classList.contains("active")
    ) {
        closeOrderModal();
    }
});

// Initial load.
loadOrders();
