
const assassinList =
    document.getElementById(
        "assassin-list"
    );


const recruitList =
    document.getElementById(
        "recruit-list"
    );


const bureauStrip =
    document.getElementById(
        "brotherhood-summary"
    );


const trainingStock =
    document.getElementById(
        "training-stock"
    );


const recruitmentMessage =
    document.getElementById(
        "recruitment-message"
    );


const MAX_BROTHERHOOD_MEMBERS =
    12;


let recruitmentTimer =
    null;


let trainingManuals =
    0;


/* -------------------------------------------------
   HELPERS
------------------------------------------------- */

function normalizeStatus(
    value
) {
    return String(
        value || ""
    )
        .trim()
        .toLowerCase();
}


function isTerminalStatus(
    value
) {
    const status =
        normalizeStatus(
            value
        );


    return (
        status === "dead" ||
        status === "lost" ||
        status === "deceased" ||
        status === "killed" ||
        status.includes(
            "died"
        ) ||
        status.includes(
            "found dead"
        ) ||
        status.includes(
            "killed"
        )
    );
}


function isCurrentBrotherhoodMember(
    assassin
) {
    return !isTerminalStatus(
        assassin.status
    );
}


/* -------------------------------------------------
   ROSTER SUMMARY FALLBACK
------------------------------------------------- */

async function getCurrentRosterSummary() {
    const response = await fetch("/api/roster-summary", {
        cache: "no-store"
    });

    if (response.ok) {
        const summary = await response.json();

        if (
            Number.isFinite(Number(summary.active_members)) &&
            Number.isFinite(Number(summary.max_members))
        ) {
            return summary;
        }
    }

    const rosterResponse = await fetch("/api/assassins", {
        cache: "no-store"
    });

    if (!rosterResponse.ok) {
        throw new Error("Unable to load Brotherhood roster");
    }

    const assassins = await rosterResponse.json();
    const members = assassins.filter(isCurrentBrotherhoodMember);

    const countStatus = status => members.filter(
        assassin => normalizeStatus(assassin.status) === status
    ).length;

    return {
        active_members: members.length,
        max_members: MAX_BROTHERHOOD_MEMBERS,
        available_slots: Math.max(
            0,
            MAX_BROTHERHOOD_MEMBERS - members.length
        ),
        at_capacity: members.length >= MAX_BROTHERHOOD_MEMBERS,
        available: countStatus("available"),
        injured: countStatus("injured"),
        missing: countStatus("missing")
    };
}


function showRecruitmentMessage(
    message,
    error = false
) {
    if (
        !recruitmentMessage
    ) {
        return;
    }


    recruitmentMessage.hidden =
        false;


    recruitmentMessage.textContent =
        message;


    recruitmentMessage.style.borderLeftColor =
        error
            ? "#ae2028"
            : "#3f7758";
}


function clearRecruitmentMessage() {
    if (
        !recruitmentMessage
    ) {
        return;
    }


    recruitmentMessage.hidden =
        true;


    recruitmentMessage.textContent =
        "";
}


/* -------------------------------------------------
   STATUS
------------------------------------------------- */

function getStatusClass(
    status
) {
    const value =
        normalizeStatus(
            status
        );


    if (
        value ===
        "available"
    ) {
        return "status-available";
    }


    if (
        value ===
        "injured"
    ) {
        return "status-injured";
    }


    if (
        value ===
        "missing"
    ) {
        return "status-missing";
    }


    if (
        isTerminalStatus(
            value
        )
    ) {
        return "status-lost";
    }


    return "status-busy";
}


function getDossierClass(
    status
) {
    const value =
        normalizeStatus(
            status
        );


    if (
        value ===
        "injured"
    ) {
        return "injured";
    }


    if (
        value ===
        "missing"
    ) {
        return "missing";
    }


    if (
        isTerminalStatus(
            value
        )
    ) {
        return "lost";
    }


    if (
        value !==
        "available"
    ) {
        return "busy";
    }


    return "";
}


/* -------------------------------------------------
   CARD ELEMENTS
------------------------------------------------- */

function createStatLine(
    label,
    value
) {
    const line =
        document.createElement(
            "div"
        );


    line.className =
        "stat-line";


    const name =
        document.createElement(
            "span"
        );


    name.textContent =
        label;


    const bar =
        document.createElement(
            "div"
        );


    bar.className =
        "stat-bar";


    const fill =
        document.createElement(
            "div"
        );


    fill.className =
        "stat-fill";


    const safeValue =
        Math.max(
            0,
            Math.min(
                10,
                Number(
                    value
                ) || 0
            )
        );


    fill.style.width =
        safeValue *
        10 +
        "%";


    bar.appendChild(
        fill
    );


    const number =
        document.createElement(
            "span"
        );


    number.className =
        "stat-value";


    number.textContent =
        safeValue;


    line.append(
        name,
        bar,
        number
    );


    return line;
}


