const otpForm =
    document.getElementById("otpForm");

const otpInputs =
    document.querySelectorAll(".otp-input");

const maskedEmail =
    document.getElementById("maskedEmail");

const otpError =
    document.getElementById("otpError");

const otpSuccess =
    document.getElementById("otpSuccess");

const resendButton =
    document.getElementById("resendButton");

const resendMessage =
    document.getElementById("resendMessage");

const verifyButton =
    document.getElementById("verifyButton");

const countdown =
    document.getElementById("countdown");


let timerInterval;

let changingEmail = false;

function keepOtpPageActive() {
    history.pushState(null, "", window.location.href);
}

keepOtpPageActive();

window.addEventListener("popstate", function () {

    if (changingEmail) {

        changingEmail = false;

        return;
    }

    keepOtpPageActive();

});

window.addEventListener("pageshow", function (event) {
    if (event.persisted) {
        keepOtpPageActive();
    }
});


const changeEmailLink =
    document.getElementById("changeEmailLink");

changeEmailLink.addEventListener("click", function (event) {

    event.preventDefault();

    changingEmail = true;

    window.location.replace("/forgot-password");

});

// Get email stored during forgot password
const email =sessionStorage.getItem("forgotPasswordEmail");
const otpExpiresAt =sessionStorage.getItem("forgotPasswordOtpExpiresAt");


// If email doesn't exist, return to forgot password
if (!email) {

    window.location.replace("/forgot-password");

} else {

    // Display masked email
    maskedEmail.textContent =
        maskEmail(email);

    // Start timer
    startTimer(otpExpiresAt);

}


// OTP input behaviour
otpInputs.forEach(function (input, index) {

    input.addEventListener("input",function () {
            this.value =this.value.replace(/\D/g, "");
                otpError.textContent = "";

            if (this.value &&index < otpInputs.length - 1) {
                otpInputs[index + 1].focus();
            }
        }
    );


    input.addEventListener(
        "keydown",
        function (event) {

            if (
                event.key === "Backspace" &&
                this.value === "" &&
                index > 0
            ) {

                otpInputs[index - 1].focus();

            }

        }
    );

});


// Verify OTP
otpForm.addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();

        clearMessages();


        let otp = "";


        otpInputs.forEach(function (input) {

            otp += input.value;

        });


        if (otp.length !== 6) {

            otpError.textContent =
                "Please enter the 6-digit OTP";

            return;

        }


        verifyButton.disabled = true;


        try {

            const response = await fetch(
                "/api/auth/verify-otp",
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({
                        email: email,
                        otp: otp,
                        purpose: "forgot_password"
                    })
                }
            );


            const data =
                await response.json();


            if (!response.ok) {

                otpError.textContent =
                    data.message ||
                    "Invalid OTP";

                verifyButton.disabled = false;

                return;

            }


            otpSuccess.textContent =
                data.message ||
                "OTP verified successfully";


            clearInterval(timerInterval);


setTimeout(function () {

    sessionStorage.removeItem(
        "forgotPasswordOtpActive"
    );

    window.location.replace("/reset-password");

}, 1000);


        } catch (error) {

            console.error(error);

            otpError.textContent =
                "Unable to connect to server. Please try again.";

            verifyButton.disabled = false;

        }

    }
);


// Resend OTP
resendButton.addEventListener(
    "click",
    async function () {

        clearMessages();

        resendButton.disabled = true;


        try {

            const response = await fetch(
                "/api/auth/resend-otp",
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({
                        email: email,
                        purpose: "forgot_password"
                    })
                }
            );


            const data =
                await response.json();


            if (!response.ok) {

                otpError.textContent =
                    data.message ||
                    "Unable to resend OTP";

                resendButton.disabled = false;

                return;

            }


            resendMessage.textContent =
                data.message ||
                "New OTP sent to email";


            // Clear old OTP
            otpInputs.forEach(function (input) {

                input.value = "";

            });


            otpInputs[0].focus();


            // Restart timer
            sessionStorage.setItem("forgotPasswordOtpExpiresAt",data.expiresAt);
            
            startTimer(data.expiresAt);


        } catch (error) {

            console.error(error);

            otpError.textContent =
                "Unable to connect to server. Please try again.";

            resendButton.disabled = false;

        }

    }
);


// Timer
function startTimer(expiresAt) {

    clearInterval(timerInterval);

    resendButton.disabled = true;

    function updateRemainingTime() {

        const remainingMilliseconds =
            new Date(expiresAt).getTime() - Date.now();

        const remainingSeconds =
            Math.max(
                0,
                Math.ceil(remainingMilliseconds / 1000)
            );

        updateTimer(remainingSeconds);

        if (remainingSeconds <= 0) {

            clearInterval(timerInterval);

            countdown.textContent = "00:00";

            otpError.textContent =
                "OTP has expired. Please request a new OTP.";

            resendButton.disabled = false;
        }
    }

    updateRemainingTime();

    timerInterval = setInterval(
        updateRemainingTime,
        1000
    );
}


// Update timer
function updateTimer(seconds) {

    const minutes =
        Math.floor(seconds / 60);


    const remainingSeconds =
        seconds % 60;


    countdown.textContent =
        String(minutes).padStart(2, "0") +
        ":" +
        String(remainingSeconds).padStart(2, "0");

}


// Mask email
function maskEmail(email) {

    const parts =
        email.split("@");


    const name =
        parts[0];


    const domain =
        parts[1];


    if (name.length <= 2) {

        return (
            name[0] +
            "***@" +
            domain
        );

    }


    return (
        name.substring(0, 2) +
        "***@" +
        domain
    );

}


// Clear messages
function clearMessages() {

    otpError.textContent = "";

    otpSuccess.textContent = "";

    resendMessage.textContent = "";

}