const Database =
    require(
        "better-sqlite3"
    );

const db =
    new Database(
        "brotherhood.db"
    );

db.pragma(
    "foreign_keys = ON"
);


/*
    TABLES
*/

db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        intel INTEGER DEFAULT 0,
        supplies INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS assassins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        level INTEGER DEFAULT 1,
        experience INTEGER DEFAULT 0,
        status TEXT DEFAULT 'Available',
        user_id INTEGER REFERENCES users(id),
        class TEXT DEFAULT 'Scout',
        combat INTEGER DEFAULT 5,
        stealth INTEGER DEFAULT 5,
        agility INTEGER DEFAULT 5,
        trait TEXT DEFAULT 'Quick learner',
        weakness TEXT DEFAULT 'Reckless',
        recovery_attempts INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS missions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        location TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        reward INTEGER NOT NULL,
        main_skill TEXT DEFAULT 'Agility',
        preferred_class TEXT DEFAULT 'Scout',
        hazard TEXT DEFAULT 'None',
        area_name TEXT DEFAULT '',
        latitude REAL,
        longitude REAL,
        intel TEXT DEFAULT '',
        contract_type TEXT DEFAULT 'Contract',
        intel_required INTEGER DEFAULT 0,
        required_contact TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS assignments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        assassin_id INTEGER NOT NULL REFERENCES assassins(id),
        mission_id INTEGER NOT NULL REFERENCES missions(id),
        status TEXT DEFAULT 'Active',
        success_chance INTEGER DEFAULT 50,
        outcome TEXT,
        event_key TEXT,
        event_resolved INTEGER DEFAULT 0,
        event_choice TEXT,
        event_result TEXT,
        event_modifier INTEGER DEFAULT 0,
        started_at INTEGER,
        ends_at INTEGER,
        duration_seconds INTEGER
    );

    CREATE TABLE IF NOT EXISTS assignment_members (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        assignment_id INTEGER NOT NULL REFERENCES assignments(id),
        assassin_id INTEGER NOT NULL REFERENCES assassins(id),
        outcome TEXT,
        UNIQUE(
            assignment_id,
            assassin_id
        )
    );

    CREATE TABLE IF NOT EXISTS recovery_operations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        target_assassin_id INTEGER NOT NULL REFERENCES assassins(id),
        helper_assassin_id INTEGER NOT NULL REFERENCES assassins(id),
        operation_type TEXT NOT NULL,
        status TEXT DEFAULT 'Active',
        success_chance INTEGER NOT NULL,
        outcome TEXT,
        helper_outcome TEXT,
        attempt_number INTEGER DEFAULT 1,
        helper_death_chance INTEGER DEFAULT 0,
        helper_injury_chance INTEGER DEFAULT 0,
        started_at INTEGER,
        ends_at INTEGER,
        duration_seconds INTEGER
    );

    CREATE TABLE IF NOT EXISTS network_contacts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        location TEXT NOT NULL,
        specialty TEXT NOT NULL,
        description TEXT NOT NULL,
        status TEXT DEFAULT 'Active'
    );

    CREATE TABLE IF NOT EXISTS investigations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id),
        contact_id INTEGER NOT NULL REFERENCES network_contacts(id),
        completed_at INTEGER,
        UNIQUE(
            user_id,
            contact_id
        )
    );

    CREATE TABLE IF NOT EXISTS network_jobs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id),
        assassin_id INTEGER NOT NULL REFERENCES assassins(id),
        job_key TEXT NOT NULL,
        status TEXT DEFAULT 'Active',
        started_at INTEGER,
        ends_at INTEGER,
        duration_seconds INTEGER,
        intel_reward INTEGER DEFAULT 0,
        supplies_reward INTEGER DEFAULT 0,
        completed_at INTEGER
    );
