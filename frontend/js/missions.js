const missionList = document.getElementById("mission-list");
const activeMissions = document.getElementById("active-missions");
const missionAlerts = document.getElementById("mission-alerts");
const missionSummary = document.getElementById("mission-summary");
const recoveryOptions = document.getElementById("recovery-options");
const activeRecoveries = document.getElementById("active-recoveries");
const missionBoardCount = document.getElementById("mission-board-count");
const missionBoardClock = document.getElementById("mission-board-clock");
const missionPrevButton = document.getElementById("mission-prev-button");
const missionNextButton = document.getElementById("mission-next-button");
const missionPageLabel = document.getElementById("mission-page-label");
const resourceSummary = document.getElementById("resource-summary");

const eventModal = document.getElementById("mission-event-modal");
const eventModalContent = document.getElementById("mission-event-content");
const eventModalClose = document.getElementById("mission-event-close");

const resultModal = document.getElementById("mission-result-modal");
const resultModalContent = document.getElementById("mission-result-content");
const resultModalClose = document.getElementById("mission-result-close");

const recoverySection = document.getElementById("recovery-section");


const MISSION_BOARD_DURATION =
    10 * 60 * 1000;


const ROMAN_RANKS = [
    "Recluta",
    "Servitore",
    "Assistente",
    "Milite",
    "Discepolo",
    "Mercenario",
    "Guerriero",
    "Veterano",
    "Maestro",
    "Assassino"
];


const CAMPAIGN_RESULT_CLUES = {
    "Intercept a Borgia dead drop":
        "Borgia correspondence",

    "Disable the tower watch":
        "Tuscan signal pattern",

    "Recover an encoded ledger":
        "Templar financial ledger",

    "Steal the Galata cipher":
        "Galata cipher",

    "Steal Templar documents":
        "Vault location"
};


let previousActiveMissionIds =
    null;

let previousActiveRecoveryIds =
    null;

let currentBoardWindow =
    getMissionBoardWindow();

let currentBoardGroups =
    [];

let currentAvailableAssassins =
    [];

let currentResources =
    [];

let currentNetwork = {
    intel:
        0,

    contacts:
        []
};

let currentCampaign =
    null;

let currentMissionPage =
    0;

let popupAssignmentId =
    null;

const dismissedEvents =
    new Set();

let knownMissionResultIds =
    null;

let missionResultQueue =
    [];

let currentMissionResult =
    null;

let resultPopupOpen =
    false;


/* -------------------------------------------------
   USED MISSIONS FOR CURRENT BOARD
------------------------------------------------- */

function getUsedMissionStorageKey() {
    return (
        "ac_brotherhood_used_missions_" +
        getMissionBoardWindow()
    );
}


function getUsedMissionTitles() {
    try {
        const stored =
            localStorage.getItem(
                getUsedMissionStorageKey()
            );

        if (
            !stored
        ) {
            return [];
        }

        const parsed =
            JSON.parse(
                stored
            );

        return Array.isArray(
            parsed
        )
            ? parsed
            : [];

    } catch (
        error
    ) {
        return [];
    }
}


function markMissionUsed(
    title
) {
    if (
        !title
    ) {
        return;
    }

    const used =
        getUsedMissionTitles();

    if (
        !used.includes(
            title
        )
    ) {
        used.push(
            title
        );

        localStorage.setItem(
            getUsedMissionStorageKey(),
            JSON.stringify(
                used
            )
        );
    }
}


function rememberActiveAssignmentsForCurrentBoard(
    assignments
) {
    const windowStart =
        getMissionBoardWindow() *
        MISSION_BOARD_DURATION;

    assignments.forEach(
        assignment => {

            const startedAt =
                Number(
                    assignment.started_at
                ) ||
                0;

            if (
                startedAt >=
                windowStart
            ) {
                markMissionUsed(
                    assignment.title
                );
            }
        }
    );
}


function rememberPendingResult(
    assignmentId
) {
    sessionStorage.setItem(
        "pendingMissionResultId",
        String(
            assignmentId
        )
    );
}


/* -------------------------------------------------
   BASIC HELPERS
------------------------------------------------- */

function formatDuration(
    seconds
) {
    if (
        seconds <
        60
    ) {
        return seconds +
            " sec";
    }

    return Math.round(
        seconds /
        60
    ) +
    " min";
}


