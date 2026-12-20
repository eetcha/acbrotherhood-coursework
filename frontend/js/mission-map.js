const worldMapElement =
    document.getElementById(
        "brotherhood-world-map"
    );

const worldMapSummary =
    document.getElementById(
        "world-map-summary"
    );

const worldMapActionStatus =
    document.getElementById(
        "world-map-action-status"
    );

const worldMapFilters =
    document.querySelectorAll(
        "[data-map-filter]"
    );


const LOCATION_FALLBACKS = {
    florence: [
        43.7696,
        11.2558
    ],

    venice: [
        45.4408,
        12.3155
    ],

    rome: [
        41.9028,
        12.4964
    ],

    milan: [
        45.4642,
        9.1900
    ],

    bologna: [
        44.4949,
        11.3426
    ],

    "san gimignano": [
        43.4677,
        11.0433
    ],

    constantinople: [
        41.0082,
        28.9784
    ],

    istanbul: [
        41.0082,
        28.9784
    ],

    naples: [
        40.8518,
        14.2681
    ],

    pisa: [
        43.7228,
        10.4017
    ],

    siena: [
        43.3188,
        11.3308
    ],

    forli: [
        44.2227,
        12.0407
    ]
};


const mapVisibility = {
    active: true,
    completed: true,
    failed: true,
    interest: true,
    available: true
};


let brotherhoodMap =
    null;

let brotherhoodMapLayer =
    null;

let operationalAreas =
    new Map();

let mapMissions =
    [];

let hasFittedWorldMap =
    false;

let actionStatusTimer =
    null;


/* -------------------------------------------------
   GENERAL HELPERS
------------------------------------------------- */

function normalizeMapText(
    value
) {
    return String(
        value ||
        ""
    )
        .trim()
        .toLowerCase();
}


function escapeMapHtml(
    value
) {
    return String(
        value ?? ""
    )
        .replaceAll(
            "&",
            "&amp;"
        )
        .replaceAll(
            "<",
            "&lt;"
        )
        .replaceAll(
            ">",
            "&gt;"
        )
        .replaceAll(
            "\"",
            "&quot;"
        )
        .replaceAll(
            "'",
            "&#039;"
        );
}


async function fetchMapJson(
    url
) {
    const response =
        await fetch(
            url
        );

    if (
        !response.ok
    ) {
        throw new Error(
            "Unable to load " +
            url
        );
    }

    return response.json();
}


/* -------------------------------------------------
   MAP ACTION MESSAGE
------------------------------------------------- */

function showMapActionStatus(
    message,
    error = false
) {
    if (
        !worldMapActionStatus
    ) {
        return;
    }

    if (
        actionStatusTimer
    ) {
        clearTimeout(
            actionStatusTimer
        );
    }

    worldMapActionStatus.hidden =
        false;

    worldMapActionStatus.textContent =
        message;

    worldMapActionStatus.classList.remove(
        "world-map-action-error",
        "world-map-action-success"
    );

    worldMapActionStatus.classList.add(
        error
            ? "world-map-action-error"
            : "world-map-action-success"
    );

    actionStatusTimer =
        setTimeout(
            () => {
                worldMapActionStatus.hidden =
                    true;
            },
            4000
        );
}


/* -------------------------------------------------
   MISSION LOOKUP
------------------------------------------------- */

function findMapMission(
    missionId
) {
    const id =
        Number(
            missionId
        );

    return mapMissions.find(
        mission =>
            Number(
                mission.id
            ) === id
    );
}


/* -------------------------------------------------
   LOCATION
------------------------------------------------- */

function getFallbackCoordinates(
    location
) {
    const key =
        normalizeMapText(
            location
        );

    if (
        LOCATION_FALLBACKS[
            key
        ]
    ) {
        return {
            latitude:
                LOCATION_FALLBACKS[
                    key
                ][0],

            longitude:
                LOCATION_FALLBACKS[
                    key
                ][1]
        };
    }

    const match =
        Object.keys(
            LOCATION_FALLBACKS
        ).find(
            name =>
                key.includes(
                    name
                )
        );

    if (
        !match
    ) {
        return null;
    }

    return {
        latitude:
            LOCATION_FALLBACKS[
                match
            ][0],

        longitude:
            LOCATION_FALLBACKS[
                match
            ][1]
    };
}