`);


/*
    COLUMN HELPER
*/

function getColumnNames(
    table
) {
    return db
        .prepare(
            "PRAGMA table_info(" +
            table +
            ")"
        )
        .all()
        .map(
            column =>
                column.name
        );
}


/*
    USER MIGRATIONS
*/

const userColumnNames =
    getColumnNames(
        "users"
    );


if (
    !userColumnNames.includes(
        "intel"
    )
) {
    db.exec(`
        ALTER TABLE users
        ADD COLUMN intel
        INTEGER DEFAULT 0
    `);
}


if (
    !userColumnNames.includes(
        "supplies"
    )
) {
    db.exec(`
        ALTER TABLE users
        ADD COLUMN supplies
        INTEGER DEFAULT 0
    `);
}


db.prepare(`
    UPDATE users

    SET intel = 0

    WHERE intel IS NULL
`).run();


db.prepare(`
    UPDATE users

    SET supplies = 0

    WHERE supplies IS NULL
`).run();


/*
    ASSASSIN MIGRATIONS
*/

const assassinColumnNames =
    getColumnNames(
        "assassins"
    );


if (
    !assassinColumnNames.includes(
        "user_id"
    )
) {
    db.exec(`
        ALTER TABLE assassins
        ADD COLUMN user_id
        INTEGER REFERENCES users(id)
    `);
}


if (
    !assassinColumnNames.includes(
        "class"
    )
) {
    db.exec(`
        ALTER TABLE assassins
        ADD COLUMN class
        TEXT DEFAULT 'Scout'
    `);
}


if (
    !assassinColumnNames.includes(
        "combat"
    )
) {
    db.exec(`
        ALTER TABLE assassins
        ADD COLUMN combat
        INTEGER DEFAULT 5
    `);
}


if (
    !assassinColumnNames.includes(
        "stealth"
    )
) {
    db.exec(`
        ALTER TABLE assassins
        ADD COLUMN stealth
        INTEGER DEFAULT 5
    `);
}


if (
    !assassinColumnNames.includes(
        "agility"
    )
) {
    db.exec(`
        ALTER TABLE assassins
        ADD COLUMN agility
        INTEGER DEFAULT 5
    `);
}


if (
    !assassinColumnNames.includes(
        "trait"
    )
) {
    db.exec(`
        ALTER TABLE assassins
        ADD COLUMN trait
        TEXT DEFAULT 'Quick learner'
    `);
}


if (
    !assassinColumnNames.includes(
        "weakness"
    )
) {
    db.exec(`
        ALTER TABLE assassins
        ADD COLUMN weakness
        TEXT DEFAULT 'Reckless'
    `);
}


if (
    !assassinColumnNames.includes(
        "recovery_attempts"
    )
) {
    db.exec(`
        ALTER TABLE assassins
        ADD COLUMN recovery_attempts
        INTEGER DEFAULT 0
    `);
}


db.prepare(`
    UPDATE assassins

    SET recovery_attempts = 0

    WHERE recovery_attempts IS NULL
