
document.addEventListener("DOMContentLoaded", () => {
    const API_URL = "/api/admin/formats";
    const LIMIT = 5;
    const NAME_PATTERN = /^[a-zA-Z0-9 ]+$/;
    const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
    const MAX_SIZE = 5 * 1024 * 1024;
    const MESSAGE_TIME = 4000;

    // Form elements
    const addButton = document.getElementById("add-format-btn");
    const cancelButton = document.getElementById("cancel-format-btn");
    const resetButton = document.getElementById("reset-format-btn");
    const saveButton = document.getElementById("save-format-btn");
    const formSection = document.getElementById("format-form-section");
    const form = document.getElementById("format-form");
    const formTitle = document.getElementById("format-form-title");
    const formMessage = document.getElementById("format-form-message");
    const nameInput = document.getElementById("format-name");
    const statusInput = document.getElementById("format-status");
    const statusGroup = document.getElementById("format-status-group");
    const iconInput = document.getElementById("format-icon");
    const previewWrapper = document.getElementById("format-icon-preview-wrapper");
    const previewImage = document.getElementById("format-icon-preview");

    // Search elements
    const searchForm = document.getElementById("format-search-form");
    const searchInput = document.getElementById("format-search-input");
    const clearSearchButton = document.getElementById("format-search-clear");
    const statusFilter = document.getElementById("format-status-filter");

    // Table and page messages
    const tableBody = document.getElementById("format-table-body");
    const loadingBox = document.getElementById("format-loading");
    const errorBox = document.getElementById("format-error");
    const emptyBox = document.getElementById("format-empty");
    const countText = document.getElementById("format-count");
    const pagination = document.getElementById("format-pagination");

    // View modal
    const viewModal = document.getElementById("format-view-modal");
    const viewIcon = document.getElementById("view-format-icon");
    const viewName = document.getElementById("view-format-name");
    const viewStatus = document.getElementById("view-format-status");
    const viewProducts = document.getElementById("view-format-products");
    const viewDeleted = document.getElementById("view-format-deleted");

    // Delete confirmation modal
    const deleteModal = document.getElementById("format-delete-modal");
    const deleteName = document.getElementById("format-delete-name");
    const deleteMessage = document.getElementById("format-delete-message");
    const cancelDeleteButton = document.getElementById("cancel-format-delete-btn");
    const confirmDeleteButton = document.getElementById("confirm-format-delete-btn");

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

    // Stores formats currently displayed
    const formatsById = new Map();

    // Read JSON safely
    async function readJson(response) {
        try {
            return await response.json();
        } catch {
            return {};
        }
    }

    // Error messages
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

    // Image preview
    function clearPreview() {
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            previewUrl = null;
        }

        previewImage.removeAttribute("src");
        previewWrapper.hidden = true;
    }

    // Modal helpers
    function openModal(modal) {
        modal.hidden = false;
        document.body.classList.add("modal-open");
    }

    function closeModal(modal) {
        modal.hidden = true;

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

    // View format details
    function openViewModal(item) {
        let iconElement;

        if (item.icon) {
            iconElement = document.createElement("img");
            iconElement.className = "format-view-image";
            iconElement.src = item.icon;
            iconElement.alt = `${item.name} icon`;
        } else {
            iconElement = document.createElement("div");
            iconElement.className = "format-icon-placeholder";
            iconElement.textContent = item.name.charAt(0).toUpperCase();
        }

        viewIcon.replaceChildren(iconElement);

        const count = item.formatCount ?? 0;

        viewName.textContent = item.name;
        viewStatus.textContent = item.isActive ? "Active" : "Inactive";
        viewProducts.textContent =
            `${count} ${count === 1 ? "product" : "products"}`;
        viewDeleted.textContent = item.isDeleted ? "Yes" : "No";

        openModal(viewModal);
    }

    // Load formats
    async function loadFormats() {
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
                showError(result.message || "Could not load formats.");
                return;
            }

            const formats = result.format || [];
            const info = result.pagination || {
                currentPage: 1,
                totalformat: 0,
                totalPages: 0
            };

            formatsById.clear();
            formats.forEach(item => formatsById.set(item._id, item));

            renderRows(formats);

            emptyBox.hidden = formats.length > 0;
            countText.textContent = formats.length
                ? `Showing ${formats.length} of ${info.totalformat} formats`
                : "";

            renderPagination(info.currentPage, info.totalPages);
        } catch {
            showError("Network error. Please try again.");
        } finally {
            loadingBox.hidden = true;
        }
    }

    // Create table cells
    function createCell(child) {
        const cell = document.createElement("td");
        cell.append(child);
        return cell;
    }

    // Create format row
    function createRow(item) {
        const row = document.createElement("tr");
        row.dataset.id = item._id;

        if (item.isDeleted) {
            row.classList.add("is-deleted");
        }

        // Icon
        let iconElement;

        if (item.icon) {
            iconElement = document.createElement("img");
            iconElement.className = "format-table-icon";
            iconElement.src = item.icon;
            iconElement.alt = `${item.name} icon`;
        } else {
            iconElement = document.createElement("div");
            iconElement.className = "format-icon-placeholder";
            iconElement.textContent = item.name.charAt(0).toUpperCase();
        }

        // Name
        const nameText = document.createElement("span");
        nameText.className = "category-table-name";
        nameText.textContent = item.name;

        // Product count
        const count = item.formatCount ?? 0;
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

        const viewButton = document.createElement("button");
        viewButton.type = "button";
        viewButton.className = "table-action-btn view-btn";
        viewButton.textContent = "View";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "table-action-btn edit-btn";
        editButton.textContent = "Edit";

        const toggleButton = document.createElement("button");
        toggleButton.type = "button";

        if (item.isDeleted) {
            toggleButton.className = "table-action-btn restore-btn";
            toggleButton.textContent = "Restore";
        } else {
            toggleButton.className = "table-action-btn delete-btn";
            toggleButton.textContent = "Delete";
        }

        actions.append(viewButton, editButton, toggleButton);

        row.append(
            createCell(iconElement),
            createCell(nameText),
            createCell(productText),
            createCell(status),
            createCell(actions)
        );

        return row;
    }

    function renderRows(formats) {
        tableBody.replaceChildren(...formats.map(createRow));
    }

    // Pagination
    function createPageButton(label, page, options = {}) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "pagination-btn";
        button.textContent = String(label);
        button.dataset.page = String(page);
        button.disabled = Boolean(options.disabled);

        if (options.active) {
            button.classList.add("active");
            button.setAttribute("aria-current", "page");
        }

        return button;
    }

    function renderPagination(page, totalPages) {
        pagination.replaceChildren();

        if (!totalPages || totalPages <= 1) return;

        pagination.append(
            createPageButton("Prev", page - 1, {
                disabled: page === 1
            })
        );

        for (let number = 1; number <= totalPages; number++) {
            pagination.append(
                createPageButton(number, number, {
                    active: number === page
                })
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
        loadFormats();
    });

    // Search
    searchForm.addEventListener("submit", event => {
        event.preventDefault();

        currentSearch = searchInput.value.trim();
        currentPage = 1;
        loadFormats();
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
        loadFormats();
    });

    statusFilter.addEventListener("change", () => {
        currentStatus = statusFilter.value;
        currentPage = 1;
        loadFormats();
    });

    // Add / Edit form
    function openForm(mode, item = null) {
        form.reset();
        clearFormMessage();
        clearPreview();

        if (mode === "edit" && item) {
            editingId = item._id;

            formTitle.textContent = "Edit Format";
            saveButton.textContent = "Update Format";
            nameInput.value = item.name;

            statusGroup.hidden = true;
            statusInput.disabled = true;

            if (item.icon) {
                previewImage.src = item.icon;
                previewWrapper.hidden = false;
            }
        } else {
            editingId = null;

            formTitle.textContent = "Add Format";
            saveButton.textContent = "Save Format";
            statusGroup.hidden = false;
            statusInput.disabled = false;
        }

        formSection.hidden = false;
        addButton.hidden = true;
        formSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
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
        if (editingId && formatsById.has(editingId)) {
            openForm("edit", formatsById.get(editingId));
        } else {
            openForm("add");
        }
    });

    // Icon preview and validation
    iconInput.addEventListener("change", () => {
        clearFormMessage();
        clearPreview();

        const file = iconInput.files[0];
        if (!file) return;

        if (!ALLOWED_TYPES.includes(file.type)) {
            iconInput.value = "";
            showFormMessage("Choose a JPG, PNG or WEBP image.");
            return;
        }

        if (file.size > MAX_SIZE) {
            iconInput.value = "";
            showFormMessage("Icon size must not exceed 5 MB.");
            return;
        }

        previewUrl = URL.createObjectURL(file);
        previewImage.src = previewUrl;
        previewWrapper.hidden = false;
    });

    // Submit Add / Edit form
    form.addEventListener("submit", async event => {
        event.preventDefault();
        clearFormMessage();

        const name = nameInput.value.trim();
        const file = iconInput.files[0];
        const isEdit = Boolean(editingId);

        if (!name) {
            showFormMessage("Format name is required.");
            nameInput.focus();
            return;
        }

        if (!NAME_PATTERN.test(name)) {
            showFormMessage(
                "Format name can contain only letters, numbers and spaces."
            );
            nameInput.focus();
            return;
        }

        if (!isEdit && !file) {
            showFormMessage("Format icon is required.");
            return;
        }

        if (file && !ALLOWED_TYPES.includes(file.type)) {
            showFormMessage("Choose a JPG, PNG or WEBP image.");
            return;
        }

        if (file && file.size > MAX_SIZE) {
            showFormMessage("Icon size must not exceed 5 MB.");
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
                showFormMessage(
                    result.message || "Could not save the format."
                );
                return;
            }

            closeForm();

            if (!isEdit) {
                currentPage = 1;
            }

            await loadFormats();
        } catch {
            showFormMessage("Network error. Please try again.");
        } finally {
            saveButton.disabled = false;
        }
    });

    // Open delete confirmation modal
    function openDeleteModal(item) {
        pendingDeleteId = item._id;
        deleteName.textContent = item.name;

        clearDeleteMessage();
        confirmDeleteButton.disabled = false;

        openModal(deleteModal);
    }

    // Close delete confirmation modal
    function closeDeleteModal() {
        closeModal(deleteModal);
        pendingDeleteId = null;
        clearDeleteMessage();
        confirmDeleteButton.disabled = false;
    }

    cancelDeleteButton.addEventListener("click", closeDeleteModal);

    // Delete only after the admin confirms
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
                showDeleteMessage(
                    result.message || "Could not delete the format."
                );
                return;
            }

            if (formatsById.size === 1 && currentPage > 1) currentPage--;
