const profileImage =
    document.getElementById("profileImage");

const adminName =
    document.getElementById("adminName");

const adminEmail =
    document.getElementById("adminEmail");

const passwordForm =
    document.getElementById("passwordForm");

const updatePasswordButton =
    document.getElementById("updatePasswordButton");

const passwordMessage =
    document.getElementById("passwordMessage");

    const currentPasswordError =
    document.getElementById("currentPasswordError");

const newPasswordError =
    document.getElementById("newPasswordError");

const confirmPasswordError =
    document.getElementById("confirmPasswordError");

const DEFAULT_PROFILE_IMAGE =
    "/images/CrickZoneAdminProfileImage.svg";

const profileImageInput =
    document.getElementById("profileImageInput");

const editProfileImageButton =
    document.getElementById("editProfileImageButton");

const deleteProfileImageButton =
    document.getElementById("deleteProfileImageButton");

const profileImageMessage =
    document.getElementById("profileImageMessage");

const logoutButton =
    document.getElementById("logoutButton");
/*
==================================================
MESSAGE HANDLING
==================================================
*/

let profileImageMessageTimer;
let passwordMessageTimer;


function showMessage(element, message, type, timerName) {

    element.textContent = message;

    element.className = element.className
        .replace(/\s(error|success)\b/g, "");

    element.classList.add(type);


    if (timerName === "profile") {

        clearTimeout(profileImageMessageTimer);

        profileImageMessageTimer = setTimeout(() => {

            clearMessage(element);

        }, 3000);

    }


    if (timerName === "password") {

        clearTimeout(passwordMessageTimer);

        passwordMessageTimer = setTimeout(() => {

            clearMessage(element);

        }, 3000);

    }
}


function clearMessage(element) {

    element.textContent = "";

    element.className = element.className
        .replace(/\s(error|success)\b/g, "");
}

function clearPasswordFieldErrors() {

    currentPasswordError.textContent = "";
    newPasswordError.textContent = "";
    confirmPasswordError.textContent = "";

}


/*
==================================================
LOAD ADMIN PROFILE
==================================================
*/

async function loadAdminProfile() {

    try {

        const response = await fetch(
            "/api/admin/profile",
            {
                method: "GET",
                credentials: "same-origin"
            }
        );


        const result =
            await response.json();


        if (
            response.status === 401 ||
            response.status === 403
        ) {

            window.location.href =
                "/admin/login";

            return;
        }


        if (!response.ok) {

            throw new Error(
                result.message ||
                "Unable to load profile"
            );
        }


        adminName.textContent =
            result.data.name;

        adminEmail.textContent =
            result.data.email;


        if (result.data.profileImage) {

            profileImage.src =
                result.data.profileImage;

        } else {

            profileImage.src =
                DEFAULT_PROFILE_IMAGE;
        }


    } catch (error) {

        adminName.textContent =
            "Unable to load";

        adminEmail.textContent =
            "Unable to load";

        console.error(error);
    }
}


/*
==================================================
PROFILE IMAGE FALLBACK
==================================================
*/

profileImage.addEventListener("error", () => {

    if (
        profileImage.src.endsWith(
            "CrickZoneAdminProfileImage.svg"
        )
    ) {
        return;
    }

    profileImage.src =
        DEFAULT_PROFILE_IMAGE;
});


/*
==================================================
PASSWORD VISIBILITY
==================================================
*/

document
    .querySelectorAll(".toggle-password")
    .forEach(button => {

        button.addEventListener("click", () => {

            const targetId =
                button.dataset.target;

            const input =
                document.getElementById(targetId);


            if (input.type === "password") {

                input.type = "text";

            } else {

                input.type = "password";
            }

        });

    });


/*
==================================================
PASSWORD MESSAGE CLEARING
==================================================
*/

passwordForm
    .querySelectorAll("input")
    .forEach(input => {

        input.addEventListener("input", () => {

            clearTimeout(passwordMessageTimer);

            clearMessage(passwordMessage);

            clearPasswordFieldErrors();

        });

    });


/*
==================================================
CHANGE PASSWORD
==================================================
*/

passwordForm.addEventListener(
    "submit",
    async (event) => {

        event.preventDefault();


        clearTimeout(passwordMessageTimer);

        clearMessage(passwordMessage);


        const currentPassword =
            document
                .getElementById("currentPassword")
                .value
                


        const newPassword =
            document
                .getElementById("newPassword")
                .value
                


        const confirmPassword =
            document
                .getElementById("confirmPassword")
                .value
                


        /*
        CLIENT-SIDE VALIDATION
        */

clearPasswordFieldErrors();

let hasError = false;

if (!currentPassword) {

    currentPasswordError.textContent =
        "Current password is required.";

    hasError = true;
}

if (!newPassword) {

    newPasswordError.textContent =
        "New password is required.";

    hasError = true;
}

if (!confirmPassword) {

    confirmPasswordError.textContent =
        "Confirm password is required.";

    hasError = true;
}

if (hasError) {
    return;
}

// THIS IS THE PASSWORD MISMATCH PART

if (newPassword !== confirmPassword) {

    confirmPasswordError.textContent =
        "New password and confirm password do not match.";

    return;
}


        updatePasswordButton.disabled = true;

        updatePasswordButton.textContent =
            "UPDATING...";


        try {

            const response = await fetch(
                "/api/admin/profile/password",
                {
                    method: "PATCH",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    credentials: "same-origin",

                    body: JSON.stringify({
                        currentPassword,
                        newPassword,
                        confirmPassword
                    })
                }
            );


            const result =
                await response.json();


            if (
                response.status === 401 ||
                response.status === 403
            ) {

                window.location.href =
                    "/admin/login";

                return;
            }


            if (!response.ok) {

                throw new Error(
                    result.message ||
                    "Password update failed"
                );
            }


            showMessage(
                passwordMessage,
                result.message ||
                    "Password updated successfully.",
                "success",
                "password"
            );


            passwordForm.reset();


        } catch (error) {

            showMessage(
                passwordMessage,
                error.message,
                "error",
                "password"
            );

        } finally {

            updatePasswordButton.disabled =
                false;

            updatePasswordButton.textContent =
                "UPDATE PASSWORD";
        }

    }
);