async function getMissionCoordinates(
    mission
) {
    const latitude =
        Number(
            mission.latitude
        );

    const longitude =
        Number(
            mission.longitude
        );

    if (
        Number.isFinite(
            latitude
        ) &&
        Number.isFinite(
            longitude
        )
    ) {
        return {
            latitude,
            longitude
        };
    }

    if (
        mission.id
    ) {
        try {
            const location =
                await fetchMapJson(
                    "/api/location/" +
                    mission.id
                );

            const loadedLatitude =
                Number(
                    location.latitude
                );

            const loadedLongitude =
                Number(
                    location.longitude
                );

            if (
                Number.isFinite(
                    loadedLatitude
                ) &&
                Number.isFinite(
                    loadedLongitude
                )
            ) {
                return {
                    latitude:
                        loadedLatitude,

                    longitude:
                        loadedLongitude
                };
            }

        } catch (
            error
        ) {
            /*
                Use fallback coordinates
            */
        }
    }

    return getFallbackCoordinates(
        mission.location
    );
}


/* -------------------------------------------------
   ACCESS
------------------------------------------------- */

function isInvestigatedContact(
    contact
) {
    return (
        contact &&
        (
            contact.investigated ===
                true ||
            contact.investigated ===
                1
        )
    );
}


function missionIsReady(
    mission,
    network
) {
    const intel =
        Number(
            network.intel
        ) ||
        0;

    const intelRequired =
        Number(
            mission.intel_required
        ) ||
        0;

    if (
        intel <
        intelRequired
    ) {
        return false;
    }

    if (
        mission.required_contact
    ) {
        const contact =
            (
                network.contacts ||
                []
            ).find(
                item =>
                    normalizeMapText(
                        item.location
                    ) ===
                    normalizeMapText(
                        mission.required_contact
                    )
            );

        if (
            !isInvestigatedContact(
                contact
            )
        ) {
            return false;
        }
    }

    return true;
}


/* -------------------------------------------------
   AREA RECORDS
------------------------------------------------- */

function createAreaRecord(
    name,
    coordinates
) {
    return {
        name,

        latitude:
            coordinates.latitude,

        longitude:
            coordinates.longitude,

        missions:
            [],

        contacts:
            []
    };
}


function getAreaRecord(
    areas,
    name,
    coordinates
) {
    const key =
        normalizeMapText(
            name
        );

    if (
        !areas.has(
            key
        )
    ) {
        areas.set(
            key,
            createAreaRecord(
                name,
                coordinates
            )
        );
    }

    return areas.get(
        key
    );
}


/* -------------------------------------------------
   MISSION STATE
------------------------------------------------- */

function getHistoryForMission(
    history,
    mission
) {
    return history.filter(
        item =>
            item.title ===
            mission.title
    );
}


function missionIsActive(
    activeAssignments,
    mission
) {
    return activeAssignments.some(
        assignment =>
            assignment.title ===
            mission.title
    );
}


function getMissionMapState(
    mission,
    history,
    activeAssignments,
    network
) {
    const missionHistory =
        getHistoryForMission(
            history,
            mission
        );

    const active =
        missionIsActive(
            activeAssignments,
            mission
        );

    const successful =
        missionHistory.filter(
            item =>
                item.status ===
                "Completed"
        ).length;

    const failed =
        missionHistory.filter(
            item =>
                item.status !==
                "Completed"
        ).length;

    const ready =
        missionIsReady(
            mission,
            network
        );


    if (
        active
    ) {
        return {
            label:
                "Active",

            className:
                "active",

            successful,
            failed
        };
    }


    if (
        successful >
        0
    ) {
        return {
            label:
                "Completed",

            className:
                "completed",

            successful,
            failed
        };
    }


    if (
        failed >
        0
    ) {
        return {
            label:
                "Failed",

            className:
                "failed",

            successful,
            failed
        };
    }


    if (
        !ready
    ) {
        return {
            label:
                "Area of interest",

            className:
                "interest",

            successful,
            failed
        };
    }


    return {
        label:
            "Available",

        className:
            "available",

        successful,
        failed
    };
}


/* -------------------------------------------------
   VISIBLE DATA
------------------------------------------------- */

