const intelTotal =
    document.getElementById(
        "intel-total"
    );

const contactCount =
    document.getElementById(
        "contact-count"
    );

const investigationCount =
    document.getElementById(
        "investigation-count"
    );

const campaignProgress =
    document.getElementById(
        "campaign-progress"
    );

const contactList =
    document.getElementById(
        "network-contacts"
    );

const networkStatus =
    document.getElementById(
        "network-status"
    );

const campaignTitle =
    document.getElementById(
        "campaign-title"
    );

const campaignCopy =
    document.getElementById(
        "campaign-copy"
    );

const campaignStatus =
    document.getElementById(
        "campaign-status"
    );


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
        value;


    line.append(
        name,
        text
    );

    return line;
}


function updateCampaign(
    completed,
    total
) {
    investigationCount.textContent =
        completed +
        " / " +
        total;


    const percent =
        total === 0
            ? 0
            : Math.round(
                completed /
                total *
                100
            );


    campaignProgress.textContent =
        percent + "%";


    campaignStatus.textContent =
        completed +
        " of " +
        total +
        " investigations completed";


    if (
        completed === 0
    ) {
        campaignTitle.textContent =
            "The Apple remains hidden";

        campaignCopy.textContent =
            "Gather intelligence through Brotherhood operations and investigate contacts";

        return;
    }


    if (
        completed === 1
    ) {
        campaignTitle.textContent =
            "First reports collected";

        campaignCopy.textContent =
            "The Brotherhood has started collecting information about unusual Templar activity";

        return;
    }


    if (
        completed === 2
    ) {
        campaignTitle.textContent =
            "Templar activity identified";

        campaignCopy.textContent =
            "Several reports now appear to be connected. One more investigation may reveal a useful lead";

        return;
    }


    campaignTitle.textContent =
        "A possible lead has been found";

    campaignCopy.textContent =
        "The collected reports point toward coordinated Templar activity connected to the Apple of Eden";

    campaignStatus.textContent =
        "Network investigation complete";
}


async function investigateContact(
    contactId
) {
    const body =
        new URLSearchParams();


    body.append(
        "contact_id",
        contactId
    );


    try {
        const response =
            await fetch(
                "/api/network/investigate",
                {
                    method: "POST",
                    body
                }
            );


        const data =
            await response.json();


        if (
            !response.ok
        ) {
            alert(
                data.error ||
                "Unable to investigate"
            );

            return;
        }


        alert(
            data.result
        );


        loadNetwork();

    } catch (error) {
        alert(
            "Unable to investigate"
        );
    }
}


function createContactCard(
    contact,
    currentIntel
) {
    const card =
        document.createElement(
            "article"
        );

    card.className =
        "dossier";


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


    const identification =
        document.createElement(
            "div"
        );


    const name =
        document.createElement(
            "h3"
        );

    name.textContent =
        contact.name;


    const specialty =
        document.createElement(
            "div"
        );

    specialty.className =
        "dossier-class";

    specialty.textContent =
        contact.location +
        ". " +
        contact.specialty;


    identification.append(
        name,
        specialty
    );


    const status =
        document.createElement(
            "span"
        );

    status.className =
        "status-label";


    if (
        contact.investigated
    ) {
        status.classList.add(
            "status-available"
        );

        status.textContent =
            "Investigated";

    } else {
        status.classList.add(
            "status-busy"
        );

        status.textContent =
            "Available";
    }


    row.append(
        identification,
        status
    );


    header.appendChild(
        row
    );


    const body =
        document.createElement(
            "div"
        );

    body.className =
        "dossier-body";


    body.appendChild(
        createDataLine(
            "Location",
            contact.location
        )
    );


    body.appendChild(
        createDataLine(
            "Specialty",
            contact.specialty
        )
    );


    body.appendChild(
        createDataLine(
            "Contact report",
            contact.description
        )
    );


    if (
        contact.investigation
    ) {
        body.appendChild(
            createDataLine(
                "Investigation",
                contact
                    .investigation
                    .title
            )
        );


        if (
            contact.investigated
        ) {
            body.appendChild(
                createDataLine(
                    "Result",
                    contact
                        .investigation
                        .result
                )
            );

        } else {
            body.appendChild(
                createDataLine(
                    "Cost",
                    contact
                        .investigation
                        .cost +
                    " Intel"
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

            button.textContent =
                "Investigate";


            if (
                currentIntel <
                contact
                    .investigation
                    .cost
            ) {
                button.disabled =
                    true;

                button.textContent =
                    "Not enough Intel";
            }


            button.addEventListener(
                "click",
                () => {

                    investigateContact(
                        contact.id
                    );
                }
            );


            actions.appendChild(
                button
            );


            body.appendChild(
                actions
            );
        }
    }


    card.append(
        header,
        body
    );


    return card;
}


async function loadNetwork() {
    try {
        const response =
            await fetch(
                "/api/network"
            );


        if (
            !response.ok
        ) {
            throw new Error();
        }


        const data =
            await response.json();


        const contacts =
            data.contacts ||
            [];


        const completed =
            contacts.filter(
                contact =>
                    contact.investigated
            ).length;


        const total =
            contacts.filter(
                contact =>
                    contact.investigation
            ).length;


        intelTotal.textContent =
            data.intel;


        contactCount.textContent =
            contacts.length;


        networkStatus.innerHTML =
            "<strong>NETWORK</strong>. " +
            data.intel +
            " INTEL. " +
            contacts.length +
            " ACTIVE CONTACTS";


        updateCampaign(
            completed,
            total
        );


        contactList.textContent =
            "";


        if (
            contacts.length ===
            0
        ) {
            const empty =
                document.createElement(
                    "p"
                );

            empty.textContent =
                "No active contacts";


            contactList.appendChild(
                empty
            );

            return;
        }


        contacts.forEach(
            contact => {

                contactList.appendChild(
                    createContactCard(
                        contact,
                        data.intel
                    )
                );
            }
        );

    } catch (error) {
        networkStatus.innerHTML =
            "<strong>NETWORK</strong>. STATUS UNAVAILABLE";


        contactList.textContent =
            "Unable to load Brotherhood network";
    }
}


loadNetwork();