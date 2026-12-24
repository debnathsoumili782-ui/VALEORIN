/* =========================================
   VALÉORIN — COLLECTIONS ENGINE
   ========================================= */

(() => {

    "use strict";

    /* DOM Elements */

    const byId = id => document.getElementById(id);

    const grid = byId("designGrid");
    const status = byId("catalogueStatus");

    const switches = [
        ...document.querySelectorAll(".ring-switch [data-type]")
    ];

    const fields = [
        "gemstone",
        "metal",
        "style",
        "cut"
    ];

    const selects = fields.map(
        field => byId(field + "Filter")
    );

    /* Application State */

    const catalogues = new Map();

    const storageKey = "valeorin.bookmarks.v1";

    let currentType = "single";

    let saved = new Set();

    let temporary = false;


    /* =========================================
       BOOKMARK STORAGE
       ========================================= */

    function readSaved() {

        try {

            const ids = JSON.parse(
                localStorage.getItem(storageKey) || "[]"
            );

            if (Array.isArray(ids)) {

                saved = new Set(
                    ids.filter(id => typeof id === "string")
                );

            }

        } catch (error) {

            temporary = true;

            console.warn(
                "Bookmark storage unavailable",
                error
            );

        }

    }


    function toggleSaved(id) {

        if (saved.has(id)) {

            saved.delete(id);

        } else {

            saved.add(id);

        }

        try {

            localStorage.setItem(
                storageKey,
                JSON.stringify([...saved])
            );

            temporary = false;

        } catch (error) {

            temporary = true;

            console.warn(
                "Unable to save bookmarks",
                error
            );

        }

    }


    /* =========================================
       FILTER ENGINE
       ========================================= */

    function matches(item, filters) {

        const [
            gemstone,
            metal,
            style,
            cut
        ] = filters;

        if (style && style !== item.style) {
            return false;
        }

        return item.bands.some(band => {

            const metalMatches =
                !metal || metal === band.metal;

            const stoneMatches =
                (!gemstone && !cut) ||

                band.stones.some(stone => {

                    const gemstoneMatches =
                        !gemstone ||
                        gemstone === stone.gemstone;

                    const cutMatches =
                        !cut ||
                        cut === stone.cut;

                    return gemstoneMatches && cutMatches;

                });

            return metalMatches && stoneMatches;

        });

    }


    /* =========================================
       DYNAMIC FILTER OPTIONS
       ========================================= */

    function optionsFor(items) {

        const bands = items.flatMap(
            item => item.bands
        );

        const stones = bands.flatMap(
            band => band.stones
        );

        const options = [

            stones.map(stone => stone.gemstone),

            bands.map(band => band.metal),

            items.map(item => item.style),

            stones.map(stone => stone.cut)

        ];

        return options.map(values => {

            return [...new Set(values)].sort();

        });

    }


    /* =========================================
       JEWELLERY PREVIEW
       ========================================= */

    function preview(item, cardBookmark) {

    const dialog = document.createElement("dialog");

    dialog.className = "design-preview";

    dialog.setAttribute(
        "aria-labelledby",
        "previewTitle"
    );

    /* Collect Design Information */

    const bands = item.bands;

    const stones = bands.flatMap(
        band => band.stones
    );

    const unique = values => {

        return [...new Set(values)]
            .filter(Boolean)
            .join(", ");

    };

    const gemstones = unique(
        stones.map(stone => stone.gemstone)
    );

    const cuts = unique(
        stones.map(stone => stone.cut)
    );

    const metals = unique(
        bands.map(band => band.metal)
    );

    const isStack = item.type === "stacks";


    /* Design Description */

    const description = item.description || (

        isStack

            ? `A ${bands.length}-band ring stack combining ${
                bands.map(band => band.design).join(" and ")
            } designs.`

            : `A ${item.style.toLowerCase()} ring featuring a ${
                bands[0].design.toLowerCase()
            } design in ${metals}.`

    );


    /* Create Popup Structure */

    dialog.innerHTML = `

        <div class="preview-layout">

            <div class="preview-visual">

                <img class="preview-image" alt="">

            </div>

            <div class="preview-info">

                <div class="preview-controls">

                    <button
                        type="button"
                        class="preview-icon preview-save"
                        aria-label="Bookmark design"
                        aria-pressed="false">

                        <i data-lucide="bookmark"></i>

                    </button>

                    <button
                        type="button"
                        class="preview-icon preview-close"
                        aria-label="Close preview">

                        <i data-lucide="x"></i>

                    </button>

                </div>

                <p class="preview-category"></p>

                <h2 class="preview-title"
                    id="previewTitle">
                </h2>

                <p class="preview-description"></p>

                <div class="preview-divider"></div>

                <dl class="preview-specs"></dl>

                <div class="preview-details"
                     id="previewDetails"
                     hidden>
                </div>

                <div class="preview-actions">

                    <button
                        type="button"
                        class="preview-btn preview-outline"
                        aria-expanded="false"
                        aria-controls="previewDetails">

                        View Details

                    </button>

                    <a class="preview-btn preview-gold">

                        <span>Explore in Studio</span>

                        <i data-lucide="arrow-right"></i>

                    </a>

                </div>

            </div>

        </div>

    `;


    /* Local Element Selector */

    const find = selector =>
        dialog.querySelector(selector);


    /* Jewellery Image */

    const image = find(".preview-image");

    image.src = item.image;
    image.alt = item.name;


    /* Category */

    find(".preview-category").textContent =

        isStack
            ? "Ring Stack"
            : "Single Ring";


    /* Luxury Design Title */

    const title = find(".preview-title");

    const words = item.name.trim().split(/\s+/);

    if (words.length > 1) {

        const lastWord = words.pop();

        title.append(
            document.createTextNode(
                words.join(" ") + " "
            )
        );

        const italic = document.createElement("em");

        italic.textContent = lastWord;

        title.append(italic);

    } else {

        title.textContent = item.name;

    }


    /* Description */

    find(".preview-description").textContent =
        description;


    /* Jewellery Specifications */

    if(cap!==null&&prices.has(item)){
        const q=prices.get(item);
        find(".preview-description").append(document.createElement("br"),money(q.total)+" · "+q.label+" · Full design");
    }
    const specs = find(".preview-specs");

    const specifications = [

        ["Gemstone", gemstones || "No gemstone"],

        ["Cut", cuts || "Not applicable"],

        ["Metal", metals],

        ["Style", item.style]

    ];

    if (isStack) {

        specifications.push(
            ["Bands", String(bands.length)]
        );

    }

    specifications.forEach(([label, value]) => {

        const row = document.createElement("div");

        row.className = "preview-spec";

        const term = document.createElement("dt");

        term.textContent = label;

        const detail = document.createElement("dd");

        detail.textContent = value;

        row.append(term, detail);

        specs.append(row);

    });


    /* Expanded Band Details */

    const details = find(".preview-details");

    bands.forEach((band, index) => {

        const section = document.createElement("div");

        section.className = "preview-band";

        const heading = document.createElement("h3");

        heading.textContent = isStack

            ? `Ring ${index + 1} — ${band.design}`

            : band.design;


        const metal = document.createElement("p");

        metal.textContent = `Metal: ${band.metal}`;

        section.append(heading, metal);


        if (isStack && band.position) {

            const position =
                document.createElement("p");

            position.textContent =
                `Position: ${band.position}`;

            section.append(position);

        }


        if (band.stones.length > 0) {

            band.stones.forEach(stone => {

                const stoneInfo =
                    document.createElement("p");

                stoneInfo.textContent =
                    `${stone.cut} ${stone.gemstone}`;

                section.append(stoneInfo);

            });

        } else {

            const stoneInfo =
                document.createElement("p");

            stoneInfo.textContent = "Plain metal band";

            section.append(stoneInfo);

        }

        details.append(section);

    });


    /* View Details Interaction */

    const detailsButton = find(".preview-outline");

    detailsButton.onclick = () => {

        details.hidden = !details.hidden;

        detailsButton.setAttribute(

            "aria-expanded",

            String(!details.hidden)

        );

        detailsButton.textContent =

            details.hidden

                ? "View Details"

                : "Hide Details";

        if (!details.hidden) {

            details.scrollIntoView({

                behavior: window.matchMedia(
                    "(prefers-reduced-motion: reduce)"
                ).matches ? "auto" : "smooth",

                block: "nearest"

            });

        }

    };


    /* Bookmark Synchronization */

    const saveButton = find(".preview-save");

    function updatePreviewBookmark() {

        const isSaved = saved.has(item.id);

        saveButton.setAttribute(

            "aria-pressed",

            String(isSaved)

        );

        saveButton.setAttribute(

            "aria-label",

            isSaved

                ? `Remove ${item.name} from bookmarks`

                : `Bookmark ${item.name}`

        );

        if (!window.lucide) {

            saveButton.textContent =
                isSaved ? "♥" : "♡";

        }

    }

    updatePreviewBookmark();

    saveButton.onclick = () => {

        cardBookmark.click();

        updatePreviewBookmark();

    };


    if(isStack && item.id.startsWith("bridal-")){
        details.hidden=false;
        // Keep the action visible before the long list of individual rings.
        const actions=find(".preview-actions");
        details.before(actions);
        actions.style.margin="0 0 18px";
        actions.querySelector(".preview-gold").title="Open this complete stack in a rotating 360° view";
        detailsButton.setAttribute("aria-expanded","true");
        detailsButton.textContent="Hide Details";
        find(".preview-gold span").textContent="Explore in Studio";
        find(".preview-category").textContent="Bridal Stack · "+bands.length+" rings";
        details.querySelectorAll(".preview-band").forEach((section,index)=>{
            const link=document.createElement("a");
            link.href="studio.html?"+new URLSearchParams({category:"rings",type:"stacks",design:item.id,ring:index});
            link.textContent="Customize ring "+(index+1)+" in this set →";
            link.style.cssText="display:inline-block;margin:9px 0;color:#f2d190;font-size:14px;text-decoration:underline";
            section.append(link);
        });
    }

    /* Studio Navigation */

    const studioLink = find(".preview-gold");

    const params = new URLSearchParams({

        category: item.category,

        type: item.type,

        design: item.id

    });

    if(isStack)params.set("view","360");
    studioLink.href =
        `studio.html?${params.toString()}`;


    /* Close Button */

    const closeButton = find(".preview-close");

    closeButton.onclick = () => {

        dialog.close();

    };


    /* Close on Background Click */

    dialog.addEventListener("click", event => {

        if (event.target !== dialog) {
            return;
        }

        const bounds = dialog.getBoundingClientRect();

        const outside =

            event.clientX < bounds.left ||

            event.clientX > bounds.right ||

            event.clientY < bounds.top ||

            event.clientY > bounds.bottom;

        if (outside) {

            dialog.close();

        }

    });


    /* Cleanup */

    dialog.addEventListener("close", () => {

        dialog.remove();

    });


    /* Display Popup */

    document.body.append(dialog);

    if (window.lucide) {

        window.lucide.createIcons();

    } else {

        closeButton.textContent = "×";

    }

    dialog.showModal();

    closeButton.focus();

}


    /* =========================================
       DYNAMIC JEWELLERY CARDS
       ========================================= */

    const form=byId('budgetBar'),amount=byId('budgetMax'),sort=byId('budgetSort'),hint=byId('budgetNote');
    const money=n=>'₹'+n.toLocaleString('en-IN');
    let cap=null,generation=0,prices=new Map(),loading=false,failed=false;
    function clearBudget(){
        generation++;amount.setCustomValidity('');cap=null;amount.value='';sort.value='high';loading=failed=false;
        hint.textContent='Choose a maximum for one ring or a complete stack.';
        try{sessionStorage.removeItem('valeorin.cap')}catch{}
    }
    async function calculate(){
        if(cap===null||!catalogues.has(currentType))return;
        const token=++generation;
        loading=true;failed=false;prices=new Map();render();
        hint.textContent='Checking metal rates and ring measurements…';
        try{
            const engine=await import('../studio/budget-model.js?v=bridal100');
            const rates=await engine.rates();
            const items=catalogues.get(currentType);
            let last=performance.now();
            for(const item of items){
                if(token!==generation)return;
                try{prices.set(item,engine.price(item,rates))}catch(error){console.warn(item.id,error)}
                if(performance.now()-last>22){
                    hint.textContent='Checking designs · '+prices.size+' / '+items.length;
                    await new Promise(resolve=>setTimeout(resolve,10));last=performance.now();
                }
            }
            if(token!==generation)return;
            if(!prices.size)throw Error('No estimates');
            const missing=items.length-prices.size;
            hint.textContent='Up to '+money(cap)+' · Default size 17.3 mm · Whole design · Stones and labour estimated · Tax and delivery excluded.'+(missing?' '+missing+' unpriced designs hidden.':'');
        }catch(e){
            if(token!==generation)return;
            failed=true;console.error(e);hint.textContent='Prices unavailable. Retry Find designs or clear the budget.';
        }
        loading=false;render();
    }
    function applyCap(){
        const raw=amount.value.trim().replace(/^₹\s*/,'');
        if(!raw){clearBudget();render();return}
        const n=Number(raw.replaceAll(',',''));
        if(!/^(?:\d+|\d{1,3}(?:,\d{2})*,\d{3})$/.test(raw)||!Number.isSafeInteger(n)||n<1){
            amount.setCustomValidity('Enter a positive amount, e.g. 50000 or 1,00,000.');amount.reportValidity();return
        }
        cap=n;amount.value=n.toLocaleString('en-IN');
        try{sessionStorage.setItem('valeorin.cap',String(cap))}catch{}
        calculate();
    }
    form.onsubmit=e=>{e.preventDefault();applyCap()};
    amount.oninput=()=>amount.setCustomValidity('');
    form.querySelectorAll('[data-cap]').forEach(b=>b.onclick=()=>{amount.setCustomValidity('');amount.value=b.dataset.cap;applyCap()});
    byId('budgetReset').onclick=()=>{clearBudget();render()};
    sort.onchange=()=>render();
    try{const n=Number(sessionStorage.getItem('valeorin.cap'));if(Number.isSafeInteger(n)&&n>0){cap=n;amount.value=n.toLocaleString('en-IN')}}catch{}

    function render() {

        const items = catalogues.get(currentType);

        if (!items) {
            return;
        }

        const filters = selects.map(
            select => select.value
        );

        if(cap!==null&&(loading||failed)){
            grid.replaceChildren();status.textContent=loading?'Calculating estimates…':'';return;
        }
        const matchesNow=items.filter(item=>matches(item,filters));
        const visible=cap===null?matchesNow:matchesNow.filter(item=>prices.get(item)?.total<=cap)
          .sort((a,b)=>(prices.get(a).total-prices.get(b).total)*(sort.value==='low'?1:-1));
        const cards = document.createDocumentFragment();


        for (const item of visible) {

            const card = byId("designCard")
                .content.cloneNode(true);

            const photo = card.querySelector("img");

            photo.src = item.image;
            photo.alt = "";

            const name = card.querySelector(
                ".design-name"
            );

            name.textContent = item.name;
            if(cap!==null){
                const tag=document.createElement('span'),q=prices.get(item);
                tag.className='budgetTag';tag.textContent=money(q.total)+' · '+q.label;
                card.querySelector('.design-card').append(tag);
            }


            /* Jewellery Preview Link */

            const link = card.querySelector(
                ".design-link"
            );

            link.href = item.image;

            link.setAttribute(
                "aria-haspopup",
                "dialog"
            );

            link.onclick = event => {

                if (
                    event.ctrlKey ||
                    event.metaKey ||
                    event.shiftKey
                ) {
                    return;
                }

                event.preventDefault();

                preview(item, button);

            };


            /* Bookmark Button */

            const button = card.querySelector(
                ".save-design"
            );

            button.setAttribute(
                "aria-label",
                "Bookmark " + item.name
            );

            button.setAttribute(
                "aria-pressed",
                String(saved.has(item.id))
            );


            button.onclick = () => {

                toggleSaved(item.id);

                button.setAttribute(
                    "aria-pressed",
                    String(saved.has(item.id))
                );

                status.textContent =

                    item.name +

                    (
                        saved.has(item.id)
                            ? " saved."
                            : " removed from bookmarks."
                    ) +

                    (
                        temporary
                            ? " Changes last only until reload."
                            : ""
                    );

            };

            cards.append(card);

        }


        /* Update Grid */

        grid.replaceChildren(cards);


        /* Results Status */

        if(cap!==null){
            const cheapest=Math.min(...matchesNow.map(x=>prices.get(x)?.total??Infinity));
            status.textContent=visible.length?visible.length+' of '+items.length+' designs within '+money(cap):
                Number.isFinite(cheapest)?'No designs within '+money(cap)+'. Lowest matching estimate: '+money(cheapest):'No priced designs match these filters.';
        }else if (visible.length === 0) {

            status.textContent =
                "No matching designs. Try clearing your filters.";

        } else if (filters.some(Boolean)) {

            status.textContent =
                visible.length +
                " of " +
                items.length +
                " designs";

        } else {

            status.textContent = "";

        }


        /* Lucide Icons */

        if (window.lucide) {

            window.lucide.createIcons();

        } else {

            grid.querySelectorAll(".save-design")
                .forEach(button => {

                    button.textContent =

                        button.getAttribute("aria-pressed")
                        === "true" ? "♥" : "♡";

                    button.addEventListener("click", () => {

                        button.textContent =

                            button.getAttribute("aria-pressed")
                            === "true" ? "♥" : "♡";

                    });

                });

        }

    }


    /* =========================================
       SINGLE RINGS / RING STACKS
       ========================================= */

    function showType(nextType) {

        currentType = nextType;

        switches.forEach(button => {

            button.setAttribute(

                "aria-pressed",

                String(
                    button.dataset.type === currentType
                )

            );

        });


        const items = catalogues.get(currentType);

        const availableOptions = optionsFor(items);


        availableOptions.forEach((values, index) => {

            const select = selects[index];

            select.replaceChildren(

                select.options[0],

                ...values.map(
                    value => new Option(value, value)
                )

            );

            select.value = "";

        });

        if(cap!==null)calculate();else         render();

    }


    /* =========================================
       JSON CATALOGUE LOADER
       ========================================= */

    async function start() {

        readSaved();

        status.textContent = "Loading designs…";

        switches.forEach(button => {

            button.disabled = true;

        });


        await Promise.all(

            switches.map(async button => {

                const source = button.dataset.source;

                const group = button.dataset.type;


                try {

                    const response = await fetch(source,{cache:"no-cache"});

                    if (!response.ok) {

                        throw new Error(
                            "HTTP " + response.status
                        );

                    }

                    const items = await response.json();


                    /* Validate Catalogue */

                    const valid =

                        Array.isArray(items) &&

                        items.every(item =>

                            item.type === group &&
                            item.id &&
                            item.name &&
                            item.image &&
                            item.bands?.length &&

                            item.bands.every(band =>
                                Array.isArray(band.stones)
                            )

                        );


                    if (!valid) {

                        throw new Error(
                            "Invalid catalogue structure"
                        );

                    }


                    catalogues.set(group, items);

                    button.disabled = false;

                    button.onclick = () => showType(group);


                } catch (error) {

                    console.error(
                        "Catalogue loading failed:",
                        source,
                        error
                    );

                    button.textContent += " (Unavailable)";

                }

            })

        );


        /* Handle Loading Failure */

        if (!catalogues.size) {

            status.textContent =
                "Cannot load designs. Check the server and JSON files.";

            return;

        }


        /* Default Collection */

        showType(

            catalogues.has("single")
                ? "single"
                : "stacks"

        );

    }


    /* =========================================
       FILTER EVENT LISTENERS
       ========================================= */

    selects.forEach(select => {

        select.onchange = render;

    });


    /* Additional Filters */

    byId("filterToggle").onclick = event => {

        const panel = byId("extraFilters");

        panel.hidden = !panel.hidden;

        event.currentTarget.setAttribute(

            "aria-expanded",

            String(!panel.hidden)

        );

    };


    /* Clear All Filters */

    byId("clearFilters").onclick = () => {
        clearBudget();

        selects.forEach(select => {

            select.value = "";

        });

        render();

    };


    /* =========================================
       INITIALISE COLLECTIONS
       ========================================= */

    start();

})();