const missionHistory =
    document.getElementById(
        "mission-history"
    );

const recoveryHistory =
    document.getElementById(
        "recovery-history"
    );

const missionHistoryCount =
    document.getElementById(
        "mission-history-count"
    );

const recoveryHistoryCount =
    document.getElementById(
        "recovery-history-count"
    );


function formatHistoryDuration(
    seconds
) {
    const value =
        Number(
            seconds
        ) ||
        0;

    if (
        value <
        60
    ) {
        return value +
            " sec";
    }

    const minutes =
        Math.floor(
            value /
            60
        );

    const remaining =
        value %
        60;

    if (
        remaining ===
        0
    ) {
        return minutes +
            " min";
    }

    return (
        minutes +
        " min " +
        remaining +
        " sec"
    );
}


function createHistoryDataItem(
    label,
    value
) {
    const item =
        document.createElement(
            "div"
        );

    item.className =
        "history-data-item";

    const heading =
        document.createElement(
            "span"
        );

    heading.className =
        "history-data-label";

    heading.textContent =
        label;

    const text =
        document.createElement(
            "strong"
        );

    text.textContent =
        value;

    item.append(
        heading,
        text
    );

    return item;
}


function getOutcomeClass(
    outcome
) {
    if (
        !outcome
    ) {
        return "history-outcome-neutral";
    }

    const value =
        outcome.toLowerCase();

    if (
        value.includes(
            "safe"
        ) ||
        value.includes(
            "available"
        ) ||
        value.includes(
            "recovered"
        ) ||
        value.includes(
            "returned safely"
        ) ||
        value.includes(
            "success"
        )
    ) {
        return "history-outcome-good";
    }

    if (
        value.includes(
            "injured"
        )
    ) {
        return "history-outcome-warning";
    }

    if (
        value.includes(
            "missing"
        )
    ) {
        return "history-outcome-missing";
    }

    if (
        value.includes(
            "dead"
        ) ||
        value.includes(
            "lost"
        ) ||
        value.includes(
            "failed"
        )
    ) {
        return "history-outcome-danger";
    }

    return "history-outcome-neutral";
}


function createOutcomeRow(
    name,
    outcome
) {
    const row =
        document.createElement(
            "div"
        );

    row.className =
        "history-outcome-row";

    const person =
        document.createElement(
            "span"
        );

    person.className =
        "history-outcome-name";

    person.textContent =
        name;

    const result =
        document.createElement(
            "span"
        );

    result.className =
        "history-outcome " +
        getOutcomeClass(
            outcome
        );

    result.textContent =
        outcome ||
        "Unknown";

    row.append(
        person,
        result
    );

    return row;
}


function getMissionHistoryClass(
    status
) {
    if (
        status ===
        "Completed"
    ) {
        return {
            card:
                "history-card-success",

            badge:
                "history-status-success",

            text:
                "Success"
        };
    }

    return {
        card:
            "history-card-failed",

        badge:
            "history-status-failed",

        text:
            "Failed"
    };
}


