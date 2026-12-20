(() => {
    "use strict";

    const roster = document.getElementById("assassin-list");
    const recruits = document.getElementById("recruit-list");
    if (!roster) return;

    const classNames = {
        "medic": "medic",
        "scout": "scout",
        "infiltrator": "infiltrator",
        "sailor": "sailor",
        "heavy hitter": "heavy-hitter"
    };

    function decorate(root) {
        if (!root) return;
        root.querySelectorAll(".dossier").forEach(card => {
            const label = card.querySelector(".dossier-class");
            if (!label) return;
            const name = label.textContent.trim().toLowerCase();
            const kind = classNames[name] || "other";
            card.dataset.assassinClass = kind;
        });
    }

    function addSummary() {
        const parent = roster.closest(".panel");
        if (!parent || document.getElementById("class-composition")) return;
        const row = document.createElement("div");
        row.id = "class-composition";
        row.className = "class-composition";
        row.setAttribute("aria-label", "Brotherhood class composition");
        roster.before(row);
    }

    function updateSummary() {
        addSummary();
        decorate(roster);
        decorate(recruits);

        const summary = document.getElementById("class-composition");
        if (!summary) return;

        const cards = roster.querySelectorAll(":scope > .dossier");
        const counts = new Map();
        cards.forEach(card => {
            const label = card.querySelector(".dossier-class");
            if (!label) return;
            const name = label.textContent.trim();
            counts.set(name, (counts.get(name) || 0) + 1);
        });

        summary.replaceChildren();
        if (!cards.length || counts.size === 0) return;

        const heading = document.createElement("span");
        heading.className = "class-composition-label";
        heading.textContent = "Classes";
        summary.appendChild(heading);

        [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0])).forEach(([name, count]) => {
            const item = document.createElement("span");
            item.className = "class-composition-item";
            item.dataset.assassinClass = classNames[name.toLowerCase()] || "other";
            item.textContent = name + " " + count;
            summary.appendChild(item);
        });
    }

    new MutationObserver(updateSummary).observe(roster, { childList: true });
    if (recruits) new MutationObserver(() => decorate(recruits)).observe(recruits, { childList: true });
    updateSummary();
})();
