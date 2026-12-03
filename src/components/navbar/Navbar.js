/**
 * Navbar Component Class
 * Controls navbar behavior, scroll reactivity, and accessible mobile menu
 */
export class Navbar {
    /**
     * @param {HTMLElement|string} element
     * @param {Object} options
     */
    constructor(element = '.navbar', options = {}) {
        this.navbar = typeof element === 'string' ? document.querySelector(element) : element;
        this.options = {
            scrollThreshold: 50,
            ...options
        };

        if (this.navbar) {
            this.mobileMenuBtn = this.navbar.querySelector('.mobile-menu-btn');
            this.navLinks = this.navbar.querySelector('.nav-links');
            this.init();
        }
    }

    init() {
        this.handleScroll();
        window.addEventListener('scroll', () => this.handleScroll(), { passive: true });

        if (this.mobileMenuBtn && this.navLinks) {
            this.mobileMenuBtn.setAttribute('aria-expanded', 'false');
            this.mobileMenuBtn.addEventListener('click', () => this.toggleMobileMenu());

            this.navLinks.querySelectorAll('a').forEach(link => {
                link.addEventListener('click', () => this.closeMobileMenu());
            });
        }
    }

    handleScroll() {
        if (!this.navbar) return;
        if (window.scrollY > this.options.scrollThreshold) {
            this.navbar.classList.add('scrolled');
        } else {
            this.navbar.classList.remove('scrolled');
        }
    }

    toggleMobileMenu() {
        if (!this.navLinks || !this.mobileMenuBtn) return;
        const isOpen = this.navLinks.classList.toggle('active');
        this.mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));

        const icon = this.mobileMenuBtn.querySelector('i');
        if (icon) {
            icon.className = isOpen ? 'ph ph-x' : 'ph ph-list';
        }
    }

    closeMobileMenu() {
        if (!this.navLinks || !this.mobileMenuBtn) return;
        this.navLinks.classList.remove('active');
        this.mobileMenuBtn.setAttribute('aria-expanded', 'false');
        const icon = this.mobileMenuBtn.querySelector('i');
        if (icon) icon.className = 'ph ph-list';
    }
}
