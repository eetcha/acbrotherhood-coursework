const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const jsFile = path.join(__dirname, "frontend", "js", "mission-overview.js");
const cssFile = path.join(__dirname, "frontend", "css", "mission-overview.css");

const dialogJS = String.raw`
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
`;
const dialogCSS = String.raw`
/* -------------------------------------------------
   ASSIGN TEAM DIALOG
   Team selection does not expand contract cards.
------------------------------------------------- */

body.ac-missions.mission-team-dialog-open {
    overflow: hidden;
}

body.ac-missions .mission-board-panel .team-picker > summary {
    cursor: pointer;
}

body.ac-missions .mission-board-panel .team-picker > summary:focus-visible {
    outline: 2px solid #a32029;
    outline-offset: -3px;
}

.mission-team-overlay[hidden] {
    display: none !important;
}

.mission-team-overlay {
    position: fixed;
    z-index: 11050;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 16px;
    background: rgba(14, 22, 27, .63);
    backdrop-filter: blur(2px);
}

.mission-team-dialog {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    width: min(600px, 100%);
    max-height: min(92vh, 760px);
    max-height: min(92dvh, 760px);
    overflow: hidden;
    border: 1px solid #c9cfcb;
    border-top: 4px solid #a32029;
    border-radius: 7px;
    color: #253039;
    background: #fcfbf8;
    box-shadow: 0 24px 70px rgba(0, 0, 0, .28);
}

.mission-team-dialog-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 14px;
    padding: 15px 19px 12px;
    background: #f6f6f3;
    border-bottom: 1px solid #d8ddda;
}

.mission-team-dialog-header h2 {
    margin: 0 0 4px;
    color: #242a30;
    font-family: Bahnschrift, "Segoe UI Semibold", "Segoe UI", Arial, sans-serif;
    font-size: 22px;
    font-weight: 700;
}

.mission-team-dialog-header p {
    margin: 0;
    color: #647079;
    font-size: 13px;
    line-height: 1.4;
}

.mission-team-dialog-close {
    display: grid;
    flex: 0 0 33px;
    place-items: center;
    width: 33px;
    height: 33px;
    min-width: 0;
    min-height: 0;
    padding: 0;
    margin: 0;
    border: 1px solid #cbd1ce;
    border-radius: 4px;
    background: #fff;
    color: #3b454b;
    font-size: 23px;
    line-height: 1;
    cursor: pointer;
}

.mission-team-dialog-close:hover {
    background: #ecebea;
}

.mission-team-selection-count {
    padding: 9px 19px;
    border-bottom: 1px solid #e1e4e1;
    color: #526067;
    font-size: 12px;
    font-weight: 650;
}

.mission-team-dialog-content {
    min-height: 0;
    padding: 14px 19px 18px;
    overflow-y: auto;
    overscroll-behavior: contain;
}

.mission-team-dialog-content > form {
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: 100%;
    margin: 0;
    padding: 0;
}

.mission-team-dialog .team-options {
    display: grid;
    gap: 7px;
    max-height: min(33vh, 270px) !important;
    max-height: min(33dvh, 270px) !important;
    min-height: 0;
    margin: 0;
    padding: 0 5px 0 0;
    overflow-y: auto;
    scrollbar-color: #a8b1ad #f2f3f0;
}

.mission-team-dialog .team-option {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin: 0;
    padding: 10px 12px;
    border: 1px solid #dce1dd;
    border-radius: 4px;
    background: #f7f8f6;
}

.mission-team-dialog .team-option:hover {
    border-color: #bcc9bf;
    background: #f0f3f0;
}

.mission-team-dialog .team-option:has(input:checked) {
    border-color: #84a78b;
    background: #e9f1eb;
    box-shadow: inset 3px 0 #4c8059;
}

.mission-team-dialog .team-option input[type="checkbox"] {
    flex: 0 0 auto;
    margin: 3px 0 0;
    accent-color: #3e7555;
}

.mission-team-dialog .team-option-name {
    color: #243138;
    font-size: 13px;
    font-weight: 700;
}

.mission-team-dialog .team-option-stats,
.mission-team-dialog .assassin-fit {
    font-size: 11px;
    line-height: 1.4;
}

.mission-team-dialog .mission-resource-picker {
    margin: 0;
    padding: 11px 12px;
    border: 1px solid #dfd8c9;
    border-left: 3px solid #b28a42;
    border-radius: 4px;
    background: #f6f2ea;
}

.mission-team-dialog .mission-resource-picker select {
    width: 100%;
    min-height: 37px;
    margin: 5px 0;
}

.mission-team-dialog .chance-box {
    max-height: 160px;
    margin: 0;
    padding: 11px 12px;
    overflow-y: auto;
    border-left: 3px solid #b28a42;
    border-radius: 4px;
    background: #f4f2ed;
    color: #2c3940;
    font-size: 12px;
}

.mission-team-dialog .chance-total {
    color: #263238;
    font-size: 15px;
    font-weight: 750;
}

.mission-team-dialog-content > form > button[type="submit"] {
    width: 100%;
    min-height: 42px;
    margin: 0;
    padding: 10px 14px;
    border: 1px solid #8e1e29;
    border-radius: 4px;
    color: #fff;
    background: #a2222f;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
}

.mission-team-dialog-content > form > button[type="submit"]:hover:not(:disabled) {
    background: #801c26;
}

.mission-team-dialog-content > form > button[type="submit"]:disabled {
    border-color: #c9cfcb;
    color: #79817d;
    background: #e3e5e2;
    cursor: not-allowed;
}

@media (max-width: 600px) {
    .mission-team-dialog {
        max-height: 94vh;
        max-height: 94dvh;
    }

    .mission-team-dialog-header {
        padding: 13px 14px 11px;
    }

    .mission-team-dialog-content {
        padding: 12px 14px;
    }

    .mission-team-dialog .team-options {
        max-height: 30vh !important;
        max-height: 30dvh !important;
    }
}
`;

