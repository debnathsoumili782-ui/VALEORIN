/* =========================================
   VALÉORIN — SUNBURST CROWN RING
   ========================================= */

import * as T from "three";

import { createMetalMaterial }
    from "../materials/metal.js";

import { createDiamondMaterial }
    from "../materials/diamond.js";


export function createSunburst(
    diameter,
    faceted
) {

    const mesh = new T.Group();

    mesh.name = "Sunburst";

    const metal =
        createMetalMaterial("Rose Gold");

    const radius = diameter / 2 + 0.8;

    const halfSpan = Math.min(
        5.35,
        radius * 0.7
    );

    const depth = 2.8;

    const gap = Math.asin(
        halfSpan / radius
    );

    const archRadius =

        (halfSpan * halfSpan + depth * depth)

        / (2 * depth);

    const archAngle = Math.asin(
        halfSpan / archRadius
    );


    /* Metal Component */

    function addMetal(geometry, parent = mesh) {

        const object = new T.Mesh(
            geometry,
            metal.clone()
        );

        parent.add(object);

        return object;

    }


    /* =====================================
       OPEN-ENDED MAIN RING
       ===================================== */

    const bandGeometry = new T.TorusGeometry(

        radius,

        0.8,

        32,

        240,

        Math.PI * 2 - gap * 2

    );

    bandGeometry.rotateZ(
        -Math.PI / 2 + gap
    );

    bandGeometry.rotateX(
        -Math.PI / 2
    );

    const band = addMetal(bandGeometry);

    band.name = "OpenSunburstBand";


    /* Rounded Shoulder Ends */

    for (const direction of [-1, 1]) {

        const shoulder = addMetal(

            new T.SphereGeometry(
                0.8,
                32,
                24
            )

        );

        shoulder.position.set(

            direction * halfSpan,

            0,

            radius * Math.cos(gap)

        );

        shoulder.name = "SunburstShoulder";

    }


    /* =====================================
       SEPARATE GOLD ARCH
       ===================================== */

    function archPoint(angle) {

        const x =
            archRadius * Math.sin(angle);

        const y =

            archRadius *
            (1 - Math.cos(angle)) -

            depth;

        const z = Math.sqrt(

            Math.max(
                0,
                radius * radius - x * x
            )

        );

        return new T.Vector3(x, y, z);

    }


    const archPoints = [];

    for (let i = 0; i <= 100; i++) {

        const angle =

            -archAngle +

            (2 * archAngle * i / 100);

        archPoints.push(
            archPoint(angle)
        );

    }


    const archCurve =
        new T.CatmullRomCurve3(archPoints);

    const arch = addMetal(

        new T.TubeGeometry(

            archCurve,

            120,

            0.34,

            20,

            false

        )

    );

    arch.name = "SunburstDiamondArch";


    /* =====================================
       SEVEN MARQUISE DIAMONDS
       ===================================== */

    const petals = [

        {
            width: 2.35,
            height: 5.15,
            tilt: 0
        },

        {
            width: 2.05,
            height: 4.35,
            tilt: 0.39
        },

        {
            width: 1.85,
            height: 3.80,
            tilt: 0.78
        },

        {
            width: 1.65,
            height: 3.20,
            tilt: 1.17
        }

    ];


    for (let i = -3; i <= 3; i++) {

        const config =
            petals[Math.abs(i)];

        const direction = Math.sign(i);

        const angle =
            archAngle * i / 3;

        const tilt =
            config.tilt * direction;

        const anchor =
            archPoint(angle);

        const w = config.width;
        const h = config.height;


        /* Individual Stone Setting */

        const setting = new T.Group();

        setting.name =
            "Marquise Setting " + (i + 4);

        setting.position.copy(anchor);

        setting.rotation.z = tilt;

        mesh.add(setting);


        /* Marquise Diamond */

        const geometry = faceted(

            "marquise",

            w,

            h

        );

        const material =
            createDiamondMaterial(geometry);

        const diamond = new T.Mesh(

            geometry,

            material

        );

        diamond.name =
            "Sunburst Diamond " + (i + 4);

        diamond.position.set(

            0,

            -h / 2 - 0.06,

            0.62

        );


        /* Gemstone Customization Support */

        diamond.userData = {

            isGemstone: true,

            gemstone: "Diamond",

            originalGemstone: "Diamond",

            cut: "marquise",

            widthMm: w,

            heightMm: h

        };

        setting.add(diamond);


        /* Hidden Gold Support */

        const support = addMetal(

            new T.CylinderGeometry(

                0.115,

                0.15,

                h,

                16

            ),

            setting

        );

        support.position.set(

            0,

            -h / 2,

            -0.08

        );


        /* Tip Prongs */

        for (const y of [-0.08, -h - 0.04]) {

            const prong = addMetal(

                new T.CylinderGeometry(

                    0.105,

                    0.12,

                    0.85,

                    16

                ),

                setting

            );

            prong.rotation.x =
                Math.PI / 2;

            prong.position.set(

                0,

                y,

                0.34

            );


            const tip = addMetal(

                new T.SphereGeometry(

                    0.135,

                    20,

                    16

                ),

                setting

            );

            tip.position.set(

                0,

                y,

                0.77

            );

        }

    }


    /* Stack Position Calculation */

    function bend(a) {

        const angle = Math.acos(

            T.MathUtils.clamp(
                Math.cos(a),
                -1,
                1
            )

        );

        if (angle >= gap) return 0;

        const x =
            radius * Math.sin(angle);

        return archRadius - depth -

            Math.sqrt(

                Math.max(

                    0,

                    archRadius * archRadius -
                    x * x

                )

            );

    }


    metal.dispose();


    return {

        mesh,

        name: "Sunburst",

        width: 1.6,

        bend,

        id: "band-sunburst",

        image:
            "../assets/images/collections/rings/bands/sunburst.webp"

    };

}