function createDataLine(
    label,
    value
) {
    const line =
        document.createElement(
            "div"
        );


    line.className =
        "data-line";


    const name =
        document.createElement(
            "span"
        );


    name.className =
        "data-label";


    name.textContent =
        label;


    const text =
        document.createElement(
            "span"
        );


    text.textContent =
        value || "-";


    line.append(
        name,
        text
    );


    return line;
}


function createDossierHeader(
    person,
    status
) {
    const header =
        document.createElement(
            "div"
        );


    header.className =
        "dossier-header";


    const row =
        document.createElement(
            "div"
        );


    row.className =
        "dossier-name-row";


    const identity =
        document.createElement(
            "div"
        );


    const name =
        document.createElement(
            "h3"
        );


    name.textContent =
        person.name;


    const assassinClass =
        document.createElement(
            "div"
        );


    assassinClass.className =
        "dossier-class";


    assassinClass.textContent =
        person.class;


    identity.append(
        name,
        assassinClass
    );


    const statusLabel =
        document.createElement(
            "span"
        );


    statusLabel.className =
        "status-label " +
        getStatusClass(
            status
        );


    statusLabel.textContent =
        status;


    row.append(
        identity,
        statusLabel
    );


    header.appendChild(
        row
    );


    return header;
}


function createStatsBlock(
    person
) {
    const stats =
        document.createElement(
            "div"
        );


    stats.className =
        "stat-block";


    stats.append(
        createStatLine(
            "Combat",
            person.combat
        ),

        createStatLine(
            "Stealth",
            person.stealth
        ),

        createStatLine(
            "Agility",
            person.agility
        )
    );


    return stats;
}


/* -------------------------------------------------
   TRAINING
------------------------------------------------- */

function renderTrainingStock() {
    if (
        !trainingStock
    ) {
        return;
    }


    trainingStock.textContent =
        "";


    const count =
        document.createElement(
            "strong"
        );


    count.textContent =
        trainingManuals;


    const label =
        document.createElement(
            "b"
        );


    label.textContent =
        trainingManuals === 1
            ? "Training Manual available"
            : "Training Manuals available";


    const description =
        document.createElement(
            "span"
        );


    description.textContent =
        "Rare Network reward · spend one to permanently raise an available Assassin by 1 level";


    trainingStock.append(
        count,
        label,
        description
    );
}


async function loadTrainingData() {
    if (
        !trainingStock
    ) {
        return;
    }


    try {
        const response =
            await fetch(
                "/api/training-data",
                {
                    cache:
                        "no-store"
                }
            );


        if (
            !response.ok
        ) {
            throw new Error();
        }


        const data =
            await response.json();


        trainingManuals =
            Number(
                data.training_manuals
            ) || 0;


    } catch (
        error
    ) {
        trainingManuals =
            0;
    }


    renderTrainingStock();
}


function createTrainingBlock(
    assassin
) {
    const block =
        document.createElement(
            "div"
        );


    block.className =
        "training-action";


    const info =
        document.createElement(
            "div"
        );


    info.className =
        "training-action-info";


    const label =
        document.createElement(
            "span"
        );


    label.className =
        "training-action-label";


    label.textContent =
        "Training";


    const detail =
        document.createElement(
            "strong"
        );


    detail.textContent =
        trainingManuals +
        (
            trainingManuals === 1
                ? " manual available"
                : " manuals available"
        );


    info.append(
        label,
        detail
    );


    const form =
        document.createElement(
            "form"
        );


    form.action =
        "/train-assassin";


    form.method =
        "POST";


    const input =
        document.createElement(
            "input"
        );


    input.type =
        "hidden";


    input.name =
        "assassin_id";


    input.value =
        assassin.id;


    const button =
        document.createElement(
            "button"
        );


    button.type =
        "submit";


    button.className =
        "training-button";


    const level =
        Number(
            assassin.level
        ) || 1;


    if (
        level >= 10
    ) {
        button.textContent =
            "Max level";


        button.disabled =
            true;


    } else if (
        normalizeStatus(
            assassin.status
        ) !==
        "available"
    ) {
        button.textContent =
            "Unavailable";


        button.disabled =
            true;


    } else if (
        trainingManuals <
        1
    ) {
        button.textContent =
            "Need manual";


        button.disabled =
            true;


    } else {
        button.textContent =
            "Train +1 level";
    }


    form.append(
        input,
        button
    );


    block.append(
        info,
        form
    );


    return block;
}


