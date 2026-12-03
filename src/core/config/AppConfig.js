/**
 * App Configuration Constants
 * SAARTHI Model United Nations 2026
 */
import { deepFreeze } from '../security/SecurityGuard.js';

export const AppConfig = deepFreeze({
    title: 'SAARTHI Model United Nations 2026',
    theme: 'Diplomacy, Dialogue, and Dharma',
    year: 2026,
    loader: {
        autoDismissDelay: 2800,
        autoDismissDelayMobile: 850,
        fadeOutDuration: 350
    },
    scroller: {
        duration: 1.2,
        smooth: true
    },
    contact: {
        email: 'secretariat@saarthimun.org',
        date: 'To Be Announced',
        venue: 'To Be Announced'
    },
    socialLinks: {
        instagram: '#registration',
        linkedin: '#registration',
        email: 'mailto:secretariat@saarthimun.org'
    }
});
