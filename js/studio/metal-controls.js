/* =========================================
   VALÉORIN — METAL & PURITY CONTROLS
   ========================================= */

import {
    updateMetalMaterial
} from "../materials/metal.js";


const metals = {

    "Yellow Gold": {
        color: "#E8BD59",
        purity: ["14K", "18K", "22K"],
        defaultPurity: "18K"
    },

    "Rose Gold": {
        color: "#E7A48D",
        purity: ["14K", "18K", "22K"],
        defaultPurity: "18K"
    },

    "White Gold": {
        color: "#E4E3DF",
        purity: ["14K", "18K"],
        defaultPurity: "18K"
    },

    "Platinum": {
        color: "#C9D0D8",
        purity: ["950"],
        defaultPurity: "950"
    },

    "Silver": {
        color: "#F1F2F3",
        purity: ["925"],
        defaultPurity: "925"
    },

    "Black Titanium": {
        color: "#292B30",
        purity: ["Titanium"],
        defaultPurity: "Titanium"
    }

};
/* Purity Colour Presets */

const purityColors = {

    "Yellow Gold": {
        "14K": 0xffdfa1,
        "18K": 0xffcf73,
        "22K": 0xffbe38
    },

    "Rose Gold": {
        "14K": 0xe89b83,
        "18K": 0xf2ae94,
        "22K": 0xf5bd88
    },

    "White Gold": {
        "14K": 0xeeeef0,
        "18K": 0xe4e3df
    },

    "Platinum": {
        "950": 0xc9d0d8
    },

    "Silver": {
        "925": 0xf1f2f3
    },

    "Black Titanium": {
        "Titanium": 0x292b30
    }

};


/* Live Purity Update */

function applyPurity(part) {

    if (!part?.mesh) return;

    const colour =
        purityColors[part.metal]?.[part.purity];

    if (colour === undefined) return;

    part.mesh.traverse(object => {

        if (!object.isMesh) return;

        const materials = Array.isArray(
            object.material
        )
            ? object.material
            : [object.material];

        materials.forEach(material => {

            if (!material?.userData?.metal) {
                return;
            }

            material.color.setHex(colour);

            material.userData.purity =
                part.purity;

        });

    });

    part.mesh.userData.purity = part.purity;

}

/* Apply Metal */

function applyMetal(part, metalName) {

    if (!part?.mesh) return;

    part.mesh.traverse(object => {

        if (!object.isMesh) return;

        const materials = Array.isArray(
            object.material
        )
            ? object.material
            : [object.material];

        materials.forEach(material => {

            if (!material?.userData?.metal) {
                return;
            }

            updateMetalMaterial(
                material,
                metalName
            );

        });

    });

    part.metal = metalName;

    part.mesh.userData.metal = metalName;

}


/* Read Existing Metal */

function getMetal(part) {

    if (part.metal) return part.metal;

    let detected = null;

    part.mesh.traverse(object => {

        if (detected) return;

        if (object.material?.userData?.metal) {

            detected =
                object.material.userData.metal;

        }

    });

    return detected || "Yellow Gold";

}


/* Render Controls */

export function renderMetalControls(part) {

    const panel = document.getElementById(
        "metalControls"
    );

    if (!panel) return;

    panel.replaceChildren();

    if (!part) {

        panel.textContent =
            "Select a ring to customise.";

        return;

    }

    part.metal = getMetal(part);

    const preset = metals[part.metal];

    if (!preset) return;

    part.purity ??= preset.defaultPurity;
    applyPurity(part);


    /* Metal Selection */

    const label = document.createElement("p");

    label.className = "metal-label";
    label.textContent = "Select Metal";

    panel.append(label);


    const grid = document.createElement("div");

    grid.className = "metal-options";


    for (const [name, config] of
        Object.entries(metals)) {

        const button =
            document.createElement("button");

        button.type = "button";

        button.className = "metal-option";

        button.setAttribute(
            "aria-pressed",
            String(part.metal === name)
        );


        const swatch =
            document.createElement("span");

        swatch.className = "metal-swatch";

        swatch.style.background = `
            radial-gradient(
                circle at 30% 25%,
                #ffffff,
                ${config.color} 45%,
                #000000 180%
            )
        `;


        const text =
            document.createElement("span");

        text.textContent = name;

        button.append(swatch, text);


        button.onclick = () => {

            applyMetal(part, name);

            part.purity = config.defaultPurity;

            part.mesh.userData.purity =
                part.purity;

            renderMetalControls(part);

        };

        grid.append(button);

    }

    panel.append(grid);


    /* Purity Selection */

    const purityLabel =
        document.createElement("p");

    purityLabel.className = "metal-label";

    purityLabel.textContent = "Purity";

    panel.append(purityLabel);


    const purityGroup =
        document.createElement("div");

    purityGroup.className = "purity-options";


    for (const value of preset.purity) {

        const button =
            document.createElement("button");

        button.type = "button";

        button.className = "purity-option";

        button.textContent = value;

        button.setAttribute(
            "aria-pressed",
            String(part.purity === value)
        );


        button.onclick = () => {

            part.purity = value;

            part.mesh.userData.purity = value;

            renderMetalControls(part);

        };

        purityGroup.append(button);

    }

    panel.append(purityGroup);

}