function createMissionHistoryCard(
    item
) {
    const status =
        getMissionHistoryClass(
            item.status
        );

    const article =
        document.createElement(
            "article"
        );

    article.className =
        "history-card " +
        status.card;

    const header =
        document.createElement(
            "div"
        );

    header.className =
        "history-card-header";

    const heading =
        document.createElement(
            "div"
        );

    const type =
        document.createElement(
            "span"
        );

    type.className =
        "history-card-type";

    type.textContent =
        "Mission report";

    const title =
        document.createElement(
            "h4"
        );

    title.textContent =
        item.title;

    heading.append(
        type,
        title
    );

    const badge =
        document.createElement(
            "span"
        );

    badge.className =
        "history-status " +
        status.badge;

    badge.textContent =
        status.text;

    header.append(
        heading,
        badge
    );

    article.appendChild(
        header
    );


    const members =
        Array.isArray(
            item.members
        )
            ? item.members
            : [];


    const team =
        document.createElement(
            "p"
        );

    team.className =
        "history-team";

    const teamLabel =
        document.createElement(
            "strong"
        );

    teamLabel.textContent =
        "Team: ";

    team.append(
        teamLabel,
        members.length >
            0
            ? members
                .map(
                    member =>
                        member.name
                )
                .join(
                    ", "
                )
            : "Unknown"
    );

    article.appendChild(
        team
    );


    const data =
        document.createElement(
            "div"
        );

    data.className =
        "history-data-grid";

    data.append(
        createHistoryDataItem(
            "Objective",
            status.text
        ),

        createHistoryDataItem(
            "Success chance",
            (
                Number(
                    item.success_chance
                ) ||
                0
            ) +
            "%"
        ),

        createHistoryDataItem(
            "Duration",
            formatHistoryDuration(
                item.duration_seconds
            )
        ),

        createHistoryDataItem(
            "Reward",
            item.status ===
                "Completed"
                ? (
                    Number(
                        item.reward
                    ) ||
                    0
                ) +
                " XP"
                : "0 XP"
        )
    );


    if (
        item.event_choice
    ) {
        data.append(
            createHistoryDataItem(
                "Decision",
                item.event_choice
            )
        );

        const modifier =
            Number(
                item.event_modifier
            ) ||
            0;

        data.append(
            createHistoryDataItem(
                "Decision effect",
                (
                    modifier >
                    0
                        ? "+"
                        : ""
                ) +
                modifier +
                "%"
            )
        );
    }


    if (
        item.event_result
    ) {
        data.append(
            createHistoryDataItem(
                "Event result",
                item.event_result
            )
        );
    }


    article.appendChild(
        data
    );


    const outcomes =
        document.createElement(
            "div"
        );

    outcomes.className =
        "history-outcomes";

    const outcomeHeading =
        document.createElement(
            "h5"
        );

    outcomeHeading.textContent =
        "Brotherhood outcomes";

    outcomes.appendChild(
        outcomeHeading
    );


    if (
        members.length ===
        0
    ) {
        const empty =
            document.createElement(
                "p"
            );

        empty.className =
            "history-no-outcomes";

        empty.textContent =
            "No personnel data";

        outcomes.appendChild(
            empty
        );

    } else {

        members.forEach(
            member => {

                outcomes.appendChild(
                    createOutcomeRow(
                        member.name,
                        member.outcome ||
                            "Safe"
                    )
                );
            }
        );
    }


    article.appendChild(
        outcomes
    );


    return article;
}


function recoveryWasSuccessful(
    item
) {
    const outcome =
        String(
            item.outcome ||
            ""
        ).toLowerCase();

    if (
        outcome.includes(
            "dead"
        ) ||
        outcome.includes(
            "lost"
        ) ||
        outcome.includes(
            "failed"
        )
    ) {
        return false;
    }

    if (
        item.status ===
        "Failed"
    ) {
        return false;
    }

    return true;
}


