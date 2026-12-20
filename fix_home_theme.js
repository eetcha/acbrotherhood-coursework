
const fs = require("fs");
const path = require("path");

const target = path.join(
    __dirname,
    "frontend",
    "css",
    "site-theme.css"
);

const backup =
    target + ".before-home-repair.bak";

const oldStart =
    "/* Home: same visual identity, existing guest/sign-in logic preserved */";

const newStart =
    "/* Home welcome page - one balanced layout, without a second watermark. */";

const nextSection =
    "body.ac-site.ac-home .home-profile-header,";

const badAppend =
    "/* ===== HOME PAGE FIXES ===== */";

const homeStyles = String.raw`
/* Home welcome page - one balanced layout, without a second watermark. */

body.ac-site.ac-home #guest-home.home-hero {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: stretch;
    gap: 38px;
    width: 100%;
    max-width: none;
    min-height: 590px;
    margin: 8px 0 0;
    padding: 58px clamp(22px, 5vw, 76px) 42px;
    overflow: hidden;
    border: 1px solid #d3d5cf;
    border-radius: 8px;
    color: var(--site-ink);
    background-color: #f5f3ed;
    background-image:
        linear-gradient(
            105deg,
            rgba(250,249,246,.98) 0%,
            rgba(250,249,246,.95) 40%,
            rgba(250,249,246,.82) 70%,
            rgba(250,249,246,.64) 100%
        ),
        url('/assets/renaissance-skyline.svg');
    background-position: center, center;
    background-repeat: no-repeat;
    background-size: cover;
    box-shadow: var(--site-shadow);
}

/* The existing logo in the header is enough */

body.ac-site.ac-home #guest-home.home-hero::before,
body.ac-site.ac-home #guest-home.home-hero::after,
body.ac-site.ac-home #guest-home .home-hero-mark {
    display: none !important;
    content: none !important;
}

/* Center the welcome text */

body.ac-site.ac-home #guest-home .home-hero-copy {
    box-sizing: border-box;
    width: min(100%, 740px);
    max-width: 740px;
    margin: 0 auto;
    position: relative;
    z-index: 1;
    text-align: center;
}

body.ac-site.ac-home #guest-home .home-hero-copy::before {
    content: "";
    display: block;
    width: 46px;
    height: 3px;
    margin: 0 auto 18px;
    border-radius: 3px;
    background: var(--site-red);
}

body.ac-site.ac-home #guest-home .eyebrow {
    display: block;
    margin: 0 0 11px;
    color: #785726 !important;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: .16em;
    text-transform: uppercase;
}

/* Readable title */

body.ac-site.ac-home #guest-home h2 {
    max-width: 720px;
    margin: 0 auto 15px;
    color: #1d252a !important;
    font-size: clamp(34px, 4vw, 55px);
    font-weight: 750;
    line-height: 1.13;
    letter-spacing: -.035em;
    text-wrap: balance;
    text-shadow: none;
}

/* Readable description */

body.ac-site.ac-home #guest-home .home-hero-copy > p {
    max-width: 590px;
    margin: 0 auto;
    color: #48575f !important;
    font-size: 16px;
    line-height: 1.6;
    text-shadow: none;
}

/* Join button */

body.ac-site.ac-home #guest-home a.home-action {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: auto;
    min-height: 44px;
    margin: 23px auto 0;
    padding: 10px 21px;
    color: #fff !important;
    background: #a51f2b;
    border: 1px solid #8f1923;
    border-radius: 5px;
    font-size: 14px;
    font-weight: 700;
    text-decoration: none;
    box-shadow: 0 4px 10px rgba(95,24,29,.13);
}

body.ac-site.ac-home #guest-home a.home-action:hover {
    background: #861a24;
    border-color: #761720;
}

/* Align the three feature cards */

body.ac-site.ac-home #guest-home .home-features {
    box-sizing: border-box;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
    width: 100%;
    margin: 0;
    position: relative;
    z-index: 1;
}

body.ac-site.ac-home #guest-home .home-feature {
    box-sizing: border-box;
    min-width: 0;
    margin: 0;
    padding: 21px 22px 23px;
    background: rgba(255,255,255,.93);
    border: 1px solid #d9dcd7;
    border-top: 3px solid #aa2933;
    border-radius: 6px;
    box-shadow: 0 3px 12px rgba(29,39,43,.05);
    color: #243036;
    text-align: left;
}

body.ac-site.ac-home #guest-home .home-feature-number {
    display: block;
    margin: 0 0 9px;
    color: #8a642f !important;
    font-size: 12px;
    font-weight: 750;
}

body.ac-site.ac-home #guest-home .home-feature h3 {
    margin: 0 0 9px;
    color: #1c272c !important;
    font-size: 17px;
    font-weight: 750;
    line-height: 1.3;
    text-shadow: none;
}

body.ac-site.ac-home #guest-home .home-feature p {
    margin: 0;
    color: #526169 !important;
    font-size: 13px;
    line-height: 1.55;
    text-shadow: none;
}

/* Responsive layout */

@media (max-width: 850px) {
    body.ac-site.ac-home #guest-home.home-hero {
        min-height: 0;
        padding: 42px 28px 30px;
        gap: 28px;
    }

    body.ac-site.ac-home #guest-home .home-features {
        gap: 10px;
    }
}

@media (max-width: 650px) {
    body.ac-site.ac-home #guest-home.home-hero {
        padding: 35px 19px 22px;
        gap: 25px;
    }

    body.ac-site.ac-home #guest-home h2 {
        font-size: clamp(30px, 8vw, 40px);
    }

    body.ac-site.ac-home #guest-home .home-features {
        grid-template-columns: 1fr;
        gap: 10px;
    }

    body.ac-site.ac-home #guest-home .home-feature {
        padding: 15px 17px;
    }
}
`;

