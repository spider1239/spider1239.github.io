const experience = document.querySelector(".experience");

revealSection(experience, 0.2);
revealSection(document.querySelector(".web-projects"), 0.35);

if (experience) initialiseTimeline(experience);

const projectGrid = document.querySelector(".project-grid");
if (projectGrid && new URLSearchParams(window.location.search).get("work") !== "open") {
    const cards = [...projectGrid.children];
    const openFolder = document.createElement("button");
    openFolder.className = "showcase-open";
    openFolder.setAttribute("aria-label", document.documentElement.lang === "en" ? "Show all projects" : "展開全部作品");
    projectGrid.append(openFolder);
    cards.forEach(card => card.inert = true);
    projectGrid.classList.add("is-folded");

    openFolder.addEventListener("click", event => {
        const start = cards.map(card => ({
            rect: card.getBoundingClientRect(),
            width: card.offsetWidth,
            angle: getComputedStyle(card).getPropertyValue("--angle")
        }));
        openFolder.remove();
        projectGrid.classList.remove("is-folded");
        cards.forEach(card => card.inert = false);
        const url = new URL(window.location.href);
        url.searchParams.set("work", "open");
        history.replaceState(history.state, "", url);
        if (!event.detail) cards[0].querySelector("a").focus({ preventScroll: true });
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        cards.forEach((card, index) => {
            const { rect, angle } = start[index];
            const end = card.getBoundingClientRect();
            const x = rect.left - end.left + (rect.width - end.width) / 2;
            const y = rect.top - end.top + (rect.height - end.height) / 2;
            const scale = start[index].width / end.width;
            const timing = { duration: 720, delay: [0, 95, 140, 45][index], fill: "backwards" };
            const lift = end.width * [0.135, 0.07, 0.105, 0.15][index];
            card.animate([
                { translate: "0 0", easing: "ease-out" },
                { translate: `0 -${lift}px`, offset: 0.4, easing: "ease-in-out" },
                { translate: "0 0" }
            ], timing);
            card.animate([
                { transform: `translate(${x}px, ${y}px) rotate(${angle}) scale(${scale})` },
                { transform: "none" }
            ], { ...timing, easing: "cubic-bezier(.25,.6,.25,1)" });
        });
    });
}

function revealSection(section, threshold) {
    if (!section || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.intersectionRatio >= threshold)) return;
        section.classList.add("is-revealed");
        observer.disconnect();
    }, { threshold });
    observer.observe(section);
    section.classList.add("reveal-pending");
}

function initialiseTimeline(section) {
    const button = section.querySelector(".timeline-play");
    const timeline = section.querySelector(".timeline");
    const signal = section.querySelector(".timeline-signal path");
    if (!button || !timeline || !signal) return;

    // Use the same centreline that the dashed timeline artwork was drawn from.
    signal.setAttribute("d", [
        "M 0 225",
        "C 111.638 225 120.481 77.5 168.563 77.5",
        "C 222.338 77.5 230.594 305.5 284.369 305.5",
        "C 360.328 305.5 385.058 0 461.017 0",
        "C 532.27 0 555.468 421.5 626.721 421.5",
        "C 716.123 421.5 734.915 42.5 824.317 42.5",
        "C 914.392 42.5 969.997 305.5 1060.071 305.5",
        "C 1124.602 305.5 1129.65 161.349 1194.181 161.349",
        "C 1256.023 161.349 1211.5 305.5 1359.5 305.5",
    ].join(" "));

    const entries = [...timeline.querySelectorAll(".timeline-entry")];
    // The three dots, measured as percentages of the wave’s length.
    const milestones = [19.4, 68.7, 82.8];
    const duration = 5500;
    const playLabel = button.getAttribute("aria-label");
    let elapsed = 0;
    let previousFrame;
    let animationFrame = null;
    let activeEntry;

    function setActiveEntry(index) {
        if (index === activeEntry) return;
        entries[activeEntry]?.classList.remove("is-current");
        entries[index]?.classList.add("is-current");
        activeEntry = index;
    }

    function render() {
        const elapsedFraction = Math.min(elapsed / duration, 1);
        const progress = (1 - Math.cos(Math.PI * elapsedFraction)) / 2;
        // Keep the light visible until the tail has passed the right edge.
        const position = progress * 107;
        signal.setAttribute("stroke-dashoffset", 7 - position);
        timeline.style.setProperty("--timeline-progress", progress);
        setActiveEntry(milestones.findLastIndex((marker) => position >= marker));
    }

    function setPlaying(playing) {
        button.toggleAttribute("data-playing", playing);
        button.setAttribute("aria-label", playing ? button.dataset.pauseLabel : playLabel);
    }

    function advance(time) {
        elapsed += previousFrame === undefined ? 0 : time - previousFrame;
        previousFrame = time;
        render();
        if (elapsed < duration) {
            animationFrame = window.requestAnimationFrame(advance);
            return;
        }

        animationFrame = null;
        elapsed = 0;
        section.classList.remove("has-signal");
        setActiveEntry(-1);
        setPlaying(false);
    }

    button.hidden = false;
    button.addEventListener("click", () => {
        if (animationFrame !== null) {
            window.cancelAnimationFrame(animationFrame);
            animationFrame = null;
            setPlaying(false);
            return;
        }

        previousFrame = undefined;
        render();
        section.classList.add("has-signal");
        setPlaying(true);
        animationFrame = window.requestAnimationFrame(advance);
    });
}

const footerContact = document.querySelector(".closing-contact");
if (footerContact && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
            footerContact.classList.add("is-entering");
            observer.disconnect();
        }
    }, { threshold: 0.15 });
    observer.observe(footerContact);
}

const languageLink = document.querySelector(".language-link");
if (languageLink) {
    const base = languageLink.getAttribute("href");
    const sections = [...document.querySelectorAll(".page > section[id], .closing[id]")];
    const updateLanguageLink = () => {
        const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
        const current = atBottom ? sections.at(-1) :
            sections.findLast(section => section.getBoundingClientRect().top <= window.innerHeight / 3);
        const work = projectGrid && !projectGrid.classList.contains("is-folded") ? "?work=open" : "";
        const hash = current ? "#" + current.id : window.location.hash;
        languageLink.setAttribute("href", base + work + hash);
    };
    updateLanguageLink();
    languageLink.addEventListener("pointerdown", updateLanguageLink);
    languageLink.addEventListener("click", updateLanguageLink);
    window.addEventListener("hashchange", updateLanguageLink);
}
