import * as T from "three";
import {createMetalMaterial} from "../materials/metal.js";
import { createDiamondMaterial } from "../materials/diamond.js";
import { createSunburst }
    from "../geometry/sunburst.js";

// Measurements in millimetres. Local +Z is the display face.
// Each list entry: label, band width, radial thickness, front drop.
export const jewelBands = {
    "tiara":["Tiara",1.8,1.6,2.5],
    "sunburst":["Sunburst",1.9,1.6,2.8],
    "curved-pave":["Curved Pavé",2,1.6,3.2],
    "eternity":["Eternity",2.5,1.8,0],
    "half-eternity":["Half Eternity",2.2,1.7,0],
    "floral-vine":["Floral Vine",2,1.5,1],
    "sapphire-ombre":["Sapphire Ombré",2.2,1.8,3],
    "emerald-rhythm":["Emerald Rhythm",3,1.9,0],
    "ruby-channel":["Ruby Channel",3,1.8,0],
    "jade-trio":["Jade Trio",1.8,1.7,0]
};
const tau=2*Math.PI;
const polar=(a,r,y)=>new T.Vector3(r*Math.sin(a),y,r*Math.cos(a));
const rounded=x=>Math.sign(x)*Math.abs(x)**.60;
const row=(n,step,fn)=>{for(let j=0;j<n;j++){const i=j-(n-1)/2;fn(i*step,i,j)}};

// Points ordered counterclockwise, visible table faces +Z.
function outline(cut){
        /* =====================================
       DECO FAN — POINTED SHIELD CUT
       ===================================== */

    if (cut === "deco-centre") {

        return [

            [1, .87],
            [.84, 1],
            [-.84, 1],
            [-1, .87],

            [-1, -.66],

            [0, -1],

            [1, -.66]

        ];

    }


    /* Deco Fan — Angular Side Diamonds */

    if (cut === "deco-side") {

        return [

            [1, .86],
            [.84, 1],
            [-.84, 1],
            [-1, .86],

            [-1, -.78],
            [0, -1],
            [1, -.78]

        ];

    }


    /* =====================================
       TAPERED BAGUETTE — RIGHT
       ===================================== */

    if (cut === "taper-right") {

        return [

            [1, .88],

            [.92, 1],

            [-.92, .61],

            [-1, .52],

            [-1, -.52],

            [-.92, -.61],

            [.92, -1],

            [1, -.88]

        ];

    }


    /* Tapered Baguette — Left */

    if (cut === "taper-left") {

        return outline("taper-right")

            .map(([x, y]) => [-x, y])

            .reverse();

    }
        /* Precision Pear Cut */

    if (cut === "pear") {

        return [

            [1, .2],
            [.92, .54],
            [.7, .8],
            [.38, .96],

            [0, 1],

            [-.38, .96],
            [-.7, .8],
            [-.92, .54],
            [-1, .2],

            [-.9, -.14],
            [-.6, -.5],

            [0, -1],

            [.6, -.5],
            [.9, -.14]

        ];

    }
    if(cut==="emerald"||cut==="princess"){
        const c=cut==="emerald" ? .64 : .93;
        return [[1,c],[c,1],[-c,1],[-1,c],[-1,-c],[-c,-1],[c,-1],[1,-c]];
    }
    return Array.from({length:16},(_,i)=>{
        const a=tau*i/16, x=Math.cos(a), y=Math.sin(a);
        return [cut==="marquise"?x*(1-.48*y*y):x,y];
    });
}
export function faceted(cut,w,h){
    const shape=outline(cut), verts=[], n=shape.length;
    const layer=(s,z)=>shape.map(([x,y])=>[x*w*s/2,y*h*s/2,z*w]);
        const step = [

            "emerald",

            "deco-centre",

            "deco-side",

            "taper-left",

            "taper-right"

        ].includes(cut);
        const rings = [

        layer(1, 0),

        layer(
            .82,
            step ? .11 : .095
        ),

        layer(
            step ? .66 : .53,
            .18
        )

    ];
    for(let i=0;i<n;i++){
        const j=(i+1)%n;
        const tri=(a,b,c)=>verts.push(...a,...b,...c);
        tri([0,0,-.39*w],rings[0][j],rings[0][i]);
        for(let k=0;k<2;k++){
            const a=rings[k], b=rings[k+1];
            tri(a[i],a[j],b[j]);tri(a[i],b[j],b[i]);
        }
        tri([0,0,.18*w],rings[2][i],rings[2][j]);
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(verts,3));
    g.computeVertexNormals();
    return g;
}

