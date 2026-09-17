const editProfileForm =
    document.getElementById("editProfileForm");

const nameInput =
    document.getElementById("name");

const nameError =
    document.getElementById("nameError");

const formMessage =
    document.getElementById("formMessage");

const saveButton =
    document.getElementById("saveButton");


async function loadProfile() {

    try {

        const response = await fetch(
            "/api/users/me"
        );

        const data = await response.json();


        if (response.status === 401) {

            window.location.href = "/login";

            return;
        }


        if (!response.ok) {

            formMessage.textContent =
                data.message ||
                "Unable to load profile.";

            formMessage.style.color = "#d93025";

            return;
        }


        const { user } = data;

        nameInput.value = user.name || "";

    } catch (error) {

        console.error(error);

        formMessage.textContent =
            "Network error. Please try again.";

        formMessage.style.color = "#d93025";
    }
}


editProfileForm.addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();


        nameError.textContent = "";
        formMessage.textContent = "";


        const name = nameInput.value.trim();


        // Client-side validation

        if (!name) {

            nameError.textContent =
                "Name is required.";

            return;
        }


        if (name.length < 2) {

            nameError.textContent =
                "Name must be at least 2 characters.";

            return;
        }


        saveButton.disabled = true;

        saveButton.textContent = "SAVING...";


        try {

            const response = await fetch(
                "/api/users/me",
                {
                    method: "PATCH",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        name: name
                    })
                }
            );


            const data = await response.json();


            if (response.status === 401) {

                window.location.href = "/login";

                return;
            }


            if (!response.ok) {

                formMessage.textContent =
                    data.message ||
                    "Unable to update profile.";

                formMessage.style.color =
                    "#d93025";

                return;
            }


            formMessage.textContent =
                data.message ||
                "Profile updated successfully.";

            formMessage.style.color =
                "#198754";


            setTimeout(function () {

                window.location.href = "/profile";

            }, 800);


        } catch (error) {

            console.error(error);

            formMessage.textContent =
                "Network error. Please try again.";

            formMessage.style.color =
                "#d93025";

        } finally {

            saveButton.disabled = false;

            saveButton.textContent =
                "SAVE CHANGES";
        }

    }
);


loadProfile();