closeDeleteModal();
await loadFormats();

            closeDeleteModal();
            await loadFormats();
        } catch {
            showDeleteMessage("Network error. Please try again.");
        } finally {
            confirmDeleteButton.disabled = false;
        }
    });

    // Restore a soft-deleted format
    async function restoreFormat(id) {
        clearError();

        try {
            const response = await fetch(`${API_URL}/${id}/restore`, {
                method: "PATCH"
            });

            if (handleUnauthorized(response)) return;

            const result = await readJson(response);

            if (!response.ok) {
                showError(result.message || "Could not restore the format.");
                return;
            }

            if (formatsById.size === 1 && currentPage > 1) currentPage--;
await loadFormats();

            await loadFormats();
        } catch {
            showError("Network error. Please try again.");
        }
    }

    // Handle View, Edit, Delete and Restore
    tableBody.addEventListener("click", event => {
        const button = event.target.closest("button");
        if (!button) return;

        const row = button.closest("tr");
        if (!row) return;

        const item = formatsById.get(row.dataset.id);
        if (!item) return;

        if (button.classList.contains("view-btn")) {
            openViewModal(item);
        } else if (button.classList.contains("edit-btn")) {
            openForm("edit", item);
        } else if (button.classList.contains("delete-btn")) {
            openDeleteModal(item);
        } else if (button.classList.contains("restore-btn")) {
            restoreFormat(item._id);
        }
    });

    // Close modal using close buttons
    document.querySelectorAll("[data-close-modal]").forEach(button => {
        button.addEventListener("click", () => {
            const modal = document.getElementById(button.dataset.closeModal);
            if (modal) closeModal(modal);
        });
    });

    // Close View modal by clicking outside
    viewModal.addEventListener("click", event => {
        if (event.target === viewModal) {
            closeModal(viewModal);
        }
    });

    // Close Delete modal by clicking outside
    deleteModal.addEventListener("click", event => {
        if (event.target === deleteModal) {
            closeDeleteModal();
        }
    });

    // Close modals with Escape
    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            if (!viewModal.hidden) {
                closeModal(viewModal);
            }

            if (!deleteModal.hidden) {
                closeDeleteModal();
            }
        }
    });

    // Initial page load
    loadFormats();
});