function formatRemaining(
    milliseconds
) {
    if (
        milliseconds <=
        0
    ) {
        return "00:00";
    }

    const totalSeconds =
        Math.ceil(
            milliseconds /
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

    return String(
        minutes
    ).padStart(
        2,
        "0"
    ) +
    ":" +
    String(
        seconds
    ).padStart(
        2,
        "0"
    );
}


function getRomanRank(
    level
) {
    const safeLevel =
        Math.max(
            1,
            Number(
                level
            ) ||
            1
        );

    return ROMAN_RANKS[
        Math.min(
            safeLevel,
            ROMAN_RANKS.length
        ) -
        1
    ];
}


function getRiskClass(
    difficulty
) {
    if (
        difficulty ===
        "Easy"
    ) {
        return "risk-easy";
    }

    if (
        difficulty ===
        "Medium"
    ) {
        return "risk-medium";
    }

    return "risk-hard";
}


function getIntelReward(
    difficulty
) {
    if (
        difficulty ===
        "Easy"
    ) {
        return 1;
    }

    if (
        difficulty ===
        "Medium"
    ) {
        return 2;
    }

    return 3;
}


function createOperationMeta(
    label,
    value
) {
    const paragraph =
        document.createElement(
            "p"
        );

    paragraph.className =
        "operation-meta";

    const strong =
        document.createElement(
            "strong"
        );

    strong.textContent =
        label +
        ": ";

    paragraph.append(
        strong,
        value
    );

    return paragraph;
}


function createContractData(
    label,
    value
) {
    const row =
        document.createElement(
            "div"
        );

    row.className =
        "contract-data";

    const heading =
        document.createElement(
            "strong"
        );

    heading.textContent =
        label;

    const text =
        document.createElement(
            "span"
        );

    text.textContent =
        value;

    row.append(
        heading,
        text
    );

    return row;
}


function updateCountdowns() {
    document
        .querySelectorAll(
            "[data-operation-ends]"
        )
        .forEach(
            element => {

                const endsAt =
                    Number(
                        element.dataset.operationEnds
                    );

                element.textContent =
                    formatRemaining(
                        endsAt -
                        Date.now()
                    );
            }
        );
}


/* -------------------------------------------------
   MISSION BOARD
------------------------------------------------- */

function getMissionBoardWindow() {
    return Math.floor(
        Date.now() /
        MISSION_BOARD_DURATION
    );
}


function getMissionBoardExpiresAt(
    windowId
) {
    return (
        windowId +
        1
    ) *
    MISSION_BOARD_DURATION;
}


function hashString(
    text
) {
    let hash =
        2166136261;

    for (
        let index =
            0;

        index <
            text.length;

        index++
    ) {
        hash ^=
            text.charCodeAt(
                index
            );

        hash =
            Math.imul(
                hash,
                16777619
            );
    }

    return hash >>>
        0;
}


function createSeededRandom(
    seed
) {
    let state =
        hashString(
            String(
                seed
            )
        );

    return function () {

        state +=
            0x6D2B79F5;

        let value =
            state;

        value =
            Math.imul(
                value ^
                value >>> 15,

                value |
                1
            );

        value ^=
            value +
            Math.imul(
                value ^
                value >>> 7,

                value |
                61
            );

        return (
            (
                value ^
                value >>> 14
            ) >>>
            0
        ) /
        4294967296;
    };
}


function shuffleWithSeed(
    items,
    seed
) {
    const result = [
        ...items
    ];

    const random =
        createSeededRandom(
            seed
        );

    for (
        let index =
            result.length -
            1;

        index >
            0;

        index--
    ) {
        const other =
            Math.floor(
                random() *
                (
                    index +
                    1
                )
            );

        const current =
            result[
                index
            ];

        result[
            index
        ] =
            result[
                other
            ];

        result[
            other
        ] =
            current;
    }

    return result;
}


function createMissionGroups(
    missions,
    windowId
) {
    const availableMissions =
        missions.filter(
            mission =>
                !mission.used_this_board
        );

    const easy =
        shuffleWithSeed(
            availableMissions.filter(
                mission =>
                    mission.difficulty ===
                    "Easy"
            ),

            windowId +
            "-easy"
        );

    const medium =
        shuffleWithSeed(
            availableMissions.filter(
                mission =>
                    mission.difficulty ===
                    "Medium"
            ),

            windowId +
            "-medium"
        );

    const hard =
        shuffleWithSeed(
            availableMissions.filter(
                mission =>
                    mission.difficulty ===
                    "Hard"
            ),

            windowId +
            "-hard"
        );

    const groupCount =
        Math.max(
            easy.length,
            medium.length,
            hard.length
        );

    const groups =
        [];

    for (
        let index =
            0;

        index <
            groupCount;

        index++
    ) {
        const group =
            [];

        if (
            easy[
                index
            ]
        ) {
            group.push(
                easy[
                    index
                ]
            );
        }

        if (
            medium[
                index
            ]
        ) {
            group.push(
                medium[
                    index
                ]
            );
        }

        if (
            hard[
                index
            ]
        ) {
            group.push(
                hard[
                    index
                ]
            );
        }

        groups.push(
            group
        );
    }

    return groups;
}


function updateMissionBoardClock() {
    const actualWindow =
        getMissionBoardWindow();

    if (
        actualWindow !==
        currentBoardWindow
    ) {
        currentBoardWindow =
            actualWindow;

        currentMissionPage =
            0;

        loadMissionBoard();

        return;
    }

    const expiresAt =
        getMissionBoardExpiresAt(
            currentBoardWindow
        );

    missionBoardClock.textContent =
        "Contracts reshuffle in " +
        formatRemaining(
            expiresAt -
            Date.now()
        );
}


function contactIsInvestigated(
    location
) {
    if (
        !location
    ) {
        return true;
    }

    const contact =
        currentNetwork.contacts.find(
            item =>
                item.location ===
                location
        );

    if (
        !contact
    ) {
        return false;
    }

    return (
        contact.investigated ===
            true ||
        contact.investigated ===
            1
    );
}


function getCampaignStepForMission(
    mission
) {
    if (
        !currentCampaign ||
        !Array.isArray(
            currentCampaign.missionTargets
        )
    ) {
        return null;
    }

    const index =
        currentCampaign
            .missionTargets
            .findIndex(
                target =>
                    target &&
                    Number(
                        target.id
                    ) ===
                    Number(
                        mission.id
                    )
            );

    return index >=
        0
        ? index +
            1
        : null;
}


function getMissionAccess(
    mission
) {
    const reasons =
        [];

    const intelRequired =
        Number(
            mission.intel_required
        ) ||
        0;

    const currentIntel =
        Number(
            currentNetwork.intel
        ) ||
        0;

    const campaignStep =
        getCampaignStepForMission(
            mission
        );

    if (
        currentIntel <
        intelRequired
    ) {
        reasons.push(
            "Need " +
            intelRequired +
            " Intel · you have " +
            currentIntel
        );
    }

    if (
        mission.required_contact &&
        !contactIsInvestigated(
            mission.required_contact
        )
    ) {
        reasons.push(
            "Investigate the " +
            mission.required_contact +
            " contact"
        );
    }

    if (
        currentCampaign &&
        campaignStep &&
        campaignStep >
            1
    ) {
        const previousClue =
            currentCampaign.clues[
                campaignStep -
                2
            ];

        if (
            previousClue &&
            !previousClue.found
        ) {
            reasons.push(
                "Recover " +
                previousClue.title +
                " first"
            );
        }
    }

    return {
        unlocked:
            reasons.length ===
            0,

        reasons,

        campaignStep
    };
}


function countAllContracts() {
    return currentBoardGroups
        .flat()
        .length;
}


function countReadyContracts() {
    return currentBoardGroups
        .flat()
        .filter(
            mission =>
                getMissionAccess(
                    mission
                ).unlocked
        )
        .length;
}


function renderMissionPage() {
    missionList.textContent =
        "";

    if (
        currentBoardGroups.length ===
        0
    ) {
        const empty =
            document.createElement(
                "div"
            );

        empty.className =
            "mission-board-empty";

        const title =
            document.createElement(
                "h3"
            );

        title.textContent =
            "No contracts available";

        const text =
            document.createElement(
                "p"
            );

        text.textContent =
            "All contracts in this dispatch have already been assigned";

        empty.append(
            title,
            text
        );

        missionList.appendChild(
            empty
        );

        missionPrevButton.disabled =
            true;

        missionNextButton.disabled =
            true;

        missionPageLabel.textContent =
            "No contracts";

        return;
    }

    if (
        currentMissionPage >=
        currentBoardGroups.length
    ) {
        currentMissionPage =
            0;
    }

    if (
        currentMissionPage <
        0
    ) {
        currentMissionPage =
            currentBoardGroups.length -
            1;
    }

    currentBoardGroups[
        currentMissionPage
    ].forEach(
        mission => {

            missionList.appendChild(
                createMissionCard(
                    mission,
                    currentAvailableAssassins
                )
            );
        }
    );

    missionPageLabel.textContent =
        "Group " +
        (
            currentMissionPage +
            1
        ) +
        " / " +
        currentBoardGroups.length;

    missionPrevButton.disabled =
        currentBoardGroups.length <=
        1;

    missionNextButton.disabled =
        currentBoardGroups.length <=
        1;
}


missionPrevButton.addEventListener(
    "click",
    () => {

        if (
            currentBoardGroups.length <=
            1
        ) {
            return;
        }

        currentMissionPage--;

        if (
            currentMissionPage <
            0
        ) {
            currentMissionPage =
                currentBoardGroups.length -
                1;
        }

        renderMissionPage();
    }
);


missionNextButton.addEventListener(
    "click",
    () => {

        if (
            currentBoardGroups.length <=
            1
        ) {
            return;
        }

        currentMissionPage++;

        if (
            currentMissionPage >=
            currentBoardGroups.length
        ) {
            currentMissionPage =
                0;
        }

        renderMissionPage();
    }
);


/* -------------------------------------------------
   MISSION CARD
------------------------------------------------- */

function getMissionBriefing(
    mission
) {
    let note =
        "Field intelligence may change once the team enters the district";

    if (
        mission.hazard ===
        "Rooftops"
    ) {
        note =
            "Rooftop routes reward mobility, but poor climbers can become separated from the team";
    }

    if (
        mission.hazard ===
        "Water"
    ) {
        note =
            "Canals provide useful escape routes, but weak swimmers become a serious liability";
    }

    if (
        mission.hazard ===
        "Guards"
    ) {
        note =
            "Heavy guard presence makes noise and reckless behaviour considerably more dangerous";
    }

    return {
        text:
            mission.intel ||
            "The Brotherhood has only limited intelligence about this contract",

        note
    };
}


function buildMapUrl(
    latitude,
    longitude
) {
    const latitudeRange =
        0.008;

    const longitudeRange =
        0.012;

    const left =
        longitude -
        longitudeRange;

    const right =
        longitude +
        longitudeRange;

    const bottom =
        latitude -
        latitudeRange;

    const top =
        latitude +
        latitudeRange;

    return (
        "https://www.openstreetmap.org/export/embed.html" +
        "?bbox=" +
        encodeURIComponent(
            left +
            "," +
            bottom +
            "," +
            right +
            "," +
            top
        ) +
        "&layer=mapnik" +
        "&marker=" +
        encodeURIComponent(
            latitude +
            "," +
            longitude
        )
    );
}


function createTacticalMap(
    mission
) {
    const section =
        document.createElement(
            "section"
        );

    section.className =
        "tactical-map-section";

    const heading =
        document.createElement(
            "div"
        );

    heading.className =
        "tactical-map-heading";

    const label =
        document.createElement(
            "span"
        );

    label.textContent =
        "Deployment area";

    const area =
        document.createElement(
            "strong"
        );

    area.textContent =
        mission.area_name ||
        mission.location;

    heading.append(
        label,
        area
    );

    const mapShell =
        document.createElement(
            "div"
        );

    mapShell.className =
        "tactical-map-shell";

    const loading =
        document.createElement(
            "div"
        );

    loading.className =
        "map-loading";

    loading.textContent =
        "Loading tactical map";

    mapShell.appendChild(
        loading
    );

    const attribution =
        document.createElement(
            "small"
        );

    attribution.className =
        "map-attribution";

    attribution.textContent =
        "Map data © OpenStreetMap contributors";

    section.append(
        heading,
        mapShell,
        attribution
    );

    function showMap(
        latitude,
        longitude
    ) {
        if (
            !Number.isFinite(
                latitude
            ) ||
            !Number.isFinite(
                longitude
            )
        ) {
            return false;
        }

        mapShell.textContent =
            "";

        const iframe =
            document.createElement(
                "iframe"
            );

        iframe.className =
            "tactical-map";

        iframe.title =
            "Map of " +
            (
                mission.area_name ||
                mission.location
            );

        iframe.src =
            buildMapUrl(
                latitude,
                longitude
            );

        iframe.loading =
            "eager";

        mapShell.appendChild(
            iframe
        );

        return true;
    }

    const latitude =
        Number(
            mission.latitude
        );

    const longitude =
        Number(
            mission.longitude
        );

    if (
        !showMap(
            latitude,
            longitude
        )
    ) {
        fetch(
            "/api/location/" +
            mission.id
        )
            .then(
                response => {

                    if (
                        !response.ok
                    ) {
                        throw new Error();
                    }

                    return response.json();
                }
            )
            .then(
                location => {

                    const loaded =
                        showMap(
                            Number(
                                location.latitude
                            ),

                            Number(
                                location.longitude
                            )
                        );

                    if (
                        !loaded
                    ) {
                        throw new Error();
                    }
                }
            )
            .catch(
                () => {

                    mapShell.innerHTML =
                        '<div class="map-loading map-error">Map unavailable</div>';
                }
            );
    }

    return section;
}


function createStrategySection(
    mission
) {
    const strategy =
        mission.strategy ||
        {
            recommended_classes: [
                mission.preferred_class
            ],

            desirable_traits: [
                "Quick learner"
            ],

            important_stats: [
                mission.main_skill
            ],

            dangerous_weaknesses:
                []
        };

    const section =
        document.createElement(
            "div"
        );

    section.className =
        "mission-strategy";

    const heading =
        document.createElement(
            "div"
        );

    heading.className =
        "strategy-heading";

    heading.textContent =
        "Best fit";

    const grid =
        document.createElement(
            "div"
        );

    grid.className =
        "strategy-grid";

    function addItem(
        label,
        values,
        danger = false
    ) {
        const item =
            document.createElement(
                "div"
            );

        item.className =
            danger
                ? "strategy-item strategy-danger"
                : "strategy-item";

        const title =
            document.createElement(
                "strong"
            );

        title.textContent =
            label;

        const value =
            document.createElement(
                "span"
            );

        value.textContent =
            values.length >
                0
                ? values.join(
                    " · "
                )
                : "None";

        item.append(
            title,
            value
        );

        grid.appendChild(
            item
        );
    }

    addItem(
        "Classes",
        strategy.recommended_classes
    );

    addItem(
        "Traits",
        strategy.desirable_traits
    );

    addItem(
        "Stats",
        strategy.important_stats
    );

    addItem(
        "Avoid",
        strategy.dangerous_weaknesses,
        true
    );

    section.append(
        heading,
        grid
    );

    return section;
}


function createMissionDossier(
    mission
) {
    const details =
        document.createElement(
            "details"
        );

    details.className =
        "mission-dossier";

    const summary =
        document.createElement(
            "summary"
        );

    summary.textContent =
        "Mission briefing";

    const content =
        document.createElement(
            "div"
        );

    content.className =
        "mission-dossier-content";

    const briefing =
        getMissionBriefing(
            mission
        );

    const briefingText =
        document.createElement(
            "p"
        );

    briefingText.className =
        "mission-briefing-text";

    briefingText.textContent =
        briefing.text;

    const fieldNote =
        document.createElement(
            "p"
        );

    fieldNote.className =
        "mission-field-note";

    const fieldLabel =
        document.createElement(
            "strong"
        );

    fieldLabel.textContent =
        "Field note: ";

    fieldNote.append(
        fieldLabel,
        briefing.note
    );

    content.append(
        briefingText,
        fieldNote,
        createStrategySection(
            mission
        )
    );

    details.append(
        summary,
        content
    );

    return details;
}


function evaluateAssassinFit(
    assassin,
    mission
) {
    const strategy =
        mission.strategy ||
        {
            recommended_classes: [
                mission.preferred_class
            ],

            desirable_traits:
                [],

            dangerous_weaknesses:
                []
        };

    let score =
        0;

    const positives =
        [];

    const warnings =
        [];

    if (
        assassin.class ===
        mission.preferred_class
    ) {
        score +=
            3;

        positives.push(
            "preferred class"
        );

    } else if (
        strategy
            .recommended_classes
            .includes(
                assassin.class
            )
    ) {
        score +=
            2;

        positives.push(
            "useful class"
        );
    }

    if (
        strategy
            .desirable_traits
            .includes(
                assassin.trait
            )
    ) {
        score +=
            2;

        positives.push(
            assassin.trait
        );
    }

    let mainStat =
        assassin.agility;

    if (
        mission.main_skill ===
        "Combat"
    ) {
        mainStat =
            assassin.combat;
    }

    if (
        mission.main_skill ===
        "Stealth"
    ) {
        mainStat =
            assassin.stealth;
    }

    if (
        mainStat >=
        8
    ) {
        score +=
            2;

        positives.push(
            "high " +
            mission.main_skill
        );

    } else if (
        mainStat >=
        6
    ) {
        score +=
            1;

        positives.push(
            "good " +
            mission.main_skill
        );
    }

    if (
        strategy
            .dangerous_weaknesses
            .includes(
                assassin.weakness
            )
    ) {
        score -=
            4;

        warnings.push(
            assassin.weakness
        );
    }

    let label =
        "Neutral fit";

    let className =
        "fit-neutral";

    if (
        score >=
        6
    ) {
        label =
            "Strong fit";

        className =
            "fit-strong";

    } else if (
        score >=
        3
    ) {
        label =
            "Good fit";

        className =
            "fit-good";

    } else if (
        score <
        0
    ) {
        label =
            "Risky";

        className =
            "fit-risky";
    }

    return {
        label,
        className,
        positives,
        warnings
    };
}


function createFitNote(
    assassin,
    mission
) {
    const fit =
        evaluateAssassinFit(
            assassin,
            mission
        );

    const note =
        document.createElement(
            "div"
        );

    note.className =
        "assassin-fit " +
        fit.className;

    const title =
        document.createElement(
            "strong"
        );

    title.textContent =
        fit.label;

    const text =
        document.createElement(
            "span"
        );

    const details =
        [];

    if (
        fit.positives.length >
        0
    ) {
        details.push(
            fit.positives.join(
                ", "
            )
        );
    }

    if (
        fit.warnings.length >
        0
    ) {
        details.push(
            "Warning: " +
            fit.warnings.join(
                ", "
            )
        );
    }

    if (
        details.length ===
        0
    ) {
        details.push(
            "No major advantage"
        );
    }

    text.textContent =
        details.join(
            " · "
        );

    note.append(
        title,
        text
    );

    return note;
}


function showChanceBreakdown(
    container,
    result
) {
    container.textContent =
        "";

    const headline =
        document.createElement(
            "strong"
        );

    headline.className =
        "chance-total";

    headline.textContent =
        "Objective success: " +
        result.chance +
        "%";

    const warning =
        document.createElement(
            "p"
        );

    warning.className =
        "chance-warning";

    warning.textContent =
        "Objective success does not guarantee every Assassin returns safely";

    const list =
        document.createElement(
            "div"
        );

    list.className =
        "chance-breakdown";

    result.breakdown.forEach(
        item => {

            const line =
                document.createElement(
                    "div"
                );

            const label =
                document.createElement(
                    "span"
                );

            label.textContent =
                item.label;

            const value =
                document.createElement(
                    "strong"
                );

            value.textContent =
                (
                    item.value >
                    0
                        ? "+"
                        : ""
                ) +
                item.value +
                "%";

            line.append(
                label,
                value
            );

            list.appendChild(
                line
            );
        }
    );

    container.append(
        headline,
        warning,
        list
    );
}


function createResourceSelector() {
    const wrap =
        document.createElement(
            "div"
        );

    wrap.className =
        "mission-resource-picker";

    const label =
        document.createElement(
            "label"
        );

    label.textContent =
        "Mission resource";

    const select =
        document.createElement(
            "select"
        );

    select.name =
        "resource_key";

    const empty =
        document.createElement(
            "option"
        );

    empty.value =
        "";

    empty.textContent =
        "No extra resource";

    select.appendChild(
        empty
    );

    currentResources
        .filter(
            resource =>
                resource.quantity >
                0
        )
        .forEach(
            resource => {

                const option =
                    document.createElement(
                        "option"
                    );

                option.value =
                    resource.key;

                option.textContent =
                    resource.name +
                    " ×" +
                    resource.quantity;

                option.dataset.description =
                    resource.description;

                select.appendChild(
                    option
                );
            }
        );

    const info =
        document.createElement(
            "p"
        );

    info.className =
        "mission-resource-help";

    info.textContent =
        "Optional consumable. It is used when the team leaves";

    select.addEventListener(
        "change",
        () => {

            const resource =
                currentResources.find(
                    item =>
                        item.key ===
                        select.value
                );

            if (
                resource
            ) {
                info.textContent =
                    resource.description +
                    " · available ×" +
                    resource.quantity;

            } else {

                info.textContent =
                    "Optional consumable. It is used when the team leaves";
            }
        }
    );

    wrap.append(
        label,
        select,
        info
    );

    return {
        element:
            wrap,

        select
    };
}


function createTeamPicker(
    mission,
    availableAssassins
) {
    const details =
        document.createElement(
            "details"
        );

    details.className =
        "team-picker";

    const summary =
        document.createElement(
            "summary"
        );

    summary.textContent =
        "Assign team";

    const form =
        document.createElement(
            "form"
        );

    form.action =
        "/assign";

    form.method =
        "POST";

    const missionInput =
        document.createElement(
            "input"
        );

    missionInput.type =
        "hidden";

    missionInput.name =
        "mission_id";

    missionInput.value =
        mission.id;

    const options =
        document.createElement(
            "div"
        );

    options.className =
        "team-options";

    const checkboxes =
        [];

    availableAssassins.forEach(
        assassin => {

            const row =
                document.createElement(
                    "div"
                );

            row.className =
                "team-option team-option-detailed";

            const checkbox =
                document.createElement(
                    "input"
                );

            const checkboxId =
                "mission-" +
                mission.id +
                "-assassin-" +
                assassin.id;

            checkbox.type =
                "checkbox";

            checkbox.id =
                checkboxId;

            checkbox.name =
                "assassin_ids";

            checkbox.value =
                assassin.id;

            const content =
                document.createElement(
                    "label"
                );

            content.htmlFor =
                checkboxId;

            content.className =
                "team-option-content";

            const identity =
                document.createElement(
                    "span"
                );

            identity.className =
                "team-option-name";

            identity.textContent =
                assassin.name +
                " · " +
                getRomanRank(
                    assassin.level
                ) +
                " · " +
                assassin.class;

            const stats =
                document.createElement(
                    "span"
                );

            stats.className =
                "team-option-stats";

            stats.textContent =
                "Combat " +
                assassin.combat +
                " · Stealth " +
                assassin.stealth +
                " · Agility " +
                assassin.agility;

            content.append(
                identity,
                stats,
                createFitNote(
                    assassin,
                    mission
                )
            );

            row.append(
                checkbox,
                content
            );

            options.appendChild(
                row
            );

            checkboxes.push(
                checkbox
            );
        }
    );

    const resourcePicker =
        createResourceSelector();

    const chance =
        document.createElement(
            "div"
        );

    chance.className =
        "chance-box";

    chance.textContent =
        "Choose 1 to 3 available Assassins";

    const button =
        document.createElement(
            "button"
        );

    button.type =
        "submit";

    button.textContent =
        "Dispatch Team";

    button.disabled =
        true;


    let oddsRequest = 0;
    let dispatching = false;

    function updateTeam() {
        const requestNumber = ++oddsRequest;

        if (dispatching) {
            return;
        }

        const selected =
            checkboxes.filter(
                checkbox =>
                    checkbox.checked
            );

        summary.textContent =
            "Assign team · " +
            selected.length +
            "/3";

        checkboxes.forEach(
            checkbox => {

                checkbox.disabled =
                    selected.length >=
                        3 &&
                    !checkbox.checked;
            }
        );

        if (
            selected.length ===
            0
        ) {
            chance.textContent =
                "Choose 1 to 3 available Assassins";

            button.disabled =
                true;

            return;
        }

        button.disabled =
            true;

        chance.textContent =
            "Calculating contract odds...";

        const ids =
            selected.map(
                checkbox =>
                    checkbox.value
            );

        const resource =
            resourcePicker
                .select
                .value;

        let url =
            "/api/team-success-chance/" +
            mission.id +
            "?assassins=" +
            encodeURIComponent(
                ids.join(
                    ","
                )
            );

        if (
            resource
        ) {
            url +=
                "&resource=" +
                encodeURIComponent(
                    resource
                );
        }

        fetch(
            url
        )
            .then(
                response => {

                    if (
                        !response.ok
                    ) {
                        throw new Error();
                    }

                    return response.json();
                }
            )
            .then(
                result => {

                    if (requestNumber !== oddsRequest || dispatching) {
                        return;
                    }

                    showChanceBreakdown(
                        chance,
                        result
                    );

                    button.disabled = false;
                }
            )
            .catch(
                () => {

                    if (requestNumber !== oddsRequest || dispatching) {
                        return;
                    }

                    chance.textContent =
                        "Unable to calculate success chance";

                    button.disabled =
                        true;
                }
            );
    }


    checkboxes.forEach(
        checkbox => {

            checkbox.addEventListener(
                "change",
                updateTeam
            );
        }
    );


    resourcePicker
        .select
        .addEventListener(
            "change",
            updateTeam
        );


    form.addEventListener(
        "submit",
        async event => {

            event.preventDefault();

            if (dispatching || button.disabled) {
                return;
            }

            const selected =
                checkboxes.filter(
                    checkbox =>
                        checkbox.checked
                );

            if (
                selected.length <
                    1 ||
                selected.length >
                    3
            ) {
                chance.textContent =
                    "Choose 1 to 3 available Assassins";

                return;
            }

            dispatching = true;
            oddsRequest++;

            button.disabled =
                true;

            button.textContent =
                "Dispatching...";

            chance.textContent =
                "Sending team to the field...";

            const body =
                new URLSearchParams();

            body.append(
                "mission_id",
                String(
                    mission.id
                )
            );

            selected.forEach(
                checkbox => {

                    body.append(
                        "assassin_ids",
                        checkbox.value
                    );
                }
            );

            if (
                resourcePicker
                    .select
                    .value
            ) {
                body.append(
                    "resource_key",
                    resourcePicker
                        .select
                        .value
                );
            }

            try {
                const response =
                    await fetch(
                        "/assign",
                        {
                            method:
                                "POST",

                            body
                        }
                    );

                if (
                    !response.ok
                ) {
                    const message =
                        await response.text();

                    throw new Error(
                        message ||
                        "Unable to dispatch team"
                    );
                }

                markMissionUsed(
                    mission.title
                );

                currentMissionPage =
                    0;

                await Promise.all([
                    loadActiveMissions(),
                    loadMissionSummary(),
                    loadMissionBoard(),
                    loadRecoveryOptions()
                ]);

                if (
                    typeof window
                        .loadMissionHistory ===
                    "function"
                ) {
                    window
                        .loadMissionHistory();
                }

            } catch (
                error
            ) {
                chance.textContent =
                    error.message ||
                    "Unable to dispatch team";

                button.textContent =
                    "Dispatch Team";

                dispatching = false;
                button.disabled = false;
            }
        }
    );


    if (
        availableAssassins.length ===
        0
    ) {
        summary.textContent =
            "No personnel available";

        chance.textContent =
            "All Brotherhood members are currently unavailable";
    }


    form.append(
        missionInput,
        options,
        resourcePicker.element,
        chance,
        button
    );

    details.append(
        summary,
        form
    );

    return details;
}


function createMissionLockPanel(
    mission,
    access
) {
    const box =
        document.createElement(
            "div"
        );

    box.className =
        "chance-box mission-lock-box";

    const title =
        document.createElement(
            "strong"
        );

    title.className =
        "chance-total";

    title.textContent =
        access.campaignStep
            ? "Requirements"
            : "Intelligence required";

    const reason =
        document.createElement(
            "p"
        );

    reason.className =
        "chance-warning";

    reason.textContent =
        access.reasons.join(
            " · "
        );

    const help =
        document.createElement(
            "p"
        );

    help.className =
        "operation-meta";

    if (
        access.campaignStep &&
        currentCampaign
    ) {
        help.textContent =
            "Current Apple lead: " +
            currentCampaign.objective;

    } else if (
        mission.required_contact
    ) {
        help.textContent =
            "Gather Intel and investigate the " +
            mission.required_contact +
            " contact in Home → Network";

    } else {

        help.textContent =
            "Gather more Intel through Network operations or successful missions";
    }

    box.append(
        title,
        reason,
        help
    );

    return box;
}


function createMissionCard(
    mission,
    availableAssassins
) {
    const access =
        getMissionAccess(
            mission
        );

    const article =
        document.createElement(
            "article"
        );

    article.className =
        "contract mission-page-card " +
        (
            mission.difficulty ===
                "Easy"
                ? "contract-easy"
                : mission.difficulty ===
                    "Medium"
                    ? "contract-medium"
                    : "contract-hard"
        );

    if (
        access.campaignStep
    ) {
        article.classList.add(
            "campaign-contract"
        );
    }

    const header =
        document.createElement(
            "div"
        );

    header.className =
        "contract-header";

    const top =
        document.createElement(
            "div"
        );

    top.className =
        "contract-top-line";

    const type =
        document.createElement(
            "span"
        );

    type.className =
        "contract-type";

    if (
        access.campaignStep
    ) {
        type.textContent =
            access.unlocked
                ? "Campaign · " +
                    access.campaignStep +
                    "/5"
                : "Campaign";

    } else {

        type.textContent =
            access.unlocked
                ? mission.contract_type ||
                    "Contract"
                : "Locked";
    }

    const location =
        document.createElement(
            "span"
        );

    location.className =
        "contract-location";

    location.textContent =
        mission.location;

    top.append(
        type,
        location
    );

    const titleRow =
        document.createElement(
            "div"
        );

    titleRow.className =
        "contract-title-row";

    const title =
        document.createElement(
            "h3"
        );

    title.textContent =
        mission.title;

    const difficulty =
        document.createElement(
            "span"
        );

    difficulty.className =
        "risk-label " +
        getRiskClass(
            mission.difficulty
        );

    difficulty.textContent =
        mission.difficulty;

    titleRow.append(
        title,
        difficulty
    );

    header.append(
        top,
        titleRow
    );

    const body =
        document.createElement(
            "div"
        );

    body.className =
        "contract-body";

    const quickData =
        document.createElement(
            "div"
        );

    quickData.className =
        "contract-quick-data";

    quickData.append(
        createContractData(
            "Reward",
            mission.reward +
                " XP"
        ),

        createContractData(
            "Duration",
            formatDuration(
                mission.duration_seconds
            )
        ),

        createContractData(
            "Intel",
            (
                Number(
                    mission.intel_required
                ) ||
                0
            ) +
            " required"
        ),

        createContractData(
            "Lead",

            mission.required_contact
                ? mission.required_contact +
                    " Network"
                : "Open"
        )
    );

    body.append(
        quickData,
        createTacticalMap(
            mission
        ),
        createMissionDossier(
            mission
        )
    );

    if (
        access.unlocked
    ) {
        body.appendChild(
            createTeamPicker(
                mission,
                availableAssassins
            )
        );

    } else {

        body.appendChild(
            createMissionLockPanel(
                mission,
                access
            )
        );
    }

    article.append(
        header,
        body
    );

    return article;
}


/* -------------------------------------------------
   RESOURCE SUMMARY
------------------------------------------------- */

function renderResourceSummary() {
    if (
        !resourceSummary
    ) {
        return;
    }

    resourceSummary.textContent =
        "";

    const owned =
        currentResources.filter(
            resource =>
                resource.quantity >
                0
        );

    if (
        owned.length ===
        0
    ) {
        resourceSummary.innerHTML =
            '<span class="resource-summary-empty">No mission resources in storage</span>';

        return;
    }

    owned.forEach(
        resource => {

            const item =
                document.createElement(
                    "span"
                );

            item.className =
                "resource-summary-item";

            item.textContent =
                resource.name +
                " ×" +
                resource.quantity;

            item.title =
                resource.description;

            resourceSummary.appendChild(
                item
            );
        }
    );
}


/* -------------------------------------------------
   LOAD MISSION BOARD
------------------------------------------------- */

function loadMissionBoard() {
    return Promise.all([
        fetch(
            "/api/missions"
        ).then(
            response =>
                response.json()
        ),

        fetch(
            "/api/assassins"
        ).then(
            response =>
                response.json()
        ),

        fetch(
            "/api/network"
        ).then(
            response =>
                response.json()
        ),

        fetch(
            "/api/resources"
        ).then(
            response =>
                response.json()
        ),

        fetch(
            "/api/history"
        ).then(
            response =>
                response.json()
        )
    ])
        .then(
            (
                [
                    missions,
                    assassins,
                    network,
                    resources,
                    history
                ]
            ) => {

                currentBoardWindow =
                    getMissionBoardWindow();

                currentAvailableAssassins =
                    assassins.filter(
                        assassin =>
                            assassin.status ===
                            "Available"
                    );

                currentNetwork =
                    network ||
                    {
                        intel:
                            0,

                        contacts:
                            []
                    };

                currentResources =
                    Array.isArray(
                        resources
                    )
                        ? resources
                        : [];

                if (
                    !Array.isArray(
                        currentNetwork.contacts
                    )
                ) {
                    currentNetwork.contacts =
                        [];
                }

                if (
                    typeof window
                        .buildCampaignState ===
                    "function"
                ) {
                    currentCampaign =
                        window.buildCampaignState(
                            missions,
                            history,
                            currentNetwork.contacts
                        );

                } else {

                    currentCampaign =
                        null;
                }

                currentBoardGroups =
                    createMissionGroups(
                        missions,
                        currentBoardWindow
                    );

                const total =
                    countAllContracts();

                const ready =
                    countReadyContracts();

                const locked =
                    total -
                    ready;

                missionBoardCount.textContent =
                    total +
                    " available · " +
                    ready +
                    " ready · " +
                    locked +
                    " locked";

                renderResourceSummary();

                renderMissionPage();

                updateMissionBoardClock();
            }
        )
        .catch(
            error => {

                console.error(
                    error
                );

                missionList.innerHTML =
                    '<p class="mission-board-error">Unable to load contracts</p>';

                missionBoardCount.textContent =
                    "Board unavailable";

                missionPrevButton.disabled =
                    true;

                missionNextButton.disabled =
                    true;
            }
        );
}


/* -------------------------------------------------
   MISSION SUMMARY
------------------------------------------------- */

function loadMissionSummary() {
    return Promise.all([
        fetch(
            "/api/assassins"
        ).then(
            response =>
                response.json()
        ),

        fetch(
            "/api/assignments"
        ).then(
            response =>
                response.json()
        ),

        fetch(
            "/api/recoveries"
        ).then(
            response =>
                response.json()
        )
    ])
        .then(
            (
                [
                    assassins,
                    assignments,
                    recoveries
                ]
            ) => {

                const available =
                    assassins.filter(
                        assassin =>
                            assassin.status ===
                            "Available"
                    ).length;

                const injured =
                    assassins.filter(
                        assassin =>
                            assassin.status ===
                            "Injured"
                    ).length;

                const missing =
                    assassins.filter(
                        assassin =>
                            assassin.status ===
                            "Missing"
                    ).length;

                const dead =
                    assassins.filter(
                        assassin =>
                            assassin.status ===
                            "Dead"
                    ).length;

                missionSummary.innerHTML =
                    "<strong>Bureau</strong>. " +
                    assignments.length +
                    " active · " +
                    available +
                    " available · " +
                    recoveries.length +
                    " recovery operations · " +
                    injured +
                    " injured · " +
                    missing +
                    " missing · " +
                    dead +
                    " dead";
            }
        );
}


/* -------------------------------------------------
   QUICK EVENTS
------------------------------------------------- */

function createEventActions(
    assignment
) {
    const actions =
        document.createElement(
            "div"
        );

    actions.className =
        "event-actions";

    assignment.event.choices.forEach(
        choice => {

            const form =
                document.createElement(
                    "form"
                );

            form.action =
                "/mission-choice";

            form.method =
                "POST";

            form.addEventListener(
                "submit",
                () => {

                    rememberPendingResult(
                        assignment.id
                    );
                }
            );

            const assignmentInput =
                document.createElement(
                    "input"
                );

            assignmentInput.type =
                "hidden";

            assignmentInput.name =
                "assignment_id";

            assignmentInput.value =
                assignment.id;

            const choiceInput =
                document.createElement(
                    "input"
                );

            choiceInput.type =
                "hidden";

            choiceInput.name =
                "choice";

            choiceInput.value =
                choice.value;

            const button =
                document.createElement(
                    "button"
                );

            button.type =
                "submit";

            button.textContent =
                choice.label;

            form.append(
                assignmentInput,
                choiceInput,
                button
            );

            actions.appendChild(
                form
            );
        }
    );

    return actions;
}


function createEventBanner(
    assignment
) {
    const section =
        document.createElement(
            "section"
        );

    section.className =
        "event-banner";

    const header =
        document.createElement(
            "div"
        );

    header.className =
        "event-header";

    const update =
        document.createElement(
            "span"
        );

    update.textContent =
        "Mission update";

    const mission =
        document.createElement(
            "span"
        );

    mission.textContent =
        assignment.title;

    header.append(
        update,
        mission
    );

    const body =
        document.createElement(
            "div"
        );

    body.className =
        "event-body";

    const title =
        document.createElement(
            "h3"
        );

    title.textContent =
        "Field decision required";

    const situation =
        document.createElement(
            "p"
        );

    situation.className =
        "event-situation";

    situation.textContent =
        assignment.event.title;

    const team =
        document.createElement(
            "p"
        );

    team.className =
        "event-meta";

    team.textContent =
        "Team: " +
        assignment.members.join(
            ", "
        );

    const chance =
        document.createElement(
            "p"
        );

    chance.className =
        "event-meta";

    chance.textContent =
        "Objective chance: " +
        assignment.success_chance +
        "%";

    body.append(
        title,
        situation,
        team,
        chance
    );

    if (
        assignment.resource
    ) {
        body.appendChild(
            createOperationMeta(
                "Resource",
                assignment.resource.name
            )
        );
    }

    body.appendChild(
        createEventActions(
            assignment
        )
    );

    section.append(
        header,
        body
    );

    return section;
}


function showEventPopup(
    assignment
) {
    if (
        !eventModal ||
        !eventModalContent
    ) {
        return;
    }

    if (
        dismissedEvents.has(
            assignment.id
        )
    ) {
        return;
    }

    if (
        popupAssignmentId ===
            assignment.id &&
        !eventModal.hidden
    ) {
        return;
    }

    popupAssignmentId =
        assignment.id;

    eventModalContent.textContent =
        "";

    const kicker =
        document.createElement(
            "span"
        );

    kicker.className =
        "event-popup-kicker";

    kicker.textContent =
        "Mission update";

    const mission =
        document.createElement(
            "p"
        );

    mission.className =
        "event-popup-mission";

    mission.textContent =
        assignment.title;

    const title =
        document.createElement(
            "h2"
        );

    title.textContent =
        "Field decision required";

    const situation =
        document.createElement(
            "p"
        );

    situation.className =
        "event-popup-situation";

    situation.textContent =
        assignment.event.title;

    const meta =
        document.createElement(
            "div"
        );

    meta.className =
        "event-popup-meta";

    const team =
        document.createElement(
            "span"
        );

    team.textContent =
        "Team · " +
        assignment.members.join(
            ", "
        );

    const chance =
        document.createElement(
            "span"
        );

    chance.textContent =
        "Current chance · " +
        assignment.success_chance +
        "%";

    meta.append(
        team,
        chance
    );

    if (
        assignment.resource
    ) {
        const resource =
            document.createElement(
                "span"
            );

        resource.textContent =
            "Resource · " +
            assignment.resource.name;

        meta.appendChild(
            resource
        );
    }

    eventModalContent.append(
        kicker,
        mission,
        title,
        situation,
        meta,
        createEventActions(
            assignment
        )
    );

    eventModal.hidden =
        false;

    document.body.classList.add(
        "mission-event-open"
    );
}


function closeEventPopup() {
    if (
        popupAssignmentId !==
        null
    ) {
        dismissedEvents.add(
            popupAssignmentId
        );
    }

    eventModal.hidden =
        true;

    document.body.classList.remove(
        "mission-event-open"
    );

    popupAssignmentId =
        null;
}


if (
    eventModalClose
) {
    eventModalClose.addEventListener(
        "click",
        closeEventPopup
    );
}


if (
    eventModal
) {
    eventModal.addEventListener(
        "click",
        event => {

            if (
                event.target ===
                eventModal
            ) {
                closeEventPopup();
            }
        }
    );
}


/* -------------------------------------------------
   ACTIVE MISSIONS
------------------------------------------------- */

function loadActiveMissions() {
    return fetch(
        "/api/assignments"
    )
        .then(
            response => {

                if (
                    !response.ok
                ) {
                    throw new Error(
                        "Unable to load active missions"
                    );
                }

                return response.json();
            }
        )
        .then(
            assignments => {

                rememberActiveAssignmentsForCurrentBoard(
                    assignments
                );

                const ids =
                    assignments
                        .map(
                            assignment =>
                                assignment.id
                        )
                        .join(
                            ","
                        );

                if (
                    previousActiveMissionIds !==
                        null &&
                    ids !==
                        previousActiveMissionIds
                ) {
                    loadMissionBoard();

                    loadMissionSummary();

                    loadRecoveryOptions();

                    loadMissionResults();

                    if (
                        typeof window
                            .loadMissionHistory ===
                        "function"
                    ) {
                        window
                            .loadMissionHistory();
                    }
                }

                previousActiveMissionIds =
                    ids;

                activeMissions.textContent =
                    "";

                missionAlerts.textContent =
                    "";

                if (
                    assignments.length ===
                    0
                ) {
                    activeMissions.innerHTML =
                        '<p class="operation-empty">No active contracts</p>';

                    return assignments;
                }

                assignments.forEach(
                    assignment => {

                        if (
                            assignment.event
                        ) {
                            missionAlerts.appendChild(
                                createEventBanner(
                                    assignment
                                )
                            );

                            showEventPopup(
                                assignment
                            );
                        }

                        const row =
                            document.createElement(
                                "article"
                            );

                        row.className =
                            "operation-row";

                        const label =
                            document.createElement(
                                "span"
                            );

                        label.className =
                            "operation-type";

                        label.textContent =
                            "In progress";

                        const title =
                            document.createElement(
                                "h3"
                            );

                        title.textContent =
                            assignment.title;

                        const timer =
                            createOperationMeta(
                                "Time remaining",
                                ""
                            );

                        const timerValue =
                            document.createElement(
                                "span"
                            );

                        timerValue.dataset.operationEnds =
                            assignment.ends_at;

                        timerValue.textContent =
                            formatRemaining(
                                assignment.ends_at -
                                Date.now()
                            );

                        timer.appendChild(
                            timerValue
                        );

                        row.append(
                            label,
                            title,

                            createOperationMeta(
                                "Team",
                                assignment.members.join(
                                    ", "
                                )
                            ),

                            createOperationMeta(
                                "Objective chance",
                                assignment.success_chance +
                                "%"
                            )
                        );

                        if (
                            assignment.resource
                        ) {
                            row.appendChild(
                                createOperationMeta(
                                    "Resource",
                                    assignment.resource.name +
                                    " (consumed)"
                                )
                            );
                        }

                        row.appendChild(
                            timer
                        );

                        if (
                            assignment.event
                        ) {
                            const waiting =
                                document.createElement(
                                    "span"
                                );

                            waiting.className =
                                "waiting-event";

                            waiting.textContent =
                                "Decision required";

                            row.appendChild(
                                waiting
                            );

                        } else {

                            const debugForm =
                                document.createElement(
                                    "form"
                                );

                            debugForm.action =
                                "/debug-complete";

                            debugForm.method =
                                "POST";

                            debugForm.addEventListener(
                                "submit",
                                () => {

                                    rememberPendingResult(
                                        assignment.id
                                    );
                                }
                            );

                            const input =
                                document.createElement(
                                    "input"
                                );

                            input.type =
                                "hidden";

                            input.name =
                                "assignment_id";

                            input.value =
                                assignment.id;

                            const button =
                                document.createElement(
                                    "button"
                                );

                            button.type =
                                "submit";

                            button.className =
                                "debug-button compact-button";

                            button.textContent =
                                "DEBUG: Complete";

                            debugForm.append(
                                input,
                                button
                            );

                            row.appendChild(
                                debugForm
                            );
                        }

                        activeMissions.appendChild(
                            row
                        );
                    }
                );

                updateCountdowns();

                return assignments;
            }
        )
        .catch(
            error => {

                console.error(
                    error
                );

                activeMissions.innerHTML =
                    '<p class="operation-empty">Unable to load active contracts</p>';

                return [];
            }
        );
}


/* -------------------------------------------------
   RECOVERY OPTIONS
------------------------------------------------- */

function loadRecoveryOptions() {
    return fetch(
        "/api/recovery-data"
    )
        .then(
            response =>
                response.json()
        )
        .then(
            data => {

                recoveryOptions.textContent =
                    "";

                if (
                    data.targets.length ===
                    0
                ) {
                    recoveryOptions.innerHTML =
                        '<p class="operation-empty">No Assassins currently need recovery</p>';

                    return;
                }

                data.targets.forEach(
                    target => {

                        const row =
                            document.createElement(
                                "article"
                            );

                        row.className =
                            "operation-row";

                        const treatment =
                            target.status ===
                            "Injured";

                        const type =
                            document.createElement(
                                "span"
                            );

                        type.className =
                            "operation-type";

                        type.textContent =
                            treatment
                                ? "Treatment"
                                : "Search and rescue";

                        const title =
                            document.createElement(
                                "h3"
                            );

                        title.textContent =
                            target.name;

                        row.append(
                            type,
                            title,

                            createOperationMeta(
                                "Status",
                                target.status
                            ),

                            createOperationMeta(
                                "Attempts",
                                "One"
                            )
                        );

                        if (
                            target.last_location
                        ) {
                            row.appendChild(
                                createOperationMeta(
                                    "Last location",
                                    target.last_location
                                )
                            );
                        }

                        const form =
                            document.createElement(
                                "form"
                            );

                        form.action =
                            "/start-recovery";

                        form.method =
                            "POST";

                        const targetInput =
                            document.createElement(
                                "input"
                            );

                        targetInput.type =
                            "hidden";

                        targetInput.name =
                            "target_id";

                        targetInput.value =
                            target.id;

                        const select =
                            document.createElement(
                                "select"
                            );

                        select.name =
                            "helper_id";

                        select.required =
                            true;

                        const empty =
                            document.createElement(
                                "option"
                            );

                        empty.value =
                            "";

                        empty.textContent =
                            treatment
                                ? "Choose Medic"
                                : "Choose rescuer";

                        select.appendChild(
                            empty
                        );

                        let helpers =
                            data.helpers;

                        if (
                            treatment
                        ) {
                            helpers =
                                helpers.filter(
                                    helper =>
                                        helper.class ===
                                        "Medic"
                                );

                        } else {

                            helpers =
                                helpers.filter(
                                    helper =>
                                        helper.class ===
                                            "Infiltrator" ||
                                        helper.class ===
                                            "Scout" ||
                                        helper.class ===
                                            "Sailor" ||
                                        helper.class ===
                                            "Heavy Hitter"
                                );
                        }

                        helpers.forEach(
                            helper => {

                                const option =
                                    document.createElement(
                                        "option"
                                    );

                                option.value =
                                    helper.id;

                                option.textContent =
                                    helper.name +
                                    " · " +
                                    getRomanRank(
                                        helper.level
                                    ) +
                                    " · " +
                                    helper.class;

                                select.appendChild(
                                    option
                                );
                            }
                        );

                        const chance =
                            document.createElement(
                                "div"
                            );

                        chance.className =
                            "chance-box";

                        chance.textContent =
                            "Choose personnel";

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

                                if (requestNumber !== recoveryPreviewRequest || helperId !== select.value) {
                                    return;
                                }

                                if (!Number.isFinite(Number(result.chance)) || Number(result.chance) <= 0) {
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
                                if (requestNumber !== recoveryPreviewRequest || helperId !== select.value) {
                                    return;
                                }
                                chance.textContent = "Recovery unavailable";
                                recoveryRiskReady = false;
                                button.disabled = true;
                            }
                        });

                        const button =
                            document.createElement(
                                "button"
                            );

                        button.type =
                            "submit";

                        button.textContent =
                            treatment
                                ? "Begin Treatment"
                                : "Begin Rescue";

                        button.disabled = true;

                        let startingRecovery = false;

                        form.addEventListener("submit", event => {
                            if (startingRecovery || !recoveryRiskReady || button.disabled || !select.value) {
                                event.preventDefault();
                                return;
                            }

                            startingRecovery = true;
                            button.disabled = true;
                            button.textContent = treatment
                                ? "Starting treatment..."
                                : "Starting rescue...";
                        });

                        if (
                            helpers.length ===
                            0
                        ) {
                            select.disabled =
                                true;

                            button.disabled =
                                true;

                            chance.textContent =
                                treatment
                                    ? "No Medic available"
                                    : "No rescuer available";
                        }

                        form.append(
                            targetInput,
                            select,
                            chance,
                            button
                        );

                        row.appendChild(
                            form
                        );

                        recoveryOptions.appendChild(
                            row
                        );
                    }
                );
            }
        );
}


