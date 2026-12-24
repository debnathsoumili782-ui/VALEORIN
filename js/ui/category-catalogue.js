/* Shared navigation and controls. Pricing, filtering and saving remain category-owned. */
(() => {
    const cat = document.getElementById('categoryFilter');
    if (!cat) return;
    const routes = {rings:'collections.html?category=rings', earrings:'earrings.html', necklaces:'necklaces.html', bracelets:'bracelets.html', bangles:'bangles.html', pendants:'pendants.html', brooches:'brooches.html'};
    const current = document.querySelector('main[data-catalogue-category]')?.dataset.catalogueCategory || 'rings';
    const route = name => routes[name] && [...cat.options].some(o => o.value===name && !o.disabled) ? routes[name] : null;
    cat.value = current;
    cat.addEventListener('change', event => {
        event.stopImmediatePropagation();
        const target=route(cat.value);
        if (target && cat.value!==current) location.assign(target+(target.includes('?')?'&':'?')+'v=collection-match1');
    }, true);
    window.addEventListener('pageshow',()=>cat.value=current);
    if(current==='rings'){
        const search = new URLSearchParams(location.search);
        const requested = search.get('category');
        const target = requested && requested !== 'rings' && route(requested);
        if(target) {
            search.delete('category');
            location.replace(target+(search.toString()?'?'+search.toString():''));
        }
        return;
    }
    const toggle=document.getElementById('categoryExtraToggle'), extra=document.getElementById('categoryExtra');
    toggle.addEventListener('click',()=>{
        extra.hidden=!extra.hidden;
        toggle.setAttribute('aria-expanded',String(!extra.hidden));
    });
    const form=document.querySelector('form.catalogue-filter-form');
    const budget=document.getElementById(current==='necklaces'?'budget':'max');
    const find=document.querySelector('.catalogue-find');
    const submitBudget=()=>budget.dispatchEvent(new Event('input',{bubbles:true}));
    find.addEventListener('click',submitBudget);
    // Enter in the budget field acts like Find designs. No navigation or form submission.
    form.addEventListener('submit',event=>{event.preventDefault();submitBudget()});
    if(current==='necklaces'){
        const presets=[...document.querySelectorAll('[data-neck-budget]')];
        const sync=()=>{
            const raw=budget.value.trim().replaceAll(',','');
            for(const b of presets)b.setAttribute('aria-pressed',String(b.dataset.neckBudget===(raw?String(Number(raw)):'')));
        };
        presets.forEach(btn=>btn.addEventListener('click',()=>{
            budget.value=btn.dataset.neckBudget?Number(btn.dataset.neckBudget).toLocaleString('en-IN'):'';
            submitBudget();
        }));
        budget.addEventListener('input',sync);
        form.addEventListener('reset',()=>setTimeout(sync,0));
        sync();
    }else{
        // These already have their own input/change handlers in the original catalogue.
        for(const id of ['max','rate','karat'])document.getElementById(id)?.addEventListener('input',e=>e.stopPropagation());
    }
    document.addEventListener("DOMContentLoaded",()=>window.lucide?.createIcons());
})();
