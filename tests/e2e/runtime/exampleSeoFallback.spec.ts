import {expect, test} from '@playwright/test';

test.describe('Phase 7 — exampleHelper SEO Bot Fallback', () => {
    test('removes #seo-static-content and renders canvas for normal browser UA', async ({page}) => {
        const pageErrors: string[] = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        await page.goto('/examples/2d/helloWorld2D/');
        await page.waitForSelector('canvas', {timeout: 10000});
        await page.waitForFunction(() => !document.getElementById('seo-static-content'), {timeout: 10000});

        const seoExists = await page.evaluate(() => Boolean(document.getElementById('seo-static-content')));
        expect(seoExists).toBe(false);
        expect(pageErrors).toEqual([]);
    });

    test('immediately reveals and preserves #seo-static-content with zIndex 9999 for Googlebot UA', async ({browser}) => {
        const context = await browser.newContext({
            userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
        });
        const page = await context.newPage();
        const pageErrors: string[] = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        await page.goto('/examples/2d/helloWorld2D/');
        await page.waitForFunction(() => {
            const el = document.getElementById('seo-static-content');
            return Boolean(el && el.style.opacity === '1' && el.style.zIndex === '9999');
        }, {timeout: 10000});

        const state = await page.evaluate(() => {
            const el = document.getElementById('seo-static-content');
            return el ? {
                opacity: el.style.opacity,
                zIndex: el.style.zIndex,
                pointerEvents: el.style.pointerEvents
            } : null;
        });

        expect(state).toEqual({opacity: '1', zIndex: '9999', pointerEvents: 'auto'});
        expect(pageErrors).toEqual([]);
        await context.close();
    });
});
