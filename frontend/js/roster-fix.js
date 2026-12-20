const ROSTER_MAX_MEMBERS =
    12;

let rosterSnapshot =
    null;

let rosterUpdateRunning =
    false;


/* -------------------------------------------------
   STATUS HELPERS
------------------------------------------------- */

function normalizeRosterStatus(
    value
) {
    return String(
        value || ""
    )
        .trim()
        .toLowerCase();
}


function isTerminalRosterStatus(
    value
) {
    const status =
        normalizeRosterStatus(
            value
        );

    return (
        status === "dead" ||
        status === "lost" ||
        status === "deceased" ||
        status === "killed" ||
        status.includes(
            "found dead"
        ) ||
        status.includes(
            "died"
        ) ||
        status.includes(
            "killed"
        )
    );
}


function isLivingRosterMember(
    assassin
) {
    return !isTerminalRosterStatus(
        assassin.status
    );
}


function hasRosterStatus(
    assassin,
    status
) {
    return (
        normalizeRosterStatus(
            assassin.status
        ) ===
        status
    );
}


/* -------------------------------------------------
   BASIC DOM HELPER
------------------------------------------------- */

function setRosterText(
    id,
    value
) {
    const element =
        document.getElementById(
            id
        );

    if (
        element &&
        element.textContent !==
            String(
                value
            )
    ) {
        element.textContent =
            value;
    }
}


/* -------------------------------------------------
   BUILD CURRENT ROSTER DATA
------------------------------------------------- */

function buildRosterSnapshot(
    assassins,
    history
) {
    const living =
        assassins.filter(
            isLivingRosterMember
        );

    const casualties =
        assassins.filter(
            assassin =>
                isTerminalRosterStatus(
                    assassin.status
                )
        );

    const available =
        living.filter(
            assassin =>
                hasRosterStatus(
                    assassin,
                    "available"
                )
        );

    const injured =
        living.filter(
            assassin =>
                hasRosterStatus(
                    assassin,
                    "injured"
                )
        );

    const missing =
        living.filter(
            assassin =>
                hasRosterStatus(
                    assassin,
                    "missing"
                )
        );

    const busy =
        living.filter(
            assassin => {

                const status =
                    normalizeRosterStatus(
                        assassin.status
                    );

                return (
                    status !==
                        "available" &&
                    status !==
                        "injured" &&
                    status !==
                        "missing"
                );
            }
        );

    const completed =
        history.filter(
            mission =>
                mission.status ===
                "Completed"
        ).length;

    const failed =
        history.filter(
            mission =>
                mission.status ===
                "Failed"
        ).length;

    const total =
        completed +
        failed;

    const successRate =
        total > 0
            ? Math.round(
                completed /
                total *
                100
            )
            : 0;

    return {
        all:
            assassins,

        living,

        casualties,

        available,

        injured,

        missing,

        busy,

        completed,

        failed,

        total,

        successRate
    };
}


/* -------------------------------------------------
   HOME PAGE
------------------------------------------------- */

function applyHomeRoster() {
    if (
        !rosterSnapshot
    ) {
        return;
    }

    const data =
        rosterSnapshot;

    setRosterText(
        "profile-recruits",
        data.living.length +
        " / " +
        ROSTER_MAX_MEMBERS
    );

    setRosterText(
        "profile-casualties",
        data.casualties.length
    );

    setRosterText(
        "profile-available",
        data.available.length
    );

    setRosterText(
        "profile-busy",
        data.busy.length
    );

    setRosterText(
        "profile-injured",
        data.injured.length
    );

    setRosterText(
        "profile-missing",
        data.missing.length
    );

    setRosterText(
        "profile-recovery-needed",
        data.injured.length +
        data.missing.length
    );


    const summary =
        document.getElementById(
            "profile-summary"
        );

    if (
        summary
    ) {
        summary.innerHTML =
            "<strong>Brotherhood</strong>. " +
            data.living.length +
            " / " +
            ROSTER_MAX_MEMBERS +
            " members · " +
            data.available.length +
            " available · " +
            data.total +
            " missions resolved · " +
            data.successRate +
            "% success rate";
    }
}


/* -------------------------------------------------
   BROTHERHOOD PAGE

   Remove terminal members even if another older
   script accidentally renders them.
------------------------------------------------- */

