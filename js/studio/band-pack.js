import {jewelBands,buildGemBand} from "./gem-bands.js";
import * as T from "three";
import {createMetalMaterial} from "../materials/metal.js";
import { faceted } from "./gem-bands.js";
import { createDiamondMaterial } from "../materials/diamond.js";
import {
    signatureSpecs,
    makeSignatureBand
} from "./signature-bands.js";

const tau=2*Math.PI;
const specs = {
        ...signatureSpecs,

        "scalloped-lace": [
            "Scalloped Lace", 3.5, 1.5, 0
        ],

        "sapphire-horizon": [
            "Sapphire Horizon", 3.2, 1.5, 0
        ],

        "starlight": [
            "Starlight", 5.3, 1.5, 0
        ],

        "laurel-wreath": [
            "Laurel Wreath", 3.9, 1.5, 0
        ],
        "constellation": [
            "Constellation", 3.2, 1.45, 0
        ],

        "baguette-cuff": [
            "Baguette Cuff", 2, 1.45, 0
        ],

        "blush-peak": [
            "Blush Peak", 4.6, 1.5, 1.6
        ],
    "paperclip-chain": ["Paperclip Chain",4.06,1.8,0],
    "milgrain-edge": ["Milgrain Edge",5.4,1.6,0],
    "deco-fan": ["Deco Fan",1.38,1.7,2],
    "square-notch": ["Square Notch",2,1.6,3],
    "braided-ribbon": ["Braided Ribbon",3.32,1.8,0],
    "classic-spacer": ["Classic Spacer",1.5,1.4,0],
    "soft-curve": ["Soft Curve",1.8,1.5,1.5],
    "deep-curve": ["Deep Curve",1.8,1.5,3.5],
    "chevron": ["Chevron",1.8,1.5,3],
    "beaded": ["Beaded",1.8,1.6,0],
    "twisted": ["Twisted",2.2,1.6,0],
    "double-chevron": ["Double Chevron",3.8,1.6,2.5],
    "open-orbit": ["Open Orbit",1.7,1.6,0],
    "hammered-gold": ["Hammered Gold",3.5,1.6,0],
    "fluted-gold": ["Fluted Gold",3,1.7,0]
};
export const bandIds = Object.keys({...specs,...jewelBands}).map(k=>"band-"+k);
const xyz=(a,r,y)=>new T.Vector3(r*Math.sin(a),y,r*Math.cos(a));

// Closed sweep around the finger axis. The open cuff ends terminate inside beads.
function sweep(path, segments=240, sides=24, gap=0){
    const v=[], indices=[], rows=segments+(gap?1:0);
    for(let i=0;i<rows;i++) {
        const a=gap+(tau-2*gap)*i/segments;
        for(let j=0;j<sides;j++){
            v.push(...path(a,tau*j/sides).toArray());
            if(i===segments) continue;
            const k=i*sides, next=((i+1)%rows)*sides, l=(j+1)%sides;
            indices.push(k+j,next+j,k+l,k+l,next+j,next+l);
        }
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(v,3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
}
const rounded=x=>Math.sign(x)*Math.pow(Math.abs(x),.56);
export function makeBand(id,diameter=17.3){
    const signature = makeSignatureBand(
        id,
        diameter
    );

    if (signature) return signature;
    if (id === "band-emerald-rhythm") {

        return emeraldRhythm(diameter);

    }
    const fifth = batchFive(id, diameter);

    if (fifth) return fifth;
    const colour = colourBand(id, diameter);

    if (colour) return colour;
    const six = studioSix(id, diameter);
    if (six) return six;
        const detail = detailBand(id, diameter);

        if (detail) return detail;
        const custom = photoBand(id, diameter);

        if (custom) return custom;
    const key=id.slice(5);
    if(bandIds.includes(id) && Object.hasOwn(jewelBands,key)) return buildGemBand(key,diameter,sweep);
    if(!bandIds.includes(id)) throw Error("Unsupported band: "+id);
    const [name,width,t,depth]=specs[key];
    const mesh=new T.Group();
    mesh.name=name;
    const R=diameter/2+t/2;
    const metal=createMetalMaterial("Rose Gold");
    function add(g,mat=metal.clone(),p){
        const obj=new T.Mesh(g,mat);
        if(p) obj.position.copy(p);
        mesh.add(obj);
        return obj;
    }
    const bend=a=>{
        const u=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));
        if(key.includes("chevron")) return -depth*Math.max(0,1-u/.96);
        return -depth*Math.exp(-Math.pow(u/(key==="soft-curve" ? .58 : .46),2));
    };
    let extent=width;
    if(key==="beaded"){
        const count=34, r=.9, center=diameter/2+r;
        for(let i=0;i<count;i++) add(new T.SphereGeometry(r,24,16),metal.clone(),xyz(tau*i/count,center,0));
    }else if(key==="twisted"){
        for(const phase of [0,Math.PI]){
            add(sweep((a,b)=>xyz(a,diameter/2+1.1+.51*Math.cos(14*a+phase)+.59*Math.cos(b),
                .51*Math.sin(14*a+phase)+.59*Math.sin(b)),420,20));
        }
    }else if(key==="open-orbit"){
        const gap=.29;
        add(sweep((a,b)=>xyz(a,R+t/2*Math.cos(b),width/2*Math.sin(b)),220,24,gap));
        for(const a of [gap,-gap]) add(new T.SphereGeometry(1.13,32,20),metal.clone(),xyz(a,diameter/2+1.13,0));
        extent=2.26;
    }else if(key==="double-chevron"){
        for(const sign of [-1,1]){
            add(sweep((a,b)=>{
                const edge=Math.max(0,1-Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))/1.55);
                return xyz(a,R+.7*rounded(Math.cos(b)),bend(a)+sign*(.58+.65*edge)+.66*rounded(Math.sin(b)));
            }));
        }
        for(let i=-7;i<=7;i++){
            const a=i*.121;
            const geometry = faceted("round", 1.1, 1.1);

            const gem = add(
                geometry,
                createDiamondMaterial(geometry),
                xyz(
                    a,
                    R + .72,
                    bend(a) - 1.23 +
                    .65 * Math.abs(a) / 1.55
                )
            );

            gem.rotation.y = a;
            gem.userData = {

                isGemstone: true,
                gemstone: "Diamond",
                originalGemstone: "Diamond",
                cut: "round",
                widthMm: 1.1,
                heightMm: 1.1

            };
        }
    }else{
        const flute=key==="fluted-gold",hammer=key==="hammered-gold";
        let g=sweep((a,b)=>{
            const c=rounded(Math.cos(b)),s=rounded(Math.sin(b));
            let r=R+t/2*c;
            if(flute) r+=Math.max(0,c)*.145*(Math.cos(56*a)-1);
            if(hammer) r+=Math.max(0,c)*.085*Math.sin(79*a+3.1*Math.cos(7*b+13*a))*Math.cos(31*a+9*b);
            return xyz(a,r,bend(a)+width/2*s);
        },flute?672:hammer?116:240,hammer?20:24);
        if(hammer){
            const faceted=g.toNonIndexed();g.dispose();g=faceted;
            g.computeVertexNormals();metal.roughness=.24;
        }
        add(g);
    }
    metal.dispose();
    return {mesh,name,width:extent,bend,id,image:"../assets/images/collections/rings/bands/"+key+".webp"};
}
/* =========================================
   VALÉORIN — SIGNATURE BAND COLLECTION
   ========================================= */

