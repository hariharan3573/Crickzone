const profileName =
    document.getElementById("profileName");

const profileCardName =
    document.getElementById("profileCardName");

const profileInitial =
    document.getElementById("profileInitial");

const profileError =
    document.getElementById("profileError");

const addressList =
    document.getElementById("addressList");

const addAddressBtn =
    document.getElementById("addAddressBtn");


/* Modal */

const addressModal =
    document.getElementById("addressModal");

const addressModalTitle =
    document.getElementById("addressModalTitle");

const closeAddressModal =
    document.getElementById("closeAddressModal");

const cancelAddressBtn =
    document.getElementById("cancelAddressBtn");

const addressForm =
    document.getElementById("addressForm");

const submitAddressBtn =
    document.getElementById("submitAddressBtn");

const addressMessage =
    document.getElementById("addressMessage");

const addressTypeInput =
    document.getElementById("addressType");


let currentAddresses = [];


/* =========================
   LOAD PROFILE
   ========================= */

async function loadProfile() {

    try {

        const response =
            await fetch("/api/users/me");


        const data =
            await response.json();


        if (response.status === 401) {

            window.location.href = "/login";

            return;

        }


        if (!response.ok) {

            profileError.textContent =
                data.message ||
                "Unable to load profile";

            return;

        }


        const { user } = data;


        profileName.textContent =
            user.name;

        profileCardName.textContent =
            user.name;


        if (user.name) {

            profileInitial.textContent =
                user.name
                    .charAt(0)
                    .toUpperCase();

        }


        currentAddresses =
            user.addresses || [];


        loadAddresses(
            currentAddresses
        );


    } catch (error) {

        console.error(error);

        profileError.textContent =
            "Network error. Please try again.";

    }

}


/* =========================
   LOAD ADDRESSES
   ========================= */

function loadAddresses(addresses) {

    addressList.innerHTML = "";


    if (
        !addresses ||
        addresses.length === 0
    ) {

        addressList.innerHTML = `
            <p class="no-address">
                No saved addresses found.
            </p>
        `;

        return;

    }


    addresses.forEach(address => {

        const card =
            document.createElement("div");


        card.className =
            "address-card";


        const defaultBadge =
            address.isDefault
                ? `
                    <span class="default-badge">
                        DEFAULT
                    </span>
                  `
                : "";


        const type =
            address.addressType
                ? address.addressType.toUpperCase()
                : "HOME";


        card.innerHTML = `

            <div class="address-card-top">

                <span class="address-type">
                    ${type}
                </span>

                ${defaultBadge}

            </div>


            <h3>
                ${address.fullName}
            </h3>


            <p>
                ${address.addressLine1}
            </p>


            ${
                address.addressLine2
                    ? `<p>${address.addressLine2}</p>`
                    : ""
            }


            <p>
                ${address.city},
                ${address.state} -
                ${address.pincode}
            </p>


            ${
                address.landmark
                    ? `<p>${address.landmark}</p>`
                    : ""
            }


            <p class="address-phone">
                <i class="bi bi-phone"></i>
                +91 ${address.phone}
            </p>


            <div class="address-actions">

                <button
                    type="button"
                    class="address-action edit-address-action"
                    data-id="${address._id}"
                >
                    <i class="bi bi-pencil"></i>
                    EDIT
                </button>


                <button
                    type="button"
                    class="address-action delete-action"
                    data-id="${address._id}"
                >
                    <i class="bi bi-trash"></i>
                    DELETE
                </button>


                ${
                    !address.isDefault
                        ?
                        `
                        <button
                            type="button"
                            class="address-action default-action"
                            data-id="${address._id}"
                        >
                            SET AS DEFAULT
                        </button>
                        `
                        :
                        ""
                }

            </div>

        `;


        addressList.appendChild(card);

    });


    attachEditEvents();

}


/* =========================
   EDIT BUTTON EVENTS
   ========================= */

function attachEditEvents() {

    const editButtons =
        document.querySelectorAll(
            ".edit-address-action"
        );

    editButtons.forEach(button => {

        button.addEventListener(
            "click",
            function () {

                const id =
                    this.dataset.id;

                const address =
                    currentAddresses.find(
                        item =>
                            String(item._id) ===
                            String(id)
                    );

                if (address) {
                    openEditModal(address);
                }

            }
        );

    });


    const deleteButtons =
        document.querySelectorAll(
            ".delete-action"
        );

    deleteButtons.forEach(button => {

        button.addEventListener(
            "click",
            function () {

                const id =
                    this.dataset.id;

                if (
                    confirm(
                        "Are you sure you want to delete this address?"
                    )
                ) {
                    deleteAddress(id);
                }

            }
        );

    });

    async function setDefaultAddress(id) {

    try {

        const response =
            await fetch(
                `/api/addresses/${id}/default`,
                { method: "PUT" }
            );

        const data =
            await response.json();

        if (!response.ok) {
            alert(
                data.message ||
                "Failed to set default address"
            );
            return;
        }

        currentAddresses =
            currentAddresses.map(
                address => ({
                    ...address,
                    isDefault:
                        String(address._id) ===
                        String(id)
                })
            );

        loadAddresses(currentAddresses);

    } catch (error) {

        alert("Network error. Please try again.");

    }

}

}

