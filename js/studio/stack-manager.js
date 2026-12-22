import { createDiamondMaterial } from "../materials/diamond.js";
import * as T from "three";
import { createRoundBrilliant } from "../geometry/stone-cuts.js";
import { createRing, disposeRing } from "../jewellery/rings/ring-builder.js";
import {
    renderMetalControls
} from "./metal-controls.js";
import {
    renderGemstoneControls
} from "./gemstone-controls.js";
function solitaire() {
    const ring = createRing({
        metal: "Yellow Gold", innerDiameterMm: 17.3,
        bandWidthMm: 1.65, bandThicknessMm: 1.35, edgeRadiusMm: 0.59
    });
    const head = new T.Group();
    ring.add(head);
    // Local +Y is the stone axis, pointing out of the front of the shank.
    head.rotation.x = Math.PI / 2;
    const scale = 6.15 / 7.5;
    head.scale.setScalar(scale);
    head.position.z = 10 + 3.35 * scale;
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

import {makeBand,bandIds} from "./band-pack.js";

export function connectStack(studio) {
    const el=id=>document.getElementById(id);
    const root=studio.jewelleryGroup, list=el("stackList");
    const add=el("addRingBtn"), replace=el("replaceRingBtn");
    const parts=[];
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
        const main=parts.findIndex(p=>p.id==="solitaire");
        const signs=parts.map((part,i)=>(main>=0 ? i<main : crown(part)) ? -1 : 1);
        let y=0;
        parts.forEach((part,i)=>{
            part.mesh.rotation.z=signs[i]<0?Math.PI:0;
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
                y-=(prev.width+part.width)/2+.25+gap;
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
                parts.splice(i,1);disposeRing(p.mesh);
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
        el("designTitle").textContent=n>1?"My Stack":parts[0]?.name||"My Studio";
        el("selectedRingName").textContent=selected?.name||"Customise";
        renderMetalControls(selected);
        renderGemstoneControls(selected);
        const empty=el("viewportEmpty");
        empty.hidden=n>0;
        empty.querySelector("h2").textContent="Begin your design";
        empty.querySelector("p").textContent="Choose Solitaire or a supported stack band.";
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
            const target=mode==="replace" && selected?.id==="solitaire"?"single":"bands";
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
        if(mode==="replace"){
            parts[parts.indexOf(selected)]=part;
            disposeRing(selected.mesh);
        }else if(crown(part)){
            parts.unshift(part);
        }else if(id==="solitaire"){
            const at=parts.findIndex(p=>!crown(p));
            parts.splice(at<0?parts.length:at,0,part);
        }else parts.push(part);
        root.add(part.mesh);selected=part;mode="";refresh();
    }
    refresh();
    const id=new URLSearchParams(location.search).get("design");
    if(studio.selectedDesign)select(studio.selectedDesign);
    else if(id)select({id,name:id});
    return {select,dispose(){
        parts.forEach(p=>disposeRing(p.mesh));parts.length=0;
        add.onclick=replace.onclick=null;css.remove();note.remove();
    }};
}
