const express =
    require("express");

const path =
    require("path");

const bcrypt =
    require("bcryptjs");

const session =
    require("express-session");

const crypto =
    require("crypto");

const db =
    require("./database");


const app =
    express();

const PORT =
    3000;

const MAX_BROTHERHOOD_MEMBERS =
    12;

const RECRUIT_BOARD_DURATION =
    3 * 60 * 60 * 1000;

const DISPATCH_BOARD_DURATION =
    10 * 60 * 1000;


/* -------------------------------------------------
   MISSION RESOURCES
------------------------------------------------- */

const RESOURCE_TYPES = {

    smoke_bomb: {
        name:
            "Smoke bombs",

        description:
            "Useful for escaping guarded areas and breaking line of sight",

        base_bonus:
            6,

        safety_bonus:
            4
    },

    medicine: {
        name:
            "Medicine",

        description:
            "Field supplies that reduce the chance of serious casualties",

        base_bonus:
            4,

        safety_bonus:
            10
    },

    throwing_knives: {
        name:
            "Throwing knives",

        description:
            "A quiet ranged option that is especially useful on rooftops",

        base_bonus:
            6,

        safety_bonus:
            2
    },

    forged_papers: {
        name:
            "Forged papers",

        description:
            "False documents that help the team pass checkpoints and guarded entrances",

        base_bonus:
            7,

        safety_bonus:
            2
    },

    route_map: {
        name:
            "Route map",

        description:
            "A marked route showing shortcuts, patrol paths and safer approaches",

        base_bonus:
            5,

        safety_bonus:
            4
    }
};


/* -------------------------------------------------
   BUREAU UPGRADES
------------------------------------------------- */

const BUREAU_UPGRADES = {

    medical_stores: {
        column:
            "medical_stores_level",

        name:
            "Medical stores",

        description:
            "Improves treatment and rescue success",

        effect_per_level:
            "+8% / +15% treatment and rescue success"
    },

    equipment_cache: {
        column:
            "equipment_cache_level",

        name:
            "Equipment cache",

        description:
            "Improves the chance of finding mission equipment during Network jobs",

        effect_per_level:
            "+10% equipment find chance"
    },

    pigeon_network: {
        column:
            "pigeon_network_level",

        name:
            "Pigeon network",

        description:
            "Speeds up safe Network assignments",

        effect_per_level:
            "-15% / -30% Network job duration"
    }
};


const CAMPAIGN_MISSIONS = [
    "Intercept a Borgia dead drop",
    "Disable the tower watch",
    "Recover an encoded ledger",
    "Steal the Galata cipher",
    "Steal Templar documents"
];


/* -------------------------------------------------
   EXPRESS
------------------------------------------------- */

app.use(
    express.urlencoded({
        extended:
            true
    })
);

app.use(
    express.json()
);

app.use(
    session({
        secret:
            process.env.SESSION_SECRET ||
            crypto
                .randomBytes(32)
                .toString("hex"),

        resave:
            false,

        saveUninitialized:
            false,

        cookie: {
            httpOnly:
                true,

            sameSite:
                "lax"
        }
    })
);


/* -------------------------------------------------
   DATABASE MIGRATIONS
------------------------------------------------- */

function ensureColumn(
    table,
    column,
    definition
) {
    const columns =
        db.prepare(
            "PRAGMA table_info(" +
            table +
            ")"
        ).all();

    const exists =
        columns.some(
            item =>
                item.name ===
                column
        );

    if (
        !exists
    ) {
        db.exec(
            "ALTER TABLE " +
            table +
            " ADD COLUMN " +
            column +
            " " +
            definition
        );
    }
}


function setupGameplaySchema() {

    ensureColumn(
        "users",
        "intel",
        "INTEGER DEFAULT 0"
    );

    ensureColumn(
        "users",
        "supplies",
        "INTEGER DEFAULT 0"
    );

    ensureColumn(
        "users",
        "training_manuals",
        "INTEGER DEFAULT 0"
    );

    ensureColumn(
        "users",
        "medical_stores_level",
        "INTEGER DEFAULT 0"
    );

    ensureColumn(
        "users",
        "equipment_cache_level",
        "INTEGER DEFAULT 0"
    );

    ensureColumn(
        "users",
        "pigeon_network_level",
        "INTEGER DEFAULT 0"
    );


    ensureColumn(
        "assassins",
        "training_levels",
        "INTEGER DEFAULT 0"
    );

    ensureColumn(
        "assassins",
        "recovery_attempts",
        "INTEGER DEFAULT 0"
    );


    ensureColumn(
        "missions",
        "intel_required",
        "INTEGER DEFAULT 0"
    );

    ensureColumn(
        "missions",
        "required_contact",
        "TEXT"
    );

    ensureColumn(
        "missions",
        "contract_type",
        "TEXT DEFAULT 'Contract'"
    );


    ensureColumn(
        "assignments",
        "event_at",
        "INTEGER"
    );

    ensureColumn(
        "assignments",
        "resource_key",
        "TEXT"
    );

    ensureColumn(
        "assignments",
        "resource_bonus",
        "INTEGER DEFAULT 0"
    );


    ensureColumn(
        "network_jobs",
        "item_reward_key",
        "TEXT"
    );


    db.exec(`
        CREATE TABLE IF NOT EXISTS user_resources (
            user_id INTEGER NOT NULL REFERENCES users(id),
            resource_key TEXT NOT NULL,
            quantity INTEGER DEFAULT 0,
            PRIMARY KEY (user_id, resource_key)
        )
    `);


    db.prepare(`
        UPDATE users

        SET
            intel =
                COALESCE(
                    intel,
                    0
                ),

            supplies =
                COALESCE(
                    supplies,
                    0
                ),

            training_manuals =
                COALESCE(
                    training_manuals,
                    0
                ),

            medical_stores_level =
                COALESCE(
                    medical_stores_level,
                    0
                ),

            equipment_cache_level =
                COALESCE(
                    equipment_cache_level,
                    0
                ),

            pigeon_network_level =
                COALESCE(
                    pigeon_network_level,
                    0
                )
    `).run();


    db.prepare(`
        UPDATE assassins

        SET
            training_levels =
                COALESCE(
                    training_levels,
                    0
                ),

            recovery_attempts =
                COALESCE(
                    recovery_attempts,
                    0
                )
    `).run();


    db.prepare(`
        UPDATE missions

        SET intel_required =
            CASE difficulty

                WHEN 'Easy'
                    THEN 1

                WHEN 'Medium'
                    THEN 2

                ELSE 3
            END

        WHERE intel_required IS NULL
        OR intel_required = 0
    `).run();


    db.prepare(`
        UPDATE missions

        SET required_contact = 'Rome'

        WHERE title =
            'Steal Templar documents'
    `).run();


    db.prepare(`
        UPDATE missions

        SET contract_type =
            COALESCE(
                NULLIF(
                    contract_type,
                    ''
                ),
                'Contract'
            )
    `).run();
}


setupGameplaySchema();


/* -------------------------------------------------
   GENERAL HELPERS
------------------------------------------------- */

function requireLogin(
    req,
    res,
    next
) {
    if (
        req.session.userId
    ) {
        return next();
    }

    if (
        req.originalUrl.startsWith(
            "/api/"
        )
    ) {
        return res
            .status(401)
            .json({
                error:
                    "Please log in"
            });
    }

    res.redirect(
        "/pages/login.html"
    );
}


function wantsJson(
    req
) {
    const accept =
        req.get("accept") ||
        "";

    return (
        accept.includes(
            "application/json"
        ) ||
        req.xhr
    );
}


function randomNumber(
    min,
    max
) {
    return Math.floor(
        Math.random() *
        (
            max -
            min +
            1
        )
    ) +
    min;
}


function getDispatchWindow() {
    return Math.floor(
        Date.now() /
        DISPATCH_BOARD_DURATION
    );
}


function getDispatchWindowStart() {
    return (
        getDispatchWindow() *
        DISPATCH_BOARD_DURATION
    );
}


function getDispatchWindowEnd() {
    return (
        (
            getDispatchWindow() +
            1
        ) *
        DISPATCH_BOARD_DURATION
    );
}


function getRecruitBoardWindow() {
    return Math.floor(
        Date.now() /
        RECRUIT_BOARD_DURATION
    );
}


function getRecruitBoardExpiresAt(
    windowId
) {
    return (
        windowId + 1
    ) * RECRUIT_BOARD_DURATION;
}


function normalizeAssassinIds(
    value
) {
    let values =
        value;

    if (
        !Array.isArray(
            values
        )
    ) {
        values =
            values
                ? [
                    values
                ]
                : [];
    }

    return [
        ...new Set(
            values
                .map(
                    item =>
                        Number.parseInt(
                            item,
                            10
                        )
                )
                .filter(
                    item =>
                        !Number.isNaN(
                            item
                        )
                )
        )
    ];
}


/* -------------------------------------------------
   RESOURCES
------------------------------------------------- */

function getResourceDetails(
    resourceKey
) {
    if (
        !resourceKey ||
        !RESOURCE_TYPES[
            resourceKey
        ]
    ) {
        return null;
    }

    return {
        key:
            resourceKey,

        ...RESOURCE_TYPES[
            resourceKey
        ]
    };
}


function getResourceInventory(
    userId
) {
    const rows =
        db.prepare(`
            SELECT
                resource_key,
                quantity

            FROM user_resources

            WHERE user_id = ?
        `).all(
            userId
        );

    const map =
        {};

    rows.forEach(
        row => {

            map[
                row.resource_key
            ] =
                row.quantity;
        }
    );

    return Object.keys(
        RESOURCE_TYPES
    ).map(
        key => ({
            key,

            ...RESOURCE_TYPES[
                key
            ],

            quantity:
                map[
                    key
                ] ||
                0
        })
    );
}


function addResourceToInventory(
    userId,
    resourceKey,
    amount = 1
) {
    if (
        !RESOURCE_TYPES[
            resourceKey
        ] ||
        amount <= 0
    ) {
        return;
    }

    db.prepare(`
        INSERT INTO user_resources
        (
            user_id,
            resource_key,
            quantity
        )

        VALUES (
            ?,
            ?,
            ?
        )

        ON CONFLICT(
            user_id,
            resource_key
        )

        DO UPDATE SET
            quantity =
                quantity +
                excluded.quantity
    `).run(
        userId,
        resourceKey,
        amount
    );
}


function getMissionResourceBonus(
    resourceKey,
    mission
) {
    const resource =
        getResourceDetails(
            resourceKey
        );

    if (
        !resource
    ) {
        return 0;
    }

    let bonus =
        resource.base_bonus;


    if (
        resourceKey ===
            "smoke_bomb" &&
        mission.hazard ===
            "Guards"
    ) {
        bonus +=
            6;
    }


    if (
        resourceKey ===
            "throwing_knives" &&
        mission.hazard ===
            "Rooftops"
    ) {
        bonus +=
            4;
    }


    if (
        resourceKey ===
            "forged_papers" &&
        mission.main_skill ===
            "Stealth"
    ) {
        bonus +=
            5;
    }


    if (
        resourceKey ===
            "route_map" &&
        (
            mission.hazard ===
                "Water" ||
            mission.hazard ===
                "Rooftops"
        )
    ) {
        bonus +=
            5;
    }

    return bonus;
}


function getResourceSafetyBonus(
    resourceKey
) {
    const resource =
        getResourceDetails(
            resourceKey
        );

    return resource
        ? resource.safety_bonus
        : 0;
}


/* -------------------------------------------------
   USER GAMEPLAY DATA
------------------------------------------------- */

function getUserGameplay(
    userId
) {
    return db.prepare(`
        SELECT
            id,
            intel,
            supplies,
            training_manuals,
            medical_stores_level,
            equipment_cache_level,
            pigeon_network_level

        FROM users

        WHERE id = ?
    `).get(
        userId
    );
}


/* -------------------------------------------------
   BUREAU UPGRADE HELPERS
------------------------------------------------- */

function getUpgradeCost(
    currentLevel
) {
    if (
        currentLevel ===
        0
    ) {
        return 5;
    }

    if (
        currentLevel ===
        1
    ) {
        return 10;
    }

    return null;
}


function getBureauUpgradeEffect(key, level) {
    const currentLevel = Math.max(
        0,
        Math.min(2, Number(level) || 0)
    );

    if (currentLevel === 0) {
        return "No bonus";
    }

    if (key === "medical_stores") {
        return "+" + [0, 8, 15][currentLevel] +
            "% treatment and rescue success";
    }

    if (key === "equipment_cache") {
        return "+" + currentLevel * 10 +
            "% equipment drop chance";
    }

    if (key === "pigeon_network") {
        return "-" + [0, 15, 30][currentLevel] +
            "% Network job duration";
    }

    return "No bonus";
}


function getBureauUpgradeData(
    userId
) {
    const user =
        getUserGameplay(
            userId
        );

    if (
        !user
    ) {
        return {
            supplies:
                0,

            upgrades:
                []
        };
    }

    const upgrades =
        Object.keys(
            BUREAU_UPGRADES
        ).map(
            key => {

                const definition =
                    BUREAU_UPGRADES[
                        key
                    ];

                const level =
                    Number(
                        user[
                            definition.column
                        ]
                    ) ||
                    0;

                return {
                    key,

                    name:
                        definition.name,

                    description:
                        definition.description,

                    effect_per_level:
                        definition.effect_per_level,

                    level,

                    max_level:
                        2,

                    next_cost:
                        getUpgradeCost(
                            level
                        ),

                    current_effect:
                        getBureauUpgradeEffect(key, level),

                    next_effect:
                        level < 2
                            ? getBureauUpgradeEffect(key, level + 1)
                            : null
                };
            }
        );

    return {
        supplies:
            Number(
                user.supplies
            ) ||
            0,

        upgrades
    };
}


/* -------------------------------------------------
   NETWORK JOB DEFINITIONS
------------------------------------------------- */

