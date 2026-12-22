/* =========================================
   VALÉORIN — INTERACTIVE CAMERA CONTROLS
   ========================================= */

import { OrbitControls } from
    "three/addons/controls/OrbitControls.js";


export function createStudioControls(

    camera,
    renderer

) {

    const controls = new OrbitControls(

        camera,

        renderer.domElement

    );


    /* =====================================
       ROTATION SETTINGS
       ===================================== */

    controls.enableRotate = true;

    controls.rotateSpeed = 0.75;

    controls.minPolarAngle = 0;

    controls.maxPolarAngle = Math.PI;

    controls.minAzimuthAngle = -Infinity;

    controls.maxAzimuthAngle = Infinity;


    /* Smooth Movement */

    controls.enableDamping = true;

    controls.dampingFactor = 0.07;


    /* =====================================
       ZOOM SETTINGS
       ===================================== */

    controls.enableZoom = true;

    controls.zoomSpeed = 0.85;

    controls.minDistance = 15;

    controls.maxDistance = 110;


    /* Keep Jewellery Centred */

    controls.enablePan = false;

    controls.target.set(0, 0, 0);


    /* =====================================
       AUTOMATIC ROTATION
       ===================================== */

    controls.autoRotate = false;

    controls.autoRotateSpeed = 1.5;


    /* Save Initial Camera Position */

    controls.update();

    controls.saveState();


    console.log(
        "VALÉORIN | Orbit controls ready"
    );

    return controls;

}


/* =========================================
   CONNECT CAMERA TOOLBAR
   ========================================= */

export function setupCameraToolbar(

    controls,
    camera

) {

    const rotateBtn =
        document.getElementById("rotateBtn");

    const zoomInBtn =
        document.getElementById("zoomInBtn");

    const zoomOutBtn =
        document.getElementById("zoomOutBtn");

    const resetViewBtn =
        document.getElementById("resetViewBtn");

    const fullscreenBtn =
        document.getElementById("fullscreenBtn");

    const viewport =
        document.querySelector(".viewport-panel");


    /* Enable Toolbar */

    rotateBtn.disabled = false;

    zoomInBtn.disabled = false;

    zoomOutBtn.disabled = false;

    resetViewBtn.disabled = false;

    fullscreenBtn.disabled =
        !document.fullscreenEnabled;


    /* =====================================
       AUTO ROTATE BUTTON
       ===================================== */

    rotateBtn.setAttribute(
        "aria-pressed",
        "false"
    );

    rotateBtn.onclick = () => {

        controls.autoRotate =
            !controls.autoRotate;

        rotateBtn.setAttribute(

            "aria-pressed",

            String(controls.autoRotate)

        );

        rotateBtn.setAttribute(

            "aria-label",

            controls.autoRotate

                ? "Stop automatic rotation"

                : "Start automatic rotation"

        );

    };


    /* =====================================
       CAMERA ZOOM
       ===================================== */

    function changeZoom(multiplier) {

        const direction = camera.position

            .clone()

            .sub(controls.target);


        const currentDistance =
            direction.length();


        const newDistance = Math.max(

            controls.minDistance,

            Math.min(

                controls.maxDistance,

                currentDistance * multiplier

            )

        );


        direction.normalize();

        direction.multiplyScalar(newDistance);

        camera.position

            .copy(controls.target)

            .add(direction);

        controls.update();

    }


    /* Zoom In */

    zoomInBtn.onclick = () => {

        changeZoom(0.85);

    };


    /* Zoom Out */

    zoomOutBtn.onclick = () => {

        changeZoom(1 / 0.85);

    };


    /* =====================================
       RESET CAMERA
       ===================================== */

    resetViewBtn.onclick = () => {

        controls.autoRotate = false;

        rotateBtn.setAttribute(

            "aria-pressed",

            "false"

        );

        rotateBtn.setAttribute(

            "aria-label",

            "Start automatic rotation"

        );

        controls.reset();

        controls.update();

    };


    /* =====================================
       FULLSCREEN MODE
       ===================================== */

    fullscreenBtn.onclick = async () => {

        try {

            if (!document.fullscreenElement) {

                await viewport.requestFullscreen();

            } else {

                await document.exitFullscreen();

            }

        } catch (error) {

            console.error(

                "Fullscreen unavailable:",

                error

            );

        }

    };


    /* Fullscreen Icon Update */

    function updateFullscreenIcon() {

        const active =
            document.fullscreenElement === viewport;

        fullscreenBtn.innerHTML = active

            ? '<i data-lucide="minimize"></i>'

            : '<i data-lucide="maximize"></i>';


        fullscreenBtn.setAttribute(

            "aria-label",

            active

                ? "Exit fullscreen"

                : "Enter fullscreen"

        );

        window.lucide?.createIcons();

    }

    document.addEventListener(

        "fullscreenchange",

        updateFullscreenIcon

    );


    console.log(
        "VALÉORIN | Camera toolbar connected"
    );


    /* Cleanup */

    return () => {

        document.removeEventListener(

            "fullscreenchange",

            updateFullscreenIcon

        );

        rotateBtn.onclick = null;

        zoomInBtn.onclick = null;

        zoomOutBtn.onclick = null;

        resetViewBtn.onclick = null;

        fullscreenBtn.onclick = null;

    };

}