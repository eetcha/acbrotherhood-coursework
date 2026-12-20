
const guestHome =
    document.getElementById(
        "guest-home"
    );

const playerHome =
    document.getElementById(
        "player-home"
    );

const bureauView =
    document.getElementById(
        "bureau-view"
    );

const networkView =
    document.getElementById(
        "network-view"
    );

const bureauTab =
    document.getElementById(
        "bureau-tab"
    );

const networkTab =
    document.getElementById(
        "network-tab"
    );

const homeNetworkJobs =
    document.getElementById(
        "home-network-jobs"
    );

const homeNetworkActiveJobs =
    document.getElementById(
        "home-network-active-jobs"
    );

const networkContacts =
    document.getElementById(
        "network-contacts"
    );

const networkResources =
    document.getElementById(
        "network-resources"
    );

const bureauUpgrades =
    document.getElementById(
        "bureau-upgrades"
    );

const networkBoardClock =
    document.getElementById(
        "network-board-clock"
    );


let networkBoardExpiresAt =
    null;

let networkReloading =
    false;


/* -------------------------------------------------
   HELPERS
------------------------------------------------- */

function setText(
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

    return (
        String(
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
        )
    );
}


function createOperationMeta(
    label,
    value
) {
    const line =
        document.createElement(
            "p"
        );

    line.className =
        "operation-meta";

    const strong =
        document.createElement(
            "strong"
        );

    strong.textContent =
        label +
        ": ";

    line.append(
        strong,
        value
    );

    return line;
}


/* -------------------------------------------------
   HOME TABS
------------------------------------------------- */

function showBureau() {
    bureauView.hidden =
        false;

    networkView.hidden =
        true;

    bureauTab.classList.add(
        "active"
    );

    networkTab.classList.remove(
        "active"
    );
}


function showNetwork() {
    bureauView.hidden =
        true;

    networkView.hidden =
        false;

    bureauTab.classList.remove(
        "active"
    );

    networkTab.classList.add(
        "active"
    );

    loadNetwork();
}


if (
    bureauTab
) {
    bureauTab.addEventListener(
        "click",
        event => {

            event.preventDefault();

            showBureau();
        }
    );
}


if (
    networkTab
) {
    networkTab.addEventListener(
        "click",
        event => {

            event.preventDefault();

            showNetwork();
        }
    );
}


/* -------------------------------------------------
   PROFILE
------------------------------------------------- */

async function loadPlayerProfile(
    user
) {
    setText(
        "profile-name",
        user.username
    );


    const [
        roster,
        history,
        assignments
    ] =
        await Promise.all([
            fetch(
                "/api/roster-summary",
                {
                    cache:
                        "no-store"
                }
            ).then(
                response => {

                    if (
                        !response.ok
                    ) {
                        throw new Error(
                            "Unable to load roster summary"
                        );
                    }

                    return response.json();
                }
            ),

            fetch(
                "/api/history"
            ).then(
                response => {

                    if (
                        !response.ok
                    ) {
                        throw new Error(
                            "Unable to load history"
                        );
                    }

                    return response.json();
                }
            ),

            fetch(
                "/api/assignments"
            ).then(
                response => {

                    if (
                        !response.ok
                    ) {
                        throw new Error(
                            "Unable to load assignments"
                        );
                    }

                    return response.json();
                }
            )
        ]);


    const successful =
        history.filter(
            item =>
                item.status ===
                "Completed"
        ).length;


    const failed =
        history.filter(
            item =>
                item.status ===
                "Failed"
        ).length;


    const rate =
        history.length >
        0
            ? Math.round(
                successful /
                history.length *
                100
            )
            : 0;


    setText(
        "profile-missions",
        history.length
    );


    setText(
        "profile-success-rate",
        rate +
        "%"
    );


    setText(
        "profile-recruits",
        roster.active_members +
        " / " +
        roster.max_members
    );


    setText(
        "profile-casualties",
        roster.casualties
    );


    setText(
        "profile-success",
        successful
    );


    setText(
        "profile-failed",
        failed
    );


    setText(
        "profile-active",
        assignments.length
    );


    setText(
        "profile-available",
        roster.available
    );


    setText(
        "profile-busy",
        roster.busy
    );


    setText(
        "profile-recovery-needed",
        roster.recovery_needed
    );
}


