/* =========================================
   VALÉORIN — GEMSTONE CUSTOMIZATION
   ========================================= */

import {
    createGemstoneMaterial,
    GEMSTONE_PRESETS
} from "../materials/gemstone.js";

import {
    createDiamondMaterial
} from "../materials/diamond.js";


let catalogue = [];

let activePart = null;

let loading = null;


/* Load Gemstone Catalogue */

async function loadCatalogue() {

    if (catalogue.length) return catalogue;

    if (!loading) {

        loading = fetch(
            new URL(
                "../../data/studio/gemstones.json",
                import.meta.url
            )
        )
        .then(response => {

            if (!response.ok) {
                throw new Error(
                    "Gemstone catalogue unavailable"
                );
            }

            return response.json();

        })
        .then(data => {

            if (!Array.isArray(data)) {
                throw new Error(
                    "Invalid gemstone catalogue"
                );
            }

            catalogue = data;

            return data;

        })
        .finally(() => {

            loading = null;

        });

    }

    return loading;

}


/* Find Gemstones */

function getStones(part) {

    const stones = [];

    if (!part?.mesh) return stones;

    part.mesh.traverse(object => {

        if (
            object.isMesh &&
            object.userData.isGemstone
        ) {

            stones.push(object);

        }

    });

    return stones;

}


/* =========================================
   ADVANCED GEMSTONE RENDERING
   ========================================= */

function makeMaterial(stone, name) {

    const size =
        stone.userData.widthMm || 1.5;

    const cut = stone.userData.cut;

    const preset = GEMSTONE_PRESETS[name];

    if (!preset) {

        throw new Error(
            "Unknown gemstone: " + name
        );

    }


    /* Smooth & Translucent Stones */

    const softStones = [

        "Jade",
        "Opal",
        "Pearl",
        "Rose Quartz"

    ];


    if (

        softStones.includes(name) ||

        cut === "cabochon" ||

        stone.geometry.index

    ) {

        return createGemstoneMaterial(
            name,
            size
        );

    }


    /* Original Diamond */

    if (name === "Diamond") {

        return createDiamondMaterial(
            stone.geometry
        );

    }


    /* Gemstone Optical Presets */

    const opticalSettings = {

        "Emerald": {
            density: 0.065,
            dispersion: 0.32
        },

        "Ruby": {
            density: 0.072,
            dispersion: 0.38
        },

        "Blue Sapphire": {
            density: 0.065,
            dispersion: 0.40
        },

        "Pink Sapphire": {
            density: 0.045,
            dispersion: 0.42
        },

        "Yellow Sapphire": {
            density: 0.038,
            dispersion: 0.38
        },

        "White Sapphire": {
            density: 0.008,
            dispersion: 0.35
        },

        "Padparadscha Sapphire": {
            density: 0.035,
            dispersion: 0.38
        },

        "Pink Diamond": {
            density: 0.022,
            dispersion: 0.95
        },

        "Yellow Diamond": {
            density: 0.025,
            dispersion: 0.95
        },

        "Champagne Diamond": {
            density: 0.028,
            dispersion: 0.95
        },

        "Black Diamond": {
            density: 0.15,
            dispersion: 0.08
        },

        "Moissanite": {
            density: 0.003,
            dispersion: 1.65
        },

        "Amethyst": {
            density: 0.055,
            dispersion: 0.30
        },

        "Aquamarine": {
            density: 0.025,
            dispersion: 0.28
        },

        "Morganite": {
            density: 0.025,
            dispersion: 0.28
        },

        "Citrine": {
            density: 0.035,
            dispersion: 0.30
        },

        "Garnet": {
            density: 0.075,
            dispersion: 0.35
        },

        "Tanzanite": {
            density: 0.055,
            dispersion: 0.40
        },

        "Blue Topaz": {
            density: 0.030,
            dispersion: 0.30
        },

        "Peridot": {
            density: 0.045,
            dispersion: 0.35
        }

    };


    const settings = opticalSettings[name] ?? {

        density: 0.04,
        dispersion: 0.35

    };


    /* Faceted Gemstone Shader */

    const material = createDiamondMaterial(

        stone.geometry,

        {

            color: preset.color,

            absorption: preset.absorption,

            ior: preset.ior,

            density: settings.density,

            dispersion: settings.dispersion

        }

    );


    material.name = name;

    material.userData.gemstone = name;

    material.userData.diameterMm = size;

    return material;

}


