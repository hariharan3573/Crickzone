/* =========================
   SHARED TOAST NOTIFICATION
========================= */

function showToast(message, type = "info", duration = 4000) {
  const container = document.getElementById("dialog-toast-container");

  if (!container) {
    console.error("Dialog toast container not found");
    return;
  }

  const allowedTypes = ["success", "error", "warning", "info"];

  if (!allowedTypes.includes(type)) {
    type = "info";
  }

  const toast = document.createElement("div");
  toast.className = `dialog-toast dialog-toast-${type}`;

  toast.setAttribute("role", type === "error" ? "alert" : "status");

  const messageElement = document.createElement("p");
  messageElement.className = "dialog-toast-message";
  messageElement.textContent = message;

  const closeButton = document.createElement("button");
  closeButton.className = "dialog-toast-close";
  closeButton.type = "button";
  closeButton.setAttribute("aria-label", "Close notification");
  closeButton.textContent = "×";

  toast.append(messageElement, closeButton);
  container.appendChild(toast);

  let timeoutId = null;
  let isRemoving = false;

  function removeToast() {
    // Prevent removing the same toast multiple times
    if (isRemoving) return;

    isRemoving = true;

    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    toast.classList.add("removing");

    setTimeout(() => {
      toast.remove();
    }, 200);
  }

  closeButton.addEventListener("click", removeToast);

  if (duration > 0) {
    timeoutId = setTimeout(removeToast, duration);
  }
}


/* =========================
   SHARED CONFIRMATION MODAL
========================= */

function showConfirm({
  title = "Confirm Action",
  message = "Are you sure you want to continue?",
  confirmText = "Confirm",
  cancelText = "Cancel",
  confirmClass = "dialog-btn-confirm"
} = {}) {
  const overlay = document.getElementById("dialog-confirm-overlay");
  const titleElement = document.getElementById("dialog-confirm-title");
  const messageElement = document.getElementById("dialog-confirm-message");
  const confirmButton = document.getElementById("dialog-confirm-submit");
  const cancelButton = document.getElementById("dialog-confirm-cancel");
  const closeButton = document.getElementById("dialog-confirm-close");

  if (
    !overlay ||
    !titleElement ||
    !messageElement ||
    !confirmButton ||
    !cancelButton ||
    !closeButton
  ) {
    console.error("Confirmation dialog elements not found");
    return Promise.resolve(false);
  }

  /*
   * If another confirmation is already open,
   * cancel it before opening the new one.
   */
  if (overlay._dialogCancel) {
    overlay._dialogCancel();
  }

  return new Promise((resolve) => {
    const previousFocus = document.activeElement;
    const previousBodyOverflow = document.body.style.overflow;

    let resolved = false;

    /* Set modal content safely */
    titleElement.textContent = title;
    messageElement.textContent = message;
    confirmButton.textContent = confirmText;
    cancelButton.textContent = cancelText;

    /* Reset and apply confirm button classes */
    confirmButton.className = "dialog-btn";

    confirmButton.classList.add(
      ...confirmClass.split(" ").filter(Boolean)
    );

    /* Get the modal's focusable elements */
    function getFocusableElements() {
      return [
        closeButton,
        cancelButton,
        confirmButton
      ].filter((element) => {
        return (
          !element.disabled &&
          element.offsetParent !== null
        );
      });
    }

    /* Close the modal and resolve the Promise */
    function finish(result) {
      if (resolved) return;

      resolved = true;

      overlay.classList.remove("active");
      overlay.setAttribute("aria-hidden", "true");

      document.body.style.overflow = previousBodyOverflow;

      document.removeEventListener("keydown", handleKeydown);

      confirmButton.removeEventListener("click", handleConfirm);
      cancelButton.removeEventListener("click", handleCancel);
      closeButton.removeEventListener("click", handleCancel);
      overlay.removeEventListener("click", handleOverlayClick);

      overlay._dialogCancel = null;

      /* Restore previous focus */
      if (
        previousFocus &&
        previousFocus.isConnected &&
        typeof previousFocus.focus === "function"
      ) {
        previousFocus.focus();
      }

      resolve(result);
    }

    /* Confirm action */
    function handleConfirm() {
      finish(true);
    }

    /* Cancel action */
    function handleCancel() {
      finish(false);
    }

    /* Click outside modal */
    function handleOverlayClick(event) {
      if (event.target === overlay) {
        finish(false);
      }
    }

    /* Keyboard handling */
    function handleKeydown(event) {
      /* Escape cancels the modal */
      if (event.key === "Escape") {
        event.preventDefault();
        finish(false);
        return;
      }

      /* Trap keyboard focus inside the modal */
      if (event.key === "Tab") {
        const focusableElements = getFocusableElements();

        if (focusableElements.length === 0) {
          event.preventDefault();
          return;
        }

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[
          focusableElements.length - 1
        ];

        const currentIndex = focusableElements.indexOf(
          document.activeElement
        );

        /* Shift + Tab */
        if (event.shiftKey) {
          if (currentIndex <= 0) {
            event.preventDefault();
            lastElement.focus();
          }
        }

        /* Tab */
        else {
          if (
            currentIndex === -1 ||
            currentIndex === focusableElements.length - 1
          ) {
            event.preventDefault();
            firstElement.focus();
          }
        }
      }
    }

    /* Store cancel function for handling another modal */
    overlay._dialogCancel = handleCancel;

    /* Attach event listeners */
    confirmButton.addEventListener("click", handleConfirm);
    cancelButton.addEventListener("click", handleCancel);
    closeButton.addEventListener("click", handleCancel);
    overlay.addEventListener("click", handleOverlayClick);
    document.addEventListener("keydown", handleKeydown);

    /* Show modal */
    overlay.classList.add("active");
    overlay.setAttribute("aria-hidden", "false");

    /* Prevent background scrolling */
    document.body.style.overflow = "hidden";

    /* Focus Cancel initially — safer default */
    cancelButton.focus();
  });
}