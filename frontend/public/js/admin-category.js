document.addEventListener("DOMContentLoaded", () => {
    const API_URL = "/api/admin/categories";
    const LIMIT = 3;
    const SEARCH_PATTERN = /^[a-zA-Z ]+$/;
    const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
    const MAX_SIZE = 5 * 1024 * 1024;
    const MESSAGE_TIME = 4500;

    const addButton = document.getElementById("add-category-btn");
    const cancelButton = document.getElementById("cancel-category-btn");
    const resetButton = document.getElementById("reset-category-btn");
    const formSection = document.getElementById("category-form-section");
    const form = document.getElementById("category-form");
    const formTitle = document.getElementById("category-form-title");
    const formMessage = document.getElementById("category-form-message");
    const nameInput = document.getElementById("category-name");
    const statusInput = document.getElementById("category-status");
    const statusGroup = document.getElementById("category-status-group");
    const statusHelp = document.getElementById("category-status-help");
    const imageInput = document.getElementById("category-image");
    const imageRequired = document.getElementById("category-image-required");
    const previewWrapper = document.getElementById("category-image-preview-wrapper");
    const previewImage = document.getElementById("category-image-preview");
    const saveButton = document.getElementById("save-category-btn");

    const searchForm = document.getElementById("category-search-form");
    const searchInput = document.getElementById("category-search-input");
    const clearSearchButton = document.getElementById("category-search-clear");
    const statusFilter = document.getElementById("category-status-filter");
    const tableBody = document.getElementById("category-table-body");
    const loadingBox = document.getElementById("category-loading");
    const errorBox = document.getElementById("category-error");
    const successBox = document.getElementById("category-success");
    const emptyBox = document.getElementById("category-empty");
    const countText = document.getElementById("category-count");
    const pagination = document.getElementById("category-pagination");

    const viewModal = document.getElementById("category-view-modal");
    const viewImage = document.getElementById("view-category-image");
    const viewName = document.getElementById("view-category-name");
    const viewStatus = document.getElementById("view-category-status");
    const viewProducts = document.getElementById("view-category-products");
    const viewDeleted = document.getElementById("view-category-deleted");

    const deleteModal = document.getElementById("category-delete-modal");
    const deleteName = document.getElementById("category-delete-name");
    const deleteMessage = document.getElementById("category-delete-message");
    const cancelDeleteButton = document.getElementById("cancel-category-delete-btn");
    const confirmDeleteButton = document.getElementById("confirm-category-delete-btn");

    let currentPage = 1;
    let currentSearch = "";
    let currentStatus = "all";
    let editingId = null;
    let pendingDeleteId = null;
    let previewUrl = null;
    let errorTimer = null;
    let successTimer = null;
    let formMessageTimer = null;
    let deleteMessageTimer = null;
    let loadingRequest = false;
    let requestSequence = 0;

    const categoriesById = new Map();

    // Safely parse JSON responses.
    async function readJson(response) {
        try {
            return await response.json();
        } catch {
            return {};
        }
    }

    // Display a message temporarily.
    function setTimedMessage(element, message, timerName) {
        if (timerName === "error") clearTimeout(errorTimer);
        if (timerName === "success") clearTimeout(successTimer);
        if (timerName === "form") clearTimeout(formMessageTimer);
        if (timerName === "delete") clearTimeout(deleteMessageTimer);

        element.textContent = message;
        element.hidden = !message;

        const timer = setTimeout(() => {
            element.textContent = "";
            element.hidden = true;
        }, MESSAGE_TIME);

        if (timerName === "error") errorTimer = timer;
        if (timerName === "success") successTimer = timer;
        if (timerName === "form") formMessageTimer = timer;
        if (timerName === "delete") deleteMessageTimer = timer;
    }

    function clearMessage(element, timerName) {
        if (timerName === "error") clearTimeout(errorTimer);
        if (timerName === "success") clearTimeout(successTimer);
        if (timerName === "form") clearTimeout(formMessageTimer);
        if (timerName === "delete") clearTimeout(deleteMessageTimer);

        element.textContent = "";
        element.hidden = true;
    }

    function showError(message) {
        setTimedMessage(errorBox, message, "error");
    }

    function showSuccess(message) {
        setTimedMessage(successBox, message, "success");
    }

    // Release temporary image preview URLs.
    function clearPreview() {
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
        }

        previewUrl = null;
        previewImage.removeAttribute("src");
        previewWrapper.hidden = true;
    }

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

    // Session-protected endpoints may reject expired or unauthorized sessions.
    function handleUnauthorized(response) {
        if (response.status === 401 || response.status === 403) {
            window.location.href = "/admin/login";
            return true;
        }

        return false;
    }

    function makeButton(label, className, action, id) {
        const button = document.createElement("button");

        button.type = "button";
        button.className = `table-action-btn ${className || ""}`.trim();
        button.textContent = label;
        button.dataset.action = action;
        button.dataset.id = id;

        return button;
    }

    function makePlaceholder(name, className = "category-placeholder") {
        const placeholder = document.createElement("div");

        placeholder.className = className;
        placeholder.textContent =
            (name || "?").trim().charAt(0).toUpperCase() || "?";

        placeholder.setAttribute("aria-label", "No category image");

        return placeholder;
    }

    function makeImageElement(category, className = "category-thumb") {
        if (!category.images) {
            return makePlaceholder(category.name);
        }

        const image = document.createElement("img");

        image.className = className;
        image.src = category.images;
        image.alt = `${category.name} category`;
        image.loading = "lazy";

        image.addEventListener("error", () => {
            image.replaceWith(makePlaceholder(category.name));
        }, { once: true });

        return image;
    }

    // Distinguish a soft-deleted category from an ordinary unlisted one.
    function categoryStatus(category) {
        if (category.isDeleted) {
            return {
                label: "Deleted",
                className: "status-deleted"
            };
        }

        if (category.isListed) {
            return {
                label: "Listed",
                className: "status-listed"
            };
        }

        return {
            label: "Unlisted",
            className: "status-unlisted"
        };
    }

    // Render category rows using DOM methods and textContent.
    function renderRows(categories) {
        categoriesById.clear();

        const fragment = document.createDocumentFragment();

        categories.forEach((category) => {
            categoriesById.set(String(category._id), category);

            const row = document.createElement("tr");

            if (category.isDeleted) {
                row.classList.add("is-deleted");
            }

            // Image
            const imageCell = document.createElement("td");
            imageCell.append(makeImageElement(category));
            row.append(imageCell);

            // Name
            const nameCell = document.createElement("td");
            const name = document.createElement("span");

            name.className = "category-name";
            name.textContent = category.name || "Unnamed category";

            nameCell.append(name);
            row.append(nameCell);

            // Product count from the backend's categoryCount field.
            const countCell = document.createElement("td");
            const count = Number.isFinite(Number(category.categoryCount))
                ? Number(category.categoryCount)
                : 0;

            const countPill = document.createElement("span");

            countPill.className = "count-pill";
            countPill.textContent =
                `${count} ${count === 1 ? "product" : "products"}`;

            countCell.append(countPill);
            row.append(countCell);

            // Status
            const statusCell = document.createElement("td");
            const status = categoryStatus(category);
            const statusPill = document.createElement("span");

            statusPill.className = `status-pill ${status.className}`;
            statusPill.textContent = status.label;

            statusCell.append(statusPill);
            row.append(statusCell);

            // Actions
            const actionsCell = document.createElement("td");
            const actions = document.createElement("div");

            actions.className = "action-group";
            actions.append(makeButton("View", "", "view", category._id));

            if (!category.isDeleted && category.isListed) {
                actions.append(makeButton("Edit", "", "edit", category._id));
                actions.append(
                    makeButton("Delete", "delete-action", "delete", category._id)
                );
            } else if (category.isDeleted) {
                actions.append(
                    makeButton("Restore", "restore-action", "restore", category._id)
                );
            }

            actionsCell.append(actions);
            row.append(actionsCell);

            fragment.append(row);
        });

        tableBody.replaceChildren(fragment);
    }

    // Build pagination controls.
    function renderPagination(page, totalPages) {
        pagination.replaceChildren();

        if (!totalPages || totalPages <= 1) {
            return;
        }

        function addPageButton(label, targetPage, options = {}) {
            const button = document.createElement("button");

            button.type = "button";
            button.className =
                `pagination-btn${options.active ? " active" : ""}`;
            button.textContent = label;
            button.disabled = Boolean(options.disabled);

            if (options.active) {
                button.setAttribute("aria-current", "page");
            }

            button.addEventListener("click", () => {
                if (
                    targetPage < 1 ||
                    targetPage > totalPages ||
                    targetPage === currentPage
                ) {
                    return;
                }

                currentPage = targetPage;
                loadCategories();
            });

            button.dataset.page = String(targetPage);
            pagination.append(button);
        }

        addPageButton("‹", page - 1, {
            disabled: page <= 1
        });

        const start = Math.max(1, page - 2);
        const end = Math.min(totalPages, page + 2);

        if (start > 1) {
            addPageButton("1", 1);

            if (start > 2) {
                const ellipsis = document.createElement("span");
                ellipsis.className = "pagination-ellipsis";
                ellipsis.textContent = "…";
                pagination.append(ellipsis);
            }
        }

        for (let number = start; number <= end; number += 1) {
            addPageButton(String(number), number, {
                active: number === page
            });
        }

        if (end < totalPages) {
            if (end < totalPages - 1) {
                const ellipsis = document.createElement("span");
                ellipsis.className = "pagination-ellipsis";
                ellipsis.textContent = "…";
                pagination.append(ellipsis);
            }

            addPageButton(String(totalPages), totalPages);
        }

        addPageButton("›", page + 1, {
            disabled: page >= totalPages
        });
    }

    // GET /api/admin/categories
    // Search, filter, sort and pagination are handled by the backend.
    async function loadCategories() {

        loadingRequest = true;
        const sequence = ++requestSequence;

        clearMessage(errorBox, "error");

        emptyBox.hidden = true;
        loadingBox.hidden = false;
        tableBody.replaceChildren();
        pagination.replaceChildren();

        const params = new URLSearchParams({
            page: String(currentPage),
            limit: String(LIMIT),
            search: currentSearch,
            isListed: currentStatus
        });

        try {
            const response = await fetch(`${API_URL}?${params.toString()}`, {
                method: "GET",
                headers: {
                    Accept: "application/json"
                },
                credentials: "same-origin"
            });

            if (handleUnauthorized(response)) {
                return;
            }

            const data = await readJson(response);

            if (!response.ok || data.success !== true) {
                throw new Error(
                    data.message || "Could not load categories. Please try again."
                );
            }

            if (sequence !== requestSequence) {
                return;
            }

            const categories = Array.isArray(data.categories)
                ? data.categories
                : [];

            const pageInfo = data.pagination || {};

            const totalCategories = Number(pageInfo.totalCategories) || 0;
            const totalPages = Number(pageInfo.totalPages) || 0;

            currentPage = Number(pageInfo.currentPage) || 1;

            renderRows(categories);

            countText.textContent = categories.length
    ? `Showing ${categories.length} of ${totalCategories} categories`
    : "";

            renderPagination(currentPage, totalPages);

            emptyBox.hidden = categories.length !== 0;

            if (categories.length === 0) {
                emptyBox.querySelector("h2").textContent =
                    currentSearch || currentStatus !== "all"
                        ? "No matching categories"
                        : "No categories found";

                emptyBox.querySelector("p").textContent =
                    "Try another search or add a category.";
            }
        } catch (error) {
            if (sequence === requestSequence) {
                showError(
                    error.message ||
                    "Network error. Check your connection and try again."
                );

                countText.textContent = "Categories could not be loaded";
            }
        } finally {
            if (sequence === requestSequence) {
                loadingBox.hidden = true;
                loadingRequest = false;
            }
        }
    }

    function resetFormFields() {
        form.reset();

        clearPreview();
        clearMessage(formMessage, "form");

        nameInput.value = "";
        statusInput.value = "true";
        imageInput.value = "";
    }

    function closeForm() {
        formSection.hidden = true;
        editingId = null;

        resetFormFields();

        formTitle.textContent = "Add Category";
        saveButton.textContent = "Save Category";

        statusGroup.hidden = false;
        statusInput.disabled = false;

        statusHelp.textContent =
            "Listed categories can be displayed to customers.";

        imageRequired.hidden = false;
        imageInput.required = true;
    }

    function openAddForm() {
        resetFormFields();

        editingId = null;

        formTitle.textContent = "Add Category";
        saveButton.textContent = "Save Category";

        statusGroup.hidden = false;
        statusInput.disabled = false;

        statusHelp.textContent =
            "select the isListed.";

        imageRequired.hidden = false;
        imageInput.required = true;

        formSection.hidden = false;
        formSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        nameInput.focus();
    }

    function openEditForm(category) {
        resetFormFields();

        editingId = String(category._id);

        formTitle.textContent = "Edit Category";
        saveButton.textContent = "Update Category";

        nameInput.value = category.name || "";

        // The existing update API does not update isListed.
        statusGroup.hidden = true;
        statusInput.disabled = true;

        imageRequired.hidden = true;
        imageInput.required = false;

        statusHelp.textContent =
            "Status cannot be changed by the current update endpoint.";

        if (category.images) {
            previewImage.src = category.images;
            previewWrapper.hidden = false;
        }

        formSection.hidden = false;
        formSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        nameInput.focus();
    }

    function openViewModal(category) {
        viewImage.replaceChildren(
            makeImageElement(category, "view-category-image")
        );

        viewName.textContent = category.name || "Unnamed category";
        viewStatus.textContent = categoryStatus(category).label;

        const count = Number.isFinite(Number(category.categoryCount))
            ? Number(category.categoryCount)
            : 0;

        viewProducts.textContent =
            `${count} ${count === 1 ? "product" : "products"}`;

        viewDeleted.textContent = category.isDeleted ? "Yes" : "No";

        openModal(viewModal);
    }

    // Client-side validation improves UX.
    // Server-side validation remains mandatory.
    function validateForm() {
        const name = nameInput.value.trim();

        if (!name) {
            return "Category name is required.";
        }

        const image = imageInput.files[0];

        if (!editingId && !image) {
            return "Please select a category image.";
        }

        if (image) {
            if (!ALLOWED_TYPES.includes(image.type)) {
                return "Image must be JPG, PNG or WEBP.";
            }

            if (image.size > MAX_SIZE) {
                return "Image size must not exceed 5 MB.";
            }
        }

        return "";
    }

    // POST /api/admin/categories
    // PUT  /api/admin/categories/:id
    async function submitCategory(event) {
        event.preventDefault();

        clearMessage(formMessage, "form");

        const validationError = validateForm();

        if (validationError) {
            setTimedMessage(formMessage, validationError, "form");
            return;
        }

        const formData = new FormData();

        formData.append("name", nameInput.value.trim());

        if (!editingId) {
            formData.append("isListed", statusInput.value);
        }

        if (imageInput.files[0]) {
            formData.append("images", imageInput.files[0]);
        }

        const isEditing = Boolean(editingId);

        const targetUrl = isEditing
            ? `${API_URL}/${encodeURIComponent(editingId)}`
            : API_URL;

        saveButton.disabled = true;
        saveButton.textContent = isEditing ? "Updating…" : "Saving…";

        try {
            const response = await fetch(targetUrl, {
                method: isEditing ? "PUT" : "POST",
                body: formData,
                credentials: "same-origin",
                headers: {
                    Accept: "application/json"
                }
            });

            if (handleUnauthorized(response)) {
                return;
            }

            const data = await readJson(response);

            if (!response.ok || data.success !== true) {
                throw new Error(
                    data.message ||
                    `Could not ${isEditing ? "update" : "add"} category.`
                );
            }

            closeForm();

            currentPage = 1;

            await loadCategories();

            showSuccess(
                data.message ||
                (isEditing
                    ? "Category updated successfully."
                    : "Category added successfully.")
            );
        } catch (error) {
            setTimedMessage(
                formMessage,
                error.message || "Network error. Please try again.",
                "form"
            );
        } finally {
            saveButton.disabled = false;
            saveButton.textContent = editingId
                ? "Update Category"
                : "Save Category";
        }
    }

    function requestDelete(category) {
        pendingDeleteId = String(category._id);

        deleteName.textContent = category.name || "this category";

        clearMessage(deleteMessage, "delete");

        confirmDeleteButton.disabled = false;
        confirmDeleteButton.textContent = "Delete Category";

        openModal(deleteModal);
    }

    // DELETE /api/admin/categories/:id
    // The backend performs a soft delete.
    async function confirmDelete() {
        if (!pendingDeleteId) {
            return;
        }

        confirmDeleteButton.disabled = true;
        confirmDeleteButton.textContent = "Deleting…";

        clearMessage(deleteMessage, "delete");

        try {
            const response = await fetch(
                `${API_URL}/${encodeURIComponent(pendingDeleteId)}`,
                {
                    method: "DELETE",
                    credentials: "same-origin",
                    headers: {
                        Accept: "application/json"
                    }
                }
            );

            if (handleUnauthorized(response)) {
                return;
            }

            const data = await readJson(response);

            if (!response.ok || data.success !== true) {
                throw new Error(data.message || "Could not delete category.");
            }

            closeModal(deleteModal);
            pendingDeleteId = null;

            await loadCategories();

            showSuccess(
                data.message ||
                "Category deleted successfully. You can restore it later."
            );
        } catch (error) {
            setTimedMessage(
                deleteMessage,
                error.message || "Network error. Please try again.",
                "delete"
            );
        } finally {
            confirmDeleteButton.disabled = false;
            confirmDeleteButton.textContent = "Delete Category";
        }
    }

// PATCH /api/admin/categories/:id/restore
async function restoreCategory(category) {
    try {
        const response = await fetch(
            `${API_URL}/${encodeURIComponent(category._id)}/restore`,
            {
                method: "PATCH",
                credentials: "same-origin",
                headers: {
                    Accept: "application/json"
                }
            }
        );

        if (handleUnauthorized(response)) {
            return;
        }

        const data = await readJson(response);

        if (!response.ok || data.success !== true) {
            throw new Error(
                data.message || "Could not restore category."
            );
        }

        await loadCategories();

        showSuccess(
            data.message || "Category restored successfully."
        );
    } catch (error) {
        showError(
            error.message || "Network error. Please try again."
        );
    }
}
    // Add, cancel and reset form events.
    addButton.addEventListener("click", openAddForm);
    cancelButton.addEventListener("click", closeForm);

    resetButton.addEventListener("click", () => {
        if (editingId) {
            const category = categoriesById.get(editingId);

            if (category) {
                openEditForm(category);
            }
        } else {
            resetFormFields();
            statusInput.value = "true";
        }
    });

    form.addEventListener("submit", submitCategory);

    // Image preview and client-side file checks.
    imageInput.addEventListener("change", () => {
        clearPreview();

        const file = imageInput.files[0];

        if (!file) {
            return;
        }

        if (
            !ALLOWED_TYPES.includes(file.type) ||
            file.size > MAX_SIZE
        ) {
            return;
        }

        previewUrl = URL.createObjectURL(file);
        previewImage.src = previewUrl;
        previewWrapper.hidden = false;
    });

    // Backend search.
    searchForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const value = searchInput.value.trim();

        if (value && !SEARCH_PATTERN.test(value)) {
            showError("Search can contain English letters and spaces only.");
            searchInput.focus();
            return;
        }

        currentSearch = value;
        currentPage = 1;
        clearSearchButton.hidden = !value;

        loadCategories();
    });

    clearSearchButton.addEventListener("click", () => {
        searchInput.value = "";
        currentSearch = "";
        currentPage = 1;

        clearSearchButton.hidden = true;

        loadCategories();
        searchInput.focus();
    });

    // Backend status filter.
    statusFilter.addEventListener("change", () => {
        currentStatus = statusFilter.value;
        currentPage = 1;

        loadCategories();
    });

    // Event delegation for table actions.
    tableBody.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-action]");

        if (!button) {
            return;
        }

        const category = categoriesById.get(button.dataset.id);

        if (!category) {
            return;
        }

        switch (button.dataset.action) {
            case "view":
                openViewModal(category);
                break;

            case "edit":
                if (!category.isDeleted && category.isListed) {
                    openEditForm(category);
                }
                break;

            case "delete":
                if (!category.isDeleted && category.isListed) {
                    requestDelete(category);
                }
                break;

            case "restore":
                if (category.isDeleted) {
                    restoreCategory(category);
                }
                break;

            default:
                break;
        }
    });

    // Delete confirmation modal events.
    confirmDeleteButton.addEventListener("click", confirmDelete);

    cancelDeleteButton.addEventListener("click", () => {
        pendingDeleteId = null;
        closeModal(deleteModal);
    });

    // Close buttons inside modals.
    document.querySelectorAll("[data-close-modal]").forEach((button) => {
        button.addEventListener("click", () => {
            closeModal(
                document.getElementById(button.dataset.closeModal)
            );
        });
    });

    // Close modal by clicking its backdrop.
    [viewModal, deleteModal].forEach((modal) => {
        modal.addEventListener("click", (event) => {
            if (event.target === modal) {
                if (modal === deleteModal) {
                    pendingDeleteId = null;
                }

                closeModal(modal);
            }
        });
    });

    // Escape key closes open modals.
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            if (!viewModal.hidden) {
                closeModal(viewModal);
            }

            if (!deleteModal.hidden) {
                pendingDeleteId = null;
                closeModal(deleteModal);
            }
        }
    });

    // Load categories when the page opens.
    loadCategories();
});