function getVisibleAreaData(
    area
) {
    const visibleMissions =
        area.missions.filter(
            item =>
                mapVisibility[
                    item.state.className
                ]
        );

    const visibleContacts =
        mapVisibility.interest
            ? area.contacts
            : [];


    if (
        visibleMissions.length ===
            0 &&
        visibleContacts.length ===
            0
    ) {
        return null;
    }


    const counts = {
        active: 0,
        completed: 0,
        failed: 0,
        interest: 0,
        available: 0
    };


    visibleMissions.forEach(
        item => {

            if (
                counts[
                    item.state.className
                ] !==
                undefined
            ) {
                counts[
                    item.state.className
                ]++;
            }
        }
    );


    return {
        ...area,

        missions:
            visibleMissions,

        contacts:
            visibleContacts,

        counts
    };
}


/* -------------------------------------------------
   MARKER STATE
------------------------------------------------- */

function getAreaMarkerType(
    area
) {
    if (
        area.counts.active >
        0
    ) {
        return "active";
    }

    if (
        area.counts.completed >
        0
    ) {
        return "completed";
    }

    if (
        area.counts.failed >
        0
    ) {
        return "failed";
    }

    if (
        area.counts.interest >
            0 ||
        area.contacts.length >
            0
    ) {
        return "interest";
    }

    return "available";
}


function getMarkerColour(
    type
) {
    if (
        type ===
        "active"
    ) {
        return "#b52029";
    }

    if (
        type ===
        "completed"
    ) {
        return "#3f7758";
    }

    if (
        type ===
        "failed"
    ) {
        return "#8c343b";
    }

    if (
        type ===
        "interest"
    ) {
        return "#b88948";
    }

    return "#67747c";
}


/* -------------------------------------------------
   MAP → PAGE NAVIGATION
------------------------------------------------- */

function focusMapTarget(
    element
) {
    if (
        !element
    ) {
        return false;
    }

    document
        .querySelectorAll(
            ".map-focus-target"
        )
        .forEach(
            item => {
                item.classList.remove(
                    "map-focus-target"
                );
            }
        );


    element.classList.add(
        "map-focus-target"
    );


    element.scrollIntoView({
        behavior:
            "smooth",

        block:
            "center"
    });


    setTimeout(
        () => {
            element.classList.remove(
                "map-focus-target"
            );
        },
        2800
    );


    return true;
}


function findCardByTitle(
    container,
    selectors,
    title
) {
    if (
        !container
    ) {
        return null;
    }

    const wanted =
        normalizeMapText(
            title
        );

    const cards =
        container.querySelectorAll(
            selectors
        );


    for (
        const card of cards
    ) {
        const heading =
            card.querySelector(
                "h2, h3, h4"
            );

        if (
            heading &&
            normalizeMapText(
                heading.textContent
            ) ===
            wanted
        ) {
            return card;
        }
    }


    return null;
}


function jumpToAvailableContract(
    mission
) {
    /*
        currentBoardGroups,
        currentMissionPage and
        renderMissionPage come from
        missions.js, which loads before
        this file
    */

    if (
        typeof currentBoardGroups ===
            "undefined" ||
        !Array.isArray(
            currentBoardGroups
        ) ||
        currentBoardGroups.length ===
            0
    ) {
        showMapActionStatus(
            "Contract board is still loading",
            true
        );

        return;
    }


    const pageIndex =
        currentBoardGroups
            .findIndex(
                group =>
                    group.some(
                        item =>
                            Number(
                                item.id
                            ) ===
                            Number(
                                mission.id
                            )
                    )
            );


    if (
        pageIndex <
        0
    ) {
        showMapActionStatus(
            "This contract is not currently on the pigeon board",
            true
        );

        return;
    }


    currentMissionPage =
        pageIndex;


    if (
        typeof renderMissionPage ===
        "function"
    ) {
        renderMissionPage();
    }


    setTimeout(
        () => {

            const board =
                document.getElementById(
                    "mission-list"
                );

            const card =
                findCardByTitle(
                    board,
                    ".mission-page-card, .contract",
                    mission.title
                );


            if (
                focusMapTarget(
                    card
                )
            ) {
                showMapActionStatus(
                    "Showing contract: " +
                    mission.title
                );

            } else {
                showMapActionStatus(
                    "Contract found, but the card could not be focused",
                    true
                );
            }

        },
        50
    );
}


