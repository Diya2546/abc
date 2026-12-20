
document.addEventListener("DOMContentLoaded", function () {

    /* ==========================
       NAVBAR SCROLL EFFECT
    =========================== */

    const navbar = document.getElementById("mainNavbar");

    function updateNavbar() {

        if (window.scrollY > 50) {

            navbar.classList.add("scrolled");

        } else {

            navbar.classList.remove("scrolled");

        }

    }

    window.addEventListener(
        "scroll",
        updateNavbar,
        { passive: true }
    );

    updateNavbar();


    /* ==========================
       ACTIVE NAVIGATION LINK
    =========================== */

    const sections = document.querySelectorAll("main section[id]");

    const navLinks = document.querySelectorAll(".navbar .nav-link");

    function updateActiveLink() {

        let currentSection = "home";

        sections.forEach(function (section) {

            const sectionTop = section.offsetTop;

            if (window.scrollY >= sectionTop - 150) {

                currentSection = section.id;

            }

        });

        // Highlight the last section at the bottom of the page

        if (

            window.scrollY + window.innerHeight >=

            document.documentElement.scrollHeight - 5

        ) {

            currentSection = sections[sections.length - 1].id;

        }

        navLinks.forEach(function (link) {

            link.classList.remove("active");

            link.removeAttribute("aria-current");

            if (

                link.getAttribute("href") === "#" + currentSection

            ) {

                link.classList.add("active");

                link.setAttribute("aria-current", "location");

            }

        });

    }

    window.addEventListener(
        "scroll",
        updateActiveLink,
        { passive: true }
    );

    updateActiveLink();


    /* ==========================
       CLOSE MOBILE NAVIGATION
    =========================== */

    const navbarMenu = document.getElementById("navbarMenu");

    navLinks.forEach(function (link) {

        link.addEventListener("click", function () {

            if (

                window.innerWidth < 992 &&

                navbarMenu.classList.contains("show") &&

                typeof bootstrap !== "undefined"

            ) {

                const collapse =

                    bootstrap.Collapse.getOrCreateInstance(

                        navbarMenu,

                        { toggle: false }

                    );

                collapse.hide();

            }

        });

    });


    /* ==========================
       RESUME BUTTON
    =========================== */

    // Change this to true after adding your resume PDF.

    const resumeAvailable = true;

    const resumeButtons = document.querySelectorAll("[data-resume]");

    resumeButtons.forEach(function (button) {

        button.addEventListener("click", function (event) {

            if (!resumeAvailable) {

                event.preventDefault();

                alert("The resume will be available soon.");

            }

        });

    });


    /* ==========================
       SUBTLE PORTRAIT PARALLAX
    =========================== */

    const portrait = document.querySelector(".portrait-wrapper");

    const photo = document.querySelector(".hero-photo");

    const desktopPointer = window.matchMedia(

        "(hover: hover) and (pointer: fine)"

    ).matches;

    const reducedMotion = window.matchMedia(

        "(prefers-reduced-motion: reduce)"

    ).matches;


    if (portrait && photo && desktopPointer && !reducedMotion) {

        portrait.addEventListener("mousemove", function (event) {

            const rect = portrait.getBoundingClientRect();

            const x = event.clientX - rect.left;

            const y = event.clientY - rect.top;

            const moveX = (x - rect.width / 2) / 45;

            const moveY = (y - rect.height / 2) / 45;

            photo.style.transform =

                `scale(1.08) translate(${moveX}px, ${moveY}px)`;

        });


        portrait.addEventListener("mouseleave", function () {

            photo.style.transform = "";

        });

    }


    console.log("Jeni Portfolio: Hero Section Loaded Successfully!");

});


/* ==================================
   SCROLL REVEAL ANIMATION
================================== */

document.addEventListener("DOMContentLoaded", function () {

    const revealElements =
        document.querySelectorAll(".scroll-reveal");

    const reducedMotion =
        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

    if (
        !("IntersectionObserver" in window) ||
        reducedMotion
    ) {
        return;
    }

    document.documentElement.classList.add("js-reveal");

    const revealObserver = new IntersectionObserver(

        function (entries, observer) {

            entries.forEach(function (entry) {

                if (entry.isIntersecting) {

                    entry.target.classList.add("revealed");

                    observer.unobserve(entry.target);

                }

            });

        },

        {
            threshold: 0.1
        }

    );

    revealElements.forEach(function (element) {

        revealObserver.observe(element);

    });

    console.log("Scroll animations loaded successfully!");

});


