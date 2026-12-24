/* VALEORIN HINGED */
const locketMode = new URLSearchParams(location.search).has('locket');
/* =========================================
   VALÉORIN — 3D STUDIO APPLICATION
   ========================================= */

import { initLibrary } from "./library.js?v=stones2";
import { connectStack } from "./stack-manager.js?v=fidelity1";
import { createDiamondGlow } from
    "../lighting/diamond-glow.js";

/* =========================================
   STUDIO STATE
   ========================================= */

const studio = {

    scene: null,

    camera: null,

    renderer: null,

    controls: null,

    lighting: null,

    jewelleryGroup: null,

    currentRing: null,

    selectedDesign: null,

    ready: false

};


/* =========================================
   DOM ELEMENTS
   ========================================= */

const container =
    document.getElementById("studioCanvas");

const emptyState =
    document.getElementById("viewportEmpty");

const designTitle =
    document.getElementById("designTitle");

const selectedRingName =
    document.getElementById("selectedRingName");

const stackCount =
    document.getElementById("stackCount");


/* =========================================
   LOAD 3D ENGINE
   ========================================= */

async function initializeEngine() {

    try {

        emptyState.querySelector("h2").textContent =
            "Preparing your studio";

        emptyState.querySelector("p").textContent =
            "Loading 3D rendering engine…";


        /* Load Modules */

        const [

            THREE,

            rendererModule,

            sceneModule,

            cameraModule,

            lightingModule,

            ringModule,

            controlsModule

        ] = await Promise.all([

            import("three"),

            import("../core/renderer.js"),

            import("../core/scene.js"),

            import("../core/camera.js"),

            import("../lighting/studio-lighting.js"),

            import("../jewellery/rings/ring-builder.js"),

            import("./controls.js")

        ]);


        /* =================================
           RENDERER
           ================================= */

        studio.renderer =
            rendererModule.createRenderer(
                container
            );


        /* =================================
           SCENE
           ================================= */

        const sceneData =
            sceneModule.createScene();

        studio.scene =
            sceneData.scene;

        studio.jewelleryGroup =
            sceneData.jewelleryGroup;


        /* =================================
           CAMERA
           ================================= */

        studio.camera =
            cameraModule.createCamera(
                container
            );


        /* =================================
           LIGHTING
           ================================= */

        studio.lighting =
            lightingModule.setupStudioLighting(

                studio.scene,

                studio.renderer,

                sceneData.lightingGroup

            );


        /* =================================
           CAMERA CONTROLS
           ================================= */

        studio.controls =
            controlsModule.createStudioControls(

                studio.camera,

                studio.renderer

            );


        const cleanupToolbar =
            controlsModule.setupCameraToolbar(

                studio.controls,

                studio.camera

            );


        /* =================================
           RESPONSIVE RENDERER
           ================================= */

        const cleanupResize =
            rendererModule.observeRendererSize(

                container,

                studio.renderer,

                studio.camera

            );


        /* =================================
           FIRST PARAMETRIC GOLD RING
           ================================= */

        if (locketMode) {
            const {connectLocket} = await import("./lockets.js?v=ks24");
            const locket = await connectLocket(studio);
            emptyState.hidden = true;
            studio.ready = true;
            const timer = new THREE.Clock();
            studio.renderer.setAnimationLoop(() => {
                const dt = Math.min(timer.getDelta(), 0.1);
                locket.tick(dt);
                studio.controls.update(dt);
                studio.renderer.render(studio.scene, studio.camera);
            });
            window.addEventListener("pagehide", event => {
                if(event.persisted)return;
                studio.renderer.setAnimationLoop(null);
                cleanupToolbar();
                cleanupResize();
                studio.controls.dispose();
                locket.dispose();
                studio.lighting.dispose();
                rendererModule.disposeRenderer(studio.renderer);
            });
            return;
        }
        const ring = ringModule.createRing({

            innerDiameterMm: 17.3,

            bandWidthMm: 2.0,

            bandThicknessMm: 1.6,

            edgeRadiusMm: 0.35,

            radialSegments: 192,

            cornerSegments: 12,

            metal: "Yellow Gold"

        });


        /* Presentation Angle */

        ring.rotation.x = 0.35;

        ring.rotation.z = -0.18;


        studio.jewelleryGroup.add(ring);

        studio.currentRing = ring;


        /* =================================
           INITIAL DISPLAY
           ================================= */

        designTitle.textContent =
            "Classic Gold Band";

        selectedRingName.textContent =
            "Classic Gold Band";

        stackCount.textContent =
            "1 Ring";


        /* =================================
           RENDER LOOP
           ================================= */
        const diamondGlow = createDiamondGlow(
            studio.renderer
        );
        const clock = new THREE.Clock();

        function animate() {

            const delta = Math.min(

                clock.getDelta(),

                0.1

            );

            studio.controls.update(delta);

            diamondGlow.render(

                studio.scene,

                studio.camera

            );

        }


        /* Initial Render */

        studio.renderer.render(

            studio.scene,

            studio.camera

        );

        emptyState.hidden = true;

        studio.ready = true;
        studio.stackManager = connectStack(studio);

        studio.renderer.setAnimationLoop(
            animate
        );


        /* =================================
           SUCCESS LOG
           ================================= */

        console.log(
            "VALÉORIN | 3D Studio Ready"
        );

        console.log(
            "Ring dimensions:",
            ring.userData.configuration
        );


        /* =================================
           RESOURCE CLEANUP
           ================================= */

        window.addEventListener(

            "pagehide",

            event => {

                if (event.persisted) {
                    return;
                }

                studio.renderer.setAnimationLoop(
                    null
                );

                cleanupToolbar();

                cleanupResize();

                studio.controls.dispose();

                studio.stackManager?.dispose();

                diamondGlow.dispose();

                studio.lighting.dispose();

                rendererModule.disposeRenderer(
                    studio.renderer
                );

            }

        );


    } catch (error) {

        studio.ready = false;

        console.error(

            "VALÉORIN | Engine initialization failed:",

            error

        );

        if (studio.renderer) {

            studio.renderer.setAnimationLoop(null);

            studio.renderer.domElement.remove();

            studio.renderer.dispose();

        }

        emptyState.hidden = false;

        emptyState.querySelector("h2").textContent =
            "3D Studio Unavailable";

        emptyState.querySelector("p").textContent =
            error.message;

    }

}


/* =========================================
   LIBRARY DESIGN SELECTION
   ========================================= */

document.addEventListener(

    "valeorin:design-selected",

    event => {

        const { design } = event.detail;

        studio.selectedDesign = design;

        console.log(

            "VALÉORIN | Selected Design:",

            design

        );

        if (studio.ready && studio.stackManager) {

            studio.stackManager.select(design);

        }

    }

);


/* =========================================
   START APPLICATION
   ========================================= */

async function startStudio() {

    console.log(
        "VALÉORIN | Starting Studio..."
    );


    /* Library and Engine Load Independently */

    await Promise.allSettled([

        (locketMode ? Promise.resolve() : initLibrary()).catch(error => {

            console.error(
                "Library initialization failed:",
                error
            );

            document.getElementById(
                "libraryStatus"
            ).textContent =
                "Unable to load library.";

        }),

        initializeEngine()

    ]);

}


startStudio();