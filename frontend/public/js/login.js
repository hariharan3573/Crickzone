const loginForm = document.getElementById("loginForm");

const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");

const loginError = document.getElementById("loginError");

const loginButton = document.getElementById("loginButton");

const passwordToggle = document.getElementById("passwordToggle");


// Password show/hide
passwordToggle.addEventListener("click", function () {

    if (passwordInput.type === "password") {

        passwordInput.type = "text";

        passwordToggle.textContent = "👁";

        passwordToggle.setAttribute(
            "aria-label",
            "Hide password"
        );

    } else {

        passwordInput.type = "password";

        passwordToggle.textContent = "👁";

        passwordToggle.setAttribute(
            "aria-label",
            "Show password"
        );

    }

});


// Login form
loginForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    clearErrors();


    const email = emailInput.value.trim();

    const password = passwordInput.value;


    let isValid = true;


    // Email validation
    if (email === "") {

        emailError.textContent = "Email is required";

        isValid = false;

    } else if (!isValidEmail(email)) {

        emailError.textContent = "Invalid email format";

        isValid = false;

    }


    // Password validation
    if (password === "") {

        passwordError.textContent = "Password is required";

        isValid = false;
    }


    if (!isValid) {
        return;
    }


    loginButton.disabled = true;


    try {

        const response = await fetch("/api/auth/login", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                email: email,
                password: password
            })

        });


        const data = await response.json();


        if (!response.ok) {

            loginError.textContent =
                data.message || "Invalid credentials";

            loginButton.disabled = false;

            return;
        }


        // Login successful
        window.location.href = "/profile";


    } catch (error) {

        console.error(error);

        loginError.textContent =
            "Unable to connect to server. Please try again.";

        loginButton.disabled = false;
    }

});


function isValidEmail(email) {

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

}


function clearErrors() {

    emailError.textContent = "";

    passwordError.textContent = "";

    loginError.textContent = "";

}