export function buildGemBand(key,diameter,sweep){
        if (key === "sunburst") {

            return createSunburst(
                diameter,
                faceted
            );

        }
    const [name,width,t,depth]=jewelBands[key];
    const mesh=new T.Group();mesh.name=name;
    const R=diameter/2+t/2, rim=R+t/2;
    const metal=createMetalMaterial("Rose Gold");
    const crown=["tiara","sunburst"].includes(key);
    const vine=key==="floral-vine";
    const channel=key==="ruby-channel";
    const bend=a=>{
        const u=Math.acos(T.MathUtils.clamp(Math.cos(a),-1,1));
        if(key==="sapphire-ombre")return -depth*Math.max(0,1-u/1.06);
        if(vine)return -.64*Math.sin(9*a);
        return -depth*Math.exp(-((u/.61)**2));
    };
    function mount(parent,g,mat,p){
        const o=new T.Mesh(g,mat);
        if(p)o.position.copy(p);
        parent.add(o);return o;
    }
    const bandWidth =
    key === "sunburst" ? 1.05 :
    vine ? 1.02 :
    crown ? 1.32 :
    width;
    mount(mesh,sweep((a,b)=>polar(a,R+t*.5*rounded(Math.cos(b)),
        bend(a)+bandWidth*.5*rounded(Math.sin(b))),288,20),metal.clone());
    if(channel)for(const sign of [-1,1]){
        mount(mesh,sweep((a,b)=>polar(a,rim-.15+.33*Math.cos(b),
            sign*1.21+.24*Math.sin(b)),192,12),metal.clone());
    }

    function stone(a,y,w,h,cut="round",gem="Diamond",color=0xf3f7ff,angle=0){
        const group=new T.Group();
        group.position.copy(polar(a,rim+.11,y));
        group.rotation.y=a;group.rotateZ(angle);
        group.name=gem+" "+cut;
        group.userData={gemstone:gem,cut,widthMm:w,heightMm:h};
        mesh.add(group);
        const jade=gem==="Jade", white=gem==="Diamond";
        const material = white ? null : new T.MeshPhysicalMaterial({
            color,roughness:jade ? .22:.095,metalness:white ? .78:.38,
            clearcoat:1,clearcoatRoughness:.06,envMapIntensity:white?1.5:1.1,
            ior:white?2.417:1.7,flatShading:!jade
        });
        if(jade){
            const bead=mount(group,new T.SphereGeometry(1,28,20),material);
            bead.scale.set(w/2,h/2,w*.32);
        } else {

            const geometry = faceted(cut, w, h);

            mount(
                group,
                geometry,
                material ?? createDiamondMaterial(geometry)
            );

        }
        /* Identify actual gemstone mesh */

        const gemstoneMesh = group.children[0];

        gemstoneMesh.userData.isGemstone = true;

        gemstoneMesh.userData.gemstone = gem;

        gemstoneMesh.userData.cut = cut;

        gemstoneMesh.userData.widthMm = w;

        gemstoneMesh.userData.heightMm = h;

        gemstoneMesh.userData.originalGemstone = gem;
        if(channel)return;

        // Close-fitting gold frames follow the stone outlines.
        const path=outline(cut).map(([x,y])=>new T.Vector3(x*(w/2+.035),y*(h/2+.035),-.055));
        const frame=new T.CatmullRomCurve3(path,true);
        mount(group,new T.TubeGeometry(frame,40,jade ? .13:.075,6,true),metal.clone());
        if(cut==="marquise"){
            for(const direction of [-1,1]){
                mount(group,new T.SphereGeometry(.112,10,8),metal.clone(),
                    new T.Vector3(0,direction*h*.48,.04));
            }
        }
    }
    if (key === "sunburst") {

        /* Reference-inspired Sunburst Crown */

        const petals = [

            {
                angle: 0,
                width: 2.05,
                height: 4.35,
                tilt: 0
            },

            {
                angle: 0.178,
                width: 1.78,
                height: 3.65,
                tilt: 0.43
            },

            {
                angle: 0.345,
                width: 1.55,
                height: 3.15,
                tilt: 0.83
            },

            {
                angle: 0.495,
                width: 1.34,
                height: 2.65,
                tilt: 1.16
            }

        ];


        for (let i = -3; i <= 3; i++) {

            const petal = petals[Math.abs(i)];

            const direction = Math.sign(i);

            const a = petal.angle * direction;

            const tilt = petal.tilt * direction;

            const h = petal.height;

            const w = petal.width;

            const y =
                bend(a) -
                0.35 -
                h * 0.46 * Math.cos(tilt);

            const centreAngle =
                a + Math.asin(
                    h * 0.46 * Math.sin(tilt) /
                    (rim + 0.11)
                );

            stone(

                centreAngle,

                y,

                w,

                h,

                "marquise",

                "Diamond",

                0xf6f8ff,

                tilt

            );

        }

    } else if (key === "tiara") {

        row(5, .183, (a, i) => {

            const h = 2.5 - Math.abs(i) * .34;

            const tilt = i * .32;

            const y =
                bend(a) - .34 -
                h * .45 * Math.cos(tilt);

            stone(
                a, y,
                h * .48, h,
                "marquise",
                "Diamond",
                0xf6f8ff,
                tilt
            );

        });
    }else if(key==="curved-pave"){
        row(15,.138,a=>stone(a,bend(a),1.2,1.2));
    }else if(key.endsWith("eternity")){
        const full=key==="eternity",size=full?1.8:1.6;
        row(full?24:12,tau/24,a=>stone(a,0,size,size));
    }else if(vine){
        row(8,.263,(a,i,j)=>{
            const sign=j%2?1:-1;
            stone(a,bend(a)+sign*.39,1,2,"marquise","Diamond",0xf5f8ff,sign*.89);
        });
    }else if(key==="sapphire-ombre"){
        const tones=[0x10378e,0x164db3,0x2269ce,0x4990f3,0x75b1ff,0xa1cbff,0xd8ebff];
        row(13,.179,(a,i)=>stone(a,bend(a),1.6,1.6,"round","Blue Sapphire",tones[Math.abs(i)]));
    }else if(key==="emerald-rhythm"){
        row(7,.201,(a,i,j)=>j%2
            ?stone(a,0,1.78,2.5,"emerald","Emerald",0x03965a)
            :stone(a,0,1.6,1.6));
    }else if(channel){
        row(9,.202,a=>stone(a,0,2,2,"princess","Ruby",0xc20838));
    }else if(key==="jade-trio"){
        row(3,.303,(a,i)=>{
            const d=i===0?3:2.4;
            stone(a,0,d,d,"cabochon","Jade",0x34a658);
        });
    }
    metal.dispose();
    const extent=vine?3.5:key==="jade-trio"?3.4:width;
    return {mesh,name,width:extent,bend,id:"band-"+key,
        image:"../assets/images/collections/rings/bands/"+key+".webp"};
}
