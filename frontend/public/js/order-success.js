document.addEventListener("DOMContentLoaded", () => {

    async function loadCartCount() {
    try {
        const response = await fetch("/api/cart", {
            method: "GET",
            credentials: "same-origin"
        });

        if (!response.ok) {
            return;
        }

        const result = await response.json();

        if (!result.success) {
            return;
        }

        const count = (result.items || []).reduce(
            (total, item) => total + Number(item.quantity || 0),
            0
        );

        document.querySelectorAll(".success-cart-count").forEach(element => {
            element.textContent = count;
        });

    } catch (error) {
        console.error("Unable to load cart count:", error);
    }
}

loadCartCount();
    const message = document.getElementById("successPageMessage");
    const layout = document.getElementById("successOrderLayout");

    let order;

    try {
        order = JSON.parse(
            sessionStorage.getItem("crickzoneLastOrder") || "null"
        );
    } catch (error) {
        order = null;
    }

    if (!order || !order.orderId || !Array.isArray(order.items)) {
        message.textContent =
            "Order details are not available in this tab. " +
            "You can continue shopping or check your orders from your account.";

        return;
    }

    const formatPrice = amount => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0
        }).format(Number(amount) || 0);
    };

    const setText = (id, value) => {
        document.getElementById(id).textContent = value ?? "—";
    };

    setText("successOrderId", `#${order.orderId}`);
const paymentMethodLabels = {
    COD: "Cash on Delivery",
    Razorpay: "Razorpay"
};

setText(
    "successPaymentMethod",
    paymentMethodLabels[order.paymentMethod] || "—"
);
    setText("successOrderStatus", order.status || "Placed");
    setText("successPaymentStatus", order.paymentStatus || "Pending");

    setText("successItemsTotal", formatPrice(order.itemsTotal));
    setText("successShipping", formatPrice(order.shippingFee));
    setText("successFinalTotal", formatPrice(order.finalTotal));

    const discount = Number(order.discountAmount) || 0;

    if (discount > 0) {
        document.getElementById("successDiscountRow").hidden = false;

        setText(
            "successDiscount",
            `− ${formatPrice(discount)}`
        );
    }

    const itemsContainer = document.getElementById("successOrderItems");

    itemsContainer.replaceChildren();

    order.items.forEach(item => {
        const row = document.createElement("article");
        row.className = "success-order-item";

        const imageWrap = document.createElement("div");
        imageWrap.className = "success-item-image-wrap";

        if (item.image) {
            const image = document.createElement("img");

            image.className = "success-item-image";

            image.src = item.image.startsWith("/")
                ? item.image
                : `/uploads/adminProducts/${encodeURIComponent(item.image)}`;

            image.alt = item.productName || "Ordered product";

            image.onerror = () => image.remove();

            imageWrap.appendChild(image);
        }

        const details = document.createElement("div");

        const name = document.createElement("strong");
        name.className = "success-item-name";
        name.textContent = item.productName || "Product";

        const variant = document.createElement("p");
        variant.className = "success-item-meta";
        variant.textContent = item.variantLabel || item.variantSku || "";

        const quantityPrice = document.createElement("p");
        quantityPrice.className = "success-item-price";

        const quantity = Number(item.quantity) || 0;
        const price = Number(item.price) || 0;

        quantityPrice.textContent =
            `Qty: ${quantity}   ${formatPrice(price * quantity)}`;

        details.append(name, variant, quantityPrice);

        row.append(imageWrap, details);

        itemsContainer.appendChild(row);
    });

    layout.hidden = false;
    message.textContent = "";
});