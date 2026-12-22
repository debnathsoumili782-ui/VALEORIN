/* =========================================
   VALÉORIN — JEWELLERY LIBRARY
   ========================================= */

const libraryGrid =
    document.getElementById("libraryGrid");

const libraryStatus =
    document.getElementById("libraryStatus");

const librarySearch =
    document.getElementById("librarySearch");

const libraryTabs =
    document.querySelectorAll(".library-tab");


/* Catalogue Sources */

const sources = {

    single: "../data/collections/rings.json",

    bands: "../data/collections/bands.json"

};


/* Library State */

const catalogues = {

    single: [],
    bands: []

};

const failedCatalogues = new Set();

let activeLibrary = "single";

let selectedDesignId = null;


/* =========================================
   LOAD JSON
   ========================================= */

async function loadCatalogue(type) {

    try {

        const response = await fetch(sources[type],{cache:"no-cache"});

        if (!response.ok) {

            throw new Error(
                `HTTP ${response.status}`
            );

        }

        const data = await response.json();

        if (!Array.isArray(data)) {

            throw new Error(
                "Invalid catalogue format"
            );

        }

        const valid = data.every(item =>

            item.id &&
            item.name &&
            item.image

        );

        if (!valid) {

            throw new Error(
                "Missing design information"
            );

        }

        catalogues[type] = data;

        failedCatalogues.delete(type);

    } catch (error) {

        failedCatalogues.add(type);

        console.error(
            `Unable to load ${type}:`,
            error
        );

    }

}


/* =========================================
   SEARCH NORMALIZATION
   ========================================= */

function normalizeText(value) {

    return String(value || "")

        .normalize("NFD")

        .replace(/[\u0300-\u036f]/g, "")

        .toLowerCase()

        .trim();

}


/* =========================================
   SEARCH ENGINE
   ========================================= */

function matchesSearch(item, query) {

    if (!query) {
        return true;
    }

    const searchable = [

        item.name,
        item.style,
        item.geometry,
        item.metal,
        item.purity

    ];

    const bands = item.bands || [item];

    for (const band of bands) {

        searchable.push(
            band.design,
            band.metal
        );

        for (const stone of band.stones || []) {

            searchable.push(
                stone.gemstone,
                stone.cut
            );

        }

    }

    const text = normalizeText(
        searchable.filter(Boolean).join(" ")
    );

    return query.split(/\s+/).every(

        word => text.includes(word)

    );

}


/* =========================================
   CREATE JEWELLERY CARD
   ========================================= */

function createCard(item, index) {

    const card = document.createElement("button");

    card.type = "button";

    card.className = "library-card";

    card.dataset.designId = item.id;

    card.setAttribute(
        "aria-label",
        `Select ${item.name}`
    );

    card.setAttribute(

        "aria-pressed",

        String(selectedDesignId === item.id)

    );

    card.style.setProperty(

        "--card-delay",

        `${Math.min(index, 8) * 40}ms`

    );


    /* Image Container */

    const wrapper =
        document.createElement("div");

    wrapper.className =
        "library-image-wrapper";


    /* Jewellery Image */

    const image = new Image();

    image.className = "library-image";

    image.alt = item.name;

    image.loading = index < 6
        ? "eager"
        : "lazy";

    image.decoding = "async";

    image.addEventListener("error", () => {

        image.hidden = true;

        const fallback =
            document.createElement("span");

        fallback.textContent =
            "Image unavailable";

        fallback.className = "library-empty";

        wrapper.append(fallback);

        console.warn(
            "Missing jewellery image:",
            item.image
        );

    });

    image.src = item.image;

    wrapper.append(image);


    /* Card Footer */

    const footer =
        document.createElement("div");

    footer.className = "library-card-footer";


    /* Design Name */

    const name =
        document.createElement("span");

    name.className = "library-card-name";

    name.textContent = item.name;


    /* Add Icon */

    const icon =
        document.createElement("span");

    icon.className = "library-add-icon";

    icon.setAttribute("aria-hidden", "true");

    if (window.lucide) {

        icon.innerHTML =
            '<i data-lucide="plus"></i>';

    } else {

        icon.textContent = "+";

    }


    footer.append(name, icon);

    card.append(wrapper, footer);


    /* Design Selection */

    card.addEventListener("click", () => {

        selectDesign(item);

    });

    return card;

}


/* =========================================
   SELECT DESIGN
   ========================================= */

function selectDesign(item) {

    selectedDesignId = item.id;

    const cards =
        libraryGrid.querySelectorAll(".library-card");

    cards.forEach(card => {

        const selected =
            card.dataset.designId === item.id;

        card.classList.toggle(
            "selected",
            selected
        );

        card.setAttribute(

            "aria-pressed",

            String(selected)

        );

    });


    /* Notify Studio Engine */

    document.dispatchEvent(

        new CustomEvent("valeorin:design-selected", {

            detail: {

                design: structuredClone(item),

                library: activeLibrary

            }

        })

    );

}


/* =========================================
   RENDER LIBRARY
   ========================================= */

function renderLibrary() {

    libraryGrid.replaceChildren();

    libraryGrid.scrollTop = 0;

    if (failedCatalogues.has(activeLibrary)) {

        libraryStatus.textContent =
            "Unable to load designs.";

        return;

    }

    const query = normalizeText(
        librarySearch.value
    );

    const items = catalogues[activeLibrary];

    const filtered = items.filter(

        item => matchesSearch(item, query)

    );


    /* Update Count */

    libraryStatus.textContent = query

        ? `${filtered.length} of ${items.length} designs`

        : `${items.length} designs`;


    /* Empty Search */

    if (!filtered.length) {

        const empty =
            document.createElement("p");

        empty.className = "library-empty";

        empty.textContent =
            "No matching designs. Try another search.";

        libraryGrid.append(empty);

        return;

    }


    /* Render Cards */

    const fragment =
        document.createDocumentFragment();

    filtered.forEach((item, index) => {

        fragment.append(

            createCard(item, index)

        );

    });

    libraryGrid.append(fragment);


    /* Initialise Icons */

    window.lucide?.createIcons();

}


/* =========================================
   SWITCH LIBRARY
   ========================================= */

function switchLibrary(type) {

    if (!Object.hasOwn(catalogues, type)) {
        return;
    }

    activeLibrary = type;

    librarySearch.value = "";

    libraryTabs.forEach(tab => {

        const active =
            tab.dataset.library === type;

        tab.classList.toggle(

            "active",

            active

        );

        tab.setAttribute(

            "aria-pressed",

            String(active)

        );

    });

    renderLibrary();

}


/* =========================================
   INITIALISE LIBRARY
   ========================================= */

export async function initLibrary() {

    libraryStatus.textContent =
        "Loading designs…";

    libraryTabs.forEach(tab => {

        tab.disabled = true;

    });

    librarySearch.disabled = true;


    await Promise.all([

        loadCatalogue("single"),

        loadCatalogue("bands")

    ]);


    libraryTabs.forEach(tab => {

        tab.disabled = false;

        tab.addEventListener("click", () => {

            switchLibrary(
                tab.dataset.library
            );

        });

    });


    librarySearch.disabled = false;

    librarySearch.addEventListener(

        "input",

        renderLibrary

    );


    switchLibrary("single");

}