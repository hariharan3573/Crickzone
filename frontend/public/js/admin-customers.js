const customerTableBody =
    document.getElementById("customerTableBody");

const customerSearch =
    document.getElementById("customerSearch");

const clearSearchButton =
    document.getElementById("clearSearchButton");

const statusFilter =
    document.getElementById("statusFilter");

const segmentFilter =
    document.getElementById("segmentFilter");

const customerMessage =
    document.getElementById("customerMessage");

const logoutButton =
    document.getElementById("logoutButton");

const customerModal =
    document.getElementById("customerModal");

const customerModalBody =
    document.getElementById("customerModalBody");

const closeCustomerModal =
    document.getElementById("closeCustomerModal");

const customerModalOverlay =
    document.querySelector(".customer-modal-overlay");


/*
==================================================
CURRENT CUSTOMERS
==================================================
*/

let currentCustomers = [];


/*
==================================================
PAGINATION STATE
==================================================
*/

let currentPage = 1;

const customersPerPage = 10;

let totalPages = 1;


/*
==================================================
CREATE PAGINATION CONTAINER
==================================================
*/

const customerTableCard =
    document.querySelector(".customer-table-card");

const paginationContainer =
    document.createElement("div");

paginationContainer.className =
    "customer-pagination";

paginationContainer.setAttribute(
    "aria-label",
    "Customer pagination"
);

if (customerTableCard) {
    customerTableCard.insertAdjacentElement(
        "afterend",
        paginationContainer
    );
}


/*
==================================================
MESSAGE
==================================================
*/

function showMessage(message, type = "") {

    customerMessage.textContent =
        message;

    customerMessage.className =
        "customer-message";

    if (type) {
        customerMessage.classList.add(type);
    }
}


/*
==================================================
CLEAR MESSAGE
==================================================
*/

function clearMessage() {

    customerMessage.textContent =
        "";

    customerMessage.className =
        "customer-message";
}


/*
==================================================
LOADING
==================================================
*/

function showLoading() {

    customerTableBody.innerHTML = `
        <tr>
            <td
                colspan="7"
                class="table-message"
            >
                Loading customers...
            </td>
        </tr>
    `;

    hidePagination();
}


/*
==================================================
EMPTY
==================================================
*/

function showEmpty() {

    customerTableBody.innerHTML = `
        <tr>
            <td
                colspan="7"
                class="table-message"
            >
                No customers found.
            </td>
        </tr>
    `;

    hidePagination();
}


/*
==================================================
ESCAPE HTML
==================================================
*/

function escapeHtml(value) {

    if (
        value === null ||
        value === undefined
    ) {
        return "";
    }

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


/*
==================================================
FORMAT CURRENCY
==================================================
*/

function formatCurrency(amount) {

    const value =
        Number(amount) || 0;

    return `₹${value.toLocaleString("en-IN")}`;
}


/*
==================================================
FORMAT DATE
==================================================
*/

function formatDate(dateValue) {

    if (!dateValue) {
        return "-";
    }

    const date =
        new Date(dateValue);

    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return escapeHtml(dateValue);
    }

    return date.toLocaleDateString(
        "en-IN",
        {
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        }
    );
}


/*
==================================================
RENDER CUSTOMERS
==================================================
*/

function renderCustomers(customers) {

    if (
        !Array.isArray(customers) ||
        customers.length === 0
    ) {
        showEmpty();
        return;
    }

    currentCustomers =
        customers;

    customerTableBody.innerHTML =
        customers.map(customer => {

            const isBlocked =
                Boolean(
                    customer.isBlocked
                );

            const statusClass =
                isBlocked
                    ? "blocked"
                    : "active";

            const statusText =
                isBlocked
                    ? "Blocked"
                    : "Active";

            return `
                <tr>

                    <td class="customer-name">
                        ${escapeHtml(
                            customer.customer
                        )}
                    </td>

                    <td>
                        ${escapeHtml(
                            customer.email
                        )}
                    </td>

                    <td>
                        <span
                            class="customer-status ${statusClass}"
                        >
                            ${statusText}
                        </span>
                    </td>

                    <td>
                        ${
                            Number(
                                customer.Orders
                            ) || 0
                        }
                    </td>

                    <td>
                        ${formatCurrency(
                            customer.totalSpent
                        )}
                    </td>

                    <td>
                        ${formatDate(
                            customer.joiningdate
                        )}
                    </td>

                    <td class="customer-actions">

                        <!-- VIEW -->

                        <button
                            type="button"
                            class="customer-action-button view-customer-button"
                            data-customer-id="${escapeHtml(
                                customer._id
                            )}"
                            title="View customer"
                        >
                            👁
                        </button>


                        <!-- BLOCK / UNBLOCK -->

                        <button
                            type="button"
                            class="customer-action-button status-customer-button"
                            data-customer-id="${escapeHtml(
                                customer._id
                            )}"
                            data-blocked="${isBlocked}"
                            title="${
                                isBlocked
                                    ? "Unblock customer"
                                    : "Block customer"
                            }"
                        >
                            ${
                                isBlocked
                                    ? "🔓"
                                    : "🔒"
                            }
                        </button>

                    </td>

                </tr>
            `;
        }).join("");
}


