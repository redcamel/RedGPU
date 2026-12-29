import {expect, test} from '../fixtures/webgpuTest';

test.describe('Phase 12 3D Spatial Sound', () => {
    test('official example examples/3d/sound/spatialSound/ renders cleanly with 0 console/WebGPU errors', async ({page}) => {
        const errors: string[] = [];
        page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
        page.on('console', (msg) => {
            if (msg.type() === 'error') {
                errors.push(`console.error: ${msg.text()}`);
            }
        });

        await page.goto('/examples/3d/sound/spatialSound/index.html');
        await page.waitForSelector('canvas', {timeout: 15000});
        await page.waitForTimeout(1500);

        expect(errors).toEqual([]);
    });

    test('official example examples/3d/sound/forestSound/ renders cleanly with 0 console/WebGPU errors', async ({page}) => {
        const errors: string[] = [];
        page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
        page.on('console', (msg) => {
            if (msg.type() === 'error') {
                errors.push(`console.error: ${msg.text()}`);
            }
        });

        await page.goto('/examples/3d/sound/forestSound/index.html');
        await page.waitForSelector('canvas', {timeout: 15000});
        await page.waitForTimeout(1500);

        expect(errors).toEqual([]);
    });
});