function jumpToActiveOperation(
    mission
) {
    const container =
        document.getElementById(
            "active-missions"
        );

    const operation =
        findCardByTitle(
            container,
            ".operation-row, article",
            mission.title
        );


    if (
        focusMapTarget(
            operation
        )
    ) {
        showMapActionStatus(
            "Showing active operation: " +
            mission.title
        );

        return;
    }


    /*
        Active missions refresh every
        few seconds. Force one refresh
        if it is not in the DOM yet.
    */

    if (
        typeof loadActiveMissions ===
        "function"
    ) {
        loadActiveMissions();
    }


    setTimeout(
        () => {

            const refreshed =
                findCardByTitle(
                    container,
                    ".operation-row, article",
                    mission.title
                );


            if (
                focusMapTarget(
                    refreshed
                )
            ) {
                showMapActionStatus(
                    "Showing active operation: " +
                    mission.title
                );

            } else {
                showMapActionStatus(
                    "Active operation could not be found",
                    true
                );
            }

        },
        350
    );
}


function jumpToMissionHistory(
    mission
) {
    const container =
        document.getElementById(
            "mission-history"
        );


    function findHistoryCard() {
        return findCardByTitle(
            container,
            ".history-card, article",
            mission.title
        );
    }


    const existing =
        findHistoryCard();


    if (
        focusMapTarget(
            existing
        )
    ) {
        showMapActionStatus(
            "Showing mission history: " +
            mission.title
        );

        return;
    }


    if (
        typeof window
            .loadMissionHistory ===
        "function"
    ) {
        window
            .loadMissionHistory();
    }


    setTimeout(
        () => {

            const card =
                findHistoryCard();


            if (
                focusMapTarget(
                    card
                )
            ) {
                showMapActionStatus(
                    "Showing mission history: " +
                    mission.title
                );

            } else {
                showMapActionStatus(
                    "Mission history entry could not be found",
                    true
                );
            }

        },
        400
    );
}


function handleMapMissionAction(
    missionId,
    state
) {
    const mission =
        findMapMission(
            missionId
        );


    if (
        !mission
    ) {
        showMapActionStatus(
            "Mission could not be found",
            true
        );

        return;
    }


    if (
        brotherhoodMap
    ) {
        brotherhoodMap
            .closePopup();
    }


    if (
        state ===
        "active"
    ) {
        jumpToActiveOperation(
            mission
        );

        return;
    }


    if (
        state ===
            "completed" ||
        state ===
            "failed"
    ) {
        jumpToMissionHistory(
            mission
        );

        return;
    }


    jumpToAvailableContract(
        mission
    );
}


/* -------------------------------------------------
   POPUP
------------------------------------------------- */

function getMissionActionText(
    state
) {
    if (
        state ===
        "active"
    ) {
        return "View operation";
    }

    if (
        state ===
            "completed" ||
        state ===
            "failed"
    ) {
        return "View history";
    }

    if (
        state ===
        "interest"
    ) {
        return "View lead";
    }

    return "View contract";
}


function getMissionSymbol(
    state
) {
    if (
        state ===
        "active"
    ) {
        return "●";
    }

    if (
        state ===
        "completed"
    ) {
        return "✓";
    }

    if (
        state ===
        "failed"
    ) {
        return "×";
    }

    if (
        state ===
        "interest"
    ) {
        return "◆";
    }

    return "◇";
}