/* -------------------------------------------------
   PERSONNEL CARD
------------------------------------------------- */

function createAssassinCard(
    assassin
) {
    if (
        !isCurrentBrotherhoodMember(
            assassin
        )
    ) {
        return null;
    }


    const card =
        document.createElement(
            "article"
        );


    const dossierClass =
        getDossierClass(
            assassin.status
        );


    card.className =
        "dossier" +
        (
            dossierClass
                ? " " +
                    dossierClass
                : ""
        );


    card.appendChild(
        createDossierHeader(
            assassin,
            assassin.status
        )
    );


    const body =
        document.createElement(
            "div"
        );


    body.className =
        "dossier-body";


    const levelLine =
        document.createElement(
            "div"
        );


    levelLine.className =
        "level-line";


    const level =
        document.createElement(
            "span"
        );


    level.innerHTML =
        "Level <strong>" +
        (
            Number(
                assassin.level
            ) ||
            1
        ) +
        "</strong>";


    const experience =
        document.createElement(
            "span"
        );


    experience.innerHTML =
        "Experience <strong>" +
        (
            Number(
                assassin.experience
            ) ||
            0
        ) +
        " XP</strong>";


    levelLine.append(
        level,
        experience
    );


    body.append(
        levelLine,

        createStatsBlock(
            assassin
        ),

        createDataLine(
            "Trait",
            assassin.trait
        ),

        createDataLine(
            "Weakness",
            assassin.weakness
        )
    );


    if (
        trainingStock
    ) {
        body.appendChild(
            createTrainingBlock(
                assassin
            )
        );
    }


    if (
        normalizeStatus(
            assassin.status
        ) ===
        "available"
    ) {
        const debugActions =
            document.createElement(
                "div"
            );


        debugActions.className =
            "debug-actions";


        const form =
            document.createElement(
                "form"
            );


        form.action =
            "/debug-injure";


        form.method =
            "POST";


        const input =
            document.createElement(
                "input"
            );


        input.type =
            "hidden";


        input.name =
            "assassin_id";


        input.value =
            assassin.id;


        const button =
            document.createElement(
                "button"
            );


        button.type =
            "submit";


        button.className =
            "debug-button compact-button";


        button.textContent =
            "DEBUG: Injure";


        form.append(
            input,
            button
        );


        debugActions.appendChild(
            form
        );


        body.appendChild(
            debugActions
        );
    }


    card.appendChild(
        body
    );


    return card;
}


/* -------------------------------------------------
   ROSTER
------------------------------------------------- */

async function loadAssassins() {
    if (
        !assassinList
    ) {
        return;
    }


    try {
        await loadTrainingData();


        const response =
            await fetch(
                "/api/assassins",
                {
                    cache:
                        "no-store"
                }
            );


        if (
            !response.ok
        ) {
            throw new Error();
        }


        const assassins =
            await response.json();


        const currentMembers =
            assassins.filter(
                isCurrentBrotherhoodMember
            );


        assassinList.textContent =
            "";


        if (
            currentMembers.length ===
            0
        ) {
            const empty =
                document.createElement(
                    "p"
                );


            empty.textContent =
                "No Assassins recruited yet";


            assassinList.appendChild(
                empty
            );


            return;
        }


        currentMembers.forEach(
            assassin => {

                const card =
                    createAssassinCard(
                        assassin
                    );


                if (
                    card
                ) {
                    assassinList.appendChild(
                        card
                    );
                }
            }
        );


    } catch (
        error
    ) {
        assassinList.innerHTML =
            "<p>Unable to load Brotherhood roster</p>";
    }
}


/* -------------------------------------------------
   AUTHORITATIVE SUMMARY
------------------------------------------------- */

async function loadBrotherhoodSummary() {
    if (
        !bureauStrip
    ) {
        return;
    }


    try {
        const summary =
            await getCurrentRosterSummary();


        bureauStrip.innerHTML =
            "<strong>Brotherhood</strong>. " +
            summary.active_members +
            " / " +
            summary.max_members +
            " members · " +
            summary.available +
            " available · " +
            summary.injured +
            " injured · " +
            summary.missing +
            " missing";


    } catch (
        error
    ) {
        bureauStrip.innerHTML =
            "<strong>Brotherhood</strong>. Personnel status unavailable";
    }
}


