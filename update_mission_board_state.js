
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const file = path.join(__dirname, "frontend", "js", "missions.js");
const backup = file + ".before-board-state.bak";

const before = `    const usedTitles =
        new Set(
            getUsedMissionTitles()
        );

    const availableMissions =
        missions.filter(
            mission =>
                !usedTitles.has(
                    mission.title
                )
        );`;

const after = `    const availableMissions =
        missions.filter(
            mission =>
                !mission.used_this_board
        );`;

try {
    const original = fs.readFileSync(file, "utf8");
    const lineEnding = original.includes("\r\n") ? "\r\n" : "\n";
    const source = original.replace(/\r\n/g, "\n");

    if (source.includes(after)) {
        console.log("Mission board fix is already installed");
        process.exit(0);
    }

    const start = source.indexOf("function createMissionGroups(");
    const end = source.indexOf("function updateMissionBoardClock(", start);

    if (start < 0 || end <= start) {
        throw new Error("Cannot find mission board function");
    }

    const section = source.slice(start, end);

    if (section.split(before).length !== 2) {
        throw new Error("Mission board code is different; no files changed");
    }

    const updated = (
        source.slice(0, start) +
        section.replace(before, after) +
        source.slice(end)
    ).replace(/\n/g, lineEnding);

    const checkFile = path.join(__dirname, ".mission-board-check.js");

    try {
        fs.writeFileSync(checkFile, updated, "utf8");
        execFileSync(process.execPath, ["--check", checkFile]);
    } finally {
        if (fs.existsSync(checkFile)) {
            fs.unlinkSync(checkFile);
        }
    }

    if (!fs.existsSync(backup)) {
        fs.copyFileSync(file, backup);
    }

    fs.writeFileSync(file, updated, "utf8");

    console.log("Updated frontend/js/missions.js");
    console.log("Mission board now uses server used_this_board flags");
    console.log("Syntax check passed");
    console.log("Backup: frontend/js/missions.js.before-board-state.bak");
} catch (error) {
    console.error("Update not completed: " + error.message);
    process.exitCode = 1;
}
