/* DO&GO homepage interactions — no external library required */
document.addEventListener("DOMContentLoaded", () => {
    // Thin reading-progress indicator and back-to-top control.
    const progress = document.createElement("div");
    progress.className = "home-scroll-progress";
    progress.setAttribute("aria-hidden", "true");
    document.body.appendChild(progress);

    const topButton = document.createElement("button");
    topButton.className = "back-to-top";
    topButton.type = "button";
    topButton.setAttribute("aria-label", "Back to top");
    topButton.innerHTML = "↑";
    document.body.appendChild(topButton);

    const updateScrollUI = () => {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const amount = maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0;
        progress.style.width = amount + "%";
        topButton.classList.toggle("visible", window.scrollY > 550);
    };
    window.addEventListener("scroll", updateScrollUI, { passive: true });
    updateScrollUI();
    topButton.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

    // Day-moment selector.
    const moments = {
        morning: {
            number: "01 / 03", icon: "☀", kicker: "A FRESH START",
            title: "Ease into your morning.",
            description: "Get moving with a ride, find something delicious for breakfast or pick up the essentials for the day ahead."
        },
        afternoon: {
            number: "02 / 03", icon: "✧", kicker: "MAKE TIME FOR YOU",
            title: "Make the middle of the day yours.",
            description: "Take a break, discover a new food option or browse something useful for your everyday routine."
        },
        weekend: {
            number: "03 / 03", icon: "⌁", kicker: "SOMETHING TO LOOK FORWARD TO",
            title: "Let the weekend take you somewhere.",
            description: "Explore a new destination, plan a day out and turn a free afternoon into a fresh experience."
        }
    };
    const momentTabs = document.querySelectorAll(".moment-tab");
    const momentDisplay = document.getElementById("momentDisplay");
    momentTabs.forEach(tab => {
        tab.addEventListener("click", () => {
            const data = moments[tab.dataset.moment];
            if (!data) return;
            momentTabs.forEach(item => {
                const active = item === tab;
                item.classList.toggle("active", active);
                item.setAttribute("aria-selected", String(active));
            });
            momentDisplay.classList.add("moment-changing");
            window.setTimeout(() => {
                document.getElementById("momentNumber").textContent = data.number;
                document.getElementById("momentIllustration").textContent = data.icon;
                document.getElementById("momentKicker").textContent = data.kicker;
                document.getElementById("momentTitle").textContent = data.title;
                document.getElementById("momentDescription").textContent = data.description;
                momentDisplay.classList.remove("moment-changing");
            }, 140);
        });
    });

    // Accessible FAQ accordion; one answer open at a time.
    document.querySelectorAll(".faq-question").forEach(button => {
        button.addEventListener("click", () => {
            const item = button.closest(".faq-item");
            const willOpen = !item.classList.contains("open");
            document.querySelectorAll(".faq-item").forEach(other => {
                other.classList.remove("open");
                other.querySelector(".faq-question").setAttribute("aria-expanded", "false");
            });
            if (willOpen) {
                item.classList.add("open");
                button.setAttribute("aria-expanded", "true");
            }
        });
    });

    // Subtle pointer tilt on desktop cards, respecting reduced-motion preferences.
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (!reduceMotion && finePointer) {
        document.querySelectorAll(".possibility-card, .moment-display").forEach(card => {
            card.addEventListener("pointermove", event => {
                const box = card.getBoundingClientRect();
                const x = (event.clientX - box.left) / box.width;
                const y = (event.clientY - box.top) / box.height;
                const rotateY = (x - .5) * 3;
                const rotateX = (.5 - y) * 3;
                card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
            });
            card.addEventListener("pointerleave", () => {
                card.style.transform = "";
            });
        });
    }
});
