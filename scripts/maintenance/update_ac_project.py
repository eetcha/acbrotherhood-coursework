
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent
SERVER = ROOT / "backend" / "server.js"
HOME = ROOT / "frontend" / "js" / "home.js"


def replace_once(code, old, new):
    count = code.count(old)

    if count != 1:
        raise RuntimeError(
            f"Expected 1 occurrence, found {count}: {old[:70]!r}"
        )

    return code.replace(old, new, 1)


def patch_server(code):
    code = replace_once(
        code,
        '"+5% recovery chance"',
        '"+8% / +15% treatment and rescue success"'
    )

    code = replace_once(
        code,
        '"-10% Network job duration"',
        '"-15% / -30% Network job duration"'
    )

    helper = '''function getBureauUpgradeEffect(key, level) {
    const currentLevel = Math.min(2, Math.max(0, Number(level) || 0));

    if (currentLevel === 0) return "No bonus";

    if (key === "medical_stores") {
        return "+" + [0, 8, 15][currentLevel] +
            "% treatment and rescue success";
    }

    if (key === "equipment_cache") {
        return "+" + (currentLevel * 10) +
            "% equipment drop chance";
    }

    if (key === "pigeon_network") {
        return "-" + [0, 15, 30][currentLevel] +
            "% Network job duration";
    }

    return "No bonus";
}


'''

    code = replace_once(
        code,
        "function getBureauUpgradeData(\n    userId\n) {",
        helper + "function getBureauUpgradeData(\n    userId\n) {"
    )

    code = replace_once(
        code,
        '''                    next_cost:
                        getUpgradeCost(
                            level
                        )''',
        '''                    next_cost:
                        getUpgradeCost(
                            level
                        ),

                    current_effect:
                        getBureauUpgradeEffect(key, level),

                    next_effect:
                        level < 2
                            ? getBureauUpgradeEffect(key, level + 1)
                            : null'''
    )

    code = replace_once(
        code,
        '''        duration =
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
            );''',
        '''        const reduction = [0, 15, 30][
            Math.min(2, Math.max(0, level))
        ];

        duration = Math.max(
            30,
            Math.round(duration * (1 - reduction / 100))
        );'''
    )

    code = replace_once(
        code,
        '''    const medicalBonus =
        (
            Number(
                user &&
                user.medical_stores_level
            ) ||
            0
        ) *
        5;''',
        '''    const medicalLevel = Math.min(
        2,
        Math.max(
            0,
            Number(user && user.medical_stores_level) || 0
        )
    );

    const medicalBonus = [0, 8, 15][medicalLevel];'''
    )

    begin = code.index("function calculateRecoveryChance(")
    end = code.index("function getRecoveryDurationSeconds(", begin)

    section = code[begin:end]

    if section.count("                65") != 2:
        raise RuntimeError("Recovery cap structure changed")

    section = section.replace("                65", "                80")
    code = code[:begin] + section + code[end:]

    roster = '''/* -------------------------------------------------
   ROSTER SUMMARY
------------------------------------------------- */

function getRosterSummary(userId) {
    const rows = db.prepare(`
        SELECT status, COUNT(*) AS count
        FROM assassins
        WHERE user_id = ?
        GROUP BY status
    `).all(userId);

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

    rows.forEach(row => {
        const status = String(row.status || "Available")
            .trim()
            .toLowerCase();

        const count = Number(row.count) || 0;

        summary.total_recruited += count;

        if (
            ["dead", "lost", "deceased", "killed"].includes(status)
        ) {
            summary.casualties += count;
            return;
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
    });

    summary.recovery_needed =
        summary.injured + summary.missing;

    summary.available_slots = Math.max(
        0,
        MAX_BROTHERHOOD_MEMBERS - summary.active_members
    );

    summary.at_capacity = summary.available_slots === 0;

    return summary;
}

function candidateAlreadyRecruited(userId, name) {
    return Boolean(db.prepare(`
        SELECT id
        FROM assassins
        WHERE user_id = ?
          AND name = ?
          AND LOWER(TRIM(COALESCE(status, 'Available')))
              NOT IN ('dead', 'lost', 'deceased', 'killed')
        LIMIT 1
    `).get(userId, name));
}


'''

    code = replace_once(
        code,
        '''/* -------------------------------------------------
   MISSION HELPERS
------------------------------------------------- */''',
        roster + '''/* -------------------------------------------------
   MISSION HELPERS
------------------------------------------------- */'''
    )

    begin = code.index("function getRecruitBoard(")
    end = code.index("function getBrotherhoodMemberCount(", begin)

    updated_board = '''function getRecruitBoard(userId) {
    const windowId = getRecruitBoardWindow();
    const summary = getRosterSummary(userId);
    const candidates = [];

    for (let index = 0; index < 3; index++) {
        const candidate = generateRecruitCandidate(
            userId,
            windowId,
            index
        );

        candidates.push({
            ...candidate,
            recruited: candidateAlreadyRecruited(
                userId,
                candidate.name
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


'''

    code = code[:begin] + updated_board + code[end:]

    route = '''app.get(
    "/api/roster-summary",
    requireLogin,
    (req, res) => {
        autoResolveFinishedMissions();
        autoResolveFinishedNetworkJobs();
        autoResolveFinishedRecoveries();

        res.json(getRosterSummary(req.session.userId));
    }
);


'''

    code = replace_once(
        code,
        '''/* -------------------------------------------------
   TRAINING MANUALS
------------------------------------------------- */''',
        route + '''/* -------------------------------------------------
   TRAINING MANUALS
------------------------------------------------- */'''
    )

    return code


