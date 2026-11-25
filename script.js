document.addEventListener("DOMContentLoaded", () => {
    // Lenis Smooth Scroll Initialization
    const lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), 
        direction: 'vertical',
        gestureDirection: 'vertical',
        smooth: true,
        mouseMultiplier: 1,
        smoothTouch: false,
        touchMultiplier: 2,
        infinite: false,
    });
    
    // Pause lenis while loading
    lenis.stop();

    function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    // Loading Screen Logic with Instant Dismiss
    function dismissLoader() {
        const loader = document.getElementById('loader');
        if (loader && !loader.classList.contains('hidden')) {
            loader.classList.add('hidden');
            document.body.classList.remove('loading-active');
            lenis.start();
            setTimeout(() => {
                loader.style.display = 'none';
            }, 600);
        }
    }

    const loaderTimer = setTimeout(dismissLoader, 4500);
    const skipBtn = document.getElementById('skipLoaderBtn');
    if (skipBtn) {
        skipBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            clearTimeout(loaderTimer);
            dismissLoader();
        });
    }

    // Navbar Scroll Effect
    const navbar = document.querySelector('.navbar');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });

    // Mobile Menu Toggle
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const navLinks = document.querySelector('.nav-links');
    if (mobileMenuBtn && navLinks) {
        mobileMenuBtn.addEventListener('click', () => {
            navLinks.classList.toggle('active');
            const icon = mobileMenuBtn.querySelector('i');
            if (icon) {
                if (navLinks.classList.contains('active')) {
                    icon.className = 'ph ph-x';
                } else {
                    icon.className = 'ph ph-list';
                }
            }
        });

        // Close mobile nav when clicking a link
        navLinks.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('active');
                const icon = mobileMenuBtn.querySelector('i');
                if (icon) icon.className = 'ph ph-list';
            });
        });
    }

    // Toast Notification Utility
    const toast = document.getElementById('toastNotification');
    const toastMessage = document.getElementById('toastMessage');
    function showToast(message) {
        if (!toast) return;
        if (toastMessage) toastMessage.textContent = message;
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3500);
    }

    // Modal Handlers
    const matrixModal = document.getElementById('matrixModal');
    const brochureModal = document.getElementById('brochureModal');
    const closeMatrixModal = document.getElementById('closeMatrixModal');
    const closeBrochureModal = document.getElementById('closeBrochureModal');
    const previewBrochureBtn = document.getElementById('previewBrochureBtn');
    const downloadBrochureBtn = document.getElementById('downloadBrochureBtn');

    function openModal(modal) {
        if (modal) modal.classList.add('active');
    }

    function closeModal(modal) {
        if (modal) modal.classList.remove('active');
    }

    // Matrix View Trigger
    document.querySelectorAll('.view-matrix-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            openModal(matrixModal);
        });
    });

    // Brochure View Trigger
    document.querySelectorAll('.open-brochure-modal').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            openModal(brochureModal);
        });
    });

    // Modal Close Buttons
    if (closeMatrixModal) closeMatrixModal.addEventListener('click', () => closeModal(matrixModal));
    if (closeBrochureModal) closeBrochureModal.addEventListener('click', () => closeModal(brochureModal));
    if (previewBrochureBtn) previewBrochureBtn.addEventListener('click', () => closeModal(brochureModal));

    // Close on overlay click
    [matrixModal, brochureModal].forEach(modal => {
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    closeModal(modal);
                }
            });
        }
    });

    // Close on Escape key press
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            [matrixModal, brochureModal].forEach(modal => {
                if (modal && modal.classList.contains('active')) {
                    closeModal(modal);
                }
            });
        }
    });

    // Modal action button scroll to registration
    document.querySelectorAll('.modal-action-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            closeModal(matrixModal);
        });
    });

    // Live Matrix Search & Filtering
    const matrixSearchInput = document.getElementById('matrixSearchInput');
    if (matrixSearchInput) {
        matrixSearchInput.addEventListener('input', function () {
            const query = this.value.toLowerCase().trim();
            const rows = document.querySelectorAll('.matrix-table tbody tr');
            rows.forEach(row => {
                const text = row.textContent.toLowerCase();
                row.style.display = text.includes(query) ? '' : 'none';
            });
        });
    }

    // Dynamic Delegate Fee Calculation
    const feeAmountDisplay = document.getElementById('feeAmountDisplay');
    const chkAccommodation = document.getElementById('chkAccommodation');
    const chkGalaDinner = document.getElementById('chkGalaDinner');

    function updateFeeEstimate() {
        if (!feeAmountDisplay) return;
        const track = delTypeSelect?.value || 'individual';
        let baseFee = 1500;
        if (track === 'school') baseFee = 2800;
        else if (track === 'eb') baseFee = 1200;
        else if (track === 'rapporteur') baseFee = 1000;

        let total = baseFee;
        if (chkAccommodation?.checked) total += 1800;
        if (chkGalaDinner?.checked) total += 500;

        feeAmountDisplay.textContent = `₹${total.toLocaleString('en-IN')}`;
    }

    // Brochure Download Handler with Generated Handbook File
    if (downloadBrochureBtn) {
        downloadBrochureBtn.addEventListener('click', () => {
            const handbook = `# SAARTHI MODEL UNITED NATIONS 2026
Theme: "Diplomacy, Dialogue, and Dharma"

## Committees & Agendas
1. UNGA: Addressing Global Sovereign Debt & Economic Stability
2. WHO: Post-Pandemic Healthcare Infrastructure in the Global South
3. AIPPM: Electoral Reform, Federal Autonomy & State Delimitation
4. UNCSW: Women in STEM & Protection in Conflict Zones
5. UNHRC: Right to Privacy in the Age of Mass Digital Surveillance
6. Historic Crisis (Mahabharata): Moral Statecraft & Strategic Diplomacy
7. NATO: Article 5 Deterrence & Baltic Regional Defense

## Delegate Preparation
- Position Papers: Due 7 days prior to conference opening
- Formal Attire: Western Business Formal / Traditional Diplomatic
- Rules of Procedure: Modified UNA-USA Format

Contact: secretariat@saarthimun.org
Official Website: SAARTHI 2026 Portal
`;
            const blob = new Blob([handbook], { type: 'text/markdown;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'SAARTHI_2026_Delegate_Handbook.md';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showToast("SAARTHI 2026 Delegate Handbook downloaded successfully!");
            closeModal(brochureModal);
        });
    }

    // Form Track Selection Shortcuts
    const delTypeSelect = document.getElementById('delType');
    const preferredCommitteeSelect = document.getElementById('preferredCommittee');

    delTypeSelect?.addEventListener('change', updateFeeEstimate);
    chkAccommodation?.addEventListener('change', updateFeeEstimate);
    chkGalaDinner?.addEventListener('change', updateFeeEstimate);

    document.querySelectorAll('.select-form-track').forEach(btn => {
        btn.addEventListener('click', function () {
            const track = this.getAttribute('data-type');
            if (delTypeSelect && track) {
                delTypeSelect.value = track;
                updateFeeEstimate();
            }
        });
    });

    // Committee "Apply Now" buttons
    document.querySelectorAll('.apply-del-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            const comm = this.getAttribute('data-comm');
            if (delTypeSelect) {
                delTypeSelect.value = 'individual';
                updateFeeEstimate();
            }
            if (preferredCommitteeSelect && comm) {
                preferredCommitteeSelect.value = comm;
            }
        });
    });

    // Registration Form Submit Handler
    const registrationForm = document.getElementById('mainRegistrationForm');
    if (registrationForm) {
        registrationForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const fullName = document.getElementById('fullName')?.value || 'Delegate';
            showToast(`Thank you, ${fullName}! Your application has been recorded. Check your email for next steps.`);
            registrationForm.reset();
        });
    }

    // Intersection Observer for scroll animations (fade-up)
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.1
    };

    const observer = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // Add fade-up class to elements and observe them
    const elementsToAnimate = document.querySelectorAll('.card, .section-header, .conference-banner, .profile-card, .registration-container, .about-quote-box');
    elementsToAnimate.forEach(el => {
        el.classList.add('fade-up');
        observer.observe(el);
    });

    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            const target = document.querySelector(targetId);
            if (target) {
                lenis.scrollTo(target);
            }
        });
    });
});
