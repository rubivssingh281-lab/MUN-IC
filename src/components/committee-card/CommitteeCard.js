/**
 * CommitteeCard Component Class
 * Generates safe DOM elements (zero innerHTML) and binds action listeners
 */
import { events } from '../../core/state/EventBus.js';
import {
    ALLOWED_COMMITTEES,
    escapeHtml,
    pickAllowed,
    sanitizeToken
} from '../../core/security/SecurityGuard.js';

export class CommitteeCard {
    /**
     * @param {Object} data - Committee item data
     */
    constructor(data) {
        this.data = data;
    }

    /**
     * Build a DOM node safely using textContent and attribute allowlisting.
     * @returns {HTMLElement}
     */
    renderElement() {
        const safeId = pickAllowed(this.data.id, ALLOWED_COMMITTEES, 'UNGA');
        const safeIcon = sanitizeToken(this.data.icon, 'ph-shield-check');

        const card = document.createElement('div');
        card.className = 'card committee-card';
        card.setAttribute('data-committee-id', safeId);

        if (this.data.badge && this.data.badge.text) {
            const badge = document.createElement('span');
            const badgeType = sanitizeToken(this.data.badge.type, 'special');
            badge.className = `committee-badge ${badgeType}`;
            badge.textContent = String(this.data.badge.text);
            card.appendChild(badge);
        }

        const iconBox = document.createElement('div');
        iconBox.className = 'committee-icon';
        const icon = document.createElement('i');
        icon.className = `ph ${safeIcon} text-gold`;
        icon.setAttribute('aria-hidden', 'true');
        iconBox.appendChild(icon);

        const title = document.createElement('h4');
        title.className = 'text-gold';
        title.textContent = String(this.data.name ?? safeId);

        const fullName = document.createElement('p');
        fullName.className = 'committee-fullname';
        fullName.textContent = `(${String(this.data.fullName ?? '')})`;

        const desc = document.createElement('p');
        desc.className = 'committee-desc';
        desc.textContent = String(this.data.description ?? '');

        const actions = document.createElement('div');
        actions.className = 'card-actions';

        const matrixBtn = document.createElement('button');
        matrixBtn.type = 'button';
        matrixBtn.className = 'btn btn-primary btn-sm view-matrix-btn';
        matrixBtn.setAttribute('data-committee', safeId);
        matrixBtn.textContent = 'View Matrix';

        const applyLink = document.createElement('a');
        applyLink.href = '#registration';
        applyLink.className = 'btn btn-outline btn-sm apply-del-btn';
        applyLink.setAttribute('data-comm', safeId);
        applyLink.textContent = 'Apply Now';

        actions.append(matrixBtn, applyLink);
        card.append(iconBox, title, fullName, desc, actions);
        return card;
    }

    render() {
        const safeId = escapeHtml(pickAllowed(this.data.id, ALLOWED_COMMITTEES, 'UNGA'));
        const safeIcon = escapeHtml(sanitizeToken(this.data.icon, 'ph-shield-check'));
        const badgeHtml = this.data.badge
            ? `<span class="committee-badge ${escapeHtml(sanitizeToken(this.data.badge.type, 'special'))}">${escapeHtml(this.data.badge.text)}</span>`
            : '';

        return `
            <div class="card committee-card" data-committee-id="${safeId}">
                ${badgeHtml}
                <div class="committee-icon">
                    <i class="ph ${safeIcon} text-gold" aria-hidden="true"></i>
                </div>
                <h4 class="text-gold">${escapeHtml(this.data.name)}</h4>
                <p class="committee-fullname">(${escapeHtml(this.data.fullName)})</p>
                <p class="committee-desc">${escapeHtml(this.data.description)}</p>
                <div class="card-actions">
                    <button type="button" class="btn btn-primary btn-sm view-matrix-btn" data-committee="${safeId}">View Matrix</button>
                    <a href="#registration" class="btn btn-outline btn-sm apply-del-btn" data-comm="${safeId}">Apply Now</a>
                </div>
            </div>
        `;
    }

    /**
     * Attach global delegate listeners to committee card actions
     */
    static bindEvents(container = document) {
        container.querySelectorAll('.view-matrix-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const committee = pickAllowed(btn.getAttribute('data-committee'), ALLOWED_COMMITTEES, 'all');
                events.emit('modal:open', { modalId: 'matrixModal', committee });
            });
        });

        container.querySelectorAll('.apply-del-btn').forEach(btn => {
            btn.addEventListener('click', function () {
                const comm = pickAllowed(this.getAttribute('data-comm'), ALLOWED_COMMITTEES);
                if (comm) {
                    events.emit('committee:apply', { committee: comm });
                }
            });
        });
    }
}
