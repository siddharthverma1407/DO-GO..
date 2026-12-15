// Shared JavaScript can be added here as the DO&GO project grows.

/* =========================================
   DO&GO - COMMON JAVASCRIPT
   Shared website functionality
========================================= */

document.addEventListener("DOMContentLoaded", function () {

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
