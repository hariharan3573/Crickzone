window.addEventListener("pageshow", async function (event) {
    if (!event.persisted) {
        return;
    }

    try {
        const response = await fetch("/session");
        const data = await response.json();

        if (!data.userId) {
            window.location.href = "/login";
        }
    } catch (error) {
        window.location.href = "/login";
    }
});