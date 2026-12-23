document.addEventListener("DOMContentLoaded", () => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ALLOWED_TRACKS = new Set(["individual", "school", "eb", "rapporteur"]);
    const ALLOWED_COMMITTEES = new Set([
        "UNGA",
        "WHO",
        "AIPPM",
        "UNCSW",
        "UNHRC",
        "MAHABHARATA",
        "NATO",
    ]);
    const ALLOWED_DAIS_ROLES = new Set(["Chairperson", "Vice-Chairperson", "Director"]);
    const ALLOWED_PRESS_ROLES = new Set(["Journalist", "Photojournalist", "Caricaturist"]);

    const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
    const PHONE_RE = /^\+?[0-9\s()-]{7,20}$/;
    const PRIVATE_HOST_RE =
        /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|169\.254\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\]|::1|0\.0\.0\.0)$/i;
    const REF_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

    function generateSecureReferenceId() {
        const cryptoObj = globalThis.crypto;
        if (!cryptoObj || typeof cryptoObj.getRandomValues !== "function") {
            throw new Error("Secure random number generator unavailable.");
        }
        const bytes = new Uint8Array(8);
        cryptoObj.getRandomValues(bytes);
        let token = "";
        for (let i = 0; i < bytes.length; i++) {
            token += REF_ALPHABET[bytes[i] & 31];
        }
        return `SMUN-2026-${token}`;
    }

    function validateHttpsUrl(rawUrl) {
        const value = String(rawUrl || "").trim();
        if (!value) return { valid: true, normalized: "" };
        try {
            const parsed = new URL(value);
            if (parsed.protocol !== "https:") return { valid: false, normalized: "" };
            if (PRIVATE_HOST_RE.test(parsed.hostname) || parsed.hostname.endsWith(".local")) {
                return { valid: false, normalized: "" };
            }
            if (parsed.username || parsed.password) return { valid: false, normalized: "" };
            return { valid: true, normalized: parsed.toString() };
        } catch {
            return { valid: false, normalized: "" };
        }
    }

    // -------------------------------------------------------------------------
    // Smooth Scrolling (Bypass virtual RAF loop on touch, narrow, or save-data)
    // -------------------------------------------------------------------------
    const isCoarseOrMobile =
        window.matchMedia("(pointer: coarse)").matches || window.innerWidth <= 768;
    const isSaveData = Boolean(navigator.connection && navigator.connection.saveData);
    let lenis = null;
    if (typeof Lenis !== "undefined" && !prefersReducedMotion && !isCoarseOrMobile && !isSaveData) {
        lenis = new Lenis({
            duration: 1.05,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smooth: true,
        });

        const raf = (time) => {
            if (!document.hidden && lenis) {
                lenis.raf(time);
            }
            requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
    }

    function scrollToTarget(selector) {
        if (!/^#[a-zA-Z0-9_-]+$/.test(String(selector || ""))) return;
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
            if (!href || href === "#" || !/^#[a-zA-Z0-9_-]+$/.test(href)) return;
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
    const scrollProgressBar = document.getElementById("scrollProgressBar");
    const mandalaStage = document.querySelector(".mandala-stage");
    const mobileMenuBtn = document.getElementById("mobileMenuBtn");
    const navLinks = document.getElementById("primaryNav");

    let scrollRafPending = false;
    const syncNavbarScroll = () => {
        if (navbar) {
            navbar.classList.toggle("scrolled", window.scrollY > 36);
        }
        if (scrollRafPending) return;
        scrollRafPending = true;
        requestAnimationFrame(() => {
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const progress = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
            if (scrollProgressBar) {
                scrollProgressBar.style.setProperty("--scroll-progress", progress.toFixed(4));
            }
            if (mandalaStage && !prefersReducedMotion) {
                const rot = Math.min(28, window.scrollY * 0.035);
                mandalaStage.style.setProperty("--mandala-scroll", `${rot.toFixed(2)}deg`);
            }
            scrollRafPending = false;
        });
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
        if (toastMessage) toastMessage.textContent = String(message || "");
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

    function renderMatrixBriefBanner(comm, agenda, format) {
        if (!matrixBriefBanner) return;
        const strong = document.createElement("strong");
        strong.textContent = comm;
        const midText = document.createTextNode(` · ${agenda} `);
        const formatSpan = document.createElement("span");
        formatSpan.className = "matrix-brief-format";
        formatSpan.textContent = `(${format})`;
        matrixBriefBanner.replaceChildren(strong, midText, formatSpan);
    }

    function applyMatrixFilters() {
        const query = (matrixSearchInput?.value || "").toLowerCase().trim().slice(0, 80);
        let visibleCount = 0;

        matrixRows.forEach((row) => {
            const rowComm = row.getAttribute("data-comm") || "";
            const matchesComm = activeMatrixCommittee === "all" || rowComm === activeMatrixCommittee;
            const matchesQuery = !query || row.textContent.toLowerCase().includes(query);
            const show = matchesComm && matchesQuery;
            row.hidden = !show;
            if (show) visibleCount++;
        });

        if (matrixEmptyState) {
            matrixEmptyState.hidden = visibleCount > 0;
        }

        if (matrixBriefBanner) {
            if (activeMatrixCommittee !== "all" && ALLOWED_COMMITTEES.has(activeMatrixCommittee)) {
                const targetRow = Array.from(matrixRows).find(
                    (r) => r.getAttribute("data-comm") === activeMatrixCommittee
                );
                if (targetRow) {
                    const agenda = targetRow.getAttribute("data-agenda") || "";
                    const format = targetRow.getAttribute("data-format") || "";
                    renderMatrixBriefBanner(activeMatrixCommittee, agenda, format);
                    matrixBriefBanner.hidden = false;
                }
            } else {
                matrixBriefBanner.hidden = true;
            }
        }
    }

    function setMatrixCommittee(comm) {
        activeMatrixCommittee = comm === "all" || ALLOWED_COMMITTEES.has(comm) ? comm : "all";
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
            link.rel = "noopener noreferrer";
            link.download = "SAARTHI_2026_Delegate_Handbook.md";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            showToast("SAARTHI 2026 Delegate Handbook downloaded.");
            closeModal(brochureModal);
        });
    }

    document.getElementById("printProspectusBtn")?.addEventListener("click", () => {
        closeModal(brochureModal);
        window.print();
    });

    // -------------------------------------------------------------------------
    // Registration Track Sync, Strict Validation, Fee Estimator & CSPRNG Receipt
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

    const TRACK_CONFIG = Object.freeze({
        individual: { label: "Individual Delegate", baseFee: 1500 },
        school: { label: "School / Institutional Delegation", baseFee: 2800 },
        eb: { label: "Executive Board (EB)", baseFee: 1200 },
        rapporteur: { label: "International Press (Rapporteur)", baseFee: 1000 },
    });

    const contingentSizeInput = document.getElementById("contingentSize");

    function updateFeeEstimate() {
        const track = delTypeSelect?.value || "individual";
        const cfg = TRACK_CONFIG[track] || TRACK_CONFIG.individual;

        let delegateCount = 1;
        let baseTotal = cfg.baseFee;
        let trackBreakdown = `Base Track: ${cfg.label} (₹${cfg.baseFee.toLocaleString("en-IN")})`;

        if (track === "school") {
            const rawSize = (contingentSizeInput?.value || "").trim();
            const parsedSize = Number(rawSize);
            if (/^\d+$/.test(rawSize) && Number.isInteger(parsedSize) && parsedSize >= 3 && parsedSize <= 100) {
                delegateCount = parsedSize;
                baseTotal = delegateCount * 1350;
                trackBreakdown = `Delegation (${delegateCount} × ₹1,350 group rate)`;
            } else {
                trackBreakdown = `Base Track: ${cfg.label} (₹2,800 min · or ₹1,350/delegate)`;
            }
        }

        let total = baseTotal;
        if (chkAccommodation?.checked) total += 1800 * delegateCount;
        if (chkGalaDinner?.checked) total += 500 * delegateCount;

        if (feeAmountDisplay) {
            feeAmountDisplay.textContent = `₹${total.toLocaleString("en-IN")}`;
        }
        if (feeTrackLabel) {
            feeTrackLabel.textContent = trackBreakdown;
        }
    }

    function setSectionControlsDisabled(container, disabled) {
        if (!container) return;
        container.hidden = disabled;
        container.querySelectorAll("input, select, textarea").forEach((el) => {
            el.disabled = disabled;
        });
    }

    function syncTrackUI(track) {
        const validTrack = ALLOWED_TRACKS.has(track) ? track : "individual";
        if (delTypeSelect) delTypeSelect.value = validTrack;

        trackTabs.forEach((tab) => {
            const active = tab.getAttribute("data-track") === validTrack;
            tab.classList.toggle("active", active);
            tab.setAttribute("aria-selected", String(active));
        });

        setSectionControlsDisabled(schoolFields, validTrack !== "school");
        setSectionControlsDisabled(ebFields, validTrack !== "eb");
        setSectionControlsDisabled(rapporteurFields, validTrack !== "rapporteur");
        setSectionControlsDisabled(portfolioFieldGroup, validTrack === "eb" || validTrack === "rapporteur");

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

    contingentSizeInput?.addEventListener("input", updateFeeEstimate);
    chkAccommodation?.addEventListener("change", updateFeeEstimate);
    chkGalaDinner?.addEventListener("change", updateFeeEstimate);

    document.querySelectorAll(".select-form-track").forEach((link) => {
        link.addEventListener("click", () => {
            const track = link.getAttribute("data-type");
            if (track && ALLOWED_TRACKS.has(track)) syncTrackUI(track);
        });
    });

    function prefillRegistration(comm, portfolio = "") {
        syncTrackUI("individual");
        if (preferredCommitteeSelect && comm && ALLOWED_COMMITTEES.has(comm)) {
            preferredCommitteeSelect.value = comm;
        }
        if (preferredPortfolioInput) {
            preferredPortfolioInput.value = String(portfolio || "").slice(0, 120);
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
            if (!ALLOWED_COMMITTEES.has(comm)) return;
            prefillRegistration(comm, portfolio);
            closeModal(matrixModal);
            scrollToTarget("#registration");
            showToast(`Pre-selected ${comm} · ${portfolio} in your application.`);
        });
    });

    const registrationForm = document.getElementById("mainRegistrationForm");
    const registrationReceipt = document.getElementById("registrationReceipt");
    const receiptDetails = document.getElementById("receiptDetails");
    const trackSelector = document.querySelector(".track-selector");
    let latestSummaryText = "";
    let latestReceiptRecord = null;
    let lastSubmittedAt = 0;

    function validateFormInputs() {
        const fullName = (document.getElementById("fullName")?.value || "").trim();
        const email = (document.getElementById("email")?.value || "").trim();
        const phone = (document.getElementById("phone")?.value || "").trim();
        const institution = (document.getElementById("institution")?.value || "").trim();
        const track = delTypeSelect?.value || "";
        const committee = preferredCommitteeSelect?.value || "";
        const portfolio = (preferredPortfolioInput?.value || "").trim();

        if (fullName.length < 2 || fullName.length > 100) {
            return { ok: false, error: "Please enter a valid full name (2-100 characters)." };
        }
        if (email.length > 150 || !EMAIL_RE.test(email)) {
            return { ok: false, error: "Please provide a valid email address." };
        }
        const digits = phone.replace(/\D/g, "").length;
        if (!PHONE_RE.test(phone) || digits < 7 || digits > 15) {
            return { ok: false, error: "Please enter a valid phone number (7-15 digits)." };
        }
        if (institution.length < 2 || institution.length > 150) {
            return { ok: false, error: "Please enter a valid institution name (2-150 characters)." };
        }
        if (!ALLOWED_TRACKS.has(track)) {
            return { ok: false, error: "Invalid application track selected." };
        }
        if (!ALLOWED_COMMITTEES.has(committee)) {
            return { ok: false, error: "Please choose a valid committee." };
        }
        if (portfolio.length > 120) {
            return { ok: false, error: "Portfolio preference must be under 120 characters." };
        }

        if (track === "school") {
            const advisor = (document.getElementById("advisorName")?.value || "").trim();
            const sizeRaw = (document.getElementById("contingentSize")?.value || "").trim();
            if (advisor.length > 100) {
                return { ok: false, error: "Advisor name must be under 100 characters." };
            }
            if (sizeRaw) {
                const size = Number(sizeRaw);
                if (!/^\d+$/.test(sizeRaw) || !Number.isInteger(size) || size < 3 || size > 100) {
                    return { ok: false, error: "Contingent size must be between 3 and 100." };
                }
            }
        }

        if (track === "eb") {
            const ebRole = document.getElementById("ebRole")?.value || "Chairperson";
            const ebExp = (document.getElementById("ebExperience")?.value || "").trim();
            if (!ALLOWED_DAIS_ROLES.has(ebRole) || ebExp.length > 180) {
                return { ok: false, error: "Please verify your Dais role and experience length." };
            }
        }

        if (track === "rapporteur") {
            const pressRole = document.getElementById("pressRole")?.value || "Journalist";
            const urlResult = validateHttpsUrl(document.getElementById("pressPortfolio")?.value || "");
            if (!ALLOWED_PRESS_ROLES.has(pressRole) || !urlResult.valid) {
                return { ok: false, error: "Portfolio link must be a valid public HTTPS URL." };
            }
        }

        return {
            ok: true,
            data: {
                fullName,
                email,
                institution,
                track,
                committee,
                portfolio: portfolio || "Open Allocation",
            },
        };
    }

    function renderReceiptFields(fields) {
        if (!receiptDetails) return;
        const nodes = fields.map(([label, value]) => {
            const wrapper = document.createElement("div");
            wrapper.className = "receipt-field";
            const span = document.createElement("span");
            span.textContent = label;
            const strong = document.createElement("strong");
            strong.textContent = value;
            wrapper.append(span, strong);
            return wrapper;
        });
        receiptDetails.replaceChildren(...nodes);
    }

    if (registrationForm) {
        registrationForm.addEventListener("submit", (e) => {
            e.preventDefault();

            const now = Date.now();
            if (lastSubmittedAt > 0 && now - lastSubmittedAt < 4000) {
                showToast("Please wait a moment before submitting another application.");
                return;
            }

            const validation = validateFormInputs();
            if (!validation.ok) {
                showToast(validation.error);
                return;
            }

            lastSubmittedAt = now;
            const { fullName, email, institution, track, committee, portfolio } = validation.data;
            const totalFee = feeAmountDisplay?.textContent || "₹1,500";
            const refCode = generateSecureReferenceId();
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

                renderReceiptFields(fields);

                latestSummaryText =
                    `SAARTHI MUN 2026 — Provisional Reference\n` +
                    `Reference: ${refCode}\nName: ${fullName}\nEmail: ${email}\n` +
                    `Track: ${trackLabel}\nCommittee: ${committee}\nInstitution: ${institution}\nEstimated Contribution: ${totalFee}`;

                latestReceiptRecord = { refCode, fullName, trackLabel, committee, institution, totalFee };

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
        latestSummaryText = "";
        latestReceiptRecord = null;
        syncTrackUI("individual");
        registrationReceipt.hidden = true;
        registrationForm.hidden = false;
        if (trackSelector) trackSelector.hidden = false;
    });

    // -------------------------------------------------------------------------
    // Scroll Reveal & Staggered Choreography + Hero Pointer Parallax
    // -------------------------------------------------------------------------
    const staggerGroups = document.querySelectorAll(
        ".leadership-grid, .committees-grid, .timeline-track, .docs-grid, .pathways-grid, .vastra-grid"
    );
    staggerGroups.forEach((group) => {
        Array.from(group.children).forEach((child, idx) => {
            child.classList.add("reveal-on-scroll");
            child.style.setProperty("--stagger-delay", `${Math.min(idx, 5) * 65}ms`);
        });
    });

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

    const heroFrame = document.getElementById("heroArtworkFrame");
    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    if (heroFrame && isFinePointer && !prefersReducedMotion) {
        let rafPending = false;
        let lastX = 0;
        let lastY = 0;

        heroFrame.addEventListener("pointermove", (e) => {
            const rect = heroFrame.getBoundingClientRect();
            lastX = (e.clientX - rect.left) / rect.width - 0.5;
            lastY = (e.clientY - rect.top) / rect.height - 0.5;
            if (rafPending) return;
            rafPending = true;
            requestAnimationFrame(() => {
                heroFrame.style.setProperty("--tilt-x", `${(-lastY * 4.5).toFixed(2)}deg`);
                heroFrame.style.setProperty("--tilt-y", `${(lastX * 4.5).toFixed(2)}deg`);
                heroFrame.style.setProperty("--img-shift-x", `${(-lastX * 8).toFixed(1)}px`);
                heroFrame.style.setProperty("--img-shift-y", `${(-lastY * 8).toFixed(1)}px`);
                heroFrame.style.setProperty("--spot-x", `${((lastX + 0.5) * 100).toFixed(1)}%`);
                heroFrame.style.setProperty("--spot-y", `${((lastY + 0.5) * 100).toFixed(1)}%`);
                rafPending = false;
            });
        });

        heroFrame.addEventListener("pointerleave", () => {
            heroFrame.style.setProperty("--tilt-x", "0deg");
            heroFrame.style.setProperty("--tilt-y", "0deg");
            heroFrame.style.setProperty("--img-shift-x", "0px");
            heroFrame.style.setProperty("--img-shift-y", "0px");
        });
    }

    // -------------------------------------------------------------------------
    // Inaugural Session Live Countdown Clock (Pauses when tab is hidden)
    // -------------------------------------------------------------------------
    const countdownEl = document.getElementById("sessionCountdown");
    if (countdownEl) {
        const targetDate = new Date("2027-03-20T09:00:00+05:30").getTime();
        const updateCountdown = () => {
            if (document.hidden) return;
            const diff = targetDate - Date.now();
            if (diff <= 0) {
                countdownEl.textContent = "Assembly in Session";
                return;
            }
            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
            const minutes = Math.floor((diff / 1000 / 60) % 60);
            const seconds = Math.floor((diff / 1000) % 60);
            countdownEl.textContent = `${days}d ${hours}h ${minutes}m ${seconds}s`;
        };
        updateCountdown();
        setInterval(updateCountdown, 1000);
        document.addEventListener("visibilitychange", () => {
            if (!document.hidden) updateCountdown();
        });
    }

    // -------------------------------------------------------------------------
    // Shahi Patrika Wax Seal Toggle & Karyakram Multi-Day Schedule + ICS Export
    // -------------------------------------------------------------------------
    const patrikaSealBtn = document.getElementById("patrikaSealBtn");
    const patrikaBody = document.getElementById("patrikaBody");
    if (patrikaSealBtn && patrikaBody) {
        patrikaSealBtn.addEventListener("click", () => {
            const isExpanded = patrikaSealBtn.getAttribute("aria-expanded") === "true";
            const nextExpanded = !isExpanded;
            patrikaSealBtn.setAttribute("aria-expanded", String(nextExpanded));
            patrikaBody.hidden = !nextExpanded;
            const label = patrikaSealBtn.querySelector("span");
            if (label) {
                label.textContent = nextExpanded ? "Fold Patrika" : "Unseal Patrika";
            }
        });
    }

    const karyakramTabs = document.querySelectorAll(".karyakram-tab");
    const karyakramPanels = document.querySelectorAll(".karyakram-panel");
    karyakramTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            const targetKey = tab.getAttribute("data-karyakram");
            karyakramTabs.forEach((t) => {
                const active = t === tab;
                t.classList.toggle("active", active);
                t.setAttribute("aria-selected", String(active));
            });
            karyakramPanels.forEach((panel) => {
                panel.hidden = panel.id !== `karyakram-${targetKey}`;
            });
        });
    });

    document.getElementById("downloadIcsBtn")?.addEventListener("click", () => {
        const icsContent = [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//SAARTHI MUN//Assembly Calendar 2026//EN",
            "BEGIN:VEVENT",
            "UID:saarthi-mun-2026-assembly@saarthimun.org",
            "DTSTAMP:20261214T090000Z",
            "DTSTART:20270320T033000Z",
            "DTEND:20270322T123000Z",
            "SUMMARY:SAARTHI Model United Nations — Inaugural Assembly",
            "DESCRIPTION:Diplomacy, Dialogue, and Dharma. Opening Plenary, 7 Councils, Diplomatic Sandhya Gala, and Valedictory Gavel Awards.",
            "LOCATION:To Be Announced",
            "END:VEVENT",
            "END:VCALENDAR",
        ].join("\r\n");

        const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.rel = "noopener noreferrer";
        link.download = "SAARTHI_MUN_Karyakram.ics";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast("Assembly Karyakram saved to your calendar (.ics).");
    });

    // -------------------------------------------------------------------------
    // Digital Amantran Pass (.svg) Generator (Zero innerHTML / Safe SVG DOM)
    // -------------------------------------------------------------------------
    document.getElementById("downloadAmantranBtn")?.addEventListener("click", () => {
        if (!latestReceiptRecord) return;
        const svgNS = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(svgNS, "svg");
        svg.setAttribute("xmlns", svgNS);
        svg.setAttribute("viewBox", "0 0 820 440");
        svg.setAttribute("width", "820");
        svg.setAttribute("height", "440");

        const addSvgEl = (tag, attrs, text) => {
            const el = document.createElementNS(svgNS, tag);
            Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
            if (text !== undefined) el.textContent = String(text);
            svg.appendChild(el);
            return el;
        };

        addSvgEl("rect", { x: 0, y: 0, width: 820, height: 440, rx: 22, fill: "#040914" });
        addSvgEl("rect", { x: 16, y: 16, width: 788, height: 408, rx: 16, fill: "#081223", stroke: "#d4af37", "stroke-width": 1.5 });
        addSvgEl("rect", { x: 26, y: 26, width: 768, height: 388, rx: 12, fill: "none", stroke: "rgba(212,175,55,0.35)", "stroke-width": 1 });

        addSvgEl("text", { x: 410, y: 74, "text-anchor": "middle", fill: "#d4af37", "font-family": "Georgia, serif", "font-size": 14, "letter-spacing": 4 }, "SHUBH NIMANTRAN · PROVISIONAL AMANTRAN PASS");
        addSvgEl("text", { x: 410, y: 118, "text-anchor": "middle", fill: "#f5efe4", "font-family": "Georgia, serif", "font-size": 32, "font-weight": "bold" }, "SAARTHI MODEL UNITED NATIONS");
        addSvgEl("text", { x: 410, y: 146, "text-anchor": "middle", fill: "#b89742", "font-family": "Georgia, serif", "font-style": "italic", "font-size": 18 }, "“Diplomacy, Dialogue, and Dharma”");
        addSvgEl("line", { x1: 120, y1: 170, x2: 700, y2: 170, stroke: "rgba(212,175,55,0.4)", "stroke-width": 1 });

        const rows = [
            ["DELEGATE", latestReceiptRecord.fullName, 222],
            ["TRACK", latestReceiptRecord.trackLabel, 260],
            ["COUNCIL", latestReceiptRecord.committee, 298],
            ["INSTITUTION", latestReceiptRecord.institution, 336],
            ["REFERENCE ID", `${latestReceiptRecord.refCode} · ${latestReceiptRecord.totalFee}`, 374],
        ];
        rows.forEach(([label, val, y]) => {
            addSvgEl("text", { x: 90, y, fill: "#b89742", "font-family": "sans-serif", "font-size": 12, "letter-spacing": 2 }, label);
            addSvgEl("text", { x: 250, y, fill: "#f5efe4", "font-family": "Georgia, serif", "font-size": 18 }, val);
        });

        const xml = new XMLSerializer().serializeToString(svg);
        const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.rel = "noopener noreferrer";
        link.download = `SAARTHI_Amantran_${latestReceiptRecord.refCode}.svg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast("Digital Amantran Pass (.svg) downloaded.");
    });

    // -------------------------------------------------------------------------
    // Sabha Sankalp Wall (Safe Sanitized Guestbook in localStorage)
    // -------------------------------------------------------------------------
    // -------------------------------------------------------------------------
    // Atithi Seva Concierge Tabs & Sabha Sankalp Wall with Motif Emblems
    // -------------------------------------------------------------------------
    const atithiTabs = document.querySelectorAll(".atithi-tab");
    const atithiPanels = document.querySelectorAll(".atithi-panel");
    atithiTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            const targetKey = tab.getAttribute("data-atithi");
            atithiTabs.forEach((t) => {
                const active = t === tab;
                t.classList.toggle("active", active);
                t.setAttribute("aria-selected", String(active));
            });
            atithiPanels.forEach((panel) => {
                panel.hidden = panel.id !== `atithi-${targetKey}`;
            });
        });
    });

    const SANKALP_STORAGE_KEY = "saarthi_2026_sankalp_notes";
    const SANKALP_MOTIF_ICONS = Object.freeze({
        lotus: "ph-flower-lotus",
        diya: "ph-sparkle",
        feather: "ph-feather",
        gavel: "ph-gavel",
        compass: "ph-compass",
    });

    const SEED_SANKALP_NOTES = [
        {
            author: "Ipshita Chaudhary · Founder",
            message: "May every delegate enter these chambers with courage to question and grace to listen.",
            motif: "lotus",
        },
        {
            author: "The Secretariat · Dais",
            message: "Diplomacy begins when dialogue seeks shared dharma rather than mere victory.",
            motif: "gavel",
        },
        {
            author: "Chief Advisor · Advisory Board",
            message: "Wishing first-time and seasoned delegates an unforgettable assembly of ideas.",
            motif: "feather",
        },
    ];

    const sankalpWall = document.getElementById("sankalpWall");
    const sankalpForm = document.getElementById("sankalpForm");
    const motifChips = document.querySelectorAll(".motif-chip");
    let selectedMotif = "lotus";
    let lastSankalpAt = 0;

    motifChips.forEach((chip) => {
        chip.addEventListener("click", () => {
            const key = chip.getAttribute("data-motif") || "lotus";
            if (!Object.prototype.hasOwnProperty.call(SANKALP_MOTIF_ICONS, key)) return;
            selectedMotif = key;
            motifChips.forEach((c) => {
                const active = c === chip;
                c.classList.toggle("active", active);
                c.setAttribute("aria-checked", String(active));
            });
        });
    });

    function loadStoredSankalpNotes() {
        try {
            const raw = window.localStorage.getItem(SANKALP_STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return [];
            return parsed
                .filter((item) => item && typeof item.author === "string" && typeof item.message === "string")
                .slice(0, 3)
                .map((item) => ({
                    author: item.author.trim().slice(0, 60),
                    message: item.message.trim().slice(0, 160),
                    motif: Object.prototype.hasOwnProperty.call(SANKALP_MOTIF_ICONS, item.motif)
                        ? item.motif
                        : "lotus",
                }))
                .filter((item) => item.author.length >= 2 && item.message.length >= 6);
        } catch {
            return [];
        }
    }

    function renderSankalpWall() {
        if (!sankalpWall) return;
        const customNotes = loadStoredSankalpNotes();
        const visibleNotes = [...customNotes, ...SEED_SANKALP_NOTES].slice(0, 3);

        const cards = visibleNotes.map((entry) => {
            const card = document.createElement("article");
            card.className = "sankalp-note";
            const quote = document.createElement("p");
            quote.className = "sankalp-quote";
            quote.textContent = `“${entry.message}”`;

            const meta = document.createElement("div");
            meta.className = "sankalp-note-meta";

            const author = document.createElement("span");
            author.className = "sankalp-author";
            author.textContent = `— ${entry.author}`;

            const emblem = document.createElement("i");
            const iconClass = SANKALP_MOTIF_ICONS[entry.motif] || SANKALP_MOTIF_ICONS.lotus;
            emblem.className = `ph ${iconClass} sankalp-emblem`;
            emblem.setAttribute("aria-hidden", "true");

            meta.append(author, emblem);
            card.append(quote, meta);
            return card;
        });

        sankalpWall.replaceChildren(...cards);
    }

    renderSankalpWall();

    if (sankalpForm) {
        sankalpForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const now = Date.now();
            if (lastSankalpAt > 0 && now - lastSankalpAt < 4000) {
                showToast("Please wait a moment before posting another note.");
                return;
            }
            const author = (document.getElementById("sankalpAuthor")?.value || "").trim();
            const message = (document.getElementById("sankalpMessage")?.value || "").trim();
            if (author.length < 2 || author.length > 60 || message.length < 6 || message.length > 160) {
                showToast("Please enter your name (2-60 chars) and note (6-160 chars).");
                return;
            }

            lastSankalpAt = now;
            const updated = [{ author, message, motif: selectedMotif }, ...loadStoredSankalpNotes()].slice(0, 3);
            try {
                window.localStorage.setItem(SANKALP_STORAGE_KEY, JSON.stringify(updated));
            } catch {
                // Ignore quota/storage errors in private contexts
            }
            renderSankalpWall();
            sankalpForm.reset();
            showToast("Your pledge has been pinned to the Sabha Sankalp wall.");
        });
    }

    // -------------------------------------------------------------------------
    // Deep Prajjwalan Diya Ritual & Web Audio Sabha Raga Ambience
    // -------------------------------------------------------------------------
    const diyaRitualBtn = document.getElementById("diyaRitualBtn");
    const diyaStatusText = document.getElementById("diyaStatusText");
    const patrikaCard = document.getElementById("patrikaCard");
    const petalStage = document.getElementById("petalStage");

    function launchMarigoldPetals() {
        if (!petalStage || prefersReducedMotion) return;
        const petals = Array.from({ length: 12 }, () => {
            const el = document.createElement("span");
            el.className = "petal-mote";
            return el;
        });
        petalStage.replaceChildren(...petals);
        setTimeout(() => {
            petalStage.replaceChildren();
        }, 4400);
    }

    if (diyaRitualBtn) {
        diyaRitualBtn.addEventListener("click", () => {
            const isLit = diyaRitualBtn.classList.toggle("is-lit");
            diyaRitualBtn.setAttribute("aria-pressed", String(isLit));
            if (patrikaCard) patrikaCard.classList.toggle("is-lit", isLit);
            if (diyaStatusText) {
                diyaStatusText.textContent = isLit ? "Deep Prajjwalan Lit" : "Light Assembly Diya";
            }
            if (isLit) {
                launchMarigoldPetals();
                showToast("Shubharambh: Assembly Diya illuminated.");
            }
        });
    }

    const ragaToggleBtn = document.getElementById("ragaToggleBtn");
    const ragaStatusText = document.getElementById("ragaStatusText");
    let ragaAudioCtx = null;
    let ragaMasterGain = null;
    let ragaOscillators = [];
    let isRagaPlaying = false;

    function stopSabhaRaga() {
        if (ragaMasterGain && ragaAudioCtx) {
            ragaMasterGain.gain.setTargetAtTime(0.0001, ragaAudioCtx.currentTime, 0.18);
        }
        setTimeout(() => {
            ragaOscillators.forEach((osc) => {
                try {
                    osc.stop();
                    osc.disconnect();
                } catch {
                    // Ignore already stopped oscillators
                }
            });
            ragaOscillators = [];
        }, 450);
        isRagaPlaying = false;
        if (ragaToggleBtn) {
            ragaToggleBtn.classList.remove("is-playing");
            ragaToggleBtn.setAttribute("aria-pressed", "false");
        }
        if (ragaStatusText) ragaStatusText.textContent = "Sabha Raga · Off";
    }

    function startSabhaRaga() {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) {
            showToast("Web Audio is unavailable in this browser.");
            return;
        }
        if (!ragaAudioCtx) {
            ragaAudioCtx = new AudioCtx();
        }
        if (ragaAudioCtx.state === "suspended") {
            ragaAudioCtx.resume();
        }

        const filter = ragaAudioCtx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 540;

        ragaMasterGain = ragaAudioCtx.createGain();
        ragaMasterGain.gain.setValueAtTime(0.0001, ragaAudioCtx.currentTime);
        ragaMasterGain.gain.setTargetAtTime(0.032, ragaAudioCtx.currentTime, 0.4);

        filter.connect(ragaMasterGain);
        ragaMasterGain.connect(ragaAudioCtx.destination);

        // Serene C#3-G#3-C#4 Tanpura / Bansuri harmonic drone
        const freqs = [138.59, 207.65, 277.18];
        ragaOscillators = freqs.map((hz, idx) => {
            const osc = ragaAudioCtx.createOscillator();
            osc.type = idx === 1 ? "triangle" : "sine";
            osc.frequency.value = hz;
            osc.connect(filter);
            osc.start();
            return osc;
        });

        isRagaPlaying = true;
        if (ragaToggleBtn) {
            ragaToggleBtn.classList.add("is-playing");
            ragaToggleBtn.setAttribute("aria-pressed", "true");
        }
        if (ragaStatusText) ragaStatusText.textContent = "Sabha Raga · Playing";
        showToast("Sabha Raga tanpura ambience playing.");
    }

    if (ragaToggleBtn) {
        ragaToggleBtn.addEventListener("click", () => {
            if (isRagaPlaying) {
                stopSabhaRaga();
            } else {
                startSabhaRaga();
            }
        });
    }

    // -------------------------------------------------------------------------
    // Swagatam Personalization (?guest=...) & Bilingual Bhasha Toggle (EN | HI)
    // -------------------------------------------------------------------------
    function sanitizeGuestLabelClient(raw, maxLen = 40) {
        const cleaned = String(raw || "")
            .replace(/[^a-zA-Z0-9\s.,'&-]/g, "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, maxLen);
        return cleaned.length >= 2 ? cleaned : "";
    }

    const swagatamBanner = document.getElementById("swagatamBanner");
    const swagatamGreeting = document.getElementById("swagatamGreeting");
    const urlParams = new URLSearchParams(window.location.search);
    const guestLabel = sanitizeGuestLabelClient(
        urlParams.get("guest") || urlParams.get("delegation") || ""
    );
    if (guestLabel && swagatamBanner && swagatamGreeting) {
        swagatamGreeting.textContent = `Swagatam, ${guestLabel} · You Are Cordially Invited`;
        swagatamBanner.hidden = false;
    }

    const BHASHA_COPY = Object.freeze({
        en: {
            heroEyebrow: "Inaugural Diplomatic Assembly · 2026",
            heroMotto: "“Diplomacy, Dialogue, and Dharma”",
            toggleLabel: "Bhasha · EN",
            about_kicker: "I · The Chancellery Dispatch",
            about_title: "A Forum Rooted in Purpose",
            leadership_kicker: "II · Governance & Patronage",
            leadership_title: "Conference Leadership",
            committees_kicker: "III · Academic Matrix",
            committees_title: "Seven Dynamic Committees",
            timeline_kicker: "IV · Karyakram & Assembly Calendar",
            timeline_title: "Order of Assembly & Deadlines",
            resources_kicker: "V · Delegate Chancellery",
            resources_title: "Resources & Pathways",
            attire_kicker: "VI · Vastra Shaili & Atithi Seva",
            attire_title: "Diplomatic Attire & Hospitality",
            faq_kicker: "VII · Delegate Desk",
            faq_title: "Frequently Asked Questions",
            reg_kicker: "VIII · Registration Chancellery",
            reg_title: "Join the Assembly",
        },
        hi: {
            heroEyebrow: "प्रथम कूटनीतिक महासभा · २०२६",
            heroMotto: "“राजनय, संवाद एवं धर्म”",
            toggleLabel: "भाषा · हिन्दी",
            about_kicker: "१ · सचिवालय आमंत्रण पत्रिका",
            about_title: "उद्देश्य एवं मर्यादा पर आधारित मंच",
            leadership_kicker: "२ · संरक्षण एवं नेतृत्व",
            leadership_title: "महासभा नेतृत्व",
            committees_kicker: "३ · परिषद संरचना",
            committees_title: "सप्त गतिशील समितियाँ",
            timeline_kicker: "४ · कार्यक्रम एवं तिथि पंचांग",
            timeline_title: "कार्यक्रम क्रम एवं समय-सीमा",
            resources_kicker: "५ · प्रतिनिधि संसाधन केंद्र",
            resources_title: "दस्तावेज़ एवं आवेदन मार्ग",
            attire_kicker: "६ · वस्त्र शैली एवं अतिथि सेवा",
            attire_title: "परिधान एवं आतिथ्य सत्कार",
            faq_kicker: "७ · प्रतिनिधि सहायता डेस्क",
            faq_title: "सामान्य प्रश्न",
            reg_kicker: "८ · पंजीकरण सचिवालय",
            reg_title: "महासभा में सम्मिलित हों",
        },
    });

    const bhashaToggleBtn = document.getElementById("bhashaToggleBtn");
    const bhashaStatusText = document.getElementById("bhashaStatusText");
    const heroEyebrowText = document.getElementById("heroEyebrowText");
    const heroMottoEl = document.getElementById("heroMotto");
    let currentLang = "en";

    function applyBhasha(lang) {
        const dict = BHASHA_COPY[lang] || BHASHA_COPY.en;
        currentLang = lang;
        if (heroEyebrowText) heroEyebrowText.textContent = dict.heroEyebrow;
        if (heroMottoEl) heroMottoEl.textContent = dict.heroMotto;
        if (bhashaStatusText) bhashaStatusText.textContent = dict.toggleLabel;
        if (bhashaToggleBtn) {
            const isHi = lang === "hi";
            bhashaToggleBtn.classList.toggle("is-lit", isHi);
            bhashaToggleBtn.setAttribute("aria-pressed", String(isHi));
        }
        document.querySelectorAll("[data-i18n]").forEach((el) => {
            const key = el.getAttribute("data-i18n");
            if (key && Object.prototype.hasOwnProperty.call(dict, key)) {
                el.textContent = dict[key];
            }
        });
        if (guestLabel && swagatamGreeting) {
            swagatamGreeting.textContent =
                lang === "hi"
                    ? `स्वागतम्, ${guestLabel} · सादर आमंत्रण`
                    : `Swagatam, ${guestLabel} · You Are Cordially Invited`;
        }
    }

    if (bhashaToggleBtn) {
        bhashaToggleBtn.addEventListener("click", () => {
            const nextLang = currentLang === "en" ? "hi" : "en";
            applyBhasha(nextLang);
            showToast(nextLang === "hi" ? "हिन्दी शीर्षक सक्रिय (Devanagari active)" : "English headings restored");
        });
    }

    // =========================================================================
    // 14. Vastra Shaili Look Recommender & Yatra Readiness Checklist
    // =========================================================================
    const VASTRA_LOOKS = Object.freeze({
        sabha: {
            badge: "Recommended: Sabha Formal",
            swatch: "Palette: Obsidian · Ivory · Slate",
            advice: "Tailored navy or charcoal suit, crisp ivory shirt, and understated silk tie for formal UN debate.",
        },
        rajneeti: {
            badge: "Recommended: Bharatiya Rajneeti",
            swatch: "Palette: Antique Gold · Ivory · Peacock Teal",
            advice: "Crisp bandhgala, Nehru jacket, or handloom saree paired with formal footwear for Plenary and AIPPM floors.",
        },
        gala: {
            badge: "Recommended: Sandhya Gala",
            swatch: "Palette: Regal Crimson · Burnished Gold · Navy",
            advice: "Festive Indo-Western silhouettes, silk kurtas, or evening blazers for the Diplomatic Sandhya Cultural Evening.",
        },
    });

    const vastraCouncilSelect = document.getElementById("vastraCouncilSelect");
    const vastraOccasionSelect = document.getElementById("vastraOccasionSelect");
    const vastraBadgeText = document.getElementById("vastraBadgeText");
    const vastraSwatchText = document.getElementById("vastraSwatchText");
    const vastraAdviceText = document.getElementById("vastraAdviceText");
    const vastraCards = document.querySelectorAll(".vastra-card[data-vastra]");

    function updateVastraRecommendation() {
        const council = vastraCouncilSelect ? vastraCouncilSelect.value : "un";
        const occasion = vastraOccasionSelect ? vastraOccasionSelect.value : "day";

        let lookKey = "sabha";
        if (occasion === "gala") {
            lookKey = "gala";
        } else if (occasion === "plenary" || council === "aippm" || council === "crisis") {
            lookKey = "rajneeti";
        }

        const spec = VASTRA_LOOKS[lookKey];
        if (vastraBadgeText) vastraBadgeText.textContent = spec.badge;
        if (vastraSwatchText) vastraSwatchText.textContent = spec.swatch;
        if (vastraAdviceText) vastraAdviceText.textContent = spec.advice;

        vastraCards.forEach((card) => {
            card.classList.toggle("is-recommended", card.getAttribute("data-vastra") === lookKey);
        });
    }

    if (vastraCouncilSelect && vastraOccasionSelect) {
        vastraCouncilSelect.addEventListener("change", updateVastraRecommendation);
        vastraOccasionSelect.addEventListener("change", updateVastraRecommendation);
        updateVastraRecommendation();
    }

    const YATRA_STORAGE_KEY = "saarthi_2026_yatra_checklist";
    const ALLOWED_YATRA_KEYS = Object.freeze(["paper", "attire", "matrix", "travel"]);
    const yatraChecks = Array.from(document.querySelectorAll(".yatra-check[data-yatra-step]"));
    const yatraProgressText = document.getElementById("yatraProgressText");
    const yatraProgressFill = document.getElementById("yatraProgressFill");
    const yatraResetBtn = document.getElementById("yatraResetBtn");

    function loadYatraState() {
        const state = { paper: false, attire: false, matrix: false, travel: false };
        try {
            const raw = window.localStorage.getItem(YATRA_STORAGE_KEY);
            if (!raw) return state;
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === "object") {
                ALLOWED_YATRA_KEYS.forEach((key) => {
                    if (typeof parsed[key] === "boolean") {
                        state[key] = parsed[key];
                    }
                });
            }
        } catch {
            // Storage blocked or malformed; keep default false state
        }
        return state;
    }

    function saveYatraState(state) {
        try {
            window.localStorage.setItem(YATRA_STORAGE_KEY, JSON.stringify(state));
        } catch {
            // Ignore private-browsing storage quota issues
        }
    }

    function renderYatraChecklist(state) {
        let readyCount = 0;
        const total = yatraChecks.length || 4;
        yatraChecks.forEach((input) => {
            const key = input.getAttribute("data-yatra-step");
            const checked = Boolean(key && state[key]);
            input.checked = checked;
            if (checked) readyCount += 1;
            const label = input.closest(".yatra-item");
            if (label) label.classList.toggle("is-checked", checked);
        });
        if (yatraProgressText) {
            yatraProgressText.textContent = `${readyCount} / ${total} Ready`;
        }
        if (yatraProgressFill) {
            const ratio = total > 0 ? (readyCount / total).toFixed(2) : "0";
            yatraProgressFill.style.setProperty("--yatra-progress", ratio);
        }
    }

    if (yatraChecks.length > 0) {
        let yatraState = loadYatraState();
        renderYatraChecklist(yatraState);

        yatraChecks.forEach((input) => {
            input.addEventListener("change", () => {
                const key = input.getAttribute("data-yatra-step");
                if (key && ALLOWED_YATRA_KEYS.includes(key)) {
                    yatraState[key] = input.checked;
                    saveYatraState(yatraState);
                    renderYatraChecklist(yatraState);
                }
            });
        });

        if (yatraResetBtn) {
            yatraResetBtn.addEventListener("click", () => {
                yatraState = { paper: false, attire: false, matrix: false, travel: false };
                saveYatraState(yatraState);
                renderYatraChecklist(yatraState);
                showToast("Yatra checklist reset");
            });
        }
    }

    // Initial UI sync
    syncTrackUI("individual");
});
