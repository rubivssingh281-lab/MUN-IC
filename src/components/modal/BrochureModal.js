/**
 * BrochureModal Component Class
 * Subclass of Modal for conference prospectus & handbook download action
 */
import { Modal } from './Modal.js';
import { events } from '../../core/state/EventBus.js';

const HANDBOOK_TEXT = `# SAARTHI MODEL UNITED NATIONS 2026
Theme: "Diplomacy, Dialogue, and Dharma"

## Committees & Agendas
1. UNGA: Addressing Global Sovereign Debt & Economic Stability
2. WHO: Post-Pandemic Healthcare Infrastructure in the Global South
3. AIPPM: Electoral Reform, Federal Autonomy & State Delimitation
4. UNCSW: Women in STEM & Protection in Conflict Zones
5. UNHRC: Right to Privacy in the Age of Mass Digital Surveillance
6. Historic Crisis (Mahabharata): Moral Statecraft & Strategic Diplomacy in Hastinapur
7. NATO: Article 5 Deterrence & Baltic Regional Defense

Contact: secretariat@saarthimun.org
`;

export class BrochureModal extends Modal {
    constructor(element = '#brochureModal') {
        super(element);
        this.downloadBtn = this.modal ? this.modal.querySelector('#downloadBrochureBtn') : null;
        this.previewBtn = this.modal ? this.modal.querySelector('#previewBrochureBtn') : null;

        if (this.downloadBtn) {
            this.downloadBtn.addEventListener('click', () => {
                const blob = new Blob([HANDBOOK_TEXT], { type: 'text/markdown;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.rel = 'noopener noreferrer';
                link.download = 'SAARTHI_2026_Delegate_Handbook.md';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                setTimeout(() => URL.revokeObjectURL(url), 1000);

                events.emit('toast:show', 'SAARTHI 2026 Delegate Handbook downloaded.');
                this.close();
            });
        }

        if (this.previewBtn) {
            this.previewBtn.addEventListener('click', () => {
                this.close();
            });
        }

        events.on('modal:open', (data) => {
            if (data.modalId === 'brochureModal') {
                this.open();
            }
        });
    }
}