/* -------------------------------------------------
   RESOURCES
------------------------------------------------- */

function renderResources(
    resources
) {
    if (
        !networkResources
    ) {
        return;
    }


    networkResources.textContent =
        "";


    resources.forEach(
        resource => {

            const card =
                document.createElement(
                    "article"
                );

            card.className =
                "network-resource-card";


            const icon =
                document.createElement(
                    "span"
                );

            icon.className =
                "network-resource-icon";

            icon.textContent =
                "◆";


            const copy =
                document.createElement(
                    "div"
                );


            const title =
                document.createElement(
                    "strong"
                );

            title.textContent =
                resource.name;


            const description =
                document.createElement(
                    "span"
                );

            description.textContent =
                resource.description;


            const quantity =
                document.createElement(
                    "b"
                );

            quantity.textContent =
                "×" +
                resource.quantity;


            copy.append(
                title,
                description
            );


            card.append(
                icon,
                copy,
                quantity
            );


            networkResources.appendChild(
                card
            );
        }
    );
}


/* -------------------------------------------------
   BUREAU UPGRADES
------------------------------------------------- */

function getUpgradeEffectText(
    upgrade,
    level
) {
    const safeLevel =
        Math.max(
            0,
            Number(
                level
            ) ||
            0
        );


    if (
        safeLevel ===
        0
    ) {
        return "No active bonus";
    }


    if (
        upgrade.key ===
        "medical_stores"
    ) {
        return "+" +
            [0, 8, 15][Math.min(2, safeLevel)] +
            "% treatment and rescue success";
    }


    if (
        upgrade.key ===
        "equipment_cache"
    ) {
        return "+" +
            safeLevel *
            10 +
            "% equipment find chance";
    }


    if (
        upgrade.key ===
        "pigeon_network"
    ) {
        return "-" +
            [0, 15, 30][Math.min(2, safeLevel)] +
            "% Network job duration";
    }


    return upgrade.effect_per_level;
}


function getUpgradeLevel(
    data,
    key
) {
    if (
        !data ||
        !Array.isArray(
            data.upgrades
        )
    ) {
        return 0;
    }


    const upgrade =
        data.upgrades.find(
            item =>
                item.key ===
                key
        );


    return upgrade
        ? Number(
            upgrade.level
        ) ||
            0
        : 0;
}


function renderBureauUpgrades(
    data
) {
    if (
        !bureauUpgrades
    ) {
        return;
    }


    bureauUpgrades.textContent =
        "";


    data.upgrades.forEach(
        upgrade => {

            const card =
                document.createElement(
                    "article"
                );

            card.className =
                "bureau-upgrade-card";


            const top =
                document.createElement(
                    "div"
                );

            top.className =
                "bureau-upgrade-top";


            const title =
                document.createElement(
                    "h3"
                );

            title.textContent =
                upgrade.name;


            const level =
                document.createElement(
                    "span"
                );

            level.className =
                "bureau-upgrade-level";

            level.textContent =
                "Level " +
                upgrade.level +
                " / " +
                upgrade.max_level;


            top.append(
                title,
                level
            );


            const description =
                document.createElement(
                    "p"
                );

            description.textContent =
                upgrade.description;


            const effect =
                document.createElement(
                    "strong"
                );

            effect.className =
                "bureau-upgrade-effect";

            effect.textContent =
                "Current bonus: " +
                (upgrade.current_effect ||
                    getUpgradeEffectText(upgrade, upgrade.level));


            const next =
                document.createElement(
                    "p"
                );

            next.className =
                "operation-meta";


            if (
                upgrade.level >=
                upgrade.max_level
            ) {
                next.textContent =
                    "Maximum effect reached";

            } else {

                next.textContent =
                    "Next level: " +
                    (upgrade.next_effect ||
                        getUpgradeEffectText(upgrade, upgrade.level + 1));
            }


            const button =
                document.createElement(
                    "button"
                );

            button.type =
                "button";


            if (
                upgrade.level >=
                upgrade.max_level
            ) {
                button.textContent =
                    "Maximum level";

                button.disabled =
                    true;

            } else {

                button.textContent =
                    "Upgrade · " +
                    upgrade.next_cost +
                    " Supplies";

                button.disabled =
                    data.supplies <
                    upgrade.next_cost;


                button.addEventListener(
                    "click",
                    async () => {

                        const body =
                            new URLSearchParams();

                        body.append(
                            "upgrade_key",
                            upgrade.key
                        );


                        const response =
                            await fetch(
                                "/api/bureau-upgrades/buy",
                                {
                                    method:
                                        "POST",

                                    headers: {
                                        Accept:
                                            "application/json"
                                    },

                                    body
                                }
                            );


                        const result =
                            await response.json();


                        if (
                            !response.ok
                        ) {
                            alert(
                                result.error ||
                                "Unable to buy upgrade"
                            );

                            return;
                        }


                        await loadNetwork();
                    }
                );
            }


            card.append(
                top,
                description,
                effect,
                next,
                button
            );


            bureauUpgrades.appendChild(
                card
            );
        }
    );
}


