
(() => {
"use strict";

const MAX_BROTHERHOOD_MEMBERS =
    12;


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
        status ===
            "dead" ||

        status ===
            "lost" ||

        status ===
            "deceased" ||

        status ===
            "killed" ||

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


function isRosterStatus(
    assassin,
    status
) {
    return (
        normalizeRosterStatus(
            assassin.status
        ) ===
        normalizeRosterStatus(
            status
        )
    );
}


function setRosterText(
    id,
    value
) {
    const element =
        document.getElementById(
            id
        );

    if (
        element
    ) {
        element.textContent =
            value;
    }
}


async function getRosterData() {
    const [rosterResponse, summaryResponse] =
        await Promise.all([
            fetch(
                "/api/assassins",
                { cache: "no-store" }
            ),
            fetch(
                "/api/roster-summary",
                { cache: "no-store" }
            )
        ]);

    if (
        !rosterResponse.ok ||
        !summaryResponse.ok
    ) {
        throw new Error(
            "Unable to load Brotherhood roster"
        );
    }

    const assassins =
        await rosterResponse.json();

    const summary =
        await summaryResponse.json();

    const currentMembers =
        assassins.filter(
            assassin =>
                !isTerminalRosterStatus(
                    assassin.status
                )
        );

    const casualties =
        assassins.filter(
            assassin =>
                isTerminalRosterStatus(
                    assassin.status
                )
        );

    const casualtyCount =
        Number(
            summary.casualties
        );

    if (
        !Number.isFinite(casualtyCount) ||
        casualtyCount < 0
    ) {
        throw new Error(
            "Invalid casualty count from server"
        );
    }

    return {
        assassins,
        currentMembers,
        casualties,
        casualtyCount
    };
}


/* -------------------------------------------------
   HOME PAGE
------------------------------------------------- */

function updateHomeRoster(
    data
) {
    const {
        currentMembers,
        casualtyCount
    } =
        data;

    if (
        !document.getElementById(
            "profile-recruits"
        )
    ) {
        return;
    }

    const available =
        currentMembers.filter(
            assassin =>
                isRosterStatus(
                    assassin,
                    "Available"
                )
        ).length;

    const injured =
        currentMembers.filter(
            assassin =>
                isRosterStatus(
                    assassin,
                    "Injured"
                )
        ).length;

    const missing =
        currentMembers.filter(
            assassin =>
                isRosterStatus(
                    assassin,
                    "Missing"
                )
        ).length;

    const busy =
        currentMembers.filter(
            assassin =>

                !isRosterStatus(
                    assassin,
                    "Available"
                ) &&

                !isRosterStatus(
                    assassin,
                    "Injured"
                ) &&

                !isRosterStatus(
                    assassin,
                    "Missing"
                )
        ).length;


    /*
        Main record cards
    */

    setRosterText(
        "profile-recruits",

        currentMembers.length +
        " / " +
        MAX_BROTHERHOOD_MEMBERS
    );

    setRosterText(
        "profile-casualties",
        casualtyCount
    );


    /*
        Personnel breakdown
    */

    setRosterText(
        "profile-available",
        available
    );

    setRosterText(
        "profile-injured",
        injured
    );

    setRosterText(
        "profile-missing",
        missing
    );

    setRosterText(
        "profile-recovery-needed",

        injured +
        missing
    );

    setRosterText(
        "profile-busy",
        busy
    );


    /*
        Home Bureau summary strip
    */

    const summary =
        document.getElementById(
            "profile-summary"
        );

    if (
        summary
    ) {
        const missions =
            document
                .getElementById(
                    "profile-missions"
                )
                ?.textContent ||
            "0";

        const successRate =
            document
                .getElementById(
                    "profile-success-rate"
                )
                ?.textContent ||
            "-";

        summary.innerHTML =
            "<strong>Brotherhood</strong>. " +

            currentMembers.length +

            " / " +

            MAX_BROTHERHOOD_MEMBERS +

            " members · " +

            available +

            " available · " +

            missions +

            " missions resolved · " +

            successRate +

            " success rate";
    }
}


/* -------------------------------------------------
   BROTHERHOOD PERSONNEL
------------------------------------------------- */

function removeTerminalPersonnelCards() {
    const grid =
        document.querySelector(
            ".assassin-grid"
        );

    if (
        !grid
    ) {
        return;
    }

    grid
        .querySelectorAll(
            ".dossier"
        )
        .forEach(
            card => {

                const label =
                    card.querySelector(
                        ".status-label"
                    );

                if (
                    label &&
                    isTerminalRosterStatus(
                        label.textContent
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

async function updateBrotherhoodPage(
    data
) {
    const bureauStrip =
        document.getElementById(
            "brotherhood-summary"
        );

    if (
        !bureauStrip
    ) {
        return;
    }

    const currentMembers =
        data.currentMembers;

    const available =
        currentMembers.filter(
            assassin =>
                isRosterStatus(
                    assassin,
                    "Available"
                )
        ).length;


    /*
        Mission statistics are still
        taken from mission history.
    */

    let history =
        [];

    try {
        const historyResponse =
            await fetch(
                "/api/history"
            );

        if (
            historyResponse.ok
        ) {
            history =
                await historyResponse.json();
        }

    } catch (
        error
    ) {
        history =
            [];
    }


    const successful =
        history.filter(
            mission =>
                mission.status ===
                "Completed"
        ).length;


    const successRate =
        history.length >
        0
            ? Math.round(
                successful /
                history.length *
                100
            )
            : 0;


    bureauStrip.innerHTML =
        "<strong>BROTHERHOOD</strong>. " +

        currentMembers.length +

        " / " +

        MAX_BROTHERHOOD_MEMBERS +

        " MEMBERS · " +

        available +

        " AVAILABLE · " +

        history.length +

        " MISSIONS RESOLVED · " +

        successRate +

        "% SUCCESS RATE";


    /*
        If the old page JS already rendered
        dead/lost dossiers, remove them.
    */

    removeTerminalPersonnelCards();


    /*
        Correct Recruitment Board count too.
    */

    const board =
        document.querySelector(
            ".recruitment-board-info"
        );

    if (
        board
    ) {
        const title =
            board.querySelector(
                "strong"
            );

        const description =
            board.querySelector(
                "span:not(.recruitment-clock)"
            );

        const availableSlots =
            Math.max(
                0,

                MAX_BROTHERHOOD_MEMBERS -
                currentMembers.length
            );


        if (
            title
        ) {
            if (
                currentMembers.length >=
                MAX_BROTHERHOOD_MEMBERS
            ) {
                title.textContent =
                    "BROTHERHOOD AT CAPACITY. " +

                    currentMembers.length +

                    " / " +

                    MAX_BROTHERHOOD_MEMBERS;

            } else {
                title.textContent =
                    "BROTHERHOOD CAPACITY. " +

                    currentMembers.length +

                    " / " +

                    MAX_BROTHERHOOD_MEMBERS;
            }
        }


        if (
            description
        ) {
            if (
                availableSlots ===
                0
            ) {
                description.textContent =
                    "No roster positions available";

            } else if (
                availableSlots ===
                1
            ) {
                description.textContent =
                    "1 roster position available";

            } else {
                description.textContent =
                    availableSlots +
                    " roster positions available";
            }
        }
    }
}


/* -------------------------------------------------
   MAIN SYNC
------------------------------------------------- */

let rosterSyncRunning = false;

async function syncBrotherhoodRoster() {
    if (rosterSyncRunning) {
        return;
    }

    if (
        !document.getElementById("profile-recruits") &&
        !document.getElementById("brotherhood-summary")
    ) {
        return;
    }

    rosterSyncRunning = true;

    try {
        const data =
            await getRosterData();

        updateHomeRoster(
            data
        );

        await updateBrotherhoodPage(
            data
        );

    } catch (
        error
    ) {
        console.error(
            "Unable to sync Brotherhood roster",
            error
        );
    } finally {
        rosterSyncRunning = false;
    }
}


/* -------------------------------------------------
   RUN SEVERAL TIMES

   Home/Brotherhood data loads asynchronously,
   so this catches the UI after the original
   page scripts finish rendering.
------------------------------------------------- */

function scheduleRosterSync() {
    syncBrotherhoodRoster();

    setTimeout(
        syncBrotherhoodRoster,
        300
    );

    setTimeout(
        syncBrotherhoodRoster,
        900
    );

    setTimeout(
        syncBrotherhoodRoster,
        1800
    );
}


scheduleRosterSync();



/* -------------------------------------------------
   KEEP RECORDS UPDATED
------------------------------------------------- */

setInterval(
    () => {
        if (document.visibilityState === "visible") {
            syncBrotherhoodRoster();
        }
    },
    20000
);


document.addEventListener(
    "visibilitychange",
    () => {
        if (document.visibilityState === "visible") {
            syncBrotherhoodRoster();
        }
    }
);

})();