function createMissionPopupList(
    area
) {
    const missions =
        area.missions.slice(
            0,
            8
        );


    let html =
        '<div class="world-map-popup-missions">';


    missions.forEach(
        item => {

            const state =
                item.state.className;

            const actionText =
                getMissionActionText(
                    state
                );


            html +=
                '<div class="world-map-popup-mission">' +

                '<span class="map-mission-symbol map-mission-' +
                state +
                '">' +
                getMissionSymbol(
                    state
                ) +
                "</span>" +

                '<div class="world-map-popup-mission-info">' +

                "<strong>" +
                escapeMapHtml(
                    item.mission.title
                ) +
                "</strong>" +

                "<small>" +
                escapeMapHtml(
                    item.state.label
                ) +
                " · " +
                escapeMapHtml(
                    item.mission.difficulty
                ) +
                "</small>" +

                "</div>" +

                '<button ' +
                'type="button" ' +
                'class="map-jump-button" ' +
                'data-map-mission-id="' +
                Number(
                    item.mission.id
                ) +
                '" ' +
                'data-map-mission-state="' +
                escapeMapHtml(
                    state
                ) +
                '">' +
                escapeMapHtml(
                    actionText
                ) +
                "</button>" +

                "</div>";
        }
    );


    if (
        area.missions.length >
        missions.length
    ) {
        html +=
            '<div class="world-map-popup-more">' +
            "+" +
            (
                area.missions.length -
                missions.length
            ) +
            " more contracts" +
            "</div>";
    }


    html +=
        "</div>";


    return html;
}


function createAreaPopup(
    area
) {
    let html =
        '<div class="world-map-popup-content">' +

        '<span class="world-map-popup-kicker">' +
        "Brotherhood intelligence" +
        "</span>" +

        "<h3>" +
        escapeMapHtml(
            area.name
        ) +
        "</h3>" +

        '<div class="world-map-popup-stats">';


    if (
        area.counts.active >
        0
    ) {
        html +=
            "<span><b>" +
            area.counts.active +
            "</b> active</span>";
    }


    if (
        area.counts.completed >
        0
    ) {
        html +=
            "<span><b>" +
            area.counts.completed +
            "</b> completed</span>";
    }


    if (
        area.counts.failed >
        0
    ) {
        html +=
            "<span><b>" +
            area.counts.failed +
            "</b> failed</span>";
    }


    if (
        area.counts.interest >
        0
    ) {
        html +=
            "<span><b>" +
            area.counts.interest +
            "</b> interest</span>";
    }


    if (
        area.counts.available >
        0
    ) {
        html +=
            "<span><b>" +
            area.counts.available +
            "</b> available</span>";
    }


    if (
        area.contacts.length >
        0
    ) {
        html +=
            "<span><b>" +
            area.contacts.length +
            "</b> contacts</span>";
    }


    html +=
        "</div>";


    if (
        area.contacts.length >
        0
    ) {
        html +=
            '<div class="world-map-popup-contacts">' +

            "<strong>Network:</strong> " +

            area.contacts
                .map(
                    contact =>
                        escapeMapHtml(
                            contact.name ||
                            contact.specialty ||
                            contact.location
                        )
                )
                .join(
                    " · "
                ) +

            "</div>";
    }


    if (
        area.missions.length >
        0
    ) {
        html +=
            createMissionPopupList(
                area
            );
    }


    html +=
        "</div>";


    return html;
}


/* -------------------------------------------------
   MARKERS
------------------------------------------------- */

function addAreaMarker(
    area
) {
    const type =
        getAreaMarkerType(
            area
        );

    const colour =
        getMarkerColour(
            type
        );

    const totalActivity =
        area.missions.length +
        area.contacts.length;

    const radius =
        Math.min(
            17,
            9 +
            totalActivity
        );


    if (
        type ===
            "active" ||
        type ===
            "interest"
    ) {
        L.circleMarker(
            [
                area.latitude,
                area.longitude
            ],
            {
                radius:
                    radius +
                    6,

                color:
                    colour,

                fillColor:
                    colour,

                fillOpacity:
                    0.08,

                opacity:
                    0.35,

                weight:
                    1
            }
        ).addTo(
            brotherhoodMapLayer
        );
    }


    const marker =
        L.circleMarker(
            [
                area.latitude,
                area.longitude
            ],
            {
                radius,

                color:
                    "#f4f5f3",

                weight:
                    2,

                fillColor:
                    colour,

                fillOpacity:
                    0.95
            }
        );


    marker.bindTooltip(
        area.name,
        {
            direction:
                "top",

            offset:
                [
                    0,
                    -8
                ]
        }
    );


    marker.bindPopup(
        createAreaPopup(
            area
        ),
        {
            className:
                "world-map-popup",

            maxWidth:
                360
        }
    );


    marker.addTo(
        brotherhoodMapLayer
    );


    return marker;
}


/* -------------------------------------------------
   SUMMARY
------------------------------------------------- */

