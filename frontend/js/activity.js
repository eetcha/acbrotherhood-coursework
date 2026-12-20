
const recentActivity =
    document.getElementById(
        "recent-activity"
    );


const MAX_ACTIVITY_ITEMS =
    10;


/* -------------------------------------------------
   HELPERS
------------------------------------------------- */

function activityText(
    value
) {
    return String(
        value || ""
    ).trim();
}


function activityLower(
    value
) {
    return activityText(
        value
    ).toLowerCase();
}


function formatActivityTime(
    timestamp
) {
    const value =
        Number(
            timestamp
        );


    if (
        !Number.isFinite(
            value
        ) ||
        value <=
        0
    ) {
        return "";
    }


    const difference =
        Date.now() -
        value;


    if (
        difference <
        0
    ) {
        return "In progress";
    }


    const seconds =
        Math.floor(
            difference /
            1000
        );


    if (
        seconds <
        30
    ) {
        return "Just now";
    }


    if (
        seconds <
        60
    ) {
        return seconds +
            " sec ago";
    }


    const minutes =
        Math.floor(
            seconds /
            60
        );


    if (
        minutes <
        60
    ) {
        return minutes +
            (
                minutes ===
                1
                    ? " min ago"
                    : " mins ago"
            );
    }


    const hours =
        Math.floor(
            minutes /
            60
        );


    if (
        hours <
        24
    ) {
        return hours +
            (
                hours ===
                1
                    ? " hour ago"
                    : " hours ago"
            );
    }


    const days =
        Math.floor(
            hours /
            24
        );


    if (
        days <
        7
    ) {
        return days +
            (
                days ===
                1
                    ? " day ago"
                    : " days ago"
            );
    }


    const date =
        new Date(
            value
        );


    return date
        .toLocaleDateString(
            undefined,
            {
                day:
                    "2-digit",

                month:
                    "short"
            }
        );
}


function getMissionMemberSummary(
    mission
) {
    const members =
        Array.isArray(
            mission.members
        )
            ? mission.members
            : [];


    const important =
        members.filter(
            member => {

                const outcome =
                    activityLower(
                        member.outcome
                    );


                return (
                    outcome &&
                    outcome !==
                        "safe" &&
                    outcome !==
                        "available" &&
                    outcome !==
                        "returned safely"
                );
            }
        );


    if (
        important.length ===
        0
    ) {
        if (
            members.length ===
            0
        ) {
            return "";
        }


        return members.length +
            (
                members.length ===
                1
                    ? " Assassin returned"
                    : " Assassins returned"
            );
    }


    return important
        .slice(
            0,
            3
        )
        .map(
            member =>
                member.name +
                " · " +
                member.outcome
        )
        .join(
            "   "
        );
}


function getMissionSeverity(
    mission
) {
    const members =
        Array.isArray(
            mission.members
        )
            ? mission.members
            : [];


    const outcomes =
        members.map(
            member =>
                activityLower(
                    member.outcome
                )
        );


    if (
        outcomes.some(
            outcome =>
                outcome.includes(
                    "dead"
                ) ||
                outcome.includes(
                    "killed"
                ) ||
                outcome.includes(
                    "lost"
                )
        )
    ) {
        return "danger";
    }


    if (
        outcomes.some(
            outcome =>
                outcome.includes(
                    "injured"
                ) ||
                outcome.includes(
                    "missing"
                )
        )
    ) {
        return "warning";
    }


    if (
        mission.status ===
        "Completed"
    ) {
        return "success";
    }


    return "danger";
}


function getRecoverySeverity(
    recovery
) {
    const outcome =
        activityLower(
            recovery.outcome
        );

    const helperOutcome =
        activityLower(
            recovery.helper_outcome
        );


    if (
        outcome.includes(
            "dead"
        ) ||
        outcome.includes(
            "died"
        ) ||
        outcome.includes(
            "lost"
        ) ||
        helperOutcome.includes(
            "killed"
        )
    ) {
        return "danger";
    }


    if (
        outcome.includes(
            "injured"
        ) ||
        helperOutcome.includes(
            "injured"
        )
    ) {
        return "warning";
    }


    if (
        recovery.status ===
        "Completed"
    ) {
        return "success";
    }


    return "danger";
}


function getSeverityIcon(
    severity
) {
    if (
        severity ===
        "success"
    ) {
        return "✓";
    }


    if (
        severity ===
        "warning"
    ) {
        return "!";
    }


    if (
        severity ===
        "danger"
    ) {
        return "×";
    }


    if (
        severity ===
        "active"
    ) {
        return "⇄";
    }


    return "•";
}


/* -------------------------------------------------
   MISSION ACTIVITY
------------------------------------------------- */

function buildMissionActivities(
    history
) {
    return history.map(
        mission => {

            const severity =
                getMissionSeverity(
                    mission
                );


            const title =
                mission.status ===
                "Completed"
                    ? "Mission completed"
                    : "Mission failed";


            let description =
                mission.title;


            const memberSummary =
                getMissionMemberSummary(
                    mission
                );


            if (
                memberSummary
            ) {
                description +=
                    " · " +
                    memberSummary;
            }


            return {
                type:
                    "mission",

                severity,

                icon:
                    getSeverityIcon(
                        severity
                    ),

                label:
                    mission.difficulty ||
                    "Mission",

                title,

                description,

                timestamp:
                    Number(
                        mission.ends_at
                    ) ||
                    0
            };
        }
    );
}


