
const pageMessage = document.getElementById("pageMessage");
const productContent = document.getElementById("productContent");
const productError = document.getElementById("productError");
const cartMessage = document.getElementById("cartMessage");
const addToCartBtn = document.getElementById("addToCartBtn");
const wishlistBtn = document.getElementById("wishlistBtn");

const mainImage = document.getElementById("mainImage");
const thumbs = document.getElementById("thumbs");

const typeOptions = document.getElementById("typeOptions");
const weightOptions = document.getElementById("weightOptions");

const couponBox = document.getElementById("couponBox");
const couponList = document.getElementById("couponList");



let currentProduct = null;
let selectedVariant = null;
let selectedType = null;
let selectedWeight = null;
let quantity = 1;
let wishlistItems = new Set();
let wishlistLoaded = false;
let selectedRating = 0;
let ratingMessageTimeout = null;
let hasSubmittedRating = false;

const productId = window.location.pathname.split("/").pop();

const requestedVariantSku =
    new URLSearchParams(window.location.search).get("variantSku");

document.addEventListener("DOMContentLoaded", () => {
    loadProduct();
    refreshCartCount();
    loadActiveCoupons();
});

async function loadProduct() {
    try {
        if (!productId) {
            throw new Error("Product ID is missing.");
        }

        const response = await fetch(`/api/products/${encodeURIComponent(productId)}`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load product.");
        }

        currentProduct = data.product;

        if (!currentProduct) {
            throw new Error("Product details not found.");
        }

        renderProduct(currentProduct);
        loadWishlistState();

        productContent.hidden = false;
        pageMessage.hidden = true;

loadRating();
loadUserRating();
loadRelatedProducts();
loadReviews(1);

    } catch (error) {
        pageMessage.textContent = error.message;
    }
}

// LOAD ACTIVE COUPONS

async function loadActiveCoupons() {

    try {

        const response = await fetch("/api/coupons/active");

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load coupons.");
        }

        if (!Array.isArray(data.coupons) || data.coupons.length === 0) {
            couponBox.hidden = true;
            return;
        }

        couponList.replaceChildren();

        data.coupons.forEach(coupon => {

            const li = document.createElement("li");

            const code = document.createElement("span");
            code.className = "coupon-code";
            code.textContent = coupon.coupon;

            const expiryDate = new Date(coupon.expiryDate);

            const expiryText = Number.isNaN(expiryDate.getTime())
                ? "Expiry date unavailable"
                : `Valid until ${expiryDate.toLocaleDateString("en-IN")}`;

const details = document.createTextNode(
    ` Use this coupon · ${expiryText}`
);

li.append(code, details);

            couponList.appendChild(li);

        });

        couponBox.hidden = false;

    } catch (error) {

        couponBox.hidden = true;

        console.error("Coupon loading error:", error);

    }
}


// --------------------------------------------------
// WISHLIST
// --------------------------------------------------

function getWishlistKey(productId, variantSku) {
    return `${productId}::${variantSku}`;
}

// LOAD WISHLIST

async function loadWishlistState() {
    wishlistItems.clear();

    try {
        const response = await fetch("/api/wishlist", {
            credentials: "same-origin"
        });

        if (![401, 403, 404].includes(response.status)) {
            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Unable to load wishlist."
                );
            }

            const items = Array.isArray(result.items)
                ? result.items
                : Array.isArray(result.items?.items)
                    ? result.items.items
                    : [];

            items.forEach(item => {
                const productId =
                    typeof item.productId === "object"
                        ? item.productId?._id
                        : item.productId;

                if (productId && item.variantSku) {
                    wishlistItems.add(
                        getWishlistKey(productId, item.variantSku)
                    );
                }
            });
        }

    } catch (error) {
        console.error("Wishlist loading error:", error);

    } finally {
        wishlistLoaded = true;
        updateWishlistButton();
    }
}

// UPDATE HEART BUTTON

