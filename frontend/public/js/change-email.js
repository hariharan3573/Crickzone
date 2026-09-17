const changeEmailForm =
    document.getElementById("changeEmailForm");

const newEmailInput =
    document.getElementById("newEmail");

const emailError =
    document.getElementById("emailError");

const formMessage =
    document.getElementById("formMessage");

const sendOtpButton =
    document.getElementById("sendOtpButton");


changeEmailForm.addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();


        emailError.textContent = "";
        formMessage.textContent = "";


        const newEmail =
            newEmailInput.value.trim();


        // Client-side validation

        if (!newEmail) {

            emailError.textContent =
                "Email is required.";

            return;
        }


        const emailRegex =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


        if (!emailRegex.test(newEmail)) {

            emailError.textContent =
                "Please enter a valid email.";

            return;
        }


        sendOtpButton.disabled = true;

        sendOtpButton.textContent =
            "SENDING OTP...";


        try {

            const response = await fetch(
                "/api/users/me/email",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        newEmail: newEmail
                    })
                }
            );


            const data =
                await response.json();


            if (response.status === 401) {

                window.location.href = "/login";

                return;
            }


            if (!response.ok) {

                formMessage.textContent =
                    data.message ||
                    "Unable to send OTP.";

                formMessage.style.color =
                    "#d93025";

                return;
            }


            // Store only the email needed
            // for the next frontend page.

            sessionStorage.setItem(
                "changeEmail",
                newEmail
            );


            window.location.href =
                "/profile/change-email-otp";


        } catch (error) {

            console.error(error);

            formMessage.textContent =
                "Network error. Please try again.";

            formMessage.style.color =
                "#d93025";

        } finally {

            sendOtpButton.disabled = false;

            sendOtpButton.textContent =
                "SEND OTP";
        }

    }
);