/* -------------------------------------------------
   RECOVERY ACTIVITY
------------------------------------------------- */

function buildRecoveryActivities(
    recoveries
) {
    return recoveries.map(
        recovery => {

            const severity =
                getRecoverySeverity(
                    recovery
                );


            let title =
                "Recovery completed";


            if (
                recovery.status ===
                "Failed"
            ) {
                title =
                    "Recovery failed";
            }


            if (
                recovery.operation_type ===
                "Rescue"
            ) {
                title =
                    recovery.status ===
                    "Completed"
                        ? "Rescue completed"
                        : "Rescue failed";
            }


            if (
                recovery.operation_type ===
                "Treatment"
            ) {
                title =
                    recovery.status ===
                    "Completed"
                        ? "Treatment completed"
                        : "Treatment failed";
            }


            let description =
                recovery.target_name;


            if (
                recovery.outcome
            ) {
                description +=
                    " · " +
                    recovery.outcome;
            }


            if (
                recovery.helper_name &&
                recovery.helper_outcome &&
                activityLower(
                    recovery.helper_outcome
                ) !==
                    "returned safely"
            ) {
                description +=
                    " · " +
                    recovery.helper_name +
                    " · " +
                    recovery.helper_outcome;
            }


            return {
                type:
                    "recovery",

                severity,

                icon:
                    getSeverityIcon(
                        severity
                    ),

                label:
                    recovery.operation_type ||
                    "Recovery",

                title,

                description,

                timestamp:
                    Number(
                        recovery.ends_at
                    ) ||
                    0
            };
        }
    );
}


/* -------------------------------------------------
   ACTIVE NETWORK OPERATIONS
------------------------------------------------- */

const ACTIVITY_NETWORK_NAMES = {
    rumours:
        "Gather rumours",

    supplies:
        "Collect supplies",

    courier:
        "Courier dispatch"
};


function buildNetworkActivities(
    network
) {
    const jobs =
        Array.isArray(
            network.active_jobs
        )
            ? network.active_jobs
            : [];


    return jobs.map(
        job => {

            const jobName =
                ACTIVITY_NETWORK_NAMES[
                    job.job_key
                ] ||
                "Network operation";


            return {
                type:
                    "network",

                severity:
                    "active",

                icon:
                    getSeverityIcon(
                        "active"
                    ),

                label:
                    "Network",

                title:
                    jobName,

                description:
                    job.assassin_name
                        ? job.assassin_name +
                            " is currently deployed"
                        : "Brotherhood operation in progress",

                timestamp:
                    Number(
                        job.started_at
                    ) ||
                    Date.now()
            };
        }
    );
}


/* -------------------------------------------------
   FILTERS AND DISPLAY OPTIONS
------------------------------------------------- */

let activityFilter = "all";
let activityExpanded = false;
let activityItems = [];
let activityLoading = false;
let lastActivityRequest = 0;


function createActivityControls() {
    if (!recentActivity) return;

    const panel = recentActivity.closest(".activity-panel");
    if (!panel) return;

    if (document.getElementById("activity-filters")) return;

    const filters = document.createElement("div");
    filters.id = "activity-filters";
    filters.className = "activity-filters";
    filters.setAttribute("aria-label", "Filter Brotherhood activity");

    const options = [
        { value: "all", label: "All" },
        { value: "mission", label: "Missions" },
        { value: "recovery", label: "Recoveries" },
        { value: "network", label: "Network" }
    ];

    options.forEach(option => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "activity-filter";
        button.dataset.activityFilter = option.value;
        button.textContent = option.label;

        button.addEventListener("click", () => {
            activityFilter = option.value;
            activityExpanded = false;
            renderActivities(activityItems);
        });

        filters.appendChild(button);
    });

    panel.insertBefore(filters, recentActivity);

    const footer = document.createElement("div");
    footer.id = "activity-more";
    footer.className = "activity-more";
    recentActivity.insertAdjacentElement("afterend", footer);
}


/* -------------------------------------------------
   RENDER
------------------------------------------------- */

function createActivityItem(
    activity
) {
    const article =
        document.createElement(
            "article"
        );


    article.className =
        "activity-item " +
        "activity-" +
        activity.severity;


    const marker =
        document.createElement(
            "div"
        );


    marker.className =
        "activity-marker";


    marker.textContent =
        activity.icon;


    const body =
        document.createElement(
            "div"
        );


    body.className =
        "activity-body";


    const top =
        document.createElement(
            "div"
        );


    top.className =
        "activity-item-top";


    const label =
        document.createElement(
            "span"
        );


    label.className =
        "activity-type";


    label.textContent =
        activity.label;


    const time =
        document.createElement(
            "span"
        );


    time.className =
        "activity-time";


    time.textContent =
        formatActivityTime(
            activity.timestamp
        );


    top.append(
        label,
        time
    );


    const title =
        document.createElement(
            "h3"
        );


    title.textContent =
        activity.title;


    const description =
        document.createElement(
            "p"
        );


    description.textContent =
        activity.description;


    body.append(
        top,
        title,
        description
    );


    article.append(
        marker,
        body
    );


    return article;
}


