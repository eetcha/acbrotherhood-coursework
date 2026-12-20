
const fs = require("node:fs");
const path = require("node:path");
const cp = require("node:child_process");

const root = __dirname;
const serverPath = path.join(root, "backend", "server.js");
const homePath = path.join(root, "frontend", "js", "home.js");

function replaceOnce(code, before, after, label) {
    const count = code.split(before).length - 1;

    if (count !== 1) {
        throw new Error(
            label + ": expected one match, found " + count
        );
    }

    return code.replace(before, after);
}

function patchServer(source) {
    if (source.includes("function getBureauUpgradeEffect(")) {
        return null;
    }

    let code = source;

    const rep = (before, after) => {
        code = replaceOnce(code, before, after, "server.js");
    };

    rep(
        '"+5% recovery chance"',
        '"+8% / +15% treatment and rescue success"'
    );

    rep(
        '"-10% Network job duration"',
        '"-15% / -30% Network job duration"'
    );

    rep(
        "function getBureauUpgradeData(\n    userId\n) {",
        `function getBureauUpgradeEffect(key, level) {
    const currentLevel = Math.min(2, Math.max(0, Number(level) || 0));

    if (key === "medical_stores") {
        return currentLevel === 0 ? "No bonus" :
            "+" + [0, 8, 15][currentLevel] +
            "% treatment and rescue success";
    }

    if (key === "equipment_cache") {
        return currentLevel === 0 ? "No bonus" :
            "+" + (currentLevel * 10) +
            "% equipment drop chance";
    }

    if (key === "pigeon_network") {
        return currentLevel === 0 ? "No bonus" :
            "-" + [0, 15, 30][currentLevel] +
            "% Network job duration";
    }

    return "No bonus";
}


function getBureauUpgradeData(
    userId
) {`
    );

    rep(
        `                    next_cost:
                        getUpgradeCost(
                            level
                        )`,
        `                    next_cost:
                        getUpgradeCost(
                            level
                        ),

                    current_effect:
                        getBureauUpgradeEffect(key, level),

                    next_effect:
                        level < 2
                            ? getBureauUpgradeEffect(key, level + 1)
                            : null`
    );

    rep(
        `        duration =
            Math.max(
                30,

                Math.round(
                    duration *
                    (
                        1 -
                        level *
                        0.10
                    )
                )
            );`,
        `        const reduction = [0, 15, 30][
            Math.min(2, Math.max(0, level))
        ];

        duration = Math.max(
            30,
            Math.round(duration * (1 - reduction / 100))
        );`
    );

    rep(
        `    const medicalBonus =
        (
            Number(
                user &&
                user.medical_stores_level
            ) ||
            0
        ) *
        5;`,
        `    const medicalLevel = Math.min(
        2,
        Math.max(0, Number(user && user.medical_stores_level) || 0)
    );

    const medicalBonus = [0, 8, 15][medicalLevel];`
    );

    const start = code.indexOf("function calculateRecoveryChance(");
    const end = code.indexOf(
        "function getRecoveryDurationSeconds(",
        start
    );

    if (start < 0 || end < 0) {
        throw new Error("Recovery section missing");
    }

    const recovery = code.slice(start, end);

    if (recovery.split("                65").length - 1 !== 2) {
        throw new Error("Recovery cap layout changed");
    }

    code =
        code.slice(0, start) +
        recovery.replaceAll("                65", "                80") +
        code.slice(end);

    const summary = `/* -------------------------------------------------
   ROSTER SUMMARY
------------------------------------------------- */

function getRosterSummary(userId) {
    const rows = db.prepare(\`
        SELECT status, COUNT(*) AS count
        FROM assassins WHERE user_id = ? GROUP BY status
    \`).all(userId);

    const summary = {
        active_members: 0,
        max_members: MAX_BROTHERHOOD_MEMBERS,
        available_slots: 0,
        at_capacity: false,
        casualties: 0,
        total_recruited: 0,
        available: 0,
        busy: 0,
        injured: 0,
        missing: 0,
        recovery_needed: 0
    };

    for (const row of rows) {
        const status = String(row.status || "Available")
            .trim()
            .toLowerCase();

        const count = Number(row.count) || 0;

        summary.total_recruited += count;

        if (["dead", "lost", "deceased", "killed"].includes(status)) {
            summary.casualties += count;
            continue;
        }

        summary.active_members += count;

        if (status === "available") {
            summary.available += count;
        } else if (status === "injured") {
            summary.injured += count;
        } else if (status === "missing") {
            summary.missing += count;
        } else {
            summary.busy += count;
        }
    }

    summary.recovery_needed = summary.injured + summary.missing;
    summary.available_slots = Math.max(
        0,
        MAX_BROTHERHOOD_MEMBERS - summary.active_members
    );
    summary.at_capacity = summary.available_slots === 0;

    return summary;
}

function candidateAlreadyRecruited(userId, name) {
    return Boolean(db.prepare(\`
        SELECT id FROM assassins
        WHERE user_id = ? AND name = ?
          AND LOWER(TRIM(COALESCE(status, 'Available')))
              NOT IN ('dead', 'lost', 'deceased', 'killed')
        LIMIT 1
    \`).get(userId, name));
}


`;

    rep(
        `/* -------------------------------------------------
   MISSION HELPERS
------------------------------------------------- */`,
        summary +
        `/* -------------------------------------------------
   MISSION HELPERS
------------------------------------------------- */`
    );

    const boardStart = code.indexOf("function getRecruitBoard(");
    const boardEnd = code.indexOf(
        "function getBrotherhoodMemberCount(",
        boardStart
    );

    if (boardStart < 0 || boardEnd < 0) {
        throw new Error("Recruit board section missing");
    }

    code = code.slice(0, boardStart) +
        `function getRecruitBoard(userId) {
    const windowId = getRecruitBoardWindow();
    const summary = getRosterSummary(userId);
    const candidates = [];

    for (let index = 0; index < 3; index++) {
        const candidate = generateRecruitCandidate(
            userId, windowId, index
        );

        candidates.push({
            ...candidate,
            recruited: candidateAlreadyRecruited(
                userId, candidate.name
            )
        });
    }

    return {
        board_window: windowId,
        expires_at: getRecruitBoardExpiresAt(),
        ...summary,
        candidates
    };
}


` +
        code.slice(boardEnd);

    const endpoint = `app.get("/api/roster-summary", requireLogin, (req, res) => {
    autoResolveFinishedMissions();
    autoResolveFinishedNetworkJobs();
    autoResolveFinishedRecoveries();
    res.json(getRosterSummary(req.session.userId));
});


`;

    rep(
        `/* -------------------------------------------------
   TRAINING MANUALS
------------------------------------------------- */`,
        endpoint +
        `/* -------------------------------------------------
   TRAINING MANUALS
------------------------------------------------- */`
    );

    return code;
}

