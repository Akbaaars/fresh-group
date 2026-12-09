export const WELCOME_SEEN_KEY = 'fresh_welcome_seen';

export type TourStepId = 'header' | 'loyalty' | 'promo';

export function hasSeenWelcomeGuide(): boolean {
  try {
    return window.localStorage.getItem(WELCOME_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markWelcomeGuideSeen(): void {
  try {
    window.localStorage.setItem(WELCOME_SEEN_KEY, '1');
  } catch {
    // Abaikan apabila penyimpanan lokal dibatasi peramban
  }
}