function photoBand(id, diameter) {

    const key = id.slice(5);

    const data = {

        "soft-curve": [
            "Soft Curve", 1.45, 1.5
        ],

        "deep-curve": [
            "Deep Curve", 1.55, 1.5
        ],

        "chevron": [
            "Chevron", 1.45, 1.5
        ],

        "tiara": [
            "Tiara", 1.6, 1.6
        ],

        "curved-pave": [
            "Curved Pavé", 1.85, 1.6
        ],

        "eternity": [
            "Eternity", 2.2, 1.8
        ]

    };

    if (!Object.hasOwn(data, key)) {
        return null;
    }

    const [name, width, t] = data[key];

    const R = (diameter + t) / 2;

    const mesh = new T.Group();

    mesh.name = name;

    const crown = key === "tiara";

    const full = key === "eternity";


    /* Angular Distance */

    const angle = a => Math.abs(

        Math.atan2(
            Math.sin(a),
            Math.cos(a)
        )

    );


    /* =====================================
       INDIVIDUAL BAND PROFILES
       ===================================== */

    function bend(a) {

        const u = angle(a);

        switch (key) {

            case "soft-curve":

                return -1.5 *
                    Math.exp(-((u / .56) ** 2));


            case "deep-curve":

                return -3.5 *
                    Math.exp(-((u / .55) ** 2.6));


            case "chevron":

                return -3 *
                    Math.max(0, 1 - u / 1.04);


            case "tiara":

                return -2.5 *
                    Math.exp(-((u / .61) ** 2));


            case "curved-pave":

                return -2.05 *
                    Math.exp(-((u / .68) ** 2));


            default:

                return 0;

        }

    }


    /* =====================================
       ROSE GOLD FINISHING
       ===================================== */

    function gold(parent, geometry, position) {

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


    /* Chevron has flatter polished edges */

    const power =
        key === "chevron" ? .32 : .72;

    const profile = x =>

        Math.sign(x) *
        Math.abs(x) ** power;


    /* =====================================
       MAIN RING GEOMETRY
       ===================================== */

    gold(

        mesh,

        sweep((a, b) => {

            const k = crown

                ? .46 + .54 *
                    T.MathUtils.smoothstep(
                        angle(a),
                        .45,
                        .95
                    )

                : 1;

            return xyz(

                a,

                R + t * .5 *
                    profile(Math.cos(b)),

                bend(a) +

                k * width * .5 *
                    profile(Math.sin(b))

            );

        }, 384, 24)

    );


    /* =====================================
       CUSTOMIZABLE DIAMONDS
       ===================================== */

    function stone(parent, cut, w, h) {

        const geometry = faceted(
            cut,
            w,
            h
        );

        const object = new T.Mesh(

            geometry,

            createDiamondMaterial(geometry)

        );

        object.userData = {

            isGemstone: true,

            gemstone: "Diamond",

            originalGemstone: "Diamond",

            cut,

            widthMm: w,

            heightMm: h

        };

        parent.add(object);

    }


    /* =====================================
       TIARA — FIVE MARQUISE DIAMONDS
       ===================================== */

    if (crown) {

        for (let i = -2; i <= 2; i++) {

            const j = Math.abs(i);

            const a = i * .18;

            const w = [
                2.36,
                1.95,
                1.57
            ][j];

            const h = [
                4.75,
                3.65,
                2.75
            ][j];


            /* Individual Petal Setting */

            const group = new T.Group();

            group.position.copy(

                xyz(
                    a,
                    R + .89,
                    bend(a) - .16
                )

            );

            group.rotation.y = a;

            group.rotateZ(i * .31);

            group.translateY(-h / 2);

            mesh.add(group);


            /* Marquise Diamond */

            stone(

                group,

                "marquise",

                w,

                h

            );


            /* Gold Support */

            gold(

                group,

                new T.CylinderGeometry(
                    .10, .13, h, 12
                ),

                new T.Vector3(
                    0, 0, -.44
                )

            );


            /* Delicate Tip Prongs */

            for (const s of [-1, 1]) {

                const pin = gold(

                    group,

                    new T.CylinderGeometry(
                        .11, .13, .68, 12
                    ),

                    new T.Vector3(
                        0, s * h * .49, -.19
                    )

                );

                pin.rotation.x =
                    Math.PI / 2;


                gold(

                    group,

                    new T.SphereGeometry(
                        .16, 16, 12
                    ),

                    new T.Vector3(
                        0, s * h * .49, .14
                    )

                );

            }

        }

    }


    /* =====================================
       CURVED PAVÉ & FULL ETERNITY
       ===================================== */

    if (full || key === "curved-pave") {

        /* Automatic Diamond Spacing */

        const r = R + t / 2 + .025;

        const size = full ? 1.8 : 1.2;

        const clearance = 0.06;

        const pitch = 2 * Math.asin(

            (size + clearance) / (2 * r)

        );

        const n = full

            ? Math.floor(tau / pitch)

            : 2 * Math.round(.97 / pitch) + 1;

        const step = full

            ? tau / n

            : pitch;


        for (let i = 0; i < n; i++) {

            const a =

                (full ? i : i - (n - 1) / 2) * step;

            const group = new T.Group();

            group.position.copy(
                xyz(
                    a, r, bend(a)
                )
            );

            group.rotation.y = a;
            mesh.add(group);

            /* Faceted Round Diamond */
            stone(
                group, "round", size, size
            );


            /* Four Micro Prongs */

            for (const s of [-1, 1]) {

                for (const side of [-1, 1]) {

                    gold(

                        group,

                        new T.SphereGeometry(

                            .105,

                            12,

                            8

                        ),

                        new T.Vector3(

                            side * size * .35,

                            s * size * .36,

                            -.015

                        )

                    );

                }

            }

        }

    }


    /* =====================================
       RETURN CUSTOM BAND
       ===================================== */

    return {

        id,

        name,

        mesh,

        width,

        bend,

        image:

            "../assets/images/collections/rings/bands/" +

            key +

            ".webp"

    };

}
/* =========================================
   VALÉORIN — SIGNATURE BANDS II
   ========================================= */

function detailBand(id, d) {

    const key = id.slice(5);

    const names = {

        "half-eternity": "Half Eternity",
        "floral-vine": "Floral Vine",
        "twisted": "Twisted",
        "beaded": "Beaded",
        "classic-spacer": "Classic Spacer",
        "hammered-gold": "Hammered Gold",
        "braided-ribbon": "Braided Ribbon"

    };

    if (!Object.hasOwn(names, key)) {
        return null;
    }

    const mesh = new T.Group();

    const r = d / 2;

    mesh.name = names[key];

    let width;


    /* =====================================
       METAL COMPONENT
       ===================================== */

    function gold(parent, geometry, position) {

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


    /* Small Gold Prongs */

    function dot(parent, x, y, z, size) {

        gold(

            parent,

            new T.SphereGeometry(
                size, 16, 12
            ),

            new T.Vector3(x, y, z)

        );

    }


    /* =====================================
       CUSTOMIZABLE GEMSTONES
       ===================================== */

    function gem(parent, cut, w, h) {

        const geometry = faceted(
            cut,
            w,
            h
        );

        const object = new T.Mesh(

            geometry,

            createDiamondMaterial(geometry)

        );

        object.userData = {

            isGemstone: true,

            gemstone: "Diamond",

            originalGemstone: "Diamond",

            cut,

            widthMm: w,

            heightMm: h

        };

        parent.add(object);

    }


    /* Stone Placement */

    function seat(a, y, z) {

        const group = new T.Group();

        group.position.copy(

            xyz(a, r + z, y)

        );

        group.rotation.y = a;

        mesh.add(group);

        return group;

    }


    /* =====================================
       01 — CLASSIC SPACER
       ===================================== */

    if (key === "classic-spacer") {

        width = 1.2;

        gold(

            mesh,

            sweep((a, b) =>

                xyz(

                    a,

                    r + .63 +
                    .63 * Math.cos(b),

                    .6 * Math.sin(b)

                )

            )

        );

    }


    /* =====================================
       02 — POLISHED BEADED RING
       ===================================== */

    if (key === "beaded") {

        width = 1.8;

        const R = r + .9;

        const count = Math.ceil(

            Math.PI / Math.asin(.89 / R)

        );


        /* Internal Gold Core */

        gold(

            mesh,

            sweep((a, b) =>

                xyz(

                    a,

                    R + .22 * Math.cos(b),

                    .22 * Math.sin(b)

                )

            )

        );


        /* Individual Polished Beads */

        for (let i = 0; i < count; i++) {

            gold(

                mesh,

                new T.SphereGeometry(
                    .9, 32, 20
                ),

                xyz(

                    tau * i / count,

                    R,

                    0

                )

            );

        }

    }


    /* =====================================
       03 — TWISTED GOLD
       04 — BRAIDED RIBBON
       ===================================== */

    if (

        key === "twisted" ||

        key === "braided-ribbon"

    ) {

        const braid =
            key === "braided-ribbon";

        const strands = braid ? 3 : 2;

        width = braid ? 3.32 : 2.2;


        for (let k = 0; k < strands; k++) {

            gold(

                mesh,

                sweep((a, b) => {

                    const u =

                        (braid ? 5 : 11) * a +

                        tau * k / strands;


                    /* Three Woven Ribbons */

                    if (braid) {

                        return xyz(

                            a,

                            r + 1.17 +

                            .71 * Math.sin(2 * u) +

                            .45 * Math.cos(b),
                            .91 * Math.sin(u) +
                            .75 * Math.sin(b)

                        );

                    }


                    /* Two Twisted Strands */

                    return xyz(

                        a,

                        r + 1.1 +

                        .53 * Math.cos(u) +

                        .57 * Math.cos(b),

                        .53 * Math.sin(u) +

                        .57 * Math.sin(b)

                    );

                }, 576, 24)

            );

        }

    }


    /* =====================================
       05 — HAMMERED GOLD
       ===================================== */

    if (key === "hammered-gold") {

        width = 4.7;

        const seeds = [];

        let seed = 42;


        /* Repeatable Surface Pattern */

        const random = () =>

            (seed = seed * 16807 % 2147483647)

            / 2147483647;


        /* Hammer Impact Locations */

        for (let i = 0; i < 255; i++) {

            const a = tau * random();

            seeds.push([

                (r + 1.6) * Math.sin(a),

                (r + 1.6) * Math.cos(a),

                4.8 * random() - 2.4

            ]);

        }


        /* Rounded Rectangular Profile */

        const edge = x =>

            Math.sign(x) *

            Math.abs(x) ** .35;


        const band = gold(

            mesh,

            sweep((a, b) => {

                const u = Math.cos(b);

                const v = Math.sin(b);

                const k = (
                    u ** 10 + v ** 10
                ) ** (-0.1);

                const c = u * k;

                const y = 2.35 * v * k;

                let radius =
                    r + .8 + .8 * c;


                /* Hammer Only Outer Surface */

                if (c > 0) {

                    const x =
                        (r + 1.6) * Math.sin(a);

                    const z =
                        (r + 1.6) * Math.cos(a);

                    let q = 2;


                    for (const [X, Z, Y] of seeds) {

                        q = Math.min(

                            q,

                            (x - X) ** 2 +

                            (z - Z) ** 2 +

                            (y - Y) ** 2

                        );

                    }


                    radius -=

                        .19 *

                        Math.exp(-q * 1.55) *

                        c *

                        T.MathUtils.smoothstep(

                            2.32 - Math.abs(y),

                            0,

                            .32

                        );

                }

                return xyz(a, radius, y);

            }, 512, 128)

        );

        band.material.roughness = .23;

    }


    /* =====================================
       06 — HALF ETERNITY
       ===================================== */

    if (key === "half-eternity") {

        width = 2.2;


        /* Polished Base Band */

        gold(

            mesh,

            sweep((a, b) =>

                xyz(

                    a,

                    r + .85 +

                    .85 * rounded(Math.cos(b)),

                    1.1 * rounded(Math.sin(b))

                )

            )

        );


        /* Automatic Diamond Count */

        const R = r + 1.72;

        const count = Math.floor(

            Math.PI /

            (2 * Math.asin(.84 / R))

        );


        /* Front Half Only */

        for (let i = 0; i < count; i++) {

            const angle =

                ((i + .5) / count - .5) *

                Math.PI;

            const group = seat(

                angle,

                0,

                1.72

            );


            gem(

                group,

                "round",

                1.6,

                1.6

            );


            /* Four Gold Prongs */

            for (const x of [-.61, .61]) {

                for (const y of [-.59, .59]) {

                    dot(

                        group,

                        x,

                        y,

                        -.03,

                        .13

                    );

                }

            }

        }

    }


    /* =====================================
       07 — FLORAL VINE
       ===================================== */

    if (key === "floral-vine") {

        width = 5.25;


        /* Organic Vine Curve */

        const wave = a =>

            .65 * Math.sin(5 * a) *

            (

                1 - T.MathUtils.smoothstep(

                    -Math.cos(a),

                    -.38,

                    .2

                )

            );


        /* Gold Stem */

        gold(

            mesh,

            sweep((a, b) =>

                xyz(

                    a,

                    r + .68 +

                    .68 * Math.cos(b),

                    wave(a) +

                    .43 * Math.sin(b)

                ),

                360,

                24

            )

        );


        /* Eight Diamond Leaves */

        for (let i = 0; i < 8; i++) {

            const a = (i - 3.5) * .285 - .09;

            const side = i % 2 ? 1 : -1;


            const group = seat(

                a,

                wave(a),

                1.48

            );


            /* Alternating Leaf Orientation */

            const slope = Math.atan(
                (
                    wave(a + .05) -
                    wave(a - .05)
                ) /

                (.1 * (r + 1.48))

            );

            group.rotateZ(

                slope - side * .94

            );

            group.translateY(side * 1.392);

            group.scale.setScalar(1.20);


            /* Marquise Leaf */

            gem(

                group,

                "marquise",

                1.19,

                2.32

            );


            /* Leaf Support */

            gold(

                group,

                new T.CylinderGeometry(

                    .1,

                    .1,

                    2.32,

                    12

                ),

                new T.Vector3(
                    0, 0, -.32
                )

            );


            /* Delicate Leaf Prongs */

            for (const y of [-1.13, 1.13]) {

                const pin = gold(

                    group,

                    new T.CylinderGeometry(

                        .085,

                        .085,

                        .48,

                        10

                    ),

                    new T.Vector3(

                        0,

                        y,

                        -.15

                    )

                );

                pin.rotation.x =
                    Math.PI / 2;


                dot(

                    group,

                    0,

                    y,

                    .09,

                    .105

                );

            }

        }

    }


    /* =====================================
       RETURN DESIGN
       ===================================== */

    return {

        mesh,

        name: mesh.name,

        id,

        width,

        bend: () => 0,

        image:

            "../assets/images/collections/rings/bands/" +

            key +

            ".webp"

    };

}
/* =========================================
   VALÉORIN — SIGNATURE BANDS III
   ========================================= */

function studioSix(id, d) {

    const k = id.slice(5);

    const names = {

        "paperclip-chain": "Paperclip Chain",
        "milgrain-edge": "Milgrain Edge",
        "fluted-gold": "Fluted Gold",
        "open-orbit": "Open Orbit",
        "deco-fan": "Deco Fan",
        "square-notch": "Square Notch"

    };

    if (!Object.hasOwn(names, k)) {
        return null;
    }

    const mesh = new T.Group();

    const r = d / 2;
    const R = r + .8;

    mesh.name = names[k];

    let width;

    let bend = () => 0;


    /* =====================================
       METAL COMPONENTS
       ===================================== */

    function gold(g, p, parent = mesh) {

        const object = new T.Mesh(

            g,

            createMetalMaterial("Rose Gold")

        );

        if (p) {
            object.position.copy(p);
        }

        parent.add(object);

        return object;

    }


    /* Rounded Band Generator */

    function band(w, gap = 0) {

        return gold(

            sweep((a, b) =>

                xyz(

                    a,

                    R + .8 *
                    rounded(Math.cos(b)),

                    bend(a) +

                    w / 2 *
                    rounded(Math.sin(b))

                ),

                360,

                24,

                gap

            )

        );

    }


    /* =========================================
       01 — LUXURY PAPERCLIP CHAIN
       ========================================= */

    if (k === "paperclip-chain") {

        width = 4.30;

        const radius = r + 1.84;

        const pairs = Math.round(

            tau * radius / 11

        );

        const pitch = Math.PI * radius / pairs;


        /* Alternating Large & Small Links */

        for (let i = 0; i < pairs * 2; i++) {

            const link = i % 2 === 0;


            /* Metal Thickness */

            const wire = link ? .57 : .53;


            /* Link Height */

            const h = link ? 1.63 : 1.36;


            /* Link Length */

            const L = pitch / 2 +

                (link ? .78 : .47);


            const points = [];


            /* Rounded Rectangular Profile */

            for (let j = 0; j < 96; j++) {

                const b = tau * j / 96;

                const c = Math.cos(b);

                const s = Math.sin(b);

                const m = (

                    c ** 4 + s ** 4

                ) ** (-.25);


                const x = L * c * m;

                const y = h * s * m;


                /* Interlocking Arrangement */

                points.push(

                    xyz(

                        i * Math.PI / pairs +

                        x / radius,

                        radius + (link ? 0 : y),

                        link ? y : 0

                    )

                );

            }


            /* Smooth Polished Gold Links */

            const curve =

                new T.CatmullRomCurve3(

                    points,

                    true

                );


            gold(

                new T.TubeGeometry(

                    curve,

                    144,

                    wire,

                    20,

                    true

                )

            );

        }

    }


    /* =====================================
       02 — MILGRAIN EDGE
       ===================================== */

    if (k === "milgrain-edge") {

        width = 5.4;


        /* Satin Gold Centre */

        const centre = band(5.2);

        centre.material.roughness = .36;


        /* Fine Gold Beads */

        const count = Math.round(

            tau * (r + 1.5) / .39

        );


        const beads = new T.InstancedMesh(

            new T.SphereGeometry(
                .19, 12, 8
            ),

            createMetalMaterial("Rose Gold"),

            2 * count

        );


        for (let i = 0; i < 2 * count; i++) {

            const position = xyz(

                tau * i / count,

                r + 1.5,

                i < count ? -2.49 : 2.49

            );

            beads.setMatrixAt(

                i,

                new T.Matrix4()
                    .setPosition(position)

            );

        }


        beads.instanceMatrix.needsUpdate = true;

        beads.name = "Milgrain Bead Borders";

        mesh.add(beads);

    }


    /* =====================================
       03 — FLUTED GOLD
       ===================================== */

    if (k === "fluted-gold") {

        width = 5.2;

        const count = Math.round(

            tau * R / 1.46

        );


        /* Rounded Vertical Fluting */

        gold(

            sweep((a, b) => {

                const c =
                    rounded(Math.cos(b));

                const rib = Math.pow(

                    .5 + .5 *
                    Math.cos(count * a),

                    .36

                );


                return xyz(

                    a,

                    R + .8 * c +

                    .38 * Math.max(c, 0) * rib,

                    2.6 *
                    rounded(Math.sin(b))

                );

            },

            count * 20,

            32)

        );

    }


    /* =====================================
       04 — OPEN ORBIT
       ===================================== */

    if (k === "open-orbit") {

        width = 3.6;

        const gap = Math.asin(

            3.4 / R

        );


        /* Open-ended Gold Band */

        band(1.7, gap);


        /* Polished Terminal Spheres */

        for (const a of [-gap, gap]) {

            gold(

                new T.SphereGeometry(

                    1.8,

                    40,

                    24

                ),

                xyz(

                    a,

                    R + 1.02,

                    0

                )

            );

        }

    }


    /* =====================================
       05 — SQUARE NOTCH
       ===================================== */

    if (k === "square-notch") {

        const gap = Math.asin(

            4.6 / R

        );


        /* Raised Shoulders */

        gold(

            sweep((a, b) => {

                const c = Math.cos(a);

                const z = Math.max(
                    0, R * c
                );

                const lift =

                    (R - Math.sqrt(
                        R * R - 4.6 ** 2
                    )) *

                    T.MathUtils.smoothstep(

                        z,

                        R * .5,

                        R * Math.cos(gap)

                    );


                const p = xyz(

                    a,

                    R + .8 *
                    rounded(Math.cos(b)),

                    .725 *
                    rounded(Math.sin(b))

                );

                p.z += lift;

                return p;

            }, 360, 24, gap)

        );


        /* Rectangular U Profile */

        const path = new T.Shape();

        const outline = [

            [-4.95, .62],

            [-2.75, .62],

            [-2.75, -1.54],

            [2.75, -1.54],

            [2.75, .62],

            [4.95, .62],

            [4.95, -.62],

            [4, -.62],

            [4, -2.78],

            [-4, -2.78],

            [-4, -.62],

            [-4.95, -.62]

        ];


        outline.forEach(([x, y], i) => {

            if (i === 0) {

                path.moveTo(x, y);

            } else {

                path.lineTo(x, y);

            }

        });

        path.closePath();


        /* Polished Bevelled Corners */

        const geometry =
            new T.ExtrudeGeometry(

                path,

                {

                    depth: 1.25,

                    bevelThickness: .1,

                    bevelSize: .1,

                    bevelSegments: 3

                }

            );

        geometry.translate(

            0,

            0,

            R - .625

        );

        gold(geometry);

        width = 5.8;

    }


    /* =====================================
       06 — ART DECO FAN
       ===================================== */

    if (k === "deco-fan") {

        width = 1.38;


        /* Angular Crown Base */

        bend = a =>

            -2 * Math.max(

                0,

                1 -

                Math.acos(

                    T.MathUtils.clamp(

                        Math.cos(a),

                        -1,

                        1

                    )

                ) / .53

            );


        band(width);


        /* Five Graduated Diamonds */

        for (let i = -2; i <= 2; i++) {

            const a = i * .163;

            const h = [

                3.75,

                3,

                2.32

            ][Math.abs(i)];

            const w = 1.32;


            /* Individual Setting */

            const seat = new T.Group();

            seat.position.copy(

                xyz(

                    a,

                    R + .86,

                    bend(a) - .36

                )

            );

            seat.rotation.y = a;

            seat.rotateZ(i * .15);

            seat.translateY(-h / 2);

            mesh.add(seat);


            /* Gold Base Support */

            gold(

                new T.BoxGeometry(

                    1.42,

                    .22,

                    .55

                ),

                new T.Vector3(

                    0,

                    h / 2,

                    -.22

                ),

                seat

            );


            /* Pointed Art Deco Diamonds */

            const geometry = faceted(

                i === 0

                    ? "deco-centre"

                    : "deco-side",

                w,

                h

            );


            const stone = new T.Mesh(

                geometry,

                createDiamondMaterial(
                    geometry
                )

            );


            stone.userData = {

                isGemstone: true,

                gemstone: "Diamond",

                originalGemstone: "Diamond",

                cut: "baguette",

                widthMm: w,

                heightMm: h

            };

            seat.add(stone);


            /* Precision Angular Gold Setting */

            const tipHeight = i === 0

                ? h * .17

                : h * .11;

            const railHeight = h - tipHeight;


            for (const s of [-1, 1]) {

                /* Vertical Side Rails */

                gold(

                    new T.BoxGeometry(

                        .105,

                        railHeight,

                        .38

                    ),

                    new T.Vector3(

                        s * w / 2,

                        tipHeight / 2,

                        -.16

                    ),

                    seat

                );


                /* Sloping Crown Edges */

                const start = new T.Vector3(

                    s * w / 2,

                    -h / 2 + tipHeight,

                    -.08

                );

                const end = new T.Vector3(

                    0,

                    -h / 2,

                    -.08

                );

                const curve =

                    new T.LineCurve3(

                        start,

                        end

                    );

                gold(

                    new T.TubeGeometry(

                        curve,

                        12,

                        .062,

                        12,

                        false

                    ),

                    null,

                    seat

                );

            }


            /* Single Gold Tip Prong */

            gold(

                new T.SphereGeometry(

                    .115,

                    20,

                    14

                ),

                new T.Vector3(

                    0,

                    -h / 2,

                    .035

                ),

                seat

            );

        }

    }


    /* =====================================
       RETURN JEWELLERY DESIGN
       ===================================== */

    return {
        mesh, id, name: mesh.name, width, bend, image: "../assets/images/collections/rings/bands/" + k + ".webp"
    };

}
/* =========================================
   VALÉORIN — SIGNATURE BANDS IV
   ========================================= */

function colourBand(id, d) {

    const k = id.slice(5);

    const names = {

        "constellation": "Constellation",
        "baguette-cuff": "Baguette Cuff",
        "jade-trio": "Jade Trio",
        "sapphire-ombre": "Sapphire Ombré",
        "blush-peak": "Blush Peak",
        "ruby-channel": "Ruby Channel"

    };

    if (!Object.hasOwn(names, k)) {
        return null;
    }

    const mesh = new T.Group();

    mesh.name = names[k];

    const R = d / 2 + .72;

    const r = R + .78;

    const cuff = k === "baguette-cuff";

    const ruby = k === "ruby-channel";

    const pink = k === "blush-peak";


    /* =====================================
       BAND CURVATURE
       ===================================== */

    function bend(a) {

        const x = Math.acos(

            T.MathUtils.clamp(
                Math.cos(a), -1, 1
            )

        ) * r;

        /* Constellation — Angular Shoulder Arch */

        if (k === "constellation") {

            const span = 6.25;

            const height = 1.42;

            const dip = .52;


            /* Central Jewellery Arch */

            if (x <= span) {

                const u = x / span;

                return height -

                    (height + dip) *

                    Math.pow(u, 1.75);

            }


            /* Distinct Angular Shoulders */

            if (x < 8.8) {

                const u =

                    (x - span) /

                    (8.8 - span);

                return -dip *

                    Math.pow(1 - u, 2);

            }


            /* Smooth Rear Band */

            return 0;

        }
        /* Deep Sapphire Chevron */

        if (k === "sapphire-ombre") {

            const depth = 4.45;

            const span = 10.5;

            if (x >= span) return 0;

            const u = x / span;

            return -depth *

                (1 - Math.pow(u, .94));

        }

        if (pink) {

            return -1.6 *
                Math.exp(-((x / 4) ** 2));

        }

        return 0;

    }


    /* =====================================
       POLISHED GOLD COMPONENTS
       ===================================== */

    function gold(parent, geometry,
                  x = 0, y = 0, z = 0) {

        const object = new T.Mesh(

            geometry,

            createMetalMaterial("Rose Gold")

        );

        object.position.set(x, y, z);

        parent.add(object);

        return object;

    }


    /* Main Band */

    gold(

        mesh,

        sweep((a, b) =>

            xyz(

                a,

                R + .72 * Math.cos(b),

                bend(a) +

                (ruby ? 1.48 : .64) *
                Math.sin(b)

            ),

            320,

            28,

            cuff ? 4.55 / r : 0

        )

    );


    /* =====================================
       PRECISION GEMSTONE SETTINGS
       ===================================== */

    function stone(

        x,

        y,

        w,

        h = w,

        gem = "Diamond",

        cut = "round",

        color

    ) {

        const a = x / r;

        const group = new T.Group();

        group.position.copy(

            xyz(a, r, y)

        );

        group.rotation.y = a;

        mesh.add(group);

        const jade = gem === "Jade";


        /* Gemstone Geometry */

        const geometry = jade

            ? new T.SphereGeometry(
                1, 40, 24
            )

            : faceted(

                cut === "baguette"
                    ? "emerald"
                    : cut,

                w,

                h

            );


        /* Optical Gemstone Material */

        const material = jade

            ? new T.MeshPhysicalMaterial({

                color: 0x38ad48,

                metalness: 0,

                roughness: .2,

                clearcoat: 1,

                clearcoatRoughness: .06,

                ior: 1.66,

                envMapIntensity: 1.2

            })

            : createDiamondMaterial(

                geometry,

                color ? {

                    color,

                    absorption: color,

                    ior: 1.77,

                    dispersion: .4,

                    density: .06

                } : {}

            );


        const object = new T.Mesh(

            geometry,

            material

        );

        group.add(object);


        /* Smooth Jade Cabochon */

        if (jade) {

            object.scale.set(

                w / 2,

                h / 2,

                w * .32

            );

        }


        /* Customization Metadata */

        object.userData = {

            isGemstone: true,

            gemstone: gem,

            originalGemstone: gem,

            cut,

            widthMm: w,

            heightMm: h

        };


        /* Circular Gold Bezel */

        if (jade || k === "constellation") {

            gold(

                group,

                new T.TorusGeometry(

                    w / 2 + .04,

                    .115,

                    12,

                    48

                )

            );

        }


        /* Micro Gold Prongs */

        else if (!ruby) {

            for (const s of [-1, 1]) {

                for (const t of [-1, 1]) {

                    const pin = gold(

                        group,

                        new T.CylinderGeometry(

                            .105,

                            .13,

                            .54,

                            12

                        ),

                        s * w *
                        (cuff ? .47 : .35),

                        t * h *
                        (cuff ? .4 : .35),

                        .03

                    );

                    pin.rotation.x =
                        Math.PI / 2;

                }

            }

        }

    }


    let width = 3;


    /* =====================================
       01 — TAPERED BAGUETTE CUFF
     ===================================== */

    if (cuff) {

        width = 2.2;

        for (const s of [-1, 1]) {

            const a = s * 3.8 / r;

            const group = new T.Group();

            group.position.copy(

                xyz(a, r, 0)

            );

            group.rotation.y = a;

            mesh.add(group);


            /* Tapered Diamond Dimensions */

            const w = 3.35;

            const h = 1.82;


            /* Mirrored Diamond Cuts */

            const cut = s === 1

                ? "taper-right"

                : "taper-left";


            const geometry = faceted(

                cut,

                w,

                h

            );


            /* Optical Diamond Material */

            const diamond = new T.Mesh(

                geometry,

                createDiamondMaterial(
                    geometry
                )

            );


            diamond.userData = {

                isGemstone: true,

                gemstone: "Diamond",

                originalGemstone: "Diamond",

                cut: "baguette",

                widthMm: w,

                heightMm: h

            };

            group.add(diamond);


            /* Matching Tapered Gold Support */

            const shape = new T.Shape();

            shape.moveTo(

                -s * w / 2,

                -.55

            );

            shape.lineTo(

                s * w / 2,

                -.91

            );

            shape.lineTo(

                s * w / 2,

                .91

            );

            shape.lineTo(

                -s * w / 2,

                .55

            );

            shape.closePath();


            const base = new T.ExtrudeGeometry(

                shape,

                {

                    depth: .35,

                    bevelEnabled: true,

                    bevelThickness: .04,

                    bevelSize: .04,

                    bevelSegments: 3

                }

            );

            gold(

                group,

                base,

                0,

                0,

                -.55

            );


            /* Wide and Narrow End Bars */

            for (const end of [-1, 1]) {

                const outer = end === s;

                const height = outer

                    ? 1.86

                    : 1.16;


                gold(

                    group,

                    new T.BoxGeometry(

                        .115,

                        height,

                        .46

                    ),

                    end * w / 2,

                    0,

                    -.13

                );


                /* Gold Corner Prongs */

                for (const side of [-1, 1]) {

                    gold(

                        group,

                        new T.SphereGeometry(

                            .105,

                            16,

                            12

                        ),

                        end * w / 2,

                        side * height * .45,

                        .065

                    );

                }

            }

        }

    }


    /* =====================================
       02 — CONSTELLATION
       ===================================== */

        else if (k === "constellation") {

        width = 3.2;

        const diamonds = [

            [-7.90, -.08, 1.00],

            [-6.35, -.62, 1.12],

            [-4.65, .14, 1.75],

            [.85, .05, .88],

            [2.65, .18, 1.82],

            [4.48, -.20, 1.12],

            [6.10, -.61, 1.08],

            [7.65, .02, 1.00]

        ];

        for (const [x, offset, size] of diamonds) {

            const a = x / r;

            const y = bend(a) + offset;

            stone(

                x,

                y,

                size,

                size,

                "Diamond",

                "round"

            );

        }

    }


    /* =====================================
       03 — JADE TRIO
       ===================================== */

    else if (k === "jade-trio") {

        width = 5.4;

        for (const i of [-1, 0, 1]) {

            const size = i === 0
                ? 5
                : 3;

            stone(

                i * 4.38,

                0,

                size,

                size,

                "Jade",

                "cabochon"

            );

        }

    }


    /* =====================================
       04 — RUBY CHANNEL
       ===================================== */

    else if (ruby) {

        width = 3;


        /* Upper & Lower Gold Rails */

        for (const s of [-1, 1]) {

            gold(

                mesh,

                sweep((a, b) =>

                    xyz(

                        a,

                        R + .57 +
                        .22 * Math.cos(b),

                        s * 1.22 +
                        .22 * Math.sin(b)

                    )

                )

            );

        }


        /* Nine Princess Cut Rubies */

        for (let i = -4; i <= 4; i++) {

            stone(

                i * 2.06,

                0,

                2,

                2,

                "Ruby",

                "princess",

                0xc50936

            );

        }

    }


    /* =====================================
       05 — BLUSH PEAK
       ===================================== */

    else if (pink) {

        width = 4.6;


        /* Pear Cut Pink Sapphire */

        stone(

            0,

            bend(0) - 1.12,

            3,

            4,

            "Pink Sapphire",

            "pear",

            0xf34290

        );


        /* Six Graduated Side Diamonds */

        for (const s of [-1, 1]) {

            [2.42, 3.98, 5.25]

                .forEach((x, i) => {

                    stone(

                        s * x,

                        bend(x / r),

                        1.55 - i * .26

                    );

                });

        }

    }

    /* =====================================
       06 — SAPPHIRE OMBRÉ
       ===================================== */

        else if (k === "sapphire-ombre") {

        width = 2.2;

        /* Royal Blue to Ice Blue */

        const blues = [

            0x071d79,

            0x0b329c,

            0x164db8,

            0x316ad1,

            0x6396ec,

            0xa1c5fa,

            0xe1efff

        ];


        /* Graduated Sapphire Dimensions */

        const sizes = [

            2.00,

            1.80,

            1.65,

            1.50,

            1.34,

            1.20,

            1.08

        ];


        /* Even Spacing Along Deep V */

        const positions = [

            0,

            1.82,

            3.48,

            5.00,

            6.38,

            7.63,

            8.76

        ];


        for (let i = -6; i <= 6; i++) {

            const j = Math.abs(i);

            const x = Math.sign(i) *
                positions[j];

            const size = sizes[j];

            stone(

                x,

                bend(x / r),

                size,

                size,

                "Blue Sapphire",

                "round",

                blues[j]

            );

        }

    }


    /* =====================================
       RETURN JEWELLERY DESIGN
       ===================================== */

    return {

        mesh,

        name: mesh.name,

        id,

        width,

        bend,

        image:

            "../assets/images/collections/rings/bands/" +

            k +

            ".webp"

    };

}
/* =========================================
   VALÉORIN — SIGNATURE BANDS V
   ========================================= */

function batchFive(id, d) {

    const k = id.slice(5);

    const data = {

        "scalloped-lace": [
            "Scalloped Lace", 3.5
        ],

        "sapphire-horizon": [
            "Sapphire Horizon", 3.2
        ],

        "starlight": [
            "Starlight", 5.3
        ],

        "laurel-wreath": [
            "Laurel Wreath", 3.9
        ]

    };

    if (!Object.hasOwn(data, k)) {
        return null;
    }

    const [name, width] = data[k];

    const mesh = new T.Group();

    mesh.name = name;

    const lace = k === "scalloped-lace";

    const blue = k === "sapphire-horizon";

    const star = k === "starlight";

    const r = d / 2 + 1.5;

    const angle = a => Math.atan2(

        Math.sin(a),

        Math.cos(a)

    );


    /* =====================================
       STAR DIAMOND POSITIONS
       ===================================== */

    const stars = [

        [-11, .1],

        [-7, -1],

        [-4, .85],

        [0, -.32],

        [4, .85],

        [7, -1],

        [11, .1]

    ];


    const leaves = Math.round(

        tau * r / 3.35

    );


    /* =====================================
       METAL COMPONENTS
       ===================================== */

    function gold(geometry) {

        const object = new T.Mesh(

            geometry,

            createMetalMaterial("Rose Gold")

        );

        mesh.add(object);

        return object;

    }


    /* =====================================
       PRECISION SURFACE ENGRAVING
       ===================================== */

    function relief(a, y) {


        /* Eight-point Star Engraving */

        if (star) {

            const x = r * angle(a);

            for (const [u, v] of stars) {

                const X = x - u;

                const Y = y - v;

                const L = u === 0
                    ? 1.93
                    : 1.42;

                if (

                    Math.abs(X) > L ||

                    Math.abs(Y) > L

                ) continue;


                const t = Math.atan2(Y, X);

                const ray = Math.round(

                    t * 4 / Math.PI

                );

                const z =

                    t - ray * Math.PI / 4;

                const q = Math.hypot(X, Y);


                /* Alternating Long & Short Rays */

                const edge =

                    q * Math.cos(z) /

                    (ray % 2 ? L * .69 : L)

                    +

                    Math.abs(
                        q * Math.sin(z)
                    ) / .24;


                if (edge < 1) {

                    return -.24 * (1 - edge);

                }

            }

            return 0;

        }


                /* =================================
           SCULPTED LAUREL LEAVES
           ================================= */

        const v = Math.abs(y);

        const u = angle(

            a * leaves

        ) / Math.PI;


        /* Central Gold Stem */

        const stem = .09 *

            Math.exp(-140 * v * v);


        /* Diagonal Botanical Leaf Shape */

        const mid =

            .94 - .76 * u +

            .09 * (1 - u * u);


        /* Pointed Leaf Ends */

        const w = .59 * (1 - u * u);

        const q = v - mid;


        if (

            w < .001 ||

            Math.abs(q) >= w

        ) {

            return stem;

        }


        const t = q / w;


        /* Individual Leaf Surface */

        const mask =

            (1 - u * u) *

            (1 - t * t);


        /* Deep Central Leaf Vein */

        const vein =

            .125 *

            Math.exp(-((q / .058) ** 2));


        /* Fine Botanical Engraving */

        const lines =

            .017 *

            Math.cos(

                34 * (

                    u - .58 * Math.abs(q)

                )

            );


        return stem +

            mask ** .62 *

            (.31 - vein + lines);

    }


    /* =====================================
       DOMED GOLD BAND PROFILE
       ===================================== */

    function crown(y) {

        const u = 2 * y / width;

        const height = star ? .54 : .16;

        return height * (1 - u * u);

    }


    /* =====================================
       STARLIGHT & LAUREL WREATH
       ===================================== */

    if (star || k === "laurel-wreath") {

        const band = gold(

            sweep((a, b) => {

                const c = Math.cos(b);

                const y =

                    width / 2 *

                    Math.sin(b);


                /* Smooth Rounded Edges */

                const edge =

                    Math.sign(c) *

                    Math.abs(c) ** .32;


                /* Outer Surface Only */

                const fade =

                    T.MathUtils.smoothstep(

                        c,

                        0,

                        .32

                    );


                /* Convex Gold Profile */

                const radius =

                    r - .75 +

                    .75 * edge +

                    fade * (

                        crown(y) +

                        relief(a, y)

                    );


                return xyz(

                    a,

                    radius,

                    y

                );

            },

            star ? 1080 : leaves * 48,

            160)

        );


        /* Brushed Satin Gold Finish */

        band.material.roughness =

            star ? .39 : .33;

    }


    /* =====================================
       CUSTOMIZABLE GEMSTONE ENGINE
       ===================================== */

    function gem(a, y, w, h = w) {

        const cut = blue

            ? "oval"

            : "round";


        const geometry = faceted(

            cut,

            w,

            h

        );


        /* Deep Blue Sapphire Optics */

        const material =

            createDiamondMaterial(

                geometry,

                blue ? {

                    color: 0x385ac0,

                    absorption: 0x143694,

                    density: .065,

                    ior: 1.77,

                    dispersion: .38

                } : {}

            );


        const object = new T.Mesh(

            geometry,

            material

        );

        object.rotation.y = a;

                /* Domed Surface Diamond Placement */

        if (star) {

            const c = Math.sqrt(

                1 - (2 * y / width) ** 2

            );


            const surface =

                r - .75 +

                .75 * c ** .32 +

                crown(y) +

                .015;


            object.position.copy(

                xyz(

                    a,

                    surface,

                    y

                )

            );


            /* Follow Gold Surface Angle */

            object.rotateX(

                -Math.atan(

                    (

                        4.32 +

                        .96 * c ** (-1.68)

                    ) *

                    y / width ** 2

                )

            );

        } else {

            object.position.copy(

                xyz(a, r + .09, y)

            );

        }


        const gemstone = blue

            ? "Blue Sapphire"

            : "Diamond";


        object.userData = {

            isGemstone: true,

            gemstone,

            originalGemstone: gemstone,

            cut,

            widthMm: w,

            heightMm: h

        };

        mesh.add(object);


        /* Polished Gold Bezel */

        if (blue || lace) {

            const bezel = gold(

                new T.TorusGeometry(

                    h / 2 + .06,

                    blue ? .16 : .09,

                    12,

                    48

                )

            );


            /* Match Oval Stone Shape */

            bezel.scale.x =

                (w + .12) / (h + .12);


            bezel.position.copy(

                object.position

            );

            bezel.rotation.y = a;

        }

    }


    /* =====================================
       01 — STARLIGHT
       ===================================== */

    if (star) {

        for (const [x, y] of stars) {

            gem(

                x / r,

                y,

                x === 0 ? 1.12 : .84

            );

        }

    }


    /* =====================================
       02 — SAPPHIRE HORIZON
       ===================================== */

    if (blue) {


        /* Rounded Gold Shank */

        gold(

            sweep((a, b) =>

                xyz(

                    a,

                    r - .75 +

                    .75 * Math.cos(b),

                    .81 * Math.sin(b)

                )

            )

        );


        /* Five Graduated Oval Sapphires */

        for (let i = -2; i <= 2; i++) {

            const j = Math.abs(i);


            const position = [

                0,

                4.56,

                8.42

            ][j];


            const stoneWidth = [

                4.5,

                3.55,

                3.15

            ][j];


            const stoneHeight = [

                2.7,

                2.24,

                2.1

            ][j];


            gem(

                Math.sign(i) * position / r,

                0,

                stoneWidth,

                stoneHeight

            );

        }

    }


        /* =====================================
       03 — OPENWORK SCALLOPED LACE
       ===================================== */

    if (lace) {

        const pitch = .57;

        const end = 2.5 * pitch;

        const size = r / 10.15;


        /* Repeating Jewellery Arches */

        const arc = a => Math.abs(

            Math.cos(

                Math.PI * a / pitch

            )

        );


        /* Upper Fine Gold Border */

        const top = a =>

            1.34 - .86 * arc(a);


        /* Lower Diamond Scallops */

        const low = a =>

            .86 - 2.17 * arc(a) ** .83;


        /* =================================
           UPPER BORDER & REAR GOLD BAND
           ================================= */

        gold(

            sweep((a, b) => {

                const x = Math.abs(angle(a));

                const t = T.MathUtils.smoothstep(

                    x,

                    end,

                    end + .28

                );


                const y = x < end

                    ? top(x)

                    : 1.34 - .44 * t;


                const depth = .39 + .36 * t;


                return xyz(

                    a,

                    r - depth +

                    depth * Math.cos(b),

                    size * y +

                    (.22 + .38 * t) *

                    Math.sin(b)

                );

            },

            720,

            20)

        );


        /* =================================
           FIVE LOWER OPENWORK SCALLOPS
           ================================= */

        const points = [];

        for (let i = 0; i <= 400; i++) {

            const a = end * (i / 200 - 1);

            points.push(

                xyz(

                    a,

                    r - .27,

                    size * low(a)

                )

            );

        }


        const curve = new T.CatmullRomCurve3(

            points

        );


        gold(

            new T.TubeGeometry(

                curve,

                500,

                .325,

                14,

                false

            )

        );


        /* =================================
           FINE MILGRAIN GOLD DETAILING
           ================================= */

        const dots = [];

        for (let i = 0; i <= 120; i++) {

            const a = end * (i / 60 - 1);


            /* Upper Border Beads */

            dots.push(

                xyz(

                    a,

                    r + .01,

                    size * top(a)

                )

            );


            /* Lower Border Beads */

            dots.push(

                xyz(

                    a,

                    r + .02,

                    size * (low(a) - .19)

                )

            );

        }


        const beads = new T.InstancedMesh(

            new T.SphereGeometry(

                .123 * size,

                10,

                8

            ),

            createMetalMaterial("Rose Gold"),

            dots.length

        );


        dots.forEach((position, i) => {

            beads.setMatrixAt(

                i,

                new T.Matrix4()

                    .setPosition(position)

            );

        });


        beads.instanceMatrix.needsUpdate = true;

        mesh.add(beads);


        /* =================================
           FIVE LARGE ROUND DIAMONDS
           ================================= */

        for (let i = -2; i <= 2; i++) {

            const a = i * pitch;

            gem(

                a,

                -.48 * size,

                1.48 * size

            );


            /* Graduated Micro Diamonds */

            for (const s of [-1, 1]) {

                for (const delta of [.125, .192]) {

                    const b = a + s * delta;

                    gem(

                        b,

                        size * low(b),

                        .51 * size

                    );

                }

            }

        }


        /* =================================
           DIAMONDS AT ARCH JOINTS
           ================================= */

        for (let i = -2; i <= 3; i++) {

            const a = (i - .5) * pitch;

            gem(

                a,

                .77 * size,

                .88 * size

            );

        }

    }


    /* =====================================
       RETURN JEWELLERY DESIGN
       ===================================== */

    return {
        mesh, id, name, width, bend: () => 0, image: "../assets/images/collections/rings/bands/" + k + ".webp"
    };

}
/* =========================================
   VALÉORIN — PRECISION EMERALD RHYTHM
   ========================================= */

function emeraldRhythm(d) {

    const mesh = new T.Group();

    mesh.name = "Emerald Rhythm";

    const R = d / 2 + .75;

    const r = R + 1.08;


    /* Polished Gold Components */

    function gold(parent, geometry,
                  x = 0, y = 0, z = 0) {

        const object = new T.Mesh(

            geometry,

            createMetalMaterial("Rose Gold")

        );

        object.position.set(x, y, z);

        parent.add(object);

        return object;

    }


    /* =====================================
       SLIM POLISHED GOLD BAND
       ===================================== */

    gold(

        mesh,

        sweep((a, b) =>

            xyz(

                a,

                R + .75 *
                rounded(Math.cos(b)),

                .79 *
                rounded(Math.sin(b))

            ),

            360,

            32

        )

    );


    /* =====================================
       RECTANGULAR EMERALD OUTLINE
       ===================================== */

    function ring(s, z) {

        const x = 1.21 * s;

        const y = 1.66 * s;

        const c = .16 * s;

        return [

            [x, y - c, z],

            [x - c, y, z],

            [-x + c, y, z],

            [-x, y - c, z],

            [-x, -y + c, z],

            [-x + c, -y, z],

            [x - c, -y, z],

            [x, -y + c, z]

        ];

    }


    /* =====================================
       SIX-LEVEL EMERALD STEP CUT
       ===================================== */

    function stepCut() {

        const layers = [

            ring(.36, -.86),

            ring(.72, -.43),

            ring(1, 0),

            ring(.90, .16),

            ring(.78, .29),

            ring(.64, .37)

        ];

        const vertices = [];

        for (let i = 0; i < 8; i++) {

            const j = (i + 1) % 8;


            /* Lower Pavilion */

            vertices.push(

                0, 0, -.86,

                ...layers[0][j],

                ...layers[0][i]

            );


            /* Precision Step Facets */

            for (let n = 1;
                 n < layers.length;
                 n++) {

                const a = layers[n - 1];

                const b = layers[n];

                vertices.push(

                    ...a[i],

                    ...a[j],

                    ...b[j],

                    ...a[i],

                    ...b[j],

                    ...b[i]

                );

            }


            /* Flat Table */

            vertices.push(

                0, 0, .37,

                ...layers[5][i],

                ...layers[5][j]

            );

        }


        const geometry = new T.BufferGeometry();

        geometry.setAttribute(

            "position",

            new T.Float32BufferAttribute(

                vertices,

                3

            )

        );

        geometry.computeVertexNormals();

        return geometry;

    }


    /* =====================================
       RECTANGULAR GOLD BEZEL
       ===================================== */

    function frame() {

        const shape = new T.Shape();

        const hole = new T.Path();


        function trace(path, points) {

            points.forEach(([x, y], i) => {

                if (i === 0) {

                    path.moveTo(x, y);

                } else {

                    path.lineTo(x, y);

                }

            });

            path.closePath();

        }


        /* Outer Gold Frame */

        trace(

            shape,

            ring(1.18, 0)

        );


        /* Inner Gemstone Opening */

        trace(

            hole,

            ring(.995, 0).reverse()

        );

        shape.holes.push(hole);


        return new T.ExtrudeGeometry(

            shape,

            {

                depth: .83,

                bevelEnabled: true,

                bevelThickness: .07,

                bevelSize: .065,

                bevelSegments: 4

            }

        );

    }


    /* =====================================
       ALTERNATING EMERALDS & DIAMONDS
       ===================================== */

    for (let i = -3; i <= 3; i++) {

        const a = i * 3.5 / r;

        const green = i % 2 === 0;


        const group = new T.Group();

        group.position.copy(

            xyz(a, r, 0)

        );

        group.rotation.y = a;

        mesh.add(group);


        /* Emerald or Round Diamond */

        const geometry = green

            ? stepCut()

            : faceted(

                "round",

                2.76,

                2.76

            );


        /* =================================
           GEMSTONE OPTICAL MATERIAL
           ================================= */

        const material = createDiamondMaterial(

            geometry,

            green ? {

                color: 0x35cb86,

                absorption: 0x007244,

                ior: 1.58,

                density: .11,

                dispersion: .22

            } : {}

        );


        const stone = new T.Mesh(

            geometry,

            material

        );


        const gemstone = green

            ? "Emerald"

            : "Diamond";


        stone.userData = {

            isGemstone: true,

            gemstone,

            originalGemstone: gemstone,

            cut: green ? "emerald" : "round",

            widthMm: green ? 2.42 : 2.76,

            heightMm: green ? 3.32 : 2.76

        };

        group.add(stone);


        /* =================================
           EMERALD GOLD SETTING
           ================================= */

        if (green) {

            gold(

                group,

                frame(),

                0,

                0,

                -.72

            );

        }


        /* =================================
           FOUR-PRONG DIAMOND SETTING
           ================================= */

        else {

            /* Gold Support Basket */

            gold(

                group,

                new T.TorusGeometry(

                    1.23,

                    .16,

                    12,

                    48

                ),

                0,

                0,

                -.34

            );


            /* Four Individual Prongs */

            for (const x of [-1, 1]) {

                for (const y of [-1, 1]) {

                    const pin = gold(

                        group,

                        new T.CylinderGeometry(

                            .135,

                            .17,

                            .86,

                            16

                        ),

                        x,

                        y,

                        -.27

                    );

                    pin.rotation.x =
                        Math.PI / 2;


                    /* Rounded Gold Tips */

                    gold(

                        group,

                        new T.SphereGeometry(

                            .175,

                            18,

                            12

                        ),

                        x,

                        y,

                        .16

                    );

                }

            }

        }

    }


    /* =====================================
       RETURN EMERALD RHYTHM
       ===================================== */

    return {

        id: "band-emerald-rhythm",

        mesh,

        name: mesh.name,

        width: 4.1,

        bend: () => 0,

        image:

            "../assets/images/collections/rings/bands/emerald-rhythm.webp"

    };

}