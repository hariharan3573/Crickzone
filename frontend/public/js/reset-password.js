const resetPasswordForm =
    document.getElementById("resetPasswordForm");

const newPasswordInput =
    document.getElementById("newPassword");

const confirmNewPasswordInput =
    document.getElementById("confirmNewPassword");


const newPasswordError =
    document.getElementById("newPasswordError");

const confirmPasswordError =
    document.getElementById("confirmPasswordError");

const serverError =
    document.getElementById("serverError");


const resetButton =
    document.getElementById("resetButton");


const newPasswordToggle =
    document.getElementById("newPasswordToggle");

const confirmPasswordToggle =
    document.getElementById("confirmPasswordToggle");

const forgotPasswordResetComplete =
    sessionStorage.getItem("forgotPasswordResetComplete") === "true";

if (forgotPasswordResetComplete) {

    // A Back navigation after a successful reset must not reopen this form.
    window.location.replace("/login");

} else {

    // Keep the user on the verified reset step when the browser Back button
    // is pressed. Explicit links, such as Return to Login, still work.
    history.pushState(
        { forgotPasswordStep: "reset" },
        "",
        window.location.href
    );

    window.addEventListener("popstate", function () {

        history.pushState(
            { forgotPasswordStep: "reset" },
            "",
            window.location.href
        );

    });

}


// --------------------------------
// Password visibility
// --------------------------------

newPasswordToggle.addEventListener("click", function () {

    if (newPasswordInput.type === "password") {

        newPasswordInput.type = "text";

        newPasswordToggle.textContent = "👁";

    } else {

        newPasswordInput.type = "password";

        newPasswordToggle.textContent = "👁";
    }

});


confirmPasswordToggle.addEventListener("click", function () {

    if (confirmNewPasswordInput.type === "password") {

        confirmNewPasswordInput.type = "text";

        confirmPasswordToggle.textContent = "👁";

    } else {

        confirmNewPasswordInput.type = "password";

        confirmPasswordToggle.textContent = "👁";
    }

});


// --------------------------------
// Clear errors
// --------------------------------

function clearErrors() {

    newPasswordError.textContent = "";

    confirmPasswordError.textContent = "";

    serverError.textContent = "";
}


// --------------------------------
// Password validation
// --------------------------------

function isValidPassword(password) {

    const passwordRegex =
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{6,}$/;

    return passwordRegex.test(password);
}


// --------------------------------
// Form submit
// --------------------------------

resetPasswordForm.addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();

        clearErrors();


        const newPassword =
            newPasswordInput.value;

        const confirmNewPassword =
            confirmNewPasswordInput.value;


        let isValid = true;


        // New password

        if (newPassword.trim() === "") {

            newPasswordError.textContent =
                "New password is required";

            isValid = false;

        } else if (!isValidPassword(newPassword)) {

            newPasswordError.textContent =
                "Password must contain at least 6 characters, one uppercase letter, one lowercase letter, one number and one special character";

            isValid = false;
        }


        // Confirm password

        if (confirmNewPassword.trim() === "") {

            confirmPasswordError.textContent =
                "Confirm password is required";

            isValid = false;

        } else if (newPassword !== confirmNewPassword) {

            confirmPasswordError.textContent =
                "Passwords do not match";

            isValid = false;
        }


        // Stop if validation fails

        if (!isValid) {
            return;
        }


        // Disable button

        resetButton.disabled = true;


        try {

            const response = await fetch(
                "/api/auth/reset-password",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({

                        // These names MUST match backend
                        newpassword: newPassword,

                        confirmNewpassword:
                            confirmNewPassword
                    })
                }
            );


            const data =
                await response.json();


            // Backend error

            if (!response.ok) {

                serverError.textContent =
                    data.message ||
                    "Unable to reset password";

                resetButton.disabled = false;

                return;
            }


            // Success

            showToast(data.message, "success");

            sessionStorage.removeItem(
                "forgotPasswordEmail"
            );

            sessionStorage.removeItem(
                "forgotPasswordOtpExpiresAt"
            );

            sessionStorage.setItem(
                "forgotPasswordResetComplete",
                "true"
            );

            window.location.replace("/login");


        } catch (error) {

            console.error(error);

            serverError.textContent =
                "Network error. Please try again.";

            resetButton.disabled = false;
        }

    }
);
