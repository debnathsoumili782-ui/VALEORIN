/* =========================================
   VALÉORIN — RING BUILDER
   ========================================= */

import * as THREE from "three";

import {

    createRingGeometry,

    DEFAULT_RING

} from "../../geometry/ring-band.js";

import {

    createMetalMaterial

} from "../../materials/metal.js";


/* =========================================
   CREATE RING
   ========================================= */

export function createRing(options = {}) {

    const config = {

        ...DEFAULT_RING,

        metal: "Yellow Gold",

        ...options

    };


    /* Ring Group */

    const ring = new THREE.Group();

    ring.name = "ValeorinRing";


    /* Geometry */

    const geometry =
        createRingGeometry(config);


    /* Metal */

    const material =
        createMetalMaterial(config.metal);


    /* Create Physical Mesh */

    const band = new THREE.Mesh(

        geometry,

        material

    );

    band.name = "RingBand";

    band.castShadow = true;

    band.receiveShadow = true;


    /* Assemble Ring */

    ring.add(band);


    /* Store Configuration */

    ring.userData = {

        type: "ring",

        configuration: {

            ...config,

            ...geometry.userData

        }

    };

    return ring;

}


/* =========================================
   REMOVE AND DISPOSE RING
   ========================================= */

export function disposeRing(ring) {

    ring.traverse(object => {

        if (!object.isMesh) {
            return;
        }

        object.geometry?.dispose();

        if (Array.isArray(object.material)) {

            object.material.forEach(

                material => material.dispose()

            );

        } else {

            object.material?.dispose();

        }

    });

    ring.removeFromParent();

}