try {
    if (!fs.existsSync(target)) {
        throw new Error(
            "Cannot find frontend/css/site-theme.css"
        );
    }

    const original =
        fs.readFileSync(target, "utf8");

    const eol =
        original.includes("\r\n")
            ? "\r\n"
            : "\n";

    let source =
        original.replace(/\r\n/g, "\n");

    /*
        Remove the previous bad CSS block
        if it was pasted at the end.
    */

    if (source.includes(badAppend)) {
        source = source
            .slice(0, source.indexOf(badAppend))
            .trimEnd() + "\n";
    }

    const start =
        source.includes(oldStart)
            ? source.indexOf(oldStart)
            : source.indexOf(newStart);

    const end =
        source.indexOf(
            nextSection,
            start + 1
        );

    if (start === -1 || end <= start) {
        throw new Error(
            "Cannot locate Home styles safely. No changes made"
        );
    }

    let updated =
        source.slice(0, start) +
        homeStyles.trim() +
        "\n\n" +
        source.slice(end);

    /*
        Accept either filename spelling.
    */

    const assets = path.join(
        __dirname,
        "frontend",
        "assets"
    );

    const correct =
        path.join(assets, "renaissance-skyline.svg");

    const previous =
        path.join(assets, "reneissance-skyline.svg");

    if (fs.existsSync(correct)) {
        updated = updated.replaceAll(
            "/assets/reneissance-skyline.svg",
            "/assets/renaissance-skyline.svg"
        );
    } else if (fs.existsSync(previous)) {
        updated = updated.replaceAll(
            "/assets/renaissance-skyline.svg",
            "/assets/reneissance-skyline.svg"
        );
    }

    updated = updated.replace(/\n/g, eol);

    if (updated === original) {
        console.log(
            "Home styles already fixed. No changes made"
        );
        process.exit(0);
    }

    /*
        Keep the original file as backup.
    */

    if (!fs.existsSync(backup)) {
        fs.copyFileSync(target, backup);
    }

    fs.writeFileSync(
        target,
        updated,
        "utf8"
    );

    console.log(
        "Updated frontend/css/site-theme.css"
    );

    console.log(
        "Removed previous Home CSS override"
    );

    console.log(
        "Backup: site-theme.css.before-home-repair.bak"
    );

} catch (error) {
    console.error(
        "No changes made: " + error.message
    );

    console.error(
        "Check Out frontend/css/site-theme.css in P4V first"
    );

    process.exitCode = 1;
}
