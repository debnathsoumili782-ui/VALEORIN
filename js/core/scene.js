/* =========================================
   VALÉORIN — 3D SCENE
   ========================================= */

import * as THREE from "three";


export function createScene() {

    const scene = new THREE.Scene();

    scene.name = "ValeorinStudio";

    // Preserve emerald CSS background

    scene.background = null;


    /* Jewellery Group */

    const jewelleryGroup = new THREE.Group();

    jewelleryGroup.name = "JewelleryGroup";

    scene.add(jewelleryGroup);


    /* Lighting Group */

    const lightingGroup = new THREE.Group();

    lightingGroup.name = "LightingGroup";

    scene.add(lightingGroup);


    console.log(
        "VALÉORIN | Scene initialized"
    );

    return {

        scene,
        jewelleryGroup,
        lightingGroup

    };

}