`).run();


/*
    MISSION MIGRATIONS
*/

const missionColumnNames =
    getColumnNames(
        "missions"
    );


if (
    !missionColumnNames.includes(
        "main_skill"
    )
) {
    db.exec(`
        ALTER TABLE missions
        ADD COLUMN main_skill
        TEXT DEFAULT 'Agility'
    `);
}


if (
    !missionColumnNames.includes(
        "preferred_class"
    )
) {
    db.exec(`
        ALTER TABLE missions
        ADD COLUMN preferred_class
        TEXT DEFAULT 'Scout'
    `);
}


if (
    !missionColumnNames.includes(
        "hazard"
    )
) {
    db.exec(`
        ALTER TABLE missions
        ADD COLUMN hazard
        TEXT DEFAULT 'None'
    `);
}


if (
    !missionColumnNames.includes(
        "area_name"
    )
) {
    db.exec(`
        ALTER TABLE missions
        ADD COLUMN area_name
        TEXT DEFAULT ''
    `);
}


if (
    !missionColumnNames.includes(
        "latitude"
    )
) {
    db.exec(`
        ALTER TABLE missions
        ADD COLUMN latitude REAL
    `);
}


if (
    !missionColumnNames.includes(
        "longitude"
    )
) {
    db.exec(`
        ALTER TABLE missions
        ADD COLUMN longitude REAL
    `);
}


if (
    !missionColumnNames.includes(
        "intel"
    )
) {
    db.exec(`
        ALTER TABLE missions
        ADD COLUMN intel
        TEXT DEFAULT ''
    `);
}


if (
    !missionColumnNames.includes(
        "contract_type"
    )
) {
    db.exec(`
        ALTER TABLE missions
        ADD COLUMN contract_type
        TEXT DEFAULT 'Contract'
    `);
}


if (
    !missionColumnNames.includes(
        "intel_required"
    )
) {
    db.exec(`
        ALTER TABLE missions
        ADD COLUMN intel_required
        INTEGER DEFAULT 0
    `);
}


if (
    !missionColumnNames.includes(
        "required_contact"
    )
) {
    db.exec(`
        ALTER TABLE missions
        ADD COLUMN required_contact
        TEXT DEFAULT ''
    `);
}


/*
    ASSIGNMENT MIGRATIONS
*/

const assignmentColumnNames =
    getColumnNames(
        "assignments"
    );


if (
    !assignmentColumnNames.includes(
        "success_chance"
    )
) {
    db.exec(`
        ALTER TABLE assignments
        ADD COLUMN success_chance
        INTEGER DEFAULT 50
    `);
}


if (
    !assignmentColumnNames.includes(
        "outcome"
    )
) {
    db.exec(`
        ALTER TABLE assignments
        ADD COLUMN outcome TEXT
    `);
}


if (
    !assignmentColumnNames.includes(
        "event_key"
    )
) {
    db.exec(`
        ALTER TABLE assignments
        ADD COLUMN event_key TEXT
    `);
}


if (
    !assignmentColumnNames.includes(
        "event_resolved"
    )
) {
    db.exec(`
        ALTER TABLE assignments
        ADD COLUMN event_resolved
        INTEGER DEFAULT 0
    `);
}


if (
    !assignmentColumnNames.includes(
        "event_choice"
    )
) {
    db.exec(`
        ALTER TABLE assignments
        ADD COLUMN event_choice TEXT
    `);
}


if (
    !assignmentColumnNames.includes(
        "event_result"
    )
) {
    db.exec(`
        ALTER TABLE assignments
        ADD COLUMN event_result TEXT
    `);
}


if (
    !assignmentColumnNames.includes(
        "event_modifier"
    )
) {
    db.exec(`
        ALTER TABLE assignments
        ADD COLUMN event_modifier
        INTEGER DEFAULT 0
    `);
}


if (
    !assignmentColumnNames.includes(
        "started_at"
    )
) {
    db.exec(`
        ALTER TABLE assignments
        ADD COLUMN started_at INTEGER
    `);
}


if (
    !assignmentColumnNames.includes(
        "ends_at"
    )
) {
    db.exec(`
        ALTER TABLE assignments
        ADD COLUMN ends_at INTEGER
    `);
}


if (
    !assignmentColumnNames.includes(
        "duration_seconds"
    )
) {
    db.exec(`
        ALTER TABLE assignments
        ADD COLUMN duration_seconds INTEGER
    `);
}


db.prepare(`
    UPDATE assignments

    SET
        started_at =
            COALESCE(
                started_at,
                CAST(
                    strftime(
                        '%s',
                        'now'
                    )
                    AS INTEGER
                ) * 1000
            ),

        ends_at =
            COALESCE(
                ends_at,
                CAST(
                    strftime(
                        '%s',
                        'now'
                    )
                    AS INTEGER
                ) * 1000
            ),

        duration_seconds =
            COALESCE(
                duration_seconds,
                0
            )

    WHERE status =
        'Active'
