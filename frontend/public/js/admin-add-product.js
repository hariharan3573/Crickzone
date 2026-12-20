"use strict";

// ========================================
// CRICKZONE - ADD PRODUCT
// LOAD CATEGORY, BRAND AND FORMAT DROPDOWNS
// ========================================

// Get dropdown elements from the HTML
const categoryDropdown = document.getElementById("product-category");
const brandDropdown = document.getElementById("product-brand");
const formatDropdown = document.getElementById("product-format");

// ========================================
// GENERIC DROPDOWN LOADING FUNCTION
// ========================================

async function loadDropdown(url, dropdown, responseKeys, placeholder) {
    try {
        dropdown.disabled = true;
        dropdown.replaceChildren(new Option("Loading...", ""));

        let page = 1;
        let totalPages = 1;
        let records = [];

        // Fetch every available page.
        while (page <= totalPages) {
            const requestURL = new URL(url, window.location.origin);

            requestURL.searchParams.set("page", page);
            requestURL.searchParams.set("limit", "20");

            const response = await fetch(requestURL, {
                method: "GET",
                credentials: "same-origin",
                headers: {
                    Accept: "application/json"
                }
            });

            if (!response.ok) {
                throw new Error(
                    `Request failed with status ${response.status}`
                );
            }

            const data = await response.json();

            let pageRecords = [];

            if (Array.isArray(data)) {
                pageRecords = data;
            } else {
                for (const key of responseKeys) {
                    if (Array.isArray(data[key])) {
                        pageRecords = data[key];
                        break;
                    }

                    if (Array.isArray(data.data?.[key])) {
                        pageRecords = data.data[key];
                        break;
                    }
                }

                if (!pageRecords.length && Array.isArray(data.data)) {
                    pageRecords = data.data;
                }
            }

            records.push(...pageRecords);

            totalPages = data.pagination?.totalPages || 1;
            page++;
        }

        // Keep all statuses. Only reject invalid records.
        records = records.filter(record => {
            return record?._id && record.name;
        });

        if (records.length === 0) {
            dropdown.replaceChildren(
                new Option(placeholder, ""),
                new Option("No data available", "")
            );

            return;
        }

        dropdown.replaceChildren(new Option(placeholder, ""));

        records.forEach(record => {
            dropdown.add(
                new Option(record.name, record._id)
            );
        });

    } catch (error) {
        console.error(`Error loading dropdown from ${url}:`, error);

        dropdown.replaceChildren(
            new Option("Failed to load options", "")
        );

    } finally {
        dropdown.disabled = false;
    }
}

// ========================================
// LOAD ALL THREE PRODUCT DROPDOWNS
// ========================================

async function loadProductDropdowns() {
    await Promise.all([
        loadDropdown(
            "/api/admin/categories",
            categoryDropdown,
            ["categories", "category"],
            "Select category"
        ),

        loadDropdown(
            "/api/admin/brands",
            brandDropdown,
            ["brands", "brand"],
            "Select brand"
        ),

        loadDropdown(
            "/api/admin/formats",
            formatDropdown,
            ["formats", "format"],
            "Select format"
        )
    ]);
}

loadProductDropdowns();

// ========================================
// PRODUCT IMAGE PREVIEW AND REMOVE
// ========================================

const productImagesInput = document.getElementById("product-images");
const productImagePreview = document.getElementById("product-image-preview");

// Store the selected images
let selectedImages = [];
// Store fingerprints of original images already selected.
let selectedImageSourceIds = new Set();

// Track the temporary image message
let imageMessageTimeout;

// ========================================
// TEMPORARY IMAGE MESSAGE
// ========================================

function showImageMessage(message, type = "warning") {
    let messageElement = document.getElementById("product-image-message");

    // Create the message element only when needed
    if (!messageElement) {
        messageElement = document.createElement("div");
        messageElement.id = "product-image-message";
        messageElement.className = "alert mt-3";
        messageElement.setAttribute("role", "alert");

        // Display the message above the image previews
        productImagePreview.before(messageElement);
    }

    // Reset the previous timeout
    clearTimeout(imageMessageTimeout);

    messageElement.className = `alert alert-${type} mt-3`;
    messageElement.textContent = message;

    // Remove the message after 3 seconds
    imageMessageTimeout = setTimeout(() => {
        messageElement.remove();
    }, 3000);
}

