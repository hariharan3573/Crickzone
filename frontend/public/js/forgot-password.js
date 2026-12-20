const forgotPasswordForm =document.getElementById("forgotPasswordForm");
const emailInput =document.getElementById("email");
const emailError =document.getElementById("emailError");
const forgotError =document.getElementById("forgotError");
const continueButton =document.getElementById("continueButton");
const savedEmail =sessionStorage.getItem("forgotPasswordEmail");

const forgotPasswordParams =new URLSearchParams(window.location.search);

// A new request started from Login may begin the flow again after a reset.
if (forgotPasswordParams.has("new")) {

    sessionStorage.removeItem("forgotPasswordResetComplete");

    history.replaceState(
        history.state,
        "",
        window.location.pathname
    );

}

// Do not let a stale history entry reopen a completed reset flow.
if (sessionStorage.getItem("forgotPasswordResetComplete") === "true") {

    window.location.replace("/login");

}

if (savedEmail) {
    emailInput.value = savedEmail;
}

forgotPasswordForm.addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();

        clearErrors();


        const email = emailInput.value.trim();

        let isValid = true;


        // Email validation
        if (email === "") {

            emailError.textContent =
                "Email is required";

            isValid = false;

        } else if (!isValidEmail(email)) {

            emailError.textContent =
                "Invalid email format";

            isValid = false;

        }


        if (!isValid) {
            return;
        }


        // Disable button while request is running
        continueButton.disabled = true;


        try {

            const response = await fetch(
                "/api/auth/forgot-password",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        email: email
                    })
                }
            );


            const data = await response.json();


            if (!response.ok) {

                forgotError.textContent =
                    data.message ||
                    "Unable to process request";

                continueButton.disabled = false;

                return;
            }


            // Store email temporarily
// for OTP verification
sessionStorage.setItem(
    "forgotPasswordEmail",
    email
);

            sessionStorage.setItem(
    "forgotPasswordOtpExpiresAt",
    data.expiresAt
);

            sessionStorage.removeItem(
                "forgotPasswordResetComplete"
            );


            // Move to forgot-password OTP page
            window.location.replace("/forgot-password-otp");


        } catch (error) {

            console.error(error);

            forgotError.textContent =
                "Unable to connect to server. Please try again.";

            continueButton.disabled = false;

        }

    }
);


function isValidEmail(email) {

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

}


function clearErrors() {

    emailError.textContent = "";

    forgotError.textContent = "";

}