`).run();


db.prepare(`
    UPDATE assignments

    SET event_resolved = 1

    WHERE event_key IS NULL
`).run();


/*
    ASSIGNMENT MEMBER MIGRATIONS
*/

const memberColumnNames =
    getColumnNames(
        "assignment_members"
    );


if (
    !memberColumnNames.includes(
        "outcome"
    )
) {
    db.exec(`
        ALTER TABLE assignment_members
        ADD COLUMN outcome TEXT
    `);
}


/*
    RECOVERY MIGRATIONS
*/

const recoveryColumnNames =
    getColumnNames(
        "recovery_operations"
    );


if (
    !recoveryColumnNames.includes(
        "helper_outcome"
    )
) {
    db.exec(`
        ALTER TABLE recovery_operations
        ADD COLUMN helper_outcome TEXT
    `);
}


if (
    !recoveryColumnNames.includes(
        "attempt_number"
    )
) {
    db.exec(`
        ALTER TABLE recovery_operations
        ADD COLUMN attempt_number
        INTEGER DEFAULT 1
    `);
}


if (
    !recoveryColumnNames.includes(
        "helper_death_chance"
    )
) {
    db.exec(`
        ALTER TABLE recovery_operations
        ADD COLUMN helper_death_chance
        INTEGER DEFAULT 0
    `);
}


if (
    !recoveryColumnNames.includes(
        "helper_injury_chance"
    )
) {
    db.exec(`
        ALTER TABLE recovery_operations
        ADD COLUMN helper_injury_chance
        INTEGER DEFAULT 0
    `);
}


if (
    !recoveryColumnNames.includes(
        "started_at"
    )
) {
    db.exec(`
        ALTER TABLE recovery_operations
        ADD COLUMN started_at INTEGER
    `);
}


if (
    !recoveryColumnNames.includes(
        "ends_at"
    )
) {
    db.exec(`
        ALTER TABLE recovery_operations
        ADD COLUMN ends_at INTEGER
    `);
}


if (
    !recoveryColumnNames.includes(
        "duration_seconds"
    )
) {
    db.exec(`
        ALTER TABLE recovery_operations
        ADD COLUMN duration_seconds INTEGER
    `);
}


db.prepare(`
    UPDATE recovery_operations

    SET
        started_at =
            COALESCE(
                started_at,
                CAST(
                    strftime(
                        '%s',
                        'now'
                    )
                    AS INTEGER
                ) * 1000
            ),

        ends_at =
            COALESCE(
                ends_at,
                CAST(
                    strftime(
                        '%s',
                        'now'
                    )
                    AS INTEGER
                ) * 1000
            ),

        duration_seconds =
            COALESCE(
                duration_seconds,
                0
            ),

        attempt_number =
            COALESCE(
                attempt_number,
                1
            ),

        helper_death_chance =
            COALESCE(
                helper_death_chance,
                0
            ),

        helper_injury_chance =
            COALESCE(
                helper_injury_chance,
                0
            )

    WHERE status =
        'Active'