/* -------------------------------------------------
   NETWORK CONTACTS
------------------------------------------------- */

function createContactCard(
    contact
) {
    const card =
        document.createElement(
            "section"
        );

    card.className =
        "profile-panel network-contact-card";


    const header =
        document.createElement(
            "div"
        );

    header.className =
        "profile-panel-header network-contact-header";


    const location =
        document.createElement(
            "span"
        );

    location.textContent =
        contact.location;


    const status =
        document.createElement(
            "span"
        );

    status.className =
        "contact-state";

    status.textContent =
        contact.investigated
            ? "Investigated"
            : "Active";


    header.append(
        location,
        status
    );


    const body =
        document.createElement(
            "div"
        );

    body.className =
        "profile-panel-body";


    const title =
        document.createElement(
            "h3"
        );

    title.textContent =
        contact.name;


    const specialty =
        document.createElement(
            "span"
        );

    specialty.className =
        "contact-specialty";

    specialty.textContent =
        contact.specialty;


    const description =
        document.createElement(
            "p"
        );

    description.className =
        "network-contact-copy";

    description.textContent =
        contact.description;


    body.append(
        title,
        specialty,
        description
    );


    if (
        contact.investigation
    ) {
        const investigation =
            document.createElement(
                "div"
            );

            investigation.className =
                "network-investigation";


        if (
            contact.investigated
        ) {
            const label =
                document.createElement(
                    "span"
                );

            label.className =
                "network-investigation-label";

            label.textContent =
                "Report recovered";


            const resultTitle =
                document.createElement(
                    "strong"
                );

            resultTitle.textContent =
                contact.investigation.title;


            const result =
                document.createElement(
                    "p"
                );

            result.textContent =
                contact.investigation.result;


            investigation.append(
                label,
                resultTitle,
                result
            );

        } else {

            const investigationTitle =
                document.createElement(
                    "strong"
                );

            investigationTitle.textContent =
                contact.investigation.title;


            const cost =
                document.createElement(
                    "p"
                );

            cost.textContent =
                "Cost: " +
                contact.investigation.cost +
                " Intel";


            const button =
                document.createElement(
                    "button"
                );

            button.type =
                "button";

            button.textContent =
                "Investigate";


            button.addEventListener(
                "click",
                async () => {

                    const form =
                        new URLSearchParams();

                    form.append(
                        "contact_id",
                        contact.id
                    );


                    const response =
                        await fetch(
                            "/api/network/investigate",
                            {
                                method:
                                    "POST",

                                headers: {
                                    Accept:
                                        "application/json"
                                },

                                body:
                                    form
                            }
                        );


                    const result =
                        await response.json();


                    if (
                        !response.ok
                    ) {
                        alert(
                            result.error ||
                            "Unable to investigate"
                        );

                        return;
                    }


                    loadNetwork();
                }
            );


            investigation.append(
                investigationTitle,
                cost,
                button
            );
        }


        body.appendChild(
            investigation
        );
    }


    card.append(
        header,
        body
    );


    return card;
}


