
document.addEventListener("DOMContentLoaded", () => {
    const API_URL = "/api/admin/brands";
    const LIMIT = 3;
    const NAME_PATTERN = /^[a-zA-Z0-9 ]+$/;
    const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
    const MAX_SIZE = 5 * 1024 * 1024;
    const MESSAGE_TIME = 4000;

    // Form elements
    const addButton = document.getElementById("add-brand-btn");
    const cancelButton = document.getElementById("cancel-brand-btn");
    const resetButton = document.getElementById("reset-brand-btn");
    const saveButton = document.getElementById("save-brand-btn");
    const formSection = document.getElementById("brand-form-section");
    const form = document.getElementById("brand-form");
    const formTitle = document.getElementById("brand-form-title");
    const formMessage = document.getElementById("brand-form-message");
    const nameInput = document.getElementById("brand-name");
    const statusInput = document.getElementById("brand-status");
    const statusGroup = document.getElementById("brand-status-group");
    const logoInput = document.getElementById("brand-logo");
    const previewWrapper = document.getElementById("brand-logo-preview-wrapper");
    const previewImage = document.getElementById("brand-logo-preview");

    // Search elements
    const searchForm = document.getElementById("brand-search-form");
    const searchInput = document.getElementById("brand-search-input");
    const clearSearchButton = document.getElementById("brand-search-clear");
    const statusFilter = document.getElementById("brand-status-filter");

    // Table and page messages
    const tableBody = document.getElementById("brand-table-body");
    const loadingBox = document.getElementById("brand-loading");
    const errorBox = document.getElementById("brand-error");
    const emptyBox = document.getElementById("brand-empty");
    const countText = document.getElementById("brand-count");
    const pagination = document.getElementById("brand-pagination");

    // View modal
    const viewModal = document.getElementById("brand-view-modal");
    const viewLogo = document.getElementById("view-brand-logo");
    const viewName = document.getElementById("view-brand-name");
    const viewStatus = document.getElementById("view-brand-status");
    const viewProducts = document.getElementById("view-brand-products");
    const viewDeleted = document.getElementById("view-brand-deleted");

    // Delete confirmation modal
    const deleteModal = document.getElementById("brand-delete-modal");
    const deleteName = document.getElementById("brand-delete-name");
    const deleteMessage = document.getElementById("brand-delete-message");
    const cancelDeleteButton = document.getElementById("cancel-brand-delete-btn");
    const confirmDeleteButton = document.getElementById("confirm-brand-delete-btn");

    // Page state
    let currentPage = 1;
    let currentSearch = "";
    let currentStatus = "all";
    let editingId = null;
    let pendingDeleteId = null;
    let previewUrl = null;
    let errorTimer = null;
    let formMessageTimer = null;
    let deleteMessageTimer = null;
    let loadingRequest = false;

    // Stores only the brands currently displayed
    const brandsById = new Map();

    // Helpers
    async function readJson(response) {
        try {
            return await response.json();
        } catch {
            return {};
        }
    }

    function showError(message) {
        clearTimeout(errorTimer);
        errorBox.textContent = message;
        errorBox.hidden = false;
        errorTimer = setTimeout(clearError, MESSAGE_TIME);
    }

    function clearError() {
        clearTimeout(errorTimer);
        errorBox.textContent = "";
        errorBox.hidden = true;
    }

    function showFormMessage(message) {
        clearTimeout(formMessageTimer);
        formMessage.textContent = message;
        formMessage.hidden = false;
        formMessageTimer = setTimeout(clearFormMessage, MESSAGE_TIME);
    }

    function clearFormMessage() {
        clearTimeout(formMessageTimer);
        formMessage.textContent = "";
        formMessage.hidden = true;
    }

    function showDeleteMessage(message) {
        clearTimeout(deleteMessageTimer);
        deleteMessage.textContent = message;
        deleteMessage.hidden = false;
        deleteMessageTimer = setTimeout(clearDeleteMessage, MESSAGE_TIME);
    }

    function clearDeleteMessage() {
        clearTimeout(deleteMessageTimer);
        deleteMessage.textContent = "";
        deleteMessage.hidden = true;
    }

    function clearPreview() {
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            previewUrl = null;
        }

        previewImage.removeAttribute("src");
        previewWrapper.hidden = true;
    }

function openModal(modal) {
    if (!modal) {
        console.error("Confirmation modal was not found.");
        return;
    }

    modal.hidden = false;
    modal.style.display = "flex";
    document.body.classList.add("modal-open");
}

function closeModal(modal) {
    if (!modal) return;

    modal.hidden = true;
    modal.style.display = "none";

    if (!document.querySelector(".modal-backdrop:not([hidden])")) {
        document.body.classList.remove("modal-open");
    }
}

    function handleUnauthorized(response) {
        if (response.status === 401 || response.status === 403) {
            window.location.href = "/admin/login";
            return true;
        }

        return false;
    }

    function createCell(child) {
        const cell = document.createElement("td");
        cell.append(child);
        return cell;
    }

    function createButton(text, className) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `table-action-btn ${className}`;
        button.textContent = text;
        return button;
    }

    // View brand details
    function openViewModal(item) {
        let logoElement;

        if (item.logo) {
            logoElement = document.createElement("img");
            logoElement.className = "brand-view-image";
            logoElement.src = item.logo;
            logoElement.alt = `${item.name} logo`;
        } else {
            logoElement = document.createElement("div");
            logoElement.className = "brand-logo-placeholder";
            logoElement.textContent = item.name.charAt(0).toUpperCase();
        }

        viewLogo.replaceChildren(logoElement);
        viewName.textContent = item.name;
        viewStatus.textContent = item.isActive ? "Active" : "Inactive";

        // The backend aggregation is expected to return brandCount.
        const count = item.brandCount ?? 0;
        viewProducts.textContent =
            `${count} ${count === 1 ? "product" : "products"}`;

        viewDeleted.textContent = item.isDeleted ? "Yes" : "No";

        openModal(viewModal);
    }

    // Load brands from the backend
    async function loadBrands() {
        if (loadingRequest) return;

        loadingRequest = true;
        clearError();
        emptyBox.hidden = true;
        loadingBox.hidden = false;

        const params = new URLSearchParams({
            page: String(currentPage),
            limit: String(LIMIT)
        });

        if (currentSearch) {
            params.set("search", currentSearch);
        }

        if (currentStatus !== "all") {
            params.set("isActive", currentStatus);
        }

        try {
            const response = await fetch(`${API_URL}?${params}`);

            if (handleUnauthorized(response)) return;

            const result = await readJson(response);

            if (!response.ok) {
                tableBody.replaceChildren();
                countText.textContent = "";
                pagination.replaceChildren();
                showError(result.message || "Could not load brands.");
                return;
            }

            // Expected controller response:
            // { success, brand, pagination }
            const brands = result.brand || [];
            const info = result.pagination || {
                currentPage: 1,
                totalBrand: 0,
                totalPages: 0
            };

            brandsById.clear();
            brands.forEach(item => brandsById.set(item._id, item));

            renderRows(brands);

            emptyBox.hidden = brands.length > 0;
            countText.textContent = brands.length
                ? `Showing ${brands.length} of ${info.totalBrand} brands`
                : "";

            renderPagination(info.currentPage, info.totalPages);
        } catch (error) {
            showError("Network error. Please try again.");
        } finally {
            loadingRequest = false;
            loadingBox.hidden = true;
        }
    }

    // Create a brand table row
    function createRow(item) {
        const row = document.createElement("tr");
        row.dataset.id = item._id;

        if (item.isDeleted) {
            row.classList.add("is-deleted");
        }

        // Logo
        let logoElement;

        if (item.logo) {
            logoElement = document.createElement("img");
            logoElement.className = "brand-table-logo";
            logoElement.src = item.logo;
            logoElement.alt = `${item.name} logo`;
        } else {
            logoElement = document.createElement("div");
            logoElement.className = "brand-logo-placeholder";
            logoElement.textContent = item.name.charAt(0).toUpperCase();
        }

        // Brand name
        const nameText = document.createElement("span");
        nameText.className = "brand-table-name";
        nameText.textContent = item.name;

        // Product count from the aggregation
        const count = item.brandCount ?? 0;
        const productText = document.createElement("span");
        productText.textContent =
            `${count} ${count === 1 ? "product" : "products"}`;

        // Status
        const status = document.createElement("span");
        status.className =
            `category-status ${item.isActive ? "listed" : "unlisted"}`;
        status.textContent = item.isActive ? "Active" : "Inactive";

        // Actions
        const actions = document.createElement("div");
        actions.className = "category-table-actions";

        const viewButton = createButton("View", "view-btn");
        const editButton = createButton("Edit", "edit-btn");

        const toggleButton = item.isDeleted
            ? createButton("Restore", "restore-btn")
            : createButton("Delete", "delete-btn");

        actions.append(viewButton, editButton, toggleButton);

        row.append(
            createCell(logoElement),
            createCell(nameText),
            createCell(productText),
            createCell(status),
            createCell(actions)
        );

        return row;
    }

    function renderRows(brands) {
        tableBody.replaceChildren(...brands.map(createRow));
    }

    // Pagination
    function createPageButton(label, page, options = {}) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "pagination-btn";
        button.textContent = label;
        button.dataset.page = String(page);

        if (options.active) {
            button.classList.add("active");
            button.setAttribute("aria-current", "page");
        }

        button.disabled = Boolean(options.disabled);
        return button;
    }

    function renderPagination(page, totalPages) {
        pagination.replaceChildren();

        if (!totalPages || totalPages <= 1) return;

        pagination.append(
            createPageButton("Prev", page - 1, { disabled: page === 1 })
        );

        for (let number = 1; number <= totalPages; number++) {
            pagination.append(
                createPageButton(number, number, { active: number === page })
            );
        }

        pagination.append(
            createPageButton("Next", page + 1, {
                disabled: page === totalPages
            })
        );
    }

    pagination.addEventListener("click", event => {
        const button = event.target.closest(".pagination-btn");

        if (!button || button.disabled) return;

        currentPage = Number(button.dataset.page);
        loadBrands();
    });

    // Search and status filter
    searchForm.addEventListener("submit", event => {
        event.preventDefault();

        currentSearch = searchInput.value.trim();
        currentPage = 1;
        loadBrands();
    });

    searchInput.addEventListener("input", () => {
        clearSearchButton.hidden = searchInput.value === "";
    });

    clearSearchButton.addEventListener("click", () => {
        searchInput.value = "";
        clearSearchButton.hidden = true;
        currentSearch = "";
        currentPage = 1;
        searchInput.focus();
        loadBrands();
    });

    statusFilter.addEventListener("change", () => {
        currentStatus = statusFilter.value;
        currentPage = 1;
        loadBrands();
    });

    // Add and edit form
    function openForm(mode, item = null) {
        form.reset();
        clearFormMessage();
        clearPreview();

        if (mode === "edit" && item) {
            editingId = item._id;

            formTitle.textContent = "Edit Brand";
            saveButton.textContent = "Update Brand";
            nameInput.value = item.name;

            // Status is not editable in the edit form.
            statusGroup.hidden = true;
            statusInput.disabled = true;

            if (item.logo) {
                previewImage.src = item.logo;
                previewWrapper.hidden = false;
            }
        } else {
            editingId = null;

            formTitle.textContent = "Add Brand";
            saveButton.textContent = "Save Brand";
            statusGroup.hidden = false;
            statusInput.disabled = false;
        }

        formSection.hidden = false;
        addButton.hidden = true;
        formSection.scrollIntoView({ behavior: "smooth", block: "start" });
        nameInput.focus();
    }

    function closeForm() {
        form.reset();
        clearFormMessage();
        clearPreview();

        editingId = null;
        statusGroup.hidden = false;
        statusInput.disabled = false;
        formSection.hidden = true;
        addButton.hidden = false;
    }

    addButton.addEventListener("click", () => openForm("add"));
    cancelButton.addEventListener("click", closeForm);

    resetButton.addEventListener("click", () => {
        if (editingId && brandsById.has(editingId)) {
            openForm("edit", brandsById.get(editingId));
        } else {
            openForm("add");
        }
    });

    // Logo preview and client-side validation
    logoInput.addEventListener("change", () => {
        clearFormMessage();
        clearPreview();

        const file = logoInput.files[0];
        if (!file) return;

        if (!ALLOWED_TYPES.includes(file.type)) {
            logoInput.value = "";
            showFormMessage("Choose a JPG, PNG or WEBP image.");
            return;
        }

        if (file.size > MAX_SIZE) {
            logoInput.value = "";
            showFormMessage("Logo size must not exceed 5 MB.");
            return;
        }

        previewUrl = URL.createObjectURL(file);
        previewImage.src = previewUrl;
        previewWrapper.hidden = false;
    });

    // Submit add/edit form
    form.addEventListener("submit", async event => {
        event.preventDefault();
        clearFormMessage();

        const name = nameInput.value.trim();
        const file = logoInput.files[0];
        const isEdit = Boolean(editingId);

        if (!name) {
            showFormMessage("Brand name is required.");
            nameInput.focus();
            return;
        }

        if (!NAME_PATTERN.test(name)) {
            showFormMessage(
                "Brand name can contain only letters, numbers and spaces."
            );
            nameInput.focus();
            return;
        }

        if (!isEdit && !file) {
            showFormMessage("Brand logo is required.");
            return;
        }

        if (file && !ALLOWED_TYPES.includes(file.type)) {
            showFormMessage("Choose a JPG, PNG or WEBP image.");
            return;
        }

        if (file && file.size > MAX_SIZE) {
            showFormMessage("Logo size must not exceed 5 MB.");
            return;
        }

        const formData = new FormData(form);
        formData.set("name", name);

        const url = isEdit ? `${API_URL}/${editingId}` : API_URL;

        saveButton.disabled = true;

        try {
            const response = await fetch(url, {
                method: isEdit ? "PUT" : "POST",
                body: formData
            });

            if (handleUnauthorized(response)) return;

            const result = await readJson(response);

            if (!response.ok) {
                showFormMessage(result.message || "Could not save the brand.");
                return;
            }

            closeForm();

            if (!isEdit) {
                currentPage = 1;
            }

            await loadBrands();
        } catch (error) {
            showFormMessage("Network error. Please try again.");
        } finally {
            saveButton.disabled = false;
        }
    });

    // Delete confirmation
    function openDeleteModal(item) {
        pendingDeleteId = item._id;
        deleteName.textContent = item.name;
        clearDeleteMessage();
        confirmDeleteButton.disabled = false;
        openModal(deleteModal);
    }



    function closeDeleteModal() {
        closeModal(deleteModal);
        pendingDeleteId = null;
        clearDeleteMessage();
        confirmDeleteButton.disabled = false;
    }

    cancelDeleteButton.addEventListener("click", closeDeleteModal);

    confirmDeleteButton.addEventListener("click", async () => {
        if (!pendingDeleteId) return;

        const id = pendingDeleteId;
        confirmDeleteButton.disabled = true;
        clearDeleteMessage();

        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: "DELETE"
            });

            if (handleUnauthorized(response)) return;

            const result = await readJson(response);

            if (!response.ok) {
                showDeleteMessage(result.message || "Could not delete the brand.");
                return;
            }

            closeDeleteModal();
            await loadBrands();
        } catch (error) {
            showDeleteMessage("Network error. Please try again.");
        } finally {
            confirmDeleteButton.disabled = false;
        }
    });

    // Restore brand
    async function restoreBrand(id) {
        clearError();

        try {
            const response = await fetch(`${API_URL}/${id}/restore`, {
                method: "PATCH"
            });

            if (handleUnauthorized(response)) return;

            const result = await readJson(response);

            if (!response.ok) {
                showError(result.message || "Could not restore the brand.");
                return;
            }

            await loadBrands();
        } catch (error) {
            showError("Network error. Please try again.");
        }
    }

    // Handle View, Edit, Delete and Restore using event delegation
    tableBody.addEventListener("click", event => {
        const button = event.target.closest("button");
        if (!button) return;

        const row = button.closest("tr");
        if (!row) return;

        const item = brandsById.get(row.dataset.id);
        if (!item) return;

        if (button.classList.contains("view-btn")) {
            openViewModal(item);
        } else if (button.classList.contains("edit-btn")) {
            openForm("edit", item);
        } else if (button.classList.contains("delete-btn")) {
            openDeleteModal(item);
        } else if (button.classList.contains("restore-btn")) {
            restoreBrand(item._id);
        }
    });

    // Close modals
    document.querySelectorAll("[data-close-modal]").forEach(button => {
        button.addEventListener("click", () => {
            const modal = document.getElementById(button.dataset.closeModal);
            if (modal) closeModal(modal);
        });
    });

    viewModal.addEventListener("click", event => {
        if (event.target === viewModal) {
            closeModal(viewModal);
        }
    });

    deleteModal.addEventListener("click", event => {
        if (event.target === deleteModal) {
            closeDeleteModal();
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            if (!viewModal.hidden) closeModal(viewModal);
            if (!deleteModal.hidden) closeDeleteModal();
        }
    });

    // Initial page load
    loadBrands();
});
