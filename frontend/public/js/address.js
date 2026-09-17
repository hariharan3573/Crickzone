const addressForm = document.getElementById("addressForm");
const addAddressBtn = document.getElementById("addAddressBtn");
const addressMessage = document.getElementById("addressMessage");

addressForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    clearErrors();
    addressMessage.textContent = "";

    const fullName = document.getElementById("fullName").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const addressLine1 = document.getElementById("addressLine1").value.trim();
    const addressLine2 = document.getElementById("addressLine2").value.trim();
    const city = document.getElementById("city").value.trim();
    const state = document.getElementById("state").value.trim();
    const pincode = document.getElementById("pincode").value.trim();
    const landmark = document.getElementById("landmark").value.trim();
    const addressType = document.getElementById("addressType").value;
    const isDefault = document.getElementById("isDefault").checked;

    let isValid = true;

    if (fullName === "") {
        showError("fullNameError", "Full name is required");
        isValid = false;
    }else if (fullName.length < 2){ 
        showError("fullNameError", "Name must be at least 2 characters");
        isValid = false;
    }

    if (phone === "") {
        showError("phoneError", "Phone number is required");
        isValid = false;
    } else if (!/^[6-9]\d{9}$/.test(phone)) {
        showError("phoneError", "Enter a valid phone number");
        isValid = false;
    }

    if (addressLine1 === "") {
        showError("addressLine1Error", "Address is required");
        isValid = false;
    }

    if (city === "") {
        showError("cityError", "City is required");
        isValid = false;
    }

    if (state === "") {
        showError("stateError", "State is required");
        isValid = false;
    }

    if (pincode === "") {
        showError("pincodeError", "Pincode is required");
        isValid = false;
    } else if (!/^\d{6}$/.test(pincode)) {
        showError("pincodeError", "Enter a valid 6-digit pincode");
        isValid = false;
    }

    if (addressType === "") {
        showError("addressTypeError", "Select an address type");
        isValid = false;
    }

    if (!isValid) {
        return;
    }

    addAddressBtn.disabled = true;
    addAddressBtn.textContent = "Adding...";

    try {
        const response = await fetch("/api/addresses", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                fullName,
                phone,
                addressLine1,
                addressLine2,
                city,
                state,
                pincode,
                landmark,
                addressType,
                isDefault
            })
        });

        const data = await response.json();

        if (!response.ok) {
            addressMessage.textContent = data.message || "Failed to add address";
            addressMessage.className = "mt-3 text-center text-danger";
            return;
        }

        addressMessage.textContent = data.message || "Address added successfully";
        addressMessage.className = "mt-3 text-center text-success";

        addressForm.reset();

setTimeout(() => {
    window.location.href = "/profile";
}, 1500);

    } catch (error) {
        addressMessage.textContent = "Network error. Please try again.";
        addressMessage.className = "mt-3 text-center text-danger";
    } finally {
        addAddressBtn.disabled = false;
        addAddressBtn.textContent = "Add Address";
    }
});


function showError(elementId, message) {
    document.getElementById(elementId).textContent = message;
}


function clearErrors() {
    const errorIds = [
        "fullNameError",
        "phoneError",
        "addressLine1Error",
        "addressLine2Error",
        "cityError",
        "stateError",
        "pincodeError",
        "landmarkError",
        "addressTypeError"
    ];

    errorIds.forEach(id => {
        document.getElementById(id).textContent = "";
    });
}