/*
==================================================
BUILD API URL
==================================================
*/

function buildCustomerUrl() {

    const params =
        new URLSearchParams();

    const search =
        customerSearch.value.trim();

    const status =
        statusFilter.value;

    const filter =
        segmentFilter.value;


    /*
    SEARCH
    */

    if (search) {

        params.set(
            "search",
            search
        );
    }


    /*
    STATUS
    */

    if (status) {

        params.set(
            "status",
            status
        );
    }


    /*
    SEGMENT
    */

    if (filter) {

        params.set(
            "filter",
            filter
        );
    }


    /*
    PAGINATION
    */

    params.set(
        "page",
        currentPage
    );

    params.set(
        "limit",
        customersPerPage
    );


    const query =
        params.toString();

    return `/api/admin/customer?${query}`;
}


/*
==================================================
LOAD CUSTOMERS
==================================================
*/

async function loadCustomers() {

    clearMessage();

    showLoading();

    try {

        const response =
            await fetch(
                buildCustomerUrl(),
                {
                    method: "GET",

                    credentials:
                        "same-origin"
                }
            );


        const result =
            await response.json();


        /*
        AUTHENTICATION
        */

        if (
            response.status === 401 ||
            response.status === 403
        ) {

            window.location.href =
                "/admin/login";

            return;
        }


        /*
        SERVER ERROR
        */

        if (!response.ok) {

            throw new Error(
                result.message ||
                "Unable to load customers."
            );
        }


        /*
        API SUCCESS
        */

        renderCustomers(
            result.data
        );


        /*
        UPDATE PAGINATION
        */

        if (
            result.pagination
        ) {

            currentPage =
                Number(
                    result.pagination.currentPage
                ) || 1;

            totalPages =
                Number(
                    result.pagination.totalPages
                ) || 1;

        } else {

            totalPages = 1;
        }


        renderPagination();


    } catch (error) {

        console.error(error);

        currentCustomers = [];

        customerTableBody.innerHTML = `
            <tr>
                <td
                    colspan="7"
                    class="table-message"
                >
                    Unable to load customers.
                </td>
            </tr>
        `;

        hidePagination();

        showMessage(
            error.message ||
            "Unable to connect to the server.",
            "error"
        );
    }
}


/*
==================================================
HIDE PAGINATION
==================================================
*/

function hidePagination() {

    if (!paginationContainer) {
        return;
    }

    paginationContainer.innerHTML =
        "";

    paginationContainer.style.display =
        "none";
}


/*
==================================================
RENDER PAGINATION
==================================================
*/

function renderPagination() {

    if (!paginationContainer) {
        return;
    }


    /*
    No pagination required
    */

    if (
        totalPages <= 1
    ) {

        hidePagination();

        return;
    }


    paginationContainer.style.display =
        "flex";


    let paginationHtml = "";


    /*
    PREVIOUS BUTTON
    */

    paginationHtml += `
        <button
            type="button"
            class="pagination-button pagination-prev"
            ${currentPage === 1 ? "disabled" : ""}
        >
            Previous
        </button>
    `;


    /*
    PAGE NUMBERS
    */

    for (
        let page = 1;
        page <= totalPages;
        page++
    ) {

        paginationHtml += `
            <button
                type="button"
                class="pagination-button pagination-number ${
                    page === currentPage
                        ? "active"
                        : ""
                }"
                data-page="${page}"
                ${
                    page === currentPage
                        ? "aria-current='page'"
                        : ""
                }
            >
                ${page}
            </button>
        `;
    }


    /*
    NEXT BUTTON
    */

    paginationHtml += `
        <button
            type="button"
            class="pagination-button pagination-next"
            ${
                currentPage === totalPages
                    ? "disabled"
                    : ""
            }
        >
            Next
        </button>
    `;


    paginationContainer.innerHTML =
        paginationHtml;
}


/*
==================================================
PAGINATION CLICK
==================================================
*/