function renderMapSummary(
    visibleAreas
) {
    if (
        !worldMapSummary
    ) {
        return;
    }


    worldMapSummary.textContent =
        "";


    const totals = {
        active: 0,
        completed: 0,
        failed: 0,
        interest: 0,
        available: 0
    };


    visibleAreas.forEach(
        area => {

            Object.keys(
                totals
            ).forEach(
                type => {

                    totals[
                        type
                    ] +=
                        area.counts[
                            type
                        ] ||
                        0;
                }
            );
        }
    );


    const items = [
        {
            label:
                "Active",

            value:
                totals.active,

            type:
                "active"
        },

        {
            label:
                "Completed",

            value:
                totals.completed,

            type:
                "completed"
        },

        {
            label:
                "Failed",

            value:
                totals.failed,

            type:
                "failed"
        },

        {
            label:
                "Interest",

            value:
                totals.interest,

            type:
                "interest"
        },

        {
            label:
                "Available",

            value:
                totals.available,

            type:
                "available"
        }
    ];


    items.forEach(
        item => {

            if (
                !mapVisibility[
                    item.type
                ]
            ) {
                return;
            }


            const chip =
                document.createElement(
                    "div"
                );

            chip.className =
                "world-map-summary-item";


            const value =
                document.createElement(
                    "strong"
                );

            value.textContent =
                item.value;


            const label =
                document.createElement(
                    "span"
                );

            label.textContent =
                item.label;


            chip.append(
                value,
                label
            );


            worldMapSummary
                .appendChild(
                    chip
                );
        }
    );


    if (
        worldMapSummary.children.length ===
        0
    ) {
        const empty =
            document.createElement(
                "div"
            );

        empty.className =
            "world-map-filter-empty";

        empty.textContent =
            "All map categories are hidden";

        worldMapSummary
            .appendChild(
                empty
            );
    }
}


/* -------------------------------------------------
   FILTER MAP
------------------------------------------------- */

function renderFilteredMap() {
    if (
        !brotherhoodMapLayer
    ) {
        return;
    }


    brotherhoodMapLayer
        .clearLayers();


    const visibleAreas =
        [];


    operationalAreas.forEach(
        area => {

            const visibleArea =
                getVisibleAreaData(
                    area
                );


            if (
                !visibleArea
            ) {
                return;
            }


            visibleAreas.push(
                visibleArea
            );


            addAreaMarker(
                visibleArea
            );
        }
    );


    renderMapSummary(
        visibleAreas
    );


    worldMapFilters.forEach(
        button => {

            const type =
                button.dataset
                    .mapFilter;

            const enabled =
                mapVisibility[
                    type
                ];


            button.classList.toggle(
                "active",
                enabled
            );


            button.classList.toggle(
                "disabled",
                !enabled
            );


            button.setAttribute(
                "aria-pressed",
                enabled
                    ? "true"
                    : "false"
            );
        }
    );
}


/* -------------------------------------------------
   FILTER BUTTONS
------------------------------------------------- */

function setupMapFilters() {
    worldMapFilters.forEach(
        button => {

            button.addEventListener(
                "click",
                () => {

                    const type =
                        button.dataset
                            .mapFilter;


                    if (
                        mapVisibility[
                            type
                        ] ===
                        undefined
                    ) {
                        return;
                    }


                    mapVisibility[
                        type
                    ] =
                        !mapVisibility[
                            type
                        ];


                    renderFilteredMap();
                }
            );
        }
    );
}


/* -------------------------------------------------
   POPUP BUTTONS
------------------------------------------------- */

function setupMapMissionButtons() {
    document.addEventListener(
        "click",
        event => {

            const button =
                event.target.closest(
                    ".map-jump-button"
                );


            if (
                !button
            ) {
                return;
            }


            const missionId =
                button.dataset
                    .mapMissionId;

            const state =
                button.dataset
                    .mapMissionState;


            handleMapMissionAction(
                missionId,
                state
            );
        }
    );
}


/* -------------------------------------------------
   BUILD AREAS
------------------------------------------------- */

