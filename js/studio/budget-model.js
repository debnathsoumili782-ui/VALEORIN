import {measure,mainStone} from "./measurements.js";
import {bridalPart,build} from "./bridal.js?v=optics3";
import { createDiamondMaterial } from "../materials/diamond.js";
import * as T from "three";
import { createRoundBrilliant } from "../geometry/stone-cuts.js";
import { createRing, disposeRing } from "../jewellery/rings/ring-builder.js";
function solitaire(mm=17.3) {
    const ring = createRing({
        metal: "Yellow Gold", innerDiameterMm: mm,
        bandWidthMm: 1.65, bandThicknessMm: 1.35, edgeRadiusMm: 0.59
    });
    const head = new T.Group();
    ring.add(head);
    // Local +Y is the stone axis, pointing out of the front of the shank.
    head.rotation.x = Math.PI / 2;
    const scale = 6.15 / 7.5;
    head.scale.setScalar(scale);
    head.position.z = mm/2+1.35 + 3.35 * scale;
    const cut = createRoundBrilliant(7.5);
    const diamond = createDiamondMaterial(cut);
    const centreStone = new T.Mesh(cut, diamond);

    centreStone.userData = {

        isGemstone: true,
        gemstone: "Diamond",
        originalGemstone: "Diamond",
        cut: "round",
        widthMm: 6.15,
        heightMm: 6.15

    };

    head.add(centreStone);
    const gold = ring.getObjectByName("RingBand").material;
    function mount(geometry) {
        const mesh = new T.Mesh(geometry, gold.clone());
        head.add(mesh);
        return mesh;
    }
    const rail = mount(new T.TorusGeometry(2.89, 0.19, 12, 80));
    rail.rotation.x = Math.PI / 2;
    rail.position.y = -1.18;
    for (let i = 0; i < 6; i++) {
        const angle = Math.PI / 2 + i * Math.PI / 3;
        const p = (r, y) => new T.Vector3(
            r * Math.cos(angle), y, r * Math.sin(angle)
        );
        const path = new T.CatmullRomCurve3([
            p(0.54, -3.65), p(2.89, -1.18), p(3.86, 0),
            p(3.79, 0.28), p(3.43, 0.48)
        ]);
        mount(new T.TubeGeometry(path, 36, 0.205, 12, false));
        mount(new T.SphereGeometry(0.21, 16, 12))
            .position.copy(path.getPoint(1));
    }
    return ring;
}

/* VALEORIN ATELIER30 */
import {makeMainFive,mainFiveIds} from "./main-five.js";
import {makeAtelierRing, atelierIds} from "./atelier30.js?v=optics3";
import {makeBand as buildStackBand, bandIds as stackBandIds} from "./band-pack.js";
const bandIds = [...stackBandIds, ...mainFiveIds, ...atelierIds];
function makeBand(id, ...args) {
    if(mainFiveIds.includes(id)) return makeMainFive(id,...args);
    if (atelierIds.includes(id)) {
        const d = Number.isFinite(args[0]) ? args[0] : 17.3;
        return makeAtelierRing(id,d);
    }
    return buildStackBand(id,...args);
}
import {estimate} from './estimate.js?v=live1';
import {market} from './market.js';
import {getStones} from './gemstone-controls.js?v=stones2';
const cache=new WeakMap();
let last=0, pending;
export function rates(){
 if(!pending||Date.now()-last>300000){
  last=Date.now();
  pending=fetch(new URL('../../data/studio/pricing.json',import.meta.url),{cache:'no-store'})
    .then(r=>r.json()).then(market).catch(e=>{pending=null;throw e});
 }
 return pending;
}
function describe(p){
 try{
  measure(p);
  let metal=p.metal;
  p.mesh.traverse(m=>{metal??=m.material?.userData?.metal});
  const stones=getStones(p).map(m=>({isMesh:true,userData:{...m.userData},isInstancedMesh:m.isInstancedMesh,count:m.count}));
  const {name,id,mm,width,backWidth,backDepth,purity}=p;
  return {name,id,mm,width,metal,purity,backWidth,backDepth,profile:p.profile?{w:p.profile.w,t:p.profile.t}:null,
    mesh:{traverse:cb=>stones.forEach(cb)}};
 }finally{disposeRing(p.mesh)}
}
export function price(item,r){
 if(!cache.has(item)){
  const parts=item.type==='stacks'?item.bands.map((_,i)=>describe(bridalPart(item,i))):
    [describe(item.id==='solitaire'?{id:item.id,name:item.name,width:1.65,mesh:solitaire()}:makeBand(item.id))];
  cache.set(item,parts);
 }
 const rows=cache.get(item).map(p=>estimate(p,r));
 const hits=rows.filter(x=>r.feed?.[x.metal+x.purity]).length;
 return {total:rows.reduce((a,x)=>a+x.total,0),label:hits===rows.length?'Spot estimate':hits?'Mixed estimate':'Demo estimate'};
}