function updateWishlistButton() {
    const isValid = Boolean(
        currentProduct?._id &&
        selectedVariant?.variantSku
    );

    wishlistBtn.disabled = !isValid || !wishlistLoaded;

    const key = isValid
        ? getWishlistKey(
            currentProduct._id,
            selectedVariant.variantSku
        )
        : "";

    const isSaved = isValid && wishlistItems.has(key);

    wishlistBtn.innerHTML = isSaved
        ? '<i class="bi bi-heart-fill"></i>'
        : '<i class="bi bi-heart"></i>';

    wishlistBtn.classList.toggle("active", isSaved);

    wishlistBtn.setAttribute(
        "aria-label",
        isSaved ? "Remove from wishlist" : "Add to wishlist"
    );

    wishlistBtn.setAttribute("aria-pressed", String(isSaved));
}

// ADD OR REMOVE WISHLIST ITEM

async function toggleWishlist() {
    if (!currentProduct || !selectedVariant?.variantSku) {
        return;
    }

    const productId = currentProduct._id;
    const variantSku = selectedVariant.variantSku;

    const key = getWishlistKey(productId, variantSku);
    const alreadySaved = wishlistItems.has(key);

// Confirmation before removing
if (alreadySaved) {
    const confirmation = await showConfirm({
        title: "Remove from Wishlist",
        message: "Are you sure you want to remove this product from your wishlist?",
        confirmText: "Remove",
        cancelText: "Cancel",
        confirmClass: "danger"
    });

    if (!confirmation) {
        return;
    }
}

    try {
        wishlistBtn.disabled = true;

        const response = await fetch(
            alreadySaved
                ? `/api/wishlist/${encodeURIComponent(productId)}/${encodeURIComponent(variantSku)}`
                : "/api/wishlist/add",
            {
                method: alreadySaved ? "DELETE" : "POST",
                credentials: "same-origin",
                headers: alreadySaved
                    ? {}
                    : { "Content-Type": "application/json" },
                body: alreadySaved
                    ? undefined
                    : JSON.stringify({
                        productId,
                        variantSku
                    })
            }
        );

        const result = await response.json();

        if (response.status === 401 || response.status === 403) {
            throw new Error(
                "Please log in to manage your wishlist."
            );
        }

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Unable to update wishlist."
            );
        }

        if (alreadySaved) {
            wishlistItems.delete(key);
            cartMessage.textContent = "Product removed from wishlist.";
        } else {
            wishlistItems.add(key);
            cartMessage.textContent = "Product added to wishlist.";
        }

        cartMessage.hidden = false;

        updateWishlistButton();

    } catch (error) {
        cartMessage.textContent =
            error.message || "Something went wrong.";

        cartMessage.hidden = false;

    } finally {
        updateWishlistButton();
    }
}


function renderProduct(product) {
    document.title = `${product.name} | CRICKZONE`;

    document.getElementById("productName").textContent = product.name || "";
    document.getElementById("breadcrumbProduct").textContent = product.name || "";

    document.getElementById("brandName").textContent =
        product.brandId?.name || "";

    document.getElementById("formatBadge").textContent =
        product.formatId?.name || "";

    document.getElementById("categoryLink").textContent =
        product.categoryId?.name || "Shop";

    document.getElementById("productDescription").textContent =
        product.description || "No description available.";

    document.getElementById("warrantyText").textContent =
        product.warranty || "";

    renderFeatures(product.features || []);
    renderImages(product.images || []);
    renderVariants(product.variants || []);
}

function renderFeatures(features) {
    const list = document.getElementById("featuresList");
    list.replaceChildren();

    features.forEach(feature => {
        const li = document.createElement("li");
        const icon = document.createElement("i");

        icon.className = "bi bi-check-circle";
        li.append(icon, document.createTextNode(` ${feature}`));

        list.appendChild(li);
    });
}


