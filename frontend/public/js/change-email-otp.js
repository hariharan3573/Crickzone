const otpInputs =
    document.querySelectorAll(".otp-inputs input");

const verifyEmailForm =
    document.getElementById("verifyEmailForm");

const otpError =
    document.getElementById("otpError");

const timer =
    document.getElementById("timer");

const resendButton =
    document.getElementById("resendButton");

const verifyButton =
    document.getElementById("verifyButton");

const emailDisplay =
    document.getElementById("emailDisplay");


const newEmail =
    sessionStorage.getItem("changeEmail");


if (!newEmail) {

    window.location.href =
        "/profile/change-email";

} else {

    emailDisplay.textContent =
        newEmail;
}


let timerInterval;

let remainingSeconds = 5 * 60;


function startTimer() {

    clearInterval(timerInterval);

    remainingSeconds = 5 * 60;

    resendButton.disabled = true;


    timerInterval = setInterval(
        function () {

            const minutes =
                Math.floor(remainingSeconds / 60);

            const seconds =
                remainingSeconds % 60;


            timer.textContent =
                `OTP expires in ${
                    String(minutes).padStart(2, "0")
                }:${
                    String(seconds).padStart(2, "0")
                }`;


            if (remainingSeconds <= 0) {

                clearInterval(timerInterval);

                timer.textContent =
                    "OTP expired.";

                resendButton.disabled = false;

                return;
            }


            remainingSeconds--;

        },
        1000
    );
}


otpInputs.forEach(
    function (input, index) {

        input.addEventListener(
            "input",
            function () {

                input.value =
                    input.value.replace(/\D/g, "");


                if (
                    input.value &&
                    index < otpInputs.length - 1
                ) {

                    otpInputs[index + 1].focus();
                }
            }
        );


        input.addEventListener(
            "keydown",
            function (event) {

                if (
                    event.key === "Backspace" &&
                    !input.value &&
                    index > 0
                ) {

                    otpInputs[index - 1].focus();
                }
            }
        );
    }
);


verifyEmailForm.addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();

        otpError.textContent = "";


        const otp =
            Array.from(otpInputs)
                .map(input => input.value)
                .join("");


        if (otp.length !== 6) {

            otpError.textContent =
                "Please enter the 6-digit OTP.";

            return;
        }


        verifyButton.disabled = true;

        verifyButton.textContent =
            "VERIFYING...";


        try {

            const response = await fetch(
                "/api/users/me/email/verify",
                {
                    method: "PATCH",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        otp: otp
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

                otpError.textContent =
                    data.message ||
                    "Invalid OTP.";

                return;
            }


            sessionStorage.removeItem(
                "changeEmail"
            );


            window.location.href =
                "/profile";


        } catch (error) {

            console.error(error);

            otpError.textContent =
                "Network error. Please try again.";

        } finally {

            verifyButton.disabled = false;

            verifyButton.textContent =
                "VERIFY OTP";
        }

    }
);


resendButton.addEventListener(
    "click",
    async function () {

        resendButton.disabled = true;

        otpError.textContent = "";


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

                otpError.textContent =
                    data.message ||
                    "Unable to resend OTP.";

                resendButton.disabled = false;

                return;
            }


            otpInputs.forEach(
                input => input.value = ""
            );

            otpInputs[0].focus();


            startTimer();


        } catch (error) {

            console.error(error);

            otpError.textContent =
                "Network error. Please try again.";

            resendButton.disabled = false;
        }

    }
);


startTimer();