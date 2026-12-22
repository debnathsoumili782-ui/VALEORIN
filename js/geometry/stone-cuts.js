/* =========================================
   VALÉORIN — GEMSTONE CUT ENGINE
   ========================================= */

import * as THREE from "three";


/* =========================================
   ROUND BRILLIANT DIAMOND
   ========================================= */

export function createRoundBrilliant(

    diameterMm = 6.5

) {

    if (

        !Number.isFinite(diameterMm) ||

        diameterMm <= 0

    ) {

        throw new Error(
            "Invalid gemstone diameter."
        );

    }


    /* Diamond Proportions */

    const radius = diameterMm / 2;

    const tableRadius = radius * 0.57;

    const crownHeight = diameterMm * 0.16;

    const pavilionDepth = diameterMm * 0.43;

    const girdleHeight = diameterMm * 0.025;


    const vertices = [];


    /* =====================================
       POINT GENERATOR
       ===================================== */

    function point(r, angle, height) {

        return new THREE.Vector3(

            Math.cos(angle) * r,

            height,

            Math.sin(angle) * r

        );

    }


    /* =====================================
       TRIANGLE GENERATOR
       ===================================== */

    function triangle(a, b, c) {

        const normal = new THREE.Vector3()

            .subVectors(b, a)

            .cross(

                new THREE.Vector3()
                    .subVectors(c, a)

            );


        const center = new THREE.Vector3()

            .add(a)

            .add(b)

            .add(c)

            .multiplyScalar(1 / 3);


        /* Ensure outward-facing normals */

        if (normal.dot(center) < 0) {

            [b, c] = [c, b];

        }


        vertices.push(

            a.x, a.y, a.z,

            b.x, b.y, b.z,

            c.x, c.y, c.z

        );

    }


    function quad(a, b, c, d) {

        triangle(a, b, c);

        triangle(a, c, d);

    }


    /* =====================================
       DIAMOND VERTEX RINGS
       ===================================== */

    const table = [];

    const stars = [];

    const upperGirdle = [];

    const lowerGirdle = [];

    const pavilion = [];


    const step = Math.PI / 4;

    const halfStep = Math.PI / 8;


    /* Table and Intermediate Points */

    const starRadius = radius * 0.78;

    const starHeight =

        girdleHeight / 2 +

        crownHeight *

        (radius - starRadius * Math.cos(halfStep)) /

        (radius - tableRadius);


    const pavilionRadius = radius * 0.75;

    const pavilionHeight =

        -girdleHeight / 2 -

        pavilionDepth *

        (1 - pavilionRadius *
            Math.cos(halfStep) / radius);


    for (let i = 0; i < 8; i++) {

        const angle = i * step;

        table.push(

            point(

                tableRadius,

                angle,

                crownHeight + girdleHeight / 2

            )

        );


        stars.push(

            point(

                starRadius,

                angle + halfStep,

                starHeight

            )

        );


        pavilion.push(

            point(

                pavilionRadius,

                angle + halfStep,

                pavilionHeight

            )

        );

    }


    /* Girdle Points */

    for (let i = 0; i < 16; i++) {

        const angle = i * halfStep;

        upperGirdle.push(

            point(

                radius,

                angle,

                girdleHeight / 2

            )

        );


        lowerGirdle.push(

            point(

                radius,

                angle,

                -girdleHeight / 2

            )

        );

    }


    /* =====================================
       TABLE FACET
       ===================================== */

    const tableCenter = new THREE.Vector3(

        0,

        crownHeight + girdleHeight / 2,

        0

    );


    for (let i = 0; i < 8; i++) {

        const next = (i + 1) % 8;

        triangle(

            tableCenter,

            table[i],

            table[next]

        );

    }


    /* =====================================
       CROWN FACETS
       ===================================== */

    for (let i = 0; i < 8; i++) {

        const next = (i + 1) % 8;

        const previous = (i + 7) % 8;

        const g = i * 2;


        /* Star Facets */

        triangle(

            table[i],

            table[next],

            stars[i]

        );


        /* Crown Main Facets */

        quad(

            table[i],

            stars[i],

            upperGirdle[g],

            stars[previous]

        );


        /* Upper Girdle Facets */

        triangle(

            stars[i],

            upperGirdle[g],

            upperGirdle[(g + 1) % 16]

        );


        triangle(

            stars[i],

            upperGirdle[(g + 1) % 16],

            upperGirdle[(g + 2) % 16]

        );

    }


    /* =====================================
       GIRDLE
       ===================================== */

    for (let i = 0; i < 16; i++) {

        const next = (i + 1) % 16;

        quad(

            upperGirdle[i],

            upperGirdle[next],

            lowerGirdle[next],

            lowerGirdle[i]

        );

    }


    /* =====================================
       PAVILION FACETS
       ===================================== */

    const culet = new THREE.Vector3(

        0,

        -pavilionDepth - girdleHeight / 2,

        0

    );


    for (let i = 0; i < 8; i++) {

        const previous = (i + 7) % 8;

        const g = i * 2;


        /* Pavilion Main */

        quad(

            culet,

            pavilion[i],

            lowerGirdle[g],

            pavilion[previous]

        );


        /* Lower Girdle */

        triangle(

            pavilion[i],

            lowerGirdle[g],

            lowerGirdle[(g + 1) % 16]

        );


        triangle(

            pavilion[i],

            lowerGirdle[(g + 1) % 16],

            lowerGirdle[(g + 2) % 16]

        );

    }


    /* =====================================
       BUFFER GEOMETRY
       ===================================== */

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(

        "position",

        new THREE.Float32BufferAttribute(

            vertices,

            3

        )

    );


    geometry.computeVertexNormals();

    geometry.computeBoundingBox();

    geometry.computeBoundingSphere();


    /* Gemstone Metadata */

    geometry.userData = {

        cut: "Round Brilliant",

        diameterMm,

        crownHeight,

        pavilionDepth,

        girdleHeight,

        totalDepthMm:

            crownHeight +

            pavilionDepth +

            girdleHeight,

        facetCount: 57

    };


    return geometry;

}