if (paginationContainer) {

    paginationContainer.addEventListener(
        "click",
        event => {

            const clickedButton =
                event.target.closest(
                    ".pagination-button"
                );


            if (
                !clickedButton ||
                clickedButton.disabled
            ) {
                return;
            }


            /*
            PAGE NUMBER
            */

            if (
                clickedButton.classList.contains(
                    "pagination-number"
                )
            ) {

                const selectedPage =
                    Number(
                        clickedButton.dataset.page
                    );

                if (
                    !selectedPage ||
                    selectedPage === currentPage
                ) {
                    return;
                }

                currentPage =
                    selectedPage;

                loadCustomers();

                return;
            }


            /*
            PREVIOUS
            */

            if (
                clickedButton.classList.contains(
                    "pagination-prev"
                )
            ) {

                if (
                    currentPage > 1
                ) {

                    currentPage--;

                    loadCustomers();
                }

                return;
            }


            /*
            NEXT
            */

            if (
                clickedButton.classList.contains(
                    "pagination-next"
                )
            ) {

                if (
                    currentPage < totalPages
                ) {

                    currentPage++;

                    loadCustomers();
                }
            }
        }
    );
}


/*
==================================================
SEARCH
==================================================
*/

let searchTimer;

customerSearch.addEventListener(
    "input",
    () => {

        clearTimeout(
            searchTimer
        );


        searchTimer =
            setTimeout(
                () => {

                    /*
                    Search should always
                    start from page 1.
                    */

                    currentPage = 1;

                    loadCustomers();

                },
                400
            );
    }
);


/*
==================================================
CLEAR SEARCH
==================================================
*/

clearSearchButton.addEventListener(
    "click",
    () => {

        if (
            !customerSearch.value
        ) {
            return;
        }


        customerSearch.value =
            "";


        /*
        Start from page 1.
        */

        currentPage = 1;

        loadCustomers();
    }
);


/*
==================================================
STATUS FILTER
==================================================
*/

statusFilter.addEventListener(
    "change",
    () => {

        /*
        Filter changed,
        so start from page 1.
        */

        currentPage = 1;

        loadCustomers();
    }
);


/*
==================================================
SEGMENT FILTER
==================================================
*/

segmentFilter.addEventListener(
    "change",
    () => {

        /*
        Filter changed,
        so start from page 1.
        */

        currentPage = 1;

        loadCustomers();
    }
);


/*
==================================================
OPEN CUSTOMER MODAL
==================================================
*/

function openCustomerModal(
    customerId
) {

    if (!customerId) {

        showMessage(
            "Customer ID is missing.",
            "error"
        );

        return;
    }


    const customer =
        currentCustomers.find(
            customer =>
                String(
                    customer._id
                ) ===
                String(
                    customerId
                )
        );


    if (!customer) {

        showMessage(
            "Customer details not found.",
            "error"
        );

        return;
    }


    /*
    OPEN MODAL
    */

    customerModal.classList.add(
        "active"
    );

    customerModal.setAttribute(
        "aria-hidden",
        "false"
    );


    /*
    CUSTOMER STATUS
    */

    const statusText =
        customer.isBlocked
            ? "Blocked"
            : "Active";

    const statusClass =
        customer.isBlocked
            ? "blocked"
            : "active";


    /*
    PROFILE IMAGE
    */

    const profileImage =
        customer.profileImage
            ? `
                <img
                    src="${escapeHtml(
                        customer.profileImage
                    )}"
                    alt="Customer profile"
                    class="customer-modal-profile-image"
                >
            `
            : `
                <div
                    class="customer-modal-profile-image customer-modal-profile-placeholder"
                >
                    👤
                </div>
            `;


    /*
    DISPLAY CUSTOMER DETAILS
    */

    customerModalBody.innerHTML = `

        <div class="customer-modal-profile">

            ${profileImage}

            <div class="customer-modal-profile-info">

                <h3>
                    ${escapeHtml(
                        customer.customer ||
                        "N/A"
                    )}
                </h3>

                <p>
                    ${escapeHtml(
                        customer.email ||
                        "N/A"
                    )}
                </p>

            </div>

        </div>


        <div class="customer-details-grid">

            <div class="customer-detail-item">

                <span class="customer-detail-label">
                    STATUS
                </span>

                <span
                    class="customer-detail-value customer-status ${statusClass}"
                >
                    ${statusText}
                </span>

            </div>


            <div class="customer-detail-item">

                <span class="customer-detail-label">
                    JOINED
                </span>

                <span class="customer-detail-value">
                    ${formatDate(
                        customer.joiningdate
                    )}
                </span>

            </div>


            <div class="customer-detail-item">

                <span class="customer-detail-label">
                    CUSTOMER ID
                </span>

                <span class="customer-detail-value">
                    ${escapeHtml(
                        customer._id
                    )}
                </span>

            </div>


            <div class="customer-detail-item">

                <span class="customer-detail-label">
                    EMAIL
                </span>

                <span class="customer-detail-value">
                    ${escapeHtml(
                        customer.email ||
                        "N/A"
                    )}
                </span>

            </div>


            <div class="customer-detail-item">

                <span class="customer-detail-label">
                    ORDERS
                </span>

                <span class="customer-detail-value">
                    ${
                        Number(
                            customer.Orders
                        ) || 0
                    }
                </span>

            </div>


            <div class="customer-detail-item">

                <span class="customer-detail-label">
                    TOTAL SPENT
                </span>

                <span class="customer-detail-value">
                    ${formatCurrency(
                        customer.totalSpent
                    )}
                </span>

            </div>

        </div>
    `;
}