/* -------------------------------------------------
   NETWORK JOB CARDS
------------------------------------------------- */

async function startNetworkJob(
    jobKey,
    assassinId
) {
    const body =
        new URLSearchParams();

    body.append(
        "job_key",
        jobKey
    );

    body.append(
        "assassin_id",
        assassinId
    );


    const response =
        await fetch(
            "/api/network/job/start",
            {
                method:
                    "POST",

                headers: {
                    Accept:
                        "application/json"
                },

                body
            }
        );


    const result =
        await response.json();


    if (
        !response.ok
    ) {
        alert(
            result.error ||
            "Unable to start Network job"
        );

        return;
    }


    await loadNetwork();


    const profileName =
        document.getElementById(
            "profile-name"
        );


    await loadPlayerProfile({
        username:
            profileName
                ? profileName.textContent
                : ""
    });
}


function createNetworkJobCard(
    job,
    assassins,
    upgrades
) {
    const card =
        document.createElement(
            "article"
        );

    card.className =
        "contract network-job-card";


    const header =
        document.createElement(
            "div"
        );

    header.className =
        "network-job-header";


    const icon =
        document.createElement(
            "span"
        );

    icon.className =
        "network-job-icon";

    icon.textContent =
        "◎";


    const heading =
        document.createElement(
            "div"
        );


    const type =
        document.createElement(
            "span"
        );

    type.className =
        "contract-type";

    type.textContent =
        "Safe operation";


    const title =
        document.createElement(
            "h3"
        );

    title.textContent =
        job.title;


    heading.append(
        type,
        title
    );


    header.append(
        icon,
        heading
    );


    const body =
        document.createElement(
            "div"
        );

    body.className =
        "contract-body";


    const description =
        document.createElement(
            "p"
        );

    description.className =
        "network-job-description";

    description.textContent =
        job.description;


    const reward =
        document.createElement(
            "div"
        );

    reward.className =
        "network-job-reward-row";


    const rewardText =
        document.createElement(
            "strong"
        );

    rewardText.textContent =
        "+" +
        job.intel_reward +
        " Intel · +" +
        job.supplies_reward +
        " Supplies";


    const time =
        document.createElement(
            "span"
        );

    time.textContent =
        formatDuration(
            job.duration_seconds
        );


    reward.append(
        rewardText,
        time
    );


    const bureauBonus =
        document.createElement(
            "p"
        );

    bureauBonus.className =
        "operation-meta";


    const cacheLevel =
        getUpgradeLevel(
            upgrades,
            "equipment_cache"
        );


    const pigeonLevel =
        getUpgradeLevel(
            upgrades,
            "pigeon_network"
        );


    const bonusParts =
        [];


    if (
        cacheLevel >
        0
    ) {
        bonusParts.push(
            "equipment +" +
            cacheLevel *
            10 +
            "%"
        );
    }


    if (
        pigeonLevel >
        0
    ) {
        bonusParts.push(
            "duration -" +
            [0, 15, 30][Math.min(2, pigeonLevel)] +
            "%"
        );
    }


    bureauBonus.textContent =
        bonusParts.length >
        0
            ? "Bureau bonuses: " +
                bonusParts.join(
                    " · "
                )
            : "Bureau bonuses: none";


    const form =
        document.createElement(
            "form"
        );

    form.className =
        "network-job-form";


    const select =
        document.createElement(
            "select"
        );


    const first =
        document.createElement(
            "option"
        );

    first.value =
        "";

    first.textContent =
        "Choose available Assassin";


    select.appendChild(
        first
    );


    assassins.forEach(
        assassin => {

            const option =
                document.createElement(
                    "option"
                );

            option.value =
                assassin.id;

            option.textContent =
                assassin.name +
                " · " +
                assassin.class;

            select.appendChild(
                option
            );
        }
    );


    const button =
        document.createElement(
            "button"
        );

    button.type =
        "submit";

    button.textContent =
        "Send";


    if (
        assassins.length ===
        0
    ) {
        select.disabled =
            true;

        button.disabled =
            true;

        button.textContent =
            "No personnel";
    }


    form.addEventListener(
        "submit",
        event => {

            event.preventDefault();


            if (
                !select.value
            ) {
                alert(
                    "Choose an Assassin"
                );

                return;
            }


            button.disabled =
                true;


            startNetworkJob(
                job.key,
                select.value
            );
        }
    );


    form.append(
        select,
        button
    );


    body.append(
        description,
        reward,
        bureauBonus,
        form
    );


    card.append(
        header,
        body
    );


    return card;
}


