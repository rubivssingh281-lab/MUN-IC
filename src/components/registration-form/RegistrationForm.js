/**
 * RegistrationForm Component Class
 * Manages form tracks, committee auto-selection, strict validation, rate-limiting, and CSPRNG reference codes
 */
import { events } from '../../core/state/EventBus.js';
import {
    ALLOWED_COMMITTEES,
    ALLOWED_TRACKS,
    createSubmissionLimiter,
    generateSecureReferenceId,
    pickAllowed,
    validateRegistrationPayload
} from '../../core/security/SecurityGuard.js';

export class RegistrationForm {
    /**
     * @param {HTMLElement|string} element
     */
    constructor(element = '#mainRegistrationForm') {
        this.form = typeof element === 'string' ? document.querySelector(element) : element;
        this.delTypeSelect = this.form ? this.form.querySelector('#delType') : null;
        this.preferredCommitteeSelect = this.form ? this.form.querySelector('#preferredCommittee') : null;
        this.checkCooldown = createSubmissionLimiter(4000);

        this.init();
    }

    init() {
        if (!this.form) return;

        this.form.addEventListener('submit', (e) => this.handleSubmit(e));

        events.on('track:selected', ({ track }) => {
            const safeTrack = pickAllowed(track, ALLOWED_TRACKS);
            if (this.delTypeSelect && safeTrack) {
                this.delTypeSelect.value = safeTrack;
            }
        });

        events.on('committee:apply', ({ committee }) => {
            const safeCommittee = pickAllowed(committee, ALLOWED_COMMITTEES);
            if (this.delTypeSelect) this.delTypeSelect.value = 'individual';
            if (this.preferredCommitteeSelect && safeCommittee) {
                this.preferredCommitteeSelect.value = safeCommittee;
            }
        });
    }

    handleSubmit(e) {
        e.preventDefault();

        const cooldown = this.checkCooldown();
        if (!cooldown.allowed) {
            events.emit('toast:show', `Please wait ${cooldown.retryAfterSec}s before resubmitting.`);
            return;
        }

        const validation = validateRegistrationPayload({
            fullName: this.form.querySelector('#fullName')?.value,
            email: this.form.querySelector('#email')?.value,
            phone: this.form.querySelector('#phone')?.value,
            institution: this.form.querySelector('#institution')?.value,
            track: this.delTypeSelect?.value,
            committee: this.preferredCommitteeSelect?.value
        });

        if (!validation.ok) {
            events.emit('toast:show', validation.error);
            return;
        }

        const refCode = generateSecureReferenceId();
        events.emit(
            'toast:show',
            `Thank you, ${validation.data.fullName}! Provisional reference ${refCode} recorded.`
        );
        this.form.reset();
    }
}