/* Live Gemstone Replacement */

function applyGemstone(part, gemstone) {

    const stones = getStones(part);

    if (!stones.length) return;

    const replacements = [];

    try {

        for (const stone of stones) {

            const material = makeMaterial(
                stone,
                gemstone.name
            );

            replacements.push({
                stone,
                material
            });

        }

    } catch (error) {

        replacements.forEach(item => {
            item.material.dispose();
        });

        throw error;

    }


    const oldMaterials = new Set();

    for (const {stone, material} of replacements) {

        oldMaterials.add(stone.material);

        stone.material = material;

        stone.userData.gemstone =
            gemstone.name;

        stone.userData.gemstoneId =
            gemstone.id;

        if (stone.parent?.userData.gemstone) {

            stone.parent.userData.gemstone =
                gemstone.name;

        }

    }

    oldMaterials.forEach(material => {

        material.dispose();

    });


    part.gemstone = gemstone.name;

    part.gemstoneId = gemstone.id;

    part.mesh.userData.gemstone =
        gemstone.name;

    part.mesh.userData.gemstoneId =
        gemstone.id;


    console.log(
        "VALÉORIN | Gemstone updated:",
        part.name,
        gemstone.name
    );

}


/* =========================================
   RENDER GEMSTONE CONTROLS
   ========================================= */

export async function renderGemstoneControls(part) {

    activePart = part;

    const panel = document.getElementById(
        "gemstoneControls"
    );

    if (!panel) return;

    panel.replaceChildren();


    if (!part) {

        panel.textContent =
            "Select a ring to customise.";

        return;

    }


    const stones = getStones(part);


    /* Plain Metal Bands */

    if (!stones.length) {

        panel.textContent =
            "No editable gemstones on this design.";

        return;

    }


    try {

        await loadCatalogue();

        if (activePart !== part) return;

        panel.replaceChildren();


        /* Current Selection */

        const names = [

            ...new Set(

                stones.map(stone =>
                    stone.userData.gemstone
                )

            )

        ];

        const current =

            names.length === 1

                ? names[0]

                : "Mixed Gemstones";


        const heading =
            document.createElement("div");

        heading.className =
            "gemstone-heading";


        const title =
            document.createElement("span");

        title.textContent = current;


        const count =
            document.createElement("small");

        count.textContent =

            stones.length +

            (stones.length === 1
                ? " Stone"
                : " Stones");


        heading.append(title, count);

        panel.append(heading);


        /* Gemstone Grid */

        const grid =
            document.createElement("div");

        grid.className = "gemstone-grid";


        for (const gem of catalogue) {

            const button =
                document.createElement("button");

            button.type = "button";

            button.className =
                "gemstone-option";

            button.title = gem.name;

            button.setAttribute(
                "aria-label",
                gem.name
            );

            button.setAttribute(
                "aria-pressed",
                String(current === gem.name)
            );


            /* Gemstone Swatch */

            const swatch =
                document.createElement("span");

            swatch.className =
                "gemstone-swatch";

            swatch.style.setProperty(
                "--gem-color",
                gem.color
            );


            /* Gemstone Name */

            const name =
                document.createElement("span");

            name.className = "gemstone-name";

            name.textContent = gem.name;


            button.append(swatch, name);


            /* Missing Preset Protection */

            if (!Object.hasOwn(
                GEMSTONE_PRESETS,
                gem.name
            )) {

                button.disabled = true;

                button.title =
                    "Material unavailable";

            }


            /* Selection */

            button.onclick = () => {

                if (activePart !== part) return;

                try {

                    applyGemstone(part, gem);

                    renderGemstoneControls(part);

                } catch (error) {

                    console.error(error);

                    status.textContent =
                        "Unable to apply gemstone.";

                }

            };

            grid.append(button);

        }


        panel.append(grid);


        const status =
            document.createElement("p");

        status.className = "gemstone-status";

        status.setAttribute("role", "status");

        status.textContent =
            "Applies to all stones on this ring.";

        panel.append(status);


    } catch (error) {

        if (activePart !== part) return;

        console.error(error);

        panel.textContent =
            "Unable to load gemstones.";

    }

}