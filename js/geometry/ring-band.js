/* =========================================
   VALÉORIN — PARAMETRIC RING GEOMETRY
   ========================================= */

import * as THREE from "three";


/* Default Dimensions — Millimetres */

export const DEFAULT_RING = {

    innerDiameterMm: 17.3,

    bandWidthMm: 2.0,

    bandThicknessMm: 1.6,

    edgeRadiusMm: 0.35,

    radialSegments: 192,

    cornerSegments: 12

};


/* =========================================
   DIMENSION VALIDATION
   ========================================= */

function validateDimensions(config) {

    const dimensions = [

        config.innerDiameterMm,

        config.bandWidthMm,

        config.bandThicknessMm

    ];

    if (dimensions.some(value =>

        !Number.isFinite(value) || value <= 0

    )) {

        throw new Error(
            "Ring dimensions must be positive numbers."
        );

    }

    if (

        !Number.isFinite(config.edgeRadiusMm) ||

        config.edgeRadiusMm < 0

    ) {

        throw new Error(
            "Invalid edge radius."
        );

    }

    if (

        !Number.isInteger(config.radialSegments) ||

        config.radialSegments < 32 ||

        config.radialSegments > 512

    ) {

        throw new Error(
            "Invalid radial segment count."
        );

    }

    if (

        !Number.isInteger(config.cornerSegments) ||

        config.cornerSegments < 1 ||

        config.cornerSegments > 64

    ) {

        throw new Error(
            "Invalid corner segment count."
        );

    }

}


/* =========================================
   CREATE BAND CROSS SECTION
   ========================================= */

function createBandProfile(config) {

    const innerRadius =
        config.innerDiameterMm / 2;

    const outerRadius =
        innerRadius + config.bandThicknessMm;

    const halfWidth =
        config.bandWidthMm / 2;

    const edgeRadius = Math.min(

        config.edgeRadiusMm,

        config.bandThicknessMm * 0.49,

        halfWidth * 0.98

    );

    const points = [];


    /* Add Profile Point */

    function addPoint(x, y) {

        points.push(
            new THREE.Vector2(x, y)
        );

    }


    /* Rounded Corner Generator */

    function addArc(

        centerX,
        centerY,
        startAngle,
        endAngle

    ) {

        for (

            let i = 0;

            i <= config.cornerSegments;

            i++

        ) {

            const progress =
                i / config.cornerSegments;

            const angle =

                startAngle +

                (endAngle - startAngle) * progress;

            addPoint(

                centerX +
                    Math.cos(angle) * edgeRadius,

                centerY +
                    Math.sin(angle) * edgeRadius

            );

        }

    }


    /* Flat Edge Profile */

    if (edgeRadius === 0) {

        addPoint(innerRadius, -halfWidth);

        addPoint(outerRadius, -halfWidth);

        addPoint(outerRadius, halfWidth);

        addPoint(innerRadius, halfWidth);

        addPoint(innerRadius, -halfWidth);

        return points;

    }


    /* Bottom Surface */

    addPoint(

        (innerRadius + outerRadius) / 2,

        -halfWidth

    );


    /* Outer Bottom Corner */

    addArc(

        outerRadius - edgeRadius,

        -halfWidth + edgeRadius,

        -Math.PI / 2,

        0

    );


    /* Outer Top Corner */

    addArc(

        outerRadius - edgeRadius,

        halfWidth - edgeRadius,

        0,

        Math.PI / 2

    );


    /* Inner Top Corner */

    addArc(

        innerRadius + edgeRadius,

        halfWidth - edgeRadius,

        Math.PI / 2,

        Math.PI

    );


    /* Inner Bottom Corner */

    addArc(

        innerRadius + edgeRadius,

        -halfWidth + edgeRadius,

        Math.PI,

        Math.PI * 1.5

    );


    /* Close Profile */

    points.push(points[0].clone());

    return points;

}


/* =========================================
   GENERATE RING GEOMETRY
   ========================================= */

export function createRingGeometry(options = {}) {

    const config = {

        ...DEFAULT_RING,

        ...options

    };

    validateDimensions(config);

    const profile =
        createBandProfile(config);


    /* Revolve Profile Through 360 Degrees */

    const geometry = new THREE.LatheGeometry(

        profile,

        config.radialSegments,

        0,

        Math.PI * 2

    );

    geometry.computeBoundingBox();

    geometry.computeBoundingSphere();


    /* Store Geometry Information */

    geometry.userData = {

        innerDiameterMm:
            config.innerDiameterMm,

        outerDiameterMm:

            config.innerDiameterMm +

            config.bandThicknessMm * 2,

        bandWidthMm:
            config.bandWidthMm,

        bandThicknessMm:
            config.bandThicknessMm,

        edgeRadiusMm: Math.min(

            config.edgeRadiusMm,

            config.bandThicknessMm * 0.49,

            config.bandWidthMm * 0.49

        )

    };

    return geometry;

}


/* =========================================
   UPDATE EXISTING RING
   ========================================= */

export function updateRingGeometry(

    ringMesh,
    options = {}

) {

    const newGeometry =
        createRingGeometry({

            ...ringMesh.geometry.userData,

            ...options

        });

    const oldGeometry =
        ringMesh.geometry;

    ringMesh.geometry = newGeometry;

    oldGeometry.dispose();

}