/* =========================================
   VALÉORIN — GEMSTONE MATERIAL ENGINE
   ========================================= */

import * as THREE from "three";


/* =========================================
   GEMSTONE PRESETS
   ========================================= */

export const GEMSTONE_PRESETS = {

        "Champagne Diamond": {

        color: 0xe8c397,
        absorption: 0xb98245,
        ior: 2.417,
        transmission: 0.92,
        roughness: 0.02,
        dispersion: 0.11,
        attenuationDistance: 8

    },

    "Yellow Sapphire": {

        color: 0xffda55,
        absorption: 0xe9a400,
        ior: 1.77,
        transmission: 0.89,
        roughness: 0.025,
        dispersion: 0.035,
        attenuationDistance: 5

    },

    "White Sapphire": {

        color: 0xf2f5ff,
        absorption: 0xe4ebff,
        ior: 1.77,
        transmission: 0.95,
        roughness: 0.02,
        dispersion: 0.035,
        attenuationDistance: 15

    },

    "Padparadscha Sapphire": {

        color: 0xff9b82,
        absorption: 0xef694c,
        ior: 1.77,
        transmission: 0.89,
        roughness: 0.025,
        dispersion: 0.035,
        attenuationDistance: 5

    },

    "Rose Quartz": {

        color: 0xf7c6d3,
        absorption: 0xed99b5,
        ior: 1.55,
        transmission: 0.65,
        roughness: 0.12,
        dispersion: 0.015,
        attenuationDistance: 4

    },

    "Tanzanite": {

        color: 0x7060db,
        absorption: 0x32228e,
        ior: 1.69,
        transmission: 0.85,
        roughness: 0.035,
        dispersion: 0.035,
        attenuationDistance: 4

    },

    "Blue Topaz": {

        color: 0x55cbfa,
        absorption: 0x1295dc,
        ior: 1.62,
        transmission: 0.93,
        roughness: 0.025,
        dispersion: 0.025,
        attenuationDistance: 7

    },

    "Peridot": {

        color: 0xb2d945,
        absorption: 0x719b12,
        ior: 1.67,
        transmission: 0.88,
        roughness: 0.035,
        dispersion: 0.035,
        attenuationDistance: 5

    },

    "Moissanite": {

        color: 0xf3fffd,
        absorption: 0xdffaff,
        ior: 2.65,
        transmission: 0.96,
        roughness: 0.015,
        dispersion: 0.20,
        attenuationDistance: 25

    },

    "Diamond": {

        color: 0xffffff,
        absorption: 0xf5faff,
        ior: 2.417,
        transmission: 0.97,
        roughness: 0.015,
        dispersion: 0.12,
        attenuationDistance: 30

    },

    "Blue Diamond": {

        color: 0xbce6ff,
        absorption: 0x7dbce8,
        ior: 2.417,
        transmission: 0.94,
        roughness: 0.02,
        dispersion: 0.11,
        attenuationDistance: 8

    },
    "Pink Diamond": {

        color: 0xffd5e5,
        absorption: 0xff89ba,
        ior: 2.417,
        transmission: 0.94,
        roughness: 0.02,
        dispersion: 0.11,
        attenuationDistance: 8

    },

    "Yellow Diamond": {

        color: 0xffe493,
        absorption: 0xffc329,
        ior: 2.417,
        transmission: 0.94,
        roughness: 0.02,
        dispersion: 0.11,
        attenuationDistance: 8

    },

    "Black Diamond": {

        color: 0x24252c,
        absorption: 0x09090c,
        ior: 2.417,
        transmission: 0.03,
        roughness: 0.08,
        dispersion: 0.01,
        attenuationDistance: 1

    },

    "Blue Sapphire": {

        color: 0x4268eb,
        absorption: 0x092aaf,
        ior: 1.77,
        transmission: 0.88,
        roughness: 0.025,
        dispersion: 0.035,
        attenuationDistance: 4

    },

    "Pink Sapphire": {

        color: 0xff72b1,
        absorption: 0xdb005e,
        ior: 1.77,
        transmission: 0.88,
        roughness: 0.025,
        dispersion: 0.035,
        attenuationDistance: 4

    },

    "Emerald": {

        color: 0x25cf83,
        absorption: 0x00723e,
        ior: 1.58,
        transmission: 0.82,
        roughness: 0.035,
        dispersion: 0.025,
        attenuationDistance: 4

    },

    "Ruby": {

        color: 0xf23b5b,
        absorption: 0x99001f,
        ior: 1.77,
        transmission: 0.86,
        roughness: 0.025,
        dispersion: 0.035,
        attenuationDistance: 4

    },

    "Amethyst": {

        color: 0xb279ee,
        absorption: 0x7125ad,
        ior: 1.55,
        transmission: 0.9,
        roughness: 0.03,
        dispersion: 0.025,
        attenuationDistance: 5

    },

    "Aquamarine": {

        color: 0x95ebff,
        absorption: 0x4fc9eb,
        ior: 1.58,
        transmission: 0.94,
        roughness: 0.02,
        dispersion: 0.025,
        attenuationDistance: 9

    },

    "Morganite": {

        color: 0xffc1b1,
        absorption: 0xf59682,
        ior: 1.58,
        transmission: 0.92,
        roughness: 0.025,
        dispersion: 0.025,
        attenuationDistance: 9

    },

    "Citrine": {

        color: 0xffcc53,
        absorption: 0xe88a13,
        ior: 1.55,
        transmission: 0.88,
        roughness: 0.03,
        dispersion: 0.025,
        attenuationDistance: 6

    },

    "Garnet": {

        color: 0xb52942,
        absorption: 0x630017,
        ior: 1.76,
        transmission: 0.78,
        roughness: 0.035,
        dispersion: 0.03,
        attenuationDistance: 3

    },

    "Jade": {

        color: 0x39b86c,
        absorption: 0x167b45,
        ior: 1.66,
        transmission: 0.22,
        roughness: 0.19,
        dispersion: 0,
        attenuationDistance: 2

    },

    "Opal": {

        color: 0xe2f2ed,
        absorption: 0xb6deda,
        ior: 1.45,
        transmission: 0.32,
        roughness: 0.16,
        dispersion: 0.06,
        attenuationDistance: 3

    },

    "Pearl": {

        color: 0xfff1df,
        absorption: 0xffedd6,
        ior: 1.53,
        transmission: 0.04,
        roughness: 0.23,
        dispersion: 0,
        attenuationDistance: 2

    }

};