async function buildOperationalAreas(
    missions,
    history,
    assignments,
    network
) {
    const areas =
        new Map();


    for (
        const mission of missions
    ) {
        const coordinates =
            await getMissionCoordinates(
                mission
            );


        if (
            !coordinates
        ) {
            continue;
        }


        const area =
            getAreaRecord(
                areas,
                mission.location,
                coordinates
            );


        const state =
            getMissionMapState(
                mission,
                history,
                assignments,
                network
            );


        area.missions.push({
            mission,
            state
        });
    }


    const contacts =
        network.contacts ||
        [];


    contacts.forEach(
        contact => {

            const existingArea =
                areas.get(
                    normalizeMapText(
                        contact.location
                    )
                );


            if (
                existingArea
            ) {
                existingArea
                    .contacts
                    .push(
                        contact
                    );

                return;
            }


            const coordinates =
                getFallbackCoordinates(
                    contact.location
                );


            if (
                !coordinates
            ) {
                return;
            }


            const area =
                getAreaRecord(
                    areas,
                    contact.location,
                    coordinates
                );


            area.contacts.push(
                contact
            );
        }
    );


    return areas;
}


/* -------------------------------------------------
   INITIAL MAP
------------------------------------------------- */

function initialiseWorldMap() {
    if (
        !worldMapElement ||
        typeof L ===
        "undefined"
    ) {
        return false;
    }


    if (
        brotherhoodMap
    ) {
        return true;
    }


    brotherhoodMap =
        L.map(
            worldMapElement,
            {
                worldCopyJump:
                    true,

                minZoom:
                    2,

                zoomControl:
                    true
            }
        )
            .setView(
                [
                    41.5,
                    15
                ],
                4
            );


    L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            maxZoom:
                18,

            attribution:
                "&copy; OpenStreetMap contributors"
        }
    )
        .addTo(
            brotherhoodMap
        );


    brotherhoodMapLayer =
        L.layerGroup()
            .addTo(
                brotherhoodMap
            );


    setTimeout(
        () => {

            brotherhoodMap
                .invalidateSize();

        },
        150
    );


    return true;
}


/* -------------------------------------------------
   LOAD MAP DATA
------------------------------------------------- */

async function loadWorldMap() {
    if (
        !worldMapElement
    ) {
        return;
    }


    if (
        !initialiseWorldMap()
    ) {
        worldMapElement.innerHTML =
            '<div class="world-map-error">Unable to load map library</div>';

        return;
    }


    try {
        const [
            missions,
            history,
            assignments,
            network
        ] =
            await Promise.all([
                fetchMapJson(
                    "/api/missions"
                ),

                fetchMapJson(
                    "/api/history"
                ),

                fetchMapJson(
                    "/api/assignments"
                ),

                fetchMapJson(
                    "/api/network"
                )
            ]);


        mapMissions =
            Array.isArray(
                missions
            )
                ? missions
                : [];


        operationalAreas =
            await buildOperationalAreas(
                mapMissions,
                Array.isArray(
                    history
                )
                    ? history
                    : [],
                Array.isArray(
                    assignments
                )
                    ? assignments
                    : [],
                network ||
                {
                    intel:
                        0,

                    contacts:
                        []
                }
            );


        renderFilteredMap();


        if (
            !hasFittedWorldMap
        ) {
            const bounds =
                [];


            operationalAreas.forEach(
                area => {

                    bounds.push([
                        area.latitude,
                        area.longitude
                    ]);
                }
            );


            if (
                bounds.length >
                0
            ) {
                brotherhoodMap
                    .fitBounds(
                        bounds,
                        {
                            padding:
                                [
                                    35,
                                    35
                                ],

                            maxZoom:
                                6
                        }
                    );


                hasFittedWorldMap =
                    true;
            }
        }


        if (
            operationalAreas.size ===
                0 &&
            worldMapSummary
        ) {
            worldMapSummary.textContent =
                "No mapped Brotherhood activity yet";
        }

    } catch (
        error
    ) {
        console.error(
            "Unable to load operational map",
            error
        );


        if (
            worldMapSummary
        ) {
            worldMapSummary.textContent =
                "Operational map unavailable";
        }
    }
}


/* -------------------------------------------------
   START
------------------------------------------------- */

setupMapFilters();
setupMapMissionButtons();

loadWorldMap();


setInterval(
    () => {

        if (
            document.visibilityState ===
            "visible"
        ) {
            loadWorldMap();
        }

    },
    10000
);