function createRecoveryHistoryCard(
    item
) {
    const successful =
        recoveryWasSuccessful(
            item
        );

    const article =
        document.createElement(
            "article"
        );

    article.className =
        "history-card " +
        (
            successful
                ? "history-card-success"
                : "history-card-failed"
        );

    const header =
        document.createElement(
            "div"
        );

    header.className =
        "history-card-header";

    const heading =
        document.createElement(
            "div"
        );

    const type =
        document.createElement(
            "span"
        );

    type.className =
        "history-card-type";

    type.textContent =
        "Recovery report";

    const title =
        document.createElement(
            "h4"
        );

    title.textContent =
        item.operation_type +
        " · " +
        item.target_name;

    heading.append(
        type,
        title
    );

    const badge =
        document.createElement(
            "span"
        );

    badge.className =
        "history-status " +
        (
            successful
                ? "history-status-success"
                : "history-status-failed"
        );

    badge.textContent =
        successful
            ? "Resolved"
            : "Failed";

    header.append(
        heading,
        badge
    );

    article.appendChild(
        header
    );


    const data =
        document.createElement(
            "div"
        );

    data.className =
        "history-data-grid";

    data.append(
        createHistoryDataItem(
            "Target",
            item.target_name
        ),

        createHistoryDataItem(
            "Helper",
            item.helper_name
        ),

        createHistoryDataItem(
            "Success chance",
            (
                Number(
                    item.success_chance
                ) ||
                0
            ) +
            "%"
        ),

        createHistoryDataItem(
            "Duration",
            formatHistoryDuration(
                item.duration_seconds
            )
        )
    );

    article.appendChild(
        data
    );


    const outcomes =
        document.createElement(
            "div"
        );

    outcomes.className =
        "history-outcomes";

    const outcomeHeading =
        document.createElement(
            "h5"
        );

    outcomeHeading.textContent =
        "Recovery outcomes";

    outcomes.append(
        outcomeHeading,

        createOutcomeRow(
            item.target_name,
            item.outcome ||
                "Unknown"
        ),

        createOutcomeRow(
            item.helper_name,
            item.helper_outcome ||
                "Returned safely"
        )
    );

    article.appendChild(
        outcomes
    );


    return article;
}


function loadMissionHistory() {
    if (
        !missionHistory
    ) {
        return;
    }

    fetch(
        "/api/history"
    )
        .then(
            response => {

                if (
                    !response.ok
                ) {
                    throw new Error(
                        "Unable to load mission history"
                    );
                }

                return response.json();
            }
        )
        .then(
            history => {

                missionHistory.textContent =
                    "";

                missionHistoryCount.textContent =
                    history.length;

                if (
                    history.length ===
                    0
                ) {
                    const empty =
                        document.createElement(
                            "p"
                        );

                    empty.className =
                        "history-empty";

                    empty.textContent =
                        "No mission history yet";

                    missionHistory.appendChild(
                        empty
                    );

                    return;
                }

                history.forEach(
                    item => {

                        missionHistory.appendChild(
                            createMissionHistoryCard(
                                item
                            )
                        );
                    }
                );
            }
        )
        .catch(
            error => {

                console.error(
                    error
                );

                missionHistory.innerHTML =
                    '<p class="history-empty">Unable to load mission history</p>';

                missionHistoryCount.textContent =
                    "-";
            }
        );
}


function loadRecoveryHistory() {
    if (
        !recoveryHistory
    ) {
        return;
    }

    fetch(
        "/api/recovery-history"
    )
        .then(
            response => {

                if (
                    !response.ok
                ) {
                    throw new Error(
                        "Unable to load recovery history"
                    );
                }

                return response.json();
            }
        )
        .then(
            history => {

                recoveryHistory.textContent =
                    "";

                recoveryHistoryCount.textContent =
                    history.length;

                if (
                    history.length ===
                    0
                ) {
                    const empty =
                        document.createElement(
                            "p"
                        );

                    empty.className =
                        "history-empty";

                    empty.textContent =
                        "No recovery history yet";

                    recoveryHistory.appendChild(
                        empty
                    );

                    return;
                }

                history.forEach(
                    item => {

                        recoveryHistory.appendChild(
                            createRecoveryHistoryCard(
                                item
                            )
                        );
                    }
                );
            }
        )
        .catch(
            error => {

                console.error(
                    error
                );

                recoveryHistory.innerHTML =
                    '<p class="history-empty">Unable to load recovery history</p>';

                recoveryHistoryCount.textContent =
                    "-";
            }
        );
}


loadMissionHistory();
loadRecoveryHistory();


window.loadMissionHistory =
    loadMissionHistory;

window.loadRecoveryHistory =
    loadRecoveryHistory;