/* -------------------------------------------------
   ACTIVE RECOVERIES
------------------------------------------------- */

function loadActiveRecoveries() {
    return fetch(
        "/api/recoveries"
    )
        .then(
            response =>
                response.json()
        )
        .then(
            operations => {

                const ids =
                    operations
                        .map(
                            operation =>
                                operation.id
                        )
                        .join(
                            ","
                        );

                if (
                    previousActiveRecoveryIds !==
                        null &&
                    ids !==
                        previousActiveRecoveryIds
                ) {
                    loadRecoveryOptions();

                    loadMissionSummary();

                    loadMissionBoard();

                    if (
                        typeof window
                            .loadRecoveryHistory ===
                        "function"
                    ) {
                        window
                            .loadRecoveryHistory();
                    }
                }

                previousActiveRecoveryIds =
                    ids;

                activeRecoveries.textContent =
                    "";

                if (
                    operations.length ===
                    0
                ) {
                    activeRecoveries.innerHTML =
                        '<p class="operation-empty">No recovery missions in progress</p>';

                    return;
                }

                operations.forEach(
                    operation => {

                        const row =
                            document.createElement(
                                "article"
                            );

                        row.className =
                            "operation-row";

                        const type =
                            document.createElement(
                                "span"
                            );

                        type.className =
                            "operation-type";

                        type.textContent =
                            operation.operation_type;

                        const title =
                            document.createElement(
                                "h3"
                            );

                        title.textContent =
                            operation.target_name;

                        const timer =
                            createOperationMeta(
                                "Time remaining",
                                ""
                            );

                        const timerValue =
                            document.createElement(
                                "span"
                            );

                        timerValue.dataset.operationEnds =
                            operation.ends_at;

                        timerValue.textContent =
                            formatRemaining(
                                operation.ends_at -
                                Date.now()
                            );

                        timer.appendChild(
                            timerValue
                        );

                        row.append(
                            type,
                            title,

                            createOperationMeta(
                                "Helper",
                                operation.helper_name +
                                " · " +
                                operation.helper_class
                            ),

                            createOperationMeta(
                                "Success chance",
                                operation.success_chance +
                                "%"
                            ),

                            createOperationMeta(
                                "Death risk",
                                operation.helper_death_chance +
                                "%"
                            ),

                            createOperationMeta(
                                "Injury risk",
                                operation.helper_injury_chance +
                                "%"
                            ),

                            timer
                        );

                        const form =
                            document.createElement(
                                "form"
                            );

                        form.action =
                            "/debug-recovery";

                        form.method =
                            "POST";

                        const input =
                            document.createElement(
                                "input"
                            );

                        input.type =
                            "hidden";

                        input.name =
                            "recovery_id";

                        input.value =
                            operation.id;

                        const button =
                            document.createElement(
                                "button"
                            );

                        button.type =
                            "submit";

                        button.className =
                            "debug-button compact-button";

                        button.textContent =
                            "DEBUG: Resolve";

                        form.append(
                            input,
                            button
                        );

                        row.appendChild(
                            form
                        );

                        activeRecoveries.appendChild(
                            row
                        );
                    }
                );

                updateCountdowns();
            }
        );
}