/* -------------------------------------------------
   RECRUITMENT CLOCK
------------------------------------------------- */

function formatRemainingTime(
    milliseconds
) {
    const totalSeconds =
        Math.max(
            0,
            Math.floor(
                milliseconds /
                1000
            )
        );


    const hours =
        Math.floor(
            totalSeconds /
            3600
        );


    const minutes =
        Math.floor(
            (
                totalSeconds %
                3600
            ) /
            60
        );


    const seconds =
        totalSeconds %
        60;


    return [
        hours,
        minutes,
        seconds
    ]
        .map(
            value =>
                String(
                    value
                ).padStart(
                    2,
                    "0"
                )
        )
        .join(
            ":"
        );
}


function startRecruitmentTimer(
    expiresAt
) {
    if (
        recruitmentTimer
    ) {
        clearInterval(
            recruitmentTimer
        );
    }


    const clock =
        document.getElementById(
            "recruitment-clock"
        );


    if (
        !clock
    ) {
        return;
    }


    function update() {
        const remaining =
            Number(
                expiresAt
            ) -
            Date.now();


        if (
            remaining <=
            0
        ) {
            clearInterval(
                recruitmentTimer
            );


            clock.textContent =
                "Refreshing candidates";


            showRecruitmentMessage(
                "New recruitment reports have arrived"
            );


            loadRecruitCandidates();


            return;
        }


        clock.textContent =
            "New candidates in " +
            formatRemainingTime(
                remaining
            );
    }


    update();


    recruitmentTimer =
        setInterval(
            update,
            1000
        );
}


/* -------------------------------------------------
   RECRUITMENT BOARD INFO
------------------------------------------------- */

function createRecruitmentBoardInfo(
    board
) {
    const info =
        document.createElement(
            "div"
        );


    info.className =
        "recruitment-board-info";


    const title =
        document.createElement(
            "strong"
        );


    title.textContent =
        "Brotherhood capacity · " +
        board.active_members +
        " / " +
        board.max_members;


    const description =
        document.createElement(
            "span"
        );


    if (
        board.at_capacity
    ) {
        description.textContent =
            "No roster positions available";

    } else {
        description.textContent =
            board.available_slots +
            (
                board.available_slots ===
                1
                    ? " roster position available"
                    : " roster positions available"
            );
    }


    const clock =
        document.createElement(
            "span"
        );


    clock.id =
        "recruitment-clock";


    clock.className =
        "recruitment-clock";


    info.append(
        title,
        description,
        clock
    );


    return info;
}


/* -------------------------------------------------
   RECRUIT CANDIDATE
------------------------------------------------- */

function createRecruitCard(
    candidate,
    board,
    candidateIndex
) {
    const card =
        document.createElement(
            "article"
        );


    card.className =
        "dossier" +
        (
            candidate.recruited
                ? " recruit-taken"
                : ""
        );


    card.appendChild(
        createDossierHeader(
            candidate,
            candidate.recruited
                ? "Recruited"
                : "Candidate"
        )
    );


    const body =
        document.createElement(
            "div"
        );


    body.className =
        "dossier-body";


    body.append(
        createStatsBlock(
            candidate
        ),

        createDataLine(
            "Trait",
            candidate.trait
        ),

        createDataLine(
            "Weakness",
            candidate.weakness
        )
    );


    const actions =
        document.createElement(
            "div"
        );


    actions.className =
        "recruit-actions";


    const button =
        document.createElement(
            "button"
        );


    button.type =
        "button";


    if (
        candidate.recruited
    ) {
        button.textContent =
            "Recruited";


        button.disabled =
            true;


    } else if (
        board.at_capacity
    ) {
        button.textContent =
            "At capacity";


        button.disabled =
            true;


    } else {
        button.textContent =
            "Recruit";


        button.addEventListener(
            "click",
            () => {

                recruitCandidate(
                    candidateIndex,
                    board.board_window,
                    candidate.name,
                    button
                );
            }
        );
    }


    actions.appendChild(
        button
    );


    body.appendChild(
        actions
    );


    card.appendChild(
        body
    );


    return card;
}


/* -------------------------------------------------
   RECRUIT WITHOUT PAGE NAVIGATION
------------------------------------------------- */

