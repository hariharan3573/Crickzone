
"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const walletBalance = document.getElementById("walletBalance");
    const statusMessage = document.getElementById("walletStatusMessage");
    const transactionsContainer = document.getElementById("walletTransactions");
    const emptyState = document.getElementById("walletEmptyState");

    const WALLET_API = "/api/wallet/";

    let recentTransactions = [];

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, (character) => {
            const characters = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return characters[character];
        });
    }

    function formatCurrency(amount) {
        const value = Number(amount);

        if (!Number.isFinite(value)) {
            return "₹0.00";
        }

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(value);
    }

    function formatDate(dateValue) {
        if (!dateValue) {
            return "Date not available";
        }

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "Date not available";
        }

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function showStatus(message, isError = false) {
        statusMessage.textContent = message;
        statusMessage.hidden = false;
        statusMessage.classList.toggle("error", isError);
    }

    function hideStatus() {
        statusMessage.textContent = "";
        statusMessage.hidden = true;
        statusMessage.classList.remove("error");
    }

    function getTransactionType(type) {
        const normalizedType = String(type || "").toLowerCase();

        if (normalizedType === "added") {
            return {
                label: "Money Added",
                className: "added",
                icon: "bi-arrow-down-left",
                sign: "+"
            };
        }

        if (normalizedType === "spend") {
            return {
                label: "Money Spent",
                className: "spend",
                icon: "bi-arrow-up-right",
                sign: "-"
            };
        }

        if (normalizedType === "refund-return") {
            return {
                label: "Refund Received",
                className: "refund",
                icon: "bi-arrow-down-left",
                sign: "+"
            };
        }

        return {
            label: "Transaction",
            className: "unknown",
            icon: "bi-arrow-left-right",
            sign: ""
        };
    }

    function createTransactionHTML(transaction) {
        const transactionType = getTransactionType(transaction.type);

        const transactionId = escapeHTML(
            transaction.transactionId || "Not available"
        );

        const type = escapeHTML(transaction.type || "Unknown");
        const description = escapeHTML(
            transaction.description || "No description"
        );

        const date = escapeHTML(formatDate(transaction.createdAt));

        const amount = Number(transaction.amount);
        const balanceAfter = Number(transaction.balanceAfter);

        const formattedAmount = formatCurrency(
            Number.isFinite(amount) ? Math.abs(amount) : 0
        );

        const formattedBalance = formatCurrency(
            Number.isFinite(balanceAfter) ? balanceAfter : 0
        );

        const displayAmount = `${transactionType.sign}${formattedAmount}`;

        // Only return-refund transactions navigate to Order Details.
        const isReturnRefund =
            transaction.type === "Refund-Return" &&
            Boolean(transaction.orderId);

        const orderId = isReturnRefund
            ? encodeURIComponent(String(transaction.orderId))
            : "";

        const wrapperTag = isReturnRefund ? "a" : "article";

        const navigationAttribute = isReturnRefund
            ? `href="/order-details/${orderId}"`
            : "";

        return `
            <${wrapperTag}
                class="wallet-transaction-item ${isReturnRefund ? "wallet-transaction-link" : ""}"
                ${navigationAttribute}
            >
                <div class="transaction-left">

                    <div class="transaction-icon ${transactionType.className}">
                        <i class="bi ${transactionType.icon}" aria-hidden="true"></i>
                    </div>

                    <div class="transaction-info">
                        <h3>${description}</h3>
                        <p>Transaction ID: ${transactionId}</p>
                        <p>Type: ${type}</p>
                        <p>Date: ${date}</p>
                        <p>Balance After: ${formattedBalance}</p>
                    </div>

                </div>

                <div class="transaction-right">
                    <p class="transaction-amount ${transactionType.className}">
                        ${escapeHTML(displayAmount)}
                    </p>
                </div>

            </${wrapperTag}>
        `;
    }

    function renderTransactions(transactions) {
        transactionsContainer.replaceChildren();

        if (!Array.isArray(transactions) || transactions.length === 0) {
            transactionsContainer.hidden = true;
            emptyState.hidden = false;
            return;
        }

        emptyState.hidden = true;
        transactionsContainer.hidden = false;

        transactionsContainer.innerHTML = transactions
            .map(createTransactionHTML)
            .join("");
    }

    async function loadWallet() {
        showStatus("Loading wallet details...");

        walletBalance.textContent = "₹0.00";
        transactionsContainer.hidden = true;
        emptyState.hidden = true;

        try {
            const response = await fetch(WALLET_API, {
                method: "GET",
                headers: {
                    Accept: "application/json"
                },
                credentials: "same-origin"
            });

            const result = await response.json();

            if (response.status === 401 || response.status === 403) {
                showStatus("Please sign in to view your wallet.", true);
                return;
            }

            if (!response.ok || result.success !== true) {
                throw new Error(
                    result.message || "Unable to load wallet details."
                );
            }

            const wallet = result.data || {};

            walletBalance.textContent = formatCurrency(
                wallet.walletBalance
            );

            recentTransactions = Array.isArray(wallet.recentTransaction)
                ? wallet.recentTransaction
                : [];

            hideStatus();
            renderTransactions(recentTransactions);

        } catch (error) {
            console.error("Load wallet error:", error);

            walletBalance.textContent = "₹0.00";
            transactionsContainer.hidden = true;
            emptyState.hidden = true;

            showStatus(
                error.message || "Network error. Please try again.",
                true
            );
        }
    }

    loadWallet();
});