function removeDeadRosterCards() {
    const container =
        document.getElementById(
            "assassin-list"
        );

    if (
        !container
    ) {
        return;
    }

    const cards =
        container.querySelectorAll(
            ".dossier"
        );

    cards.forEach(
        card => {

            const status =
                card.querySelector(
                    ".status-label"
                );

            if (
                !status
            ) {
                return;
            }

            if (
                isTerminalRosterStatus(
                    status.textContent
                )
            ) {
                card.remove();
            }
        }
    );
}


/* -------------------------------------------------
   BROTHERHOOD SUMMARY
------------------------------------------------- */

function applyBrotherhoodSummary() {
    if (
        !rosterSnapshot
    ) {
        return;
    }

    const summary =
        document.getElementById(
            "brotherhood-summary"
        );

    if (
        !summary
    ) {
        return;
    }

    const data =
        rosterSnapshot;

    summary.innerHTML =
        "<strong>BROTHERHOOD</strong>. " +
        data.living.length +
        " / " +
        ROSTER_MAX_MEMBERS +
        " MEMBERS · " +
        data.available.length +
        " AVAILABLE · " +
        data.total +
        " MISSIONS RESOLVED · " +
        data.successRate +
        "% SUCCESS RATE";
}


/* -------------------------------------------------
   RECRUITMENT BOARD COUNT
------------------------------------------------- */

function applyRecruitmentCount() {
    if (
        !rosterSnapshot
    ) {
        return;
    }

    const board =
        document.getElementById(
            "recruit-list"
        );

    if (
        !board
    ) {
        return;
    }

    const info =
        board.querySelector(
            ".recruitment-board-info"
        );

    if (
        !info
    ) {
        return;
    }

    const heading =
        info.querySelector(
            "strong"
        );

    const lines =
        info.querySelectorAll(
            "span"
        );

    const currentCount =
        rosterSnapshot
            .living
            .length;

    const slots =
        Math.max(
            0,
            ROSTER_MAX_MEMBERS -
            currentCount
        );

    if (
        heading
    ) {
        heading.textContent =
            "Brotherhood capacity · " +
            currentCount +
            " / " +
            ROSTER_MAX_MEMBERS;
    }

    if (
        lines.length >
        0
    ) {
        lines[0].textContent =
            slots === 1
                ? "1 roster position available"
                : slots +
                    " roster positions available";
    }
}


/* -------------------------------------------------
   APPLY EVERYTHING
------------------------------------------------- */

function applyRosterSnapshot() {
    if (
        rosterUpdateRunning ||
        !rosterSnapshot
    ) {
        return;
    }

    rosterUpdateRunning =
        true;

    applyHomeRoster();

    removeDeadRosterCards();

    applyBrotherhoodSummary();

    applyRecruitmentCount();

    rosterUpdateRunning =
        false;
}


/* -------------------------------------------------
   LOAD DATA
------------------------------------------------- */

async function loadRosterSnapshot() {
    try {
        const responses =
            await Promise.all([
                fetch(
                    "/api/assassins",
                    {
                        cache:
                            "no-store"
                    }
                ),

                fetch(
                    "/api/history",
                    {
                        cache:
                            "no-store"
                    }
                )
            ]);

        if (
            !responses[0].ok ||
            !responses[1].ok
        ) {
            throw new Error(
                "Unable to load roster"
            );
        }

        const assassins =
            await responses[0]
                .json();

        const history =
            await responses[1]
                .json();

        rosterSnapshot =
            buildRosterSnapshot(
                assassins,
                history
            );

        applyRosterSnapshot();

    } catch (
        error
    ) {
        console.error(
            "Unable to update Brotherhood roster",
            error
        );
    }
}


/* -------------------------------------------------
   WATCH FOR OTHER SCRIPTS RE-RENDERING THE PAGE

   This matters because home.js and brotherhood.js
   load their data asynchronously.
------------------------------------------------- */

const rosterObserver =
    new MutationObserver(
        () => {

            if (
                rosterUpdateRunning ||
                !rosterSnapshot
            ) {
                return;
            }

            applyRosterSnapshot();
        }
    );


rosterObserver.observe(
    document.body,
    {
        childList:
            true,

        subtree:
            true,

        characterData:
            true
    }
);


/* -------------------------------------------------
   INITIAL LOAD + REFRESH

   Refresh is useful after missions/recovery complete
   while the page remains open.
------------------------------------------------- */

loadRosterSnapshot();


setInterval(
    loadRosterSnapshot,
    3000
);