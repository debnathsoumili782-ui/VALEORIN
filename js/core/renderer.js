/* =========================================
   VALÉORIN — WEBGL RENDERER
   ========================================= */

import * as THREE from "three";


/* Create Renderer */

export function createRenderer(container) {

    if (!container) {

        throw new Error(
            "Studio canvas container not found."
        );

    }

    const renderer = new THREE.WebGLRenderer({

        antialias: true,

        alpha: true,

        powerPreference: "high-performance",

        preserveDrawingBuffer: false

    });


    /* Display Resolution */

    renderer.setPixelRatio(

        Math.min(
            window.devicePixelRatio || 1,
            2
        )

    );


    /* Colour Management */

    renderer.outputColorSpace =
        THREE.SRGBColorSpace;


    /* Cinematic Tone Mapping */

    renderer.toneMapping =
        THREE.ACESFilmicToneMapping;

    renderer.toneMappingExposure = 0.95;


    /* Shadow Quality */

    renderer.shadowMap.enabled = true;

    renderer.shadowMap.type =
        THREE.PCFSoftShadowMap;


    /* Transparent Background */

    renderer.setClearColor(
        0x000000,
        0
    );


    /* Canvas Configuration */

    const canvas = renderer.domElement;

    canvas.id = "jewelleryCanvas";

    canvas.setAttribute(
        "aria-label",
        "Interactive 3D jewellery preview"
    );

    canvas.style.display = "block";

    canvas.style.width = "100%";

    canvas.style.height = "100%";


    /* Initial Canvas Size */

    const width = Math.max(
        container.clientWidth,
        1
    );

    const height = Math.max(
        container.clientHeight,
        1
    );

    renderer.setSize(
        width,
        height,
        false
    );


    /* Attach Canvas */

    container.appendChild(canvas);


    console.log(
        `VALÉORIN | Three.js r${THREE.REVISION}`
    );

    console.log(
        "WebGL Renderer initialized successfully"
    );

    return renderer;

}


/* =========================================
   RESPONSIVE RENDERING
   ========================================= */

export function observeRendererSize(
    container,
    renderer,
    camera
) {

    function resize() {

        const width = container.clientWidth;

        const height = container.clientHeight;

        if (width <= 0 || height <= 0) {
            return;
        }

        renderer.setPixelRatio(

            Math.min(
                window.devicePixelRatio || 1,
                2
            )

        );

        renderer.setSize(
            width,
            height,
            false
        );

        camera.aspect = width / height;

        camera.updateProjectionMatrix();

    }


    const observer = new ResizeObserver(
        resize
    );

    observer.observe(container);

    resize();


    /* Cleanup */

    return () => {

        observer.disconnect();

    };

}


/* =========================================
   RENDERER CLEANUP
   ========================================= */

export function disposeRenderer(renderer) {

    if (!renderer) {
        return;
    }

    renderer.setAnimationLoop(null);

    renderer.dispose();

    renderer.domElement.remove();

}