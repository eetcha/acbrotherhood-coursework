const CAMPAIGN_STEPS = [
    {
        title:
            "Intercept a Borgia dead drop",

        location:
            "Rome",

        clue:
            "Borgia correspondence",

        description:
            "A courier exchange points toward a wider Templar operation"
    },

    {
        title:
            "Disable the tower watch",

        location:
            "San Gimignano",

        clue:
            "Tuscan signal pattern",

        description:
            "The tower signals reveal how the Templars coordinate their couriers"
    },

    {
        title:
            "Recover an encoded ledger",

        location:
            "Milan",

        clue:
            "Templar financial ledger",

        description:
            "The ledger traces payments connected to a hidden excavation"
    },

    {
        title:
            "Steal the Galata cipher",

        location:
            "Constantinople",

        clue:
            "Galata cipher",

        description:
            "The cipher reveals the final route used to transmit vault coordinates"
    },

    {
        title:
            "Steal Templar documents",

        location:
            "Rome",

        clue:
            "Vault location",

        description:
            "The documents reveal the location of the Apple of Eden"
    }
];


function campaignMissionCompleted(
    history,
    title
) {
    return history.some(
        item =>
            item.title ===
                title &&
            item.status ===
                "Completed"
    );
}


function buildCampaignState(
    missions,
    history,
    contacts = []
) {
    const missionTargets =
        CAMPAIGN_STEPS.map(
            step => {

                const mission =
                    missions.find(
                        item =>
                            item.title ===
                            step.title
                    );

                return mission
                    ? {
                        ...mission,
                        campaign:
                            step
                    }
                    : null;
            }
        );


    const clues =
        CAMPAIGN_STEPS.map(
            (
                step,
                index
            ) => {

                const found =
                    campaignMissionCompleted(
                        history,
                        step.title
                    );

                return {
                    number:
                        index +
                        1,

                    title:
                        step.clue,

                    location:
                        step.location,

                    description:
                        step.description,

                    mission_title:
                        step.title,

                    found
                };
            }
        );


    const foundCount =
        clues.filter(
            clue =>
                clue.found
        ).length;


    const next =
        clues.find(
            clue =>
                !clue.found
        );


    const percent =
        Math.round(
            foundCount /
            CAMPAIGN_STEPS.length *
            100
        );


    return {
        clues,
        foundCount,

        total:
            CAMPAIGN_STEPS.length,

        percent,

        missionTargets,

        objective:
            next
                ? "Complete '" +
                    next.mission_title +
                    "' in " +
                    next.location
                : "Apple of Eden location identified",

        title:
            foundCount ===
                CAMPAIGN_STEPS.length
                ? "The Apple has been located"
                : foundCount >=
                    3
                    ? "The trail is converging"
                    : foundCount >
                        0
                        ? "The Templar trail is opening"
                        : "The Apple remains hidden",

        contacts
    };
}


function renderCampaignConsole(
    state
) {
    const title =
        document.getElementById(
            "campaign-title"
        );

    const progress =
        document.getElementById(
            "campaign-progress-text"
        );

    const fill =
        document.getElementById(
            "campaign-progress-fill"
        );

    const status =
        document.getElementById(
            "campaign-status"
        );

    const objective =
        document.getElementById(
            "campaign-objective"
        );

    const clues =
        document.getElementById(
            "campaign-clues"
        );


    if (
        title
    ) {
        title.textContent =
            state.title;
    }


    if (
        progress
    ) {
        progress.textContent =
            state.percent +
            "%";
    }


    if (
        fill
    ) {
        fill.style.width =
            state.percent +
            "%";
    }


    if (
        status
    ) {
        status.textContent =
            state.foundCount +
            " of " +
            state.total +
            " campaign clues recovered";
    }


    if (
        objective
    ) {
        objective.textContent =
            state.objective;
    }


    if (
        !clues
    ) {
        return;
    }


    clues.textContent =
        "";


    state.clues.forEach(
        clue => {

            const card =
                document.createElement(
                    "article"
                );

            card.className =
                "campaign-clue " +
                (
                    clue.found
                        ? "found"
                        : "locked"
                );


            const marker =
                document.createElement(
                    "span"
                );

            marker.className =
                "campaign-clue-marker";

            marker.textContent =
                String(
                    clue.number
                ).padStart(
                    2,
                    "0"
                );


            const content =
                document.createElement(
                    "div"
                );


            const location =
                document.createElement(
                    "span"
                );

            location.className =
                "campaign-clue-location";

            location.textContent =
                clue.location;


            const name =
                document.createElement(
                    "strong"
                );

            name.textContent =
                clue.found
                    ? clue.title
                    : "Encrypted lead";


            const copy =
                document.createElement(
                    "p"
                );

            copy.textContent =
                clue.found
                    ? clue.description
                    : "Complete the previous campaign lead to continue";


            content.append(
                location,
                name,
                copy
            );


            card.append(
                marker,
                content
            );


            clues.appendChild(
                card
            );
        }
    );
}


window.buildCampaignState =
    buildCampaignState;

window.renderCampaignConsole =
    renderCampaignConsole;