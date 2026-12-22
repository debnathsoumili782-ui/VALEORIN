/* =========================================
   VALÉORIN — JEWELLERY PHOTOGRAPHY STUDIO
   ========================================= */

import * as THREE from "three";
import { HDRLoader } from
    "three/addons/loaders/HDRLoader.js";
import { setDiamondEnvironment } from
    "../materials/diamond.js";

export function setupStudioLighting(
    scene,
    renderer,
    lightingGroup
) {

    /* =====================================
       REFLECTION ENVIRONMENT
       ===================================== */

    const environment = new THREE.Scene();

    environment.background =
        new THREE.Color(0x252825);


    /* Photography Softbox Generator */

    function createSoftbox(

        width,
        height,
        position,
        intensity,
        color = 0xffffff

    ) {

        const geometry =
            new THREE.PlaneGeometry(
                width,
                height
            );

        const material =
            new THREE.MeshBasicMaterial({

                color: new THREE.Color(color)
                    .multiplyScalar(intensity),

                side: THREE.DoubleSide,

                toneMapped: false

            });

        const softbox =
            new THREE.Mesh(
                geometry,
                material
            );

        softbox.position.set(...position);

        softbox.lookAt(0, 0, 0);

        environment.add(softbox);

    }


    /* Main Overhead Softbox */

    createSoftbox(

        12,
        5,

        [0, 8, 2],

        3.5,

        0xfff4df

    );


    /* Left Vertical Reflection */

    createSoftbox(

        2.5,
        12,

        [-7, 1, 3],

        4.0

    );


    /* Right Vertical Reflection */

    createSoftbox(

        2,
        10,

        [7, 2, -2],

        3.2,

        0xffe6bb

    );


    /* Rear Highlight */

    createSoftbox(

        10,
        2,

        [0, 3, -8],

        4.5

    );


    /* Front Fill Reflection */

    createSoftbox(

        8,
        3,

        [0, 1, 8],

        1.6

    );


    /* Lower Reflection */

    createSoftbox(

        10,
        5,

        [0, -7, 2],

        0.65,

        0xffe5bc

    );


    /* =====================================
       DARK REFLECTION CARDS
       ===================================== */

    createSoftbox(

        3,
        9,

        [-5, 0, -5],

        0.025

    );

    createSoftbox(

        3,
        9,

        [5, 0, 5],

        0.035

    );


    /* =====================================
       GENERATE ENVIRONMENT MAP
       ===================================== */

    const pmremGenerator =
        new THREE.PMREMGenerator(renderer);

    const environmentMap =
        pmremGenerator.fromScene(

            environment,

            0.015,

            0.1,

            100

        );

    scene.environment =
        environmentMap.texture;

    scene.environmentIntensity = 1.0;
    /* =========================================
       REAL HDRI ENVIRONMENT
       ========================================= */

    let hdrTexture = null;
    let disposed = false;

    const hdrLoader = new HDRLoader();

    hdrLoader.load(

        new URL(
            "../../assets/hdr/jewellery-studio.hdr",
            import.meta.url
        ).href,

        texture => {

            if (disposed) {
                texture.dispose();
                return;
            }

            texture.mapping =
                THREE.EquirectangularReflectionMapping;

            hdrTexture = texture;

            scene.environment = texture;
            setDiamondEnvironment(texture);

            console.log(
                "VALÉORIN | Diamond HDRI Refraction Ready"
            );

            scene.environmentIntensity = 0.68;

            scene.environmentRotation.y =
                Math.PI * 0.25;

            console.log(
                "VALÉORIN | HDRI Environment Ready"
            );

        },

        undefined,

        error => {

            console.warn(
                "HDRI unavailable. Using studio softboxes.",
                error
            );

        }

    );


    /* Dispose Temporary Environment */

    environment.traverse(object => {

        if (object.isMesh) {

            object.geometry.dispose();

            object.material.dispose();

        }

    });

    pmremGenerator.dispose();


    /* =====================================
       DIRECT LIGHTING
       ===================================== */

    const keyLight =
        new THREE.DirectionalLight(

            0xfff1d8,
            1.2

        );

    keyLight.position.set(25, 35, 30);

    lightingGroup.add(keyLight);


    const fillLight =
        new THREE.DirectionalLight(

            0xe7efff,
            0.65

        );

    fillLight.position.set(-25, 10, 20);

    lightingGroup.add(fillLight);


    const rimLight =
        new THREE.DirectionalLight(

            0xffdfae,
            1.4

        );

    rimLight.position.set(10, 25, -30);

    lightingGroup.add(rimLight);


    const topLight =
        new THREE.DirectionalLight(

            0xffffff,
            0.8

        );

    topLight.position.set(0, 40, 5);

    lightingGroup.add(topLight);


    /* Soft Ambient */

    const ambientLight =
        new THREE.AmbientLight(

            0xffffff,
            0.12

        );

    lightingGroup.add(ambientLight);


    console.log(
        "VALÉORIN | Jewellery photography lighting ready"
    );


    return {

        keyLight,
        fillLight,
        rimLight,
        topLight,
        ambientLight,
        environmentMap,

        dispose() {

            disposed = true;

            setDiamondEnvironment(null);

            hdrTexture?.dispose();

            scene.environment = null;

            environmentMap.dispose();

            lightingGroup.clear();

        }

    };

}