`).run();


/*
    MISSION CATALOGUE

    7 Easy
    7 Medium
    7 Hard
*/

const missionCatalogue = [

    /*
        EASY
    */

    {
        title:
            "Deliver a secret letter",

        location:
            "Florence",

        difficulty:
            "Easy",

        reward:
            25,

        main_skill:
            "Agility",

        preferred_class:
            "Scout",

        hazard:
            "Rooftops",

        area_name:
            "Palazzo Vecchio rooftops",

        latitude:
            43.7693,

        longitude:
            11.2560,

        intel:
            "A Brotherhood courier needs a fast route over the roofs before patrols close the streets below",

        contract_type:
            "Courier",

        intel_required:
            0,

        required_contact:
            ""
    },

    {
        title:
            "Scout a Borgia patrol",

        location:
            "Rome",

        difficulty:
            "Easy",

        reward:
            25,

        main_skill:
            "Stealth",

        preferred_class:
            "Scout",

        hazard:
            "Rooftops",

        area_name:
            "Trastevere rooftops",

        latitude:
            41.8897,

        longitude:
            12.4708,

        intel:
            "Observe a Borgia patrol from above and return with their route before they notice the Brotherhood presence",

        contract_type:
            "Reconnaissance",

        intel_required:
            0,

        required_contact:
            ""
    },

    {
        title:
            "Carry medicine to a safehouse",

        location:
            "Venice",

        difficulty:
            "Easy",

        reward:
            25,

        main_skill:
            "Agility",

        preferred_class:
            "Sailor",

        hazard:
            "Water",

        area_name:
            "Dorsoduro canals",

        latitude:
            45.4314,

        longitude:
            12.3267,

        intel:
            "Medicine must reach a hidden safehouse while guards inspect the main bridges",

        contract_type:
            "Courier",

        intel_required:
            0,

        required_contact:
            ""
    },

    {
        title:
            "Watch a Templar meeting",

        location:
            "Milan",

        difficulty:
            "Easy",

        reward:
            25,

        main_skill:
            "Stealth",

        preferred_class:
            "Infiltrator",

        hazard:
            "Guards",

        area_name:
            "Brera district",

        latitude:
            45.4720,

        longitude:
            9.1886,

        intel:
            "A small Templar group is meeting inside a guarded residence. Identify who attends without starting a fight",

        contract_type:
            "Surveillance",

        intel_required:
            1,

        required_contact:
            ""
    },

    {
        title:
            "Recover stolen pigeon messages",

        location:
            "Bologna",

        difficulty:
            "Easy",

        reward:
            25,

        main_skill:
            "Agility",

        preferred_class:
            "Scout",

        hazard:
            "Rooftops",

        area_name:
            "Piazza Maggiore rooftops",

        latitude:
            44.4939,

        longitude:
            11.3428,

        intel:
            "A thief intercepted Brotherhood messages near a pigeon coop and escaped across the rooftops",

        contract_type:
            "Recovery",

        intel_required:
            1,

        required_contact:
            ""
    },

    {
        title:
            "Tail a suspicious banker",

        location:
            "Florence",

        difficulty:
            "Easy",

        reward:
            25,

        main_skill:
            "Stealth",

        preferred_class:
            "Infiltrator",

        hazard:
            "Guards",

        area_name:
            "Santa Maria Novella",

        latitude:
            43.7747,

        longitude:
            11.2494,

        intel:
            "A banker suspected of moving Templar money leaves the market each evening under light protection",

        contract_type:
            "Surveillance",

        intel_required:
            1,

        required_contact:
            ""
    },

    {
        title:
            "Intercept a Borgia dead drop",

        location:
            "Rome",

        difficulty:
            "Easy",

        reward:
            25,

        main_skill:
            "Stealth",

        preferred_class:
            "Scout",

        hazard:
            "Guards",

        area_name:
            "Campo de' Fiori",

        latitude:
            41.8957,

        longitude:
            12.4722,

        intel:
            "A low-ranking Borgia courier has been seen leaving messages beneath a market stall after sunset. Recover the message without exposing the Brotherhood",

        contract_type:
            "Interception",

        intel_required:
            1,

        required_contact:
            ""
    },


    /*
        MEDIUM
    */

    {
        title:
            "Protect a travelling merchant",

        location:
            "Venice",

        difficulty:
            "Medium",

        reward:
            50,

        main_skill:
            "Combat",

        preferred_class:
            "Sailor",

        hazard:
            "Water",

        area_name:
            "Cannaregio canals",

        latitude:
            45.4450,

        longitude:
            12.3290,

        intel:
            "The Venice contact identified the merchant route and several canal ambush points used by hired Templar guards",

        contract_type:
            "Protection",

        intel_required:
            1,

        required_contact:
            "Venice"
    },

    {
        title:
            "Secure a smuggler route",

        location:
            "Naples",

        difficulty:
            "Medium",

        reward:
            50,

        main_skill:
            "Agility",

        preferred_class:
            "Sailor",

        hazard:
            "Water",

        area_name:
            "Santa Lucia waterfront",

        latitude:
            40.8286,

        longitude:
            14.2476,

        intel:
            "Venetian dock reports revealed the same Templar network is watching a Brotherhood supply route in Naples",

        contract_type:
            "Escort",

        intel_required:
            2,

        required_contact:
            "Venice"
    },

    {
        title:
            "Free an imprisoned informant",

        location:
            "Rome",

        difficulty:
            "Medium",

        reward:
            50,

        main_skill:
            "Combat",

        preferred_class:
            "Heavy Hitter",

        hazard:
            "Guards",

        area_name:
            "Campitelli district",

        latitude:
            41.8933,

        longitude:
            12.4853,

        intel:
            "Intercepted Roman messages identified the temporary holding post where a Brotherhood informant is being questioned",

        contract_type:
            "Rescue",

        intel_required:
            2,

        required_contact:
            "Rome"
    },

    {
        title:
            "Sabotage a Borgia weapon shipment",

        location:
            "Rome",

        difficulty:
            "Medium",

        reward:
            50,

        main_skill:
            "Combat",

        preferred_class:
            "Heavy Hitter",

        hazard:
            "Guards",

        area_name:
            "Porto di Ripa Grande",

        latitude:
            41.8848,

        longitude:
            12.4746,

        intel:
            "The Roman courier intercepted the departure time of a Borgia weapon shipment waiting beside the river",

        contract_type:
            "Sabotage",

        intel_required:
            2,

        required_contact:
            "Rome"
    },

    {
        title:
            "Intercept a Templar courier",

        location:
            "Bologna",

        difficulty:
            "Medium",

        reward:
            50,

        main_skill:
            "Stealth",

        preferred_class:
            "Infiltrator",

        hazard:
            "Rooftops",

        area_name:
            "University quarter",

        latitude:
            44.4966,

        longitude:
            11.3494,

        intel:
            "The Florence rooftop informant traced a courier route leaving Tuscany and continuing north toward Bologna",

        contract_type:
            "Interception",

        intel_required:
            1,

        required_contact:
            "Florence"
    },

    {
        title:
            "Escort a Brotherhood scholar",

        location:
            "Florence",

        difficulty:
            "Medium",

        reward:
            50,

        main_skill:
            "Agility",

        preferred_class:
            "Scout",

        hazard:
            "Rooftops",

        area_name:
            "Santa Croce district",

        latitude:
            43.7687,

        longitude:
            11.2624,

        intel:
            "The rooftop network identified a route that can move a Brotherhood scholar around a Templar checkpoint",

        contract_type:
            "Escort",

        intel_required:
            2,

        required_contact:
            "Florence"
    },

    {
        title:
            "Disable the tower watch",

        location:
            "San Gimignano",

        difficulty:
            "Medium",

        reward:
            50,

        main_skill:
            "Agility",

        preferred_class:
            "Scout",

        hazard:
            "Rooftops",

        area_name:
            "Piazza della Cisterna",

        latitude:
            43.4676,

        longitude:
            11.0435,

        intel:
            "The Florence informant discovered that Templar observers are using San Gimignano's towers to signal approaching patrols. Reach the rooftops and disable their warning system",

        contract_type:
            "Sabotage",

        intel_required:
            2,

        required_contact:
            "Florence"
    },


    /*
        HARD
    */

    {
        title:
            "Steal Templar documents",

        location:
            "Rome",

        difficulty:
            "Hard",

        reward:
            125,

        main_skill:
            "Stealth",

        preferred_class:
            "Infiltrator",

        hazard:
            "Guards",

        area_name:
            "Castel Sant'Angelo district",

        latitude:
            41.9031,

        longitude:
            12.4663,

        intel:
            "Decoded Roman communications identified the building where confidential Templar documents are being stored",

        contract_type:
            "Theft",

        intel_required:
            3,

        required_contact:
            "Rome"
    },

    {
        title:
            "Assassinate a Borgia captain",

        location:
            "Rome",

        difficulty:
            "Hard",

        reward:
            125,

        main_skill:
            "Stealth",

        preferred_class:
            "Infiltrator",

        hazard:
            "Guards",

        area_name:
            "Campo Marzio",

        latitude:
            41.9054,

        longitude:
            12.4783,

        intel:
            "The Roman courier confirmed the captain's movements, escort numbers and the only point where his route becomes exposed",

        contract_type:
            "Assassination",

        intel_required:
            4,

        required_contact:
            "Rome"
    },

    {
        title:
            "Infiltrate a Templar archive",

        location:
            "Venice",

        difficulty:
            "Hard",

        reward:
            125,

        main_skill:
            "Stealth",

        preferred_class:
            "Infiltrator",

        hazard:
            "Guards",

        area_name:
            "San Marco district",

        latitude:
            45.4342,

        longitude:
            12.3388,

        intel:
            "Dock reports revealed which canal entrance is used to move sealed Templar records into the archive after dark",

        contract_type:
            "Infiltration",

        intel_required:
            3,

        required_contact:
            "Venice"
    },

    {
        title:
            "Sabotage a Templar war galley",

        location:
            "Venice",

        difficulty:
            "Hard",

        reward:
            125,

        main_skill:
            "Combat",

        preferred_class:
            "Sailor",

        hazard:
            "Water",

        area_name:
            "Arsenale di Venezia",

        latitude:
            45.4356,

        longitude:
            12.3537,

        intel:
            "The Venice contact identified a Templar galley being armed inside the Arsenal and the supply boat servicing it",

        contract_type:
            "Sabotage",

        intel_required:
            4,

        required_contact:
            "Venice"
    },

    {
        title:
            "Recover an encoded ledger",

        location:
            "Milan",

        difficulty:
            "Hard",

        reward:
            125,

        main_skill:
            "Agility",

        preferred_class:
            "Scout",

        hazard:
            "Rooftops",

        area_name:
            "Duomo district",

        latitude:
            45.4642,

        longitude:
            9.1916,

        intel:
            "The Florence network followed a chain of rooftop couriers carrying an encoded financial ledger north to Milan",

        contract_type:
            "Recovery",

        intel_required:
            3,

        required_contact:
            "Florence"
    },

    {
        title:
            "Raid a Templar treasury",

        location:
            "Florence",

        difficulty:
            "Hard",

        reward:
            125,

        main_skill:
            "Combat",

        preferred_class:
            "Heavy Hitter",

        hazard:
            "Guards",

        area_name:
            "Oltrarno district",

        latitude:
            43.7671,

        longitude:
            11.2472,

        intel:
            "The rooftop informant traced guarded money transfers to a temporary Templar treasury hidden in Oltrarno",

        contract_type:
            "Raid",

        intel_required:
            4,

        required_contact:
            "Florence"
    },

    {
        title:
            "Steal the Galata cipher",

        location:
            "Constantinople",

        difficulty:
            "Hard",

        reward:
            125,

        main_skill:
            "Stealth",

        preferred_class:
            "Infiltrator",

        hazard:
            "Guards",

        area_name:
            "Galata",

        latitude:
            41.0256,

        longitude:
            28.9744,

        intel:
            "Intercepted Roman correspondence revealed that a Templar cipher is being carried through Galata. The cipher may connect the Italian network to operations farther east",

        contract_type:
            "Infiltration",

        intel_required:
            5,

        required_contact:
            "Rome"
    }

];


/*
    INSERT MISSING MISSIONS
    AND UPDATE EXISTING ONES

    THIS IS THE IMPORTANT FIX

    It does NOT wait for the missions table
    to become empty
*/

const findMission =
    db.prepare(`
        SELECT id

        FROM missions

        WHERE title = ?
    `);


const insertMission =
    db.prepare(`
        INSERT INTO missions
        (
            title,
            location,
            difficulty,
            reward,
            main_skill,
            preferred_class,
            hazard,
            area_name,
            latitude,
            longitude,
            intel,
            contract_type,
            intel_required,
            required_contact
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
            ?,
            ?,
            ?,
            ?,
            ?,
            ?
        )
    `);


const updateMission =
    db.prepare(`
        UPDATE missions

        SET
            location = ?,
            difficulty = ?,
            reward = ?,
            main_skill = ?,
            preferred_class = ?,
            hazard = ?,
            area_name = ?,
            latitude = ?,
            longitude = ?,
            intel = ?,
            contract_type = ?,
            intel_required = ?,
            required_contact = ?

        WHERE id = ?
    `);


missionCatalogue.forEach(
    mission => {

        const existing =
            findMission.get(
                mission.title
            );


        if (
            existing
        ) {
            updateMission.run(
                mission.location,
                mission.difficulty,
                mission.reward,
                mission.main_skill,
                mission.preferred_class,
                mission.hazard,
                mission.area_name,
                mission.latitude,
                mission.longitude,
                mission.intel,
                mission.contract_type,
                mission.intel_required,
                mission.required_contact,
                existing.id
            );

            return;
        }


        insertMission.run(
            mission.title,
            mission.location,
            mission.difficulty,
            mission.reward,
            mission.main_skill,
            mission.preferred_class,
            mission.hazard,
            mission.area_name,
            mission.latitude,
            mission.longitude,
            mission.intel,
            mission.contract_type,
            mission.intel_required,
            mission.required_contact
        );
    }
);


/*
    DEFAULT NETWORK CONTACTS
*/

const contactCount =
    db.prepare(`
        SELECT COUNT(*) AS count

        FROM network_contacts
    `).get();


if (
    contactCount.count ===
    0
) {
    const addContact =
        db.prepare(`
            INSERT INTO network_contacts
            (
                name,
                location,
                specialty,
                description,
                status
            )

            VALUES (
                ?,
                ?,
                ?,
                ?,
                'Active'
            )
        `);


    addContact.run(
        "Florence rooftop informant",
        "Florence",
        "Rooftop routes",
        "Tracks rooftop patrols, courier routes and Templar movement between guarded buildings"
    );


    addContact.run(
        "Venice dock contact",
        "Venice",
        "Canal routes",
        "Follows smuggler routes, canal patrols and Templar movement through the Venetian waterways"
    );


    addContact.run(
        "Roman courier",
        "Rome",
        "Templar communications",
        "Intercepts information about Borgia officers, prison transfers and heavily guarded Templar operations"
    );
}


/*
    UPDATE EXISTING CONTACTS
*/

db.prepare(`
    UPDATE network_contacts

    SET
        specialty =
            'Rooftop routes',

        description =
            'Tracks rooftop patrols, courier routes and Templar movement between guarded buildings'

    WHERE location =
        'Florence'
`).run();


db.prepare(`
    UPDATE network_contacts

    SET
        specialty =
            'Canal routes',

        description =
            'Follows smuggler routes, canal patrols and Templar movement through the Venetian waterways'

    WHERE location =
        'Venice'
`).run();


db.prepare(`
    UPDATE network_contacts

    SET
        specialty =
            'Templar communications',

        description =
            'Intercepts information about Borgia officers, prison transfers and heavily guarded Templar operations'

    WHERE location =
        'Rome'
`).run();


/*
    MIGRATE OLD SINGLE-ASSASSIN MISSIONS
*/

db.prepare(`
    INSERT OR IGNORE INTO assignment_members
    (
        assignment_id,
        assassin_id,
        outcome
    )

    SELECT
        id,
        assassin_id,
        outcome

    FROM assignments
`).run();


module.exports =
    db;