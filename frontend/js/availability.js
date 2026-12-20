const AVAILABILITY_WINDOW =
    10 * 60 * 1000;


function getAvailabilityWindow() {
    return Math.floor(
        Date.now() /
        AVAILABILITY_WINDOW
    );
}


function getAvailabilityKey(
    type
) {
    return (
        "ac_brotherhood_" +
        type +
        "_" +
        getAvailabilityWindow()
    );
}


function getUnavailableTitles(
    type
) {
    try {
        const stored =
            localStorage.getItem(
                getAvailabilityKey(
                    type
                )
            );

        if (
            !stored
        ) {
            return [];
        }

        const result =
            JSON.parse(
                stored
            );

        if (
            !Array.isArray(
                result
            )
        ) {
            return [];
        }

        return result;

    } catch (
        error
    ) {
        return [];
    }
}


function saveUnavailableTitles(
    type,
    titles
) {
    localStorage.setItem(
        getAvailabilityKey(
            type
        ),
        JSON.stringify(
            titles
        )
    );
}


function markUnavailable(
    type,
    title
) {
    if (
        !title
    ) {
        return;
    }

    const current =
        getUnavailableTitles(
            type
        );

    if (
        current.includes(
            title
        )
    ) {
        return;
    }

    current.push(
        title
    );

    saveUnavailableTitles(
        type,
        current
    );
}


function getCardTitle(
    card
) {
    const title =
        card.querySelector(
            ".contract-title-row h3, .network-job-header h3, h3"
        );

    if (
        !title
    ) {
        return "";
    }

    return title.textContent
        .trim();
}


function createUnavailableMessage(
    container,
    text
) {
    if (
        container.querySelector(
            ".availability-empty"
        )
    ) {
        return;
    }

    const message =
        document.createElement(
            "div"
        );

    message.className =
        "availability-empty";

    message.textContent =
        text;

    container.appendChild(
        message
    );
}


/* -------------------------------------------------
   MISSION BOARD
------------------------------------------------- */

function applyMissionAvailability() {
    const container =
        document.getElementById(
            "mission-list"
        );

    if (
        !container
    ) {
        return;
    }

    const hidden =
        new Set(
            getUnavailableTitles(
                "missions"
            )
        );

    const cards =
        Array.from(
            container.querySelectorAll(
                ".mission-page-card"
            )
        );

    cards.forEach(
        card => {

            const title =
                getCardTitle(
                    card
                );

            if (
                hidden.has(
                    title
                )
            ) {
                card.remove();
            }
        }
    );

    const remaining =
        container.querySelectorAll(
            ".mission-page-card"
        );

    if (
        cards.length >
            0 &&
        remaining.length ===
            0
    ) {
        createUnavailableMessage(
            container,
            "All contracts in this dispatch group are already assigned"
        );
    }
}


function captureActiveMissions() {
    const container =
        document.getElementById(
            "active-missions"
        );

    if (
        !container
    ) {
        return;
    }

    container
        .querySelectorAll(
            ".operation-row h3"
        )
        .forEach(
            heading => {

                markUnavailable(
                    "missions",
                    heading.textContent.trim()
                );
            }
        );

    applyMissionAvailability();
}


function watchMissionSubmits() {
    document.addEventListener(
        "submit",
        event => {

            const form =
                event.target;

            if (
                !(form instanceof HTMLFormElement)
            ) {
                return;
            }

            const action =
                form.getAttribute(
                    "action"
                );

            if (
                action !==
                "/assign"
            ) {
                return;
            }

            const card =
                form.closest(
                    ".mission-page-card"
                );

            if (
                !card
            ) {
                return;
            }

            const title =
                getCardTitle(
                    card
                );

            markUnavailable(
                "missions",
                title
            );

            card.remove();

            setTimeout(
                applyMissionAvailability,
                10
            );
        },
        true
    );
}


