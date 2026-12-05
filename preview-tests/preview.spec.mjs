import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';

let server;
let url;
test.beforeAll(async () => {
    const html = await readFile('previews/graver-v0.7.26.html');
    server = createServer((request, response) => {
        if (request.url === '/') response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html);
        else response.writeHead(404).end();
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    url = 'http://127.0.0.1:' + server.address().port;
});
test.afterAll(async () => { server?.close(); });

test('WebKit: cinque schermate a 320 e 390 px, icone, font e texture', async ({ page }, testInfo) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const width of [320, 390]) {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(url);
        await expect(page.locator('[data-upgrade=power]')).toBeVisible();
        await expect.poll(() => page.locator('#rock-texture').evaluate(el => el.naturalWidth)).toBe(384);
        await page.evaluate(() => document.fonts.ready);
        for (const id of ['mine', 'shop', 'bonus', 'permanent', 'league']) {
            await page.locator('#show-' + id).click();
            await expect(page.locator('#show-' + id)).toHaveAttribute('aria-current', 'page');
            const panel = page.locator('#' + id + '-page');
            await expect(panel).not.toHaveAttribute('inert');
            await expect.poll(() => panel.evaluate(el => Math.abs(el.getBoundingClientRect().left) < 3)).toBe(true);
            expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 2)).toBe(true);
            await page.screenshot({path:testInfo.outputPath(width + '-' + id + '.png')});
        }
    }
    expect(errors).toEqual([]);
});

test('WebKit: riscatto del contratto persistente dopo una riapertura', async ({page}) => {
    await page.goto(url);
    await expect(page.locator('[data-upgrade=power]')).toBeVisible();
    await page.evaluate(() => {
        const saved = defaultSave();
        saved.stats.taps = 120;
        saved.stats.maxCombo = 2;
        localStorage.setItem(SAVE_KEY, JSON.stringify(saved));
    });
    await page.reload();
    await page.locator('#show-league').click();
    const reward = page.getByRole('button', {name:'Riscuoti 60 oro'});
    await expect(reward).toBeEnabled();
    await reward.click();
    await expect(page.locator('#contract-message')).toContainText('60 oro');
    await page.reload();
    await page.locator('#show-league').click();
    await expect(page.getByRole('button', {name:'Riscosso'})).toBeDisabled();
});
