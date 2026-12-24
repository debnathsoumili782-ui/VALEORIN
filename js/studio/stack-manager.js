import {connectEstimate} from "./estimate.js?v=live1";
import {measure,mainStone} from "./measurements.js";
import {updateMetalMaterial} from "../materials/metal.js";
import {bridalPart,build} from "./bridal.js?v=optics3";
import {connectSave} from "./atelier-save.js?v=fidelity1";
import {personalPanel,clearText,draw as drawInk} from "./inscription.js?v=atelier1";
import {applyGemstone,restoreStones,getStones} from "./gemstone-controls.js?v=stones2";
import { createDiamondMaterial } from "../materials/diamond.js";
import * as T from "three";
import { createRoundBrilliant } from "../geometry/stone-cuts.js";
import { createRing, disposeRing } from "../jewellery/rings/ring-builder.js";
import {
    renderMetalControls
} from "./metal-controls.js";
import {
    renderGemstoneControls
} from "./gemstone-controls.js?v=stones2";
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
const atelierMain = id => id === "solitaire" || mainFiveIds.includes(id) || atelierIds.includes(id);


export function connectStack(studio) {
    const el=id=>document.getElementById(id);
    const root=studio.jewelleryGroup, list=el("stackList");
    const add=el("addRingBtn"), replace=el("replaceRingBtn");
    const parts=[];
    const personal=personalPanel(studio,parts);
    const costs=connectEstimate(parts);
    let setName="",disposed=false;
    const atelier=connectSave(studio,parts,getStones,()=>{personal.close();costs.draw();return {setName,selected:parts.indexOf(selected)}});
    const release=p=>{clearText(p);disposeRing(p.mesh)};
    function resize(mm,scale,backWidth,backDepth){
        const p=selected;
        if(!p)return;
        const next={...p,mm,scale,backWidth,backDepth,measured:false,ink:null,mesh:new T.Group()};
        if(p.source)build(next);
        else if(p.id==="solitaire"){next.mesh=solitaire(mm);next.width=1.65}
        else Object.assign(next,makeBand(p.id,mm));
        if(p.metal){
            next.mesh.traverse(m=>{if(m.material?.userData?.metal)updateMetalMaterial(m.material,p.metal)});
        }
        measure(next);
        restoreStones(p,next);
        if(!p.source)getStones(next).forEach((stone,i)=>{
            const factor=p.gemScales?.[i]||1;
            if(factor!==1)stone.scale.multiplyScalar(factor);
        });
        next.mesh.userData.purity=p.purity;
        next.mesh.userData.metal=p.metal;
        release(p);Object.assign(p,next);root.add(p.mesh);refresh();
    }
    let selected=null, mode="", dragged=null;
    const note=document.createElement("p");
    note.className="library-status";
    note.setAttribute("role","status");
    add.after(note);
    function message(text){
        note.textContent=text;
        note.style.display=text?"block":"none";
    }
    disposeRing(studio.currentRing);
    studio.currentRing=null;
    root.rotation.x=-.46;
    studio.camera.fov=28;
    studio.camera.updateProjectionMatrix();
    const css=document.createElement("style");
    css.textContent=`
    #stackList .stack-item{gap:5px;padding:6px;flex-shrink:0}
    #stackList .stack-thumbnail{width:clamp(34px,3.5vw,58px);height:40px;object-fit:contain}
    #stackList button{background:transparent;border:0;min-width:23px;min-height:32px;padding:2px;color:#edcf8e}
    #stackList .stack-item-name{display:flex;align-items:center;gap:6px;color:#fff1d9;text-align:left;font-size:13px}
    #stackList .stack-drag{padding:0 3px;font-size:20px}
    #stackList button:disabled{opacity:.28}
    #stackList .stack-item.selected{background:#10392b}
    @media(max-width:1250px){#stackList .stack-item{gap:2px}#stackList .stack-drag{display:none}}
    `;
    document.head.append(css);
    const crown = p => [

        "band-tiara",

        "band-sunburst",

        "band-deco-fan"

    ].includes(p.id);
    function positionStack(){
        const main=parts.findIndex(p=>p.main||atelierMain(p.id));
        const signs=parts.map((part,i)=>(main>=0 ? i<main : crown(part)) ? -1 : 1);
        let y=0;
        parts.forEach((part,i)=>{
            part.mesh.rotation.z=signs[i]<0?Math.PI:0;
            if(part.ink)part.ink.rotation.z=part.mesh.rotation.z;
            if(i){
                const prev=parts[i-1];
                let gap=0;
                // Compare axial displacement along the two adjacent bands.
                for(let k=0;k<=120;k++){
                    const a=k*Math.PI/120;
                    gap=Math.max(gap,part.bend(a)*signs[i]-prev.bend(a)*signs[i-1]);
                }
                // Reserve extra space when a neighbouring band sits beyond a crown.
                const overhang = p => {

                    if (p.id === "band-sunburst")
                        return 5.30;

                    if (p.id === "band-tiara")
                        return 4.90;

                    if (p.id === "band-deco-fan")
                        return 4.10;

                    return 0;

                };
                if(signs[i-1]>0)gap+=overhang(prev);
                if(signs[i]<0)gap+=overhang(part);
                let distance=(prev.width+part.width)/2+.25+gap;
                if(prev.main||part.main){
                    const centre=prev.main?prev:part,comp=prev.main?part:prev;
                    const relief=(comp.source?.coutureBridal?.inward?-1:1)*Math.abs(comp.bend(0));
                    distance=Math.max(distance,centre.faceHeight/2+comp.width/2+.15-relief);
                }
                y-=distance;
            }
            part.mesh.position.y=y;
        });
        for(const part of parts) part.mesh.position.y-=y/2;
    }
    function move(from,to){
        if(from<0||to<0||to>=parts.length||from===to)return;
        selected=parts.splice(from,1)[0];
        parts.splice(to,0,selected);
        mode="";refresh();
    }
    function control(text,label,action){
        const b=document.createElement("button");
        b.type="button";b.textContent=text;b.title=label;
        b.setAttribute("aria-label",label);
        b.onclick=action;return b;
    }
    function refresh(){
        personal.close();
        atelier.update();
        positionStack();
        list.replaceChildren();
        parts.forEach((p,i)=>{
            const row=document.createElement("div");
            row.className="stack-item"+(p===selected?" selected":"");
            row.draggable=true;
            const grip=document.createElement("span");
            grip.className="stack-drag";grip.textContent="⠿";
            grip.setAttribute("aria-hidden","true");
            const pick=control("", "Select "+p.name,()=>{
                selected=p;mode="";refresh();
                list.children[i].querySelector("button").focus({preventScroll:true});
            });
            pick.className="stack-item-name";
            pick.setAttribute("aria-pressed",String(p===selected));
            const img=new Image();img.className="stack-thumbnail";img.alt="";
            img.src=p.image;img.draggable=false;
            pick.append(img,document.createTextNode(p.name));
            const up=control("↑","Move "+p.name+" up",()=>move(i,i-1));
            const down=control("↓","Move "+p.name+" down",()=>move(i,i+1));
            up.disabled=i===0;down.disabled=i===parts.length-1;
            const remove=control("×","Remove "+p.name,()=>{
                parts.splice(i,1);release(p);
                if(selected===p)selected=parts[i]||parts[i-1]||null;
                mode="";refresh();
            });
            remove.className="stack-remove";
            row.ondragstart=e=>{
                dragged=p;e.dataTransfer.setData("text/plain",p.id);
                e.dataTransfer.effectAllowed="move";row.classList.add("dragging");
            };
            row.ondragover=e=>{if(dragged){e.preventDefault();row.classList.add("drag-over")}};
            row.ondragleave=()=>row.classList.remove("drag-over");
            row.ondragend=()=>{dragged=null;row.classList.remove("dragging","drag-over")};
            row.ondrop=e=>{
                e.preventDefault();row.classList.remove("drag-over");
                if(dragged)move(parts.indexOf(dragged),i);
                dragged=null;
            };
            row.append(grip,pick,up,down,remove);list.append(row);
        });
        const n=parts.length;
        el("stackCount").textContent=n+(n===1?" Ring":" Rings");
        el("designTitle").textContent=n>1?(parts.some(p=>p.source)?setName:"My Stack"):parts[0]?.name||"My Studio";
        el("selectedRingName").textContent=selected?.name||"Customise";
        renderMetalControls(selected);
        renderGemstoneControls(selected);
        if(selected){
            measure(selected);
            const gem=mainStone(selected,getStones(selected));
            selected.currentSize=gem;
        }
        personal.render(selected,resize);
        parts.forEach(measure);costs.draw();
        const empty=el("viewportEmpty");
        empty.hidden=n>0;
        empty.querySelector("h2").textContent="Begin your design";
        empty.querySelector("p").textContent="Choose a main ring or stack band.";
        add.disabled=n>=5;replace.disabled=!selected;
        add.textContent=mode==="add"?"Cancel":"+ Add Ring";
        replace.textContent=mode==="replace"?"Cancel":"⇄ Replace";
        message(mode==="add"?"Choose a design to add.":mode==="replace"?
            "Choose a replacement for "+selected.name+".":n===5?"Stack limit reached (5).":"");
        list.querySelector(".selected")?.scrollIntoView?.({block:"nearest"});
    }
    function begin(next){
        mode=mode===next?"":next;
        if(mode){
            const target=mode==="replace" && (selected?.main||atelierMain(selected?.id))?"single":"bands";
            document.querySelector('[data-library="'+target+'"]')?.click();
        }
        refresh();
        if(mode && window.innerWidth<=700) el("libraryGrid").scrollIntoView?.({block:"center"});
    }
    add.onclick=()=>begin("add");
    replace.onclick=()=>begin("replace");

    function select(design){
        const id=design.id;
        if(id!=="solitaire"&&!bandIds.includes(id)){
            message(design.name+" — 3D model pending. Stack unchanged.");return;
        }
        if(parts.length&&!mode){
            message("Choose + Add Ring or Replace first.");return;
        }
        if(mode!=="replace"&&parts.length>=5)return;
        if(id==="solitaire"&&parts.some(p=>p.id===id&&!(mode==="replace"&&p===selected))){
            message("This stack already has a Solitaire. Choose a supporting band.");return;
        }
        const part=id==="solitaire"?{
            id,mesh:solitaire(),name:"Solitaire",width:1.65,bend:()=>0,
            image:"../assets/images/collections/rings/single/solitaire.webp"
        }:makeBand(id);
        measure(part);
        if(mode==="replace"){
            parts[parts.indexOf(selected)]=part;
            release(selected);
        }else if(crown(part)){
            parts.unshift(part);
        }else if(atelierMain(id)){
            const at=parts.findIndex(p=>!crown(p));
            parts.splice(at<0?parts.length:at,0,part);
        }else parts.push(part);
        root.add(part.mesh);selected=part;mode="";refresh();
    }
    function showStone(){
        if(!selected||selected.source)return;
        selected.currentSize=mainStone(selected,getStones(selected));
        personal.render(selected,resize);
        parts.forEach(measure);costs.draw();
    }
    el("gemstoneControls").addEventListener("change",showStone);
    const canvas=studio.renderer.domElement;
    let point=null;
    const startPick=e=>{
        if(setName && studio.controls.autoRotate) el("rotateBtn").click();
        point=e.isPrimary&&e.button===0?[e.clientX,e.clientY,e.pointerId]:null};
    const endPick=e=>{
        const from=point;point=null;
        if(!from||e.pointerId!==from[2]||Math.hypot(from[0]-e.clientX,from[1]-e.clientY)>5)return;
        const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster();
        root.updateWorldMatrix(true,true);
        ray.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),studio.camera);
        const hit=ray.intersectObjects(parts.filter(p=>p.mesh.visible).map(p=>p.mesh),true)[0]?.object;
        if(!hit?.userData.isGemstone)return;
        const ring=parts.find(p=>getStones(p).includes(hit));
        if(!ring)return;
        selected=ring;mode="";ring.stoneIndex=getStones(ring).indexOf(hit);
        refresh();
        const panel=el("gemstoneControls");
        panel.closest("details").open=true;
        panel.scrollIntoView({block:"nearest"});
    };
    canvas.addEventListener("pointerdown",startPick);
    canvas.addEventListener("pointerup",endPick);
    refresh();
    const id=new URLSearchParams(location.search).get("design");
    function reopen(saved){
        const rebuilt=[];
        try{
            for(const data of saved.parts){
                const {stones,...fields}=data;
                const p={...fields,mesh:new T.Group()};
                if(p.source)build(p);
                else if(p.id==='solitaire'){
                    p.mesh=solitaire(p.mm);p.width=1.65;p.bend=()=>0;
                }else{
                    if(!bandIds.includes(p.id))throw Error('Unknown design');
                    Object.assign(p,makeBand(p.id,p.mm),fields);
                }
                rebuilt.push(p);
                if(p.metal)p.mesh.traverse(m=>{
                    if(m.material?.userData?.metal)updateMetalMaterial(m.material,p.metal);
                });
                measure(p);
                const gems=getStones(p);
                if(gems.length!==stones.length)throw Error('Stone layout changed');
                gems.forEach((m,i)=>{
                    if(stones[i].id)applyGemstone(p,stones[i],i);
                    if(!p.source&&p.gemScales?.[i])m.scale.multiplyScalar(p.gemScales[i]);
                });
                renderMetalControls(p);
            }
        }catch(err){rebuilt.forEach(release);throw err}
        setName=saved.setName||'';
        parts.push(...rebuilt);
        parts.forEach(p=>root.add(p.mesh));
        selected=parts[saved.selected]||parts[0];
        refresh();
        for(const p of parts)if(p!==selected&&p.text&&p.canEngrave){
            document.fonts.load('32px VEng'+p.font).catch(()=>{}).then(()=>{
                if(parts.includes(p)&&p.canEngrave)drawInk(p);
            });
        }
    }
    const savedId=new URLSearchParams(location.search).get('saved');
    if(savedId){
        try{reopen(atelier.load(savedId))}
        catch(err){console.error(err);message('Could not reopen this design. Check My Atelier in the original browser.')}
    }else
    if(id?.startsWith("bridal-")){
        message("Opening bridal stack…");
        fetch(new URL("../../data/collections/stacks.json",import.meta.url),{cache:"no-cache"})
        .then(r=>r.json()).then(items=>{
            if(disposed||parts.length)return;
            const item=items.find(x=>x.id===id);
            if(!item)throw Error("Unknown bridal set");
            const rings=item.bands.map((_,i)=>bridalPart(item,i));
            setName=item.name;
            rings.forEach(measure);parts.push(...rings);rings.forEach(p=>root.add(p.mesh));
            const ring=new URLSearchParams(location.search).get("ring");
            selected=(ring!==null&&rings[Number(ring)])||rings.find(p=>p.main)||rings[0];
            mode="";refresh();
            // Only start once, after the full collection stack is in the scene.
            const view=new URLSearchParams(location.search).get("view");
            if((view==="360" || (!view && ring===null)) && !studio.controls.autoRotate){
                el("rotateBtn").click();
            }
        }).catch(e=>{console.error(e);message("Unable to open this set. Check the Bridal 48 catalogue.")});
    }else if(id)select({id,name:id});
    else if(studio.selectedDesign)select(studio.selectedDesign);
    return {select,dispose(){
        atelier.dispose();costs.dispose();
        el("gemstoneControls").removeEventListener("change",showStone);canvas.removeEventListener("pointerdown",startPick);canvas.removeEventListener("pointerup",endPick);disposed=true;personal.close();parts.forEach(release);parts.length=0;
        add.onclick=replace.onclick=null;css.remove();note.remove();
    }};
}