function renderImages(images) {
    thumbs.replaceChildren();

    if (!images.length) {
        mainImage.removeAttribute("src");
        mainImage.alt = "No product image available";
        return;
    }

    images.forEach((filename, index) => {
        const imagePath = `/uploads/adminProducts/${encodeURIComponent(filename)}`;

        const button = document.createElement("button");
        button.type = "button";
        button.className = index === 0 ? "thumb active" : "thumb";

        const img = document.createElement("img");
        img.src = imagePath;
        img.alt = `${currentProduct.name} image ${index + 1}`;

        button.appendChild(img);

        button.addEventListener("click", () => {
            mainImage.src = imagePath;

            thumbs.querySelectorAll(".thumb").forEach(item => {
                item.classList.remove("active");
            });

            button.classList.add("active");
        });

        thumbs.appendChild(button);

        if (index === 0) {
            mainImage.src = imagePath;
            mainImage.alt = currentProduct.name;
        }
    });
}



function renderVariants(variants) {
    typeOptions.replaceChildren();
    weightOptions.replaceChildren();

    if (!variants.length) {
        selectedVariant = null;
        updateAddToCartButton();
        showProductError("No variants are available for this product.");
        return;
    }

    // Find the variant requested through the URL.
    const requestedVariant = requestedVariantSku
        ? variants.find(
            variant => variant.variantSku === requestedVariantSku
        )
        : null;

    // Use the requested variant, or fall back to the first variant.
    selectedVariant = requestedVariant || variants[0];

    selectedType = selectedVariant.type || null;
    selectedWeight = selectedVariant.weight || null;

    const types = [...new Set(
        variants.map(variant => variant.type).filter(Boolean)
    )];

    const weights = [...new Set(
        variants.map(variant => variant.weight).filter(Boolean)
    )];

    renderOptionButtons(typeOptions, types, "type");
    renderOptionButtons(weightOptions, weights, "weight");

    document.getElementById("typeGroup").hidden = types.length === 0;
    document.getElementById("weightGroup").hidden = weights.length === 0;

    updateSelectedVariant();
}


function renderOptionButtons(container, options, field) {
    options.forEach(option => {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "option-btn";
        button.textContent = option;
        button.dataset.value = option;

        button.addEventListener("click", () => {
            if (field === "type") {
                selectedType = option;

                const matchingVariant = currentProduct.variants.find(
                    variant => variant.type === selectedType &&
                        (!selectedWeight || variant.weight === selectedWeight)
                );

                if (!matchingVariant) {
                    const firstMatchingVariant = currentProduct.variants.find(
                        variant => variant.type === selectedType
                    );

                    selectedWeight = firstMatchingVariant?.weight || null;
                }
            } else {
                selectedWeight = option;

                const matchingVariant = currentProduct.variants.find(
                    variant => variant.weight === selectedWeight &&
                        (!selectedType || variant.type === selectedType)
                );

                if (!matchingVariant) {
                    const firstMatchingVariant = currentProduct.variants.find(
                        variant => variant.weight === selectedWeight
                    );

                    selectedType = firstMatchingVariant?.type || null;
                }
            }

            updateSelectedVariant();
        });

        container.appendChild(button);
    });
}


function updateOptionButtons() {
    typeOptions.querySelectorAll(".option-btn").forEach(button => {
        const option = button.dataset.value;

        const isAvailable = currentProduct.variants.some(
            variant => variant.type === option
        );

        button.disabled = !isAvailable;
        button.classList.toggle("active", option === selectedType);
    });

    weightOptions.querySelectorAll(".option-btn").forEach(button => {
        const option = button.dataset.value;

        const isAvailable = currentProduct.variants.some(
            variant => variant.weight === option
        );

        button.disabled = !isAvailable;
        button.classList.toggle("active", option === selectedWeight);
    });
}