// ========================================
// CLEAR IMAGE MESSAGE
// ========================================

function clearImageMessage() {
    clearTimeout(imageMessageTimeout);

    document.getElementById("product-image-message")?.remove();
}

// ========================================
// UPDATE FILE INPUT
// ========================================

// Synchronize the file input with selectedImages.
// This ensures removed images are not included in the selection.
function updateFileInput() {
    const dataTransfer = new DataTransfer();

    selectedImages.forEach((file) => {
        dataTransfer.items.add(file);
    });

    productImagesInput.files = dataTransfer.files;
}

// ========================================
// RENDER IMAGE PREVIEWS
// ========================================

function renderImagePreviews() {
    // Clear the existing previews
    productImagePreview.replaceChildren();

    selectedImages.forEach((file, index) => {
        const previewCard = document.createElement("div");
        previewCard.className = "product-image-card";

        // Create the image preview
        const image = document.createElement("img");

        image.className = "product-image-thumbnail";
        image.alt = file.name;

        const imageURL = URL.createObjectURL(file);
        image.src = imageURL;

        // Release the object URL when the image loads
        image.addEventListener(
            "load",
            () => {
                URL.revokeObjectURL(imageURL);
            },
            { once: true }
        );

        // Also release the object URL if the image fails to load
        image.addEventListener(
            "error",
            () => {
                URL.revokeObjectURL(imageURL);
            },
            { once: true }
        );

        // Display the image filename
        const imageName = document.createElement("p");

        imageName.className = "product-image-name";
        imageName.textContent = file.name;

        // Create the remove button
        const removeButton = document.createElement("button");

        removeButton.type = "button";
        removeButton.className = "btn btn-outline-danger btn-sm";
        removeButton.textContent = "Remove";

        removeButton.setAttribute(
            "aria-label",
            `Remove ${file.name}`
        );

removeButton.addEventListener("click", async () => {
    const confirmed = await showConfirm({
        title: "Remove Image",
        message: "Are you sure you want to remove this selected image?",
        confirmText: "Remove",
        cancelText: "Cancel",
        confirmClass: "btn-danger"
    });

    if (!confirmed) {
        return;
    }

    const removedImage = selectedImages[index];

    const sourceId =
        ProductImageCropper.getSourceId(removedImage);

    selectedImageSourceIds.delete(sourceId);

    selectedImages.splice(index, 1);

    updateFileInput();
    renderImagePreviews();

    clearImageMessage();
});

        // Add elements to the preview card
        previewCard.append(image, imageName, removeButton);

        productImagePreview.appendChild(previewCard);
    });
}

// ========================================
// HANDLE IMAGE SELECTION AND DUPLICATES
// ========================================


productImagesInput.addEventListener("change", async () => {
    const newImages = Array.from(productImagesInput.files);

    productImagesInput.disabled = true;

    try {
        const croppedImages =
            await ProductImageCropper.cropFiles(newImages);

        if (!croppedImages) {
            updateFileInput();
            return;
        }

        let duplicateCount = 0;

        croppedImages.forEach((file) => {
            const sourceId =
                ProductImageCropper.getSourceId(file);

            if (selectedImageSourceIds.has(sourceId)) {
                duplicateCount++;
                return;
            }

            selectedImageSourceIds.add(sourceId);
            selectedImages.push(file);
        });

        updateFileInput();
        renderImagePreviews();

        if (duplicateCount > 0) {
            showImageMessage(
                "The same original image cannot be selected more than once.",
                "warning"
            );
        } else {
            clearImageMessage();
        }

    } catch (error) {
        showImageMessage(
            error.message || "Unable to crop the selected image.",
            "danger"
        );

        updateFileInput();

    } finally {
        productImagesInput.disabled = false;
    }
});


