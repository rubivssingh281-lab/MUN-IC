/**
 * Modal Base Class
 * Handles accessibility, focus restoration, outside click, ESC key, and transition lifecycle
 */
export class Modal {
    /**
     * @param {HTMLElement|string} element
     */
    constructor(element) {
        this.modal = typeof element === 'string' ? document.querySelector(element) : element;
        this.closeBtn = this.modal ? this.modal.querySelector('.modal-close-btn') : null;
        this.isOpen = false;
        this.lastFocused = null;

        this.init();
    }

    init() {
        if (!this.modal) return;
        this.modal.setAttribute('role', 'dialog');
        this.modal.setAttribute('aria-modal', 'true');

        if (this.closeBtn) {
            this.closeBtn.addEventListener('click', () => this.close());
        }

        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.close();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isOpen) {
                this.close();
            }
        });
    }

    open() {
        if (!this.modal) return;
        this.lastFocused = document.activeElement;
        this.modal.hidden = false;
        requestAnimationFrame(() => {
            this.modal.classList.add('active');
        });
        this.isOpen = true;
        document.body.classList.add('modal-open');
        if (this.closeBtn) this.closeBtn.focus();
    }

    close() {
        if (!this.modal) return;
        this.modal.classList.remove('active');
        this.isOpen = false;
        document.body.classList.remove('modal-open');
        setTimeout(() => {
            if (!this.isOpen && this.modal) {
                this.modal.hidden = true;
            }
        }, 250);
        if (this.lastFocused && typeof this.lastFocused.focus === 'function') {
            this.lastFocused.focus();
        }
    }

    toggle() {
        if (this.isOpen) {
            this.close();
        } else {
            this.open();
        }
    }
}
