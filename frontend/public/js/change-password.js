const changePasswordForm =
    document.getElementById("changePasswordForm");


const currentPassword =
    document.getElementById("currentPassword");

const newPassword =
    document.getElementById("newPassword");

const confirmNewPassword =
    document.getElementById("confirmNewPassword");


const currentPasswordError =
    document.getElementById("currentPasswordError");

const newPasswordError =
    document.getElementById("newPasswordError");

const confirmNewPasswordError =
    document.getElementById("confirmNewPasswordError");


const formMessage =
    document.getElementById("formMessage");


const changePasswordButton =
    document.getElementById("changePasswordButton");


/* Clear Errors */

function clearErrors() {

    currentPasswordError.textContent = "";

    newPasswordError.textContent = "";

    confirmNewPasswordError.textContent = "";

    formMessage.textContent = "";

}


/* Password Validation */

function validatePassword(password) {

    const passwordRegex =
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{6,}$/;

    return passwordRegex.test(password);

}


/* Password Visibility */

const passwordToggleButtons =
    document.querySelectorAll(".password-toggle");


passwordToggleButtons.forEach((button) => {

    button.addEventListener("click", () => {

        const targetId =
            button.dataset.target;

        const passwordInput =
            document.getElementById(targetId);


        if (passwordInput.type === "password") {

            passwordInput.type = "text";

            button.textContent = "👁";

            button.setAttribute(
                "aria-label",
                "Hide password"
            );

        } else {

            passwordInput.type = "password";

            button.textContent = "👁";

            button.setAttribute(
                "aria-label",
                "Show password"
            );

        }

    });

});


/* Submit */

changePasswordForm.addEventListener(
    "submit",
    async (event) => {

        event.preventDefault();

        clearErrors();


        const currentPasswordValue =
            currentPassword.value.trim();

        const newPasswordValue =
            newPassword.value;

        const confirmNewPasswordValue =
            confirmNewPassword.value;


        let isValid = true;


        /* Current Password */

        if (!currentPasswordValue) {

            currentPasswordError.textContent =
                "Current password is required";

            isValid = false;

        }


        /* New Password */

        if (!newPasswordValue) {

            newPasswordError.textContent =
                "New password is required";

            isValid = false;

        } else if (!validatePassword(newPasswordValue)) {

            newPasswordError.textContent =
                "Password must contain at least 6 characters, uppercase, lowercase, number and special character";

            isValid = false;

        }


        /* Confirm Password */

        if (!confirmNewPasswordValue) {

            confirmNewPasswordError.textContent =
                "Please confirm your new password";

            isValid = false;

        } else if (
            newPasswordValue !== confirmNewPasswordValue
        ) {

            confirmNewPasswordError.textContent =
                "Passwords do not match";

            isValid = false;

        }


        /* Stop if Validation Fails */

        if (!isValid) {
            return;
        }


        try {

            changePasswordButton.disabled = true;

            changePasswordButton.textContent =
                "CHANGING PASSWORD...";


            const response = await fetch(
                "/api/users/me/password",
                {
                    method: "PATCH",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({

                        currentpassword:
                            currentPasswordValue,

                        newpassword:
                            newPasswordValue,

                        confirmNewpassword:
                            confirmNewPasswordValue

                    })
                }
            );


            const data =
                await response.json();


            /* Unauthorized */

            if (response.status === 401) {

                window.location.href = "/login";

                return;

            }


            /* Backend Error */

            if (!response.ok) {

                formMessage.textContent =
                    data.message ||
                    "Unable to change password";

                formMessage.style.color =
                    "#c62828";

                return;

            }


            /* Success */

            formMessage.textContent =
                data.message ||
                "Password changed successfully";

            formMessage.style.color =
                "#2e7d32";


            changePasswordForm.reset();


            setTimeout(() => {

                window.location.href =
                    "/profile";

            }, 1200);


        } catch (error) {

            console.error(error);

            formMessage.textContent =
                "Network error. Please try again.";

            formMessage.style.color =
                "#c62828";


        } finally {

            changePasswordButton.disabled = false;

            changePasswordButton.textContent =
                "CHANGE PASSWORD";

        }

    }
);