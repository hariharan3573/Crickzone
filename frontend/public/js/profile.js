const profileName=document.getElementById("profileName");
const profileCardName=document.getElementById("profileCardName");
const profileEmail = document.getElementById("profileEmail");
const profileInitial=document.getElementById("profileInitial");
const profileImage = document.getElementById("profileImage");
const profileImageButton = document.getElementById("profileImageButton");
const profileImageInput = document.getElementById("profileImageInput");
const profileImageDeleteButton = document.getElementById("profileImageDeleteButton");
const profileError=document.getElementById("profileError");
const addressList=document.getElementById("addressList");
const addAddressBtn=document.getElementById("addAddressBtn");

/* Modal */

const addressModal=document.getElementById("addressModal");
const addressModalTitle=document.getElementById("addressModalTitle");
const closeAddressModal=document.getElementById("closeAddressModal");
const cancelAddressBtn=document.getElementById("cancelAddressBtn");
const addressForm=document.getElementById("addressForm");
const submitAddressBtn=document.getElementById("submitAddressBtn");
const addressMessage=document.getElementById("addressMessage");
const addressTypeInput=document.getElementById("addressType");


let currentAddresses = [];
let editingAddressId = null;




/* =========================
   LOAD CART COUNT
   ========================= */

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

        document.querySelectorAll(".profile-cart-count").forEach(element => {
            element.textContent = count;
        });

    } catch (error) {
        console.error("Unable to load cart count:", error);
    }
}



/* =========================
   LOAD PROFILE
   ========================= */

   profileImageButton.addEventListener("click", () => {
    profileImageInput.click();
});
   
profileImageDeleteButton.addEventListener("click", async () => {

    try {
        const response = await fetch("/api/users/me/profile-image", {
            method: "DELETE"
        });

        const data = await response.json();

        if (!response.ok) {
           showToast(data.message || "Failed to delete profile image", "error");
            return;
        }

        profileImage.src = "";
        profileImage.style.display = "none";

        profileInitial.style.display = "block";

        profileImageDeleteButton.hidden = true;

        profileImageInput.value = "";

        showToast(data.message, "success");

    } catch (error) {
        console.error("Failed to delete profile image:", error);
       showToast("Failed to delete profile image", "error");
    }
});