async function deleteAddress(id) {

    try {

        const response =
            await fetch(
                `/api/addresses/${id}`,
                { method: "DELETE" }
            );

        const data =
            await response.json();

        if (!response.ok) {
            alert(
                data.message ||
                "Failed to delete address"
            );
            return;
        }

        currentAddresses =
            currentAddresses.filter(
                address =>
                    String(address._id) !==
                    String(id)
            );

        loadAddresses(currentAddresses);

    } catch (error) {

        alert("Network error. Please try again.");

    }

}


/* =========================
   ADD ADDRESS
   ========================= */

addAddressBtn.addEventListener(
    "click",
    function () {

        openAddModal();

    }
);


function openAddModal() {

    addressForm.reset();

    clearErrors();


    addressModalTitle.textContent =
        "ADD NEW ADDRESS";


    addressTypeInput.value =
        "home";


    setActiveAddressType("home");


    addressMessage.textContent =
        "";


    addressMessage.className =
        "address-message";


    addressModal.classList.add(
        "show"
    );

}


/* =========================
   EDIT ADDRESS
   ========================= */

function openEditModal(address) {

    clearErrors();


    addressModalTitle.textContent =
        "EDIT ADDRESS";


    document.getElementById(
        "fullName"
    ).value =
        address.fullName || "";


    document.getElementById(
        "phone"
    ).value =
        address.phone || "";


    document.getElementById(
        "addressLine1"
    ).value =
        address.addressLine1 || "";


    document.getElementById(
        "addressLine2"
    ).value =
        address.addressLine2 || "";


    document.getElementById(
        "city"
    ).value =
        address.city || "";


    document.getElementById(
        "state"
    ).value =
        address.state || "";


    document.getElementById(
        "pincode"
    ).value =
        address.pincode || "";


    document.getElementById(
        "landmark"
    ).value =
        address.landmark || "";


    document.getElementById(
        "isDefault"
    ).checked =
        Boolean(address.isDefault);


    const type =
        address.addressType || "home";


    addressTypeInput.value =
        type;


    setActiveAddressType(type);


    addressMessage.textContent =
        "";


    addressMessage.className =
        "address-message";


    addressModal.classList.add(
        "show"
    );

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

addressForm.addEventListener(
    "submit",
    function (event) {

        event.preventDefault();


        clearErrors();


        addressMessage.textContent =
            "";


        const fullName =
            document.getElementById(
                "fullName"
            ).value.trim();


        const phone =
            document.getElementById(
                "phone"
            ).value.trim();


        const addressLine1 =
            document.getElementById(
                "addressLine1"
            ).value.trim();


        const city =
            document.getElementById(
                "city"
            ).value.trim();


        const state =
            document.getElementById(
                "state"
            ).value;


        const pincode =
            document.getElementById(
                "pincode"
            ).value.trim();


        const addressType =
            addressTypeInput.value;


        let valid = true;


        if (!fullName) {

            showError(
                "fullNameError",
                "Full name is required"
            );

            valid = false;

        }


        if (!phone) {

            showError(
                "phoneError",
                "Phone number is required"
            );

            valid = false;

        } else if (
            !/^[6-9]\d{9}$/.test(phone)
        ) {

            showError(
                "phoneError",
                "Enter a valid 10-digit phone number"
            );

            valid = false;

        }


        if (!addressLine1) {

            showError(
                "addressLine1Error",
                "Address line 1 is required"
            );

            valid = false;

        }


        if (!city) {

            showError(
                "cityError",
                "City is required"
            );

            valid = false;

        }


        if (!state) {

            showError(
                "stateError",
                "State is required"
            );

            valid = false;

        }


        if (!pincode) {

            showError(
                "pincodeError",
                "Pincode is required"
            );

            valid = false;

        } else if (
            !/^\d{6}$/.test(pincode)
        ) {

            showError(
                "pincodeError",
                "Enter a valid 6-digit pincode"
            );

            valid = false;

        }


        if (!addressType) {

            showError(
                "addressTypeError",
                "Select address type"
            );

            valid = false;

        }


        if (!valid) {

            return;

        }


        /*
         * Frontend testing only.
         *
         * Real API integration will be
         * connected in the next stage.
         */

        submitAddressBtn.disabled =
            true;


        submitAddressBtn.textContent =
            "SAVING...";


        setTimeout(
            function () {

                submitAddressBtn.disabled =
                    false;


                submitAddressBtn.textContent =
                    "SAVE ADDRESS";


                addressMessage.textContent =
                    "Address validation successful.";


                addressMessage.className =
                    "address-message success";

            },
            700
        );

    }
);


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