/* -------------------------------------------------
   MISSION RESULT POPUP
------------------------------------------------- */

function getMissionFromHistory(
    result,
    missions
) {
    return missions.find(
        mission =>
            mission.title ===
            result.title
    ) ||
    null;
}


function getResultTitle(
    result
) {
    if (
        result.outcome &&
        result.outcome
            .toLowerCase()
            .includes(
                "abort"
            )
    ) {
        return "MISSION ABORTED";
    }

    return result.status ===
        "Completed"
        ? "MISSION COMPLETE"
        : "MISSION FAILED";
}


function getResultClass(
    result
) {
    if (
        result.outcome &&
        result.outcome
            .toLowerCase()
            .includes(
                "abort"
            )
    ) {
        return "result-aborted";
    }

    return result.status ===
        "Completed"
        ? "result-success"
        : "result-failed";
}


function getMemberOutcomeClass(
    outcome
) {
    if (
        outcome ===
        "Safe"
    ) {
        return "member-safe";
    }

    if (
        outcome ===
        "Injured"
    ) {
        return "member-injured";
    }

    if (
        outcome ===
        "Missing"
    ) {
        return "member-missing";
    }

    if (
        outcome ===
        "Dead"
    ) {
        return "member-dead";
    }

    return "";
}


function resultNeedsRecovery(
    result
) {
    return (
        result.members ||
        []
    ).some(
        member =>
            member.outcome ===
                "Injured" ||
            member.outcome ===
                "Missing"
    );
}