const NETWORK_JOB_TYPES = {

    rumours: {
        title:
            "Gather rumours",

        description:
            "Collect local reports and informant gossip",

        duration_seconds:
            60,

        intel_reward:
            1,

        supplies_reward:
            0
    },

    supplies: {
        title:
            "Collect supplies",

        description:
            "Search Brotherhood caches for medicine, tools and equipment",

        duration_seconds:
            90,

        intel_reward:
            0,

        supplies_reward:
            2
    },

    courier: {
        title:
            "Courier dispatch",

        description:
            "Carry messages between contacts and return with useful reports",

        duration_seconds:
            120,

        intel_reward:
            1,

        supplies_reward:
            1
    }
};


function getNetworkJobDetails(
    jobKey,
    userId = null
) {
    const job =
        NETWORK_JOB_TYPES[
            jobKey
        ];

    if (
        !job
    ) {
        return null;
    }

    let duration =
        job.duration_seconds;

    if (
        userId
    ) {
        const user =
            getUserGameplay(
                userId
            );

        const level =
            user
                ? Number(
                    user.pigeon_network_level
                ) ||
                    0
                : 0;

        const reduction = [0, 15, 30][
            Math.max(0, Math.min(2, level))
        ];

        duration = Math.max(
            30,
            Math.round(duration * (1 - reduction / 100))
        );
    }

    return {
        key:
            jobKey,

        ...job,

        duration_seconds:
            duration
    };
}


function networkJobUsedThisBoard(
    userId,
    jobKey
) {
    const row =
        db.prepare(`
            SELECT id

            FROM network_jobs

            WHERE user_id = ?
            AND job_key = ?
            AND started_at >= ?

            LIMIT 1
        `).get(
            userId,
            jobKey,
            getDispatchWindowStart()
        );

    return Boolean(
        row
    );
}


function rollNetworkResource(
    jobKey,
    userId
) {
    const user =
        getUserGameplay(
            userId
        );

    const cacheLevel =
        user
            ? Number(
                user.equipment_cache_level
            ) ||
                0
            : 0;


    let chance =
        0;

    let pool =
        [];


    if (
        jobKey ===
        "rumours"
    ) {
        chance =
            50;

        pool = [
            "route_map",
            "route_map",
            "forged_papers"
        ];
    }


    if (
        jobKey ===
        "supplies"
    ) {
        chance =
            100;

        pool = [
            "smoke_bomb",
            "medicine",
            "medicine",
            "throwing_knives",
            "smoke_bomb"
        ];
    }


    if (
        jobKey ===
        "courier"
    ) {
        chance =
            60;

        pool =
            Object.keys(
                RESOURCE_TYPES
            );
    }


    chance =
        Math.min(
            100,

            chance +
            cacheLevel *
            10
        );


    if (
        pool.length ===
            0 ||
        randomNumber(
            1,
            100
        ) >
            chance
    ) {
        return null;
    }


    return pool[
        randomNumber(
            0,
            pool.length -
            1
        )
    ];
}


function rollTrainingManual(
    jobKey
) {
    let chance =
        0;

    if (
        jobKey ===
        "rumours"
    ) {
        chance =
            25;
    }

    if (
        jobKey ===
        "supplies"
    ) {
        chance =
            8;
    }

    if (
        jobKey ===
        "courier"
    ) {
        chance =
            18;
    }

    return (
        randomNumber(
            1,
            100
        ) <=
        chance
    );
}


/* -------------------------------------------------
   RECRUITMENT
------------------------------------------------- */

const RECRUIT_NAMES = [
    "Alessio Rossi",
    "Bianca Moretti",
    "Carlo Ricci",
    "Dario Lombardi",
    "Elena Bianchi",
    "Fabio Romano",
    "Giulia Conti",
    "Lorenzo Marino",
    "Marco Conti",
    "Nadia Greco",
    "Paolo Gallo",
    "Sofia Marino",
    "Valentina Costa",
    "Vittorio De Luca",
    "Lucia Ferraro",
    "Matteo Rinaldi",
    "Isabella Bruno",
    "Niccolo Serra"
];

const RECRUIT_CLASSES = [
    "Scout",
    "Infiltrator",
    "Medic",
    "Sailor",
    "Heavy Hitter"
];

const RECRUIT_TRAITS = [
    "Quick learner",
    "Quiet",
    "Tough",
    "Expert climber",
    "Strong swimmer",
    "Field medic"
];

const RECRUIT_WEAKNESSES = [
    "Reckless",
    "Slow",
    "Noisy",
    "Fragile",
    "Poor climber",
    "Can't swim"
];


