document.addEventListener("DOMContentLoaded", () => {

    /* ================= ELEMENTS ================= */

    const summaryCards =
        document.querySelectorAll(".summary-card-clickable");

    const totalProducts =
        document.getElementById("totalProducts");

    const totalOrders =
        document.getElementById("totalOrders");

    const totalCustomers =
        document.getElementById("totalCustomers");

    const totalRevenue =
        document.getElementById("totalRevenue");

    const dataSectionTitle =
        document.getElementById("dataSectionTitle");

    const dataSectionDescription =
        document.getElementById("dataSectionDescription");

    const viewAllButton =
        document.getElementById("viewAllButton");

    const customerTableContainer =
        document.getElementById("customerTableContainer");

    const customerTableBody =
        document.getElementById("customerTableBody");

    const customerPagination =
        document.getElementById("customerPagination");

    const previousPageButton =
        document.getElementById("previousPageButton");

    const nextPageButton =
        document.getElementById("nextPageButton");

    const paginationInfo =
        document.getElementById("paginationInfo");

        const pageNumberButtons =
    document.getElementById("pageNumberButtons");

    const sectionMessage =
        document.getElementById("sectionMessage");

    const logoutButton =
        document.getElementById("logoutButton");


    /* ================= STATE ================= */

    let currentSection = "customers";

    let currentPage = 1;

    const limit = 10;

    let totalPages = 1;

    let displayedCustomers = 0;
let totalCustomersCount = 0;


    /* ================= FORMAT DATE ================= */

    function formatDate(dateValue) {

        if (!dateValue) {
            return "-";
        }

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "-";
        }

        return date.toLocaleDateString("en-GB");
    }


    /* ================= FORMAT NUMBER ================= */

    function formatNumber(value) {

        if (value === null || value === undefined) {
            return "-";
        }

        return Number(value).toLocaleString("en-IN");
    }


    /* ================= LOAD DASHBOARD SUMMARY ================= */

    async function loadDashboardSummary() {

        try {

            const response =
                await fetch("/api/admin/dashboard", {
                    method: "GET",
                    headers: {
                        "Accept": "application/json"
                    }
                });


            const result = await response.json();


            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Unable to load dashboard data."
                );
            }


            const summary =
                result.data?.summary || {};


            totalProducts.textContent =
                summary.totalProducts ?? "-";


            totalOrders.textContent =
                summary.totalOrders ?? "-";


            totalCustomers.textContent =
                summary.totalCustomers ?? "-";


            totalRevenue.textContent =
                summary.revenue !== undefined &&
                summary.revenue !== null
                    ? `₹${formatNumber(summary.revenue)}`
                    : "-";


        } catch (error) {

            console.error(
                "Dashboard summary error:",
                error
            );


            /*
             * Do not replace valid customer data
             * just because the summary endpoint
             * is unavailable.
             */

            totalProducts.textContent = "-";

            totalOrders.textContent = "-";

            /*
             * Customer count can still come from
             * the customer API.
             */

            totalRevenue.textContent = "-";
        }
    }


    /* ================= LOAD CUSTOMER COUNT ================= */

    async function loadCustomerCount() {

        try {

            const response =
                await fetch(
                    `/api/admin/customer?page=1&limit=1`,
                    {
                        method: "GET",
                        headers: {
                            "Accept": "application/json"
                        }
                    }
                );


            const result =
                await response.json();


            if (!response.ok || !result.success) {
                return;
            }


            const totalCustomersCount =
                result.pagination?.totalCustomers;


            if (
                totalCustomersCount !== undefined &&
                totalCustomersCount !== null
            ) {

                totalCustomers.textContent =
                    formatNumber(totalCustomersCount);

            }


        } catch (error) {

            console.error(
                "Customer count error:",
                error
            );

        }
    }


    /* ================= LOAD CUSTOMERS ================= */

    async function loadCustomers(page = 1) {

        customerTableBody.innerHTML = `
            <tr>
                <td
                    colspan="4"
                    class="empty-data"
                >
                    Loading customer data...
                </td>
            </tr>
        `;


        customerTableContainer.style.display = "block";

        customerPagination.style.display = "flex";

        sectionMessage.classList.remove("visible");


        try {

            const response =
                await fetch(
                    `/api/admin/customer?page=${page}&limit=${limit}`,
                    {
                        method: "GET",
                        headers: {
                            "Accept": "application/json"
                        }
                    }
                );


            const result =
                await response.json();


            if (!response.ok || !result.success) {

                throw new Error(
                    result.message ||
                    "Unable to load customer data."
                );

            }


            const customers =
                Array.isArray(result.data)
                    ? result.data
                    : [];


            const pagination =
                result.pagination || {};

                displayedCustomers = customers.length;

totalCustomersCount =
    Number(pagination.totalCustomers) || 0;


            currentPage =
                Number(pagination.currentPage) || page;


            totalPages =
                Number(pagination.totalPages) || 1;


            totalCustomers.textContent =
                formatNumber(
                    pagination.totalCustomers || 0
                );


            renderCustomerTable(customers);


            updatePagination();


        } catch (error) {

            console.error(
                "Customer loading error:",
                error
            );


            customerTableBody.innerHTML = `
                <tr>
                    <td
                        colspan="4"
                        class="empty-data"
                    >
                        Unable to load customer data.
                    </td>
                </tr>
            `;


            currentPage = 1;

            totalPages = 1;

            displayedCustomers = 0;
totalCustomersCount = 0;

            updatePagination();

        }

    }


    /* ================= RENDER CUSTOMER TABLE ================= */

    function renderCustomerTable(customers) {

        if (!customers.length) {

            customerTableBody.innerHTML = `
                <tr>
                    <td
                        colspan="4"
                        class="empty-data"
                    >
                        No customer data available.
                    </td>
                </tr>
            `;

            return;
        }


        customerTableBody.innerHTML =
            customers.map((customer) => {

                const customerName =
                    customer.customer || "-";


                const email =
                    customer.email || "-";


                const isBlocked =
                    customer.isBlocked === true;


                const statusText =
                    isBlocked
                        ? "Blocked"
                        : "Active";


                const statusClass =
                    isBlocked
                        ? "blocked"
                        : "active";


                const joiningDate =
                    formatDate(
                        customer.joiningdate
                    );


                return `
                    <tr>

                        <td>
                            ${escapeHtml(customerName)}
                        </td>

                        <td>
                            ${escapeHtml(email)}
                        </td>

                        <td>

                            <span
                                class="customer-status ${statusClass}"
                            >
                                ${statusText}
                            </span>

                        </td>

                        <td>
                            ${joiningDate}
                        </td>

                    </tr>
                `;

            }).join("");

    }


    /* ================= ESCAPE HTML ================= */

    function escapeHtml(value) {

        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");

    }


