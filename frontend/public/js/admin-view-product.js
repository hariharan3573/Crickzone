document.addEventListener("DOMContentLoaded", () => {
    "use strict";

    // ============================================
    // DOM ELEMENTS
    // ============================================

    const loadingElement = document.getElementById("productLoading");
    const errorElement = document.getElementById("productError");
    const detailsElement = document.getElementById("productDetails");

    const productName = document.getElementById("productName");
    const productDescription = document.getElementById("productDescription");
    const productCategory = document.getElementById("productCategory");
    const productBrand = document.getElementById("productBrand");
    const productFormat = document.getElementById("productFormat");
    const productFeatures = document.getElementById("productFeatures");
    const productWarranty = document.getElementById("productWarranty");
    const productPopular = document.getElementById("productPopular");
    const productListingStatus = document.getElementById(
        "productListingStatus"
    );
    const productImages = document.getElementById("productImages");
    const productVariants = document.getElementById("productVariants");
    const productCreatedAt = document.getElementById("productCreatedAt");
    const productUpdatedAt = document.getElementById("productUpdatedAt");

    // ============================================
    // GENERAL HELPERS
    // ============================================

    function displayValue(value) {
        if (
            value === null ||
            value === undefined ||
            value === ""
        ) {
            return "Not available";
        }

        return String(value);
    }

    function getReferenceId(value) {
        if (value && typeof value === "object") {
            return value._id || value.id || "";
        }

        return value || "";
    }

    function formatDate(value) {
        if (!value) {
            return "Not available";
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Not available";
        }

        return date.toLocaleString("en-IN");
    }

    function formatPrice(value) {
        if (
            value === null ||
            value === undefined ||
            value === ""
        ) {
            return "Not available";
        }

        const price = Number(value);

        if (!Number.isFinite(price)) {
            return "Not available";
        }

        return price.toLocaleString("en-IN", {
            style: "currency",
            currency: "INR"
        });
    }

    function showError(message) {
        if (loadingElement) {
            loadingElement.classList.add("d-none");
        }

        if (detailsElement) {
            detailsElement.classList.add("d-none");
        }

        if (errorElement) {
            errorElement.textContent = message;
            errorElement.classList.remove("d-none");
        } else {
            console.error(message);
        }
    }

    // ============================================
    // API REQUEST
    // ============================================

    async function apiRequest(url) {
        const response = await fetch(url, {
            method: "GET",
            headers: {
                Accept: "application/json"
            },
            credentials: "same-origin"
        });

        const result = await response.json().catch(() => null);

        if (response.status === 401 || response.status === 403) {
            throw new Error(
                "You are not authorized to view this information. Your admin session may have expired."
            );
        }

        if (!response.ok || !result || result.success !== true) {
            throw new Error(
                result?.message || "The request could not be completed."
            );
        }

        return result;
    }

    // ============================================
    // CATEGORY, BRAND AND FORMAT NAMES
    // ============================================

    
async function fetchReferenceName(endpoint, collectionKey, id) {
    if (!id) {
        return "Not available";
    }

    if (typeof id === "object") {
        if (id.name) {
            return String(id.name);
        }

        id = getReferenceId(id);
    }

    if (!id) {
        return "Not available";
    }

    try {
        let page = 1;
        let totalPages = 1;

        while (page <= totalPages) {
            const url = new URL(endpoint, window.location.origin);

            url.searchParams.set("page", page);
            url.searchParams.set("limit", "20");

            const result = await apiRequest(url.toString());

            const items = result[collectionKey];

            if (!Array.isArray(items)) {
                throw new Error(
                    `Expected "${collectionKey}" array from ${endpoint}`
                );
            }

            const matchingItem = items.find(
                item => String(item._id) === String(id)
            );

            if (matchingItem) {
                return matchingItem.name
                    ? String(matchingItem.name)
                    : "Not available";
            }

            totalPages = result.pagination?.totalPages || 1;
            page++;
        }

        return "Not available";

    } catch (error) {
        console.error(
            `Unable to resolve reference name from ${endpoint}:`,
            error
        );

        return "Not available";
    }
}


    async function populateReferenceNames(product) {
        const categoryId = getReferenceId(product.categoryId);
        const brandId = getReferenceId(product.brandId);
        const formatId = getReferenceId(product.formatId);

        const [categoryName, brandName, formatName] =
            await Promise.all([
fetchReferenceName(
    "/api/admin/categories",
    "categories",
    categoryId
),
fetchReferenceName(
    "/api/admin/brands",
    "brand",
    brandId
),
fetchReferenceName(
    "/api/admin/formats",
    "format",
    formatId
)
            ]);

        productCategory.textContent = categoryName;
        productBrand.textContent = brandName;
        productFormat.textContent = formatName;
    }

    // ============================================
    // FEATURES
    // ============================================

function normalizeFeatures(features) {
    if (
        features === null ||
        features === undefined ||
        features === ""
    ) {
        return "Not available";
    }

    let result = features;

    // Decode nested JSON strings and arrays.
    for (let i = 0; i < 10; i++) {
        if (typeof result === "string") {
            const trimmed = result.trim();

            if (!trimmed) {
                return "Not available";
            }

            try {
                result = JSON.parse(trimmed);
                continue;
            } catch {
                // Ordinary text, not JSON.
                break;
            }
        }

        if (Array.isArray(result)) {
            // Empty array means there are no features.
            if (result.length === 0) {
                return "Not available";
            }

            // Continue decoding if the array contains encoded JSON.
            if (
                result.length === 1 &&
                typeof result[0] === "string"
            ) {
                result = result[0];
                continue;
            }

            // Actual feature array.
            const cleanedFeatures = result
                .filter(feature =>
                    typeof feature === "string" ||
                    typeof feature === "number"
                )
                .map(feature => String(feature).trim())
                .filter(Boolean);

            return cleanedFeatures.length
                ? cleanedFeatures.join(", ")
                : "Not available";
        }

        // Unexpected values are not valid feature data.
        return "Not available";
    }

    // Do not display leftover JSON-encoded values.
    return "Not available";
}

    // ============================================
    // PRODUCT IMAGES
    // ============================================

    function getImageFilename(image) {
        if (typeof image === "string") {
            return image.trim();
        }

        if (image && typeof image === "object") {
            return (
                image.filename ||
                image.name ||
                image.url ||
                image.path ||
                ""
            );
        }

        return "";
    }

    function getImageURL(image) {
        const imageName = getImageFilename(image);

        if (!imageName) {
            return "";
        }

        // Keep absolute URLs and existing absolute paths.
        if (
            imageName.startsWith("https://") ||
            imageName.startsWith("http://") ||
            imageName.startsWith("/")
        ) {
            return imageName;
        }

        // Matches the upload path used by admin-edit-product.js.
        return `/uploads/adminProducts/${encodeURIComponent(imageName)}`;
    }

    function renderImages(images) {
        if (!productImages) {
            return;
        }

        productImages.replaceChildren();

        if (!Array.isArray(images) || images.length === 0) {
            const message = document.createElement("p");

            message.textContent = "No product images available.";
            productImages.appendChild(message);

            return;
        }

        let renderedImageCount = 0;

        images.forEach((image) => {
            const imageURL = getImageURL(image);

            if (!imageURL) {
                return;
            }

            const wrapper = document.createElement("div");

            wrapper.className = "d-inline-block m-2";

            const imageElement = document.createElement("img");

            imageElement.src = imageURL;
            imageElement.alt = "Product image";
            imageElement.className = "img-thumbnail";
            imageElement.style.width = "150px";
            imageElement.style.height = "150px";
            imageElement.style.objectFit = "contain";

            imageElement.addEventListener("error", () => {
                console.error(
                    "Failed to load product image:",
                    imageURL
                );

                imageElement.alt = "Product image unavailable";
                imageElement.style.display = "none";

                const errorMessage = document.createElement("p");

                errorMessage.className = "text-danger small";
                errorMessage.textContent = "Image could not be loaded.";

                if (!wrapper.querySelector(".image-error")) {
                    errorMessage.classList.add("image-error");
                    wrapper.appendChild(errorMessage);
                }
            });

            wrapper.appendChild(imageElement);
            productImages.appendChild(wrapper);

            renderedImageCount += 1;
        });

        if (renderedImageCount === 0) {
            const message = document.createElement("p");

            message.textContent = "No valid product images available.";
            productImages.appendChild(message);
        }
    }

    // ============================================
    // PRODUCT VARIANTS
    // ============================================

    function renderVariants(variants) {
        if (!productVariants) {
            return;
        }

        productVariants.replaceChildren();

        if (!Array.isArray(variants) || variants.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 8;
            cell.textContent = "No variants available.";

            row.appendChild(cell);
            productVariants.appendChild(row);

            return;
        }

        variants.forEach((variant) => {
            const row = document.createElement("tr");

            const values = [
                variant.variantSku,
                variant.weight,
                variant.size,
                variant.grade,
                variant.color,
                variant.type,
                formatPrice(variant.price),
                variant.stock
            ];

            values.forEach((value) => {
                const cell = document.createElement("td");

                cell.textContent = displayValue(value);
                row.appendChild(cell);
            });

            productVariants.appendChild(row);
        });
    }

    // ============================================
    // RENDER PRODUCT
    // ============================================

    async function renderProduct(product) {
        if (
            !product ||
            typeof product !== "object"
        ) {
            throw new Error("The server returned invalid product details.");
        }

        if (productName) {
            productName.textContent = displayValue(product.name);
        }

        if (productDescription) {
            productDescription.textContent = displayValue(
                product.description
            );
        }

if (productFeatures) {
    

    const normalizedFeatures = normalizeFeatures(product.features);

    

    productFeatures.textContent = normalizedFeatures;
}

        if (productWarranty) {
            // Preserve the existing database field name.
            productWarranty.textContent = displayValue(
                product.warranty
            );
        }

        if (productPopular) {
            productPopular.textContent = product.isPopular
                ? "Yes"
                : "No";
        }

        if (productListingStatus) {
            productListingStatus.textContent = product.isListed
                ? "Listed"
                : "Unlisted";
        }

        if (productCreatedAt) {
            productCreatedAt.textContent = formatDate(
                product.createdAt
            );
        }

        if (productUpdatedAt) {
            productUpdatedAt.textContent = formatDate(
                product.updatedAt
            );
        }

        renderImages(product.images);
        renderVariants(product.variants);

        // Resolve category, brand and format names.
        await populateReferenceNames(product);

        if (loadingElement) {
            loadingElement.classList.add("d-none");
        }

        if (errorElement) {
            errorElement.classList.add("d-none");
        }

        if (detailsElement) {
            detailsElement.classList.remove("d-none");
        }
    }

    // ============================================
    // FETCH PRODUCT
    // ============================================

    async function fetchProduct() {
        const pathParts = window.location.pathname
            .split("/")
            .filter(Boolean);

        const productId = pathParts[pathParts.length - 1];

        if (!productId || productId === "view") {
            showError("A valid product ID was not found in the URL.");
            return;
        }

        try {
            const result = await apiRequest(
                `/api/admin/products/${encodeURIComponent(productId)}`
            );

            if (
                !result.data ||
                typeof result.data !== "object"
            ) {
                showError(
                    "The server returned an invalid product response."
                );

                return;
            }

            await renderProduct(result.data);
        } catch (error) {
            console.error("Error loading product:", error);

            showError(
                error.message ||
                "Unable to load product details. Please try again."
            );
        }
    }

    fetchProduct();
});