/*
==================================================
EDIT PROFILE IMAGE
==================================================
*/

editProfileImageButton.addEventListener(
    "click",
    () => {

        profileImageInput.click();

    }
);


/*
==================================================
PROFILE IMAGE UPLOAD
==================================================
*/

profileImageInput.addEventListener(
    "change",
    async () => {

        const file =
            profileImageInput.files[0];


        if (!file) {
            return;
        }


        clearTimeout(profileImageMessageTimer);

        clearMessage(profileImageMessage);


        /*
        CLIENT-SIDE FILE TYPE VALIDATION
        */

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];


        if (!allowedTypes.includes(file.type)) {

            showMessage(
                profileImageMessage,
                "Only JPG, PNG and WEBP images are allowed.",
                "error",
                "profile"
            );

            profileImageInput.value = "";

            return;
        }


        /*
        CLIENT-SIDE FILE SIZE VALIDATION
        */

        const maxSize =
            5 * 1024 * 1024;


        if (file.size > maxSize) {

            showMessage(
                profileImageMessage,
                "Profile image must be 5 MB or smaller.",
                "error",
                "profile"
            );

            profileImageInput.value = "";

            return;
        }


        const formData =
            new FormData();


        formData.append(
            "profileImage",
            file
        );


        editProfileImageButton.disabled =
            true;

        deleteProfileImageButton.disabled =
            true;

        editProfileImageButton.textContent =
            "UPLOADING...";


        try {

            const response = await fetch(
                "/api/admin/profile/image",
                {
                    method: "PATCH",
                    credentials: "same-origin",
                    body: formData
                }
            );


            const result =
                await response.json();


            if (
                response.status === 401 ||
                response.status === 403
            ) {

                window.location.href =
                    "/admin/login";

                return;
            }


            if (!response.ok) {

                throw new Error(
                    result.message ||
                    "Profile image update failed"
                );
            }


            /*
            UPDATE IMAGE IMMEDIATELY
            */

            if (
                result.data &&
                result.data.profileImage
            ) {

                profileImage.src =
                    result.data.profileImage;

            } else {

                /*
                If backend does not return the image,
                reload profile data from backend.
                */

                await loadAdminProfile();
            }


            showMessage(
                profileImageMessage,
                result.message ||
                    "Profile image updated successfully.",
                "success",
                "profile"
            );


        } catch (error) {

            showMessage(
                profileImageMessage,
                error.message,
                "error",
                "profile"
            );

        } finally {

            editProfileImageButton.disabled =
                false;

            deleteProfileImageButton.disabled =
                false;

            editProfileImageButton.textContent =
                "EDIT";

            profileImageInput.value = "";
        }

    }
);


/*
==================================================
DELETE PROFILE IMAGE
==================================================
*/

deleteProfileImageButton.addEventListener(
    "click",
    async () => {

const confirmed = await showConfirm({
    title: "Delete Profile Image",
    message: "Are you sure you want to delete your profile image?",
    confirmText: "Delete",
    cancelText: "Cancel",
    confirmClass: "btn-danger"
});

if (!confirmed) {
    return;
}


        clearTimeout(profileImageMessageTimer);

        clearMessage(profileImageMessage);


        deleteProfileImageButton.disabled =
            true;

        editProfileImageButton.disabled =
            true;

        deleteProfileImageButton.textContent =
            "DELETING...";


        try {

            const response = await fetch(
                "/api/admin/profile/image",
                {
                    method: "DELETE",
                    credentials: "same-origin"
                }
            );


            const result =
                await response.json();


            if (
                response.status === 401 ||
                response.status === 403
            ) {

                window.location.href =
                    "/admin/login";

                return;
            }


            if (!response.ok) {

                throw new Error(
                    result.message ||
                    "Profile image deletion failed"
                );
            }


            /*
            SHOW DEFAULT IMAGE
            */

            profileImage.src =
                DEFAULT_PROFILE_IMAGE;


            showMessage(
                profileImageMessage,
                result.message ||
                    "Profile image deleted successfully.",
                "success",
                "profile"
            );


        } catch (error) {

            showMessage(
                profileImageMessage,
                error.message,
                "error",
                "profile"
            );

        } finally {

            deleteProfileImageButton.disabled =
                false;

            editProfileImageButton.disabled =
                false;

            deleteProfileImageButton.textContent =
                "DELETE";

            profileImageInput.value = "";
        }

    }
);


/*
==================================================
ADMIN LOGOUT
==================================================
*/

logoutButton.addEventListener("click", async () => {

const confirmed = await showConfirm({
    title: "Logout",
    message: "Are you sure you want to logout?",
    confirmText: "Logout",
    cancelText: "Cancel",
    confirmClass: "btn-danger"
});

if (!confirmed) {
    return;
}

    logoutButton.disabled = true;
    logoutButton.textContent = "LOGGING OUT...";

    try {

        const response = await fetch(
            "/api/admin/logout",
            {
                method: "POST",
                credentials: "same-origin"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Logout failed"
            );
        }

        window.location.href = "/admin/login";

    } catch (error) {

        console.error(error);

        logoutButton.disabled = false;
        logoutButton.textContent = "↪ Logout";
    }

});


/*
==================================================
INITIAL LOAD
==================================================
*/

loadAdminProfile();