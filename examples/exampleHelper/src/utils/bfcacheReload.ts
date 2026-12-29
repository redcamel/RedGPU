let initialized = false;

export const initBfcacheReload = (): void => {
    if (initialized || typeof window === 'undefined') return;
    initialized = true;
    window.addEventListener('pageshow', (event: PageTransitionEvent) => {
        if (event.persisted) {
            window.location.reload();
        }
    });
};
