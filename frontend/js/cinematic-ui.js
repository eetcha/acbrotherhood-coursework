
(() => {
    "use strict";

    // The existing page scripts still load the data and handle all actions.
    const pathname = window.location.pathname;
    const isMissions = pathname.endsWith("/missions.html");
    const isBrotherhood = pathname.endsWith("/brotherhood.html");

    if (!isMissions && !isBrotherhood) return;

    document.body.classList.add("ac-cinematic");
    document.body.classList.add(isMissions ? "ac-missions" : "ac-brotherhood");

    const intro = document.querySelector("main > .page-intro");

    if (intro && !intro.querySelector(".ac-eyebrow")) {
        const eyebrow = document.createElement("span");
        eyebrow.className = "ac-eyebrow";
        eyebrow.textContent = "Brotherhood";
        intro.prepend(eyebrow);
    }

    if (!isBrotherhood) return;

    // Keep the class overview above the personnel count.
    const classSummary = document.getElementById("class-composition");
    const count = document.getElementById("personnel-count");

    if (classSummary && count) {
        count.before(classSummary);
    }

    const roster = document.getElementById("assassin-list");
    if (!roster) return;

    function addPortraits() {
        roster.querySelectorAll(":scope > .dossier").forEach(card => {
            if (card.querySelector(".ac-portrait")) return;

            const name = card.querySelector("h3")?.textContent.trim() || "Assassin";
            const initials = name.split(/\s+/).slice(0, 2)
                .map(part => part.charAt(0).toUpperCase()).join("");

            const portrait = document.createElement("div");
            portrait.className = "ac-portrait";
            portrait.setAttribute("aria-hidden", "true");

            // Placeholder hood silhouette, never a random person's photograph.
            portrait.innerHTML = `
                <svg viewBox="0 0 82 92" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M11 90 Q9 65 23 51 L23 26 Q25 7 42 5 Q59 7 60 26 L60 51 Q75 64 72 90Z"
                        fill="#a8a49a" stroke="#d6d0c2" stroke-width="1.6"/>
                    <path d="M23 51 Q14 67 14 91 H69 Q66 65 60 51 L49 70 L32 69Z" fill="#3a4144"/>
                    <path d="M30 29 Q34 17 42 13 Q51 18 54 29 L59 49 L47 55 L36 55 L24 48Z"
                        fill="#e0dcd2" stroke="#938e87" stroke-width="1"/>
                    <path d="M29 32 Q42 48 55 32 L52 53 L43 66 L32 53Z" fill="#2e3030"/>
                    <path d="M32 49 Q42 55 51 49" stroke="#92877e" stroke-width="1.4"/>
                    <path d="M24 49 L36 66 L41 77 M59 49 L49 66 L43 77" stroke="#c5bfb3" stroke-width="2"/>
                    <path d="M17 77 L29 70 M65 77 L54 70" stroke="#a52b32" stroke-width="3"/>
                </svg>
            `;

            const letters = document.createElement("span");
            letters.className = "ac-portrait-initials";
            letters.textContent = initials;
            portrait.appendChild(letters);
            card.prepend(portrait);
        });
    }

    // Personnel cards are re-created after recruitment/training actions.
    const observer = new MutationObserver(addPortraits);
    observer.observe(roster, { childList: true });
    addPortraits();
})();