function updateSelectedVariant() {
    const variants = currentProduct.variants || [];

    const previousSku = selectedVariant?.variantSku;

    selectedVariant = variants.find(variant =>
        (!selectedType || variant.type === selectedType) &&
        (!selectedWeight || variant.weight === selectedWeight)
    ) || null;

    if (!selectedVariant) {
        showProductError("This variant combination is not available.");

        updateOptionButtons();

        quantity = 1;
        updateQuantityControls();
        updateAddToCartButton();
        updateWishlistButton();

        return;
    }

    // Reset quantity only when the actual variant changes.
    if (previousSku !== selectedVariant.variantSku) {
        quantity = 1;
    }

    productError.hidden = true;

// Display discounted price
document.getElementById("price").textContent =
    formatPrice(selectedVariant.discountedPrice);

// Display original price
document.getElementById("oldPrice").textContent =
    formatPrice(selectedVariant.price);

// Display discount percentage
document.getElementById("discountBadge").textContent =
    `${currentProduct.discountPercentage}% OFF`;

    const stock = Number(selectedVariant.stock) || 0;
    const stockBadge = document.getElementById("stockBadge");

    stockBadge.className = "stock-badge";
    stockBadge.replaceChildren();

    const icon = document.createElement("i");

    icon.className = stock > 0
        ? "bi bi-check-circle-fill"
        : "bi bi-x-circle-fill";

    stockBadge.appendChild(icon);

stockBadge.appendChild(
    document.createTextNode(
        stock > 0
            ? ` ${stock} ${stock === 1 ? "item" : "items"} available`
            : " Out of Stock"
    )
);

    stockBadge.classList.add(
        stock > 0 ? "in-stock" : "out-of-stock"
    );

    document.getElementById("stockNote").hidden = true;

    document.getElementById("gradeText").textContent =
        selectedVariant.grade !== undefined &&
        selectedVariant.grade !== null
            ? `GRADE ${selectedVariant.grade}`
            : "";

    updateOptionButtons();
    updateQuantityControls();
    updateAddToCartButton();
    updateWishlistButton();
}

function updateQuantityControls() {
    document.getElementById("qtyValue").textContent = quantity;

    const stock = Number(selectedVariant?.stock) || 0;

    document.getElementById("qtyMinus").disabled = quantity <= 1;
    document.getElementById("qtyPlus").disabled = quantity >= stock;
}

function updateAddToCartButton() {
    const stock = Number(selectedVariant?.stock);

    const isValid =
        selectedVariant !== null &&
        Boolean(selectedVariant?.variantSku) &&
        Number.isInteger(quantity) &&
        quantity >= 1 &&
        Number.isFinite(stock) &&
        quantity <= stock;

    addToCartBtn.disabled = !isValid;
}

function formatPrice(price) {
    if (price === undefined || price === null) return "";

    return Number(price).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    });
}

async function refreshCartCount() {

    const countElements = document.querySelectorAll(".cart-count");

    try {

        const response = await fetch("/api/cart", {
            credentials: "same-origin"
        });

        if (response.status === 401 ||
            response.status === 403 ||
            response.status === 404) {

            countElements.forEach(element => {
                element.textContent = "0";
                element.hidden = false;
            });

            return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error("Unable to load cart count.");
        }

        const count = (result.items || []).reduce(
            (total, item) => total + Number(item.quantity || 0),
            0
        );

        countElements.forEach(element => {
            element.textContent = count;
            element.hidden = false;
        });

    } catch (error) {
        console.error("Cart count error:", error);
    }
}

async function loadRating() {
    try {
        const response = await fetch(`/api/products/${encodeURIComponent(productId)}/rating`);
        const data = await response.json();

        if (!response.ok || !data.success) return;

        const average = Number(data.averageRating) || 0;
        const count = Number(data.ratingCount) || 0;

        document.getElementById("reviewScore").textContent = average.toFixed(1);
        document.getElementById("reviewCount").textContent =
count === 0
    ? "No reviews yet"
    : `Based on ${count} ${count === 1 ? "review" : "reviews"}`;

        const stars = createStars(average);
        document.getElementById("ratingStars").replaceChildren(
            ...stars.map(star => star.cloneNode(true))
        );
        document.getElementById("reviewStars").replaceChildren(...stars);

        document.getElementById("ratingText").textContent =
            `${average.toFixed(1)} (${count} reviews)`;

    } catch (error) {
        console.error("Rating loading failed:", error);
    }
}

