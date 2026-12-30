import {expect, test} from '../fixtures/webgpuTest';

test.describe('Phase 13 HemisphereLight', () => {
    test('official example examples/3d/light/hemisphereLight/ renders cleanly with 0 console/WebGPU errors', async ({page}) => {
        const errors: string[] = [];
        page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
        page.on('console', (msg) => {
            if (msg.type() === 'error') {
                errors.push(`console.error: ${msg.text()}`);
            }
        });

        await page.goto('/examples/3d/light/hemisphereLight/index.html');
        await page.waitForSelector('canvas', {timeout: 15000});
        await page.waitForTimeout(1500);

        expect(errors).toEqual([]);
    });
});
