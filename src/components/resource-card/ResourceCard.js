/**
 * ResourceCard Component Class
 * Renders resource downloads and specialized application track gateways safely
 */
import { events } from '../../core/state/EventBus.js';
import {
    ALLOWED_TRACKS,
    escapeHtml,
    pickAllowed,
    sanitizeLocalHref,
    sanitizeToken
} from '../../core/security/SecurityGuard.js';

export class ResourceCard {
    /**
     * @param {Object} data - Resource data object
     */
    constructor(data) {
        this.data = data;
    }

    /**
     * Build a DOM element safely without innerHTML.
     * @returns {HTMLElement}
     */
    renderElement() {
        const safeIcon = sanitizeToken(this.data.icon, 'ph-file-text');
        const safeTrack = pickAllowed(this.data.track, ALLOWED_TRACKS, 'individual');

        const card = document.createElement('div');
        card.className = 'card resource-card';

        const header = document.createElement('div');
        header.className = 'resource-card-header';

        const iconBox = document.createElement('div');
        iconBox.className = 'resource-icon';
        const icon = document.createElement('i');
        icon.className = `ph ${safeIcon}`;
        icon.setAttribute('aria-hidden', 'true');
        iconBox.appendChild(icon);

        const badge = document.createElement('span');
        badge.className = 'resource-badge';
        badge.textContent = String(this.data.badge ?? '');
        header.append(iconBox, badge);

        const title = document.createElement('h4');
        title.className = 'text-gold';
        title.textContent = String(this.data.title ?? '');

        const subtitle = document.createElement('p');
        subtitle.className = 'resource-subtitle';
        subtitle.textContent = String(this.data.subtitle ?? '');

        const desc = document.createElement('p');
        desc.className = 'resource-desc';
        desc.textContent = String(this.data.description ?? '');

        let actionEl;
        if (this.data.actionType === 'modal') {
            actionEl = document.createElement('button');
            actionEl.type = 'button';
            if (this.data.actionTarget === 'matrix') {
                actionEl.className = 'btn btn-primary btn-sm view-matrix-btn';
                actionEl.setAttribute('data-committee', 'all');
            } else {
                actionEl.className = 'btn btn-primary btn-sm open-brochure-modal';
            }
            actionEl.textContent = String(this.data.actionText ?? 'Open');
        } else {
            actionEl = document.createElement('a');
            actionEl.href = sanitizeLocalHref(this.data.actionTarget, '#registration');
            actionEl.className = 'btn btn-primary btn-sm select-form-track';
            actionEl.setAttribute('data-type', safeTrack);
            actionEl.textContent = String(this.data.actionText ?? 'Apply');
        }

        card.append(header, title, subtitle, desc, actionEl);
        return card;
    }

    render() {
        const safeIcon = escapeHtml(sanitizeToken(this.data.icon, 'ph-file-text'));
        const safeTrack = escapeHtml(pickAllowed(this.data.track, ALLOWED_TRACKS, 'individual'));
        const safeHref = escapeHtml(sanitizeLocalHref(this.data.actionTarget, '#registration'));
        const actionBtn = this.data.actionType === 'modal'
            ? (this.data.actionTarget === 'matrix'
                ? `<button type="button" class="btn btn-primary btn-sm view-matrix-btn" data-committee="all">${escapeHtml(this.data.actionText)}</button>`
                : `<button type="button" class="btn btn-primary btn-sm open-brochure-modal">${escapeHtml(this.data.actionText)}</button>`)
            : `<a href="${safeHref}" class="btn btn-primary btn-sm select-form-track" data-type="${safeTrack}">${escapeHtml(this.data.actionText)}</a>`;

        return `
            <div class="card resource-card">
                <div class="resource-card-header">
                    <div class="resource-icon">
                        <i class="ph ${safeIcon}" aria-hidden="true"></i>
                    </div>
                    <span class="resource-badge">${escapeHtml(this.data.badge)}</span>
                </div>
                <h4 class="text-gold">${escapeHtml(this.data.title)}</h4>
                <p class="resource-subtitle">${escapeHtml(this.data.subtitle)}</p>
                <p class="resource-desc">${escapeHtml(this.data.description)}</p>
                ${actionBtn}
            </div>
        `;
    }

    /**
     * Bind click events for track selection & modal opening
     */
    static bindEvents(container = document) {
        container.querySelectorAll('.select-form-track').forEach(btn => {
            btn.addEventListener('click', function () {
                const track = pickAllowed(this.getAttribute('data-type'), ALLOWED_TRACKS);
                if (track) {
                    events.emit('track:selected', { track });
                }
            });
        });

        container.querySelectorAll('.open-brochure-modal').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                events.emit('modal:open', { modalId: 'brochureModal' });
            });
        });

        container.querySelectorAll('.view-matrix-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                events.emit('modal:open', { modalId: 'matrixModal', committee: 'all' });
            });
        });
    }
}