async function loadReviews(page = 1) {
    const reviewList = document.getElementById("reviewList");

    try {
reviewList.replaceChildren();

const loadingMessage = document.createElement("p");
loadingMessage.textContent = "Loading reviews...";
reviewList.appendChild(loadingMessage);

        const response = await fetch(
            `/api/products/${productId}/reviews?page=${page}&limit=3`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load reviews");
        }

renderReviews(data.reviews);
renderReviewPagination(data.pagination);

    } catch (error) {
        console.error("Load reviews error:", error);
reviewList.replaceChildren();

const errorMessage = document.createElement("p");
errorMessage.textContent = "Unable to load customer reviews.";
reviewList.appendChild(errorMessage);
    }
}

function renderReviews(reviews) {
    const reviewList = document.getElementById("reviewList");

    reviewList.replaceChildren();

    if (!reviews || reviews.length === 0) {
        const message = document.createElement("p");
        message.textContent = "No customer feedback yet.";
        reviewList.appendChild(message);
        return;
    }

    reviews.forEach(item => {
        const card = document.createElement("article");
        card.className = "review-card";

        const head = document.createElement("div");
        head.className = "review-head";

        const customerName = item.userId?.name || "Customer";
        const profileImage = item.userId?.profileImage;

        if (profileImage) {
            const image = document.createElement("img");
            image.src = profileImage;
            image.alt = customerName;
            image.className = "review-avatar";
            head.appendChild(image);
        } else {
            const avatar = document.createElement("div");
            avatar.className = "review-avatar";
            avatar.textContent = customerName.charAt(0).toUpperCase();
            head.appendChild(avatar);
        }

        const name = document.createElement("strong");
        name.textContent = customerName;

        const date = document.createElement("span");
        date.className = "review-date";
        date.textContent = new Date(item.createdAt).toLocaleDateString("en-IN");

        head.append(name, date);

        const stars = document.createElement("div");
        stars.className = "review-stars";
        stars.textContent = "★".repeat(item.rating) + "☆".repeat(5 - item.rating);

        card.append(head, stars);

        const reviewText = document.createElement("p");

        if (item.review) {
            reviewText.textContent = item.review;
        } else {
            reviewText.className = "rating-only-label";
            reviewText.textContent = "Star rating only";
        }

        card.appendChild(reviewText);
        reviewList.appendChild(card);
    });
}



function renderReviewPagination(pagination) {
    const container = document.getElementById("reviewPagination");
    container.replaceChildren();

    if (!pagination) return;

    const totalReviews = Number(pagination.totalReviewsRating) || 0;
    const itemsPerPage = Number(pagination.itemsPerPage) || 3;

    // Always display at least one page.
    const totalPages = Math.max(
        1,
        Number(pagination.totalPages) || 0
    );

    const currentPage = Math.min(
        Math.max(1, Number(pagination.currentPage) || 1),
        totalPages
    );

    const startIndex = (currentPage - 1) * itemsPerPage;

    const displayedCount = Math.min(
        itemsPerPage,
        Math.max(0, totalReviews - startIndex)
    );

    // Review count summary.
    const summary = document.createElement("span");
    summary.className = "pagination-summary";
    summary.textContent =
        `Showing ${displayedCount} of ${totalReviews} reviews`;

    // Pagination buttons.
    const nav = document.createElement("div");
    nav.className = "pagination-buttons";

    // Previous button.
    const previousButton = document.createElement("button");
    previousButton.type = "button";
    previousButton.textContent = "Prev";
    previousButton.disabled = currentPage === 1;

    previousButton.addEventListener("click", () => {
        if (currentPage > 1) {
            loadReviews(currentPage - 1);
        }
    });

    nav.appendChild(previousButton);

    // Numbered pages.
    for (let page = 1; page <= totalPages; page++) {
        const pageButton = document.createElement("button");

        pageButton.type = "button";
        pageButton.textContent = page;
        pageButton.className =
            page === currentPage ? "active" : "";

        if (page === currentPage) {
            pageButton.setAttribute("aria-current", "page");
        }

        pageButton.addEventListener("click", () => {
            if (page !== currentPage) {
                loadReviews(page);
            }
        });

        nav.appendChild(pageButton);
    }

    // Next button.
    const nextButton = document.createElement("button");
    nextButton.type = "button";
    nextButton.textContent = "Next";
    nextButton.disabled = currentPage === totalPages;

    nextButton.addEventListener("click", () => {
        if (currentPage < totalPages) {
            loadReviews(currentPage + 1);
        }
    });

    nav.appendChild(nextButton);

    container.append(summary, nav);
}





