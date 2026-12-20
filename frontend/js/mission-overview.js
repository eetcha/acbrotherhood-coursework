(() => {
    "use strict";

    const summary = document.getElementById("mission-summary");
    const resources = document.getElementById("resource-summary");
    const operations = document.querySelector(".operations-grid");
    const contracts = document.querySelector(".mission-board-panel");
    const map = document.querySelector(".world-map-panel");
    const history = document.querySelector(".history-section");
    const alerts = document.getElementById("mission-alerts");

    if (!summary || !resources || !operations || !contracts || !map || !history) {
        return;
    }

    operations.id = operations.id || "mission-operations-section";
    contracts.id = contracts.id || "mission-contracts-section";
    map.id = map.id || "mission-map-section";
    history.id = history.id || "mission-history-section";

    // Keep both recovery lists and their original IDs.
    const recovery = document.getElementById("recovery-section");
    const activeBlock = recovery?.querySelector(".recovery-active-block");

    if (recovery && activeBlock && !document.getElementById("active-recovery-section")) {
        const activePanel = document.createElement("section");
        activePanel.id = "active-recovery-section";
        activePanel.className = "panel recovery-operations-panel";

        const panelHeading = document.createElement("div");
        panelHeading.className = "section-heading";

        const panelTitle = document.createElement("h2");
        panelTitle.textContent = "Active recovery operations";
        panelHeading.appendChild(panelTitle);

        activeBlock.querySelector(".recovery-active-heading")?.remove();
        activePanel.append(panelHeading, activeBlock);
        operations.appendChild(activePanel);
    }

    operations.classList.add("operations-three-column");

    const overview = document.createElement("section");
    overview.className = "mission-overview";
    overview.setAttribute("aria-label", "Operations overview");

    const heading = document.createElement("div");
    heading.className = "mission-overview-heading";

    const title = document.createElement("h2");
    title.textContent = "Operations overview";

    const shortcuts = document.createElement("nav");
    shortcuts.className = "mission-overview-links";
    shortcuts.setAttribute("aria-label", "Jump to a section");

    const links = [
        ["Operations", "mission-operations-section"],
        ["Contracts", "mission-contracts-section"],
        ["Map", "mission-map-section"],
        ["History", "mission-history-section"]
    ];

    links.forEach(([label, id]) => {
        const link = document.createElement("a");
        link.href = "#" + id;
        link.textContent = label;
        shortcuts.appendChild(link);
    });

    heading.append(title, shortcuts);
    overview.appendChild(heading);

    const cards = document.createElement("div");
    cards.className = "mission-overview-cards";

    const counters = [
        ["In progress", "active-missions", "mission-operations-section"],
        ["Needs recovery", "recovery-options", "recovery-section"],
        ["Recovering", "active-recoveries", "active-recovery-section"],
        ["Contracts ready", "mission-board-count", "mission-contracts-section"]
    ];

    const values = new Map();

    counters.forEach(([label, sourceId, targetId]) => {
        const card = document.createElement("a");
        card.className = "mission-overview-card";
        card.href = "#" + targetId;

        const name = document.createElement("span");
        name.className = "mission-overview-card-label";
        name.textContent = label;

        const value = document.createElement("strong");
        value.textContent = "…";
        value.setAttribute("aria-label", label + ": loading");

        const hint = document.createElement("span");
        hint.className = "mission-overview-card-hint";
        hint.textContent = "View section";

        card.append(name, value, hint);
        cards.appendChild(card);
        values.set(sourceId, { value, card, label });
    });

    overview.appendChild(cards);

    const resourceBar = document.createElement("div");
    resourceBar.className = "mission-overview-resource-bar";

    const resourceTitle = document.createElement("div");
    resourceTitle.className = "mission-overview-resource-heading";

    const resourceLabel = document.createElement("strong");
    resourceLabel.textContent = "Mission items";

    const networkTotals = document.createElement("span");
    networkTotals.className = "mission-overview-network-totals";
    networkTotals.textContent = "Network supplies: … · Intel: …";

    resourceTitle.append(resourceLabel, networkTotals);
    resourceBar.append(resourceTitle, resources);
    overview.appendChild(resourceBar);

    // Page order: bureau, overview, status panels, contracts, map, history.
    // Move the original elements, not copies, so all event handlers keep working.
    summary.after(overview);

    if (alerts) {
        overview.after(alerts);
        alerts.after(operations);
    } else {
        overview.after(operations);
    }

    operations.after(contracts);
    contracts.after(map);
    map.after(history);

    function countEntries(sourceId) {
        const container = document.getElementById(sourceId);
        if (!container) return null;

        if (sourceId === "mission-board-count") {
            const text = container.textContent.trim();
            const match = text.match(/(\d+)\s+(?:ready|available|contracts?)\b/i);
            if (match) return Number(match[1]);
            if (/unavailable|error|failed to load/i.test(text)) return null;
            return undefined;
        }

        const rows = container.querySelectorAll(".operation-row");
        if (rows.length) return rows.length;

        const text = container.textContent.trim();
        if (/unable|error|failed to load/i.test(text)) return null;
        if (/^no\s/i.test(text)) return 0;
        return undefined;
    }

    function updateCounters() {
        values.forEach(({ value, card, label }, sourceId) => {
            const count = countEntries(sourceId);
            value.textContent = count === undefined ? "…" : count === null ? "–" : String(count);
            value.setAttribute("aria-label", label + ": " + (typeof count === "number" ? count : "unavailable"));
            card.classList.toggle("has-items", typeof count === "number" && count > 0);
            card.classList.toggle("is-empty", count === 0);
        });
    }

    ["active-missions", "recovery-options", "active-recoveries", "mission-board-count"].forEach(id => {
        const element = document.getElementById(id);
        if (!element) return;

        new MutationObserver(updateCounters).observe(element, {
            childList: true,
            subtree: true,
            characterData: true
        });
    });

    async function updateNetworkTotals() {
        try {
            const response = await fetch("/api/network", { cache: "no-store" });
            if (!response.ok) throw new Error("Network status unavailable");
            const data = await response.json();
            const supplies = Number(data.supplies);
            const intel = Number(data.intel);

            networkTotals.textContent = "Network supplies: " +
                (Number.isFinite(supplies) ? supplies : "–") +
                " · Intel: " +
                (Number.isFinite(intel) ? intel : "–");
        } catch (error) {
            networkTotals.textContent = "Network supplies: unavailable";
        }
    }

    // Leaflet listens for window resize and can recalculate after the map moves.
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            window.dispatchEvent(new Event("resize"));
        });
    });

    updateCounters();
    updateNetworkTotals();

    setInterval(() => {
        if (document.visibilityState === "visible") updateNetworkTotals();
    }, 30000);

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") updateNetworkTotals();
    });

    /* Assign team opens in a dialog so contract cards keep their height. */
    function setupTeamDialog() {
        const board = document.getElementById("mission-contracts-section");
        const missionList = document.getElementById("mission-list");
        if (!board || !missionList) return;

        const overlay = document.createElement("div");
        overlay.className = "mission-team-overlay";
        overlay.hidden = true;

        const dialog = document.createElement("section");
        dialog.className = "mission-team-dialog";
        dialog.setAttribute("role", "dialog");
        dialog.setAttribute("aria-modal", "true");
        dialog.setAttribute("aria-labelledby", "mission-team-title");
        dialog.setAttribute("aria-describedby", "mission-team-subtitle");

        const header = document.createElement("div");
        header.className = "mission-team-dialog-header";

        const heading = document.createElement("div");
        const title = document.createElement("h2");
        title.id = "mission-team-title";
        title.textContent = "Assign team";

        const subtitle = document.createElement("p");
        subtitle.id = "mission-team-subtitle";

        heading.append(title, subtitle);

        const closeButton = document.createElement("button");
        closeButton.type = "button";
        closeButton.className = "mission-team-dialog-close";
        closeButton.setAttribute("aria-label", "Close team selection");
        closeButton.textContent = "×";

        header.append(heading, closeButton);

        const count = document.createElement("div");
        count.className = "mission-team-selection-count";
        count.setAttribute("aria-live", "polite");

        const content = document.createElement("div");
        content.className = "mission-team-dialog-content";
        dialog.append(header, count, content);
        overlay.appendChild(dialog);
        document.body.appendChild(overlay);

        let active = null;
        let oldFocus = null;

        function updateSelected() {
            if (!active) return;
            const selected = active.form.querySelectorAll(
                'input[name="assassin_ids"]:checked'
            ).length;
            count.textContent = "Team members: " + selected + " / 3";
        }

        function closeDialog() {
            if (!active) return;

            const { details, form } = active;
            active = null;
            overlay.hidden = true;
            document.body.classList.remove("mission-team-dialog-open");

            if (details.isConnected) {
                details.appendChild(form);
                details.open = false;
            } else {
                form.remove();
            }

            if (oldFocus && oldFocus.isConnected) oldFocus.focus();
            oldFocus = null;
        }

        function openDialog(details) {
            const form = details.querySelector(":scope > form");
            if (!form) return;
            if (active) closeDialog();

            oldFocus = details.querySelector("summary");
            const mission = details.closest(".mission-page-card")
                ?.querySelector(".contract-title-row h3")
                ?.textContent.trim() || "Choose 1 to 3 Assassins";

            subtitle.textContent = mission;
            active = { details, form };
            details.open = false;

            // Move the original form with all its listeners, not a copy.
            content.appendChild(form);
            overlay.hidden = false;
            document.body.classList.add("mission-team-dialog-open");
            updateSelected();
            closeButton.focus();
        }

        board.addEventListener("click", event => {
            const summary = event.target.closest("details.team-picker > summary");
            if (!summary || !board.contains(summary)) return;

            event.preventDefault();
            openDialog(summary.parentElement);
        });

        closeButton.addEventListener("click", closeDialog);
        overlay.addEventListener("click", event => {
            if (event.target === overlay) closeDialog();
        });

        content.addEventListener("change", event => {
            if (event.target.matches('input[name="assassin_ids"]')) {
                updateSelected();
            }
        });

        document.addEventListener("keydown", event => {
            if (!active) return;

            if (event.key === "Escape") {
                event.preventDefault();
                closeDialog();
                return;
            }

            if (event.key !== "Tab") return;
            const focusable = [...dialog.querySelectorAll(
                'button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href]'
            )].filter(element => element.getClientRects().length > 0);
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
        });

        // Close if a successful dispatch refreshes the contract board.
        new MutationObserver(() => {
            if (active && !active.details.isConnected) closeDialog();
        }).observe(missionList, { childList: true, subtree: true });
    }

    setupTeamDialog();
})();