/* -------------------------------------------------
   NETWORK BOARD
------------------------------------------------- */

function applyNetworkAvailability() {
    const container =
        document.getElementById(
            "home-network-jobs"
        );

    if (
        !container
    ) {
        return;
    }

    const hidden =
        new Set(
            getUnavailableTitles(
                "network"
            )
        );

    const cards =
        Array.from(
            container.querySelectorAll(
                ".network-job-card"
            )
        );

    cards.forEach(
        card => {

            const title =
                getCardTitle(
                    card
                );

            if (
                hidden.has(
                    title
                )
            ) {
                card.remove();
            }
        }
    );

    const remaining =
        container.querySelectorAll(
            ".network-job-card"
        );

    if (
        cards.length >
            0 &&
        remaining.length ===
            0
    ) {
        createUnavailableMessage(
            container,
            "All current Network operations are already assigned"
        );
    }
}


function captureActiveNetworkJobs() {
    const container =
        document.getElementById(
            "home-network-active-jobs"
        );

    if (
        !container
    ) {
        return;
    }

    container
        .querySelectorAll(
            ".operation-row h3"
        )
        .forEach(
            heading => {

                markUnavailable(
                    "network",
                    heading.textContent.trim()
                );
            }
        );

    applyNetworkAvailability();
}


function watchNetworkSubmits() {
    document.addEventListener(
        "submit",
        event => {

            const form =
                event.target;

            if (
                !(form instanceof HTMLFormElement)
            ) {
                return;
            }

            if (
                !form.classList.contains(
                    "network-job-form"
                )
            ) {
                return;
            }

            const select =
                form.querySelector(
                    "select"
                );

            if (
                !select ||
                !select.value
            ) {
                return;
            }

            const card =
                form.closest(
                    ".network-job-card"
                );

            if (
                !card
            ) {
                return;
            }

            const title =
                getCardTitle(
                    card
                );

            markUnavailable(
                "network",
                title
            );

            card.remove();

            setTimeout(
                applyNetworkAvailability,
                10
            );
        },
        true
    );
}


/* -------------------------------------------------
   NETWORK BOARD CLOCK
------------------------------------------------- */

function updateNetworkBoardClock() {
    const clock =
        document.getElementById(
            "network-board-clock"
        );

    if (
        !clock
    ) {
        return;
    }

    const currentWindow =
        getAvailabilityWindow();

    const next =
        (
            currentWindow +
            1
        ) *
        AVAILABILITY_WINDOW;

    const remaining =
        Math.max(
            0,
            next -
            Date.now()
        );

    const totalSeconds =
        Math.ceil(
            remaining /
            1000
        );

    const minutes =
        Math.floor(
            totalSeconds /
            60
        );

    const seconds =
        totalSeconds %
        60;

    clock.textContent =
        "Network board reshuffles in " +
        minutes +
        ":" +
        String(
            seconds
        ).padStart(
            2,
            "0"
        );
}


/* -------------------------------------------------
   OBSERVER
------------------------------------------------- */

function observeAvailabilityChanges() {
    const observer =
        new MutationObserver(
            () => {

                captureActiveMissions();

                captureActiveNetworkJobs();

                applyMissionAvailability();

                applyNetworkAvailability();
            }
        );

    observer.observe(
        document.body,
        {
            childList:
                true,

            subtree:
                true
        }
    );
}


/* -------------------------------------------------
   INITIAL
------------------------------------------------- */

watchMissionSubmits();

watchNetworkSubmits();

observeAvailabilityChanges();

applyMissionAvailability();

applyNetworkAvailability();

captureActiveMissions();

captureActiveNetworkJobs();

updateNetworkBoardClock();


setInterval(
    updateNetworkBoardClock,
    1000
);


setInterval(
    () => {

        captureActiveMissions();

        captureActiveNetworkJobs();

        applyMissionAvailability();

        applyNetworkAvailability();
    },
    1500
);