const signupForm = document.getElementById("signupForm");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirmPassword");
const passwordToggle = document.getElementById("passwordToggle");
const confirmPasswordToggle = document.getElementById("confirmPasswordToggle");
const nameError = document.getElementById("nameError");
const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");
const confirmPasswordError = document.getElementById("confirmPasswordError");
const signupError = document.getElementById("signupError");
const signupButton = document.getElementById("signupButton");
const changeEmailFromOtp =sessionStorage.getItem("changeEmailFromOtp");

if (changeEmailFromOtp === "true") {
    sessionStorage.removeItem("changeEmailFromOtp");
    history.pushState(null, "", location.href);
    history.pushState(null, "", location.href);
    window.addEventListener("popstate", function () {
        history.go(1);
    });
}


    const savedSignupData =JSON.parse(sessionStorage.getItem("signupFormData"));

    if (savedSignupData) {

        nameInput.value = savedSignupData.name;
        emailInput.value = savedSignupData.email;

        // Do NOT restore password here for security reasons.

        sessionStorage.removeItem("signupFormData");
    }


signupForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    clearErrors();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;
    let isValid = true;

    if (name === "") {
        nameError.textContent = "Name is required";
        isValid = false;
    }

    if (email === "") {
        emailError.textContent = "Email is required";
        isValid = false;
    } else if (!isValidEmail(email)) {
        emailError.textContent = "Invalid email format";
        isValid = false;
    }

if (password === "") {
    passwordError.textContent = "Password is required";
    isValid = false;
} else {
    const passwordRegex =
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{6,}$/;

    if (!passwordRegex.test(password)) {
        passwordError.textContent =
            "Password must contain at least 6 characters, one uppercase letter, one lowercase letter, one number, and one special character";
        isValid = false;
    }
}

    if (confirmPassword === "") {
        confirmPasswordError.textContent =
            "Please confirm your password";
        isValid = false;
    } else if (password !== confirmPassword) {
        confirmPasswordError.textContent =
            "Passwords do not match";
        isValid = false;
    }

    if (!isValid) {
        return;
    }

    signupButton.disabled = true;
signupButton.textContent = "Please wait...";

    try {

        const response = await fetch("/api/auth/signup", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                name: name,
                email: email,
                password: password
            })
        });

        const data = await response.json();

if (!response.ok) {
    signupError.textContent =
        data.message || "Signup failed";

    resetSignupButton();
    return;
}

resetSignupButton();
sessionStorage.setItem("signupEmail", email);
sessionStorage.setItem("signupOtpExpiresAt", data.expiresAt);
sessionStorage.setItem(
    "signupFormData",
    JSON.stringify({
        name: name,
        email: email
    })
);

window.location.replace("/signup-otp");

} catch (error) {

    console.error(error);

    signupError.textContent =
        "Unable to connect to server. Please try again.";

    resetSignupButton();
}

});

signupButton.disabled = false;
signupButton.textContent = "Create Account";

passwordToggle.addEventListener("click", function () {

    if (passwordInput.type === "password") {
        passwordInput.type = "text";
        passwordToggle.textContent = "👁";
    } else {
        passwordInput.type = "password";
        passwordToggle.textContent = "👁";
    }

});


confirmPasswordToggle.addEventListener("click", function () {

    if (confirmPasswordInput.type === "password") {
        confirmPasswordInput.type = "text";
        confirmPasswordToggle.textContent = "👁";
    } else {
        confirmPasswordInput.type = "password";
        confirmPasswordToggle.textContent = "👁";
    }

});

nameInput.addEventListener("input", function () {
    nameError.textContent = "";
    signupError.textContent = "";
});

emailInput.addEventListener("input", function () {
    emailError.textContent = "";
    signupError.textContent = "";
});

passwordInput.addEventListener("input", function () {
    passwordError.textContent = "";
    confirmPasswordError.textContent = "";
    signupError.textContent = "";
});

confirmPasswordInput.addEventListener("input", function () {
    confirmPasswordError.textContent = "";
    signupError.textContent = "";
});


function isValidEmail(email) {

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

}


function clearErrors() {

    nameError.textContent = "";
    emailError.textContent = "";
    passwordError.textContent = "";
    confirmPasswordError.textContent = "";
    signupError.textContent = "";

}

function resetSignupButton() {
    signupButton.disabled = false;
    signupButton.textContent = "Create Account";
}