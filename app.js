/* ==========================================================================
   SRD INDUSTRIES - INTERACTION & ANIMATION MAIN CONTROLLER
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // ----------------------------------------------------------------------
    // 1. SIMULATED PRELOADER & LOADING BAR
    // ----------------------------------------------------------------------
    const preloader = document.getElementById('preloader');
    const loadPercentage = document.getElementById('load-percentage');
    const loaderBar = document.querySelector('.loader-bar');
    
    let currentPercent = 0;
    const loadDuration = 1800; // Total loading time in ms
    const intervalTime = 30;
    const step = 100 / (loadDuration / intervalTime);

    const loadTimer = setInterval(() => {
        // Add dynamic steps to simulate erratic loading speeds
        const variance = Math.random() * 2.5;
        currentPercent += step + (Math.random() > 0.5 ? variance : -variance * 0.5);
        
        if (currentPercent >= 100) {
            currentPercent = 100;
            clearInterval(loadTimer);
            
            // Finalize loading bar and fade out preloader
            loaderBar.style.width = '100%';
            loadPercentage.innerText = '100%';
            
            setTimeout(() => {
                preloader.style.opacity = '0';
                preloader.style.visibility = 'hidden';
                // Trigger page entry animations
                runEntranceAnimations();
            }, 400);
        } else {
            const displayPercent = Math.max(0, Math.floor(currentPercent));
            loaderBar.style.width = `${displayPercent}%`;
            loadPercentage.innerText = `${displayPercent}%`;
        }
    }, intervalTime);

    // ----------------------------------------------------------------------
    // 2. SMOOTH LAG-BEHIND CUSTOM CURSOR
    // ----------------------------------------------------------------------
    const cursorDot = document.getElementById('custom-cursor-dot');
    const cursorOutline = document.getElementById('custom-cursor-outline');
    
    let cursorX = 0, cursorY = 0; // Current positions
    let targetX = 0, targetY = 0; // Target positions (mouse positions)
    
    // Check if device supports hover and show custom cursor
    if (window.matchMedia('(hover: hover)').matches) {
        document.body.classList.add('use-custom-cursor');

        window.addEventListener('mousemove', (e) => {
            targetX = e.clientX;
            targetY = e.clientY;
            
            // Instant dot movement
            cursorDot.style.left = `${targetX}px`;
            cursorDot.style.top = `${targetY}px`;
        });

        // Interpolation loop for the outline
        const updateCursorOutline = () => {
            const delayFactor = 0.15; // Speed of lag-behind (0 to 1)
            
            cursorX += (targetX - cursorX) * delayFactor;
            cursorY += (targetY - cursorY) * delayFactor;
            
            cursorOutline.style.left = `${cursorX}px`;
            cursorOutline.style.top = `${cursorY}px`;
            
            requestAnimationFrame(updateCursorOutline);
        };
        requestAnimationFrame(updateCursorOutline);

        // Add cursor hover states for interactive tags
        const interactiveElements = document.querySelectorAll('a, button, input, select, textarea, .capability-card, .tab-btn, .color-dot');
        interactiveElements.forEach(el => {
            el.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
            el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
        });
    }

    // ----------------------------------------------------------------------
    // 3. GSAP SCROLLTRIGGER - 3D CANVAS LINKED TRANSITIONS
    // ----------------------------------------------------------------------
    gsap.registerPlugin(ScrollTrigger);

    function initScrollAnimations() {
        if (!scene || !coreGroup) return;

        // Custom responsive placement helper
        const isMobile = window.innerWidth <= 1024;
        
        // Define key visual target coordinates for coreGroup per section
        const sectionCoords = {
            hero: { x: isMobile ? 0 : 1.6, y: isMobile ? -0.8 : 0, z: 0, scale: isMobile ? 0.9 : 1.15 },
            about: { x: isMobile ? 0 : 2.0, y: isMobile ? -1.0 : 0, z: -0.5, scale: isMobile ? 0.8 : 0.95 },
            projects: { x: isMobile ? 0 : -1.8, y: isMobile ? -0.9 : -0.2, z: 0.2, scale: isMobile ? 0.75 : 1.0 },
            laboratory: { x: isMobile ? 0 : 1.8, y: isMobile ? -0.8 : 0.1, z: 0, scale: isMobile ? 0.9 : 1.2 },
            contact: { x: 0, y: isMobile ? -0.8 : 0, z: -2, scale: 0.1, opacity: 0 }
        };

        // Initialize starting parameters
        coreGroup.position.set(sectionCoords.hero.x, sectionCoords.hero.y, sectionCoords.hero.z);
        coreGroup.scale.set(sectionCoords.hero.scale, sectionCoords.hero.scale, sectionCoords.hero.scale);

        // Timeline 1: Hero to About
        gsap.timeline({
            scrollTrigger: {
                trigger: "#about",
                start: "top bottom",
                end: "top top",
                scrub: 1.2,
                onUpdate: (self) => {
                    // Turn off custom orbit controls during scrolling transitions
                    if (controls) {
                        controls.enabled = false;
                        controls.enableZoom = false;
                        controls.enablePan = false;
                    }
                }
            }
        })
        .to(coreGroup.position, { x: sectionCoords.about.x, y: sectionCoords.about.y, z: sectionCoords.about.z })
        .to(coreGroup.scale, { x: sectionCoords.about.scale, y: sectionCoords.about.scale, z: sectionCoords.about.scale }, "<")
        .to(coreGroup.rotation, { x: Math.PI * 0.5, y: Math.PI * 0.2 }, "<");

        // Timeline 2: About to Projects
        gsap.timeline({
            scrollTrigger: {
                trigger: "#projects",
                start: "top bottom",
                end: "top top",
                scrub: 1.2
            }
        })
        .to(coreGroup.position, { x: sectionCoords.projects.x, y: sectionCoords.projects.y, z: sectionCoords.projects.z })
        .to(coreGroup.scale, { x: sectionCoords.projects.scale, y: sectionCoords.projects.scale, z: sectionCoords.projects.scale }, "<")
        .to(coreGroup.rotation, { x: -Math.PI * 0.2, y: -Math.PI * 0.4 }, "<");

        // Timeline 3: Projects to Laboratory
        gsap.timeline({
            scrollTrigger: {
                trigger: "#laboratory",
                start: "top bottom",
                end: "top top",
                scrub: 1.2,
                onToggle: (self) => {
                    // When scroll settles in laboratory, allow interactive orbit controls
                    if (controls) {
                        controls.enabled = self.isActive;
                        controls.enableZoom = self.isActive;
                        controls.enablePan = self.isActive;
                    }
                }
            }
        })
        .to(coreGroup.position, { x: sectionCoords.laboratory.x, y: sectionCoords.laboratory.y, z: sectionCoords.laboratory.z })
        .to(coreGroup.scale, { x: sectionCoords.laboratory.scale, y: sectionCoords.laboratory.scale, z: sectionCoords.laboratory.scale }, "<")
        .to(coreGroup.rotation, { x: 0, y: Math.PI * 0.6 }, "<");

        // Timeline 4: Laboratory to Contact
        gsap.timeline({
            scrollTrigger: {
                trigger: "#contact",
                start: "top bottom",
                end: "top top",
                scrub: 1.2,
                onEnter: () => {
                    if (controls) controls.enabled = false;
                }
            }
        })
        .to(coreGroup.position, { x: sectionCoords.contact.x, y: sectionCoords.contact.y, z: sectionCoords.contact.z })
        .to(coreGroup.scale, { x: sectionCoords.contact.scale, y: sectionCoords.contact.scale, z: sectionCoords.contact.scale }, "<")
        // Fade lights or pointlight intensity down
        .to(pointLight1, { intensity: 0.2 }, "<")
        .to(pointLight2, { intensity: 0.1 }, "<");
    }

    // ----------------------------------------------------------------------
    // 4. MAIN ENTRANCE ANIMATIONS
    // ----------------------------------------------------------------------
    function runEntranceAnimations() {
        // Set up ScrollTrigger bindings for 3D elements
        initScrollAnimations();

        // Header entrance
        gsap.from("#header", {
            y: -100,
            opacity: 0,
            duration: 1.2,
            ease: "power4.out"
        });

        // Hero Content entrance stagger
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
        tl.from(".hero-text-content .badge", {
            x: -30,
            opacity: 0,
            duration: 0.8,
            delay: 0.3
        })
        .from(".hero-text-content h1", {
            y: 40,
            opacity: 0,
            duration: 1.0
        }, "-=0.6")
        .from(".hero-text-content p", {
            y: 30,
            opacity: 0,
            duration: 0.8
        }, "-=0.7")
        .from(".hero-text-content .hero-actions", {
            y: 20,
            opacity: 0,
            duration: 0.8
        }, "-=0.6")
        .from(".hero-scroll-indicator", {
            opacity: 0,
            y: -10,
            duration: 0.8
        }, "-=0.4");

        // Scroll animations for sections
        gsap.from(".capabilities-grid .capability-card", {
            scrollTrigger: {
                trigger: "#about",
                start: "top 75%",
            },
            y: 60,
            opacity: 0,
            duration: 0.8,
            stagger: 0.2,
            ease: "power2.out"
        });

        gsap.from(".project-showcase-container", {
            scrollTrigger: {
                trigger: "#projects",
                start: "top 75%",
            },
            y: 50,
            opacity: 0,
            duration: 1.0,
            ease: "power2.out"
        });

        gsap.from(".lab-controls-panel", {
            scrollTrigger: {
                trigger: "#laboratory",
                start: "top 75%",
            },
            x: -60,
            opacity: 0,
            duration: 1.0,
            ease: "power3.out"
        });

        gsap.from(".contact-info, .contact-form-container", {
            scrollTrigger: {
                trigger: "#contact",
                start: "top 75%",
            },
            y: 50,
            opacity: 0,
            duration: 1.0,
            stagger: 0.3,
            ease: "power2.out"
        });
    }

    // ----------------------------------------------------------------------
    // 5. CAPABILITY CARDS INTERACTIVE TILT EFFECT
    // ----------------------------------------------------------------------
    const cards = document.querySelectorAll('.capability-card');
    cards.forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left; // x coordinate within client
            const y = e.clientY - rect.top;  // y coordinate within client
            
            // Calculate rotational values based on proximity to center (-15 to 15 degrees)
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const tiltX = ((y - centerY) / centerY) * -12; // Inverted Y-axis rotation
            const tiltY = ((x - centerX) / centerX) * 12;

            card.style.transform = `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) translateY(-8px)`;
            
            // Update CSS custom properties for radial glow hover position
            card.style.setProperty('--mouse-x', `${(x / rect.width) * 100}%`);
            card.style.setProperty('--mouse-y', `${(y / rect.height) * 100}%`);
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)';
        });
    });

    // ----------------------------------------------------------------------
    // 6. PROJECTS SECTION - TAB MODEL SWITCHING
    // ----------------------------------------------------------------------
    const tabBtns = document.querySelectorAll('.tab-btn');
    const detailPanels = document.querySelectorAll('.project-detail-panel');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetModel = btn.getAttribute('data-model');
            
            // 1. Update active tab styling
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // 2. Transition project detail texts
            detailPanels.forEach(panel => {
                panel.classList.remove('active');
                if(panel.id === `detail-${targetModel}`) {
                    setTimeout(() => {
                        panel.classList.add('active');
                    }, 50);
                }
            });

            // 3. Load corresponding model in Three.js (if function exists)
            if (typeof loadModel === 'function') {
                // GSAP flash effect on load
                gsap.to(coreGroup.scale, {
                    x: 0, y: 0, z: 0,
                    duration: 0.25,
                    ease: "power2.in",
                    onComplete: () => {
                        loadModel(targetModel);
                        
                        // Scale back up based on current section
                        const activeTrigger = ScrollTrigger.getById('lab-trigger');
                        let currentScale = 1.0;
                        if(window.innerWidth <= 1024) {
                            currentScale = 0.75;
                        }
                        
                        gsap.to(coreGroup.scale, {
                            x: currentScale, y: currentScale, z: currentScale,
                            duration: 0.5,
                            ease: "back.out(1.5)"
                        });
                    }
                });
            }
        });
    });

    // ----------------------------------------------------------------------
    // 7. LABORATORY PANEL CONTROL BINDINGS
    // ----------------------------------------------------------------------
    
    // Wireframe Toggles
    const btnWireframe = document.getElementById('btn-wireframe');
    const btnSolid = document.getElementById('btn-solid');

    if (btnWireframe && btnSolid) {
        btnWireframe.addEventListener('click', () => {
            btnSolid.classList.remove('active');
            btnWireframe.classList.add('active');
            if (typeof setWireframe === 'function') setWireframe(true);
        });

        btnSolid.addEventListener('click', () => {
            btnWireframe.classList.remove('active');
            btnSolid.classList.add('active');
            if (typeof setWireframe === 'function') setWireframe(false);
        });
    }

    // Speed Slider
    const sliderSpeed = document.getElementById('slider-speed');
    const valSpeed = document.getElementById('val-speed');
    if (sliderSpeed && valSpeed) {
        sliderSpeed.addEventListener('input', (e) => {
            const speed = e.target.value;
            valSpeed.innerText = `${parseFloat(speed).toFixed(1)}x`;
            if (typeof setRotationSpeed === 'function') setRotationSpeed(speed);
        });
    }

    // Particle Slider
    const sliderParticles = document.getElementById('slider-particles');
    const valParticles = document.getElementById('val-particles');
    if (sliderParticles && valParticles) {
        sliderParticles.addEventListener('input', (e) => {
            const density = e.target.value;
            valParticles.innerText = density;
        });
        
        // Update particles on release (optimizing performance)
        sliderParticles.addEventListener('change', (e) => {
            const density = e.target.value;
            if (typeof setParticleDensity === 'function') setParticleDensity(density);
        });
    }

    // Theme Color Options
    const colorDots = document.querySelectorAll('.color-dot');
    colorDots.forEach(dot => {
        dot.addEventListener('click', () => {
            colorDots.forEach(d => d.classList.remove('active'));
            dot.classList.add('active');
            const hex = dot.getAttribute('data-color');
            if (typeof setThemeColor === 'function') setThemeColor(hex);
        });
    });

    // Explosion Matrix trigger
    const btnExplode = document.getElementById('btn-explode');
    if (btnExplode) {
        btnExplode.addEventListener('click', () => {
            if (typeof toggleExplode === 'function') toggleExplode();
        });
    }

    // ----------------------------------------------------------------------
    // 8. HEADER NAV SCROLL HIGHLIGHTING & SCROLLED STATE
    // ----------------------------------------------------------------------
    const header = document.getElementById('header');
    const sections = document.querySelectorAll('section');
    const navItems = document.querySelectorAll('.nav-item');

    window.addEventListener('scroll', () => {
        // Sticky Header opacity increase
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }

        // Section intersection nav highlighting
        let currentSectionId = '';
        sections.forEach(sec => {
            const top = sec.offsetTop;
            const height = sec.offsetHeight;
            if (window.scrollY >= top - 250) {
                currentSectionId = sec.getAttribute('id');
            }
        });

        navItems.forEach(item => {
            item.classList.remove('active');
            const href = item.getAttribute('href');
            if (href === `#${currentSectionId}` || (currentSectionId === 'hero' && href === '#hero')) {
                item.classList.add('active');
            }
        });
    });

    // ----------------------------------------------------------------------
    // 9. MOBILE MENU TOGGLE
    // ----------------------------------------------------------------------
    const mobileToggle = document.querySelector('.mobile-nav-toggle');
    const navLinks = document.querySelector('.nav-links');

    if (mobileToggle && navLinks) {
        mobileToggle.addEventListener('click', () => {
            navLinks.classList.toggle('active');
            const icon = mobileToggle.querySelector('i');
            if (navLinks.classList.contains('active')) {
                icon.classList.remove('fa-bars-staggered');
                icon.classList.add('fa-xmark');
            } else {
                icon.classList.remove('fa-xmark');
                icon.classList.add('fa-bars-staggered');
            }
        });

        // Close menu when clicking items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', () => {
                navLinks.classList.remove('active');
                mobileToggle.querySelector('i').className = 'fa-solid fa-bars-staggered';
            });
        });
    }
});