/* -------------------------------------------------
   ACTIVE NETWORK JOBS
------------------------------------------------- */

function renderActiveNetworkJobs(
    jobs
) {
    if (
        !homeNetworkActiveJobs
    ) {
        return;
    }


    homeNetworkActiveJobs.textContent =
        "";


    if (
        jobs.length ===
        0
    ) {
        homeNetworkActiveJobs.innerHTML =
            '<p class="operation-empty">No Network operations in progress</p>';

        return;
    }


    jobs.forEach(
        job => {

            const row =
                document.createElement(
                    "article"
                );

            row.className =
                "operation-row";


            const title =
                document.createElement(
                    "h3"
                );


            const details =
                NETWORK_JOB_TITLE_MAP[
                    job.job_key
                ] ||
                job.job_key;


            title.textContent =
                details;


            const timer =
                createOperationMeta(
                    "Time remaining",
                    ""
                );


            const timerValue =
                document.createElement(
                    "span"
                );

            timerValue.dataset.networkEnds =
                job.ends_at;

            timerValue.textContent =
                formatRemaining(
                    job.ends_at -
                    Date.now()
                );


            timer.appendChild(
                timerValue
            );


            const button =
                document.createElement(
                    "button"
                );

            button.type =
                "button";

            button.className =
                "debug-button compact-button";

            button.textContent =
                "DEBUG: Complete";


            button.addEventListener(
                "click",
                async () => {

                    const body =
                        new URLSearchParams();

                    body.append(
                        "job_id",
                        job.id
                    );


                    const response =
                        await fetch(
                            "/api/network/job/debug-complete",
                            {
                                method:
                                    "POST",

                                headers: {
                                    Accept:
                                        "application/json"
                                },

                                body
                            }
                        );


                    const result =
                        await response.json();


                    if (
                        !response.ok
                    ) {
                        alert(
                            result.error ||
                            "Unable to complete job"
                        );

                        return;
                    }


                    let message =
                        "Network job completed";


                    if (
                        result.item_reward
                    ) {
                        message +=
                            "\nFound: " +
                            result.item_reward.name;
                    }


                    if (
                        result.training_manual
                    ) {
                        message +=
                            "\nFound: Training Manual";
                    }


                    if (
                        result.item_reward ||
                        result.training_manual
                    ) {
                        alert(
                            message
                        );
                    }


                    loadNetwork();
                }
            );


            row.append(
                title,

                createOperationMeta(
                    "Assassin",
                    job.assassin_name
                ),

                timer,
                button
            );


            homeNetworkActiveJobs.appendChild(
                row
            );
        }
    );
}


const NETWORK_JOB_TITLE_MAP = {
    rumours:
        "Gather rumours",

    supplies:
        "Collect supplies",

    courier:
        "Courier dispatch"
};


/* -------------------------------------------------
   NETWORK BOARD CLOCK
------------------------------------------------- */

function updateNetworkClock() {
    if (
        !networkBoardClock ||
        !networkBoardExpiresAt
    ) {
        return;
    }


    const remaining =
        networkBoardExpiresAt -
        Date.now();


    if (
        remaining <=
        0
    ) {
        networkBoardClock.textContent =
            "Refreshing Network board";


        if (
            !networkReloading
        ) {
            networkReloading =
                true;


            loadNetwork()
                .finally(
                    () => {

                        networkReloading =
                            false;
                    }
                );
        }


        return;
    }


    networkBoardClock.textContent =
        "Reshuffle in " +
        formatRemaining(
            remaining
        );
}