async function recruitCandidate(
    candidateIndex,
    displayedBoardWindow,
    candidateName,
    button
) {
    button.disabled =
        true;


    button.textContent =
        "Checking";


    clearRecruitmentMessage();


    try {
        /*
            First ask the server for the current board.

            This catches a board change before
            trying to recruit the old candidate.
        */

        const boardResponse =
            await fetch(
                "/api/recruit-candidates",
                {
                    cache:
                        "no-store"
                }
            );


        if (
            !boardResponse.ok
        ) {
            throw new Error(
                "Unable to check recruitment board"
            );
        }


        const latestBoard =
            await boardResponse.json();


        if (
            Number(
                latestBoard.board_window
            ) !==
            Number(
                displayedBoardWindow
            )
        ) {
            showRecruitmentMessage(
                "Recruitment board updated · choose from the new candidates"
            );


            await loadRecruitCandidates();


            return;
        }


        /*
            Candidate index comes from the position
            in board.candidates.

            We do NOT depend on candidate.candidate_index,
            because the current backend does not need to
            provide that field.
        */

        const data =
            new URLSearchParams();


        data.set(
            "candidate_index",
            String(
                candidateIndex
            )
        );


        data.set(
            "board_window",
            String(
                latestBoard.board_window
            )
        );


        button.textContent =
            "Recruiting";


        /*
            Fetch means the browser never navigates
            to the server's plain-text 400 response.
        */

        const response =
            await fetch(
                "/recruit",
                {
                    method:
                        "POST",

                    headers: {
                        "Content-Type":
                            "application/x-www-form-urlencoded"
                    },

                    body:
                        data.toString()
                }
            );


        if (
            !response.ok
        ) {
            const message =
                await response.text();


            if (
                message
                    .toLowerCase()
                    .includes(
                        "board has changed"
                    )
            ) {
                showRecruitmentMessage(
                    "Recruitment board updated · choose from the new candidates"
                );


                await loadRecruitCandidates();


                return;
            }


            showRecruitmentMessage(
                message ||
                "Unable to recruit Assassin",
                true
            );


            await loadRecruitCandidates();


            return;
        }


        showRecruitmentMessage(
            candidateName +
            " joined the Brotherhood"
        );


        /*
            Refresh everything in-place.
            No page navigation.
        */

        await Promise.all([
            loadBrotherhoodSummary(),
            loadAssassins(),
            loadRecruitCandidates()
        ]);


    } catch (
        error
    ) {
        showRecruitmentMessage(
            error.message ||
            "Unable to recruit Assassin",
            true
        );


    } finally {
        if (
            document.body.contains(
                button
            )
        ) {
            button.disabled =
                false;


            button.textContent =
                "Recruit";
        }
    }
}


/* -------------------------------------------------
   LOAD RECRUITMENT BOARD
------------------------------------------------- */

async function loadRecruitCandidates() {
    if (
        !recruitList
    ) {
        return;
    }


    try {
        const response =
            await fetch(
                "/api/recruit-candidates",
                {
                    cache:
                        "no-store"
                }
            );


        if (
            !response.ok
        ) {
            throw new Error();
        }


        const board =
            await response.json();


        /*
            The older backend returns the candidates,
            but not the capacity fields. Read them
            from the roster instead of showing undefined.
        */

        if (
            !Number.isFinite(Number(board.active_members)) ||
            !Number.isFinite(Number(board.max_members)) ||
            !Number.isFinite(Number(board.available_slots))
        ) {
            const summary = await getCurrentRosterSummary();

            board.active_members = summary.active_members;
            board.max_members = summary.max_members;
            board.available_slots = summary.available_slots;
            board.at_capacity = summary.at_capacity;
        }


        recruitList.textContent =
            "";


        recruitList.appendChild(
            createRecruitmentBoardInfo(
                board
            )
        );


        if (
            !Array.isArray(
                board.candidates
            ) ||
            board.candidates.length ===
            0
        ) {
            const empty =
                document.createElement(
                    "p"
                );


            empty.textContent =
                "No recruitment candidates available";


            recruitList.appendChild(
                empty
            );


            return;
        }


        /*
            IMPORTANT:
            The array position IS the candidate index.
        */

        board.candidates.forEach(
            (
                candidate,
                index
            ) => {

                recruitList.appendChild(
                    createRecruitCard(
                        candidate,
                        board,
                        index
                    )
                );
            }
        );


        startRecruitmentTimer(
            board.expires_at
        );


    } catch (
        error
    ) {
        recruitList.innerHTML =
            "<p>Unable to load recruitment board</p>";
    }
}


/* -------------------------------------------------
   INITIAL LOAD
------------------------------------------------- */

loadBrotherhoodSummary();

loadAssassins();

loadRecruitCandidates();