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
    } else if (password.length < 6) {
        passwordError.textContent =
            "Password must be at least 6 characters";
        isValid = false;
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
            return;
        }

        signupButton.disabled = false;
signupButton.textContent = "Create Account";

        sessionStorage.setItem("signupEmail", email);

        window.location.href = "/signup-otp";

    } catch (error) {

        console.error(error);

        signupError.textContent =
            "Unable to connect to server. Please try again.";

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