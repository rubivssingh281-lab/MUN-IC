/**
 * ProfileCard Component Class (Leadership Profiles)
 * Renders executive board and founder profiles safely without innerHTML
 */
import { escapeHtml, sanitizeLocalHref } from '../../core/security/SecurityGuard.js';

export class ProfileCard {
    /**
     * @param {Object} data - Profile member data
     */
    constructor(data) {
        this.data = data;
    }

    /**
     * Build a DOM element safely using textContent and validated image paths.
     * @returns {HTMLElement}
     */
    renderElement() {
        const card = document.createElement('div');
        card.className = this.data.badge ? 'profile-card highlighted-profile' : 'profile-card';

        if (this.data.badge) {
            const badge = document.createElement('div');
            badge.className = 'profile-badge';
            badge.textContent = String(this.data.badge);
            card.appendChild(badge);
        }

        const imgWrapper = document.createElement('div');
        imgWrapper.className = 'profile-img';

        const img = document.createElement('img');
        img.src = sanitizeLocalHref(this.data.image, '../../assets/profile.jpg');
        img.alt = String(this.data.name ?? 'Secretariat Profile');
        img.loading = 'lazy';
        img.decoding = 'async';
        img.width = 145;
        img.height = 145;
        imgWrapper.appendChild(img);

        const title = document.createElement('h4');
        title.className = 'text-gold';
        title.textContent = String(this.data.title ?? '');

        const role = document.createElement('p');
        role.className = 'profile-role';
        role.textContent = String(this.data.name ?? '');

        const bio = document.createElement('p');
        bio.className = 'profile-bio';
        bio.textContent = String(this.data.bio ?? '');

        card.append(imgWrapper, title, role, bio);
        return card;
    }

    render() {
        const highlightClass = this.data.badge ? 'highlighted-profile' : '';
        const badgeHtml = this.data.badge
            ? `<div class="profile-badge">${escapeHtml(this.data.badge)}</div>`
            : '';
        const safeImg = escapeHtml(sanitizeLocalHref(this.data.image, '../../assets/profile.jpg'));

        return `
            <div class="profile-card ${highlightClass}">
                ${badgeHtml}
                <div class="profile-img">
                    <img src="${safeImg}" alt="${escapeHtml(this.data.name)}" loading="lazy" decoding="async" width="145" height="145">
                </div>
                <h4 class="text-gold">${escapeHtml(this.data.title)}</h4>
                <p class="profile-role">${escapeHtml(this.data.name)}</p>
                <p class="profile-bio">${escapeHtml(this.data.bio)}</p>
            </div>
        `;
    }
}
