
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const file = path.join(__dirname, "backend", "server.js");
const backup = file + ".before-registration.bak";


function findRoute(source, route) {
    const escaped = route.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
    );

    const expression = new RegExp(
        "app\\.post\\s*\\(\\s*[\"']" +
        escaped +
        "[\"']",
        "g"
    );

    const matches = [...source.matchAll(expression)];

    if (matches.length !== 1) {
        throw new Error(
            "Expected exactly one " +
            route +
            " route, found " +
            matches.length
        );
    }

    return matches[0].index;
}


function replaceOne(source, expression, replacement, description) {
    const matches = [
        ...source.matchAll(
            new RegExp(expression.source, "g")
        )
    ];

    if (matches.length !== 1) {
        throw new Error(
            description +
            ": found " +
            matches.length +
            " matches instead of 1"
        );
    }

    return source.replace(expression, replacement);
}


function patchRegistration(source) {
    const start = findRoute(source, "/register");
    const end = findRoute(source, "/login");

    if (end <= start) {
        throw new Error(
            "Login route should follow register route"
        );
    }

    const before = source.slice(0, start);
    const after = source.slice(end);

    let route = source.slice(start, end);

    if (!/req\.body\.email/.test(route)) {
        throw new Error(
            "Email field missing from registration route"
        );
    }


    /*
        Save new email addresses in lowercase
    */

    const normalizedEmail =
        /const\s+email\s*=\s*String\s*\(\s*req\.body\.email\s*\|\|\s*["']{2}\s*\)\s*\.trim\(\s*\)\s*\.toLowerCase\(\s*\)/;

    if (!normalizedEmail.test(route)) {
        route = replaceOne(
            route,

            /(const\s+email\s*=\s*String\s*\(\s*req\.body\.email\s*\|\|\s*["']{2}\s*\)\s*\.trim\(\s*\))\s*;/,

            "$1.toLowerCase();",

            "Email normalization"
        );
    }


    /*
        Improve email validation
    */

    if (/!email\.includes\s*\(/.test(route)) {
        route = replaceOne(
            route,

            /!email\.includes\s*\(\s*["']@["']\s*\)/,

            "!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || email.length > 254",

            "Email format validation"
        );
    }


    /*
        Prevent case-sensitive duplicates
    */

    const updatedQuery =
        /WHERE\s+username\s*=\s*\?\s+COLLATE\s+NOCASE\s+OR\s+email\s*=\s*\?\s+COLLATE\s+NOCASE/i;

    if (!updatedQuery.test(route)) {
        route = replaceOne(
            route,

            /WHERE\s+username\s*=\s*\?\s+OR\s+email\s*=\s*\?/,

            "WHERE username = ? COLLATE NOCASE\n" +
            "                OR email = ? COLLATE NOCASE",

            "Case-insensitive duplicate check"
        );
    }

    return before + route + after;
}


try {
    if (!fs.existsSync(file)) {
        throw new Error(
            "Cannot find backend/server.js. " +
            "Put this script in C:\\webapp88353"
        );
    }

    const original = fs.readFileSync(file, "utf8");
    const updated = patchRegistration(original);

    if (updated === original) {
        console.log(
            "Registration is already updated. No changes made"
        );

        process.exit(0);
    }


    /*
        Check that no existing named functions disappeared
    */

    const functions = text => new Set(
        [...text.matchAll(
            /\b(?:async\s+)?function\s+(\w+)\s*\(/g
        )].map(match => match[1])
    );

    const remaining = functions(updated);

    for (const name of functions(original)) {
        if (!remaining.has(name)) {
            throw new Error(
                "Function disappeared: " + name
            );
        }
    }


    /*
        Check syntax before updating the server
    */

    const test = path.join(
        __dirname,
        ".registration-check.js"
    );

    try {
        fs.writeFileSync(test, updated, "utf8");

        execFileSync(
            process.execPath,
            ["--check", test],
            { stdio: "pipe" }
        );
    } finally {
        if (fs.existsSync(test)) {
            fs.unlinkSync(test);
        }
    }


    /*
        Save original file and apply update
    */

    if (!fs.existsSync(backup)) {
        fs.copyFileSync(file, backup);
    }

    fs.writeFileSync(file, updated, "utf8");

    console.log("Updated backend/server.js successfully");

    console.log(
        "Backup: backend/server.js.before-registration.bak"
    );

    console.log(
        "Old lines: " +
        original.split(/\r?\n/).length
    );

    console.log(
        "New lines: " +
        updated.split(/\r?\n/).length
    );

    console.log(
        "All original named functions preserved"
    );

} catch (error) {
    console.error(
        "No files changed:",
        error.message
    );

    process.exitCode = 1;
}
