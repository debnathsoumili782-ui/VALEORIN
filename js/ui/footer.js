const footer = document.querySelector(".creator-footer");
const toggle = document.getElementById("footerToggle");
const panel = document.getElementById("creatorPanel");

function setFooter(open) {

    footer.classList.toggle("open", open);

    toggle.setAttribute("aria-expanded", String(open));

    toggle.setAttribute(
        "aria-label",
        open ? "Hide creator credit" : "Show creator credit"
    );

    panel.inert = !open;

}

toggle.addEventListener("click", () => {

    setFooter(!footer.classList.contains("open"));

});

document.addEventListener("keydown", (event) => {

    if (event.key === "Escape" &&
        footer.classList.contains("open")) {

        setFooter(false);
        toggle.focus();

    }

});