/* =========================================
   VALÉORIN — METAL MATERIAL ENGINE
   ========================================= */

import * as THREE from "three";


/* Metal Presets */

export const METAL_PRESETS = {

    "Yellow Gold": {

        color: 0xffbd52,
        metalness: 1.0,
        roughness: 0.095,
        envMapIntensity: 1.0

    },

    "Rose Gold": {

        color: 0xf2a087,
        metalness: 1.0,
        roughness: 0.10,
        envMapIntensity: 1.0

    },

    "White Gold": {

        color: 0xe6e3da,
        metalness: 1.0,
        roughness: 0.09,
        envMapIntensity: 1.0

    },

    "Platinum": {

        color: 0xc5cbd2,
        metalness: 1.0,
        roughness: 0.14,
        envMapIntensity: 1.0

    },

    "Silver": {

        color: 0xf2f3f5,
        metalness: 1.0,
        roughness: 0.10,
        envMapIntensity: 1.0

    },

    "Black Titanium": {

        color: 0x303137,
        metalness: 0.95,
        roughness: 0.22,
        envMapIntensity: 1.0

    }

};


/* =========================================
   CREATE METAL
   ========================================= */

export function createMetalMaterial(

    metalName = "Yellow Gold"

) {

    const preset = METAL_PRESETS[metalName];

    if (!preset) {

        throw new Error(
            `Unknown metal: ${metalName}`
        );

    }

    const material =
        new THREE.MeshPhysicalMaterial({

            color: preset.color,

            metalness: preset.metalness,

            roughness: preset.roughness,

            envMapIntensity:
                preset.envMapIntensity,

            side: THREE.FrontSide

        });

    material.name = metalName;

    material.userData.metal =
        metalName;

    return material;

}


/* =========================================
   CHANGE METAL IN REAL TIME
   ========================================= */

export function updateMetalMaterial(

    material,
    metalName

) {

    const preset = METAL_PRESETS[metalName];

    if (!preset) {

        throw new Error(
            `Unknown metal: ${metalName}`
        );

    }

    material.color.setHex(preset.color);

    material.metalness = preset.metalness;

    material.roughness = preset.roughness;

    material.envMapIntensity =
        preset.envMapIntensity;

    material.name = metalName;

    material.userData.metal = metalName;

}