profileImageInput.addEventListener("change", async () => {
    const file = profileImageInput.files[0];

    if (!file) {
        return;
    }

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

if (!allowedTypes.includes(file.type)) {
    showToast("Only JPG, PNG and WEBP images are allowed", "error");
    profileImageInput.value = "";
    return;
}

const maxSize = 5 * 1024 * 1024;

if (file.size > maxSize) {
    showToast("Profile image must be less than 5 MB", "error");
    profileImageInput.value = "";
    return;
}

    const formData = new FormData();

    formData.append("profileImage", file);

    try {
        const response = await fetch("/api/users/me/profile-image", {
            method: "PATCH",
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            showToast(data.message, "error");
            return;
        }

        profileImage.src = data.profileImage;
        profileImage.style.display = "block";
        profileInitial.style.display = "none";
        profileImageDeleteButton.hidden = false;

        showToast(data.message, "success");

} catch (error) {
    console.error("Failed to upload profile image:", error);
    showToast("Failed to upload profile image", "error");
}
});

async function loadProfile() {
    try{
        addressList.innerHTML =`<p class="loading-message">Loading addresses...</p>`;
        const response=await fetch("/api/users/me");
        const data=await response.json();

        if (response.status === 401) {
            window.location.href = "/login";
            return;
        }

        if(!response.ok){
            profileError.textContent=data.message ||"Unable to load profile";
            return;
        }

        const { user } = data;
        profileName.textContent=user.name;
        profileCardName.textContent=user.name;
        profileEmail.textContent = user.email;

        if(user.name){
            profileInitial.textContent=user.name.charAt(0).toUpperCase();
        }

if (user.profileImage) {
    profileImage.src = user.profileImage;
    profileImage.style.display = "block";
    profileInitial.style.display = "none";

    profileImageDeleteButton.hidden = false;

} else {
    profileImage.src = "";
    profileImage.style.display = "none";
    profileInitial.style.display = "block";

    profileImageDeleteButton.hidden = true;
}

        currentAddresses =user.addresses || [];
        loadAddresses(currentAddresses);

    }catch(error){
        console.error(error);
        profileError.textContent="Network error. Please try again.";
    }
}


/* =========================
   LOAD ADDRESSES
   ========================= */

function loadAddresses(addresses) {

    addressList.innerHTML = "";
    if (!addresses ||addresses.length === 0){
        addressList.innerHTML = `<p class="no-address">No saved addresses found.</p>`;
        return;
    }

    addresses.forEach(address => {const card =document.createElement("div");
        card.className = address.isDefault? "address-card default-address": "address-card";
        const defaultBadge=address.isDefault? `<span class="default-badge">DEFAULT</span>`: "";
        const type=address.addressType? address.addressType.toUpperCase():"HOME";
        card.innerHTML = 
        `<div 
        class="address-card-top">
        <span class="address-type">${type}</span>${defaultBadge}
        </div>
            <h3>${address.fullName}</h3>
            <p>${address.addressLine1}</p>
            ${address.addressLine2?`<p>${address.addressLine2}</p>`: ""}
            <p>
                ${address.city},
                ${address.state} -
                ${address.pincode}
            </p>
            ${address.landmark? `<p>${address.landmark}</p>`: ""}

            <p class="address-phone">
                <i class="bi bi-phone"></i>
                +91 ${address.phone}
            </p>

            <div class="address-actions">

                <button
                    type="button"
                    class="address-action edit-address-action"
                    data-id="${address._id}">
                    <i class="bi bi-pencil"></i>
                    EDIT
                </button>

                <button
                    type="button"
                    class="address-action delete-action"
                    data-id="${address._id}">
                    <i class="bi bi-trash"></i>
                    DELETE
                </button>

                ${address.isDefault ? "" :
                        `<button
                            type="button"
                            class="address-action default-action"
                            data-id="${address._id}">
                            SET AS DEFAULT
                        </button>`
                }

            </div>`;

        addressList.appendChild(card);
    });

    attachEditEvents();

}


/* =========================
   EDIT BUTTON EVENTS
   ========================= */

function attachEditEvents() {

    const editButtons=document.querySelectorAll(".edit-address-action");
    editButtons.forEach(button => {button.addEventListener("click",function () {
                const { id } = this.dataset;
                const address=currentAddresses.find(item =>String(item._id) ===String(id));
                if (address) {
                    openEditModal(address);
                }
            }
        );
    });

    const deleteButtons =document.querySelectorAll(".delete-action");
    deleteButtons.forEach(button => {button.addEventListener("click",async function () {
                const { id } = this.dataset;
const confirmed = await showConfirm({
    title: "Delete Address",
    message: "Are you sure you want to delete this address?",
    confirmText: "Delete",
    cancelText: "Cancel",
    confirmClass: "danger"
});

if (confirmed) {
    await deleteAddress(id, this);
}
            }
        );
    });

        // SET AS DEFAULT
    const defaultButtons=document.querySelectorAll(".default-action");
    defaultButtons.forEach(button => {button.addEventListener("click", function () {
            const { id } = this.dataset;
            setDefaultAddress(id,this);
        });
    });
}

async function setDefaultAddress(id, button) {
    try {
        button.disabled = true;
        button.textContent = "SETTING...";

        const response = await fetch(`/api/addresses/${id}/default`, {
            method: "PUT"
        });

        const data = await response.json();

        if (response.status === 401) {
            window.location.href = "/login";
            return;
        }

if (!response.ok) {
    showToast(data.message || "Failed to set default address", "error");
    return;
}

        await loadProfile();

    } catch (error) {
        showToast("Network error. Please try again.", "error");
    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = "SET AS DEFAULT";
        }
    }
}


async function deleteAddress(id, button) {
    try {
        button.disabled = true;
        button.textContent = "DELETING...";

        const response = await fetch(`/api/addresses/${id}`, {
            method: "DELETE"
        });

        const data = await response.json();

        if (response.status === 401) {
            window.location.href = "/login";
            return;
        }

        if (!response.ok) {
            showToast(data.message || "Failed to delete address", "error");
            return;
        }

        await loadProfile();

    } catch (error) {
       showToast("Network error. Please try again.", "error");
    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = "DELETE";
        }
    }
}


/* =========================
   ADD ADDRESS
   ========================= */

addAddressBtn.addEventListener("click", function () {
        openAddModal();
    }
);


function openAddModal() {

    editingAddressId = null;
    addressForm.reset();
    clearErrors();
    addressModalTitle.textContent ="ADD NEW ADDRESS";
    addressTypeInput.value ="home";
    setActiveAddressType("home");
    addressMessage.textContent ="";
    addressMessage.className ="address-message";
    addressModal.classList.add("show");

}


/* =========================
   EDIT ADDRESS
   ========================= */

function openEditModal(address) {
    editingAddressId = address._id;
    clearErrors();
    addressModalTitle.textContent="EDIT ADDRESS";
    document.getElementById("fullName").value=address.fullName || "";
    document.getElementById("phone").value=address.phone || "";
    document.getElementById("addressLine1").value=address.addressLine1 || "";
    document.getElementById("addressLine2").value=address.addressLine2 || "";
    document.getElementById("city").value=address.city || "";
    document.getElementById("state").value=address.state || "";
    document.getElementById("pincode").value=address.pincode || "";
    document.getElementById("landmark").value=address.landmark || "";
    document.getElementById("isDefault").checked=Boolean(address.isDefault);
    const type=address.addressType || "home";
    addressTypeInput.value=type;
    setActiveAddressType(type);
    addressMessage.textContent="";
    addressMessage.className="address-message";
    addressModal.classList.add("show");

}


/* =========================
   ADDRESS TYPE
   ========================= */