/* =========================================
   CREATE GEMSTONE MATERIAL
   ========================================= */

export function createGemstoneMaterial(

    gemstoneName = "Diamond",

    diameterMm = 6.5

) {

    if (!Object.hasOwn(
        GEMSTONE_PRESETS,
        gemstoneName
    )) {

        throw new Error(
            `Unknown gemstone: ${gemstoneName}`
        );

    }

    if (

        !Number.isFinite(diameterMm) ||

        diameterMm <= 0

    ) {

        throw new Error(
            "Invalid gemstone size."
        );

    }

    const preset =
        GEMSTONE_PRESETS[gemstoneName];


    /* Physical Material */

    const material =
        new THREE.MeshPhysicalMaterial({

            color: preset.color,

            metalness: 0,

            roughness: preset.roughness,

            transmission: preset.transmission,

            thickness: diameterMm * 0.6,

            ior: preset.ior,

            dispersion: preset.dispersion,

            attenuationColor:
                new THREE.Color(
                    preset.absorption
                ),

            attenuationDistance:
                preset.attenuationDistance,

            specularIntensity: 1,

            specularColor:
                new THREE.Color(0xffffff),

            envMapIntensity: 1.5,

            transparent: false,

            opacity: 1,

            side: THREE.FrontSide

        });


    /* Pearl and Opal Surface */

    if (

        gemstoneName === "Pearl" ||

        gemstoneName === "Opal"

    ) {

        material.iridescence = 0.35;

        material.iridescenceIOR = 1.35;

        material.iridescenceThicknessRange = [
            100,
            450
        ];

    }


    /* Material Metadata */

    material.name = gemstoneName;

    material.userData = {

        gemstone: gemstoneName,

        diameterMm,

        ior: preset.ior

    };


    return material;

}


/* =========================================
   CHANGE GEMSTONE
   ========================================= */

export function updateGemstoneMaterial(

    mesh,

    gemstoneName,

    diameterMm = 6.5

) {

    if (!mesh?.isMesh) {

        throw new Error(
            "Invalid gemstone mesh."
        );

    }

    const newMaterial =
        createGemstoneMaterial(

            gemstoneName,

            diameterMm

        );

    const oldMaterial = mesh.material;

    mesh.material = newMaterial;

    oldMaterial.dispose();

    return newMaterial;

}


/* =========================================
   AVAILABLE GEMSTONES
   ========================================= */

export function getAvailableGemstones() {

    return Object.keys(
        GEMSTONE_PRESETS
    );

}