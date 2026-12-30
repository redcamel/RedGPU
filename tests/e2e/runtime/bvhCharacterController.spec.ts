import {expect, test} from '@playwright/test';

test.describe('Phase 15 BVH Character Controller', () => {
    test('official example examples/3d/interaction/bvhCharacterController/ renders cleanly with 0 console/WebGPU errors', async ({page}) => {
        const errors: string[] = [];
        page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
        page.on('console', (msg) => {
            if (msg.type() === 'error') {
                errors.push(`console.error: ${msg.text()}`);
            }
        });

        await page.goto('/examples/3d/interaction/bvhCharacterController/', {waitUntil: 'networkidle'});
        await page.waitForSelector('canvas', {timeout: 15000});
        await page.waitForTimeout(2500);

        const canvasInfo = await page.evaluate(() => {
            const c = document.querySelector('canvas');
            return c ? {width: c.width, height: c.height} : null;
        });

        expect(canvasInfo).not.toBeNull();
        expect(canvasInfo!.width).toBeGreaterThan(0);
        expect(canvasInfo!.height).toBeGreaterThan(0);
        expect(errors).toEqual([]);
    });
});