const addressTypeButtons =
    document.querySelectorAll(
        ".address-type-btn"
    );


addressTypeButtons.forEach(button => {

    button.addEventListener(
        "click",
        function () {

            const type =
                this.dataset.type;


            addressTypeInput.value =
                type;


            setActiveAddressType(
                type
            );


            document.getElementById(
                "addressTypeError"
            ).textContent = "";

        }
    );

});


function setActiveAddressType(type) {

    addressTypeButtons.forEach(
        button => {

            button.classList.toggle(
                "active",
                button.dataset.type === type
            );

        }
    );

}


/* =========================
   CLOSE MODAL
   ========================= */

closeAddressModal.addEventListener(
    "click",
    closeModal
);


cancelAddressBtn.addEventListener(
    "click",
    closeModal
);


function closeModal() {

    addressModal.classList.remove(
        "show"
    );

    addressForm.reset();

    clearErrors();

    addressMessage.textContent =
        "";

    addressMessage.className =
        "address-message";


    addressTypeInput.value =
        "home";


    setActiveAddressType(
        "home"
    );

}


/* =========================
   CLICK OUTSIDE
   ========================= */

addressModal.addEventListener(
    "click",
    function (event) {

        if (
            event.target ===
            addressModal
        ) {

            closeModal();

        }

    }
);


/* =========================
   FORM VALIDATION
   ========================= */

addressForm.addEventListener("submit", async function (event) {

    event.preventDefault();
    clearErrors();
    addressMessage.textContent = "";

    const fullName = document.getElementById("fullName").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const addressLine1 = document.getElementById("addressLine1").value.trim();
    const addressLine2 = document.getElementById("addressLine2").value.trim();
    const city = document.getElementById("city").value.trim();
    const state = document.getElementById("state").value;
    const pincode = document.getElementById("pincode").value.trim();
    const landmark = document.getElementById("landmark").value.trim();
    const addressType = addressTypeInput.value;
    const isDefault = document.getElementById("isDefault").checked;

    let valid = true;

    if (!fullName) {
        showError("fullNameError", "Full name is required");
        valid = false;
    }

    if (!phone) {
        showError("phoneError", "Phone number is required");
        valid = false;
    } else if (!/^[6-9]\d{9}$/.test(phone)) {
        showError("phoneError", "Enter a valid 10-digit phone number");
        valid = false;
    }

    if (!addressLine1) {
        showError("addressLine1Error", "Address line 1 is required");
        valid = false;
    }

    if (!city) {
        showError("cityError", "City is required");
        valid = false;
    }

    if (!state) {
        showError("stateError", "State is required");
        valid = false;
    }

    if (!pincode) {
        showError("pincodeError", "Pincode is required");
        valid = false;
    } else if (!/^\d{6}$/.test(pincode)) {
        showError("pincodeError", "Enter a valid 6-digit pincode");
        valid = false;
    }

    if (!addressType) {
        showError("addressTypeError", "Select address type");
        valid = false;
    }

    if (!valid) {
        return;
    }

    const addressData = {fullName,phone,addressLine1,addressLine2,city,state,pincode,landmark,addressType,isDefault};

    submitAddressBtn.disabled = true;
    submitAddressBtn.textContent = "SAVING...";

    try {
        let response;
        if (editingAddressId) {
            // EDIT ADDRESS
            response = await fetch(`/api/addresses/${editingAddressId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(addressData)
            });
        } else {
            // ADD ADDRESS
            response = await fetch("/api/addresses", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(addressData)
            });
        }

        const data = await response.json();
        if (response.status === 401) {
            window.location.href = "/login";
            return;
        }

        if (!response.ok) {
            throw new Error(data.message || "Failed to save address");
        }

        addressMessage.textContent = data.message;
        addressMessage.className = "address-message success";

        // Get updated addresses from backend
        await loadProfile();

        // Close modal
        addressModal.classList.remove("show");

        // Reset edit mode
        editingAddressId = null;

    } catch (error) {
        console.error("Address save error:", error);
        addressMessage.textContent =error.message || "Something went wrong";
        addressMessage.className = "address-message error";
    } finally {
        submitAddressBtn.disabled = false;
        submitAddressBtn.textContent = "SAVE ADDRESS";
    }
});


/* =========================
   ERROR FUNCTIONS
   ========================= */

function showError(
    elementId,
    message
) {

    document.getElementById(
        elementId
    ).textContent =
        message;

}


function clearErrors() {

    const errors =
        document.querySelectorAll(
            ".address-error"
        );


    errors.forEach(
        error => {

            error.textContent =
                "";

        }
    );

}


/* =========================
   START
   ========================= */

loadProfile();
loadCartCount();

/* =========================
   LOGOUT
   ========================= */

const logoutBtn = document.getElementById("logoutBtn");

logoutBtn.addEventListener("click", async () => {

    const response = await fetch("/api/auth/logout", {
        method: "POST"
    });

    const data = await response.json();

if (data.success) {
    window.location.replace("/");
}

});
