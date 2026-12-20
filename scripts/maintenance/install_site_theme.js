
// One-time installer for the shared theme on every HTML page.
// Does not modify existing game scripts, data, forms, or page content.

const fs = require("fs");
const path = require("path");
const root = __dirname;
const assetDir = path.join(root, "frontend");
const pagesDir = path.join(assetDir, "pages");
const css = "/css/site-theme.css";
const js = "/js/site-theme.js";
const skyline = path.join(assetDir, "assets", "renaissance-skyline.svg");
const alternative = path.join(assetDir, "assets", "reneissance-skyline.svg");

function requireFile(filename) {
    if (!fs.existsSync(filename)) {
        throw new Error("Missing file: " + path.relative(root, filename));
    }
}

function addToPage(filename) {
    const source = fs.readFileSync(filename, "utf8");
    const eol = source.includes("\r\n") ? "\r\n" : "\n";
    let changed = source;

    if (!changed.includes(css)) {
        if (!/<\/head\s*>/i.test(changed)) throw new Error("Missing </head>");
        changed = changed.replace(/<\/head\s*>/i,
            '    <link rel="stylesheet" href="' + css + '">' + eol + '</head>');
    }

    if (!changed.includes(js)) {
        if (!/<\/body\s*>/i.test(changed)) throw new Error("Missing </body>");
        changed = changed.replace(/<\/body\s*>/i,
            '    <script src="' + js + '"></script>' + eol + '</body>');
    }

    return { filename, source, changed };
}

try {
    requireFile(path.join(assetDir, "css", "site-theme.css"));
    requireFile(path.join(assetDir, "js", "site-theme.js"));
    requireFile(path.join(assetDir, "index.html"));
    requireFile(pagesDir);

    // Works even if the skyline file still has the older misspelling.
    if (!fs.existsSync(skyline) && !fs.existsSync(alternative)) {
        throw new Error("Missing skyline SVG in frontend/assets");
    }

    const cssFilename = path.join(assetDir, "css", "site-theme.css");
    const cssContent = fs.readFileSync(cssFilename, "utf8");
    const correctedCss = !fs.existsSync(skyline) && fs.existsSync(alternative)
        ? cssContent.replaceAll("/assets/renaissance-skyline.svg", "/assets/reneissance-skyline.svg")
        : cssContent;

    const htmlPages = [path.join(assetDir, "index.html")];
    htmlPages.push(...fs.readdirSync(pagesDir)
        .filter(name => name.toLowerCase().endsWith(".html"))
        .map(name => path.join(pagesDir, name)));

    const changes = htmlPages.map(addToPage);

    // Check permissions BEFORE changing any HTML files.
    changes.filter(item => item.source !== item.changed).forEach(item => {
        fs.accessSync(item.filename, fs.constants.W_OK);
    });
    if (correctedCss !== cssContent) {
        fs.accessSync(cssFilename, fs.constants.W_OK);
    }

    if (correctedCss !== cssContent) {
        fs.writeFileSync(cssFilename, correctedCss, "utf8");
    }

    for (const item of changes) {
        const name = path.relative(root, item.filename);
        if (item.source === item.changed) {
            console.log("Already installed: " + name);
            continue;
        }

        const backup = item.filename + ".before-site-theme.bak";
        if (!fs.existsSync(backup)) fs.copyFileSync(item.filename, backup);
        fs.writeFileSync(item.filename, item.changed, "utf8");
        console.log("Updated: " + name);
    }

    console.log("Theme installed. Hard refresh every open page (Ctrl + Shift + R)");
} catch (error) {
    console.error("Installation stopped: " + error.message);
    console.error("Check Out existing HTML files in P4V before running this script");
    process.exitCode = 1;
}
