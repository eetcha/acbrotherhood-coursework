
(() => {
    "use strict";

    const pathname = window.location.pathname;
    const page = pathname.split("/").pop().toLowerCase();
    const body = document.body;

    body.classList.add("ac-site");

    if (pathname === "/" || page === "index.html" || !page) {
        body.classList.add("ac-home");
    } else if (page === "login.html" || page === "register.html") {
        body.classList.add("ac-auth");

        // Supports older and newer Login/Register HTML structures.
        const main = document.querySelector("main");
        if (main) main.classList.add("auth-page");
    } else if (page === "missions.html") {
        body.classList.add("ac-missions");
    } else if (page === "brotherhood.html") {
        body.classList.add("ac-brotherhood");
    } else if (page === "network.html") {
        body.classList.add("ac-network");
    } else {
        body.classList.add("ac-other-page");
    }

    const nav = document.querySelector("body > header > nav");
    if (!nav) return;

    nav.querySelectorAll(":scope > a").forEach(link => {
        const target = new URL(link.href, window.location.href).pathname;
        const selected = target === pathname ||
            (pathname === "/index.html" && target === "/");

        if (selected) {
            link.classList.add("active");
            link.setAttribute("aria-current", "page");
        }
    });
})();