function resultHasCasualty(
    result
) {
    return (
        result.members ||
        []
    ).some(
        member =>
            member.outcome !==
            "Safe"
    );
}


function createResultStat(
    label,
    value
) {
    const item =
        document.createElement(
            "div"
        );

    item.className =
        "mission-result-stat";

    const title =
        document.createElement(
            "span"
        );

    title.textContent =
        label;

    const text =
        document.createElement(
            "strong"
        );

    text.textContent =
        value;

    item.append(
        title,
        text
    );

    return item;
}


function createResultMember(
    member
) {
    const row =
        document.createElement(
            "div"
        );

    row.className =
        "mission-result-member " +
        getMemberOutcomeClass(
            member.outcome
        );

    const name =
        document.createElement(
            "strong"
        );

    name.textContent =
        member.name;

    const outcome =
        document.createElement(
            "span"
        );

    outcome.textContent =
        member.outcome ||
        "Unknown";

    row.append(
        name,
        outcome
    );

    return row;
}


function buildMissionResultPopup(
    result,
    missions
) {
    const mission =
        getMissionFromHistory(
            result,
            missions
        );

    const successful =
        result.status ===
        "Completed";

    const campaignClue =
        successful
            ? CAMPAIGN_RESULT_CLUES[
                result.title
            ]
            : null;

    const wrapper =
        document.createElement(
            "div"
        );

    wrapper.className =
        "mission-result-wrapper " +
        getResultClass(
            result
        );

    const kicker =
        document.createElement(
            "span"
        );

    kicker.className =
        "mission-result-kicker";

    kicker.textContent =
        successful
            ? "Pigeon report received"
            : "Field report received";

    const headline =
        document.createElement(
            "h2"
        );

    headline.id =
        "mission-result-title";

    headline.textContent =
        getResultTitle(
            result
        );

    const missionName =
        document.createElement(
            "h3"
        );

    missionName.textContent =
        result.title;

    const outcomeText =
        document.createElement(
            "p"
        );

    outcomeText.className =
        "mission-result-outcome";

    outcomeText.textContent =
        result.outcome ||
        (
            successful
                ? "Objective completed"
                : "Objective failed"
        );

    const stats =
        document.createElement(
            "div"
        );

    stats.className =
        "mission-result-stats";

    stats.appendChild(
        createResultStat(
            "Objective chance",
            result.success_chance +
                "%"
        )
    );

    if (
        mission
    ) {
        stats.appendChild(
            createResultStat(
                "Difficulty",
                mission.difficulty
            )
        );
    }

    stats.appendChild(
        createResultStat(
            "XP reward",

            successful
                ? (
                    Number(
                        result.reward
                    ) ||
                    0
                ) +
                " XP"
                : "0 XP"
        )
    );

    if (
        successful &&
        mission
    ) {
        stats.appendChild(
            createResultStat(
                "Intel recovered",
                "+" +
                getIntelReward(
                    mission.difficulty
                )
            )
        );
    }

    const teamSection =
        document.createElement(
            "section"
        );

    teamSection.className =
        "mission-result-team";

    const teamTitle =
        document.createElement(
            "span"
        );

    teamTitle.className =
        "mission-result-section-label";

    teamTitle.textContent =
        "Team status";

    const members =
        document.createElement(
            "div"
        );

    members.className =
        "mission-result-members";

    (
        result.members ||
        []
    ).forEach(
        member => {

            members.appendChild(
                createResultMember(
                    member
                )
            );
        }
    );

    teamSection.append(
        teamTitle,
        members
    );

    wrapper.append(
        kicker,
        headline,
        missionName,
        outcomeText,
        stats,
        teamSection
    );

    if (
        result.event_choice
    ) {
        const eventBox =
            document.createElement(
                "div"
            );

        eventBox.className =
            "mission-result-event";

        const eventLabel =
            document.createElement(
                "span"
            );

        eventLabel.textContent =
            "Field decision";

        const eventChoice =
            document.createElement(
                "strong"
            );

        eventChoice.textContent =
            result.event_choice;

        eventBox.append(
            eventLabel,
            eventChoice
        );

        if (
            result.event_result
        ) {
            const eventResult =
                document.createElement(
                    "p"
                );

            eventResult.textContent =
                result.event_result;

            eventBox.appendChild(
                eventResult
            );
        }

        wrapper.appendChild(
            eventBox
        );
    }

    if (
        campaignClue
    ) {
        const clue =
            document.createElement(
                "div"
            );

        clue.className =
            "mission-result-clue";

        const symbol =
            document.createElement(
                "span"
            );

        symbol.className =
            "mission-result-clue-symbol";

        symbol.textContent =
            "◆";

        const clueText =
            document.createElement(
                "div"
            );

        const clueLabel =
            document.createElement(
                "span"
            );

        clueLabel.textContent =
            "Campaign clue recovered";

        const clueName =
            document.createElement(
                "strong"
            );

        clueName.textContent =
            campaignClue;

        clueText.append(
            clueLabel,
            clueName
        );

        clue.append(
            symbol,
            clueText
        );

        wrapper.appendChild(
            clue
        );
    }

    if (
        resultHasCasualty(
            result
        )
    ) {
        const warning =
            document.createElement(
                "p"
            );

        warning.className =
            "mission-result-warning";

        warning.textContent =
            resultNeedsRecovery(
                result
            )
                ? "At least one Brotherhood member still needs attention"
                : "The Brotherhood suffered a permanent casualty during this operation";

        wrapper.appendChild(
            warning
        );
    }

    const actions =
        document.createElement(
            "div"
        );

    actions.className =
        "mission-result-actions";

    if (
        resultNeedsRecovery(
            result
        ) &&
        recoverySection
    ) {
        const recoveryButton =
            document.createElement(
                "button"
            );

        recoveryButton.type =
            "button";

        recoveryButton.className =
            "mission-result-recovery-button";

        recoveryButton.textContent =
            "Review recovery";

        recoveryButton.addEventListener(
            "click",
            () => {

                closeMissionResult();

                setTimeout(
                    () => {

                        recoverySection.scrollIntoView({
                            behavior:
                                "smooth",

                            block:
                                "start"
                        });
                    },
                    150
                );
            }
        );

        actions.appendChild(
            recoveryButton
        );
    }

    const close =
        document.createElement(
            "button"
        );

    close.type =
        "button";

    close.className =
        "mission-result-continue";

    close.textContent =
        missionResultQueue.length >
            0
            ? "Next report"
            : "Return to bureau";

    close.addEventListener(
        "click",
        closeMissionResult
    );

    actions.appendChild(
        close
    );

    wrapper.appendChild(
        actions
    );

    return wrapper;
}


