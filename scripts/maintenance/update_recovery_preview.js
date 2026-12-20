
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const file = path.join(__dirname, "frontend", "js", "missions.js");
const backup = file + ".before-recovery-preview.bak";

function once(source, oldText, newText, label) {
    const first = source.indexOf(oldText);

    if (first < 0 || source.indexOf(oldText, first + 1) >= 0) {
        throw new Error(label + ": expected exactly one match");
    }

    return source.slice(0, first) +
        newText +
        source.slice(first + oldText.length);
}

try {
    const original = fs.readFileSync(file, "utf8");
    const eol = original.includes("\r\n") ? "\r\n" : "\n";
    const source = original.replace(/\r\n/g, "\n");

    if (source.includes("let recoveryPreviewRequest = 0;")) {
        console.log("Recovery preview fix is already installed");
        process.exit(0);
    }

    const start = source.indexOf("function loadRecoveryOptions() {");
    const end = source.indexOf("function loadActiveRecoveries() {", start);

    if (
        start < 0 ||
        end < 0 ||
        source.indexOf("function loadRecoveryOptions() {", start + 1) >= 0
    ) {
        throw new Error("Cannot isolate Recovery Options safely");
    }

    let section = source.slice(start, end);

    const oldStart =
        '                        select.addEventListener(\n' +
        '                            "change",';

    const oldEnd =
        '                        const button =\n' +
        '                            document.createElement(';

    const changeStart = section.indexOf(oldStart);
    const changeEnd = section.indexOf(oldEnd, changeStart);

    if (
        changeStart < 0 ||
        changeEnd <= changeStart ||
        section.indexOf(oldStart, changeStart + 1) >= 0
    ) {
        throw new Error("Cannot identify the original recovery chance handler");
    }

    const newHandler = `
                        let recoveryPreviewRequest = 0;
                        let recoveryRiskReady = false;

                        select.addEventListener("change", async () => {
                            const requestNumber = ++recoveryPreviewRequest;
                            const helperId = select.value;

                            recoveryRiskReady = false;
                            button.disabled = true;

                            if (!helperId) {
                                chance.textContent = "Choose personnel";
                                return;
                            }

                            chance.textContent = "Calculating recovery risk...";

                            try {
                                const response = await fetch(
                                    "/api/recovery-chance/" + target.id + "/" + helperId,
                                    { cache: "no-store" }
                                );

                                if (!response.ok) {
                                    throw new Error("Recovery unavailable");
                                }

                                const result = await response.json();

                                if (
                                    requestNumber !== recoveryPreviewRequest ||
                                    helperId !== select.value
                                ) {
                                    return;
                                }

                                if (
                                    !Number.isFinite(Number(result.chance)) ||
                                    Number(result.chance) <= 0
                                ) {
                                    throw new Error("Invalid recovery chance");
                                }

                                chance.textContent =
                                    "Success " + result.chance +
                                    "% · " + formatDuration(result.duration_seconds) +
                                    " · death risk " + result.helper_death_chance +
                                    "% · injury risk " + result.helper_injury_chance + "%";

                                recoveryRiskReady = true;
                                button.disabled = false;

                            } catch (error) {
                                if (
                                    requestNumber !== recoveryPreviewRequest ||
                                    helperId !== select.value
                                ) {
                                    return;
                                }

                                chance.textContent = "Recovery unavailable";
                                recoveryRiskReady = false;
                                button.disabled = true;
                            }
                        });

`;

    section =
        section.slice(0, changeStart) +
        newHandler +
        section.slice(changeEnd);

    const oldButton = `                        button.textContent =
                            treatment
                                ? "Begin Treatment"
                                : "Begin Rescue";
`;

    const newButton = oldButton + `
                        button.disabled = true;

                        let startingRecovery = false;

                        form.addEventListener("submit", event => {
                            if (
                                startingRecovery ||
                                !recoveryRiskReady ||
                                button.disabled ||
                                !select.value
                            ) {
                                event.preventDefault();
                                return;
                            }

                            startingRecovery = true;
                            button.disabled = true;
                            button.textContent = treatment
                                ? "Starting treatment..."
                                : "Starting rescue...";
                        });
`;

    section = once(
        section,
        oldButton,
        newButton,
        "Recovery submit guard"
    );

    const updated = (
        source.slice(0, start) +
        section +
        source.slice(end)
    ).replace(/\n/g, eol);

    const check = path.join(__dirname, ".recovery-preview-check.js");

    try {
        fs.writeFileSync(check, updated, "utf8");

        execFileSync(
            process.execPath,
            ["--check", check],
            { stdio: "pipe" }
        );
    } finally {
        if (fs.existsSync(check)) {
            fs.unlinkSync(check);
        }
    }

    if (!fs.existsSync(backup)) {
        fs.copyFileSync(file, backup);
    }

    fs.writeFileSync(file, updated, "utf8");

    console.log("Updated frontend/js/missions.js");
    console.log("Recovery chance previews now ignore outdated responses");
    console.log("Recovery submit stays disabled until the current chance is loaded");
    console.log("Backup: frontend/js/missions.js.before-recovery-preview.bak");
    console.log("Syntax check passed");
    console.log(
        "Lines: " +
        original.split(/\r?\n/).length +
        " -> " +
        updated.split(/\r?\n/).length
    );

} catch (error) {
    console.error("No files changed: " + error.message);
    process.exitCode = 1;
}