async function loadUserRating() {
    const ratingForm = document.getElementById("ratingForm");
    const loginPrompt = document.getElementById("ratingLoginPrompt");
    const yourFeedback = document.getElementById("yourFeedback");
    const ratingMessage = document.getElementById("ratingMessage");

    try {
        const response = await fetch(
            `/api/products/${encodeURIComponent(productId)}/my-rating`,
            {
                credentials: "same-origin"
            }
        );

        if (response.status === 401) {
            ratingForm.hidden = true;
            yourFeedback.hidden = true;
            loginPrompt.hidden = false;
            return;
        }

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load your feedback.");
        }

        loginPrompt.hidden = true;
        ratingMessage.hidden = true;

        if (data.userRating) {
            hasSubmittedRating = true;

            renderYourFeedback(data.userRating);

            yourFeedback.hidden = false;
            ratingForm.hidden = true;

        } else {
            hasSubmittedRating = false;

            yourFeedback.hidden = true;
            ratingForm.hidden = false;

            selectedRating = 0;

            document.getElementById("ratingStatus").textContent =
                "You haven't rated this product yet.";

            document.getElementById("ratingStatus").className =
                "feedback-not-submitted";

            document.getElementById("ratingStatus").hidden = false;

            document.getElementById("submitRatingBtn").textContent =
                "Submit Rating";

            document.getElementById("submitRatingBtn").disabled = true;

            document.getElementById("reviewInput").value = "";

            document.querySelectorAll(".rating-star").forEach(button => {
                button.textContent = "☆";
                button.classList.remove("active");
                button.setAttribute("aria-pressed", "false");
            });
        }

    } catch (error) {
        console.error("User feedback loading failed:", error);

        ratingForm.hidden = true;
        yourFeedback.hidden = true;

        ratingMessage.textContent =
            "Unable to load your feedback. Please refresh the page.";

        ratingMessage.hidden = false;
    }
}


// Display the current user's saved feedback.
function renderYourFeedback(feedback) {
    const stars = document.getElementById("yourFeedbackStars");
    const review = document.getElementById("yourFeedbackReview");

    stars.textContent =
        "★".repeat(feedback.rating) +
        "☆".repeat(5 - feedback.rating);

    if (feedback.review) {
        review.textContent = feedback.review;
        review.className = "your-feedback-review";
    } else {
        review.textContent =
            "You submitted a star rating without a written review.";

        review.className = "your-feedback-review rating-only-label";
    }
}


const editFeedbackBtn = document.getElementById("editFeedbackBtn");
const cancelFeedbackEditBtn = document.getElementById("cancelFeedbackEditBtn");

