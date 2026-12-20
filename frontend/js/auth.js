
const authNav =
    document.getElementById(
        "auth-nav"
    );

const mainNav =
    document.querySelector(
        "header nav"
    );


function isHomePage() {
    return (
        window.location.pathname ===
            "/" ||
        window.location.pathname ===
            "/index.html"
    );
}


function markCurrentPage() {
    if (!mainNav) {
        return;
    }

    const currentPath =
        window.location.pathname;

    mainNav
        .querySelectorAll(
            ":scope > a"
        )
        .forEach(link => {
            const linkPath =
                new URL(link.href).pathname;

            const active =
                linkPath === currentPath;

            link.classList.toggle(
                "active",
                active
            );

            if (active) {
                link.setAttribute(
                    "aria-current",
                    "page"
                );
            } else {
                link.removeAttribute(
                    "aria-current"
                );
            }
        });
}


function showGuestNavigation() {
    if (!authNav) {
        return;
    }

    authNav.textContent = "";

    if (isHomePage() && mainNav) {
        mainNav.hidden = true;
        return;
    }

    if (mainNav) {
        mainNav.hidden = false;
    }

    const loginLink =
        document.createElement("a");

    loginLink.href =
        "/pages/login.html";

    loginLink.textContent =
        "Login";

    authNav.appendChild(loginLink);
}


function showLoggedInNavigation() {
    if (!authNav) {
        return;
    }

    if (mainNav) {
        mainNav.hidden = false;
    }

    authNav.textContent = "";

    const form =
        document.createElement("form");

    form.action = "/logout";
    form.method = "POST";
    form.className = "nav-form";

    const button =
        document.createElement("button");

    button.type = "submit";
    button.className = "nav-button";
    button.textContent = "Logout";

    form.appendChild(button);
    authNav.appendChild(form);

    markCurrentPage();
}


function loadRosterSync() {
    if (document.querySelector(
        'script[data-roster-sync="true"]'
    )) {
        return;
    }

    const script =
        document.createElement("script");

    script.src = "/js/roster-sync.js";
    script.dataset.rosterSync = "true";

    document.body.appendChild(script);
}


async function loadAuth() {
    try {
        const response =
            await fetch("/api/me");

        if (!response.ok) {
            throw new Error("Login status unavailable");
        }

        const data =
            await response.json();

        if (data.loggedIn) {
            showLoggedInNavigation();
            loadRosterSync();
            return;
        }

        showGuestNavigation();
    } catch (error) {
        showGuestNavigation();
    }
}


/* -------------------------------------------------
   LOGIN AND REGISTER FORMS
------------------------------------------------- */

function createAuthMessage(form) {
    const message =
        document.createElement("p");

    message.id = "auth-form-message";
    message.setAttribute("role", "status");
    message.setAttribute("aria-live", "polite");
    message.hidden = true;

    const submitButton =
        form.querySelector('button[type="submit"]');

    form.insertBefore(message, submitButton);
    return message;
}


function showAuthMessage(message, text, success = false) {
    message.textContent = text;
    message.hidden = !text;
    message.classList.toggle("is-success", success);
}


function addPasswordButtons(form) {
    form.querySelectorAll(
        'input[type="password"]'
    ).forEach(input => {
        const button =
            document.createElement("button");

        button.type = "button";
        button.className = "auth-toggle-password";
        button.textContent = "Show";
        button.setAttribute("aria-pressed", "false");
        button.setAttribute("aria-label", "Show " + input.name);

        button.addEventListener("click", () => {
            const visible = input.type === "password";

            input.type = visible ? "text" : "password";
            button.textContent = visible ? "Hide" : "Show";
            button.setAttribute("aria-pressed", String(visible));
            button.setAttribute(
                "aria-label",
                (visible ? "Hide " : "Show ") + input.name
            );
        });

        input.insertAdjacentElement("afterend", button);
    });
}


function setupPasswordFeedback(form) {
    const password =
        form.querySelector('input[name="password"]');

    const confirm =
        form.querySelector('input[name="confirmPassword"]');

    if (!password || !confirm) {
        return;
    }

    const lengthHint =
        document.createElement("p");

    lengthHint.className = "auth-field-hint";
    lengthHint.setAttribute("aria-live", "polite");

    const matchHint =
        document.createElement("p");

    matchHint.className = "auth-field-hint";
    matchHint.setAttribute("aria-live", "polite");

    password.closest(".auth-field").appendChild(lengthHint);
    confirm.closest(".auth-field").appendChild(matchHint);

    function updateHints() {
        const value = password.value;
        const confirmation = confirm.value;

        lengthHint.classList.remove("is-valid", "is-invalid");
        matchHint.classList.remove("is-valid", "is-invalid");

        if (!value) {
            lengthHint.textContent = "At least 8 characters";
        } else if (value.length < 8) {
            lengthHint.textContent =
                value.length + " / 8 characters minimum";
            lengthHint.classList.add("is-invalid");
        } else {
            lengthHint.textContent =
                "Length requirement met · longer passwords are safer";
            lengthHint.classList.add("is-valid");
        }

        if (!confirmation) {
            matchHint.textContent = "Repeat the password to confirm";
        } else if (confirmation === value) {
            matchHint.textContent = "Passwords match";
            matchHint.classList.add("is-valid");
        } else {
            matchHint.textContent = "Passwords do not match";
            matchHint.classList.add("is-invalid");
        }
    }

    password.addEventListener("input", updateHints);
    confirm.addEventListener("input", updateHints);
    updateHints();
}


function setupAuthForm() {
    const form = document.querySelector(
        'form[action="/login"], form[action="/register"]'
    );

    if (!form) {
        return;
    }

    const registering =
        form.getAttribute("action") === "/register";

    const submitButton =
        form.querySelector('button[type="submit"]');

    if (!submitButton) {
        return;
    }

    const message = createAuthMessage(form);
    addPasswordButtons(form);

    if (registering) {
        setupPasswordFeedback(form);
    }

    if (
        !registering &&
        new URLSearchParams(window.location.search).get("registered") === "1"
    ) {
        showAuthMessage(
            message,
            "Registration successful. You can now log in",
            true
        );
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();

        if (submitButton.disabled) {
            return;
        }

        const data = new FormData(form);

        if (registering) {
            const password = String(data.get("password") || "");
            const confirmation = String(data.get("confirmPassword") || "");

            if (password.length < 8) {
                showAuthMessage(message, "Password must contain at least 8 characters");
                form.querySelector('input[name="password"]').focus();
                return;
            }

            if (password !== confirmation) {
                showAuthMessage(message, "Passwords do not match");
                form.querySelector('input[name="confirmPassword"]').focus();
                return;
            }
        }

        const previousLabel = submitButton.textContent;
        submitButton.disabled = true;
        submitButton.textContent = registering ? "Registering..." : "Logging in...";
        showAuthMessage(message, "");

        try {
            const response = await fetch(form.action, {
                method: "POST",
                body: new URLSearchParams(data),
                credentials: "same-origin"
            });

            if (!response.ok) {
                const errorText = response.status >= 500
                    ? "Server error. Please try again"
                    : await response.text();

                showAuthMessage(message, errorText || "Unable to submit form");
                return;
            }

            if (!response.redirected) {
                showAuthMessage(message, "Unexpected server response");
                return;
            }

            if (registering) {
                window.location.assign("/pages/login.html?registered=1");
            } else {
                window.location.assign("/");
            }
        } catch (error) {
            showAuthMessage(message, "Connection problem. Please try again");
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = previousLabel;
        }
    });
}


setupAuthForm();
loadAuth();