/* ==================================
   PORTFOLIO GALLERY FUNCTIONALITY
================================== */

document.addEventListener("DOMContentLoaded", function () {

    /* GET PROJECT DATA */

    const projects = Array.isArray(window.portfolioProjects)
        ? window.portfolioProjects
        : [];

    const categories = window.portfolioCategories || {};

    const menuCardCategory = (categories.CorelDRAW || []).find(
        function (category) {
            return category.name === "Menu Card";
        }
    );

    const MENU_CARD_PAGES = menuCardCategory
        ? menuCardCategory.pages || []
        : [];

    if (window.NCITFlipbook && MENU_CARD_PAGES.length) {
        if (typeof window.NCITFlipbook.preload === "function") {
            window.NCITFlipbook.preload(MENU_CARD_PAGES);
        } else {
            MENU_CARD_PAGES.forEach(function (path) {
                const image = new Image();
                image.src = path;

                if (typeof image.decode === "function") {
                    image.decode().catch(function () {});
                }
            });
        }
    }


    const VISITING_CARD_IMAGES = Object.keys(categories).reduce(
        function (images, software) {
            const visitingCardCategories = (categories[software] || []).filter(
                function (category) {
                    return category.type === "visiting-cards" &&
                        Array.isArray(category.cards);
                }
            );

            return images.concat(
                visitingCardCategories.flatMap(function (category) {
                    return category.cards.flatMap(function (card) {
                        return [card.front, card.back];
                    });
                })
            );
        },
        []
    );

    VISITING_CARD_IMAGES.forEach(function (path) {
        const image = new Image();
        image.decoding = "async";
        image.src = path;

        if (typeof image.decode === "function") {
            image.decode().catch(function () {});
        }
    });


    /* GET HTML ELEMENTS */

    const portfolioGrid =
        document.getElementById("portfolioGrid");

    const projectCount =
        document.getElementById("projectCount");

    const loadMoreBtn =
        document.getElementById("loadMoreBtn");

    const softwareButtons =
        document.querySelectorAll(".software-filter-btn");

    const dialog =
        document.getElementById("projectDialog");

    const viewerImage =
        document.getElementById("viewerImage");

    const viewerTitle =
        document.getElementById("viewerTitle");

    const viewerSoftware =
        document.getElementById("viewerSoftware");

    const viewerCounter =
        document.getElementById("viewerCounter");

    const closeViewer =
        document.getElementById("closeViewer");

    const nextButton =
        document.getElementById("nextProject");

    const prevButton =
        document.getElementById("prevProject");


    /* CHECK REQUIRED ELEMENTS */

    if (!portfolioGrid || !dialog ||
        !projectCount || !loadMoreBtn ||
        !viewerImage || !viewerTitle ||
        !viewerSoftware || !viewerCounter ||
        !closeViewer || !nextButton || !prevButton) {

        console.error("Portfolio HTML elements missing.");

        return;
    }


    /* GALLERY SETTINGS */

    let activeSoftware = null;

    let activeCategory = null;

    let visibleCount = 12;

    let filteredProjects = [];

    let currentProjectIndex = 0;

    let activeFlipbook = null;


    /* ==================================
       FILTER PROJECTS
    ================================== */

    function filterProjects() {

        filteredProjects = projects.filter(function (project) {

            return project.software === activeSoftware &&
                project.category === activeCategory;

        });

    }


    /* ==================================
       CLEAN PROJECT TITLES
    ================================== */

    function cleanTitle(title) {

        return title

            .replace(/\bjpg\b/gi, "")

            .replace(/\bhw\b/gi, "")

            .replace(/\s+/g, " ")

            .trim()

            .toLowerCase()

            .replace(/\b\w/g, function (letter) {

                return letter.toUpperCase();

            });

    }


    /* ==================================
       CREATE PROJECT CARD
    ================================== */

    function createProjectCard(project, index) {

        const card = document.createElement("button");

        card.type = "button";

        card.className = "work-card";

        card.style.animationDelay =
            `${(index % 6) * 70}ms`;

        card.setAttribute(
            "aria-label",
            `View ${cleanTitle(project.title)}`
        );


        /* CARD HTML */

        card.innerHTML = `

            <div class="work-image">

                <img loading="lazy"
                     decoding="async"
                     alt="">

                <div class="work-overlay">

                    <span class="view-project-label">

                        View Project

                        <i class="bi bi-arrow-up-right"></i>

                    </span>

                </div>

            </div>


            <div class="work-info">

                <div>

                    <h3></h3>

                    <p></p>

                </div>

                <i class="bi bi-arrow-up-right work-arrow"></i>

            </div>

        `;


        /* ADD IMAGE */

        const image = card.querySelector("img");

        image.alt = cleanTitle(project.title);


        /* CHECK IMAGE ERROR */

        image.addEventListener("error", function () {

            image.alt = "Artwork image not found";

            console.warn(
                "Image not found:",
                project.image
            );

        });

        image.src = project.image;


        /* ADD TITLE */

        card.querySelector("h3").textContent =
            cleanTitle(project.title);


        /* ADD SOFTWARE NAME */

        card.querySelector(".work-info p").textContent =
            project.software;


        /* OPEN PROJECT */

        card.addEventListener("click", function () {

            openProject(index);

        });

        return card;

    }


    function renderVisitingCards(container, cards) {
        const stage = document.createElement("div");
        stage.className = "visiting-cards-stage";

        const row = document.createElement("div");
        row.className = "row g-4 g-lg-5 justify-content-center align-items-stretch";

        cards.forEach(function (cardData) {
            const col = document.createElement("div");
            col.className = "col-12 col-md-6";

            const item = document.createElement("div");
            item.className = "vcard-item";

            const button = document.createElement("button");
            button.type = "button";
            button.className = "vcard-scene";
            button.dataset.cardId = cardData.id;
            button.setAttribute("aria-pressed", "false");
            button.setAttribute(
                "aria-label",
                `${cardData.title} visiting card, showing front side. Click or press Enter to flip to back side.`
            );

            const flipper = document.createElement("span");
            flipper.className = "vcard-flipper";
            if (cardData.aspectRatio) {
                flipper.style.setProperty("--vcard-ratio", cardData.aspectRatio);
            }

            const frontFace = document.createElement("span");
            frontFace.className = "vcard-face vcard-face--front";
            const frontImg = document.createElement("img");
            frontImg.src = cardData.front;
            frontImg.alt = cardData.frontAlt || `${cardData.title} front side`;
            frontImg.decoding = "async";
            frontImg.draggable = false;
            frontFace.appendChild(frontImg);

            const backFace = document.createElement("span");
            backFace.className = "vcard-face vcard-face--back";
            const backImg = document.createElement("img");
            backImg.src = cardData.back;
            backImg.alt = cardData.backAlt || `${cardData.title} back side`;
            backImg.decoding = "async";
            backImg.draggable = false;
            backFace.appendChild(backImg);

            flipper.appendChild(frontFace);
            flipper.appendChild(backFace);

            const shadow = document.createElement("span");
            shadow.className = "vcard-shadow";
            shadow.setAttribute("aria-hidden", "true");

            button.appendChild(flipper);
            button.appendChild(shadow);

            const caption = document.createElement("div");
            caption.className = "vcard-caption";

            const titleEl = document.createElement("h3");
            titleEl.className = "vcard-title";
            titleEl.textContent = cardData.title;

            const hint = document.createElement("p");
            hint.className = "vcard-hint";
            hint.innerHTML = `<i class="bi bi-arrow-repeat" aria-hidden="true"></i><span>Click to flip</span>`;

            caption.appendChild(titleEl);
            caption.appendChild(hint);

            let isFlipping = false;
            let flipTimer = null;

            button.addEventListener("click", function () {
                const flipped = button.classList.toggle("is-flipped");
                button.setAttribute("aria-pressed", flipped ? "true" : "false");

                const currentSide = flipped ? "back" : "front";
                const nextSide = flipped ? "front" : "back";
                button.setAttribute(
                    "aria-label",
                    `${cardData.title} visiting card, showing ${currentSide} side. Click or press Enter to flip to ${nextSide} side.`
                );

                // Animate floating floor shadow in sync with the 3D flip
                if (isFlipping) {
                    clearTimeout(flipTimer);
                    button.classList.remove("is-flipping");
                    void button.offsetWidth;
                }
                isFlipping = true;
                button.classList.add("is-flipping");
                flipTimer = setTimeout(function () {
                    button.classList.remove("is-flipping");
                    isFlipping = false;
                }, 780);
            });

            item.appendChild(button);
            item.appendChild(caption);
            col.appendChild(item);
            row.appendChild(col);
        });

        stage.appendChild(row);
        container.appendChild(stage);
    }


    /* ==================================
       DISPLAY PROJECTS
    ================================== */

    function renderProjects() {

        if (activeFlipbook) {
            activeFlipbook.destroy();
            activeFlipbook = null;
        }

        filterProjects();

        portfolioGrid.replaceChildren();
        portfolioGrid.classList.remove("portfolio-grid--flipbook");
        portfolioGrid.classList.remove("portfolio-grid--visiting-cards");

        if (!activeCategory) {
            portfolioGrid.hidden = true;
            projectCount.textContent = "";
            loadMoreBtn.hidden = true;
            return;
        }

        portfolioGrid.hidden = false;

        const categoryConfig = (categories[activeSoftware] || []).find(
            function (category) {
                return category.name === activeCategory;
            }
        );

        if (categoryConfig && categoryConfig.type === "visiting-cards") {
            const cards = Array.isArray(categoryConfig.cards)
                ? categoryConfig.cards
                : [];
            portfolioGrid.classList.add("portfolio-grid--visiting-cards");
            projectCount.textContent = categoryConfig.countLabel ||
                `${cards.length} visiting cards`;
            loadMoreBtn.hidden = true;
            renderVisitingCards(portfolioGrid, cards);
            return;
        }

        if (categoryConfig && categoryConfig.type === "flipbook") {
            portfolioGrid.classList.add("portfolio-grid--flipbook");
            projectCount.textContent = categoryConfig.countLabel ||
                `${categoryConfig.pages.length} catalogue pages`;
            loadMoreBtn.hidden = true;

            if (window.NCITFlipbook) {
                activeFlipbook = new window.NCITFlipbook(
                    portfolioGrid,
                    categoryConfig.pages,
                    categoryConfig.options || {}
                );
            } else {
                portfolioGrid.textContent =
                    "The catalogue viewer could not be loaded.";
            }

            return;
        }

        const visibleProjects =
            filteredProjects.slice(0, visibleCount);


        /* NO IMAGES FOUND */

        if (visibleProjects.length === 0) {

            const message = document.createElement("p");

            message.className = "gallery-empty";

            message.textContent =
                "No image previews are available in this category.";

            portfolioGrid.appendChild(message);

        }


        /* DISPLAY ARTWORK CARDS */

        visibleProjects.forEach(function (project, index) {

            const card =
                createProjectCard(project, index);

            portfolioGrid.appendChild(card);

        });


        /* UPDATE COUNTER */

        projectCount.textContent =
            `Showing ${visibleProjects.length} of ${filteredProjects.length} works`;


        /* LOAD MORE BUTTON */

        loadMoreBtn.hidden = !activeCategory ||
            visibleCount >= filteredProjects.length;

    }


     /* ==================================
         SOFTWARE CATEGORY MENUS
    ================================== */

    function closeCategoryMenus() {

        softwareButtons.forEach(function (button) {

            const menu = document.getElementById(
                button.getAttribute("aria-controls")
            );

            button.setAttribute("aria-expanded", "false");

            if (menu) {
                menu.classList.remove("open");
                menu.setAttribute("aria-hidden", "true");
            }

        });

    }

    softwareButtons.forEach(function (button) {

        const software = button.dataset.software;

        const menu = document.getElementById(
            button.getAttribute("aria-controls")
        );

        const softwareCategories = categories[software] || [];

        if (!menu) {
            return;
        }

        softwareCategories.forEach(function (category) {

            const categoryButton = document.createElement("button");

            categoryButton.type = "button";
            categoryButton.className = "category-btn";
            categoryButton.textContent = category.name;
            categoryButton.setAttribute("aria-pressed", "false");

            categoryButton.addEventListener("click", function () {

                activeSoftware = software;
                activeCategory = category.name;
                visibleCount = 12;

                softwareButtons.forEach(function (softwareButton) {
                    softwareButton.classList.toggle(
                        "active",
                        softwareButton.dataset.software === software
                    );
                });

                document.querySelectorAll(".category-btn").forEach(
                    function (item) {
                        const selected = item === categoryButton;
                        item.classList.toggle("active", selected);
                        item.setAttribute(
                            "aria-pressed",
                            selected ? "true" : "false"
                        );
                    }
                );

                closeCategoryMenus();
                renderProjects();

            });

            menu.appendChild(categoryButton);

        });

        button.addEventListener("click", function () {

            const wasOpen =
                button.getAttribute("aria-expanded") === "true";

            closeCategoryMenus();

            if (wasOpen) {
                return;
            }

            if (activeSoftware !== software) {
                activeSoftware = software;
                activeCategory = null;
                visibleCount = 12;

                softwareButtons.forEach(function (softwareButton) {
                    softwareButton.classList.toggle(
                        "active",
                        softwareButton.dataset.software === software
                    );
                });

                document.querySelectorAll(".category-btn").forEach(
                    function (item) {
                        item.classList.remove("active");
                        item.setAttribute("aria-pressed", "false");
                    }
                );

                renderProjects();
            }

            menu.classList.remove("align-right");

            if (window.matchMedia("(max-width: 575px)").matches) {
                const buttonRect = button.getBoundingClientRect();
                const menuWidth = menu.getBoundingClientRect().width;

                if (buttonRect.left + menuWidth > window.innerWidth - 12) {
                    menu.classList.add("align-right");
                }
            }

            button.setAttribute("aria-expanded", "true");
            menu.classList.add("open");
            menu.setAttribute("aria-hidden", "false");

        });

    });

    document.addEventListener("click", function (event) {

        if (!event.target.closest(".software-filter")) {
            closeCategoryMenus();
        }

    });


    /* ==================================
       LOAD MORE WORKS
    ================================== */

    loadMoreBtn.addEventListener("click", function () {

        visibleCount += 12;

        renderProjects();

    });


    /* ==================================
       UPDATE FULLSCREEN VIEWER
    ================================== */

    function updateViewer() {

        const project =
            filteredProjects[currentProjectIndex];

        if (!project) {
            return;
        }

        viewerImage.src = project.image;

        viewerImage.alt = cleanTitle(project.title);

        viewerTitle.textContent =
            cleanTitle(project.title);

        viewerSoftware.textContent =
            `${project.software} / ${project.category}`;

        viewerCounter.textContent =
            `${currentProjectIndex + 1} / ${filteredProjects.length}`;

    }


    /* ==================================
       OPEN FULLSCREEN PROJECT
    ================================== */

    function openProject(index) {

        if (!filteredProjects[index]) {
            return;
        }

        currentProjectIndex = index;

        updateViewer();

        dialog.showModal();

        document.body.classList.add("viewer-open");

    }


    /* ==================================
       NEXT PROJECT
    ================================== */

    function nextProject() {

        if (filteredProjects.length === 0) {
            return;
        }

        currentProjectIndex =

            (currentProjectIndex + 1) %

            filteredProjects.length;

        updateViewer();

    }


    /* ==================================
       PREVIOUS PROJECT
    ================================== */

    function previousProject() {

        if (filteredProjects.length === 0) {
            return;
        }

        currentProjectIndex =

            (currentProjectIndex - 1 +

            filteredProjects.length) %

            filteredProjects.length;

        updateViewer();

    }


    /* NEXT AND PREVIOUS BUTTONS */

    nextButton.addEventListener(
        "click",
        nextProject
    );

    prevButton.addEventListener(
        "click",
        previousProject
    );


    /* ==================================
       CLOSE PROJECT VIEWER
    ================================== */

    closeViewer.addEventListener("click", function () {

        dialog.close();

    });

    dialog.addEventListener("close", function () {

        document.body.classList.remove("viewer-open");

    });


    /* CLOSE BY CLICKING OUTSIDE */

    dialog.addEventListener("click", function (event) {

        if (event.target === dialog) {

            const rect = dialog.getBoundingClientRect();

            if (

                event.clientX < rect.left ||

                event.clientX > rect.right ||

                event.clientY < rect.top ||

                event.clientY > rect.bottom

            ) {

                dialog.close();

            }

        }

    });


    /* ==================================
       KEYBOARD CONTROLS
    ================================== */

    document.addEventListener("keydown", function (event) {

        if (!dialog.open) {
            return;
        }

        if (event.key === "ArrowRight") {

            event.preventDefault();

            nextProject();

        }

        if (event.key === "ArrowLeft") {

            event.preventDefault();

            previousProject();

        }

    });


    /* ==================================
       INITIALIZE GALLERY
    ================================== */

    renderProjects();

    console.log(
        "Portfolio loaded successfully!",
        projects.length,
        "images"
    );

});
