
(() => {
    "use strict";

    const list = document.getElementById("assassin-list");
    const search = document.getElementById("personnel-search");
    const statusFilter = document.getElementById("personnel-status");
    const sort = document.getElementById("personnel-sort");
    const reset = document.getElementById("personnel-reset");
    const count = document.getElementById("personnel-count");
    const empty = document.getElementById("personnel-empty");

    if (!list || !search || !statusFilter || !sort || !reset || !count || !empty) {
        return;
    }

    const originalPositions = new WeakMap();
    const selected = [];
    let nextPosition = 0;
    let lastButton = null;
    let previousOverflow = "";

    const overlay = document.createElement("div");
    overlay.className = "personnel-compare-overlay";
    overlay.hidden = true;
    overlay.innerHTML = `
        <section class="personnel-compare-dialog" role="dialog" aria-modal="true" aria-labelledby="personnel-compare-title" tabindex="-1">
            <div class="personnel-compare-header">
                <h3 id="personnel-compare-title">Compare Assassins</h3>
                <button type="button" class="personnel-compare-close" aria-label="Close comparison">×</button>
            </div>
            <div class="personnel-compare-content"></div>
        </section>
    `;
    document.body.appendChild(overlay);

    const dialog = overlay.querySelector(".personnel-compare-dialog");
    const content = overlay.querySelector(".personnel-compare-content");
    const closeButton = overlay.querySelector(".personnel-compare-close");

    function getCards() {
        return Array.from(list.querySelectorAll(":scope > .dossier"));
    }

    function getDetail(card, label) {
        for (const line of card.querySelectorAll(".data-line")) {
            const name = line.querySelector(".data-label")?.textContent.trim();
            if (name && name.replace(/:$/, "").toLowerCase() === label.toLowerCase()) {
                return line.querySelector("span:last-child")?.textContent.trim() || "-";
            }
        }
        return "-";
    }

    function getStat(card, label) {
        for (const line of card.querySelectorAll(".stat-line")) {
            if (line.firstElementChild?.textContent.trim().toLowerCase() === label.toLowerCase()) {
                return Number(line.querySelector(".stat-value")?.textContent) || 0;
            }
        }
        return 0;
    }

    function readCard(card) {
        const name = card.querySelector("h3")?.textContent.trim() || "Unknown Assassin";
        const assassinClass = card.querySelector(".dossier-class")?.textContent.trim() || "-";
        const status = card.querySelector(".status-label")?.textContent.trim() || "Unknown";
        const level = Number(card.querySelector(".level-line > span:first-child strong")?.textContent) || 1;
        const experience = Number(card.querySelector(".level-line > span:nth-child(2) strong")?.textContent.replace(/[^\d]/g, "")) || 0;
        const trait = getDetail(card, "Trait");
        const weakness = getDetail(card, "Weakness");

        return {
            name, assassinClass, status, level, experience, trait, weakness,
            combat: getStat(card, "Combat"),
            stealth: getStat(card, "Stealth"),
            agility: getStat(card, "Agility"),
            searchText: [name, assassinClass, status, trait, weakness].join(" ").toLowerCase()
        };
    }

    function matchesStatus(status) {
        const value = status.toLowerCase();
        const filter = statusFilter.value;

        if (filter === "all") return true;
        if (filter === "busy") {
            return value !== "available" && value !== "injured" && value !== "missing";
        }
        return value === filter;
    }

    function compareCards(first, second) {
        if (sort.value === "original") {
            return originalPositions.get(first) - originalPositions.get(second);
        }

        const a = readCard(first);
        const b = readCard(second);

        if (sort.value === "level") {
            return b.level - a.level || a.name.localeCompare(b.name);
        }
        if (sort.value === "experience") {
            return b.experience - a.experience || a.name.localeCompare(b.name);
        }
        if (sort.value === "class") {
            return a.assassinClass.localeCompare(b.assassinClass) || a.name.localeCompare(b.name);
        }
        return a.name.localeCompare(b.name);
    }

    function makeCell(value, highlighted = false) {
        const cell = document.createElement("td");
        cell.textContent = String(value);
        if (highlighted) cell.className = "personnel-higher";
        return cell;
    }

    function showComparison() {
        const a = readCard(selected[0]);
        const b = readCard(selected[1]);

        const table = document.createElement("table");
        table.className = "personnel-compare-table";

        const thead = document.createElement("thead");
        const heading = document.createElement("tr");

        ["Attribute", a.name, b.name].forEach(text => {
            const cell = document.createElement("th");
            cell.scope = "col";
            cell.textContent = text;
            heading.appendChild(cell);
        });

        thead.appendChild(heading);
        table.appendChild(thead);

        const tbody = document.createElement("tbody");

        const rows = [
            ["Class", "assassinClass"],
            ["Status", "status"],
            ["Level", "level", true],
            ["Experience", "experience", true],
            ["Combat", "combat", true],
            ["Stealth", "stealth", true],
            ["Agility", "agility", true],
            ["Trait", "trait"],
            ["Weakness", "weakness"]
        ];

        rows.forEach(([label, key, numeric]) => {
            const row = document.createElement("tr");
            const th = document.createElement("th");

            th.scope = "row";
            th.textContent = label;
            row.appendChild(th);

            row.append(
                makeCell(a[key], numeric && a[key] > b[key]),
                makeCell(b[key], numeric && b[key] > a[key])
            );

            tbody.appendChild(row);
        });

        table.appendChild(tbody);
        content.replaceChildren(table);

        previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        overlay.hidden = false;
        closeButton.focus();
    }

    function closeComparison() {
        if (overlay.hidden) return;

        overlay.hidden = true;
        document.body.style.overflow = previousOverflow;
        selected.length = 0;
        updateCompareButtons(getCards());

        if (lastButton && lastButton.isConnected) {
            lastButton.focus();
        }
    }

    function toggleComparison(card, button) {
        const index = selected.indexOf(card);

        if (index !== -1) {
            selected.splice(index, 1);
        } else if (selected.length < 2) {
            selected.push(card);
        }

        lastButton = button;
        updateCompareButtons(getCards());

        if (selected.length === 2) {
            showComparison();
        }
    }

    function addCompareButton(card) {
        if (card.querySelector(".personnel-compare-button")) return;

        const button = document.createElement("button");
        button.type = "button";
        button.className = "personnel-compare-button";
        button.textContent = "+ Compare";

        button.addEventListener("click", () => toggleComparison(card, button));

        (card.querySelector(".dossier-body") || card).appendChild(button);
    }

    function updateCompareButtons(cards) {
        cards.forEach(card => {
            const button = card.querySelector(".personnel-compare-button");
            if (!button) return;

            const active = selected.includes(card);

            button.textContent = active ? "✓ Selected" : "+ Compare";
            button.classList.toggle("is-selected", active);
            button.setAttribute("aria-pressed", String(active));
            button.setAttribute("aria-label", (active ? "Remove " : "Compare ") + readCard(card).name);
        });
    }

    function refreshPersonnel() {
        const cards = getCards();
        const query = search.value.trim().toLowerCase();
        let visible = 0;

        for (let i = selected.length - 1; i >= 0; i--) {
            if (!cards.includes(selected[i])) {
                selected.splice(i, 1);
                if (!overlay.hidden) closeComparison();
            }
        }

        cards.forEach(card => {
            if (!originalPositions.has(card)) {
                originalPositions.set(card, nextPosition++);
            }

            addCompareButton(card);

            const data = readCard(card);
            const shown = data.searchText.includes(query) && matchesStatus(data.status);

            card.classList.toggle("personnel-hidden", !shown);

            if (shown) visible++;
        });

        const sorted = [...cards].sort(compareCards);

        if (sorted.some((card, index) => card !== cards[index])) {
            observer.disconnect();
            sorted.forEach(card => list.appendChild(card));
            observer.observe(list, { childList: true });
        }

        updateCompareButtons(cards);
        count.textContent = "Showing " + visible + " of " + cards.length + " Assassins";
        empty.hidden = cards.length === 0 || visible > 0;
    }

    closeButton.addEventListener("click", closeComparison);

    overlay.addEventListener("click", event => {
        if (event.target === overlay) closeComparison();
    });

    document.addEventListener("keydown", event => {
        if (overlay.hidden) return;

        if (event.key === "Escape") {
            event.preventDefault();
            closeComparison();
        } else if (event.key === "Tab") {
            const focusable = Array.from(dialog.querySelectorAll("button:not([disabled])"));
            if (!focusable.length) return;

            const first = focusable[0];
            const last = focusable[focusable.length - 1];

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }
    });

    const observer = new MutationObserver(refreshPersonnel);
    observer.observe(list, { childList: true });

    search.addEventListener("input", refreshPersonnel);
    statusFilter.addEventListener("change", refreshPersonnel);
    sort.addEventListener("change", refreshPersonnel);

    reset.addEventListener("click", () => {
        search.value = "";
        statusFilter.value = "all";
        sort.value = "original";
        selected.length = 0;
        refreshPersonnel();
        search.focus();
    });

    refreshPersonnel();
})();