def patch_home(code):
    code = replace_once(
        code,
        '''        history,
        assignments
    ] =''',
        '''        history,
        assignments,
        roster
    ] ='''
    )

    code = replace_once(
        code,
        '''            fetch(
                "/api/assignments"
            ).then(
                response =>
                    response.json()
            )
        ]);''',
        '''            fetch(
                "/api/assignments"
            ).then(
                response =>
                    response.json()
            ),

            fetch(
                "/api/roster-summary",
                { cache: "no-store" }
            ).then(response => {
                if (!response.ok) {
                    throw new Error("Unable to load roster summary");
                }

                return response.json();
            })
        ]);'''
    )

    code = replace_once(
        code,
        '''        assassins.length +
        " / 12"''',
        '''        roster.active_members +
        " / " +
        roster.max_members'''
    )

    replacements = [
        (
            '"profile-casualties",\n        casualties',
            '"profile-casualties",\n        roster.casualties ?? casualties'
        ),
        (
            '"profile-available",\n        available',
            '"profile-available",\n        roster.available ?? available'
        ),
        (
            '"profile-busy",\n        busy',
            '"profile-busy",\n        roster.busy ?? busy'
        ),
        (
            '"profile-recovery-needed",\n        recoveryNeeded',
            '"profile-recovery-needed",\n        roster.recovery_needed ?? recoveryNeeded'
        )
    ]

    for old, new in replacements:
        code = replace_once(code, old, new)

    code = replace_once(
        code,
        '''            effect.textContent =
                upgrade.level ===
                    0
                    ? "No bonus yet"
                    : upgrade.effect_per_level +
                        " × " +
                        upgrade.level;''',
        '''            effect.textContent =
                "Current bonus: " + upgrade.current_effect;

            const nextEffect =
                document.createElement("p");

            nextEffect.className =
                "bureau-upgrade-next";

            nextEffect.textContent =
                upgrade.next_effect
                    ? "Next level: " + upgrade.next_effect
                    : "Maximum level reached";'''
    )

    code = replace_once(
        code,
        '''                description,
                effect,
                button''',
        '''                description,
                effect,
                nextEffect,
                button'''
    )

    return code


def get_function_names(code):
    return set(
        re.findall(
            r"\b(?:async\s+)?function\s+([A-Za-z_]+)\s*\(",
            code
        )
    )


def validate(original, updated, name):
    old_functions = get_function_names(original)
    new_functions = get_function_names(updated)

    removed = old_functions - new_functions

    if removed:
        raise RuntimeError(
            f"Missing functions in {name}: {sorted(removed)}"
        )

    with tempfile.NamedTemporaryFile(
        "w",
        suffix=".js",
        encoding="utf-8",
        delete=False
    ) as file:
        temporary_file = Path(file.name)
        file.write(updated)

    try:
        check = subprocess.run(
            ["node", "--check", str(temporary_file)],
            capture_output=True,
            text=True
        )

        if check.returncode:
            raise RuntimeError(
                f"Syntax error in {name}: {check.stderr}"
            )
    finally:
        temporary_file.unlink(missing_ok=True)


def main():
    files = [
        (
            SERVER,
            patch_server,
            "function getBureauUpgradeEffect("
        ),
        (
            HOME,
            patch_home,
            '"Current bonus: " + upgrade.current_effect'
        )
    ]

    for path, patch, marker in files:
        if not path.is_file():
            raise FileNotFoundError(
                f"Missing {path}. Put this script in the project root"
            )

        original = path.read_text(encoding="utf-8")

        if marker in original:
            print(f"Already updated: {path}")
            continue

        updated = patch(original)

        validate(original, updated, path.name)

        backup = path.with_suffix(
            path.suffix + ".bak"
        )

        if not backup.exists():
            shutil.copy2(path, backup)

        path.write_text(
            updated,
            encoding="utf-8"
        )

        print(
            f"Updated {path}: "
            f"{len(original.splitlines())} -> "
            f"{len(updated.splitlines())} lines"
        )

    print("database.js and ui-fixes.css were not changed")


if __name__ == "__main__":
    main()