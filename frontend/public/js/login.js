const loginForm = document.getElementById("loginForm");

const emailInput = document.getElementById("email");

const passwordInput = document.getElementById("password");

const emailError = document.getElementById("emailError");

const passwordError = document.getElementById("passwordError");

const loginError = document.getElementById("loginError");

const loginButton = document.getElementById("loginButton");

const passwordToggle = document.getElementById("passwordToggle");

const facebookButton = document.getElementById("facebookButton");


// Clear validation errors when the user starts correcting the field

emailInput.addEventListener("input", function () {

    emailError.textContent = "";

    loginError.textContent = "";

});


passwordInput.addEventListener("input", function () {

    passwordError.textContent = "";

    loginError.textContent = "";

});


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

        window.location.replace("/");


    } catch (error) {

        console.error(error);

        loginError.textContent =
            "Unable to connect to server. Please try again.";

        loginButton.disabled = false;

    }

});


// Email validation

function isValidEmail(email) {

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

}


// Clear errors

function clearErrors() {

    emailError.textContent = "";

    passwordError.textContent = "";

    loginError.textContent = "";

}


// Google login

function handleGoogleResponse(response) {

    googleLogin(response.credential);

}


async function googleLogin(token) {

    try {

        const response = await fetch("/api/auth/google", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                token: token
            })

        });


        const data = await response.json();


        if (!response.ok) {

            loginError.textContent =
                data.message || "Google login failed";

            return;

        }


        window.location.replace("/");


    } catch (error) {

        console.error(error);

        loginError.textContent =
            "Unable to connect to server. Please try again.";

    }

}


// Google initialization

window.addEventListener("load", function () {

    google.accounts.id.initialize({

        client_id: GOOGLE_CLIENT_ID,

        callback: handleGoogleResponse

    });


    google.accounts.id.renderButton(

        document.getElementById("googleButton"),

        {
            theme: "outline",
            size: "large",
            width: 400
        }

    );

});




// Facebook login button

facebookButton.addEventListener("click", function () {

 FB.login(function (response) {

    console.log("FACEBOOK LOGIN RESPONSE:", response);

    console.log(
        "GRANTED PERMISSIONS:",
        response.authResponse?.grantedScopes
    );

    if (response.authResponse) {

        const accessToken =
            response.authResponse.accessToken;

        facebookLogin(accessToken);

    } else {

        loginError.textContent =
            "Facebook login was cancelled";
    }

}, {
    scope: "public_profile,email",
    auth_type: "rerequest",
    return_scopes: true
});

});


// Facebook login request

async function facebookLogin(token) {

    facebookButton.disabled = true;


    try {

        const response = await fetch(
            "/api/auth/facebook",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    token: token
                })
            }
        );


        const data = await response.json();


        if (!response.ok) {

            loginError.textContent =
                data.message || "Facebook login failed";

            facebookButton.disabled = false;

            return;

        }


        window.location.replace("/");


    } catch (error) {

        console.error(error);

        loginError.textContent =
            "Unable to connect to server. Please try again.";

        facebookButton.disabled = false;

    }

}


// Facebook SDK initialization

window.fbAsyncInit = function () {

    FB.init({

        appId: FACEBOOK_APP_ID,

        cookie: true,

        xfbml: true,

        version: "v26.0"

    });

};