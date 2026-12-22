/* =========================================
   VALÉORIN — SIGNATURE BANDS VI
   ========================================= */

import * as T from "three";

import {
    faceted
} from "./gem-bands.js";

import {
    createMetalMaterial
} from "../materials/metal.js";

import {
    createDiamondMaterial
} from "../materials/diamond.js";


/* =========================================
   DESIGN REGISTRY
   ========================================= */

export const signatureSpecs = {

    "crossing-light": [
        "Crossing Light", 4.7, 1.5, 0
    ],

    "pearl-wave": [
        "Pearl Wave", 3.5, 1.4, 0
    ],

    "honeycomb": [
        "Honeycomb", 4.0, 1.3, 0
    ],

    "vintage-mosaic": [
        "Vintage Mosaic", 3.1, 1.5, 0
    ]

};


const PI = Math.PI;

const turn = 2 * PI;


const polar = (a, r, y) =>

    new T.Vector3(

        r * Math.sin(a),

        y,

        r * Math.cos(a)

    );


const smooth = (x, l, h) =>

    T.MathUtils.smoothstep(x, l, h);


/* =========================================
   SIGNATURE BAND GENERATOR
   ========================================= */

export function makeSignatureBand(

    id,

    diameter = 17.3

) {

    const key = id.slice(5);

    if (!Object.hasOwn(signatureSpecs, key)) {

        return null;

    }

    const [name, width] = signatureSpecs[key];

    const mesh = new T.Group();

    mesh.name = name;

    const inner = diameter / 2;

    const R = inner + .72;

    const scale = R / 9.37;


    /* =====================================
       POLISHED METAL GENERATOR
       ===================================== */

    function metal(parent, geometry, position) {

        const object = new T.Mesh(

            geometry,

            createMetalMaterial("Rose Gold")

        );

        if (position) {

            object.position.copy(position);

        }

        parent.add(object);

        return object;

    }


    /* =====================================
       CURVED GOLD WIRE
       ===================================== */

    function wire(

        parent,

        points,

        radius,

        closed = false

    ) {

        const path = new T.CatmullRomCurve3(

            points,

            closed

        );

        return metal(

            parent,

            new T.TubeGeometry(

                path,

                points.length * 2,

                radius,

                12,

                closed

            )

        );

    }


    /* =====================================
       ARC GENERATOR
       ===================================== */

    function arc(from, to, n, fn) {

        return Array.from(

            { length: n + 1 },

            (_, i) => fn(

                from + (to - from) * i / n

            )

        );

    }


    /* =====================================
       GEMSTONE SETTING
       ===================================== */

    function setting(a, r, y) {

        const group = new T.Group();

        group.position.copy(

            polar(a, r, y)

        );

        group.rotation.y = a;

        mesh.add(group);

        return group;

    }


    /* =====================================
       DIAMOND & PEARL MATERIALS
       ===================================== */

    function stone(

        parent,

        w,

        h = w,

        cut = "round",

        gemstone = "Diamond"

    ) {

        const pearl = gemstone === "Pearl";


        const geometry = pearl

            ? new T.SphereGeometry(

                w / 2,

                64,

                48

            )

            : faceted(cut, w, h);


                /* =================================
           LUXURY NATURAL PEARL FINISH
           ================================= */

        const material = pearl

            ? new T.MeshPhysicalMaterial({

                color: 0xd8c9bc,

                metalness: 0,

                roughness: .19,

                ior: 1.53,

                specularIntensity: 1,

                specularColor:

                    new T.Color(0xfff4ed),

                clearcoat: 1,

                clearcoatRoughness: .075,

                iridescence: .42,

                iridescenceIOR: 1.35,

                iridescenceThicknessRange: [

                    280,

                    520

                ],

                sheen: .35,

                sheenColor:

                    new T.Color(0xffdce8),

                sheenRoughness: .32,

                envMapIntensity: .85,

                transmission: 0,

                opacity: 1,

                transparent: false

            })

            : createDiamondMaterial(geometry);


                /* =================================
           NATURAL PEARL — STUDIO LUSTRE
           ================================= */

        if (pearl) {

            material.name = "Natural Pearl";

            material.onBeforeCompile = shader => {

                shader.fragmentShader =

                    shader.fragmentShader.replace(

                        "#include <opaque_fragment>",

                        `

                        vec3 pn = normalize(normal);

                        vec3 pv = normalize(vViewPosition);

                        float facing = clamp(

                            dot(pn, pv),

                            0.0,

                            1.0

                        );


                        // Natural ivory surface

                        vec3 ivory = vec3(

                            0.63,

                            0.54,

                            0.46

                        );


                        // Warm dark edges

                        vec3 shadow = vec3(

                            0.095,

                            0.065,

                            0.052

                        );


                        // Curved nacre body

                        vec3 body = mix(

                            shadow,

                            ivory,

                            pow(facing, 1.65)

                        );


                        // Soft upper studio illumination

                        float upperLight =

                            smoothstep(

                                -0.85,

                                0.75,

                                pn.y

                            );


                        body *=

                            0.48 + 0.62 * upperLight;


                        // Vertical softbox reflection

                        vec2 softboxUV = vec2(

                            (pn.x + 0.15) * 3.8,

                            (pn.y - 0.22) * 1.65

                        );


                        float softbox = exp(

                            -dot(

                                softboxUV,

                                softboxUV

                            )

                        );


                        // Narrow silk reflection

                        vec2 silkUV = vec2(

                            (pn.x + 0.17) * 8.5,

                            (pn.y - 0.25) * 2.8

                        );


                        float silk = exp(

                            -dot(

                                silkUV,

                                silkUV

                            )

                        );


                        // Secondary reflected light

                        float secondary =

                            exp(

                                -18.0 *

                                pow(pn.x - 0.57, 2.0)

                            ) *

                            facing *

                            0.16;


                        // Natural pink-blue nacre

                        vec3 nacre = mix(

                            vec3(0.95, 0.69, 0.65),

                            vec3(0.65, 0.76, 0.94),

                            smoothstep(

                                -0.7,

                                0.7,

                                pn.x

                            )

                        );


                        float rim = pow(

                            1.0 - facing,

                            2.5

                        );


                        // Controlled environment reflection

                        vec3 environment =

                            outgoingLight /

                            (vec3(1.0) + outgoingLight);


                        // Final pearl finish

                        outgoingLight =

                            body +

                            vec3(0.88, 0.91, 1.0)
                            * softbox * 0.85 +

                            vec3(1.0, 0.98, 0.94)
                            * silk * 1.35 +

                            vec3(secondary) +

                            nacre * rim * 0.10 +

                            environment * 0.08;


                        #include <opaque_fragment>

                        `

                    );

            };


            material.customProgramCacheKey = () =>

                "valeorin-natural-pearl-v3";

            material.needsUpdate = true;

        }


        const object = new T.Mesh(

            geometry,

            material

        );


        object.userData = {

            isGemstone: true,

            gemstone,

            originalGemstone: gemstone,

            cut,

            widthMm: w,

            heightMm: h,

            diameterMm: w

        };

        parent.add(object);

        return object;

    }


    /* =====================================
       MILGRAIN BEAD GENERATOR
       ===================================== */

    const beads = [];


    function dot(a, r, y, x, v, z) {

        const position = new T.Vector3(

            x,

            v,

            z

        ).applyAxisAngle(

            new T.Vector3(0, 1, 0),

            a

        );

        beads.push(

            position.add(

                polar(a, r, y)

            )

        );

    }


    /* =====================================
       01 — CROSSING LIGHT
       ===================================== */

    if (key === "crossing-light") {

        const end = 1.84;


        /* Rear Polished Gold Band */

        wire(

            mesh,

            arc(

                end,

                turn - end,

                96,

                a => polar(a, R, 0)

            ),

            .72

        );


        /* Intersecting Front Arms */

        function arm(a, s) {

            const fade = 1 - smooth(

                Math.abs(a),

                1.12,

                end

            );


            const y =

                -s * 1.56 *

                Math.sin(1.44 * a) *

                fade;


            /* Diamond Arm Above Plain Arm */

            const lift = s === 1

                ? 1.47 *

                    Math.exp(

                        -((a / .65) ** 2)

                    ) * fade

                : 0;


            return polar(

                a,

                R + lift,

                y

            );

        }


        /* Two Crossing Gold Arms */

        for (const s of [-1, 1]) {

            wire(

                mesh,

                arc(

                    -end,

                    end,

                    160,

                    a => arm(a, s)

                ),

                s === 1 ? .71 : .58

            );

        }


        /* Rounded Shoulder Connections */

        for (const s of [-1, 1]) {

            metal(

                mesh,

                new T.SphereGeometry(

                    .72,

                    20,

                    16

                ),

                polar(

                    s * end,

                    R,

                    0

                )

            );

        }


        /* Seventeen Pavé Diamonds */

        for (let i = -8; i <= 8; i++) {

            const a = i * .123;

            const v = arm(a, 1);


            const group = setting(

                a,

                Math.hypot(v.x, v.z) + .71,

                v.y

            );


            /* Follow the Diamond Arm */

            group.rotateZ(

                Math.atan2(

                    arm(a + .005, 1).y -

                    arm(a - .005, 1).y,

                    .01 * (R + 1)

                )

            );


            const w = Math.min(

                1.24,

                1.2 * scale

            );


            stone(group, w);


            /* Four Micro Gold Prongs */

            for (const x of [-1, 1]) {

                for (const y of [-1, 1]) {

                    metal(

                        group,

                        new T.SphereGeometry(

                            .095,

                            10,

                            8

                        ),

                        new T.Vector3(

                            x * w * .37,

                            y * w * .36,

                            -.035

                        )

                    );

                }

            }

        }

    }


    /* =====================================
       02 — PEARL WAVE
       ===================================== */

    if (key === "pearl-wave") {

        const pitch = .91;

        const end = 1.5 * pitch;


        /* Rear Gold Band */

        wire(

            mesh,

            arc(

                end,

                turn - end,

                128,

                a => polar(

                    a,

                    R - .12,

                    0

                )

            ),

            .60

        );


        /* Double Intertwined Waves */

        for (const s of [-1, 1]) {

            const points = arc(

                -end,

                end,

                192,

                a => {

                    const f = Math.cos(

                        PI * a / pitch

                    );


                    const y =

                        s * (

                            1.38 -

                            .18 * smooth(

                                Math.abs(a),

                                .18,

                                pitch

                            )

                        ) * f;


                    /* Over & Under Crossing */

                    const depth =

                        s * .34 *

                        Math.sin(

                            PI * a / pitch

                        ) *

                        (

                            1 - smooth(

                                Math.abs(a),

                                1.18,

                                end

                            )

                        );


                    return polar(

                        a,

                        R + .38 + depth -

                        .5 * smooth(

                            Math.abs(a),

                            1.19,

                            end

                        ),

                        y

                    );

                }

            );


            wire(

                mesh,

                points,

                .287

            );


            /* Shoulder Joint */

            metal(

                mesh,

                new T.SphereGeometry(

                    .6,

                    24,

                    16

                ),

                polar(

                    s * end,

                    R - .12,

                    0

                )

            );

        }


        /* Three Graduated Pearls */

        for (const i of [-1, 0, 1]) {

            const group = setting(

                i * pitch,

                inner + 1.29,

                0

            );


            const w = i === 0

                ? 2.28

                : 1.94;


            stone(

                group,

                w,

                w,

                "round",

                "Pearl"

            );


            /* Hidden Pearl Support */

            metal(

                group,

                new T.CylinderGeometry(

                    .12,

                    .12,

                    w + .24,

                    12

                ),

                new T.Vector3(

                    0,

                    0,

                    -.18

                )

            );

        }

    }


    /* =====================================
       03 — HONEYCOMB
       ===================================== */

    if (key === "honeycomb") {

        const n = Math.round(

            turn * R / 4.48

        );

        const pitch = turn / n;

        const edges = [];


        /* Individual Hexagonal Cells */

        for (let i = 0; i < n; i++) {

            const a = i * pitch;

            const l = a - pitch / 2;

            const h = a + pitch / 2;


            const point = (t, y) =>

                new T.Vector2(t, y);


            /* Shared Vertical Edge */

            edges.push([

                point(l, -.86),

                point(l, .86)

            ]);


            /* Upper & Lower Hexagon Edges */

            for (const s of [-1, 1]) {

                edges.push(

                    [

                        point(l, s * .86),

                        point(a, s * 1.69)

                    ],

                    [

                        point(a, s * 1.69),

                        point(h, s * .86)

                    ]

                );

            }

        }


        /* =================================
           BEVELLED GOLD HEXAGON STRUCTURE
           ================================= */

        const positions = [];

        const indices = [];


        for (const [a, b] of edges) {

            const dx = R * (b.x - a.x);

            const dy = b.y - a.y;

            const length = Math.hypot(dx, dy);


            const base = positions.length / 3;

            const N = 10;

            const M = 16;


            for (let i = 0; i <= N; i++) {

                const t =

                    (i / N) *

                    (1 + .38 / length) -

                    .19 / length;


                for (let j = 0; j < M; j++) {

                    const q = turn * j / M;


                    /* Rectangular Soft Bevel */

                    const round = x =>

                        Math.sign(x) *

                        Math.abs(x) ** .32;


                    const offset =

                        .245 * round(

                            Math.sin(q)

                        );


                    const theta =

                        a.x +

                        (b.x - a.x) * t -

                        offset * dy /

                        (length * R);


                    positions.push(

                        ...polar(

                            theta,

                            inner + .63 +

                            .63 * round(

                                Math.cos(q)

                            ),

                            a.y + dy * t +

                            offset * dx / length

                        ).toArray()

                    );


                    if (i < N) {

                        const k =

                            base + i * M + j;

                        const l =

                            base + i * M +

                            (j + 1) % M;


                        indices.push(

                            k,

                            k + M,

                            l,

                            l,

                            k + M,

                            l + M

                        );

                    }

                }

            }


            /* Seal Each Gold Edge */

            for (let j = 1; j < M - 1; j++) {

                const z = base + N * M;

                indices.push(

                    base,

                    base + j,

                    base + j + 1,

                    z,

                    z + j + 1,

                    z + j

                );

            }

        }


        const geometry = new T.BufferGeometry();


        geometry.setAttribute(

            "position",

            new T.Float32BufferAttribute(

                positions,

                3

            )

        );


        geometry.setIndex(indices);

        geometry.computeVertexNormals();


        metal(

            mesh,

            geometry

        );

    }


    /* =====================================
       04 — VINTAGE MOSAIC
       ===================================== */

    if (key === "vintage-mosaic") {

        const pitch = .336;

        const end = 4 * pitch;


        /* Rear Polished Gold Band */

        wire(

            mesh,

            arc(

                end,

                turn - end,

                128,

                a => polar(

                    a,

                    R - .06,

                    0

                )

            ),

            .66

        );


        /* Narrow Gold Support */

        wire(

            mesh,

            arc(

                -end,

                end,

                128,

                a => polar(

                    a,

                    R - .06,

                    0

                )

            ),

            .39

        );


        /* Alternating Marquise & Round Stones */

        for (let i = -4; i <= 4; i++) {

            const a = i * pitch;

            const eye = i % 2 === 0;


            const w = (

                eye ? 4.04 : 1.98

            ) * scale;


            const h = (

                eye ? 2.23 : 1.98

            ) * scale;


            const radius = R + .64;


            const group = setting(

                a,

                radius,

                0

            );


            /* Horizontal Marquise Diamond */

            if (eye) {

                const diamond = stone(

                    group,

                    h,

                    w,

                    "marquise"

                );

                diamond.rotation.z = PI / 2;

            }

            else {

                stone(

                    group,

                    w

                );

            }


            /* =================================
               INDIVIDUAL GOLD BEZEL
               ================================= */

            function outline(t) {

                const x = Math.cos(t);

                const y = Math.sin(t);


                return new T.Vector3(

                    (w / 2 + .11) * x,

                    (h / 2 + .11) * y *

                    (

                        eye

                            ? 1 - .48 * x * x

                            : 1

                    ),

                    -.035

                );

            }


            const points = Array.from(

                { length: 64 },

                (_, j) => outline(

                    turn * j / 64

                )

            );


            wire(

                group,

                points,

                .154,

                true

            );


            /* Vintage Milgrain Detailing */

            const count = eye ? 46 : 30;


            const edge = new T.CatmullRomCurve3(

                points,

                true

            );


            for (let j = 0; j < count; j++) {

                const v = edge.getPointAt(

                    j / count

                );


                dot(

                    a,

                    radius,

                    0,

                    v.x,

                    v.y,

                    .117

                );

            }

        }

    }


    /* =====================================
       OPTIMIZED MILGRAIN INSTANCING
       ===================================== */

    if (beads.length) {

        const beadMesh = new T.InstancedMesh(

            new T.SphereGeometry(

                .088,

                10,

                8

            ),

            createMetalMaterial("Rose Gold"),

            beads.length

        );


        beads.forEach((position, i) => {

            beadMesh.setMatrixAt(

                i,

                new T.Matrix4()

                    .setPosition(position)

            );

        });


        beadMesh.instanceMatrix.needsUpdate = true;

        mesh.add(beadMesh);

    }


    /* =====================================
       RETURN COMPLETED JEWELLERY
       ===================================== */

    return {

        mesh,

        name,

        width,

        id,

        bend: () => 0,

        image:

            "../assets/images/collections/rings/bands/" +

            key +

            ".webp"

    };

}