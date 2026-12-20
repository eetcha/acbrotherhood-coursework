
// One-time installer: preserves every existing HTML file and game script.
const fs = require("fs");
const path = require("path");

const pages = [
    "frontend/pages/missions.html",
    "frontend/pages/brotherhood.html"
];

const stylesheet = "/css/cinematic-ui.css";
const script = "/js/cinematic-ui.js";
const image = "frontend/assets/renaissance-skyline.svg";

try {
    const assets = [
        "frontend/css/cinematic-ui.css",
        "frontend/js/cinematic-ui.js",
        image
    ];

    for (const file of [...assets, ...pages]) {
        if (!fs.existsSync(path.join(__dirname, file))) {
            throw new Error("Missing file: " + file);
        }
    }

    const changes = [];

    for (const page of pages) {
        const filename = path.join(__dirname, page);
        const original = fs.readFileSync(filename, "utf8");
        const eol = original.includes("\r\n") ? "\r\n" : "\n";
        let updated = original;

        if (!updated.includes(stylesheet)) {
            if (!updated.includes("</head>")) throw new Error("Missing </head>: " + page);
            updated = updated.replace("</head>",
                '    <link rel="stylesheet" href="' + stylesheet + '">' + eol + '</head>');
        }

        if (!updated.includes(script)) {
            if (!updated.includes("</body>")) throw new Error("Missing </body>: " + page);
            updated = updated.replace("</body>",
                '<script src="' + script + '"></script>' + eol + '</body>');
        }

        changes.push({filename, original, updated, page});
    }

    // Read and check everything before modifying either page.
    for (const change of changes) {
        if (change.updated === change.original) continue;
        fs.accessSync(change.filename, fs.constants.W_OK);
    }

    for (const change of changes) {
        if (change.updated === change.original) {
            console.log("Already installed: " + change.page);
            continue;
        }

        const backup = change.filename + ".before-cinematic.bak";
        if (!fs.existsSync(backup)) {
            fs.copyFileSync(change.filename, backup);
        }
        fs.writeFileSync(change.filename, change.updated, "utf8");
        console.log("Updated: " + change.page);
    }

    console.log("Cinematic UI installed. Refresh with Ctrl + Shift + R");
} catch (error) {
    console.error("Update stopped: " + error.message);
    console.error("Make sure the HTML pages are checked out in P4V");
    process.exitCode = 1;
}