function updateNetworkJobCountdowns() {
    document
        .querySelectorAll(
            "[data-network-ends]"
        )
        .forEach(
            element => {

                const endsAt =
                    Number(
                        element.dataset.networkEnds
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
   LOAD NETWORK
------------------------------------------------- */

async function loadNetwork() {
    if (
        !networkView ||
        networkView.hidden
    ) {
        return;
    }


    const [
        data,
        missions,
        history,
        upgrades
    ] =
        await Promise.all([
            fetch(
                "/api/network"
            ).then(
                response => {

                    if (
                        !response.ok
                    ) {
                        throw new Error(
                            "Unable to load Network"
                        );
                    }

                    return response.json();
                }
            ),

            fetch(
                "/api/missions"
            ).then(
                response => {

                    if (
                        !response.ok
                    ) {
                        throw new Error(
                            "Unable to load missions"
                        );
                    }

                    return response.json();
                }
            ),

            fetch(
                "/api/history"
            ).then(
                response => {

                    if (
                        !response.ok
                    ) {
                        throw new Error(
                            "Unable to load history"
                        );
                    }

                    return response.json();
                }
            ),

            fetch(
                "/api/bureau-upgrades"
            ).then(
                response => {

                    if (
                        !response.ok
                    ) {
                        throw new Error(
                            "Unable to load Bureau upgrades"
                        );
                    }

                    return response.json();
                }
            )
        ]);


    setText(
        "network-intel",
        data.intel
    );


    setText(
        "network-supplies",
        data.supplies
    );


    setText(
        "network-contact-count",
        data.contacts.length
    );


    setText(
        "network-job-count-home",
        data.active_jobs.length
    );


    setText(
        "network-training-manuals",
        data.training_manuals
    );


    networkBoardExpiresAt =
        Number(
            data.board_expires_at
        );


    renderResources(
        data.resources ||
        []
    );


    renderBureauUpgrades(
        upgrades
    );


    if (
        homeNetworkJobs
    ) {
        homeNetworkJobs.textContent =
            "";


        if (
            data.job_types.length ===
            0
        ) {
            homeNetworkJobs.innerHTML =
                '<div class="availability-empty">All safe Network assignments have been dispatched for this board cycle</div>';

        } else {

            data.job_types.forEach(
                job => {

                    homeNetworkJobs.appendChild(
                        createNetworkJobCard(
                            job,
                            data.available_assassins,
                            upgrades
                        )
                    );
                }
            );
        }
    }


    renderActiveNetworkJobs(
        data.active_jobs
    );


    if (
        networkContacts
    ) {
        networkContacts.textContent =
            "";


        if (
            data.contacts.length ===
            0
        ) {
            networkContacts.innerHTML =
                '<p class="operation-empty">No active contacts</p>';

        } else {

            data.contacts.forEach(
                contact => {

                    networkContacts.appendChild(
                        createContactCard(
                            contact
                        )
                    );
                }
            );
        }
    }


    if (
        window.buildCampaignState &&
        window.renderCampaignConsole
    ) {
        const campaign =
            window.buildCampaignState(
                missions,
                history,
                data.contacts
            );


        window.renderCampaignConsole(
            campaign
        );
    }


    updateNetworkClock();

    updateNetworkJobCountdowns();
}


/* -------------------------------------------------
   RECENT BROTHERHOOD ACTIVITY
------------------------------------------------- */

let activityFeedLoading = false;

function createActivityRow(title, details, dateValue) {
    const row = document.createElement("article");
    row.className = "operation-row";

    const heading = document.createElement("h3");
    heading.textContent = title;
    row.appendChild(heading);

    const description = document.createElement("p");
    description.className = "operation-meta";
    description.textContent = details;
    row.appendChild(description);

    if (Number(dateValue) > 0) {
        const time = document.createElement("small");
        time.className = "operation-meta";
        time.textContent = new Date(Number(dateValue)).toLocaleString();
        row.appendChild(time);
    }

    return row;
}

function getActivityFeedContainer() {
    if (!bureauView) return null;

    let feed = document.getElementById("home-activity-feed");
    if (feed) return feed;

    const section = document.createElement("section");
    section.className = "panel";

    const heading = document.createElement("div");
    heading.className = "section-heading";

    const title = document.createElement("h2");
    title.textContent = "Recent Brotherhood activity";
    heading.appendChild(title);

    feed = document.createElement("div");
    feed.id = "home-activity-feed";
    feed.className = "active-list operation-scroll";
    feed.textContent = "Loading activity";

    section.append(heading, feed);
    bureauView.appendChild(section);

    return feed;
}

async function loadRecentActivity() {
    if (activityFeedLoading || !playerHome || playerHome.hidden) {
        return;
    }

    const feed = getActivityFeedContainer();
    if (!feed) return;

    activityFeedLoading = true;

    try {
        const results = await Promise.allSettled([
            fetch("/api/history", { cache: "no-store" }).then(response => {
                if (!response.ok) throw new Error("Mission history unavailable");
                return response.json();
            }),
            fetch("/api/recovery-history", { cache: "no-store" }).then(response => {
                if (!response.ok) throw new Error("Recovery history unavailable");
                return response.json();
            })
        ]);

        const activities = [];
        let loadedSources = 0;

        if (results[0].status === "fulfilled" &&
            Array.isArray(results[0].value)) {
            loadedSources++;

            results[0].value.forEach(mission => {
                const members = Array.isArray(mission.members)
                    ? mission.members.map(member => member.name).filter(Boolean)
                    : [];

                const info = [
                    mission.outcome || mission.status,
                    members.length ? members.join(", ") : null
                ].filter(Boolean).join(" · ");

                activities.push({
                    title: (mission.status === "Completed" ? "Completed: " : "Failed: ") +
                        mission.title,
                    details: info,
                    at: Number(mission.ends_at) || 0
                });
            });
        }

        if (results[1].status === "fulfilled" &&
            Array.isArray(results[1].value)) {
            loadedSources++;

            results[1].value.forEach(recovery => {
                const label = recovery.operation_type === "Treatment"
                    ? "Treatment"
                    : "Rescue";

                const info = [
                    recovery.outcome || recovery.status,
                    recovery.helper_name ? "Helper: " + recovery.helper_name : null,
                    recovery.helper_outcome || null
                ].filter(Boolean).join(" · ");

                activities.push({
                    title: label + ": " + recovery.target_name,
                    details: info,
                    at: Number(recovery.ends_at) || 0
                });
            });
        }

        if (loadedSources === 0) {
            feed.textContent = "Unable to load Brotherhood activity";
            return;
        }

        activities.sort((first, second) => second.at - first.at);
        feed.textContent = "";

        if (activities.length === 0) {
            feed.textContent = "No completed missions or recovery operations yet";
            return;
        }

        activities.slice(0, 6).forEach(activity => {
            feed.appendChild(createActivityRow(
                activity.title,
                activity.details,
                activity.at
            ));
        });
    } catch (error) {
        console.error("Unable to load Brotherhood activity", error);
        feed.textContent = "Unable to load Brotherhood activity";
    } finally {
        activityFeedLoading = false;
    }
}


/* -------------------------------------------------
   LOGIN STATE
------------------------------------------------- */

async function loadHome() {
    const response =
        await fetch(
            "/api/me"
        );


    const user =
        await response.json();


    if (
        !user.loggedIn
    ) {
        guestHome.hidden =
            false;

        playerHome.hidden =
            true;

        return;
    }


    guestHome.hidden =
        true;

    playerHome.hidden =
        false;


    await loadPlayerProfile(
        user
    );

    loadRecentActivity();


    if (
        window.location.hash ===
        "#network-view"
    ) {
        showNetwork();

    } else {

        showBureau();
    }
}


/* -------------------------------------------------
   INITIAL
------------------------------------------------- */

loadHome();

setInterval(() => {
    if (document.visibilityState === "visible") {
        loadRecentActivity();
    }
}, 15000);


setInterval(
    updateNetworkClock,
    1000
);


setInterval(
    updateNetworkJobCountdowns,
    1000
);


setInterval(
    () => {

        if (
            networkView &&
            !networkView.hidden
        ) {
            loadNetwork();
        }

    },
    4000
);