/*
==================================================
CLOSE CUSTOMER MODAL
==================================================
*/

function closeCustomerDetailsModal() {

    customerModal.classList.remove(
        "active"
    );

    customerModal.setAttribute(
        "aria-hidden",
        "true"
    );
}


closeCustomerModal.addEventListener(
    "click",
    closeCustomerDetailsModal
);


customerModalOverlay.addEventListener(
    "click",
    closeCustomerDetailsModal
);


/*
==================================================
ESC KEY → CLOSE MODAL
==================================================
*/

document.addEventListener(
    "keydown",
    event => {

        if (
            event.key === "Escape" &&
            customerModal.classList.contains(
                "active"
            )
        ) {

            closeCustomerDetailsModal();
        }
    }
);


/*
==================================================
CUSTOMER ACTIONS
==================================================
*/

customerTableBody.addEventListener(
    "click",
    async event => {


        /*
        ==========================================
        VIEW CUSTOMER
        ==========================================
        */

        const viewButton =
            event.target.closest(
                ".view-customer-button"
            );


        if (viewButton) {

            const customerId =
                viewButton.dataset.customerId;


            if (!customerId) {

                showMessage(
                    "Customer ID is missing.",
                    "error"
                );

                return;
            }


            openCustomerModal(
                customerId
            );

            return;
        }


        /*
        ==========================================
        BLOCK / UNBLOCK CUSTOMER
        ==========================================
        */

        const statusButton =
            event.target.closest(
                ".status-customer-button"
            );


        if (!statusButton) {
            return;
        }


        const customerId =
            statusButton.dataset.customerId;


        const isBlocked =
            statusButton.dataset.blocked ===
            "true";


        if (!customerId) {

            showMessage(
                "Customer ID is missing.",
                "error"
            );

            return;
        }


        const action =
            isBlocked
                ? "unblock"
                : "block";


        /*
        CONFIRMATION
        */

const confirmed = await showConfirm({
    title: `${action.charAt(0).toUpperCase() + action.slice(1)} Customer`,
    message: `Are you sure you want to ${action} this customer?`,
    confirmText: action.charAt(0).toUpperCase() + action.slice(1),
    cancelText: "Cancel",
    confirmClass: "btn-danger"
});

if (!confirmed) {
    return;
}


        statusButton.disabled =
            true;


        try {

            const response =
                await fetch(
                    `/api/admin/customer/${customerId}/status`,
                    {
                        method: "PATCH",

                        headers: {
                            "Content-Type":
                                "application/json"
                        },

                        credentials:
                            "same-origin",

                        body:
                            JSON.stringify({
                                isBlocked:
                                    !isBlocked
                            })
                    }
                );


            const result =
                await response.json();


            /*
            AUTHENTICATION
            */

            if (
                response.status === 401 ||
                response.status === 403
            ) {

                window.location.href =
                    "/admin/login";

                return;
            }


            /*
            SERVER ERROR
            */

            if (!response.ok) {

                throw new Error(
                    result.message ||
                    `Unable to ${action} customer.`
                );
            }


            /*
            SUCCESS
            */

            showMessage(
                result.message,
                "success"
            );


            /*
            RELOAD CURRENT PAGE
            */

            await loadCustomers();


        } catch (error) {

            console.error(error);

            showMessage(
                error.message ||
                `Unable to ${action} customer.`,
                "error"
            );


            statusButton.disabled =
                false;
        }
    }
);


/*
==================================================
LOGOUT
==================================================
*/

logoutButton.addEventListener(
    "click",
    async () => {

const confirmed = await showConfirm({
    title: "Logout",
    message: "Are you sure you want to logout?",
    confirmText: "Logout",
    cancelText: "Cancel",
    confirmClass: "btn-danger"
});

if (!confirmed) {
    return;
}


        logoutButton.disabled =
            true;


        logoutButton.textContent =
            "Logging out...";


        try {

            const response =
                await fetch(
                    "/api/admin/logout",
                    {
                        method: "POST",

                        credentials:
                            "same-origin"
                    }
                );


            const result =
                await response.json();


            if (!response.ok) {

                throw new Error(
                    result.message ||
                    "Logout failed"
                );
            }


            window.location.href =
                "/admin/login";


        } catch (error) {

            console.error(error);


            logoutButton.disabled =
                false;


            logoutButton.textContent =
                "↪ Logout";


showToast(
    error.message ||
    "Unable to connect to the server.",
    "error"
);
        }
    }
);


/*
==================================================
INITIAL LOAD
==================================================
*/

loadCustomers();