editFeedbackBtn.addEventListener("click", () => {
    const yourFeedback = document.getElementById("yourFeedback");
    const ratingForm = document.getElementById("ratingForm");

    yourFeedback.hidden = true;
    ratingForm.hidden = false;

    cancelFeedbackEditBtn.hidden = false;

    document.getElementById("ratingStatus").textContent =
        "You have already submitted feedback. You can update it.";

    document.getElementById("ratingStatus").className =
        "feedback-submitted";

    document.getElementById("ratingStatus").hidden = false;

    document.getElementById("submitRatingBtn").textContent =
        "Update Feedback";
});

cancelFeedbackEditBtn.addEventListener("click", () => {
    document.getElementById("ratingForm").hidden = true;
    document.getElementById("yourFeedback").hidden = false;

    cancelFeedbackEditBtn.hidden = true;
});



function selectRating(rating) {
    selectedRating = rating;

    const stars = document.querySelectorAll(".rating-star");

    stars.forEach(button => {
        const value = Number(button.dataset.rating);

        button.textContent = value <= rating ? "★" : "☆";
        button.classList.toggle("active", value <= rating);
        button.setAttribute("aria-pressed", value <= rating);
    });

    document.getElementById("submitRatingBtn").disabled = false;
}

document.querySelectorAll(".rating-star").forEach(button => {
    button.addEventListener("click", () => {
        const rating = Number(button.dataset.rating);
        selectRating(rating);
    });
});

async function submitRating() {
    const submitButton = document.getElementById("submitRatingBtn");
    const ratingMessage = document.getElementById("ratingMessage");

    if (selectedRating < 1 || selectedRating > 5) {
        return;
    }

    try {
        submitButton.disabled = true;
        submitButton.textContent = "Submitting...";

        const response = await fetch(
            `/api/products/${encodeURIComponent(productId)}/rating`,
            {
                method: "PUT",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
body: JSON.stringify({
    rating: selectedRating,
    ...(document.getElementById("reviewInput").value.trim() && {
        review: document.getElementById("reviewInput").value.trim()
    })
})
            }
        );

        const data = await response.json();

        if (response.status === 401) {
            throw new Error("Please log in to submit a rating.");
        }


// Mark that the user has submitted feedback.
hasSubmittedRating = true;

// Display success message.
ratingMessage.textContent = "Feedback saved successfully.";
ratingMessage.hidden = false;

// Reset previous success-message timer.
if (ratingMessageTimeout) {
    clearTimeout(ratingMessageTimeout);
}

ratingMessageTimeout = setTimeout(() => {
    ratingMessage.hidden = true;
    ratingMessage.textContent = "";
    ratingMessageTimeout = null;
}, 3000);

// Refresh the personal feedback card.
renderYourFeedback({
    rating: data.rating,
    review: data.review || ""
});

// Close the editing form.
document.getElementById("ratingForm").hidden = true;
document.getElementById("yourFeedback").hidden = false;

document.getElementById("cancelFeedbackEditBtn").hidden = true;

// Refresh average rating and public feedback.
await loadRating();
await loadReviews(1);


// Show success message
ratingMessage.textContent = "Feedback saved successfully.";
ratingMessage.hidden = false;

if (ratingMessageTimeout) {
    clearTimeout(ratingMessageTimeout);
}

ratingMessageTimeout = setTimeout(() => {
    ratingMessage.hidden = true;
    ratingMessage.textContent = "";
    ratingMessageTimeout = null;
}, 3000);

// Clear only the written review
document.getElementById("reviewInput").value = "";

// Keep the selected rating visible
// selectedRating remains unchanged

// Update feedback status
const ratingStatus = document.getElementById("ratingStatus");
hasSubmittedRating = true;

ratingStatus.textContent =
    "You have already submitted feedback. You can update it.";

ratingStatus.className = "feedback-submitted";
ratingStatus.hidden = false;

// Change button label
submitButton.textContent = "Update Feedback";

// Refresh product rating and customer feedback
await loadRating();
await loadReviews(1);

    } catch (error) {
        ratingMessage.textContent = error.message;
        ratingMessage.hidden = false;

    }finally {
    submitButton.textContent = hasSubmittedRating
        ? "Update Feedback"
        : "Submit Rating";

    submitButton.disabled = selectedRating === 0;
}
}