function renderActivities(
    activities
) {
    if (!recentActivity) return;

    activityItems = Array.isArray(activities) ? activities : [];
    createActivityControls();

    const buttons = document.querySelectorAll("[data-activity-filter]");

    buttons.forEach(button => {
        const type = button.dataset.activityFilter;
        const selected = activityFilter === type;
        const count = type === "all"
            ? activityItems.length
            : activityItems.filter(item => item.type === type).length;

        const names = {
            all: "All",
            mission: "Missions",
            recovery: "Recoveries",
            network: "Network"
        };

        button.textContent = names[type] + " (" + count + ")";
        button.classList.toggle("active", selected);
        button.setAttribute("aria-pressed", String(selected));
    });

    const visibleType = activityFilter === "all"
        ? activityItems
        : activityItems.filter(item => item.type === activityFilter);

    const visible = activityExpanded
        ? visibleType
        : visibleType.slice(0, MAX_ACTIVITY_ITEMS);

    recentActivity.textContent = "";

    if (visibleType.length === 0) {
        const empty = document.createElement("div");
        empty.className = "activity-empty";

        const title = document.createElement("strong");
        title.textContent = activityFilter === "all"
            ? "No activity yet"
            : "No matching activity";

        const detail = document.createElement("span");
        detail.textContent = activityFilter === "all"
            ? "Complete missions or recovery operations to build the Brotherhood log"
            : "Try another filter to view Brotherhood records";

        empty.append(title, detail);
        recentActivity.appendChild(empty);
    } else {
        visible.forEach(activity => {
            recentActivity.appendChild(createActivityItem(activity));
        });
    }

    const footer = document.getElementById("activity-more");
    if (!footer) return;

    footer.textContent = "";

    if (visibleType.length > MAX_ACTIVITY_ITEMS) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "activity-more-button";
        button.textContent = activityExpanded
            ? "Show less"
            : "Show more (" + (visibleType.length - MAX_ACTIVITY_ITEMS) + ")";

        button.addEventListener("click", () => {
            activityExpanded = !activityExpanded;
            renderActivities(activityItems);
        });

        footer.appendChild(button);
    }
}


/* -------------------------------------------------
   LOAD
------------------------------------------------- */

async function loadRecentActivity() {
    if (!recentActivity || activityLoading) return;

    // home.js may also request activity updates, so avoid duplicate fetches
    if (Date.now() - lastActivityRequest < 8000) return;

    activityLoading = true;
    lastActivityRequest = Date.now();

    try {
        const meResponse = await fetch("/api/me");
        if (!meResponse.ok) throw new Error("Login status unavailable");

        const user = await meResponse.json();
        if (!user.loggedIn) return;

        const results = await Promise.allSettled([
            fetch("/api/history", { cache: "no-store" }).then(response => {
                if (!response.ok) throw new Error("Mission history unavailable");
                return response.json();
            }),
            fetch("/api/recovery-history", { cache: "no-store" }).then(response => {
                if (!response.ok) throw new Error("Recovery history unavailable");
                return response.json();
            }),
            fetch("/api/network", { cache: "no-store" }).then(response => {
                if (!response.ok) throw new Error("Network unavailable");
                return response.json();
            })
        ]);

        if (results.every(result => result.status === "rejected")) {
            throw new Error("All activity requests failed");
        }

        const activities = [];

        if (results[0].status === "fulfilled" &&
            Array.isArray(results[0].value)) {
            activities.push(...buildMissionActivities(results[0].value));
        } else if (results[0].status === "rejected") {
            console.warn("Mission history unavailable", results[0].reason);
        }

        if (results[1].status === "fulfilled" &&
            Array.isArray(results[1].value)) {
            activities.push(...buildRecoveryActivities(results[1].value));
        } else if (results[1].status === "rejected") {
            console.warn("Recovery history unavailable", results[1].reason);
        }

        if (results[2].status === "fulfilled" && results[2].value) {
            activities.push(...buildNetworkActivities(results[2].value));
        } else if (results[2].status === "rejected") {
            console.warn("Network activity unavailable", results[2].reason);
        }

        activities.sort((first, second) =>
            second.timestamp - first.timestamp
        );

        renderActivities(activities);
    } catch (error) {
        console.error("Unable to load recent activity", error);

        // Keep the last successfully loaded list if one request fails
        if (activityItems.length === 0) {
            recentActivity.innerHTML =
                '<div class="activity-empty">' +
                '<strong>Activity log unavailable</strong>' +
                '<span>Unable to load Brotherhood records</span>' +
                '</div>';
        }
    } finally {
        activityLoading = false;
    }
}

loadRecentActivity();


setInterval(
    () => {

        if (
            document.visibilityState ===
            "visible"
        ) {
            loadRecentActivity();
        }

    },
    10000
);
