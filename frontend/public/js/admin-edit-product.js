document.addEventListener("DOMContentLoaded", () => {
    "use strict";

    // ============================================
    // DOM ELEMENTS
    // ============================================

    const editProductForm = document.getElementById("edit-product-form");
    const existingImagePreview = document.getElementById(
        "existing-image-preview"
    );
    const productImagesInput = document.getElementById("product-images");
    const newImagePreview = document.getElementById("new-image-preview");
    const addVariantButton = document.getElementById("add-variant-btn");
    const variantsContainer = document.getElementById("variants-container");
    const updateButton = document.getElementById("update-product-btn");
    const formMessage = document.getElementById("product-form-message");

    const loadingElement = document.getElementById("product-loading");
const loadErrorElement = document.getElementById("product-load-error");

    if (!editProductForm) {
        console.error("Edit product form was not found.");
        return;
    }

    // ============================================
    // PRODUCT ID
    // ============================================

    const pathSegments = window.location.pathname
        .split("/")
        .filter(Boolean);

    const productId = pathSegments[pathSegments.length - 1];

if (!productId) {
    showLoadError("Product ID is missing.");
    return;
}



    // ============================================
    // STATE
    // ============================================

let existingImages = [];
let selectedNewImages = [];
let selectedNewImageSourceIds = new Set();
let variantCounter = 0;

    // ============================================
    // MESSAGE HANDLING
    // ============================================

let messageTimeout;

function showMessage(message, type = "danger") {
    if (!formMessage) {
        console.error(message);
        return;
    }

    clearTimeout(messageTimeout);

    formMessage.textContent = message;
    formMessage.className = `alert alert-${type}`;
    formMessage.classList.remove("d-none");

    messageTimeout = setTimeout(() => {
        clearMessage();
    }, 4000);
}

function clearMessage() {
    clearTimeout(messageTimeout);

    if (!formMessage) {
        return;
    }

    formMessage.textContent = "";
    formMessage.classList.add("d-none");
}

function showLoadError(message) {
    if (loadingElement) {
        loadingElement.classList.add("d-none");
    }

    if (loadErrorElement) {
        loadErrorElement.textContent = message;
        loadErrorElement.classList.remove("d-none");
    }

    editProductForm.classList.add("d-none");
}

    // ============================================
    // API REQUEST
    // ============================================

    async function apiRequest(url, options = {}) {
        const response = await fetch(url, options);

        let result;

        try {
            result = await response.json();
        } catch {
            throw new Error("The server returned an invalid response.");
        }

        if (!response.ok || result.success === false) {
            throw new Error(
                result.message || "The request could not be completed."
            );
        }

        return result;
    }

    // ============================================
    // IMAGE HELPERS
    // ============================================

    function getImageFilename(image) {
        if (typeof image === "string") {
            return image;
        }

        if (image && typeof image === "object") {
            return image.filename || image.name || image.url || "";
        }

        return "";
    }

    function getImageURL(image) {
        const imageName = getImageFilename(image);

        if (!imageName) {
            return "";
        }

        if (
            imageName.startsWith("http://") ||
            imageName.startsWith("https://") ||
            imageName.startsWith("/")
        ) {
            return imageName;
        }

    return `/uploads/adminProducts/${encodeURIComponent(imageName)}`;
    }

    // ============================================
    // FORM FIELD HELPERS
    // ============================================

    function setFieldValue(fieldName, value) {
        const field = editProductForm.elements.namedItem(fieldName);

        if (!field) {
            console.warn(`Form field "${fieldName}" was not found.`);
            return;
        }

        if (field.type === "checkbox") {
            field.checked = Boolean(value);
        } else {
            field.value = value ?? "";
        }
    }

    function getFieldValue(fieldName) {
        const field = editProductForm.elements.namedItem(fieldName);

        if (!field) {
            return "";
        }

        if (field.type === "checkbox") {
            return field.checked;
        }

        return field.value.trim();
    }

// ============================================
// DROPDOWN POPULATION
// ============================================


async function populateDropdown(
    endpoint,
    selectId,
    selectedValue,
    placeholder,
    dataKey
) {
    const select = document.getElementById(selectId);

    if (!select) {
        console.warn(`Dropdown "#${selectId}" was not found.`);
        return;
    }

    let page = 1;
    let totalPages = 1;
    const allItems = [];

    select.disabled = true;

    try {
        // Fetch every available page.
        while (page <= totalPages) {
            const url = new URL(endpoint, window.location.origin);

            url.searchParams.set("page", String(page));
            url.searchParams.set("limit", "20");

            const result = await apiRequest(url.toString());

            const items = result[dataKey];

            if (!Array.isArray(items)) {
                throw new Error(
                    `Invalid "${dataKey}" response from ${endpoint}`
                );
            }

            allItems.push(...items);

            totalPages = result.pagination?.totalPages || 1;
            page++;
        }

        // Rebuild the dropdown.
        select.replaceChildren(
            new Option(placeholder, "")
        );

        // Display every record, regardless of active/listed status.
        allItems.forEach((item) => {
            if (!item._id || !item.name) {
                return;
            }

            select.add(
                new Option(item.name, item._id)
            );
        });

        // Restore the product's existing selection.
        if (selectedValue) {
            select.value = String(selectedValue);
        }

    } finally {
        select.disabled = false;
    }
}
// Handle IDs returned as either strings or populated objects.
function getReferenceId(value) {
    if (value && typeof value === "object") {
        return value._id || "";
    }

    return value || "";
}

// Load Category, Brand, and Format for the current product.
async function loadDropdowns(product) {
    const dropdownTasks = [
        {
            endpoint: "/api/admin/categories",
            selectId: "categoryId",
            value: getReferenceId(product.categoryId),
            placeholder: "Select category",
            dataKey: "categories"
        },
        {
            endpoint: "/api/admin/brands",
            selectId: "brandId",
            value: getReferenceId(product.brandId),
            placeholder: "Select brand",
            dataKey: "brand"
        },
        {
            endpoint: "/api/admin/formats",
            selectId: "formatId",
            value: getReferenceId(product.formatId),
            placeholder: "Select format",
            dataKey: "format"
        }
    ];

    const results = await Promise.allSettled(
        dropdownTasks.map((task) =>
            populateDropdown(
                task.endpoint,
                task.selectId,
                task.value,
                task.placeholder,
                task.dataKey
            )
        )
    );

    const failedTasks = results.filter(
        (result) => result.status === "rejected"
    );

    if (failedTasks.length > 0) {
        console.error(
            "Some product dropdowns could not be loaded:",
            failedTasks
        );

        throw new Error(
            "Unable to load product categories, brands, or formats. Please try again."
        );
    }
}

    // ============================================
    // EXISTING IMAGE PREVIEW
    // ============================================

    function renderExistingImages() {
        if (!existingImagePreview) {
            return;
        }

        existingImagePreview.replaceChildren();

        existingImages.forEach((image, index) => {
            const imageURL = getImageURL(image);

            if (!imageURL) {
                return;
            }

            const wrapper = document.createElement("div");
            wrapper.className = "position-relative d-inline-block m-2";

            const imageElement = document.createElement("img");

            imageElement.src = imageURL;
            imageElement.alt = "Existing product image";
            imageElement.className = "img-thumbnail";
            imageElement.style.width = "120px";
            imageElement.style.height = "120px";
            imageElement.style.objectFit = "cover";

            imageElement.addEventListener("error", () => {
                console.error("Could not load product image:", imageURL);
            });

            const removeButton = document.createElement("button");

            removeButton.type = "button";
            removeButton.className =
                "btn btn-danger btn-sm position-absolute top-0 end-0";
            removeButton.textContent = "×";
            removeButton.setAttribute("aria-label", "Remove existing image");

removeButton.addEventListener("click", async () => {
    const confirmed = await showConfirm({
        title: "Remove Image",
        message: "Are you sure you want to remove this image?",
        confirmText: "Remove",
        cancelText: "Cancel",
        confirmClass: "btn-danger"
    });

    if (!confirmed) {
        return;
    }

    existingImages.splice(index, 1);
    renderExistingImages();
});

            wrapper.append(imageElement, removeButton);
            existingImagePreview.appendChild(wrapper);
        });
    }

    // ============================================
    // NEW IMAGE PREVIEW
    // ============================================

    function syncSelectedImages() {
        if (!productImagesInput) {
            return;
        }

        const dataTransfer = new DataTransfer();

        selectedNewImages.forEach((file) => {
            dataTransfer.items.add(file);
        });

        productImagesInput.files = dataTransfer.files;
    }

    function renderNewImages() {
        if (!newImagePreview) {
            return;
        }

        newImagePreview.replaceChildren();

        selectedNewImages.forEach((file, index) => {
            const wrapper = document.createElement("div");

            wrapper.className = "position-relative d-inline-block m-2";

            const imageElement = document.createElement("img");

            imageElement.alt = file.name;
            imageElement.className = "img-thumbnail";
            imageElement.style.width = "120px";
            imageElement.style.height = "120px";
            imageElement.style.objectFit = "cover";

            const objectURL = URL.createObjectURL(file);

            imageElement.src = objectURL;

            imageElement.addEventListener(
                "load",
                () => URL.revokeObjectURL(objectURL),
                { once: true }
            );

            const removeButton = document.createElement("button");

            removeButton.type = "button";
            removeButton.className =
                "btn btn-danger btn-sm position-absolute top-0 end-0";
            removeButton.textContent = "×";
            removeButton.setAttribute("aria-label", "Remove selected image");

removeButton.addEventListener("click", async () => {
    const confirmed = await showConfirm({
        title: "Remove Selected Image",
        message: "Are you sure you want to remove this selected image?",
        confirmText: "Remove",
        cancelText: "Cancel",
        confirmClass: "btn-danger"
    });

    if (!confirmed) {
        return;
    }

    const removedImage = selectedNewImages[index];

    const sourceId =
        ProductImageCropper.getSourceId(removedImage);

    selectedNewImageSourceIds.delete(sourceId);

    selectedNewImages.splice(index, 1);

    syncSelectedImages();
    renderNewImages();
});

            wrapper.append(imageElement, removeButton);
            newImagePreview.appendChild(wrapper);
        });
    }

    if (productImagesInput) {
        
productImagesInput.addEventListener("change", async () => {
    clearMessage();

    const incomingFiles = Array.from(productImagesInput.files);

    productImagesInput.disabled = true;

    try {
        const croppedFiles =
            await ProductImageCropper.cropFiles(incomingFiles);

        if (!croppedFiles) {
            syncSelectedImages();
            return;
        }

        let duplicateCount = 0;

        croppedFiles.forEach((file) => {
            const sourceId =
                ProductImageCropper.getSourceId(file);

            if (selectedNewImageSourceIds.has(sourceId)) {
                duplicateCount++;
                return;
            }

            selectedNewImageSourceIds.add(sourceId);
            selectedNewImages.push(file);
        });

        if (duplicateCount > 0) {
            showMessage(
                "The same original image cannot be selected more than once.",
                "warning"
            );
        }

        syncSelectedImages();
        renderNewImages();

    } catch (error) {
        showMessage(
            error.message || "Unable to crop the selected image.",
            "danger"
        );

        syncSelectedImages();

    } finally {
        productImagesInput.disabled = false;
    }
});

    }

    // ============================================
    // VARIANT MANAGEMENT
    // ============================================

    function createVariantField(
        label,
        name,
        value,
        type = "text",
        required = false,
        min = null
    ) {
        const wrapper = document.createElement("div");
        wrapper.className = "col-md-4 mb-3";

        const labelElement = document.createElement("label");
        labelElement.className = "form-label";
        labelElement.textContent = label;

        const input = document.createElement("input");

        input.type = type;
        input.name = name;
        input.value = value ?? "";
        input.className = "form-control";
        input.required = required;

        if (min !== null) {
            input.min = String(min);
        }

        labelElement.htmlFor = name;

        wrapper.append(labelElement, input);

        return wrapper;
    }

    function addVariant(variant = {}) {
        if (!variantsContainer) {
            return;
        }

        variantCounter += 1;

        const variantWrapper = document.createElement("div");

        variantWrapper.className =
            "variant-item border rounded p-3 mb-3";

        variantWrapper.dataset.variantIndex = String(variantCounter);

        const heading = document.createElement("div");
        heading.className =
            "d-flex justify-content-between align-items-center mb-3";

        const title = document.createElement("h6");
        title.textContent = `Variant ${variantCounter}`;

        const removeButton = document.createElement("button");

        removeButton.type = "button";
        removeButton.className = "btn btn-danger btn-sm";
        removeButton.textContent = "Remove variant";

removeButton.addEventListener("click", async () => {
    const confirmed = await showConfirm({
        title: "Remove Variant",
        message: "Are you sure you want to remove this variant?",
        confirmText: "Remove",
        cancelText: "Cancel",
        confirmClass: "btn-danger"
    });

    if (!confirmed) {
        return;
    }

    variantWrapper.remove();
    updateVariantHeadings();
});

        heading.append(title, removeButton);

        const fieldsContainer = document.createElement("div");
        fieldsContainer.className = "row";

        fieldsContainer.append(
            createVariantField(
                "Variant SKU",
                "variantSku",
                variant.variantSku,
                "text",
                true
            ),
            createVariantField(
                "Weight",
                "weight",
                variant.weight
            ),
            createVariantField(
                "Size",
                "size",
                variant.size
            ),
            createVariantField(
                "Grade",
                "grade",
                variant.grade
            ),
            createVariantField(
                "Color",
                "color",
                variant.color
            ),
            createVariantField(
                "Type",
                "type",
                variant.type
            ),
            createVariantField(
                "Price (₹)",
                "price",
                variant.price,
                "number",
                true,
                0
            ),
            createVariantField(
                "Stock",
                "stock",
                variant.stock,
                "number",
                true,
                0
            )
        );

        variantWrapper.append(heading, fieldsContainer);
        variantsContainer.appendChild(variantWrapper);
    }

    function updateVariantHeadings() {
        if (!variantsContainer) {
            return;
        }

        const variantItems = variantsContainer.querySelectorAll(
            ".variant-item"
        );

        variantItems.forEach((variantItem, index) => {
            const heading = variantItem.querySelector("h6");

            if (heading) {
                heading.textContent = `Variant ${index + 1}`;
            }
        });
    }

    function renderVariants(variants) {
        if (!variantsContainer) {
            return;
        }

        variantsContainer.replaceChildren();
        variantCounter = 0;

        if (!Array.isArray(variants) || variants.length === 0) {
            addVariant();
            return;
        }

        variants.forEach((variant) => {
            addVariant(variant);
        });
    }

    function collectVariants() {
        if (!variantsContainer) {
            throw new Error("The variants container was not found.");
        }

        const variantItems = variantsContainer.querySelectorAll(
            ".variant-item"
        );

        if (variantItems.length === 0) {
            throw new Error("Add at least one product variant.");
        }

        const variants = [];

        variantItems.forEach((variantItem, index) => {
            const getValue = (name) => {
                const input = variantItem.querySelector(
                    `[name="${name}"]`
                );

                return input ? input.value.trim() : "";
            };

            const variantSku = getValue("variantSku");
            const priceValue = getValue("price");
            const stockValue = getValue("stock");

            if (!variantSku) {
                throw new Error(
                    `Variant ${index + 1}: SKU is required.`
                );
            }

            if (
                priceValue === "" ||
                !Number.isFinite(Number(priceValue)) ||
                Number(priceValue) < 0
            ) {
                throw new Error(
                    `Variant ${index + 1}: Enter a valid price.`
                );
            }

            if (
                stockValue === "" ||
                !Number.isInteger(Number(stockValue)) ||
                Number(stockValue) < 0
            ) {
                throw new Error(
                    `Variant ${index + 1}: Enter a valid stock quantity.`
                );
            }

            variants.push({
                variantSku,
                weight: getValue("weight"),
                size: getValue("size"),
                grade: getValue("grade"),
                color: getValue("color"),
                type: getValue("type"),
                price: Number(priceValue),
                stock: Number(stockValue)
            });
        });

        const skuValues = variants.map((variant) =>
    variant.variantSku.toLowerCase()
);

if (new Set(skuValues).size !== skuValues.length) {
    throw new Error("Duplicate variant SKUs are not allowed.");
}

        return variants;
    }

    if (addVariantButton) {
        addVariantButton.addEventListener("click", () => {
            addVariant();
        });
    }

    function normalizeFeatures(features) {
    if (
        features === null ||
        features === undefined ||
        features === ""
    ) {
        return "";
    }

    let result = features;

    for (let i = 0; i < 10; i++) {
        if (typeof result === "string") {
            const trimmed = result.trim();

            if (!trimmed) {
                return "";
            }

            try {
                result = JSON.parse(trimmed);
                continue;
            } catch {
                break;
            }
        }

        if (Array.isArray(result)) {
            if (result.length === 0) {
                return "";
            }

            if (
                result.length === 1 &&
                typeof result[0] === "string"
            ) {
                result = result[0];
                continue;
            }

            return result
                .filter(feature =>
                    typeof feature === "string" ||
                    typeof feature === "number"
                )
                .map(feature => String(feature).trim())
                .filter(Boolean)
                .join("\n");
        }

        return "";
    }

    return "";
}

    // ============================================
    // LOAD PRODUCT
    // ============================================

    async function loadProduct() {
        clearMessage();

        // Keep the form hidden while its data is loading.
        editProductForm.classList.add("d-none");

        try {
            const productResult = await apiRequest(
                `/api/admin/products/${encodeURIComponent(productId)}`
            );

            const product = productResult.data;

            if (!product) {
                throw new Error("Product details were not returned.");
            }

            // Populate ordinary product fields.
            setFieldValue("name", product.name);
            setFieldValue("description", product.description);
            setFieldValue("features", normalizeFeatures(product.features));

            setFieldValue("isPopular", product.isPopular);
            setFieldValue("warranty", product.warranty);

            // Populate category, brand, and format dropdowns.
            await loadDropdowns(product);

            // Populate existing product images.
            existingImages = Array.isArray(product.images)
                ? [...product.images]
                : [];

            renderExistingImages();

            // Populate product variants.
            renderVariants(product.variants);

// Hide loading and error messages.
if (loadingElement) {
    loadingElement.classList.add("d-none");
}

if (loadErrorElement) {
    loadErrorElement.classList.add("d-none");
}

// Show the form after the product loads successfully.
editProductForm.classList.remove("d-none");

console.log("Product loaded successfully:", product);
} catch (error) {
    console.error("Failed to load product:", error);

    showLoadError(
        error.message || "Unable to load product details."
    );
}
    }

    // ============================================
    // UPDATE PRODUCT
    // ============================================

    editProductForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        clearMessage();

        if (!editProductForm.checkValidity()) {
            editProductForm.reportValidity();
            return;
        }

let variants;

try {
    variants = collectVariants();

    console.log("Variants collected for update:", variants);
} catch (error) {
    console.error("Variant validation failed:", error);

    showMessage(error.message, "danger");
    return;
}

        if (existingImages.length === 0 && selectedNewImages.length === 0) {
            showMessage(
                "Add at least one product image before updating.",
                "danger"
            );
            return;
        }

        const formData = new FormData();

        formData.append("name", getFieldValue("name"));
        formData.append(
            "description",
            getFieldValue("description")
        );
        formData.append(
            "categoryId",
            getFieldValue("categoryId")
        );

        const brandId = getFieldValue("brandId");
        const formatId = getFieldValue("formatId");

        if (brandId) {
            formData.append("brandId", brandId);
        }

        if (formatId) {
            formData.append("formatId", formatId);
        }

        const featuresValue = getFieldValue("features");

        const features = featuresValue
            ? featuresValue
                .split("\n")
                .map((feature) => feature.trim())
                .filter(Boolean)
            : [];

        formData.append("features", JSON.stringify(features));
        formData.append(
            "isPopular",
            String(getFieldValue("isPopular"))
        );
formData.append(
    "warranty",
    getFieldValue("warranty")
);
        variants.forEach((variant) => {
    formData.append("variantSku", variant.variantSku);
    formData.append("weight", variant.weight);
    formData.append("size", variant.size);
    formData.append(
        "grade",
        variant.grade === undefined || variant.grade === null
            ? ""
            : variant.grade
    );
    formData.append("color", variant.color);
    formData.append("type", variant.type);
    formData.append("price", String(variant.price));
    formData.append("stock", String(variant.stock));
});

        /*
         * Send the retained image names separately.
         * The backend must support existingImages for removals to persist.
         */
        formData.append(
            "existingImages",
            JSON.stringify(
                existingImages.map(getImageFilename).filter(Boolean)
            )
        );

        selectedNewImages.forEach((image) => {
            formData.append("images", image);
        });

        const originalButtonText = updateButton
            ? updateButton.textContent
            : "";

        try {
            if (updateButton) {
                updateButton.disabled = true;
                updateButton.textContent = "Updating...";
            }

            const result = await apiRequest(
                `/api/admin/products/${encodeURIComponent(productId)}`,
                {
                    method: "PUT",
                    body: formData
                }
            );

showMessage(
    result.message || "Product updated successfully.",
    "success"
);

console.log("Product update response:", result);

setTimeout(() => {
    window.location.href = "/admin/products";
}, 1500);
        } catch (error) {
            console.error("Failed to update product:", error);

            showMessage(
                error.message || "Unable to update the product.",
                "danger"
            );
        } finally {
            if (updateButton) {
                updateButton.disabled = false;
                updateButton.textContent = originalButtonText;
            }
        }
    });

    // ============================================
    // INITIALIZE
    // ============================================

    loadProduct();
});