function showMissionResult(
    result,
    missions
) {
    if (
        !resultModal ||
        !resultModalContent
    ) {
        return;
    }

    currentMissionResult =
        result;

    resultPopupOpen =
        true;

    resultModalContent.textContent =
        "";

    resultModalContent.appendChild(
        buildMissionResultPopup(
            result,
            missions
        )
    );

    resultModal.hidden =
        false;

    document.body.classList.add(
        "mission-result-open"
    );

    sessionStorage.setItem(
        "lastMissionResultSeenId",
        String(
            result.id
        )
    );
}


function closeMissionResult() {
    if (
        !resultModal
    ) {
        return;
    }

    resultModal.hidden =
        true;

    document.body.classList.remove(
        "mission-result-open"
    );

    resultPopupOpen =
        false;

    currentMissionResult =
        null;

    if (
        missionResultQueue.length >
        0
    ) {
        const next =
            missionResultQueue.shift();

        setTimeout(
            () => {

                showMissionResult(
                    next.result,
                    next.missions
                );
            },
            180
        );
    }
}


if (
    resultModalClose
) {
    resultModalClose.addEventListener(
        "click",
        closeMissionResult
    );
}


if (
    resultModal
) {
    resultModal.addEventListener(
        "click",
        event => {

            if (
                event.target ===
                resultModal
            ) {
                closeMissionResult();
            }
        }
    );
}


