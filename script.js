document.addEventListener("DOMContentLoaded", () => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // -------------------------------------------------------------------------
    // Smooth Scrolling (Lenis with native fallback if CDN unavailable)
    // -------------------------------------------------------------------------
    let lenis = null;
    if (typeof Lenis !== "undefined" && !prefersReducedMotion) {
        lenis = new Lenis({
            duration: 1.05,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smooth: true,
        });

        const raf = (time) => {
            lenis.raf(time);
            requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
    }

    function scrollToTarget(selector) {
        const target = document.querySelector(selector);
        if (!target) return;
        if (lenis) {
            lenis.scrollTo(target, { offset: -72 });
        } else {
            const top = target.getBoundingClientRect().top + window.scrollY - 72;
            window.scrollTo({ top, behavior: prefersReducedMotion ? "auto" : "smooth" });
        }
    }

    // Anchor Smooth Navigation
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener("click", (e) => {
            const href = anchor.getAttribute("href");
            if (!href || href === "#") return;
            const target = document.querySelector(href);
            if (target) {
                e.preventDefault();
                scrollToTarget(href);
            }
        });
    });

    // -------------------------------------------------------------------------
    // Navbar Scroll State & Mobile Navigation Drawer
    // -------------------------------------------------------------------------
    const navbar = document.getElementById("topNavbar");
    const mobileMenuBtn = document.getElementById("mobileMenuBtn");
    const navLinks = document.getElementById("primaryNav");

    const syncNavbarScroll = () => {
        if (!navbar) return;
        navbar.classList.toggle("scrolled", window.scrollY > 36);
    };
    window.addEventListener("scroll", syncNavbarScroll, { passive: true });
    syncNavbarScroll();

    if (mobileMenuBtn && navLinks) {
        const setMobileMenu = (isOpen) => {
            navLinks.classList.toggle("active", isOpen);
            mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
            const icon = mobileMenuBtn.querySelector("i");
            if (icon) {
                icon.className = isOpen ? "ph ph-x" : "ph ph-list";
            }
        };

        mobileMenuBtn.addEventListener("click", () => {
            setMobileMenu(!navLinks.classList.contains("active"));
        });

        navLinks.querySelectorAll("a").forEach((link) => {
            link.addEventListener("click", () => setMobileMenu(false));
        });
    }

    // -------------------------------------------------------------------------
    // Toast Notification Utility
    // -------------------------------------------------------------------------
    const toast = document.getElementById("toastNotification");
    const toastMessage = document.getElementById("toastMessage");
    let toastTimer = null;

    function showToast(message) {
        if (!toast) return;
        if (toastMessage) toastMessage.textContent = message;
        toast.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.classList.remove("show");
        }, 3800);
    }

    // -------------------------------------------------------------------------
    // Accessible Modal Manager
    // -------------------------------------------------------------------------
    const matrixModal = document.getElementById("matrixModal");
    const brochureModal = document.getElementById("brochureModal");
    const ropModal = document.getElementById("ropModal");
    const filmModal = document.getElementById("filmModal");
    const curtainRaiserVideo = document.getElementById("curtainRaiserVideo");

    const allModals = [matrixModal, brochureModal, ropModal, filmModal].filter(Boolean);
    let lastFocusedElement = null;

    function openModal(modal) {
        if (!modal) return;
        lastFocusedElement = document.activeElement;
        modal.hidden = false;
        requestAnimationFrame(() => {
            modal.classList.add("active");
        });
        document.body.classList.add("modal-open");
        if (lenis) lenis.stop();
        const closeBtn = modal.querySelector(".modal-close-btn");
        if (closeBtn) closeBtn.focus();
    }

    function closeModal(modal) {
        if (!modal || modal.hidden) return;
        modal.classList.remove("active");
        if (modal === filmModal && curtainRaiserVideo) {
            curtainRaiserVideo.pause();
        }
        setTimeout(() => {
            if (!modal.classList.contains("active")) {
                modal.hidden = true;
            }
        }, 250);
        document.body.classList.remove("modal-open");
        if (lenis) lenis.start();
        if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
            lastFocusedElement.focus();
        }
    }

    document.getElementById("closeMatrixModal")?.addEventListener("click", () => closeModal(matrixModal));
    document.getElementById("closeBrochureModal")?.addEventListener("click", () => closeModal(brochureModal));
    document.getElementById("closeRopModal")?.addEventListener("click", () => closeModal(ropModal));
    document.getElementById("closeFilmModal")?.addEventListener("click", () => closeModal(filmModal));

    allModals.forEach((modal) => {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) closeModal(modal);
        });
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            allModals.forEach((modal) => {
                if (modal.classList.contains("active")) closeModal(modal);
            });
        }
    });

    document.querySelectorAll(".open-brochure-modal").forEach((btn) => {
        btn.addEventListener("click", () => openModal(brochureModal));
    });

    document.querySelectorAll(".open-rop-modal").forEach((btn) => {
        btn.addEventListener("click", () => openModal(ropModal));
    });

    document.querySelectorAll(".open-film-modal").forEach((btn) => {
        btn.addEventListener("click", () => openModal(filmModal));
    });

    // -------------------------------------------------------------------------
    // Committee Card Filtering (On-Page)
    // -------------------------------------------------------------------------
    const filterPills = document.querySelectorAll(".filter-pill");
    const committeesGrid = document.getElementById("committeesGrid");
    const committeeCards = document.querySelectorAll(".committee-card");

    filterPills.forEach((pill) => {
        pill.addEventListener("click", () => {
            const category = pill.getAttribute("data-filter") || "all";
            if (committeesGrid) {
                committeesGrid.classList.toggle("is-filtered", category !== "all");
            }

            filterPills.forEach((p) => {
                const active = p === pill;
                p.classList.toggle("active", active);
                p.setAttribute("aria-selected", String(active));
            });

            committeeCards.forEach((card) => {
                const categories = (card.getAttribute("data-category") || "").split(" ");
                const matches = category === "all" || categories.includes(category);
                card.hidden = !matches;
            });
        });
    });

    // -------------------------------------------------------------------------
    // Country & Portfolio Matrix Filtering + Direct Portfolio Pre-fill
    // -------------------------------------------------------------------------
    const matrixSearchInput = document.getElementById("matrixSearchInput");
    const matrixTabs = document.querySelectorAll(".matrix-tab");
    const matrixRows = document.querySelectorAll("#matrixTableBody tr");
    const matrixBriefBanner = document.getElementById("matrixBriefBanner");
    const matrixEmptyState = document.getElementById("matrixEmptyState");

    let activeMatrixCommittee = "all";

    function applyMatrixFilters() {
        const query = (matrixSearchInput?.value || "").toLowerCase().trim();
        let visibleCount = 0;

        matrixRows.forEach((row) => {
            const rowComm = row.getAttribute("data-comm") || "";
            const matchesComm = activeMatrixCommittee === "all" || rowComm === activeMatrixCommittee;
            const matchesQuery = !query || row.textContent.toLowerCase().includes(query);
            const show = matchesComm && matchesQuery;
            row.style.display = show ? "" : "none";
            if (show) visibleCount++;
        });

        if (matrixEmptyState) {
            matrixEmptyState.hidden = visibleCount > 0;
        }

        if (matrixBriefBanner) {
            if (activeMatrixCommittee !== "all") {
                const targetRow = Array.from(matrixRows).find(
                    (r) => r.getAttribute("data-comm") === activeMatrixCommittee
                );
                if (targetRow) {
                    const agenda = targetRow.getAttribute("data-agenda") || "";
                    const format = targetRow.getAttribute("data-format") || "";
                    matrixBriefBanner.innerHTML =
                        `<strong>${escapeHtml(activeMatrixCommittee)}</strong> · ${escapeHtml(agenda)} <span style="opacity:0.75">(${escapeHtml(format)})</span>`;
                    matrixBriefBanner.hidden = false;
                }
            } else {
                matrixBriefBanner.hidden = true;
            }
        }
    }

    function setMatrixCommittee(comm) {
        activeMatrixCommittee = comm || "all";
        matrixTabs.forEach((tab) => {
            tab.classList.toggle("active", tab.getAttribute("data-comm") === activeMatrixCommittee);
        });
        applyMatrixFilters();
    }

    matrixTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            setMatrixCommittee(tab.getAttribute("data-comm") || "all");
        });
    });

    matrixSearchInput?.addEventListener("input", applyMatrixFilters);

    document.querySelectorAll(".view-matrix-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            e.preventDefault();
            const comm = btn.getAttribute("data-committee") || "all";
            if (matrixSearchInput) matrixSearchInput.value = "";
            setMatrixCommittee(comm);
            openModal(matrixModal);
        });
    });

    // -------------------------------------------------------------------------
    // Rules of Procedure Modal Tabs
    // -------------------------------------------------------------------------
    const ropTabs = document.querySelectorAll(".rop-tab");
    const ropPanels = document.querySelectorAll(".rop-panel");

    ropTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            const target = tab.getAttribute("data-rop");
            ropTabs.forEach((t) => {
                const active = t === tab;
                t.classList.toggle("active", active);
                t.setAttribute("aria-selected", String(active));
            });
            ropPanels.forEach((panel) => {
                const match = panel.id === `rop-${target}`;
                panel.hidden = !match;
                panel.classList.toggle("active", match);
            });
        });
    });

    // -------------------------------------------------------------------------
    // FAQ Accordion
    // -------------------------------------------------------------------------
    document.querySelectorAll(".faq-question").forEach((btn) => {
        btn.addEventListener("click", () => {
            const item = btn.closest(".faq-item");
            const answer = item?.querySelector(".faq-answer");
            if (!item || !answer) return;

            const isExpanded = btn.getAttribute("aria-expanded") === "true";
            btn.setAttribute("aria-expanded", String(!isExpanded));
            item.classList.toggle("open", !isExpanded);
            answer.hidden = isExpanded;
        });
    });

    // -------------------------------------------------------------------------
    // Brochure Download & Print Actions
    // -------------------------------------------------------------------------
    const downloadBrochureBtn = document.getElementById("downloadBrochureBtn");
    if (downloadBrochureBtn) {
        downloadBrochureBtn.addEventListener("click", () => {
            const handbook = `# SAARTHI MODEL UNITED NATIONS 2026
Theme: "Diplomacy, Dialogue, and Dharma"

## Committees & Agendas
1. UNGA: Addressing Global Sovereign Debt & Economic Stability
2. WHO: Post-Pandemic Healthcare Infrastructure in the Global South
3. AIPPM: Electoral Reform, Federal Autonomy & State Delimitation
4. UNCSW: Women in STEM & Protection in Conflict Zones
5. UNHRC: Right to Privacy in the Age of Mass Digital Surveillance
6. Historic Crisis (Mahabharata): Moral Statecraft & Strategic Diplomacy in Hastinapur
7. NATO: Article 5 Deterrence & Baltic Regional Defense

## Participation Tracks & Fee Guide
- Individual Delegate: ₹1,500
- School / Institutional Delegation Base: ₹2,800
- Executive Board (EB): ₹1,200
- International Press (Rapporteur): ₹1,000
- Optional Add-ons: 2-Night Campus Accommodation (+₹1,800), Diplomatic Gala Dinner (+₹500)

## Delegate Preparation
- Position Papers: Due 7 days prior to conference opening
- Formal Attire: Western Business Formal / Traditional Formal Indian Attire
- Rules of Procedure: Modified UNA-USA Format (UN Councils) & Specialized Crisis/AIPPM Rules

Contact: secretariat@saarthimun.org
Official Portal: SAARTHI Model United Nations 2026
`;
            const blob = new Blob([handbook], { type: "text/markdown;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "SAARTHI_2026_Delegate_Handbook.md";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            showToast("SAARTHI 2026 Delegate Handbook downloaded.");
            closeModal(brochureModal);
        });
    }

    document.getElementById("printProspectusBtn")?.addEventListener("click", () => {
        closeModal(brochureModal);
        window.print();
    });

    // -------------------------------------------------------------------------
    // Registration Track Sync, Dynamic Fields, Fee Estimator & Receipt
    // -------------------------------------------------------------------------
    const delTypeSelect = document.getElementById("delType");
    const preferredCommitteeSelect = document.getElementById("preferredCommittee");
    const preferredPortfolioInput = document.getElementById("preferredPortfolio");
    const trackTabs = document.querySelectorAll(".track-tab");

    const portfolioFieldGroup = document.getElementById("portfolioFieldGroup");
    const schoolFields = document.getElementById("schoolFields");
    const ebFields = document.getElementById("ebFields");
    const rapporteurFields = document.getElementById("rapporteurFields");

    const feeAmountDisplay = document.getElementById("feeAmountDisplay");
    const feeTrackLabel = document.getElementById("feeTrackLabel");
    const chkAccommodation = document.getElementById("chkAccommodation");
    const chkGalaDinner = document.getElementById("chkGalaDinner");

    const TRACK_CONFIG = {
        individual: { label: "Individual Delegate", baseFee: 1500 },
        school: { label: "School / Institutional Delegation", baseFee: 2800 },
        eb: { label: "Executive Board (EB)", baseFee: 1200 },
        rapporteur: { label: "International Press (Rapporteur)", baseFee: 1000 },
    };

    function updateFeeEstimate() {
        const track = delTypeSelect?.value || "individual";
        const cfg = TRACK_CONFIG[track] || TRACK_CONFIG.individual;
        let total = cfg.baseFee;
        if (chkAccommodation?.checked) total += 1800;
        if (chkGalaDinner?.checked) total += 500;

        if (feeAmountDisplay) {
            feeAmountDisplay.textContent = `₹${total.toLocaleString("en-IN")}`;
        }
        if (feeTrackLabel) {
            feeTrackLabel.textContent = `Base Track: ${cfg.label} (₹${cfg.baseFee.toLocaleString("en-IN")})`;
        }
    }

    function syncTrackUI(track) {
        const validTrack = TRACK_CONFIG[track] ? track : "individual";
        if (delTypeSelect) delTypeSelect.value = validTrack;

        trackTabs.forEach((tab) => {
            const active = tab.getAttribute("data-track") === validTrack;
            tab.classList.toggle("active", active);
            tab.setAttribute("aria-selected", String(active));
        });

        if (schoolFields) schoolFields.hidden = validTrack !== "school";
        if (ebFields) ebFields.hidden = validTrack !== "eb";
        if (rapporteurFields) rapporteurFields.hidden = validTrack !== "rapporteur";
        if (portfolioFieldGroup) portfolioFieldGroup.hidden = validTrack === "eb" || validTrack === "rapporteur";

        updateFeeEstimate();
    }

    trackTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            syncTrackUI(tab.getAttribute("data-track") || "individual");
        });
    });

    delTypeSelect?.addEventListener("change", (e) => {
        syncTrackUI(e.target.value);
    });

    chkAccommodation?.addEventListener("change", updateFeeEstimate);
    chkGalaDinner?.addEventListener("change", updateFeeEstimate);

    // Pathway shortcuts in Resources
    document.querySelectorAll(".select-form-track").forEach((link) => {
        link.addEventListener("click", () => {
            const track = link.getAttribute("data-type");
            if (track) syncTrackUI(track);
        });
    });

    // Committee "Apply" shortcuts & Matrix modal selections
    function prefillRegistration(comm, portfolio = "") {
        syncTrackUI("individual");
        if (preferredCommitteeSelect && comm) {
            preferredCommitteeSelect.value = comm;
        }
        if (preferredPortfolioInput) {
            preferredPortfolioInput.value = portfolio;
        }
    }

    document.querySelectorAll(".apply-del-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            prefillRegistration(btn.getAttribute("data-comm"));
        });
    });

    document.querySelectorAll(".modal-apply-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            prefillRegistration(btn.getAttribute("data-comm"));
            closeModal(matrixModal);
        });
    });

    document.querySelectorAll(".portfolio-chip").forEach((chip) => {
        chip.addEventListener("click", () => {
            const comm = chip.getAttribute("data-comm");
            const portfolio = chip.getAttribute("data-portfolio") || "";
            prefillRegistration(comm, portfolio);
            closeModal(matrixModal);
            scrollToTarget("#registration");
            showToast(`Pre-selected ${comm} · ${portfolio} in your application.`);
        });
    });

    // Form Submit -> Official Provisional Receipt
    const registrationForm = document.getElementById("mainRegistrationForm");
    const registrationReceipt = document.getElementById("registrationReceipt");
    const receiptDetails = document.getElementById("receiptDetails");
    const trackSelector = document.querySelector(".track-selector");
    let latestSummaryText = "";

    if (registrationForm) {
        registrationForm.addEventListener("submit", (e) => {
            e.preventDefault();

            const fullName = document.getElementById("fullName")?.value.trim() || "Delegate";
            const email = document.getElementById("email")?.value.trim() || "";
            const institution = document.getElementById("institution")?.value.trim() || "";
            const track = delTypeSelect?.value || "individual";
            const committee = preferredCommitteeSelect?.value || "TBD";
            const portfolio = preferredPortfolioInput?.value.trim() || "Open Allocation";
            const totalFee = feeAmountDisplay?.textContent || "₹1,500";
            const refCode = `SMUN-2026-${Math.floor(1000 + Math.random() * 9000)}`;
            const trackLabel = TRACK_CONFIG[track]?.label || "Individual Delegate";

            if (receiptDetails && registrationReceipt) {
                const fields = [
                    ["Reference ID", refCode],
                    ["Applicant Name", fullName],
                    ["Application Track", trackLabel],
                    ["Council Preference", committee],
                    ["Institution", institution],
                    ["Estimated Contribution", totalFee],
                ];
                if (track === "individual" || track === "school") {
                    fields.push(["Portfolio Preference", portfolio]);
                }

                receiptDetails.innerHTML = fields
                    .map(
                        ([label, val]) =>
                            `<div class="receipt-field"><span>${label}</span><strong>${escapeHtml(val)}</strong></div>`
                    )
                    .join("");

                latestSummaryText =
                    `SAARTHI MUN 2026 — Provisional Reference\n` +
                    `Reference: ${refCode}\nName: ${fullName}\nEmail: ${email}\n` +
                    `Track: ${trackLabel}\nCommittee: ${committee}\nInstitution: ${institution}\nEstimated Contribution: ${totalFee}`;

                registrationForm.hidden = true;
                if (trackSelector) trackSelector.hidden = true;
                registrationReceipt.hidden = false;
            }

            showToast(`Provisional reference ${refCode} recorded for ${fullName}.`);
        });
    }

    document.getElementById("copyReceiptBtn")?.addEventListener("click", async () => {
        if (!latestSummaryText) return;
        try {
            await navigator.clipboard.writeText(latestSummaryText);
            showToast("Reference summary copied to clipboard.");
        } catch {
            showToast("Copy unavailable in this browser context.");
        }
    });

    document.getElementById("newApplicationBtn")?.addEventListener("click", () => {
        if (!registrationForm || !registrationReceipt) return;
        registrationForm.reset();
        syncTrackUI("individual");
        registrationReceipt.hidden = true;
        registrationForm.hidden = false;
        if (trackSelector) trackSelector.hidden = false;
    });

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    // -------------------------------------------------------------------------
    // Scroll Reveal Observer
    // -------------------------------------------------------------------------
    const revealEls = document.querySelectorAll(".reveal-on-scroll");
    if (!prefersReducedMotion && "IntersectionObserver" in window) {
        const observer = new IntersectionObserver(
            (entries, obs) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("visible");
                        obs.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.08 }
        );
        revealEls.forEach((el) => observer.observe(el));
    } else {
        revealEls.forEach((el) => el.classList.add("visible"));
    }

    // -------------------------------------------------------------------------
    // Inaugural Session Live Countdown Clock
    // -------------------------------------------------------------------------
    const countdownEl = document.getElementById("sessionCountdown");
    if (countdownEl) {
        const targetDate = new Date("2027-03-20T09:00:00+05:30").getTime();
        function updateCountdown() {
            const now = Date.now();
            const diff = targetDate - now;
            if (diff <= 0) {
                countdownEl.textContent = "Assembly in Session";
                return;
            }
            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
            const minutes = Math.floor((diff / 1000 / 60) % 60);
            const seconds = Math.floor((diff / 1000) % 60);
            countdownEl.textContent = `${days}d ${hours}h ${minutes}m ${seconds}s`;
        }
        updateCountdown();
        setInterval(updateCountdown, 1000);
    }

    // Initial UI sync
    syncTrackUI("individual");
});
