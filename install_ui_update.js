const fs = require("fs");
const path = require("path");

const changes = [
    {
        file: "frontend/pages/missions.html",
        stylesheet: "/css/mission-overview.css",
        script: "/js/mission-overview.js"
    },
    {
        file: "frontend/pages/brotherhood.html",
        stylesheet: "/css/brotherhood-class-visibility.css",
        script: "/js/brotherhood-class-visibility.js"
    }
];

// First verify all new assets exist and both pages can be modified.
try {
    for (const change of changes) {
        const html = path.join(__dirname, change.file);
        if (!fs.existsSync(html)) throw new Error("Missing " + change.file);
        const css = path.join(__dirname, "frontend", change.stylesheet);
        const js = path.join(__dirname, "frontend", change.script);
        if (!fs.existsSync(css) || !fs.existsSync(js)) {
            throw new Error("Extract the entire ZIP into C:\\webapp88353 first");
        }
        fs.accessSync(html, fs.constants.W_OK);
    }

    for (const change of changes) {
        const filename = path.join(__dirname, change.file);
        const original = fs.readFileSync(filename, "utf8");
        let updated = original;
        const eol = original.includes("\r\n") ? "\r\n" : "\n";

        if (!updated.includes(change.stylesheet)) {
            if (!updated.includes("</head>")) throw new Error("Missing </head> in " + change.file);
            updated = updated.replace("</head>",
                `    <link rel="stylesheet" href="${change.stylesheet}">${eol}</head>`);
        }
        if (!updated.includes(change.script)) {
            if (!updated.includes("</body>")) throw new Error("Missing </body> in " + change.file);
            updated = updated.replace("</body>",
                `<script src="${change.script}"></script>${eol}</body>`);
        }

        if (updated === original) {
            console.log("Already installed: " + change.file);
            continue;
        }
        const backup = filename + ".before-overview.bak";
        if (!fs.existsSync(backup)) fs.copyFileSync(filename, backup);
        fs.writeFileSync(filename, updated, "utf8");
        console.log("Updated: " + change.file);
    }
    console.log("UI update installed. Refresh both pages with Ctrl+Shift+R");
} catch (error) {
    console.error("UI update stopped: " + error.message);
    console.error("If this is EPERM, Check Out both HTML files in P4V");
    process.exitCode = 1;
}