document.getElementById("submitRatingBtn")
    .addEventListener("click", submitRating);

function createStars(rating) {
    const stars = [];

    for (let i = 1; i <= 5; i++) {
        const icon = document.createElement("i");

        if (rating >= i) {
            icon.className = "bi bi-star-fill";
        } else if (rating >= i - 0.5) {
            icon.className = "bi bi-star-half";
        } else {
            icon.className = "bi bi-star";
        }

        stars.push(icon);
    }

    return stars;
}

async function loadRelatedProducts() {
    try {
        const response = await fetch(
            `/api/products/${encodeURIComponent(productId)}/related`
        );

        const data = await response.json();

        if (!response.ok || !data.success) return;

        renderRelatedProducts(data.relatedProducts || []);

    } catch (error) {
        console.error("Related products loading failed:", error);
    }
}

function renderRelatedProducts(products) {
    const grid = document.getElementById("relatedGrid");
    grid.replaceChildren();

    products.forEach(product => {
        const card = document.createElement("a");
        card.href = `/product/${product._id}`;
        card.className = "related-card";

        const imageBox = document.createElement("div");
        imageBox.className = "related-img";

const imageFilename = product.images?.[0];

if (imageFilename) {
    const img = document.createElement("img");

    img.src = `/uploads/adminProducts/${encodeURIComponent(imageFilename)}`;
    img.alt = product.name || "Product";
    img.loading = "lazy";

    imageBox.appendChild(img);
}

        const name = document.createElement("h3");
        name.textContent = product.name || "";

        const price = document.createElement("p");
        price.className = "related-price";

        const variantPrices = (product.variants || [])
            .map(variant => Number(variant.price))
            .filter(Number.isFinite);

        if (variantPrices.length) {
            price.textContent = formatPrice(Math.min(...variantPrices));
        }

        card.append(imageBox, name, price);
        grid.appendChild(card);
    });
}

document.getElementById("qtyMinus").addEventListener("click", () => {
    if (quantity > 1) quantity--;

    updateQuantityControls();
    updateAddToCartButton();
});

document.getElementById("qtyPlus").addEventListener("click", () => {
    const stock = Number(selectedVariant?.stock) || 0;

    if (quantity < stock) quantity++;

    updateQuantityControls();
    updateAddToCartButton();
});

async function addToCart() {

    if (!currentProduct || !selectedVariant) {
        showProductError("Please select a valid product variant.");
        return;
    }

    const stock = Number(selectedVariant.stock) || 0;

    if (quantity < 1 || quantity > stock) {
        showProductError("Please select a valid quantity.");
        return;
    }

    try {

        cartMessage.hidden = true;
        addToCartBtn.disabled = true;
        addToCartBtn.textContent = "ADDING...";

        const response = await fetch("/api/cart/add", {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                productId: currentProduct._id,
                variantSku: selectedVariant.variantSku,
                quantity: quantity
            })
        });

        const result = await response.json();

        if (response.status === 401) {
            throw new Error("Please log in to add products to your cart.");
        }

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to add product to cart.");
        }

        cartMessage.textContent = "Product added to your cart successfully.";
        cartMessage.hidden = false;

        await refreshCartCount();

        productError.hidden = true;

    } catch (error) {

        cartMessage.textContent = error.message || "Something went wrong.";
        cartMessage.hidden = false;

    }finally {
    addToCartBtn.innerHTML = 'ADD TO CART <i class="bi bi-bag"></i>';

    updateAddToCartButton();
}
}

addToCartBtn.addEventListener("click", addToCart);
wishlistBtn.addEventListener("click", toggleWishlist);

function showProductError(message) {
    productError.textContent = message;
    productError.hidden = false;
}