// ========================================
// ADD ANOTHER PRODUCT VARIANT
// ========================================

const variantsContainer = document.getElementById("product-variants");
const addVariantButton = document.getElementById("add-variant-btn");

// Count the variants already displayed.
let variantCount = variantsContainer.querySelectorAll(".variant-card").length;

// Create another variant when the button is clicked.
addVariantButton.addEventListener("click", () => {
    variantCount++;

    const variantCard = document.createElement("div");
    variantCard.className = "variant-card";

    variantCard.innerHTML = `
        <div class="variant-card-heading">
            <h5>Variant ${variantCount}</h5>

            <button
                type="button"
                class="btn btn-outline-danger btn-sm remove-variant-btn"
            >
                Remove Variant
            </button>
        </div>

        <div class="row g-3">

            <div class="col-12 col-md-6">
                <label class="form-label">
                    Variant SKU <span class="required">*</span>
                </label>

                <input
                    type="text"
                    class="form-control"
                    name="variantSku"
                    required
                    placeholder="Enter unique SKU"
                >

                <div class="invalid-feedback">
                    Please enter a variant SKU.
                </div>
            </div>

            <div class="col-12 col-md-6">
                <label class="form-label">Weight</label>

                <input
                    type="text"
                    class="form-control"
                    name="weight"
                    placeholder="e.g. 2lb 8oz"
                >
            </div>

            <div class="col-12 col-md-4">
                <label class="form-label">Size</label>

                <input
                    type="text"
                    class="form-control"
                    name="size"
                    placeholder="e.g. SH"
                >
            </div>

            <div class="col-12 col-md-4">
                <label class="form-label">Grade</label>

                <input
                    type="number"
                    class="form-control"
                    name="grade"
                    min="0"
                    step="any"
                    placeholder="Enter grade"
                >
            </div>

            <div class="col-12 col-md-4">
                <label class="form-label">Color</label>

                <input
                    type="text"
                    class="form-control"
                    name="color"
                    placeholder="Enter color"
                >
            </div>

            <div class="col-12 col-md-4">
                <label class="form-label">Type</label>

                <input
                    type="text"
                    class="form-control"
                    name="type"
                    placeholder="e.g. Short Handle"
                >
            </div>

            <div class="col-12 col-md-4">
                <label class="form-label">
                    Price (₹) <span class="required">*</span>
                </label>

                <input
                    type="number"
                    class="form-control"
                    name="price"
                    min="0"
                    step="0.01"
                    required
                    placeholder="Enter price"
                >

                <div class="invalid-feedback">
                    Please enter a valid price.
                </div>
            </div>

            <div class="col-12 col-md-4">
                <label class="form-label">
                    Stock <span class="required">*</span>
                </label>

                <input
                    type="number"
                    class="form-control"
                    name="stock"
                    min="0"
                    step="1"
                    required
                    placeholder="Enter stock quantity"
                >

                <div class="invalid-feedback">
                    Please enter a valid stock quantity.
                </div>
            </div>

        </div>
    `;

    // Remove only the selected additional variant.
    const removeButton = variantCard.querySelector(".remove-variant-btn");

    removeButton.addEventListener("click", () => {
        variantCard.remove();
        updateVariantHeadings();
    });

    variantsContainer.appendChild(variantCard);

    updateVariantHeadings();
});

// Update the displayed variant numbers after removal.
function updateVariantHeadings() {
    const variantCards = variantsContainer.querySelectorAll(".variant-card");

    variantCards.forEach((card, index) => {
        const heading = card.querySelector(".variant-card-heading h5");

        heading.textContent = `Variant ${index + 1}`;

        const removeButton = card.querySelector(".remove-variant-btn");

        // The first variant is mandatory and cannot be removed.
        if (removeButton) {
            removeButton.disabled = index === 0;
        }
    });

    variantCount = variantCards.length;
}


// ========================================
// ADD PRODUCT FORM VALIDATION
// ========================================

