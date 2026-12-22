import * as T from "three";
import {faceted} from "./gem-bands.js";
import {createMetalMaterial} from "../materials/metal.js";
import {createDiamondMaterial} from "../materials/diamond.js";

const designs = {
    "emerald-five":["Emerald Five","Yellow Gold",1.87],
    "marquise-vine":["Marquise Vine","Yellow Gold",1.92],
    "ruby-lace":["Ruby Lace","Platinum",1.61],
    "aqua-oval":["Aqua Oval","White Gold",1.77],
    "pink-bypass":["Pink Bypass","Yellow Gold",1.65],
    vintage:["Vintage","Yellow Gold",1.91],
    chevron:["Chevron","Rose Gold",1.94],
    "pink-leaf":["Pink Leaf","Rose Gold",1.64],
    "radiant-split":["Radiant Split","Yellow Gold",1.68],
    "sapphire-spray":["Sapphire Spray","Platinum",1.51],
    halo: ["Halo", "Platinum", 1.85],
    "three-stone": ["Three Stone", "Yellow Gold", 2.05],
    "toi-et-moi": ["Toi et Moi", "Rose Gold", 1.85],
    eternity: ["Eternity", "Platinum", 2.55],
    bezel: ["Bezel", "Yellow Gold", 2.8]
};
export const mainFiveIds = Object.keys(designs);
const tau = Math.PI*2;
const V = (x,y,z)=>new T.Vector3(x,y,z);
const samples = (n,fn)=>Array.from({length:n},(_,i)=>fn(tau*i/n));
const colors = {Aquamarine:0x8ad7ed,Ruby:0xb00025,"Blue Sapphire":0x123ba5, Emerald:0x039656, "Pink Sapphire":0xf43583};

// A clipped rectangular brilliant with a rotated crown tier.
function cushionCut(w,h){
    const pts=[V(0,0,-.42*w)];
    for(const [k,z] of [[1,0],[.86,.1],[.55,.18]]){
        const f=x=>Math.sign(x)*Math.abs(x)**.53;
        pts.push(...samples(16,a=>V(k*w*f(Math.cos(a))/2,k*h*f(Math.sin(a))/2,z*w)));
    }
    return new ConvexGeometry(pts);
}
function radiant(w,h){
    const points=[];
    for(const [scale,z,clip] of [[1,0,.80],[.87,.10,.66],[.58,.18,.86],[.66,-.20,.67]]){
        for(const s of [-1,1])for(const t of [-1,1]){
            points.push(V(s*scale*w/2,t*clip*scale*h/2,z*w),V(s*clip*scale*w/2,t*scale*h/2,z*w));
        }
    }
    points.push(V(0,0,-.425*w));
    return new ConvexGeometry(points);
}
import {ConvexGeometry} from "three/addons/geometries/ConvexGeometry.js";

