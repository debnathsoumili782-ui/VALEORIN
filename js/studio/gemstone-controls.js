/* =========================================
   VALÉORIN — GEMSTONE CUSTOMIZATION
   ========================================= */

import {
    createGemstoneMaterial,
    GEMSTONE_PRESETS
} from "../materials/gemstone.js?v=stones2";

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
                "../../data/studio/gemstones.json?v=stones2",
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

export function getStones(part) {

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

        cut === "heart" || cut === "cabochon" ||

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

        "Blue Diamond": {
            density: 0.022,
            dispersion: 0.95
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

export function applyGemstone(part, gemstone, index) {
    const all = getStones(part);
    const stones = index === "all" ? all : [all[index ?? 0]].filter(Boolean);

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

    const live = new Set();
    part.mesh.traverse(o=>{
        if(o.material) for(const m of [o.material].flat())live.add(m);
    });
    oldMaterials.forEach(m=>{if(!live.has(m))m.dispose()});
    const uniform=all.every(s=>s.userData.gemstone===gemstone.name);
    part.mesh.userData.gemstone=part.gemstone=uniform?gemstone.name:null;
    part.mesh.userData.gemstoneId=part.gemstoneId=uniform?gemstone.id:null;
}

export function restoreStones(before,after){
    const old=getStones(before);
    const now=getStones(after);
    old.forEach((o,i)=>{
        if(o.userData.gemstoneId && now[i]){
            applyGemstone(after,{name:o.userData.gemstone,id:o.userData.gemstoneId},i);
        }
    });
}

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


        if(part.stoneIndex!=="all"&&!stones[part.stoneIndex])part.stoneIndex=0;
        if(stones.length===1)part.stoneIndex=0;
        if(stones.length>1){
            const picker=document.createElement("select");
            picker.setAttribute("aria-label","Choose a stone");
            picker.id="stonePicker";
            picker.style.cssText="display:block;width:100%;min-width:0;padding:10px 7px;background:#05251d;color:#f9e8c0;border:1px solid #9e8248;border-radius:9px;margin-bottom:8px;font-size:13px";
            stones.forEach((stone,i)=>{
                const d=stone.userData;
                const role=d.role==="centre"||d.role==="center"?"Centre · ":"";
                picker.add(new Option((i+1)+" · "+role+(d.cut||"Stone")+" · "+d.gemstone,i));
            });
            picker.add(new Option("All stones on this ring","all"));
            picker.value=String(part.stoneIndex);
            picker.onchange=()=>{
                part.stoneIndex=picker.value==="all"?"all":Number(picker.value);
                renderGemstoneControls(part).then(()=>panel.querySelector("select")?.focus({preventScroll:true}));
            };
            panel.append(picker);
        }
        const chosen=part.stoneIndex==="all"?stones:[stones[part.stoneIndex]];
        /* Current Selection */

        const names = [

            ...new Set(

                chosen.map(stone =>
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

                    applyGemstone(part, gem, part.stoneIndex);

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
            part.stoneIndex==="all"?"All stones will change together.":stones.length>1?"Only stone "+(part.stoneIndex+1)+" will change. Tap a stone in the 3D view to select it.":"Only this stone will change.";

        panel.append(status);


    } catch (error) {

        if (activePart !== part) return;

        console.error(error);

        panel.textContent =
            "Unable to load gemstones.";

    }

}