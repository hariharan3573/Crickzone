async function checkSession(expectedRole) {

    try {

        const response = await fetch("/session", {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store",
            headers: {
                "Cache-Control": "no-cache"
            }
        });


        if (!response.ok) {
            redirectToLogin(expectedRole);
            return false;
        }


        const result = await response.json();


        /*
        No active session
        */

        if (!result.isLoggedIn) {

            redirectToLogin(expectedRole);

            return false;
        }


        /*
        Wrong role
        */

        if (
            expectedRole &&
            result.role !== expectedRole
        ) {

            redirectToLogin(expectedRole);

            return false;
        }


        return true;

    } catch (error) {

        console.error(
            "Session check failed:",
            error
        );

        return false;
    }
}


function redirectToLogin(expectedRole) {

    if (expectedRole === "admin") {

        window.location.replace("/admin/login");

    } else {

        window.location.replace("/login");
    }
}


/*
==================================================
NORMAL PAGE LOAD
==================================================
*/

document.addEventListener(
    "DOMContentLoaded",
    async () => {

        const expectedRole =
            document.body.dataset.authRole;

        if (!expectedRole) {
            return;
        }

        await checkSession(expectedRole);
    }
);


/*
==================================================
BROWSER BACK / FORWARD
==================================================
*/

window.addEventListener(
    "pageshow",
    async () => {

        const expectedRole =
            document.body.dataset.authRole;

        if (!expectedRole) {
            return;
        }

        await checkSession(expectedRole);
    }
);