/* ================= PAGINATION ================= */

function updatePagination() {

    // Customer count
paginationInfo.textContent =
    `Page ${currentPage} of ${totalPages} · ${totalCustomersCount} customers`;

    // Previous button
    previousPageButton.disabled =
        currentPage <= 1;

    // Next button
    nextPageButton.disabled =
        currentPage >= totalPages;

    // Clear old page buttons
    pageNumberButtons.innerHTML = "";

    // Create numbered buttons
    for (let page = 1; page <= totalPages; page++) {

        const button = document.createElement("button");

        button.type = "button";
        button.className = "page-number-button";
        button.textContent = page;

        if (page === currentPage) {
            button.classList.add("active");
            button.setAttribute("aria-current", "page");
        }

        button.addEventListener("click", () => {

            if (page !== currentPage) {
                loadCustomers(page);
            }

        });

        pageNumberButtons.appendChild(button);
    }
}

/* ================= PREVIOUS BUTTON ================= */

previousPageButton.addEventListener("click", () => {

    if (currentPage > 1) {
        loadCustomers(currentPage - 1);
    }

});


/* ================= NEXT BUTTON ================= */

nextPageButton.addEventListener("click", () => {

    if (currentPage < totalPages) {
        loadCustomers(currentPage + 1);
    }

});

    /* ================= CHANGE ACTIVE CARD ================= */

    function setActiveCard(section) {

        summaryCards.forEach((card) => {

            card.classList.toggle(
                "active",
                card.dataset.section === section
            );

        });

    }


    /* ================= SHOW SECTION ================= */

    function showSection(section) {

        currentSection = section;

        setActiveCard(section);


        /*
         * CUSTOMER
         */

        if (section === "customers") {

            dataSectionTitle.textContent =
                "CUSTOMERS";


            dataSectionDescription.textContent =
                "Customer information.";


            viewAllButton.textContent =
                "View All";


            viewAllButton.href =
                "/admin/customers";


            customerTableContainer.style.display =
                "block";


            customerPagination.style.display =
                "flex";


            sectionMessage.classList.remove(
                "visible"
            );


            loadCustomers(1);

            return;
        }


        /*
         * PRODUCTS
         */

        if (section === "products") {

            showNoDataSection(
                "PRODUCTS",
                "Product information.",
                "No product data available.",
                "/admin/products"
            );

            return;
        }


        /*
         * ORDERS
         */

        if (section === "orders") {

            showNoDataSection(
                "ORDERS",
                "Order information.",
                "No order data available.",
                "/admin/orders"
            );

            return;
        }


        /*
         * REVENUE
         */

        if (section === "revenue") {

            showNoDataSection(
                "REVENUE",
                "Revenue information.",
                "No revenue data available.",
                "/admin/sales-report"
            );

        }

    }


    /* ================= NO DATA SECTION ================= */

    function showNoDataSection(
        title,
        description,
        message,
        link
    ) {

        dataSectionTitle.textContent =
            title;


        dataSectionDescription.textContent =
            description;


        viewAllButton.textContent =
            "View All";


        viewAllButton.href =
            link;


        customerTableContainer.style.display =
            "none";


        customerPagination.style.display =
            "none";


        sectionMessage.textContent =
            message;


        sectionMessage.classList.add(
            "visible"
        );

    }


    /* ================= CARD CLICK ================= */

    summaryCards.forEach((card) => {

        card.addEventListener(
            "click",
            () => {

                const section =
                    card.dataset.section;


                if (!section) {
                    return;
                }


                showSection(section);

            }
        );

    });


    /* ================= LOGOUT ================= */

    if (logoutButton) {

        logoutButton.addEventListener(
            "click",
            async () => {

                try {

                    const response =
                        await fetch(
                            "/api/admin/logout",
                            {
                                method: "POST",
                                headers: {
                                    "Accept":
                                        "application/json"
                                }
                            }
                        );


                    const result =
                        await response.json();


                    if (response.ok &&
                        result.success) {

                        window.location.href =
                            "/admin/login";

                        return;
                    }


 showToast(
    result.message ||
    "Unable to logout.",
    "error"
);


                } catch (error) {

                    console.error(
                        "Logout error:",
                        error
                    );


showToast(
    "Network error. Please try again.",
    "error"
);

                }

            }
        );

    }


    /* ================= INITIAL LOAD ================= */

    /*
     * Customer card is selected by default.
     */

    setActiveCard("customers");


    /*
     * Customer information is shown
     * by default.
     */

    showSection("customers");


    /*
     * Try loading the dashboard summary.
     *
     * If this endpoint is not implemented yet,
     * customer information still works.
     */

    loadDashboardSummary();


    /*
     * Customer count works independently
     * from the dashboard summary endpoint.
     */

    loadCustomerCount();

});