function patchHome(source) {
    if (source.includes('"Current bonus: " + upgrade.current_effect')) {
        return null;
    }

    let code = source;

    const rep = (before, after) => {
        code = replaceOnce(code, before, after, "home.js");
    };

    rep(
        `        history,
        assignments
    ] =`,
        `        history,
        assignments,
        roster
    ] =`
    );

    rep(
        `            fetch(
                "/api/assignments"
            ).then(
                response =>
                    response.json()
            )
        ]);`,
        `            fetch(
                "/api/assignments"
            ).then(
                response =>
                    response.json()
            ),

            fetch("/api/roster-summary", { cache: "no-store" })
                .then(response => {
                    if (!response.ok) {
                        throw new Error("Unable to load roster");
                    }
                    return response.json();
                })
        ]);`
    );

    rep(
        `        assassins.length +
        " / 12"`,
        `        roster.active_members +
        " / " +
        roster.max_members`
    );

    const profileChanges = [
        [
            '"profile-casualties",\n        casualties',
            '"profile-casualties",\n        roster.casualties ?? casualties'
        ],
        [
            '"profile-available",\n        available',
            '"profile-available",\n        roster.available ?? available'
        ],
        [
            '"profile-busy",\n        busy',
            '"profile-busy",\n        roster.busy ?? busy'
        ],
        [
            '"profile-recovery-needed",\n        recoveryNeeded',
            '"profile-recovery-needed",\n        roster.recovery_needed ?? recoveryNeeded'
        ]
    ];

    for (const [before, after] of profileChanges) {
        rep(before, after);
    }

    rep(
        `            effect.textContent =
                upgrade.level ===
                    0
                    ? "No bonus yet"
                    : upgrade.effect_per_level +
                        " × " +
                        upgrade.level;`,
        `            effect.textContent =
                "Current bonus: " + upgrade.current_effect;

            const nextEffect = document.createElement("p");
            nextEffect.className = "bureau-upgrade-next";

            nextEffect.textContent = upgrade.next_effect
                ? "Next level: " + upgrade.next_effect
                : "Maximum level reached";`
    );

    rep(
        `                description,
                effect,
                button`,
        `                description,
                effect,
                nextEffect,
                button`
    );

    return code;
}

function functionsIn(code) {
    return new Set(
        [...code.matchAll(
            /\b(?:async\s+)?function\s+([A-Za-z_]+)\s*\(/g
        )].map(match => match[1])
    );
}

function validate(before, after, filename) {
    const updatedNames = functionsIn(after);

    const removed = [...functionsIn(before)]
        .filter(name => !updatedNames.has(name));

    if (removed.length) {
        throw new Error(
            filename + ": missing functions " + removed.join(", ")
        );
    }

    const temp = path.join(root, "." + filename + ".check.js");

    try {
        fs.writeFileSync(temp, after, "utf8");

        cp.execFileSync(
            "node",
            ["--check", temp],
            { stdio: "pipe" }
        );
    } finally {
        if (fs.existsSync(temp)) {
            fs.unlinkSync(temp);
        }
    }
}

try {
    if (
        !fs.existsSync(serverPath) ||
        !fs.existsSync(homePath)
    ) {
        throw new Error(
            "Place this script in the folder containing backend and frontend"
        );
    }

    const changes = [];

    for (const [filename, file, patch] of [
        ["server.js", serverPath, patchServer],
        ["home.js", homePath, patchHome]
    ]) {
        const original = fs.readFileSync(file, "utf8");
        const modified = patch(original);

        if (modified === null) {
            console.log(filename + ": already updated");
            continue;
        }

        validate(original, modified, filename);

        changes.push({
            filename,
            file,
            original,
            modified
        });
    }

    for (const change of changes) {
        const backup = change.file + ".bak";

        if (!fs.existsSync(backup)) {
            fs.copyFileSync(change.file, backup);
        }

        fs.writeFileSync(
            change.file,
            change.modified,
            "utf8"
        );

        console.log(
            change.filename + ": updated " +
            change.original.split("\n").length +
            " -> " +
            change.modified.split("\n").length +
            " lines"
        );
    }

    console.log(
        "Done. database.js and ui-fixes.css were not changed"
    );
} catch (error) {
    console.error("No changes made:", error.message);
    process.exitCode = 1;
}