function hashSeed(
    text
) {
    let hash =
        2166136261;

    for (
        let index = 0;
        index < text.length;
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


function seededNumber(
    seed,
    max
) {
    let value =
        hashSeed(
            seed
        );

    value ^=
        value << 13;

    value ^=
        value >>> 17;

    value ^=
        value << 5;

    return (
        value >>>
        0
    ) %
    max;
}


function generateRecruitCandidate(
    userId,
    boardWindow,
    index
) {
    const base =
        String(
            userId
        ) +
        "-" +
        String(
            boardWindow
        ) +
        "-" +
        String(
            index
        );

    const name =
        RECRUIT_NAMES[
            seededNumber(
                base +
                "-name",

                RECRUIT_NAMES.length
            )
        ];

    const assassinClass =
        RECRUIT_CLASSES[
            seededNumber(
                base +
                "-class",

                RECRUIT_CLASSES.length
            )
        ];

    let trait =
        RECRUIT_TRAITS[
            seededNumber(
                base +
                "-trait",

                RECRUIT_TRAITS.length
            )
        ];

    let weakness =
        RECRUIT_WEAKNESSES[
            seededNumber(
                base +
                "-weakness",

                RECRUIT_WEAKNESSES.length
            )
        ];


    if (
        assassinClass ===
        "Medic"
    ) {
        trait =
            "Field medic";
    }


    if (
        assassinClass ===
            "Sailor" &&
        weakness ===
            "Can't swim"
    ) {
        weakness =
            "Slow";
    }


    return {
        candidate_index:
            index,

        board_window:
            boardWindow,

        name,

        class:
            assassinClass,

        combat:
            3 +
            seededNumber(
                base +
                "-combat",
                6
            ),

        stealth:
            3 +
            seededNumber(
                base +
                "-stealth",
                6
            ),

        agility:
            3 +
            seededNumber(
                base +
                "-agility",
                6
            ),

        trait,

        weakness
    };
}


function getRosterSummary(
    userId
) {
    const rows =
        db.prepare(`
            SELECT
                status,
                COUNT(*) AS count

            FROM assassins

            WHERE user_id = ?

            GROUP BY status
        `).all(
            userId
        );


    const summary = {
        active_members:
            0,

        max_members:
            MAX_BROTHERHOOD_MEMBERS,

        available_slots:
            0,

        at_capacity:
            false,

        casualties:
            0,

        total_recruited:
            0,

        available:
            0,

        busy:
            0,

        injured:
            0,

        missing:
            0,

        recovery_needed:
            0
    };


    rows.forEach(
        row => {

            const status =
                String(
                    row.status ||
                    "Available"
                )
                    .trim()
                    .toLowerCase();

            const count =
                Number(
                    row.count
                ) ||
                0;


            summary.total_recruited +=
                count;


            if (
                status ===
                    "dead" ||
                status ===
                    "lost"
            ) {
                summary.casualties +=
                    count;

                return;
            }


            summary.active_members +=
                count;


            if (
                status ===
                "available"
            ) {
                summary.available +=
                    count;

            } else if (
                status ===
                "injured"
            ) {
                summary.injured +=
                    count;

            } else if (
                status ===
                "missing"
            ) {
                summary.missing +=
                    count;

            } else {

                summary.busy +=
                    count;
            }
        }
    );


    summary.recovery_needed =
        summary.injured +
        summary.missing;


    summary.available_slots =
        Math.max(
            0,

            MAX_BROTHERHOOD_MEMBERS -
            summary.active_members
        );


    summary.at_capacity =
        summary.available_slots ===
        0;


    return summary;
}


function getBrotherhoodMemberCount(
    userId
) {
    return getRosterSummary(
        userId
    ).active_members;
}


function candidateAlreadyRecruited(
    userId,
    name
) {
    return Boolean(
        db.prepare(`
            SELECT id

            FROM assassins

            WHERE user_id = ?
            AND name = ?

            AND LOWER(
                TRIM(
                    COALESCE(
                        status,
                        'Available'
                    )
                )
            ) NOT IN (
                'dead',
                'lost'
            )

            LIMIT 1
        `).get(
            userId,
            name
        )
    );
}


function getRecruitBoard(
    userId
) {
    const windowId =
        getRecruitBoardWindow();

    const summary =
        getRosterSummary(
            userId
        );

    const candidates =
        [];


    for (
        let index = 0;
        index < 3;
        index++
    ) {
        const candidate =
            generateRecruitCandidate(
                userId,
                windowId,
                index
            );

        candidates.push({
            ...candidate,

            recruited:
                candidateAlreadyRecruited(
                    userId,
                    candidate.name
                )
        });
    }


    return {
        board_window:
            windowId,

        expires_at:
            getRecruitBoardExpiresAt(
                windowId
            ),

        active_members:
            summary.active_members,

        max_members:
            summary.max_members,

        available_slots:
            summary.available_slots,

        at_capacity:
            summary.at_capacity,

        candidates
    };
}


/* -------------------------------------------------
   MISSION HELPERS
------------------------------------------------- */

function getMissionDurationSeconds(
    difficulty
) {
    if (
        difficulty ===
        "Easy"
    ) {
        return 60;
    }

    if (
        difficulty ===
        "Medium"
    ) {
        return 5 * 60;
    }

    return 30 * 60;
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


function getMissionStrategy(
    mission
) {
    if (
        mission.hazard ===
        "Rooftops"
    ) {
        return {
            recommended_classes: [
                "Scout",
                mission.preferred_class
            ].filter(
                (
                    value,
                    index,
                    array
                ) =>
                    array.indexOf(
                        value
                    ) ===
                    index
            ),

            desirable_traits: [
                "Expert climber",
                "Quiet"
            ],

            important_stats: [
                "Agility",
                mission.main_skill
            ].filter(
                (
                    value,
                    index,
                    array
                ) =>
                    array.indexOf(
                        value
                    ) ===
                    index
            ),

            dangerous_weaknesses: [
                "Poor climber",
                "Slow"
            ]
        };
    }


    if (
        mission.hazard ===
        "Water"
    ) {
        return {
            recommended_classes: [
                "Sailor",
                mission.preferred_class
            ].filter(
                (
                    value,
                    index,
                    array
                ) =>
                    array.indexOf(
                        value
                    ) ===
                    index
            ),

            desirable_traits: [
                "Strong swimmer",
                "Quiet"
            ],

            important_stats: [
                "Agility",
                "Stealth"
            ],

            dangerous_weaknesses: [
                "Can't swim",
                "Slow"
            ]
        };
    }


    if (
        mission.hazard ===
        "Guards"
    ) {
        return {
            recommended_classes: [
                "Infiltrator",
                "Heavy Hitter",
                mission.preferred_class
            ].filter(
                (
                    value,
                    index,
                    array
                ) =>
                    array.indexOf(
                        value
                    ) ===
                    index
            ),

            desirable_traits: [
                "Quiet",
                "Tough"
            ],

            important_stats: [
                mission.main_skill,
                "Combat"
            ].filter(
                (
                    value,
                    index,
                    array
                ) =>
                    array.indexOf(
                        value
                    ) ===
                    index
            ),

            dangerous_weaknesses: [
                "Noisy",
                "Reckless"
            ]
        };
    }


    return {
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
}


function getMainSkillValue(
    assassin,
    mission
) {
    if (
        mission.main_skill ===
        "Combat"
    ) {
        return assassin.combat;
    }

    if (
        mission.main_skill ===
        "Stealth"
    ) {
        return assassin.stealth;
    }

    return assassin.agility;
}


function calculateTeamSuccessDetails(
    team,
    mission
) {
    let chance =
        30;


    if (
        mission.difficulty ===
        "Medium"
    ) {
        chance =
            18;
    }


    if (
        mission.difficulty ===
        "Hard"
    ) {
        chance =
            8;
    }


    const breakdown = [
        {
            label:
                mission.difficulty +
                " base difficulty",

            value:
                chance
        }
    ];


    const skillAverage =
        team.reduce(
            (
                total,
                assassin
            ) =>
                total +
                getMainSkillValue(
                    assassin,
                    mission
                ),

            0
        ) /
        team.length;


    const skillAdjustment =
        Math.round(
            (
                skillAverage -
                5
            ) *
            3
        );


    if (
        skillAdjustment !==
        0
    ) {
        chance +=
            skillAdjustment;

        breakdown.push({
            label:
                "Team " +
                mission.main_skill,

            value:
                skillAdjustment
        });
    }


    const teamBonus =
        (
            team.length -
            1
        ) *
        2;


    if (
        teamBonus >
        0
    ) {
        chance +=
            teamBonus;

        breakdown.push({
            label:
                "Additional team members",

            value:
                teamBonus
        });
    }


    const averageLevel =
        team.reduce(
            (
                total,
                assassin
            ) =>
                total +
                assassin.level,

            0
        ) /
        team.length;


    const levelBonus =
        Math.min(
            6,

            Math.max(
                0,

                Math.floor(
                    (
                        averageLevel -
                        1
                    ) /
                    2
                )
            )
        );


    if (
        levelBonus >
        0
    ) {
        chance +=
            levelBonus;

        breakdown.push({
            label:
                "Team experience",

            value:
                levelBonus
        });
    }


    if (
        team.some(
            assassin =>
                assassin.class ===
                mission.preferred_class
        )
    ) {
        chance +=
            6;

        breakdown.push({
            label:
                mission.preferred_class +
                " on team",

            value:
                6
        });
    }


    if (
        mission.hazard ===
        "Water"
    ) {
        const hasSailor =
            team.some(
                assassin =>
                    assassin.class ===
                    "Sailor"
            );

        const hasSwimmer =
            team.some(
                assassin =>
                    assassin.trait ===
                    "Strong swimmer"
            );


        if (
            hasSailor
        ) {
            chance +=
                4;

            breakdown.push({
                label:
                    "Sailor for water route",

                value:
                    4
            });
        }


        if (
            hasSwimmer
        ) {
            chance +=
                3;

            breakdown.push({
                label:
                    "Strong swimmer",

                value:
                    3
            });
        }


        team.forEach(
            assassin => {

                if (
                    assassin.weakness ===
                    "Can't swim"
                ) {
                    const penalty =
                        hasSailor ||
                        hasSwimmer
                            ? -20
                            : -35;

                    chance +=
                        penalty;

                    breakdown.push({
                        label:
                            assassin.name +
                            " can't swim",

                        value:
                            penalty
                    });
                }
            }
        );
    }


    if (
        mission.hazard ===
        "Rooftops"
    ) {
        const hasScout =
            team.some(
                assassin =>
                    assassin.class ===
                    "Scout"
            );

        const hasClimber =
            team.some(
                assassin =>
                    assassin.trait ===
                    "Expert climber"
            );


        if (
            hasScout
        ) {
            chance +=
                4;

            breakdown.push({
                label:
                    "Scout for rooftops",

                value:
                    4
            });
        }


        if (
            hasClimber
        ) {
            chance +=
                3;

            breakdown.push({
                label:
                    "Expert climber",

                value:
                    3
            });
        }


        team.forEach(
            assassin => {

                if (
                    assassin.weakness ===
                    "Poor climber"
                ) {
                    const penalty =
                        hasScout ||
                        hasClimber
                            ? -18
                            : -30;

                    chance +=
                        penalty;

                    breakdown.push({
                        label:
                            assassin.name +
                            " is a poor climber",

                        value:
                            penalty
                    });
                }


                if (
                    assassin.weakness ===
                    "Slow"
                ) {
                    chance -=
                        7;

                    breakdown.push({
                        label:
                            assassin.name +
                            " is slow",

                        value:
                            -7
                    });
                }
            }
        );
    }


    if (
        mission.hazard ===
        "Guards"
    ) {
        const hasInfiltrator =
            team.some(
                assassin =>
                    assassin.class ===
                    "Infiltrator"
            );

        const hasQuiet =
            team.some(
                assassin =>
                    assassin.trait ===
                    "Quiet"
            );

        const hasTough =
            team.some(
                assassin =>
                    assassin.trait ===
                    "Tough"
            );


        if (
            hasInfiltrator
        ) {
            chance +=
                4;

            breakdown.push({
                label:
                    "Infiltrator for guards",

                value:
                    4
            });
        }


        if (
            hasQuiet
        ) {
            chance +=
                3;

            breakdown.push({
                label:
                    "Quiet approach",

                value:
                    3
            });
        }


        if (
            hasTough
        ) {
            chance +=
                2;

            breakdown.push({
                label:
                    "Tough Assassin",

                value:
                    2
            });
        }


        team.forEach(
            assassin => {

                if (
                    assassin.weakness ===
                    "Noisy"
                ) {
                    const penalty =
                        hasQuiet ||
                        hasInfiltrator
                            ? -10
                            : -18;

                    chance +=
                        penalty;

                    breakdown.push({
                        label:
                            assassin.name +
                            " is noisy",

                        value:
                            penalty
                    });
                }


                if (
                    assassin.weakness ===
                    "Reckless"
                ) {
                    chance -=
                        7;

                    breakdown.push({
                        label:
                            assassin.name +
                            " is reckless",

                        value:
                            -7
                    });
                }
            }
        );
    }


    chance =
        Math.max(
            3,

            Math.min(
                65,
                chance
            )
        );


    return {
        chance,
        breakdown
    };
}


function getAvailableTeam(
    assassinIds,
    userId
) {
    if (
        assassinIds.length ===
        0
    ) {
        return [];
    }


    const placeholders =
        assassinIds
            .map(
                () =>
                    "?"
            )
            .join(
                ","
            );


    return db.prepare(`
        SELECT *

        FROM assassins

        WHERE user_id = ?
        AND status = 'Available'

        AND id IN (
            ${placeholders}
        )
    `).all(
        userId,
        ...assassinIds
    );
}


function missionUsedThisBoard(
    userId,
    missionId
) {
    const existing =
        db.prepare(`
            SELECT assignments.id

            FROM assignments

            WHERE assignments.mission_id = ?
            AND assignments.started_at >= ?

            AND EXISTS (
                SELECT 1

                FROM assignment_members

                JOIN assassins
                    ON assignment_members.assassin_id =
                    assassins.id

                WHERE assignment_members.assignment_id =
                    assignments.id

                AND assassins.user_id = ?
            )

            LIMIT 1
        `).get(
            missionId,
            getDispatchWindowStart(),
            userId
        );


    return Boolean(
        existing
    );
}


function completedMission(
    userId,
    title
) {
    return Boolean(
        db.prepare(`
            SELECT assignments.id

            FROM assignments

            JOIN missions
                ON assignments.mission_id =
                missions.id

            WHERE assignments.status =
                'Completed'

            AND missions.title = ?

            AND EXISTS (
                SELECT 1

                FROM assignment_members

                JOIN assassins
                    ON assignment_members.assassin_id =
                    assassins.id

                WHERE assignment_members.assignment_id =
                    assignments.id

                AND assassins.user_id = ?
            )

            LIMIT 1
        `).get(
            title,
            userId
        )
    );
}


function contactInvestigated(
    userId,
    location
) {
    if (
        !location
    ) {
        return true;
    }


    return Boolean(
        db.prepare(`
            SELECT investigations.id

            FROM investigations

            JOIN network_contacts
                ON investigations.contact_id =
                network_contacts.id

            WHERE investigations.user_id = ?
            AND network_contacts.location = ?

            LIMIT 1
        `).get(
            userId,
            location
        )
    );
}


function validateMissionAccess(
    userId,
    mission
) {
    const user =
        getUserGameplay(
            userId
        );


    const intelRequired =
        Number(
            mission.intel_required
        ) ||
        0;


    if (
        !user ||
        (
            Number(
                user.intel
            ) ||
            0
        ) <
            intelRequired
    ) {
        return {
            ok:
                false,

            error:
                "Not enough Intel for this contract"
        };
    }


    if (
        mission.required_contact &&
        !contactInvestigated(
            userId,
            mission.required_contact
        )
    ) {
        return {
            ok:
                false,

            error:
                "Required Network investigation is incomplete"
        };
    }


    const campaignIndex =
        CAMPAIGN_MISSIONS.indexOf(
            mission.title
        );


    if (
        campaignIndex >
        0
    ) {
        const previous =
            CAMPAIGN_MISSIONS[
                campaignIndex -
                1
            ];


        if (
            !completedMission(
                userId,
                previous
            )
        ) {
            return {
                ok:
                    false,

                error:
                    "Previous campaign lead has not been completed"
            };
        }
    }


    return {
        ok:
            true
    };
}


/* -------------------------------------------------
   MISSION EVENTS
------------------------------------------------- */

function shouldCreateMissionEvent(
    difficulty
) {
    let chance =
        30;


    if (
        difficulty ===
        "Medium"
    ) {
        chance =
            45;
    }


    if (
        difficulty ===
        "Hard"
    ) {
        chance =
            60;
    }


    return (
        randomNumber(
            1,
            100
        ) <=
        chance
    );
}


function getMissionEvent(
    hazard
) {
    if (
        hazard ===
        "Rooftops"
    ) {
        return {
            title:
                "Archers move onto the rooftops while guards begin sealing the streets below",

            choices: [
                {
                    value:
                        "rooftops",

                    label:
                        "Cross the rooftops quickly"
                },

                {
                    value:
                        "fight",

                    label:
                        "Break through the street patrol"
                },

                {
                    value:
                        "sneak",

                    label:
                        "Hide and wait for an opening"
                },

                {
                    value:
                        "abort",

                    label:
                        "Abort operation"
                }
            ]
        };
    }


    if (
        hazard ===
        "Water"
    ) {
        return {
            title:
                "A patrol blocks the canal crossing and the target is moving toward the opposite bank",

            choices: [
                {
                    value:
                        "swim",

                    label:
                        "Cross the canal directly"
                },

                {
                    value:
                        "boat",

                    label:
                        "Steal a nearby boat"
                },

                {
                    value:
                        "bridge",

                    label:
                        "Take the bridge and chase"
                },

                {
                    value:
                        "abort",

                    label:
                        "Abort operation"
                }
            ]
        };
    }


    if (
        hazard ===
        "Guards"
    ) {
        return {
            title:
                "A Templar patrol changes position and blocks the planned entrance",

            choices: [
                {
                    value:
                        "fight",

                    label:
                        "Fight the patrol"
                },

                {
                    value:
                        "sneak",

                    label:
                        "Sneak around them"
                },

                {
                    value:
                        "wait",

                    label:
                        "Wait for the patrol to move"
                },

                {
                    value:
                        "abort",

                    label:
                        "Abort operation"
                }
            ]
        };
    }


    return null;
}


function averageSkill(
    team,
    skill
) {
    return (
        team.reduce(
            (
                total,
                assassin
            ) =>
                total +
                assassin[
                    skill
                ],

            0
        ) /
        team.length
    );
}


function skillModifier(
    team,
    skill
) {
    const average =
        averageSkill(
            team,
            skill
        );


    if (
        average >=
        8
    ) {
        return 10;
    }


    if (
        average >=
        6
    ) {
        return 5;
    }


    if (
        average >=
        5
    ) {
        return 0;
    }


    return -10;
}


function calculateEventEffects(
    team,
    hazard,
    choice
) {
    let objectiveModifier =
        0;

    let dangerModifier =
        0;

    let timeSeconds =
        0;


    if (
        choice ===
        "fight"
    ) {
        objectiveModifier +=
            5 +
            skillModifier(
                team,
                "combat"
            );

        dangerModifier +=
            12;


        if (
            team.some(
                assassin =>
                    assassin.class ===
                    "Heavy Hitter"
            )
        ) {
            objectiveModifier +=
                6;

            dangerModifier -=
                2;
        }


        if (
            team.some(
                assassin =>
                    assassin.trait ===
                    "Tough"
            )
        ) {
            objectiveModifier +=
                3;

            dangerModifier -=
                4;
        }
    }


    if (
        choice ===
        "sneak"
    ) {
        objectiveModifier +=
            5 +
            skillModifier(
                team,
                "stealth"
            );

        dangerModifier -=
            5;

        timeSeconds +=
            2 * 60;


        if (
            team.some(
                assassin =>
                    assassin.class ===
                    "Infiltrator"
            )
        ) {
            objectiveModifier +=
                6;

            dangerModifier -=
                2;
        }


        if (
            team.some(
                assassin =>
                    assassin.weakness ===
                    "Noisy"
            )
        ) {
            objectiveModifier -=
                8;

            dangerModifier +=
                8;
        }
    }


    if (
        choice ===
        "rooftops"
    ) {
        objectiveModifier +=
            5 +
            skillModifier(
                team,
                "agility"
            );

        dangerModifier +=
            5;


        if (
            team.some(
                assassin =>
                    assassin.class ===
                    "Scout"
            )
        ) {
            objectiveModifier +=
                6;

            dangerModifier -=
                3;
        }


        if (
            team.some(
                assassin =>
                    assassin.trait ===
                    "Expert climber"
            )
        ) {
            objectiveModifier +=
                4;

            dangerModifier -=
                5;
        }


        if (
            team.some(
                assassin =>
                    assassin.weakness ===
                    "Poor climber"
            )
        ) {
            objectiveModifier -=
                10;

            dangerModifier +=
                15;
        }
    }


    if (
        choice ===
        "swim"
    ) {
        objectiveModifier +=
            8 +
            skillModifier(
                team,
                "agility"
            );

        dangerModifier +=
            8;


        if (
            team.some(
                assassin =>
                    assassin.class ===
                    "Sailor"
            )
        ) {
            objectiveModifier +=
                6;

            dangerModifier -=
                4;
        }


        if (
            team.some(
                assassin =>
                    assassin.weakness ===
                    "Can't swim"
            )
        ) {
            objectiveModifier -=
                20;

            dangerModifier +=
                22;
        }
    }


    if (
        choice ===
        "boat"
    ) {
        objectiveModifier +=
            4 +
            skillModifier(
                team,
                "stealth"
            );

        dangerModifier +=
            2;

        timeSeconds +=
            2 * 60;


        if (
            team.some(
                assassin =>
                    assassin.class ===
                    "Sailor"
            )
        ) {
            objectiveModifier +=
                8;

            dangerModifier -=
                4;
        }
    }


    if (
        choice ===
        "bridge"
    ) {
        objectiveModifier +=
            4 +
            skillModifier(
                team,
                "agility"
            );

        dangerModifier +=
            6;
    }


    if (
        choice ===
        "wait"
    ) {
        objectiveModifier +=
            2;

        dangerModifier -=
            4;

        timeSeconds +=
            2 * 60;
    }


    return {
        objectiveModifier,
        dangerModifier,
        timeSeconds
    };
}


function getEventResult(
    modifier
) {
    if (
        modifier >=
        15
    ) {
        return "Strong choice";
    }


    if (
        modifier >
        0
    ) {
        return "Good choice";
    }


    if (
        modifier ===
        0
    ) {
        return "Neutral choice";
    }


    return "Poor choice";
}


/* -------------------------------------------------
   ASSIGNMENT HELPERS
------------------------------------------------- */

function getAssignmentMembers(
    assignmentId,
    userId
) {
    return db.prepare(`
        SELECT
            assassins.*,

            assignment_members.outcome
                AS member_outcome

        FROM assignment_members

        JOIN assassins
            ON assignment_members.assassin_id =
            assassins.id

        WHERE assignment_members.assignment_id = ?
        AND assassins.user_id = ?

        ORDER BY assignment_members.id
    `).all(
        assignmentId,
        userId
    );
}


function getActiveAssignment(
    assignmentId,
    userId
) {
    return db.prepare(`
        SELECT
            assignments.*,

            missions.title,
            missions.reward,
            missions.difficulty,
            missions.main_skill,
            missions.preferred_class,
            missions.hazard

        FROM assignments

        JOIN missions
            ON assignments.mission_id =
            missions.id

        WHERE assignments.id = ?
        AND assignments.status = 'Active'

        AND EXISTS (
            SELECT 1

            FROM assignment_members

            JOIN assassins
                ON assignment_members.assassin_id =
                assassins.id

            WHERE assignment_members.assignment_id =
                assignments.id

            AND assassins.user_id = ?
        )
    `).get(
        assignmentId,
        userId
    );
}


function getFailureOutcome(
    assassin,
    mission,
    team,
    eventDanger = 0
) {
    let injured =
        20;

    let missing =
        5;

    let death =
        3;


    if (
        mission.difficulty ===
        "Medium"
    ) {
        injured =
            30;

        missing =
            15;

        death =
            8;
    }


    if (
        mission.difficulty ===
        "Hard"
    ) {
        injured =
            35;

        missing =
            25;

        death =
            15;
    }


    if (
        mission.hazard ===
            "Water" &&
        assassin.weakness ===
            "Can't swim"
    ) {
        injured +=
            10;

        missing +=
            15;

        death +=
            8;
    }


    if (
        mission.hazard ===
            "Rooftops" &&
        assassin.weakness ===
            "Poor climber"
    ) {
        injured +=
            10;

        missing +=
            15;

        death +=
            7;
    }


    if (
        mission.hazard ===
            "Guards" &&
        assassin.weakness ===
            "Noisy"
    ) {
        injured +=
            10;

        missing +=
            10;

        death +=
            5;
    }


    if (
        assassin.weakness ===
        "Fragile"
    ) {
        injured +=
            10;

        death +=
            5;
    }


    if (
        assassin.weakness ===
        "Reckless"
    ) {
        missing +=
            5;

        death +=
            3;
    }


    if (
        assassin.trait ===
        "Tough"
    ) {
        injured -=
            5;

        death -=
            3;
    }


    const hasMedic =
        team.some(
            member =>
                member.class ===
                    "Medic" ||
                member.trait ===
                    "Field medic"
        );


    if (
        hasMedic
    ) {
        injured -=
            8;

        missing -=
            4;

        death -=
            3;
    }


    injured +=
        eventDanger;

    missing +=
        Math.round(
            eventDanger /
            3
        );

    death +=
        Math.round(
            eventDanger /
            5
        );


    injured =
        Math.max(
            0,
            injured
        );

    missing =
        Math.max(
            0,
            missing
        );

    death =
        Math.max(
            0,
            death
        );


    const roll =
        randomNumber(
            1,
            100
        );


    if (
        roll <=
        death
    ) {
        return "Dead";
    }


    if (
        roll <=
        death +
        missing
    ) {
        return "Missing";
    }


    if (
        roll <=
        death +
        missing +
        injured
    ) {
        return "Injured";
    }


    return "Safe";
}


function getSuccessOutcome(
    assassin,
    mission,
    successChance,
    team,
    eventDanger = 0
) {
    let injured =
        5;

    let missing =
        0;

    let death =
        0;


    if (
        mission.difficulty ===
        "Medium"
    ) {
        injured =
            15;

        missing =
            4;

        death =
            2;
    }


    if (
        mission.difficulty ===
        "Hard"
    ) {
        injured =
            28;

        missing =
            10;

        death =
            5;
    }


    if (
        successChance <=
        20
    ) {
        injured +=
            12;

        missing +=
            6;

        death +=
            4;
    }


    if (
        successChance <=
        10
    ) {
        injured +=
            20;

        missing +=
            10;

        death +=
            8;
    }


    if (
        mission.hazard ===
            "Water" &&
        assassin.weakness ===
            "Can't swim"
    ) {
        injured +=
            12;

        missing +=
            8;

        death +=
            5;
    }


    if (
        mission.hazard ===
            "Rooftops" &&
        assassin.weakness ===
            "Poor climber"
    ) {
        injured +=
            12;

        missing +=
            8;

        death +=
            5;
    }


    if (
        mission.hazard ===
            "Guards" &&
        assassin.weakness ===
            "Noisy"
    ) {
        injured +=
            10;

        missing +=
            5;

        death +=
            3;
    }


    if (
        assassin.weakness ===
        "Fragile"
    ) {
        injured +=
            8;

        death +=
            3;
    }


    if (
        assassin.trait ===
        "Tough"
    ) {
        injured -=
            5;

        death -=
            2;
    }


    const hasMedic =
        team.some(
            member =>
                member.class ===
                    "Medic" ||
                member.trait ===
                    "Field medic"
        );


    if (
        hasMedic
    ) {
        injured -=
            5;

        missing -=
            2;

        death -=
            2;
    }


    injured +=
        eventDanger;

    missing +=
        Math.round(
            eventDanger /
            3
        );

    death +=
        Math.round(
            eventDanger /
            5
        );


    injured =
        Math.max(
            0,
            injured
        );

    missing =
        Math.max(
            0,
            missing
        );

    death =
        Math.max(
            0,
            death
        );


    const roll =
        randomNumber(
            1,
            100
        );


    if (
        roll <=
        death
    ) {
        return "Dead";
    }


    if (
        roll <=
        death +
        missing
    ) {
        return "Missing";
    }


    if (
        mission.difficulty ===
            "Hard" &&
        successChance <=
            10
    ) {
        return "Injured";
    }


    if (
        roll <=
        death +
        missing +
        injured
    ) {
        return "Injured";
    }


    return "Safe";
}


function getStoredEventEffects(
    assignment,
    team
) {
    if (
        !assignment.event_choice
    ) {
        return {
            objectiveModifier:
                0,

            dangerModifier:
                0,

            timeSeconds:
                0
        };
    }


    const event =
        getMissionEvent(
            assignment.event_key
        );


    if (
        !event
    ) {
        return {
            objectiveModifier:
                0,

            dangerModifier:
                0,

            timeSeconds:
                0
        };
    }


    const choice =
        event.choices.find(
            item =>
                item.label ===
                assignment.event_choice
        );


    if (
        !choice
    ) {
        return {
            objectiveModifier:
                0,

            dangerModifier:
                0,

            timeSeconds:
                0
        };
    }


    return calculateEventEffects(
        team,
        assignment.event_key,
        choice.value
    );
}


/* -------------------------------------------------
   RESOLVE MISSION
------------------------------------------------- */

function resolveMissionAssignment(
    assignmentId,
    userId,
    ignoreTimer = false
) {
    const assignment =
        getActiveAssignment(
            assignmentId,
            userId
        );


    if (
        !assignment
    ) {
        return {
            ok:
                false,

            error:
                "Active mission not found"
        };
    }


    if (
        assignment.event_key &&
        assignment.event_resolved !==
            1
    ) {
        return {
            ok:
                false,

            error:
                "Make the mission choice first"
        };
    }


    if (
        !ignoreTimer &&
        assignment.ends_at &&
        Date.now() <
            assignment.ends_at
    ) {
        return {
            ok:
                false,

            error:
                "Mission is still in progress"
        };
    }


    const team =
        getAssignmentMembers(
            assignment.id,
            userId
        );


    if (
        team.length ===
        0
    ) {
        return {
            ok:
                false,

            error:
                "Mission team not found"
        };
    }


    const eventEffects =
        getStoredEventEffects(
            assignment,
            team
        );


    const resourceSafety =
        getResourceSafetyBonus(
            assignment.resource_key
        );


    const danger =
        eventEffects.dangerModifier -
        resourceSafety;


    const success =
        randomNumber(
            1,
            100
        ) <=
        assignment.success_chance;


    const resolve =
        db.transaction(
            () => {

                db.prepare(`
                    UPDATE assignments

                    SET
                        status = ?,
                        outcome = ?

                    WHERE id = ?
                `).run(
                    success
                        ? "Completed"
                        : "Failed",

                    success
                        ? "Objective completed"
                        : "Objective failed",

                    assignment.id
                );


                if (
                    success
                ) {
                    db.prepare(`
                        UPDATE users

                        SET intel =
                            COALESCE(
                                intel,
                                0
                            ) + ?

                        WHERE id = ?
                    `).run(
                        getIntelReward(
                            assignment.difficulty
                        ),

                        userId
                    );
                }


                const updateMember =
                    db.prepare(`
                        UPDATE assignment_members

                        SET outcome = ?

                        WHERE assignment_id = ?
                        AND assassin_id = ?
                    `);


                const updateAssassin =
                    db.prepare(`
                        UPDATE assassins

                        SET
                            experience = ?,
                            level = ?,
                            status = ?,
                            recovery_attempts = 0

                        WHERE id = ?
                        AND user_id = ?
                    `);


                team.forEach(
                    assassin => {

                        const outcome =
                            success
                                ? getSuccessOutcome(
                                    assassin,
                                    assignment,
                                    assignment.success_chance,
                                    team,
                                    danger
                                )
                                : getFailureOutcome(
                                    assassin,
                                    assignment,
                                    team,
                                    danger
                                );


                        let status =
                            "Available";


                        if (
                            outcome ===
                            "Injured"
                        ) {
                            status =
                                "Injured";
                        }


                        if (
                            outcome ===
                            "Missing"
                        ) {
                            status =
                                "Missing";
                        }


                        if (
                            outcome ===
                            "Dead"
                        ) {
                            status =
                                "Dead";
                        }


                        let experience =
                            assassin.experience;


                        if (
                            success &&
                            outcome !==
                                "Dead"
                        ) {
                            experience +=
                                assignment.reward;
                        }


                        const level =
                            Math.min(
                                10,

                                Math.floor(
                                    experience /
                                    200
                                ) +
                                1 +
                                (
                                    assassin.training_levels ||
                                    0
                                )
                            );


                        updateMember.run(
                            outcome,
                            assignment.id,
                            assassin.id
                        );


                        updateAssassin.run(
                            experience,
                            level,
                            status,
                            assassin.id,
                            userId
                        );
                    }
                );
            }
        );


    resolve();


    return {
        ok:
            true,

        success
    };
}


function autoResolveFinishedMissions() {
    const ready =
        db.prepare(`
            SELECT DISTINCT
                assignments.id,
                assassins.user_id

            FROM assignments

            JOIN assignment_members
                ON assignment_members.assignment_id =
                assignments.id

            JOIN assassins
                ON assignment_members.assassin_id =
                assassins.id

            WHERE assignments.status =
                'Active'

            AND assignments.event_resolved =
                1

            AND assignments.ends_at
                IS NOT NULL

            AND assignments.ends_at <= ?
        `).all(
            Date.now()
        );


    ready.forEach(
        item => {

            resolveMissionAssignment(
                item.id,
                item.user_id,
                false
            );
        }
    );
}


/* -------------------------------------------------
   NETWORK RESOLUTION
------------------------------------------------- */

function resolveNetworkJob(
    jobId,
    userId,
    ignoreTimer = false
) {
    const job =
        db.prepare(`
            SELECT
                network_jobs.*,

                assassins.name
                    AS assassin_name

            FROM network_jobs

            JOIN assassins
                ON network_jobs.assassin_id =
                assassins.id

            WHERE network_jobs.id = ?
            AND network_jobs.user_id = ?
            AND assassins.user_id = ?

            AND network_jobs.status =
                'Active'
        `).get(
            jobId,
            userId,
            userId
        );


    if (
        !job
    ) {
        return {
            ok:
                false,

            error:
                "Active Network job not found"
        };
    }


    if (
        !ignoreTimer &&
        job.ends_at &&
        Date.now() <
            job.ends_at
    ) {
        return {
            ok:
                false,

            error:
                "Network job is still in progress"
        };
    }


    const resourceKey =
        rollNetworkResource(
            job.job_key,
            userId
        );


    const foundManual =
        rollTrainingManual(
            job.job_key
        );


    const complete =
        db.transaction(
            () => {

                db.prepare(`
                    UPDATE network_jobs

                    SET
                        status =
                            'Completed',

                        completed_at = ?,

                        item_reward_key = ?

                    WHERE id = ?
                    AND user_id = ?
                    AND status = 'Active'
                `).run(
                    Date.now(),
                    resourceKey,
                    job.id,
                    userId
                );


                db.prepare(`
                    UPDATE users

                    SET
                        intel =
                            COALESCE(
                                intel,
                                0
                            ) + ?,

                        supplies =
                            COALESCE(
                                supplies,
                                0
                            ) + ?,

                        training_manuals =
                            COALESCE(
                                training_manuals,
                                0
                            ) + ?

                    WHERE id = ?
                `).run(
                    job.intel_reward ||
                        0,

                    job.supplies_reward ||
                        0,

                    foundManual
                        ? 1
                        : 0,

                    userId
                );


                if (
                    resourceKey
                ) {
                    addResourceToInventory(
                        userId,
                        resourceKey,
                        1
                    );
                }


                db.prepare(`
                    UPDATE assassins

                    SET status =
                        'Available'

                    WHERE id = ?
                    AND user_id = ?
                    AND status =
                        'On network duty'
                `).run(
                    job.assassin_id,
                    userId
                );
            }
        );


    complete();


    return {
        ok:
            true,

        intel_reward:
            job.intel_reward ||
            0,

        supplies_reward:
            job.supplies_reward ||
            0,

        item_reward:
            resourceKey
                ? getResourceDetails(
                    resourceKey
                )
                : null,

        training_manual:
            foundManual
    };
}


function autoResolveFinishedNetworkJobs() {
    const jobs =
        db.prepare(`
            SELECT
                id,
                user_id

            FROM network_jobs

            WHERE status =
                'Active'

            AND ends_at
                IS NOT NULL

            AND ends_at <= ?
        `).all(
            Date.now()
        );


    jobs.forEach(
        job => {

            resolveNetworkJob(
                job.id,
                job.user_id,
                true
            );
        }
    );
}


/* -------------------------------------------------
   NETWORK CONTACTS
------------------------------------------------- */

function getInvestigationDetails(
    contact
) {
    if (
        contact.location ===
        "Florence"
    ) {
        return {
            title:
                "Rooftop patrol routes",

            cost:
                2,

            result:
                "Fewer guards patrol the eastern rooftops during the evening"
        };
    }


    if (
        contact.location ===
        "Venice"
    ) {
        return {
            title:
                "Canal movements",

            cost:
                2,

            result:
                "Smaller canals are less guarded than the main waterways"
        };
    }


    if (
        contact.location ===
        "Rome"
    ) {
        return {
            title:
                "Templar communications",

            cost:
                3,

            result:
                "Templar traffic is increasing around heavily guarded Borgia positions"
        };
    }


    return null;
}


/* -------------------------------------------------
   RECOVERY
------------------------------------------------- */

function getLastFailedMission(
    assassinId
) {
    return db.prepare(`
        SELECT
            missions.*

        FROM assignment_members

        JOIN assignments
            ON assignment_members.assignment_id =
            assignments.id

        JOIN missions
            ON assignments.mission_id =
            missions.id

        WHERE assignment_members.assassin_id = ?
        AND assignments.status = 'Failed'

        ORDER BY assignments.id DESC

        LIMIT 1
    `).get(
        assassinId
    );
}


function calculateRecoveryChance(
    target,
    helper,
    userId
) {
    const user =
        getUserGameplay(
            userId
        );


    const medicalLevel = Math.max(
        0,
        Math.min(
            2,
            Number(user && user.medical_stores_level) || 0
        )
    );

    const medicalBonus = [0, 8, 15][medicalLevel];


    if (
        target.status ===
        "Injured"
    ) {
        if (
            helper.class !==
            "Medic"
        ) {
            return 0;
        }


        let chance =
            35;


        chance +=
            (
                helper.level -
                1
            ) *
            2;


        if (
            helper.trait ===
            "Field medic"
        ) {
            chance +=
                6;
        }


        chance +=
            medicalBonus;


        return Math.max(
            10,

            Math.min(
                chance,
                80
            )
        );
    }


    if (
        target.status ===
        "Missing"
    ) {
        let chance =
            0;


        if (
            helper.class ===
            "Infiltrator"
        ) {
            chance =
                40;
        }


        if (
            helper.class ===
            "Scout"
        ) {
            chance =
                30;
        }


        if (
            helper.class ===
            "Sailor"
        ) {
            chance =
                30;
        }


        if (
            helper.class ===
            "Heavy Hitter"
        ) {
            chance =
                25;
        }


        if (
            chance ===
            0
        ) {
            return 0;
        }


        const lastMission =
            getLastFailedMission(
                target.id
            );


        if (
            lastMission &&
            lastMission.hazard ===
                "Water" &&
            helper.class ===
                "Sailor"
        ) {
            chance +=
                8;
        }


        if (
            lastMission &&
            lastMission.hazard ===
                "Rooftops" &&
            helper.class ===
                "Scout"
        ) {
            chance +=
                8;
        }


        if (
            lastMission &&
            lastMission.hazard ===
                "Guards" &&
            helper.class ===
                "Infiltrator"
        ) {
            chance +=
                8;
        }


        chance +=
            helper.level -
            1;


        chance +=
            medicalBonus;


        return Math.max(
            8,

            Math.min(
                chance,
                80
            )
        );
    }


    return 0;
}


function getRecoveryDurationSeconds(
    operationType
) {
    return operationType ===
        "Treatment"
        ? 2 * 60
        : 5 * 60;
}


function calculateHelperRisk(
    target,
    helper,
    operationType
) {
    let deathChance =
        operationType ===
            "Treatment"
            ? 3
            : 12;


    let injuryChance =
        operationType ===
            "Treatment"
            ? 10
            : 20;


    if (
        helper.trait ===
        "Field medic"
    ) {
        deathChance -=
            1;

        injuryChance -=
            2;
    }


    if (
        operationType ===
        "Rescue"
    ) {
        const lastMission =
            getLastFailedMission(
                target.id
            );


        if (
            lastMission &&
            lastMission.hazard ===
                "Water" &&
            helper.class ===
                "Sailor"
        ) {
            deathChance -=
                4;

            injuryChance -=
                5;
        }


        if (
            lastMission &&
            lastMission.hazard ===
                "Rooftops" &&
            helper.class ===
                "Scout"
        ) {
            deathChance -=
                3;

            injuryChance -=
                4;
        }


        if (
            lastMission &&
            lastMission.hazard ===
                "Guards" &&
            helper.class ===
                "Infiltrator"
        ) {
            deathChance -=
                3;

            injuryChance -=
                4;
        }
    }


    return {
        deathChance:
            Math.max(
                0,
                deathChance
            ),

        injuryChance:
            Math.max(
                0,
                injuryChance
            )
    };
}


function getActiveRecovery(
    recoveryId,
    userId
) {
    return db.prepare(`
        SELECT
            recovery_operations.*,

            target.name
                AS target_name,

            helper.name
                AS helper_name,

            helper.class
                AS helper_class

        FROM recovery_operations

        JOIN assassins
            AS target

            ON recovery_operations.target_assassin_id =
            target.id

        JOIN assassins
            AS helper

            ON recovery_operations.helper_assassin_id =
            helper.id

        WHERE recovery_operations.id = ?
        AND recovery_operations.status =
            'Active'

        AND target.user_id = ?
        AND helper.user_id = ?
    `).get(
        recoveryId,
        userId,
        userId
    );
}


function resolveRecoveryOperation(
    recoveryId,
    userId,
    ignoreTimer = false
) {
    const operation =
        getActiveRecovery(
            recoveryId,
            userId
        );


    if (
        !operation
    ) {
        return {
            ok:
                false,

            error:
                "Recovery operation not found"
        };
    }


    if (
        !ignoreTimer &&
        operation.ends_at &&
        Date.now() <
            operation.ends_at
    ) {
        return {
            ok:
                false,

            error:
                "Recovery operation is still in progress"
        };
    }


    const success =
        randomNumber(
            1,
            100
        ) <=
        operation.success_chance;


    let targetStatus;
    let operationStatus;
    let outcome;

    let targetAttempts =
        1;


    if (
        operation.operation_type ===
        "Treatment"
    ) {
        if (
            success
        ) {
            targetStatus =
                "Available";

            operationStatus =
                "Completed";

            outcome =
                "Recovered";

            targetAttempts =
                0;

        } else {

            targetStatus =
                "Dead";

            operationStatus =
                "Failed";

            outcome =
                "Died from injuries";
        }
    }


    if (
        operation.operation_type ===
        "Rescue"
    ) {
        if (
            success
        ) {
            if (
                randomNumber(
                    1,
                    100
                ) <=
                35
            ) {
                targetStatus =
                    "Injured";

                outcome =
                    "Rescued injured";

            } else {

                targetStatus =
                    "Available";

                outcome =
                    "Rescued";
            }


            operationStatus =
                "Completed";

            targetAttempts =
                0;

        } else {

            if (
                randomNumber(
                    1,
                    100
                ) <=
                55
            ) {
                targetStatus =
                    "Dead";

                outcome =
                    "Found dead";

            } else {

                targetStatus =
                    "Lost";

                outcome =
                    "Lost";
            }


            operationStatus =
                "Failed";
        }
    }


    const helperRoll =
        randomNumber(
            1,
            100
        );


    let helperStatus =
        "Available";

    let helperOutcome =
        "Returned safely";


    if (
        helperRoll <=
        operation.helper_death_chance
    ) {
        helperStatus =
            "Dead";

        helperOutcome =
            "Killed during " +
            operation.operation_type
                .toLowerCase();

    } else if (
        helperRoll <=
        operation.helper_death_chance +
        operation.helper_injury_chance
    ) {
        helperStatus =
            "Injured";

        helperOutcome =
            "Injured during " +
            operation.operation_type
                .toLowerCase();
    }


    const finish =
        db.transaction(
            () => {

                db.prepare(`
                    UPDATE recovery_operations

                    SET
                        status = ?,
                        outcome = ?,
                        helper_outcome = ?

                    WHERE id = ?
                `).run(
                    operationStatus,
                    outcome,
                    helperOutcome,
                    operation.id
                );


                db.prepare(`
                    UPDATE assassins

                    SET
                        status = ?,
                        recovery_attempts = ?

                    WHERE id = ?
                    AND user_id = ?
                `).run(
                    targetStatus,
                    targetAttempts,
                    operation.target_assassin_id,
                    userId
                );


                db.prepare(`
                    UPDATE assassins

                    SET
                        status = ?,
                        recovery_attempts = 0

                    WHERE id = ?
                    AND user_id = ?
                `).run(
                    helperStatus,
                    operation.helper_assassin_id,
                    userId
                );
            }
        );


    finish();


    return {
        ok:
            true
    };
}


function autoResolveFinishedRecoveries() {
    const rows =
        db.prepare(`
            SELECT DISTINCT
                recovery_operations.id,
                target.user_id

            FROM recovery_operations

            JOIN assassins
                AS target

                ON recovery_operations.target_assassin_id =
                target.id

            JOIN assassins
                AS helper

                ON recovery_operations.helper_assassin_id =
                helper.id

            WHERE recovery_operations.status =
                'Active'

            AND recovery_operations.ends_at
                IS NOT NULL

            AND recovery_operations.ends_at <= ?

            AND target.user_id =
                helper.user_id
        `).all(
            Date.now()
        );


    rows.forEach(
        row => {

            resolveRecoveryOperation(
                row.id,
                row.user_id,
                false
            );
        }
    );
}


/* -------------------------------------------------
   PROTECTED PAGES
------------------------------------------------- */

app.use(
    [
        "/pages/brotherhood.html",
        "/pages/missions.html",
        "/pages/network.html"
    ],

    requireLogin
);


app.use(
    express.static(
        path.join(
            __dirname,
            "../frontend"
        )
    )
);


/* -------------------------------------------------
   AUTH
------------------------------------------------- */

app.get(
    "/api/me",
    (
        req,
        res
    ) => {

        if (
            !req.session.userId
        ) {
            return res.json({
                loggedIn:
                    false
            });
        }


        res.json({
            loggedIn:
                true,

            username:
                req.session.username
        });
    }
);


app.post(
    "/register",
    (
        req,
        res
    ) => {

        const username =
            String(
                req.body.username ||
                ""
            ).trim();


        const email =
            String(
                req.body.email ||
                ""
            ).trim().toLowerCase();


        const password =
            String(
                req.body.password ||
                ""
            );


        const confirmPassword =
            String(
                req.body.confirmPassword ||
                ""
            );


        if (
            !username ||
            !email ||
            !password ||
            !confirmPassword
        ) {
            return res
                .status(400)
                .send(
                    "Please fill in all fields"
                );
        }


        if (
            username.length <
                3 ||
            username.length >
                30
        ) {
            return res
                .status(400)
                .send(
                    "Username must contain between 3 and 30 characters"
                );
        }


        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254
        ) {
            return res
                .status(400)
                .send(
                    "Please enter a valid email"
                );
        }


        if (
            password.length <
            8
        ) {
            return res
                .status(400)
                .send(
                    "Password must contain at least 8 characters"
                );
        }


        if (
            password !==
            confirmPassword
        ) {
            return res
                .status(400)
                .send(
                    "Passwords do not match"
                );
        }


        const existing =
            db.prepare(`
                SELECT id

                FROM users

                WHERE username = ? COLLATE NOCASE
                OR email = ? COLLATE NOCASE
            `).get(
                username,
                email
            );


        if (
            existing
        ) {
            return res
                .status(400)
                .send(
                    "Username or email already exists"
                );
        }


        const hash =
            bcrypt.hashSync(
                password,
                10
            );


        db.prepare(`
            INSERT INTO users
            (
                username,
                email,
                password_hash
            )

            VALUES (
                ?,
                ?,
                ?
            )
        `).run(
            username,
            email,
            hash
        );


        res.redirect(
            "/pages/login.html"
        );
    }
);


app.post(
    "/login",
    (
        req,
        res
    ) => {

        const username =
            String(
                req.body.username ||
                ""
            ).trim();


        const password =
            String(
                req.body.password ||
                ""
            );


        const user =
            db.prepare(`
                SELECT *

                FROM users

                WHERE username = ?
            `).get(
                username
            );


        if (
            !user ||
            !bcrypt.compareSync(
                password,
                user.password_hash
            )
        ) {
            return res
                .status(401)
                .send(
                    "Incorrect username or password"
                );
        }


        req.session.regenerate(
            error => {

                if (
                    error
                ) {
                    return res
                        .status(500)
                        .send(
                            "Unable to create session"
                        );
                }


                req.session.userId =
                    user.id;

                req.session.username =
                    user.username;


                res.redirect(
                    "/"
                );
            }
        );
    }
);


app.post(
    "/logout",
    requireLogin,
    (
        req,
        res
    ) => {

        req.session.destroy(
            error => {

                if (
                    error
                ) {
                    return res
                        .status(500)
                        .send(
                            "Unable to log out"
                        );
                }


                res.clearCookie(
                    "connect.sid"
                );


                res.redirect(
                    "/pages/login.html"
                );
            }
        );
    }
);


/* -------------------------------------------------
   ASSASSINS
------------------------------------------------- */

app.get(
    "/api/assassins",
    requireLogin,
    (
        req,
        res
    ) => {

        autoResolveFinishedMissions();

        autoResolveFinishedNetworkJobs();

        autoResolveFinishedRecoveries();


        const assassins =
            db.prepare(`
                SELECT *

                FROM assassins

                WHERE user_id = ?

                AND LOWER(
                    TRIM(
                        COALESCE(
                            status,
                            'Available'
                        )
                    )
                ) NOT IN (
                    'dead',
                    'lost'
                )

                ORDER BY id DESC
            `).all(
                req.session.userId
            );


        res.json(
            assassins
        );
    }
);


app.get(
    "/api/roster-summary",
    requireLogin,
    (
        req,
        res
    ) => {

        autoResolveFinishedMissions();

        autoResolveFinishedNetworkJobs();

        autoResolveFinishedRecoveries();


        res.json(
            getRosterSummary(
                req.session.userId
            )
        );
    }
);


/* -------------------------------------------------
   TRAINING MANUALS
------------------------------------------------- */

app.get(
    "/api/training-data",
    requireLogin,
    (
        req,
        res
    ) => {

        const user =
            getUserGameplay(
                req.session.userId
            );


        res.json({
            training_manuals:
                user
                    ? Number(
                        user.training_manuals
                    ) ||
                        0
                    : 0
        });
    }
);


app.post(
    "/train-assassin",
    requireLogin,
    (
        req,
        res
    ) => {

        const assassinId =
            Number.parseInt(
                req.body.assassin_id,
                10
            );


        if (
            Number.isNaN(
                assassinId
            )
        ) {
            return res
                .status(400)
                .send(
                    "Invalid Assassin"
                );
        }


        const train =
            db.transaction(
                () => {

                    const assassin =
                        db.prepare(`
                            SELECT *

                            FROM assassins

                            WHERE id = ?
                            AND user_id = ?
                            AND status = 'Available'
                        `).get(
                            assassinId,
                            req.session.userId
                        );


                    if (
                        !assassin
                    ) {
                        return {
                            ok:
                                false,

                            error:
                                "Only available Assassins can train"
                        };
                    }


                    if (
                        assassin.level >=
                        10
                    ) {
                        return {
                            ok:
                                false,

                            error:
                                "This Assassin is already at maximum level"
                        };
                    }


                    const used =
                        db.prepare(`
                            UPDATE users

                            SET training_manuals =
                                training_manuals - 1

                            WHERE id = ?
                            AND training_manuals > 0
                        `).run(
                            req.session.userId
                        );


                    if (
                        used.changes ===
                        0
                    ) {
                        return {
                            ok:
                                false,

                            error:
                                "No Training Manuals available"
                        };
                    }


                    db.prepare(`
                        UPDATE assassins

                        SET
                            training_levels =
                                COALESCE(
                                    training_levels,
                                    0
                                ) + 1,

                            level =
                                MIN(
                                    10,
                                    level + 1
                                )

                        WHERE id = ?
                        AND user_id = ?
                    `).run(
                        assassin.id,
                        req.session.userId
                    );


                    return {
                        ok:
                            true
                    };
                }
            );


        const result =
            train();


        if (
            !result.ok
        ) {
            return res
                .status(400)
                .send(
                    result.error
                );
        }


        res.redirect(
            303,
            "/pages/brotherhood.html"
        );
    }
);


app.post(
    "/debug-injure",
    requireLogin,
    (
        req,
        res
    ) => {

        const assassinId =
            Number.parseInt(
                req.body.assassin_id,
                10
            );


        const result =
            db.prepare(`
                UPDATE assassins

                SET
                    status = 'Injured',
                    recovery_attempts = 0

                WHERE id = ?
                AND user_id = ?
                AND status = 'Available'
            `).run(
                assassinId,
                req.session.userId
            );


        if (
            result.changes ===
            0
        ) {
            return res
                .status(400)
                .send(
                    "Only available Assassins can be injured"
                );
        }


        res.redirect(
            303,
            "/pages/brotherhood.html"
        );
    }
);


/* -------------------------------------------------
   RECRUITMENT
------------------------------------------------- */

app.get(
    "/api/recruit-candidates",
    requireLogin,
    (
        req,
        res
    ) => {

        res.json(
            getRecruitBoard(
                req.session.userId
            )
        );
    }
);


app.post(
    "/recruit",
    requireLogin,
    (
        req,
        res
    ) => {

        const candidateIndex =
            Number(
                req.body.candidate_index
            );


        const boardWindow =
            Number(
                req.body.board_window
            );


        if (
            !Number.isInteger(
                boardWindow
            ) ||
            boardWindow !==
                getRecruitBoardWindow()
        ) {
            return res
                .status(400)
                .send(
                    "Recruitment board has changed"
                );
        }


        if (
            !Number.isInteger(
                candidateIndex
            ) ||
            candidateIndex <
                0 ||
            candidateIndex >
                2
        ) {
            return res
                .status(400)
                .send(
                    "Recruit is no longer available"
                );
        }


        const recruit =
            generateRecruitCandidate(
                req.session.userId,
                boardWindow,
                candidateIndex
            );


        const addRecruit =
            db.transaction(
                () => {

                    if (
                        getBrotherhoodMemberCount(
                            req.session.userId
                        ) >=
                        MAX_BROTHERHOOD_MEMBERS
                    ) {
                        return "Brotherhood capacity reached";
                    }


                    if (
                        candidateAlreadyRecruited(
                            req.session.userId,
                            recruit.name
                        )
                    ) {
                        return "This recruit already joined your Brotherhood";
                    }


                    db.prepare(`
                        INSERT INTO assassins
                        (
                            name,
                            user_id,
                            class,
                            combat,
                            stealth,
                            agility,
                            trait,
                            weakness,
                            recovery_attempts,
                            training_levels
                        )

                        VALUES (
                            ?,
                            ?,
                            ?,
                            ?,
                            ?,
                            ?,
                            ?,
                            ?,
                            0,
                            0
                        )
                    `).run(
                        recruit.name,
                        req.session.userId,
                        recruit.class,
                        recruit.combat,
                        recruit.stealth,
                        recruit.agility,
                        recruit.trait,
                        recruit.weakness
                    );


                    return null;
                }
            );


        const error =
            addRecruit();


        if (
            error
        ) {
            return res
                .status(400)
                .send(
                    error
                );
        }


        res.redirect(
            303,
            "/pages/brotherhood.html"
        );
    }
);


/* -------------------------------------------------
   BUREAU UPGRADES
------------------------------------------------- */

app.get(
    "/api/bureau-upgrades",
    requireLogin,
    (
        req,
        res
    ) => {

        res.json(
            getBureauUpgradeData(
                req.session.userId
            )
        );
    }
);


app.post(
    "/api/bureau-upgrades/buy",
    requireLogin,
    (
        req,
        res
    ) => {

        const key =
            String(
                req.body.upgrade_key ||
                ""
            );


        const definition =
            BUREAU_UPGRADES[
                key
            ];


        if (
            !definition
        ) {
            return res
                .status(400)
                .json({
                    error:
                        "Invalid Bureau upgrade"
                });
        }


        const buy =
            db.transaction(
                () => {

                    const user =
                        getUserGameplay(
                            req.session.userId
                        );


                    const currentLevel =
                        Number(
                            user[
                                definition.column
                            ]
                        ) ||
                        0;


                    if (
                        currentLevel >=
                        2
                    ) {
                        return {
                            ok:
                                false,

                            error:
                                "Upgrade already at maximum level"
                        };
                    }


                    const cost =
                        getUpgradeCost(
                            currentLevel
                        );


                    if (
                        (
                            Number(
                                user.supplies
                            ) ||
                            0
                        ) <
                        cost
                    ) {
                        return {
                            ok:
                                false,

                            error:
                                "Not enough Supplies"
                        };
                    }


                    db.prepare(`
                        UPDATE users

                        SET
                            supplies =
                                supplies - ?,

                            ${definition.column} =
                                ${definition.column} + 1

                        WHERE id = ?
                    `).run(
                        cost,
                        req.session.userId
                    );


                    return {
                        ok:
                            true
                    };
                }
            );


        const result =
            buy();


        if (
            !result.ok
        ) {
            return res
                .status(400)
                .json({
                    error:
                        result.error
                });
        }


        res.json(
            getBureauUpgradeData(
                req.session.userId
            )
        );
    }
);


/* -------------------------------------------------
   NETWORK API
------------------------------------------------- */

app.get(
    "/api/network",
    requireLogin,
    (
        req,
        res
    ) => {

        autoResolveFinishedNetworkJobs();


        const user =
            getUserGameplay(
                req.session.userId
            );


        const contacts =
            db.prepare(`
                SELECT
                    network_contacts.*,

                    CASE
                        WHEN investigations.id
                            IS NULL
                        THEN 0
                        ELSE 1
                    END
                        AS investigated

                FROM network_contacts

                LEFT JOIN investigations
                    ON investigations.contact_id =
                    network_contacts.id

                    AND investigations.user_id = ?

                WHERE network_contacts.status =
                    'Active'

                ORDER BY network_contacts.id
            `).all(
                req.session.userId
            );


        const preparedContacts =
            contacts.map(
                contact => {

                    const investigation =
                        getInvestigationDetails(
                            contact
                        );


                    return {
                        ...contact,

                        investigated:
                            Boolean(
                                contact.investigated
                            ),

                        investigation:
                            investigation
                                ? {
                                    title:
                                        investigation.title,

                                    cost:
                                        investigation.cost,

                                    result:
                                        contact.investigated
                                            ? investigation.result
                                            : null
                                }
                                : null
                    };
                }
            );


        const availableAssassins =
            db.prepare(`
                SELECT *

                FROM assassins

                WHERE user_id = ?
                AND status = 'Available'

                ORDER BY name
            `).all(
                req.session.userId
            );


        const activeJobs =
            db.prepare(`
                SELECT
                    network_jobs.*,

                    assassins.name
                        AS assassin_name

                FROM network_jobs

                JOIN assassins
                    ON network_jobs.assassin_id =
                    assassins.id

                WHERE network_jobs.user_id = ?
                AND network_jobs.status = 'Active'

                ORDER BY network_jobs.id DESC
            `).all(
                req.session.userId
            );


        const jobTypes =
            Object.keys(
                NETWORK_JOB_TYPES
            )
                .filter(
                    key =>
                        !networkJobUsedThisBoard(
                            req.session.userId,
                            key
                        )
                )
                .map(
                    key =>
                        getNetworkJobDetails(
                            key,
                            req.session.userId
                        )
                );


        res.json({
            intel:
                user
                    ? Number(
                        user.intel
                    ) ||
                        0
                    : 0,

            supplies:
                user
                    ? Number(
                        user.supplies
                    ) ||
                        0
                    : 0,

            training_manuals:
                user
                    ? Number(
                        user.training_manuals
                    ) ||
                        0
                    : 0,

            contacts:
                preparedContacts,

            available_assassins:
                availableAssassins,

            active_jobs:
                activeJobs,

            job_types:
                jobTypes,

            resources:
                getResourceInventory(
                    req.session.userId
                ),

            board_expires_at:
                getDispatchWindowEnd()
        });
    }
);


app.post(
    "/api/network/investigate",
    requireLogin,
    (
        req,
        res
    ) => {

        const contactId =
            Number.parseInt(
                req.body.contact_id,
                10
            );


        const contact =
            db.prepare(`
                SELECT *

                FROM network_contacts

                WHERE id = ?
                AND status = 'Active'
            `).get(
                contactId
            );


        if (
            !contact
        ) {
            return res
                .status(404)
                .json({
                    error:
                        "Contact not found"
                });
        }


        const details =
            getInvestigationDetails(
                contact
            );


        if (
            !details
        ) {
            return res
                .status(400)
                .json({
                    error:
                        "No investigation available"
                });
        }


        const already =
            db.prepare(`
                SELECT id

                FROM investigations

                WHERE user_id = ?
                AND contact_id = ?
            `).get(
                req.session.userId,
                contactId
            );


        if (
            already
        ) {
            return res
                .status(400)
                .json({
                    error:
                        "Investigation already completed"
                });
        }


        const investigate =
            db.transaction(
                () => {

                    const spent =
                        db.prepare(`
                            UPDATE users

                            SET intel =
                                intel - ?

                            WHERE id = ?
                            AND intel >= ?
                        `).run(
                            details.cost,
                            req.session.userId,
                            details.cost
                        );


                    if (
                        spent.changes ===
                        0
                    ) {
                        return false;
                    }


                    db.prepare(`
                        INSERT INTO investigations
                        (
                            user_id,
                            contact_id,
                            completed_at
                        )

                        VALUES (
                            ?,
                            ?,
                            ?
                        )
                    `).run(
                        req.session.userId,
                        contactId,
                        Date.now()
                    );


                    return true;
                }
            );


        if (
            !investigate()
        ) {
            return res
                .status(400)
                .json({
                    error:
                        "Not enough Intel"
                });
        }


        res.json({
            message:
                "Investigation completed",

            result:
                details.result
        });
    }
);


app.post(
    "/api/network/job/start",
    requireLogin,
    (
        req,
        res
    ) => {

        const assassinId =
            Number.parseInt(
                req.body.assassin_id,
                10
            );


        const job =
            getNetworkJobDetails(
                req.body.job_key,
                req.session.userId
            );


        if (
            Number.isNaN(
                assassinId
            ) ||
            !job
        ) {
            return res
                .status(400)
                .json({
                    error:
                        "Invalid Network job"
                });
        }


        if (
            networkJobUsedThisBoard(
                req.session.userId,
                job.key
            )
        ) {
            return res
                .status(400)
                .json({
                    error:
                        "That Network assignment has already been used this board cycle"
                });
        }


        const assassin =
            db.prepare(`
                SELECT *

                FROM assassins

                WHERE id = ?
                AND user_id = ?
                AND status = 'Available'
            `).get(
                assassinId,
                req.session.userId
            );


        if (
            !assassin
        ) {
            return res
                .status(400)
                .json({
                    error:
                        "Assassin is unavailable"
                });
        }


        const startedAt =
            Date.now();


        const endsAt =
            startedAt +
            job.duration_seconds *
            1000;


        const start =
            db.transaction(
                () => {

                    const result =
                        db.prepare(`
                            INSERT INTO network_jobs
                            (
                                user_id,
                                assassin_id,
                                job_key,
                                status,
                                started_at,
                                ends_at,
                                duration_seconds,
                                intel_reward,
                                supplies_reward
                            )

                            VALUES (
                                ?,
                                ?,
                                ?,
                                'Active',
                                ?,
                                ?,
                                ?,
                                ?,
                                ?
                            )
                        `).run(
                            req.session.userId,
                            assassin.id,
                            job.key,
                            startedAt,
                            endsAt,
                            job.duration_seconds,
                            job.intel_reward,
                            job.supplies_reward
                        );


                    db.prepare(`
                        UPDATE assassins

                        SET status =
                            'On network duty'

                        WHERE id = ?
                        AND user_id = ?
                        AND status =
                            'Available'
                    `).run(
                        assassin.id,
                        req.session.userId
                    );


                    return Number(
                        result.lastInsertRowid
                    );
                }
            );


        const jobId =
            start();


        res.json({
            message:
                "Network job started",

            job_id:
                jobId
        });
    }
);


app.post(
    "/api/network/job/debug-complete",
    requireLogin,
    (
        req,
        res
    ) => {

        const result =
            resolveNetworkJob(
                Number.parseInt(
                    req.body.job_id,
                    10
                ),

                req.session.userId,

                true
            );


        if (
            !result.ok
        ) {
            return res
                .status(400)
                .json({
                    error:
                        result.error
                });
        }


        res.json({
            message:
                "Network job completed",

            ...result
        });
    }
);


/* -------------------------------------------------
   MISSIONS
------------------------------------------------- */

app.get(
    "/api/missions",
    requireLogin,
    (
        req,
        res
    ) => {

        autoResolveFinishedMissions();


        const missions =
            db.prepare(`
                SELECT *

                FROM missions

                ORDER BY id
            `).all();


        res.json(
            missions.map(
                mission => ({
                    ...mission,

                    duration_seconds:
                        getMissionDurationSeconds(
                            mission.difficulty
                        ),

                    strategy:
                        getMissionStrategy(
                            mission
                        ),

                    used_this_board:
                        missionUsedThisBoard(
                            req.session.userId,
                            mission.id
                        ),

                    board_expires_at:
                        getDispatchWindowEnd()
                })
            )
        );
    }
);


app.get(
    "/api/resources",
    requireLogin,
    (
        req,
        res
    ) => {

        res.json(
            getResourceInventory(
                req.session.userId
            )
        );
    }
);


app.get(
    "/api/team-success-chance/:missionId",
    requireLogin,
    (
        req,
        res
    ) => {

        const assassinIds =
            normalizeAssassinIds(
                String(
                    req.query.assassins ||
                    ""
                ).split(
                    ","
                )
            );


        if (
            assassinIds.length <
                1 ||
            assassinIds.length >
                3
        ) {
            return res
                .status(400)
                .json({
                    error:
                        "Choose between 1 and 3 Assassins"
                });
        }


        const team =
            getAvailableTeam(
                assassinIds,
                req.session.userId
            );


        if (
            team.length !==
            assassinIds.length
        ) {
            return res
                .status(400)
                .json({
                    error:
                        "One or more Assassins are unavailable"
                });
        }


        const mission =
            db.prepare(`
                SELECT *

                FROM missions

                WHERE id = ?
            `).get(
                req.params.missionId
            );


        if (
            !mission
        ) {
            return res
                .status(404)
                .json({
                    error:
                        "Mission not found"
                });
        }


        const details =
            calculateTeamSuccessDetails(
                team,
                mission
            );


        const resourceKey =
            String(
                req.query.resource ||
                ""
            );


        const resourceBonus =
            getMissionResourceBonus(
                resourceKey,
                mission
            );


        if (
            resourceBonus >
            0
        ) {
            details.breakdown.push({
                label:
                    getResourceDetails(
                        resourceKey
                    ).name,

                value:
                    resourceBonus
            });


            details.chance =
                Math.min(
                    75,

                    details.chance +
                    resourceBonus
                );
        }


        res.json(
            details
        );
    }
);


app.get(
    "/api/location/:id",
    requireLogin,
    async (
        req,
        res
    ) => {

        const mission =
            db.prepare(`
                SELECT *

                FROM missions

                WHERE id = ?
            `).get(
                req.params.id
            );


        if (
            !mission
        ) {
            return res
                .status(404)
                .json({
                    error:
                        "Mission not found"
                });
        }


        if (
            Number.isFinite(
                Number(
                    mission.latitude
                )
            ) &&
            Number.isFinite(
                Number(
                    mission.longitude
                )
            )
        ) {
            return res.json({
                city:
                    mission.location,

                country:
                    "Italy",

                area:
                    mission.area_name,

                latitude:
                    mission.latitude,

                longitude:
                    mission.longitude,

                intel:
                    mission.intel
            });
        }


        try {
            const url =
                "https://geocoding-api.open-meteo.com/v1/search" +
                "?name=" +
                encodeURIComponent(
                    mission.location
                ) +
                "&count=1&language=en";


            const response =
                await fetch(
                    url
                );


            const data =
                await response.json();


            const city =
                data.results &&
                data.results[0];


            if (
                !city
            ) {
                throw new Error();
            }


            res.json({
                city:
                    city.name,

                region:
                    city.admin1 ||
                    "",

                country:
                    city.country ||
                    "",

                area:
                    mission.area_name,

                latitude:
                    city.latitude,

                longitude:
                    city.longitude,

                intel:
                    mission.intel
            });

        } catch (
            error
        ) {

            res.json({
                city:
                    mission.location,

                area:
                    mission.area_name,

                latitude:
                    null,

                longitude:
                    null,

                intel:
                    mission.intel
            });
        }
    }
);


app.post(
    "/assign",
    requireLogin,
    (
        req,
        res
    ) => {

        const assassinIds =
            normalizeAssassinIds(
                req.body.assassin_ids
            );


        const missionId =
            Number.parseInt(
                req.body.mission_id,
                10
            );


        const resourceKey =
            String(
                req.body.resource_key ||
                ""
            ).trim();


        if (
            assassinIds.length <
                1 ||
            assassinIds.length >
                3
        ) {
            const message =
                "Choose between 1 and 3 Assassins";


            if (
                wantsJson(
                    req
                )
            ) {
                return res
                    .status(400)
                    .json({
                        error:
                            message
                    });
            }


            return res
                .status(400)
                .send(
                    message
                );
        }


        const mission =
            db.prepare(`
                SELECT *

                FROM missions

                WHERE id = ?
            `).get(
                missionId
            );


        if (
            !mission
        ) {
            return res
                .status(404)
                .json({
                    error:
                        "Mission not found"
                });
        }


        if (
            missionUsedThisBoard(
                req.session.userId,
                mission.id
            )
        ) {
            return res
                .status(400)
                .json({
                    error:
                        "That contract has already been dispatched this board cycle"
                });
        }


        const access =
            validateMissionAccess(
                req.session.userId,
                mission
            );


        if (
            !access.ok
        ) {
            return res
                .status(400)
                .json({
                    error:
                        access.error
                });
        }


        const team =
            getAvailableTeam(
                assassinIds,
                req.session.userId
            );


        if (
            team.length !==
            assassinIds.length
        ) {
            return res
                .status(400)
                .json({
                    error:
                        "One or more Assassins are unavailable"
                });
        }


        let resource =
            null;


        if (
            resourceKey
        ) {
            resource =
                getResourceDetails(
                    resourceKey
                );


            const owned =
                db.prepare(`
                    SELECT quantity

                    FROM user_resources

                    WHERE user_id = ?
                    AND resource_key = ?
                `).get(
                    req.session.userId,
                    resourceKey
                );


            if (
                !resource ||
                !owned ||
                owned.quantity <
                    1
            ) {
                return res
                    .status(400)
                    .json({
                        error:
                            "That mission resource is unavailable"
                    });
            }
        }


        const successDetails =
            calculateTeamSuccessDetails(
                team,
                mission
            );


        const resourceBonus =
            getMissionResourceBonus(
                resourceKey,
                mission
            );


        const successChance =
            Math.min(
                75,

                successDetails.chance +
                resourceBonus
            );


        const durationSeconds =
            getMissionDurationSeconds(
                mission.difficulty
            );


        const startedAt =
            Date.now();


        const endsAt =
            startedAt +
            durationSeconds *
            1000;


        const possibleEvent =
            getMissionEvent(
                mission.hazard
            );


        const hasEvent =
            possibleEvent &&
            shouldCreateMissionEvent(
                mission.difficulty
            );


        const eventAt =
            hasEvent
                ? startedAt +
                    Math.round(
                        durationSeconds *
                        1000 *
                        (
                            randomNumber(
                                30,
                                65
                            ) /
                            100
                        )
                    )
                : null;


        const assign =
            db.transaction(
                () => {

                    const result =
                        db.prepare(`
                            INSERT INTO assignments
                            (
                                assassin_id,
                                mission_id,
                                status,
                                success_chance,
                                event_key,
                                event_resolved,
                                event_at,
                                resource_key,
                                resource_bonus,
                                started_at,
                                ends_at,
                                duration_seconds
                            )

                            VALUES (
                                ?,
                                ?,
                                'Active',
                                ?,
                                ?,
                                ?,
                                ?,
                                ?,
                                ?,
                                ?,
                                ?,
                                ?
                            )
                        `).run(
                            assassinIds[0],
                            mission.id,
                            successChance,

                            hasEvent
                                ? mission.hazard
                                : null,

                            hasEvent
                                ? 0
                                : 1,

                            eventAt,

                            resourceKey ||
                                null,

                            resourceBonus,
                            startedAt,
                            endsAt,
                            durationSeconds
                        );


                    const assignmentId =
                        Number(
                            result.lastInsertRowid
                        );


                    const addMember =
                        db.prepare(`
                            INSERT INTO assignment_members
                            (
                                assignment_id,
                                assassin_id
                            )

                            VALUES (
                                ?,
                                ?
                            )
                        `);


                    const busy =
                        db.prepare(`
                            UPDATE assassins

                            SET status =
                                'On a mission'

                            WHERE id = ?
                            AND user_id = ?
                            AND status =
                                'Available'
                        `);


                    assassinIds.forEach(
                        assassinId => {

                            addMember.run(
                                assignmentId,
                                assassinId
                            );


                            busy.run(
                                assassinId,
                                req.session.userId
                            );
                        }
                    );


                    if (
                        resourceKey
                    ) {
                        db.prepare(`
                            UPDATE user_resources

                            SET quantity =
                                quantity - 1

                            WHERE user_id = ?
                            AND resource_key = ?
                            AND quantity > 0
                        `).run(
                            req.session.userId,
                            resourceKey
                        );
                    }


                    return assignmentId;
                }
            );


        const assignmentId =
            assign();


        if (
            wantsJson(
                req
            )
        ) {
            return res.json({
                ok:
                    true,

                assignment_id:
                    assignmentId
            });
        }


        res.redirect(
            303,
            "/pages/missions.html"
        );
    }
);


app.get(
    "/api/assignments",
    requireLogin,
    (
        req,
        res
    ) => {

        autoResolveFinishedMissions();


        const assignments =
            db.prepare(`
                SELECT
                    assignments.*,

                    missions.title,
                    missions.reward,
                    missions.difficulty

                FROM assignments

                JOIN missions
                    ON assignments.mission_id =
                    missions.id

                WHERE assignments.status =
                    'Active'

                AND EXISTS (
                    SELECT 1

                    FROM assignment_members

                    JOIN assassins
                        ON assignment_members.assassin_id =
                        assassins.id

                    WHERE assignment_members.assignment_id =
                        assignments.id

                    AND assassins.user_id = ?
                )

                ORDER BY assignments.id DESC
            `).all(
                req.session.userId
            );


        const result =
            assignments.map(
                assignment => {

                    const members =
                        getAssignmentMembers(
                            assignment.id,
                            req.session.userId
                        );


                    const eventReady =
                        Boolean(
                            assignment.event_key &&
                            assignment.event_resolved !==
                                1 &&
                            (
                                !assignment.event_at ||
                                Date.now() >=
                                    assignment.event_at
                            )
                        );


                    return {
                        ...assignment,

                        members:
                            members.map(
                                member =>
                                    member.name
                            ),

                        event:
                            eventReady
                                ? getMissionEvent(
                                    assignment.event_key
                                )
                                : null,

                        event_ready:
                            eventReady,

                        resource:
                            assignment.resource_key
                                ? getResourceDetails(
                                    assignment.resource_key
                                )
                                : null
                    };
                }
            );


        res.json(
            result
        );
    }
);


app.post(
    "/mission-choice",
    requireLogin,
    (
        req,
        res
    ) => {

        const assignment =
            getActiveAssignment(
                Number.parseInt(
                    req.body.assignment_id,
                    10
                ),

                req.session.userId
            );


        if (
            !assignment
        ) {
            return res
                .status(404)
                .json({
                    error:
                        "Active mission not found"
                });
        }


        if (
            assignment.event_resolved ===
            1
        ) {
            return res
                .status(400)
                .json({
                    error:
                        "Mission decision already made"
                });
        }


        if (
            assignment.event_at &&
            Date.now() <
                assignment.event_at
        ) {
            return res
                .status(400)
                .json({
                    error:
                        "The field event has not started yet"
                });
        }


        const event =
            getMissionEvent(
                assignment.event_key
            );


        const choice =
            event &&
            event.choices.find(
                option =>
                    option.value ===
                    req.body.choice
            );


        if (
            !choice
        ) {
            return res
                .status(400)
                .json({
                    error:
                        "Invalid mission decision"
                });
        }


        const team =
            getAssignmentMembers(
                assignment.id,
                req.session.userId
            );


        if (
            choice.value ===
            "abort"
        ) {
            const abort =
                db.transaction(
                    () => {

                        db.prepare(`
                            UPDATE assignments

                            SET
                                status = 'Failed',

                                outcome =
                                    'Aborted safely',

                                event_resolved = 1,

                                event_choice = ?,

                                event_result =
                                    'Team extracted safely',

                                event_modifier = 0,

                                ends_at = ?

                            WHERE id = ?
                        `).run(
                            choice.label,
                            Date.now(),
                            assignment.id
                        );


                        db.prepare(`
                            UPDATE assignment_members

                            SET outcome =
                                'Safe'

                            WHERE assignment_id = ?
                        `).run(
                            assignment.id
                        );


                        team.forEach(
                            assassin => {

                                db.prepare(`
                                    UPDATE assassins

                                    SET
                                        status =
                                            'Available',

                                        recovery_attempts = 0

                                    WHERE id = ?
                                    AND user_id = ?
                                `).run(
                                    assassin.id,
                                    req.session.userId
                                );
                            }
                        );
                    }
                );


            abort();


            if (
                wantsJson(
                    req
                )
            ) {
                return res.json({
                    ok:
                        true,

                    aborted:
                        true
                });
            }


            return res.redirect(
                303,
                "/pages/missions.html"
            );
        }


        const effects =
            calculateEventEffects(
                team,
                assignment.event_key,
                choice.value
            );


        const newChance =
            Math.max(
                3,

                Math.min(
                    75,

                    assignment.success_chance +
                    effects.objectiveModifier
                )
            );


        db.prepare(`
            UPDATE assignments

            SET
                success_chance = ?,

                event_resolved = 1,

                event_choice = ?,

                event_result = ?,

                event_modifier = ?,

                ends_at =
                    COALESCE(
                        ends_at,
                        ?
                    ) + ?

            WHERE id = ?
        `).run(
            newChance,
            choice.label,

            getEventResult(
                effects.objectiveModifier
            ),

            effects.objectiveModifier,

            Date.now(),

            effects.timeSeconds *
                1000,

            assignment.id
        );


        if (
            wantsJson(
                req
            )
        ) {
            return res.json({
                ok:
                    true
            });
        }


        res.redirect(
            303,
            "/pages/missions.html"
        );
    }
);


app.post(
    "/debug-complete",
    requireLogin,
    (
        req,
        res
    ) => {

        const assignmentId =
            Number.parseInt(
                req.body.assignment_id,
                10
            );


        const assignment =
            getActiveAssignment(
                assignmentId,
                req.session.userId
            );


        if (
            !assignment
        ) {
            return res
                .status(404)
                .json({
                    error:
                        "Active mission not found"
                });
        }


        if (
            assignment.event_key &&
            assignment.event_resolved !==
                1
        ) {
            db.prepare(`
                UPDATE assignments

                SET event_at = ?

                WHERE id = ?
            `).run(
                Date.now(),
                assignment.id
            );


            if (
                wantsJson(
                    req
                )
            ) {
                return res.json({
                    ok:
                        true,

                    event_required:
                        true
                });
            }


            return res.redirect(
                303,
                "/pages/missions.html"
            );
        }


        const result =
            resolveMissionAssignment(
                assignment.id,
                req.session.userId,
                true
            );


        if (
            !result.ok
        ) {
            return res
                .status(400)
                .json({
                    error:
                        result.error
                });
        }


        if (
            wantsJson(
                req
            )
        ) {
            return res.json(
                result
            );
        }


        res.redirect(
            303,
            "/pages/missions.html"
        );
    }
);


/* -------------------------------------------------
   MISSION HISTORY
------------------------------------------------- */

app.get(
    "/api/history",
    requireLogin,
    (
        req,
        res
    ) => {

        autoResolveFinishedMissions();


        const rows =
            db.prepare(`
                SELECT
                    assignments.id,
                    assignments.status,
                    assignments.success_chance,
                    assignments.outcome,
                    assignments.event_choice,
                    assignments.event_result,
                    assignments.event_modifier,
                    assignments.duration_seconds,
                    assignments.ends_at,

                    missions.title,
                    missions.reward,
                    missions.difficulty

                FROM assignments

                JOIN missions
                    ON assignments.mission_id =
                    missions.id

                WHERE assignments.status IN (
                    'Completed',
                    'Failed'
                )

                AND EXISTS (
                    SELECT 1

                    FROM assignment_members

                    JOIN assassins
                        ON assignment_members.assassin_id =
                        assassins.id

                    WHERE assignment_members.assignment_id =
                        assignments.id

                    AND assassins.user_id = ?
                )

                ORDER BY assignments.id DESC
            `).all(
                req.session.userId
            );


        res.json(
            rows.map(
                row => {

                    const members =
                        getAssignmentMembers(
                            row.id,
                            req.session.userId
                        );


                    return {
                        ...row,

                        members:
                            members.map(
                                member => ({
                                    name:
                                        member.name,

                                    outcome:
                                        member.member_outcome ||
                                        "Safe"
                                })
                            )
                    };
                }
            )
        );
    }
);


/* -------------------------------------------------
   RECOVERY API
------------------------------------------------- */

app.get(
    "/api/recovery-data",
    requireLogin,
    (
        req,
        res
    ) => {

        autoResolveFinishedRecoveries();


        const targets =
            db.prepare(`
                SELECT *

                FROM assassins

                WHERE user_id = ?

                AND status IN (
                    'Injured',
                    'Missing'
                )

                AND recovery_attempts = 0

                ORDER BY name
            `).all(
                req.session.userId
            );


        const helpers =
            db.prepare(`
                SELECT *

                FROM assassins

                WHERE user_id = ?
                AND status = 'Available'

                ORDER BY name
            `).all(
                req.session.userId
            );


        const resultTargets =
            targets.map(
                target => {

                    const mission =
                        getLastFailedMission(
                            target.id
                        );


                    return {
                        ...target,

                        last_location:
                            mission
                                ? mission.location
                                : null
                    };
                }
            );


        res.json({
            targets:
                resultTargets,

            helpers
        });
    }
);


app.get(
    "/api/recovery-chance/:targetId/:helperId",
    requireLogin,
    (
        req,
        res
    ) => {

        const target =
            db.prepare(`
                SELECT *

                FROM assassins

                WHERE id = ?
                AND user_id = ?

                AND status IN (
                    'Injured',
                    'Missing'
                )

                AND recovery_attempts = 0
            `).get(
                req.params.targetId,
                req.session.userId
            );


        const helper =
            db.prepare(`
                SELECT *

                FROM assassins

                WHERE id = ?
                AND user_id = ?
                AND status = 'Available'
            `).get(
                req.params.helperId,
                req.session.userId
            );


        if (
            !target ||
            !helper
        ) {
            return res
                .status(404)
                .json({
                    error:
                        "Recovery option unavailable"
                });
        }


        const operationType =
            target.status ===
                "Injured"
                ? "Treatment"
                : "Rescue";


        const chance =
            calculateRecoveryChance(
                target,
                helper,
                req.session.userId
            );


        if (
            chance ===
            0
        ) {
            return res
                .status(400)
                .json({
                    error:
                        "This Assassin cannot perform this recovery"
                });
        }


        const risk =
            calculateHelperRisk(
                target,
                helper,
                operationType
            );


        res.json({
            chance,

            duration_seconds:
                getRecoveryDurationSeconds(
                    operationType
                ),

            helper_death_chance:
                risk.deathChance,

            helper_injury_chance:
                risk.injuryChance
        });
    }
);


app.post(
    "/start-recovery",
    requireLogin,
    (
        req,
        res
    ) => {

        const target =
            db.prepare(`
                SELECT *

                FROM assassins

                WHERE id = ?
                AND user_id = ?

                AND status IN (
                    'Injured',
                    'Missing'
                )

                AND recovery_attempts = 0
            `).get(
                req.body.target_id,
                req.session.userId
            );


        const helper =
            db.prepare(`
                SELECT *

                FROM assassins

                WHERE id = ?
                AND user_id = ?
                AND status = 'Available'
            `).get(
                req.body.helper_id,
                req.session.userId
            );


        if (
            !target ||
            !helper
        ) {
            return res
                .status(400)
                .json({
                    error:
                        "Recovery operation is unavailable"
                });
        }


        const operationType =
            target.status ===
                "Injured"
                ? "Treatment"
                : "Rescue";


        const chance =
            calculateRecoveryChance(
                target,
                helper,
                req.session.userId
            );


        if (
            chance ===
            0
        ) {
            return res
                .status(400)
                .json({
                    error:
                        "This Assassin cannot perform this recovery"
                });
        }


        const duration =
            getRecoveryDurationSeconds(
                operationType
            );


        const risk =
            calculateHelperRisk(
                target,
                helper,
                operationType
            );


        const startedAt =
            Date.now();


        const endsAt =
            startedAt +
            duration *
            1000;


        const start =
            db.transaction(
                () => {

                    db.prepare(`
                        INSERT INTO recovery_operations
                        (
                            target_assassin_id,
                            helper_assassin_id,
                            operation_type,
                            status,
                            success_chance,
                            attempt_number,
                            helper_death_chance,
                            helper_injury_chance,
                            started_at,
                            ends_at,
                            duration_seconds
                        )

                        VALUES (
                            ?,
                            ?,
                            ?,
                            'Active',
                            ?,
                            1,
                            ?,
                            ?,
                            ?,
                            ?,
                            ?
                        )
                    `).run(
                        target.id,
                        helper.id,
                        operationType,
                        chance,
                        risk.deathChance,
                        risk.injuryChance,
                        startedAt,
                        endsAt,
                        duration
                    );


                    db.prepare(`
                        UPDATE assassins

                        SET
                            status = ?,
                            recovery_attempts = 1

                        WHERE id = ?
                        AND user_id = ?
                    `).run(
                        operationType ===
                            "Treatment"
                            ? "Being treated"
                            : "Rescue in progress",

                        target.id,
                        req.session.userId
                    );


                    db.prepare(`
                        UPDATE assassins

                        SET status = ?

                        WHERE id = ?
                        AND user_id = ?
                    `).run(
                        operationType ===
                            "Treatment"
                            ? "Treating"
                            : "On a rescue",

                        helper.id,
                        req.session.userId
                    );
                }
            );


        start();


        if (
            wantsJson(
                req
            )
        ) {
            return res.json({
                ok:
                    true
            });
        }


        res.redirect(
            303,
            "/pages/missions.html"
        );
    }
);


app.get(
    "/api/recoveries",
    requireLogin,
    (
        req,
        res
    ) => {

        autoResolveFinishedRecoveries();


        const operations =
            db.prepare(`
                SELECT
                    recovery_operations.id,
                    recovery_operations.operation_type,
                    recovery_operations.success_chance,
                    recovery_operations.helper_death_chance,
                    recovery_operations.helper_injury_chance,
                    recovery_operations.started_at,
                    recovery_operations.ends_at,
                    recovery_operations.duration_seconds,

                    target.name
                        AS target_name,

                    helper.name
                        AS helper_name,

                    helper.class
                        AS helper_class

                FROM recovery_operations

                JOIN assassins
                    AS target

                    ON recovery_operations.target_assassin_id =
                    target.id

                JOIN assassins
                    AS helper

                    ON recovery_operations.helper_assassin_id =
                    helper.id

                WHERE recovery_operations.status =
                    'Active'

                AND target.user_id = ?
                AND helper.user_id = ?

                ORDER BY recovery_operations.id DESC
            `).all(
                req.session.userId,
                req.session.userId
            );


        res.json(
            operations
        );
    }
);


app.post(
    "/debug-recovery",
    requireLogin,
    (
        req,
        res
    ) => {

        const result =
            resolveRecoveryOperation(
                Number.parseInt(
                    req.body.recovery_id,
                    10
                ),

                req.session.userId,

                true
            );


        if (
            !result.ok
        ) {
            return res
                .status(400)
                .json({
                    error:
                        result.error
                });
        }


        if (
            wantsJson(
                req
            )
        ) {
            return res.json({
                ok:
                    true
            });
        }


        res.redirect(
            303,
            "/pages/missions.html"
        );
    }
);


app.get(
    "/api/recovery-history",
    requireLogin,
    (
        req,
        res
    ) => {

        autoResolveFinishedRecoveries();


        const rows =
            db.prepare(`
                SELECT
                    recovery_operations.id,
                    recovery_operations.operation_type,
                    recovery_operations.status,
                    recovery_operations.success_chance,
                    recovery_operations.outcome,
                    recovery_operations.helper_outcome,
                    recovery_operations.helper_death_chance,
                    recovery_operations.helper_injury_chance,
                    recovery_operations.duration_seconds,
                    recovery_operations.ends_at,

                    target.name
                        AS target_name,

                    helper.name
                        AS helper_name

                FROM recovery_operations

                JOIN assassins
                    AS target

                    ON recovery_operations.target_assassin_id =
                    target.id

                JOIN assassins
                    AS helper

                    ON recovery_operations.helper_assassin_id =
                    helper.id

                WHERE recovery_operations.status IN (
                    'Completed',
                    'Failed'
                )

                AND target.user_id = ?
                AND helper.user_id = ?

                ORDER BY recovery_operations.id DESC
            `).all(
                req.session.userId,
                req.session.userId
            );


        res.json(
            rows
        );
    }
);


/* -------------------------------------------------
   START SERVER
------------------------------------------------- */

app.listen(
    PORT,
    () => {

        console.log(
            "AC: Brotherhood Manager running on http://localhost:" +
            PORT
        );
    }
);