function queueMissionResult(
    result,
    missions
) {
    if (
        resultPopupOpen
    ) {
        if (
            currentMissionResult &&
            Number(
                currentMissionResult.id
            ) ===
            Number(
                result.id
            )
        ) {
            return;
        }

        const alreadyQueued =
            missionResultQueue.some(
                item =>
                    Number(
                        item.result.id
                    ) ===
                    Number(
                        result.id
                    )
            );

        if (
            !alreadyQueued
        ) {
            missionResultQueue.push({
                result,
                missions
            });
        }

        return;
    }

    showMissionResult(
        result,
        missions
    );
}


function loadMissionResults() {
    return Promise.all([
        fetch(
            "/api/history"
        ).then(
            response =>
                response.json()
        ),

        fetch(
            "/api/missions"
        ).then(
            response =>
                response.json()
        )
    ])
        .then(
            (
                [
                    history,
                    missions
                ]
            ) => {

                const pendingId =
                    Number(
                        sessionStorage.getItem(
                            "pendingMissionResultId"
                        )
                    );

                const pendingResult =
                    Number.isFinite(
                        pendingId
                    ) &&
                    pendingId >
                        0
                        ? history.find(
                            item =>
                                Number(
                                    item.id
                                ) ===
                                pendingId
                        )
                        : null;

                if (
                    pendingResult
                ) {
                    sessionStorage.removeItem(
                        "pendingMissionResultId"
                    );

                    if (
                        knownMissionResultIds ===
                        null
                    ) {
                        knownMissionResultIds =
                            new Set(
                                history.map(
                                    item =>
                                        Number(
                                            item.id
                                        )
                                )
                            );

                    } else {

                        knownMissionResultIds.add(
                            Number(
                                pendingResult.id
                            )
                        );
                    }

                    queueMissionResult(
                        pendingResult,
                        missions
                    );

                    return;
                }

                if (
                    knownMissionResultIds ===
                    null
                ) {
                    knownMissionResultIds =
                        new Set(
                            history.map(
                                item =>
                                    Number(
                                        item.id
                                    )
                            )
                        );

                    return;
                }

                const newResults =
                    history
                        .filter(
                            item =>
                                !knownMissionResultIds.has(
                                    Number(
                                        item.id
                                    )
                                )
                        )
                        .sort(
                            (
                                a,
                                b
                            ) =>
                                Number(
                                    a.id
                                ) -
                                Number(
                                    b.id
                                )
                        );

                history.forEach(
                    item => {

                        knownMissionResultIds.add(
                            Number(
                                item.id
                            )
                        );
                    }
                );

                newResults.forEach(
                    result => {

                        queueMissionResult(
                            result,
                            missions
                        );
                    }
                );
            }
        )
        .catch(
            error => {

                console.error(
                    "Unable to load mission results",
                    error
                );
            }
        );
}


/* -------------------------------------------------
   INITIAL LOAD
------------------------------------------------- */

loadMissionSummary();

loadMissionBoard();

loadActiveMissions();

loadRecoveryOptions();

loadActiveRecoveries();

loadMissionResults();

updateMissionBoardClock();

updateCountdowns();


/* -------------------------------------------------
   TIMERS
------------------------------------------------- */

setInterval(
    updateCountdowns,
    1000
);


setInterval(
    updateMissionBoardClock,
    1000
);


setInterval(
    loadActiveMissions,
    3000
);


setInterval(
    loadActiveRecoveries,
    3000
);


setInterval(
    loadMissionResults,
    3000
);