const addProductForm = document.getElementById("add-product-form");
const productFormMessage = document.getElementById("product-form-message");

let messageTimeout;

// ========================================
// SHOW GENERAL FORM MESSAGE
// ========================================

function showProductFormMessage(message, type) {
    clearTimeout(messageTimeout);

    productFormMessage.textContent = message;

    productFormMessage.classList.remove(
        "d-none",
        "alert-success",
        "alert-danger"
    );

    productFormMessage.classList.add(`alert-${type}`);

    messageTimeout = setTimeout(() => {
        productFormMessage.classList.add("d-none");
        productFormMessage.textContent = "";
    }, 4000);
}

// ========================================
// CLEAR GENERAL FORM MESSAGE
// ========================================

function clearProductFormMessage() {
    clearTimeout(messageTimeout);

    productFormMessage.classList.add("d-none");
    productFormMessage.textContent = "";

    productFormMessage.classList.remove(
        "alert-success",
        "alert-danger"
    );
}

// Clear the general message when the user edits a field
addProductForm.addEventListener("input", clearProductFormMessage);

addProductForm.addEventListener("change", clearProductFormMessage);

// ========================================
// VALIDATE AND SUBMIT PRODUCT
// ========================================

addProductForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    clearProductFormMessage();

    // Check required form fields
    if (!addProductForm.checkValidity()) {
        addProductForm.classList.add("was-validated");

        // Focus the first invalid field
        addProductForm.querySelector(":invalid")?.focus();

        return;
    }

    // Check duplicate variant SKUs
const skuInputs = variantsContainer.querySelectorAll(
    'input[name="variantSku"]'
);

const skuValues = Array.from(skuInputs).map(input =>
    input.value.trim().toLowerCase()
);

const hasDuplicateSku = new Set(skuValues).size !== skuValues.length;

if (hasDuplicateSku) {
    showProductFormMessage(
        "Duplicate variant SKUs are not allowed.",
        "danger"
    );

    skuInputs.forEach(input => {
        input.setCustomValidity("");
    });

    const seenSkus = new Set();

    for (const input of skuInputs) {
        const sku = input.value.trim().toLowerCase();

        if (seenSkus.has(sku)) {
            input.setCustomValidity("Duplicate SKU");
        } else {
            seenSkus.add(sku);
        }
    }

    skuInputs.forEach(input => {
        input.addEventListener("input", () => {
            input.setCustomValidity("");
        }, { once: true });
    });

    variantsContainer.querySelector(":invalid")?.focus();

    return;
}



    // Ensure at least one image is selected
    if (selectedImages.length === 0) {
        showProductFormMessage(
            "Please select at least one product image.",
            "danger"
        );

        productImagesInput.focus();

        return;
    }

    // Prevent multiple submissions
    const saveButton = document.getElementById("save-product-btn");

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {
        // Collect all form fields, variants, and images
        const formData = new FormData(addProductForm);

        // Synchronize the uploaded images with selectedImages
        formData.delete("images");

        selectedImages.forEach((image) => {
            formData.append("images", image);
        });

        // Submit the product to the existing backend route
        const response = await fetch("/api/admin/products", {
            method: "POST",
            credentials: "same-origin",
            body: formData
        });

        // Read the backend response
        const data = await response.json();

        // Handle errors returned by the backend
        if (!response.ok || !data.success) {
            throw new Error(
                data.message ||
                data.messages ||
                "Failed to save the product."
            );
        }

        // Display success message
        showProductFormMessage(
            data.message || data.messages || "Product added successfully!",
            "success"
        );

        // Clear the form after successful submission
        addProductForm.reset();

selectedImages = [];
selectedImageSourceIds.clear();

updateFileInput();
renderImagePreviews();

        addProductForm.classList.remove("was-validated");

    } catch (error) {
        console.error("Error adding product:", error);

        showProductFormMessage(
            error.message || "An unexpected error occurred while saving the product.",
            "danger"
        );

    } finally {
        saveButton.disabled = false;
        saveButton.textContent = "Save Product";
    }
});