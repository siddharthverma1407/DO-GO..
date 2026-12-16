// Shared JavaScript can be added here as the DO&GO project grows.

/* =========================================
   DO&GO - COMMON JAVASCRIPT
   Shared website functionality
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    /* -------------------------------------
       0. SIGNATURE DO&GO BRAND INTRO
       Plays once per browser tab/session.
    ------------------------------------- */
    const existingIntro = document.querySelector(".preloader");
    const introAlreadyShown = sessionStorage.getItem("dogoIntroShown");

    if (!introAlreadyShown) {
        sessionStorage.setItem("dogoIntroShown", "yes");
        if (!existingIntro) {
            const intro = document.createElement("div");
            intro.className = "brand-intro";
            intro.innerHTML = '<div class="intro-wordmark">DO&GO</div><div class="intro-tagline">Move · Live · Discover</div><div class="intro-line"></div>';
            document.body.prepend(intro);
            window.setTimeout(() => intro.classList.add("hide"), 1900);
            window.setTimeout(() => intro.remove(), 2800);
        }
    } else if (existingIntro) {
        existingIntro.classList.add("hide");
    }


    /* -------------------------------------
       1. STICKY HEADER
    ------------------------------------- */

    const headers = document.querySelectorAll(
        "#header, #aboutHeader"
    );

    function updateHeaders() {
        headers.forEach(function (header) {
            header.classList.toggle(
                "scrolled",
                window.scrollY > 50
            );
        });
    }

    window.addEventListener("scroll", updateHeaders, {
        passive: true
    });

    updateHeaders();


    /* -------------------------------------
       2. MOBILE NAVIGATION
    ------------------------------------- */

    const menuButton = document.getElementById(
        "aboutMenuToggle"
    );

    const aboutNav = document.getElementById(
        "aboutNav"
    );

    if (menuButton && aboutNav) {

        menuButton.addEventListener("click", function () {

            const isOpen = aboutNav.classList.toggle("active");

            menuButton.textContent = isOpen ? "✕" : "☰";

            menuButton.setAttribute(
                "aria-expanded",
                String(isOpen)
            );

            menuButton.setAttribute(
                "aria-label",
                isOpen ? "Close navigation" : "Open navigation"
            );

        });

        aboutNav.querySelectorAll("a").forEach(function (link) {

            link.addEventListener("click", function () {

                aboutNav.classList.remove("active");

                menuButton.textContent = "☰";

                menuButton.setAttribute(
                    "aria-expanded",
                    "false"
                );

                menuButton.setAttribute(
                    "aria-label",
                    "Open navigation"
                );

            });

        });

        document.addEventListener("click", function (event) {

            if (
                !aboutNav.contains(event.target) &&
                !menuButton.contains(event.target)
            ) {
                aboutNav.classList.remove("active");

                menuButton.textContent = "☰";

                menuButton.setAttribute(
                    "aria-expanded",
                    "false"
                );
            }

        });

    }


    /* -------------------------------------
       3. SCROLL REVEAL ANIMATIONS
    ------------------------------------- */

    const revealElements = document.querySelectorAll(
        ".about-reveal"
    );

    if ("IntersectionObserver" in window) {

        const revealObserver = new IntersectionObserver(
            function (entries, observer) {

                entries.forEach(function (entry) {

                    if (entry.isIntersecting) {

                        entry.target.classList.add("visible");

                        observer.unobserve(entry.target);

                    }

                });

            },
            {
                threshold: 0.12
            }
        );

        revealElements.forEach(function (element) {
            revealObserver.observe(element);
        });

    } else {

        revealElements.forEach(function (element) {
            element.classList.add("visible");
        });

    }


    /* -------------------------------------
       4. AUTOMATIC COPYRIGHT YEAR
    ------------------------------------- */

    const yearElements = document.querySelectorAll(
        ".current-year"
    );

    yearElements.forEach(function (element) {
        element.textContent = new Date().getFullYear();
    });


    /* -------------------------------------
       5. CLOSE MOBILE MENU ON ESCAPE
    ------------------------------------- */

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {

            if (aboutNav) {
                aboutNav.classList.remove("active");
            }

            if (menuButton) {
                menuButton.textContent = "☰";
                menuButton.setAttribute(
                    "aria-expanded",
                    "false"
                );
            }

        }

    });

});