export function makeMainFive(id,d=17.3){
    const [name,metal,width]=designs[id];
    const mesh=new T.Group();
    mesh.name=name;
    const R=d/2+.76;
    const group=(parent,x,y,z)=>{
        const p=new T.Group();
        p.position.set(x,y,z);
        parent.add(p);
        return p;
    };
    function gold(parent,g,x=0,y=0,z=0){
        const m=new T.Mesh(g,createMetalMaterial(metal));
        m.position.set(x,y,z);
        parent.add(m);
        return m;
    }
    function wire(parent,pts,r,closed=false,n=32){
        const curve=new T.CatmullRomCurve3(pts,closed);
        return gold(parent,new T.TubeGeometry(curve,n,r,12,closed));
    }
    function oval(parent,x,y,z,rx,ry,r){
        return wire(parent,samples(48,a=>V(x+rx*Math.cos(a),y+ry*Math.sin(a),z)),r,true,72);
    }
    // Smooth, oval shank section. The bezel shoulders broaden towards the cabochon.
    const gap=(id==="vintage"||id==="radiant-split")?1.12:0;
    const bend=a=>id==="chevron"?-3.12*Math.max(0,1-Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))/1.13)**1.55:0;
    if(id!=="marquise-vine" && id!=="pink-bypass"){
    const verts=[],idx=[];
    for(let i=0;i<256;i++){
        const a=gap+i*(tau-2*gap)/(gap?255:256);
        const front=Math.max(0,Math.cos(a));
        const half=width/2+(id==="bezel"?1.28*front**6:0);
        const offset=id==="toi-et-moi"?-.64*Math.sin(2*a)*front**3:0;
        for(let j=0;j<24;j++){
            const b=j*tau/24,r=R+.76*Math.cos(b);
            verts.push(r*Math.sin(a),bend(a)+offset+half*Math.sin(b),r*Math.cos(a));
            const k=i*24+j,l=i*24+(j+1)%24;
            const u=(k+24)%6144,v=(l+24)%6144;
            if(!gap||i<255)idx.push(k,u,l,l,u,v);
        }
    }
    const shank=new T.BufferGeometry();
    shank.setAttribute("position",new T.Float32BufferAttribute(verts,3));
    shank.setIndex(idx);
    shank.computeVertexNormals();
    gold(mesh,shank).name="RingBand";
    }

    function stone(parent,x,y,z,w,h=w,cut="round",gem="Diamond",rotation=0){
        const p=group(parent,x,y,z);
        p.rotation.z=rotation;
        const jade=gem==="Jade";
        const g=jade?new T.SphereGeometry(1,48,32):cut==="radiant"?radiant(w,h):cut==="cushion"?cushionCut(w,h):faceted(cut,w,h);
        if(jade)g.scale(w/2,h/2,1.95);
        const color=colors[gem];
        const mat=jade?new T.MeshPhysicalMaterial({color:0x579760,roughness:.22,clearcoat:1,
            clearcoatRoughness:.08,ior:1.66,transmission:.13,thickness:2.8}):
            createDiamondMaterial(g,color?{color,absorption:color,ior:(gem==="Emerald"||gem==="Aquamarine")?1.58:1.77,density:.075,dispersion:.32}:{});
        const m=new T.Mesh(g,mat);
        m.userData={isGemstone:true,gemstone:gem,originalGemstone:gem,cut,widthMm:w,heightMm:h,
            diameterMm:w,role:w>3?"center":"accent"};
        p.add(m);
        if(jade)return;
        const t=Math.min(.19,w*.078);
        const rect=cut==="emerald"||cut==="radiant";
        const claws=cut.startsWith("taper-")?sides.flatMap(s=>sides.map(t=>[s*.93,t*(s===(cut==="taper-left"?-1:1)?.96:.59)])):
            cut==="pear"?[[0,-1],[.91,.54],[-.91,.54],[.91,-.14],[-.91,-.14]]:
            samples(4,a=>[Math.cos(a+.785398),Math.sin(a+.785398)]).map(([u,v])=>rect?[u*1.21,v*1.21]:[u,v]);
        oval(p,0,0,-.20*w,.37*w,.37*h,t);
        for(const [u,v] of claws){
            const X=u*w/2,Y=v*h/2;
            wire(p,[V(.69*X,.69*Y,-.23*w),V(X,Y,-.045*w),V(.96*X,.96*Y,t*.8)],t,false,8);
            gold(p,new T.SphereGeometry(t,10,8),.96*X,.96*Y,t*.8);
        }
    }
    function shoulder(a,size){
        const p=group(mesh,(R+.85)*Math.sin(a),0,(R+.85)*Math.cos(a));
        p.rotation.y=a;
        stone(p,0,0,0,size);
    }
    const sides=[-1,1];
    if(id==="emerald-five"){
        // Graduated step cuts and paired diamond separators follow the finger.
        const radius=R+1.67;
        const seatAt=(distance,y,lift)=>{
            const a=distance/radius;
            const p=group(mesh,(radius+lift)*Math.sin(a),y,(radius+lift)*Math.cos(a));
            p.rotation.y=a;
            return p;
        };
        for(let i=-2;i<=2;i++){
            const k=Math.abs(i), w=[3.45,2.43,1.86][k],h=[4.58,3.39,2.46][k];
            const p=seatAt(Math.sign(i)*[0,4.13,7.26][k],0,.4-.27*k);
            stone(p,0,0,0,w,h,"emerald","Emerald");
            for(const t of sides)wire(p,[V(0,0,-1.34+.21*k),V(0,t*h*.35,-.2*w)],.22);
        }
        for(const s of sides)for(const t of sides)for(const k of [0,1]){
            const p=seatAt(s*(k?5.88:2.32),t*(k?.49:.56),k?-.23:.02);
            stone(p,0,0,0,k?.88:1.03);
            wire(p,[V(0,0,-.91),V(0,0,-.18)],.17);
        }
    }else if(id==="marquise-vine"||id==="pink-bypass"){
        const vine=id==="marquise-vine";
        const z=R+3.16;
        const at=(a,y=0,lift=0)=>V((R+lift)*Math.sin(a),y,(R+lift)*Math.cos(a));
        wire(mesh,Array.from({length:121},(_,i)=>at(1.28+(tau-2.56)*i/120)),.76,false,180).name="RingBand";
        for(const s of sides){
            gold(mesh,new T.SphereGeometry(.76,20,16),...at(1.28*s).toArray());
            if(vine){
                for(const t of sides){
                    const pts=Array.from({length:61},(_,i)=>{
                        const u=i/60;
                        return at(s*(1.28-1.16*u),s*(.42*u+t*1.04*Math.sin(2.5*Math.PI*u)*Math.min(1,2*u)),1.95*u**3+.42*t*Math.sin(Math.PI*u));
                    });
                    wire(mesh,pts,.353,false,84);
                }
                stone(mesh,s*4.19,-s*.47,R+1.49,1.38,2.79,"marquise","Diamond",1.12);
                wire(mesh,[V(4.2*s,-s*.47,R+1.21),V(2*s,s*.63,R+1.57),V(1.32*s,0,z-.82)],.23);
                wire(mesh,[V(1.32*s,0,z-.82),V(.8*s,3.32*s,z-1.03),V(0,4.79*s,z)],.2);
            }else{
                wire(mesh,[at(s*1.28),at(s*.94,-s*.17),at(s*.62,-s*.65,.29),
                    V(3.46*s,-s*1.22,R+1.36),V(1.02*s,-s*2.22,z-1.12),
                    V(-1.62*s,-s*2.61,z-.85)],.64,false,88);
                wire(mesh,[V(s*3.46,-s*1.22,R+1.36),V(s*1.7,-s*.39,z-1.32),V(-s*1.5,-s*.78,z-.8)],.255);
            }
        }
        if(vine)stone(mesh,0,0,z,4.52,9.46,"marquise");
        else{
            stone(mesh,-1.83,-1.53,z,4.45,4.45,"round","Pink Sapphire");
            stone(mesh,1.84,1.99,z,4.05,5.97,"pear","Diamond",Math.PI-.42);
        }
    }else if(id==="ruby-lace"){
        const z=R+3.51;
        stone(mesh,0,0,z,5.6,6.27,"cushion","Ruby");
        oval(mesh,0,0,z-.86,3.56,3.92,.26);
        for(let i=0;i<20;i++){
            const a=tau*i/20;
            stone(mesh,3.52*Math.cos(a),3.86*Math.sin(a),z-.43,1.08);
        }
        for(let i=0;i<10;i++){
            const a=tau*i/10;
            const pts=Array.from({length:21},(_,j)=>{
                const b=a+(j/20-.5)*tau/10, q=1.09*Math.sin(Math.PI*j/20);
                return V((3.62+q)*Math.cos(b),(3.97+q)*Math.sin(b),z-.69);
            });
            wire(mesh,pts,.135);
            stone(mesh,4.29*Math.cos(a),4.66*Math.sin(a),z-.48,.79);
        }
        for(const s of sides){
            for(const t of sides)wire(mesh,[V(4.52*s,0,R-.78),V(3.36*s,1.46*t,z-.96),V(2.13*s,2.3*t,z-1.13)],.27);
            for(let i=0;i<7;i++)shoulder(s*(Math.asin(4.79/(R+.85))+i*1.23/(R+.85)),1.17);
        }
    }else if(id==="aqua-oval"){
        const z=R+3.64;
        stone(mesh,0,0,z,5.73,8.92,"oval","Aquamarine");
        for(const s of sides){
            const p=group(mesh,4.33*s,0,z-.87);
            p.rotation.y=s*.32;
            stone(p,0,0,0,2.86,3.87,s>0?"taper-left":"taper-right");
            for(const t of sides)wire(mesh,[V(s*6.45,t*.31,R-2.46),V(s*5.43,t*.85,R+1.62),
                V(s*3.19,t*1.42,z-1.26),V(s*1.8,t*2.42,z-1.17),V(s*1.32,0,R+.32)],.29);
        }
    }else if(id==="chevron"){

        for(const side of sides){
            const rail=[];
            for(let i=0;i<=36;i++){
                const a=side*i*.033;
                rail.push(V((R+.58)*Math.sin(a),bend(a),(R+.58)*Math.cos(a)));
            }
            for(const edge of [-1,1])wire(mesh,rail.map(p=>p.clone().add(V(0,.79*edge,0))),.108);
        }
        for(let i=-8;i<=8;i++){
            const a=i*1.38/(R+.84);
            const seat=group(mesh,(R+.84)*Math.sin(a),bend(a),(R+.84)*Math.cos(a));
            seat.rotation.y=a;
            stone(seat,0,0,0,i?1.29:1.45);
        }
    }else if(id==="vintage"||id==="radiant-split"){
        const ornate=id==="vintage", z=R+3.35;
        const w=ornate?5.36:4.86,h=ornate?6.86:7.95;
        stone(mesh,0,0,z,w,h,ornate?"oval":"radiant",ornate?"Ruby":"Diamond");
        const bead=new T.SphereGeometry(.103,8,6);
        const dots=[];
        function trim(curve,n){
            for(let i=0;i<n;i++)dots.push(curve.getPointAt(i/n).add(V(0,0,.169)));
        }
        if(ornate){
            trim(oval(mesh,0,0,z-.16,2.86,3.61,.145).geometry.parameters.path,82);
            for(const t of sides)stone(mesh,0,t*4.91,z-.24,1.53);
        }
        for(const s of sides){
            const start=V(s*R*Math.sin(gap),0,R*Math.cos(gap));
            gold(mesh,new T.SphereGeometry(.77,20,14),...start.toArray()).scale.y=width/1.52;
            for(const t of sides){
                const path=wire(mesh,[start,V(s*6.8,t*.92,R-.38),
                    V(s*4.5,t*(ornate?2.15:1.65),z-1.72),
                    V(s*2.03,t*(ornate?3.58:2.67),z-.94)],ornate?.36:.405,false,60).geometry.parameters.path;
                if(!ornate){
                    const n=Math.floor(path.getLength()/.88);
                    for(let i=0;i<n;i++){
                        const pos=path.getPointAt((i+.45)/n);
                        const a=Math.atan2(pos.x,pos.z);
                        const seat=group(mesh,pos.x+.39*Math.sin(a),pos.y,pos.z+.39*Math.cos(a));
                        seat.rotation.y=a;
                        stone(seat,0,0,0,.805);
                    }
                    wire(mesh,[V(s*2,t*2.67,z-.94),V(s*1.58,t*2.8,z-1.55),V(-s*2,t*2.67,z-.94)],.21);
                    continue;
                }
                trim(path,36);
                const scroll=pts=>trim(wire(mesh,pts.map(([x,y,d])=>V(s*x,t*y,z-d)),.174).geometry.parameters.path,30);
                scroll([[.14,4.45,.46],[1.6,4.59,.51],[3.12,3.8,.63],[3.1,2.54,.51],[2.46,2.65,.29],[2.59,3.16,.31]]);
                scroll([[2.45,1.37,.54],[3.42,2.53,.81],[4.78,3.13,1.29],[5.1,2.13,1.79],[4.46,1.58,1.39],[4.23,2.18,1.25]]);
                wire(mesh,[V(s*2.45,0,z-.58),V(s*4.42,t*.68,z-.98),V(s*6.5,0,R+.28),start],.23);
            }
            if(ornate)stone(mesh,4.19*s,0,z-.63,1.79);
            if(ornate)stone(mesh,6.38*s,0,R+.54,1.26);
        }
        if(ornate){
            const beads=new T.InstancedMesh(bead,createMetalMaterial(metal),dots.length);
            dots.forEach((v,i)=>beads.setMatrixAt(i,new T.Matrix4().setPosition(v)));
            mesh.add(beads);
        }else bead.dispose();
    }else if(id==="pink-leaf"){
        const z=R+3.24;
        stone(mesh,0,0,z,4.95,8.98,"oval","Pink Sapphire");
        for(const s of sides){
            wire(mesh,[V(6.73*s,0,R-2.8),V(5.38*s,0,R+1.04),V(2.04*s,0,z-1.26)],.38);
            for(const t of sides){
                wire(mesh,[V(4.96*s,0,R+.88),V(3.55*s,1.11*t,z-1.4),V(1.6*s,2.49*t,z-1.14)],.21);
                stone(mesh,s*3.57,t*1.02,z-.83,1.08,2.49,"marquise","Diamond",-s*t*.76);
            }
            stone(mesh,5.47*s,0,R+1.54,1.18,2.96,"marquise","Diamond",Math.PI/2);
        }
    }else if(id==="sapphire-spray"){
        const z=R+3.56;
        stone(mesh,.68,-.45,z,5.91,8.37,"pear","Blue Sapphire",Math.PI);
        wire(mesh,[V(-6,0,R-2.1),V(-4.4,.14,R+1.18),V(-2.51,.36,z-.73),V(-1.65,3.57,z-.62),V(.37,5.31,z-.7)],.19);
        wire(mesh,[V(6,0,R-2.1),V(4.69,-.81,R+1.09),V(2.85,-1.72,z-1.32),V(.62,-3.67,z-1.24)],.34);
        for(const [x,y,w,h,angle] of [[.07,5.39,1.19,2.83,-.72],[-1.83,4.45,1.25,1.25,0],[-2.93,3.18,1.37,1.37,0],[-3.61,1.8,1.36,3.22,.73],[-5.05,1.29,1.09,1.09,0],[-4.37,-.2,1.73,1.73,0],[-5.1,-1.82,1.22,1.22,0],[-3.45,-2.69,1.17,1.17,0]]){
            const level=z-.16-.045*x*x;
            wire(mesh,[V(-2.67,.28,z-.76),V((x-2.67)/2,y*.51,level-.57),V(x,y,level-.21*w)],.165);
            stone(mesh,x,y,level,w,h,w===h?"round":"marquise","Diamond",angle);
        }
    }else if(id==="eternity"){

        const count=Math.floor(tau/(2*Math.asin(1.23/(R+.85))));
        for(let i=0;i<count;i++)shoulder(i*tau/count,2.35);
    }else if(id==="bezel"){
        const z=R+1.95;
        for(let i=0;i<6;i++)oval(mesh,0,0,z+.26-.31*i,3.53-.075*i,4.36-.075*i,.35);
        stone(mesh,0,0,z,6.85,8.5,"cabochon","Jade");
    }else if(id==="halo"){
        const z=R+3.42;
        stone(mesh,0,0,z,5.55,7.55,"oval","Blue Sapphire");
        oval(mesh,0,0,z-.88,3.56,4.52,.31);
        for(let i=0;i<16;i++){
            const a=tau*i/16;
            stone(mesh,3.62*Math.cos(a),4.62*Math.sin(a),z-.57,1.43);
        }
        for(const s of sides){
            wire(mesh,[V(4.6*s,0,R-1),V(3.7*s,0,z-.93),V(2*s,0,z-1.12)],.38);
            for(const v of sides)wire(mesh,[V(s*1.85,0,R+.2),V(s*1.8,2.8*v,z-1.6),V(s*1.8,3.9*v,z-.9)],.24);
            for(let i=0;i<6;i++)shoulder(s*(Math.asin(4.55/(R+.85))+i*1.49/(R+.85)),1.39);
        }
    }else if(id==="three-stone"){
        stone(mesh,0,0,R+3.35,5.25,7.05,"emerald","Emerald");
        for(const s of sides){
            const p=group(mesh,4.49*s,0,R+2.03);
            p.rotation.y=s*.34;
            stone(p,0,0,0,3.55);
            for(const v of sides)wire(mesh,[V(5.75*s,.4*v,R-1.78),V(4.62*s,1.02*v,R+1.24),
                V(2.03*s,2.02*v,R+2.3),V(1.18*s,.32*v,R+.35)],.33);
        }
    }else{
        stone(mesh,-.76,2.36,R+3.12,4.08,6.18,"pear","Pink Sapphire",-.92);
        stone(mesh,.87,-2.23,R+3.14,3.95,5.03,"radiant","Diamond",-.38);
        for(const s of sides){
            wire(mesh,[V(4.6*s,-.35*s,R-1.12),V(3.1*s,-.52*s,R+.55),
                V(1.55*s,-1.14*s,R+2.2),V(.88*s,-3.64*s,R+2.27)],.39);
            wire(mesh,[V(1.2*s,0,R+.24),V(.9*s,-1.15*s,R+1.55),V(-.56*s,-2.55*s,R+2.27),V(.88*s,-3.64*s,R+2.27)],.25);
        }
    }
    return {id,name,mesh,width,bend,image:"../assets/images/collections/rings/single/"+id+".webp"};
}
