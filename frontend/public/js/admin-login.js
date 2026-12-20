const adminLoginForm = document.getElementById("adminLoginForm");

const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");
const loginError = document.getElementById("loginError");

const loginButton = document.getElementById("loginButton");
const togglePassword = document.getElementById("togglePassword");


const clearErrors = () => {
    emailError.textContent = "";
    passwordError.textContent = "";
    loginError.textContent = "";
};


const validateForm = () => {
    let isValid = true;

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email) {
        emailError.textContent = "Email is required";
        isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        emailError.textContent = "Please enter a valid email";
        isValid = false;
    }

    if (!password) {
        passwordError.textContent = "Password is required";
        isValid = false;
    }

    return isValid;
};


emailInput.addEventListener("input", () => {
    emailError.textContent = "";
    loginError.textContent = "";
});


passwordInput.addEventListener("input", () => {
    passwordError.textContent = "";
    loginError.textContent = "";
});


togglePassword.addEventListener("click", () => {

    const isPassword = passwordInput.type === "password";

    passwordInput.type = isPassword
        ? "text"
        : "password";

    togglePassword.setAttribute(
        "aria-label",
        isPassword
            ? "Hide password"
            : "Show password"
    );
});


adminLoginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    clearErrors();

    const isValid = validateForm();

    if (!isValid) {
        return;
    }

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    loginButton.disabled = true;
    loginButton.textContent = "LOGGING IN...";

    try {

        const response = await fetch("/api/admin/login", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            credentials: "same-origin",

            body: JSON.stringify({
                email,
                password
            })
        });

        const result = await response.json();

        if (!response.ok) {
            loginError.textContent =
                result.message || "Login failed";

            return;
        }

window.location.replace("/admin/dashboard");

    } catch (error) {

        loginError.textContent =
            "Unable to connect to the server";

    } finally {

        loginButton.disabled = false;
        loginButton.textContent = "LOGIN";
    }
});