try {
    if (!fs.existsSync(jsFile) || !fs.existsSync(cssFile)) {
        throw new Error("Expected mission-overview.js and mission-overview.css in frontend");
    }

    const oldJS = fs.readFileSync(jsFile, "utf8");
    const oldCSS = fs.readFileSync(cssFile, "utf8");
    const jsEOL = oldJS.includes("\r\n") ? "\r\n" : "\n";
    const cssEOL = oldCSS.includes("\r\n") ? "\r\n" : "\n";
    const source = oldJS.replace(/\r\n/g, "\n");

    const jsInstalled = source.includes("function setupTeamDialog() {");
    const cssInstalled = oldCSS.includes("ASSIGN TEAM DIALOG");

    if (jsInstalled !== cssInstalled) {
        throw new Error("Partial update detected; no files changed");
    }
    if (jsInstalled) {
        console.log("Team dialog already installed; no changes needed");
        process.exit(0);
    }

    if (!/\}\)\(\);\s*$/.test(source)) {
        throw new Error("Unexpected end of mission-overview.js; no files changed");
    }

    // Append the function inside the existing IIFE, without rewriting the other functions.
    const newJS = source.replace(/\}\)\(\);\s*$/, dialogJS + "\n})();\n")
        .replace(/\n/g, jsEOL);
    const newCSS = (oldCSS.trimEnd() + "\n\n" + dialogCSS.trim() + "\n")
        .replace(/\r?\n/g, cssEOL);

    fs.accessSync(jsFile, fs.constants.W_OK);
    fs.accessSync(cssFile, fs.constants.W_OK);

    const temp = path.join(__dirname, "frontend", "js", ".mission-dialog-check.js");
    try {
        fs.writeFileSync(temp, newJS, "utf8");
        execFileSync(process.execPath, ["--check", temp], { stdio: "pipe" });
    } finally {
        if (fs.existsSync(temp)) fs.unlinkSync(temp);
    }

    const jsBackup = jsFile + ".before-team-dialog.bak";
    const cssBackup = cssFile + ".before-team-dialog.bak";
    if (!fs.existsSync(jsBackup)) fs.copyFileSync(jsFile, jsBackup);
    if (!fs.existsSync(cssBackup)) fs.copyFileSync(cssFile, cssBackup);

    try {
        fs.writeFileSync(jsFile, newJS, "utf8");
        fs.writeFileSync(cssFile, newCSS, "utf8");
    } catch (error) {
        // Avoid leaving only one of the two files updated.
        fs.writeFileSync(jsFile, oldJS, "utf8");
        fs.writeFileSync(cssFile, oldCSS, "utf8");
        throw error;
    }

    console.log("Updated frontend/js/mission-overview.js");
    console.log("Updated frontend/css/mission-overview.css");
    console.log("Assign team now opens a compact dialog");
    console.log("Original files saved as .before-team-dialog.bak");
    console.log("Syntax check passed");
} catch (error) {
    console.error("No update completed: " + error.message);
    console.error("Check Out both files in P4V if they are Read-only");
    process.exitCode = 1;
}
