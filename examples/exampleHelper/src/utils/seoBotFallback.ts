const BOT_PATTERN = /googlebot|bingbot|slurp|duckduckbot|baiduspider|yandexbot|facebookexternalhit|twitterbot|rogerbot|linkedinbot|embedly|quora link preview|showyoubot|outbrain|pinterest\/0\.|developers\.google\.com\/\+\/web\/snippet|www\.google\.com\/webmasters\/tools\/richsnippets|slackbot|vkshare|w3c_validator|redditbot|applebot|whatsapp|flipboard|tumblr|bitlybot|skypeuripreview|nuzzel|line|discordbot|telegrambot|crawler|spider|bot/;

export const isSearchEngineBot = (): boolean => {
    if (typeof navigator === 'undefined') return false;
    return BOT_PATTERN.test(navigator.userAgent.toLowerCase());
};

export const revealStaticSeoContent = (): void => {
    if (typeof document === 'undefined') return;
    const staticSeo = document.getElementById('seo-static-content');
    if (staticSeo) {
        Object.assign(staticSeo.style, {
            opacity: '1',
            pointerEvents: 'auto',
            userSelect: 'auto',
            zIndex: '9999',
            overflowY: 'auto',
            background: '#0d0d10'
        });
    }
};

export const initSeoBotFallback = (): void => {
    if (!isSearchEngineBot()) return;
    if (typeof document === 'undefined') return;
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', revealStaticSeoContent, {once: true});
    } else {
        revealStaticSeoContent();
    }
};
