import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';

let server, url;
test.beforeAll(async () => {
    const html = await readFile('previews/graver-v0.7.31.html');
    server = createServer((_, response) => response.writeHead(200, {'Content-Type':'text/html; charset=utf-8'}).end(html));
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    url = 'http://127.0.0.1:' + server.address().port;
});
test.afterAll(() => { server?.close(); });

async function select(page, name) {
    await page.locator('#show-' + name).click();
    await expect.poll(() => page.locator('#' + name + '-page').evaluate(el =>
        Math.abs(el.getBoundingClientRect().left - document.querySelector('#page-viewport').getBoundingClientRect().left) < 2)).toBe(true);
}
async function fit(page, parent, selector) {
    const fits = await page.locator(parent).evaluate((panel, selector) => {
        const bounds = panel.getBoundingClientRect();
        return [...panel.querySelectorAll(selector)].filter(el => el.getClientRects().length).flatMap(el => {
            const rect = el.getBoundingClientRect();
            return rect.top >= bounds.top - 2 && rect.bottom <= bounds.bottom + 2 ? [] : [{tag:el.id||el.className,top:rect.top,bottom:rect.bottom,limit:bounds.bottom}];
        });
    },selector);
    expect(fits).toEqual([]);
}
for (const [width, height] of [[320,480],[390,844],[597,876]]) {
    test('layout fisso ' + width + '×' + height, async ({page},info) => {
        await page.setViewportSize({width,height});
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(url);
        await expect(page.locator('[data-upgrade=power]')).toBeVisible();
        await select(page,'bonus');
        await select(page,'mine');
        const original = await page.locator('#c').boundingBox();
        const nav = await page.locator('#page-nav').boundingBox();
        expect(nav.y + nav.height).toBeLessThanOrEqual(height + 1);
        expect(original.height).toBeGreaterThan(height * (width <= 320 ? .29 : .40));
        expect(await page.locator('#page-nav button').count()).toBe(5);
        const navFits=await page.locator('#page-nav').evaluate(nav=>[...nav.querySelectorAll('button')].every(button=>{
            const rect=button.getBoundingClientRect();
            const range=document.createRange();
            range.selectNodeContents(button);
            return [...range.getClientRects()].every(text=>text.left>=rect.left-1&&text.right<=rect.right+1&&text.top>=rect.top-1&&text.bottom<=rect.bottom+1);
        }));
        expect(navFits).toBe(true);
        const firstCard=await page.locator('[data-upgrade=power]').boundingBox();
        const lastCard=await page.locator('[data-upgrade=luck]').boundingBox();
        expect(lastCard.width).toBeGreaterThan(firstCard.width*2);
        expect(Math.abs(firstCard.height-lastCard.height)).toBeLessThanOrEqual(1);
        expect(await page.locator('#foot #buy').count()).toBe(1);
        await page.locator('#buy').click();
        await expect(page.locator('#buy')).toContainText('×10');
        await page.evaluate(() => {
            singleton.gold = 711000;
            singleton.levels = { power:5,speed:6,size:6,value:5,luck:0 };
        });
        await select(page,'bonus');
        await select(page,'mine');
        await expect(page.locator('#vein')).toContainText('rame');
        await page.screenshot({path:info.outputPath('miniera-rame-'+width+'x'+height+'.png')});
        for (const [level, name] of [[12,'rame'],[32,'ferro'],[180,'solare'],[188,'eterea']]) {
            await page.evaluate(level => {
                singleton.levels = {power:level,speed:0,size:0,value:0,luck:0};
                singleton.specialization = 'rare';
                if (level === 32) singleton.forkUntil = singleton.time + 60;
            }, level);
            await select(page,'bonus');
            await select(page,'mine');
            expect(errors).toEqual([]);
            await expect(page.locator('#vein')).toContainText(name);
            const box = await page.locator('#c').boundingBox();
            const hud = await page.locator('#mine-hud').boundingBox();
            const events = await page.locator('#mine-events').boundingBox();
            expect(events.y + events.height).toBeLessThanOrEqual(box.y + 1);
            expect(hud.y + hud.height).toBeLessThanOrEqual(box.y + box.height + 1);
            await fit(page,'#mine-page','#mine-events,#next,#abilities,#c,#mine-hud,#ups button,#foot button');
            expect(Math.abs(original.y - box.y)).toBeLessThan(1);
            expect(Math.abs(original.height - box.height)).toBeLessThan(1);
            if (level === 32) {
                await expect(page.locator('#fork')).toBeVisible();
                await fit(page,'#mine-page','#fork,#fork-quick,#fork-geode,#rock-queue');
                await page.screenshot({path:info.outputPath('ferro.png')});
            }
        }
        for(const [name, selector] of [
            ['shop','#shop-items li,#shop-items button,.section-link'],
            ['bonus','.bonus-status,.intro'],
            ['permanent','#permanent-items li,#permanent-items button,.section-link'],
            ['league','#contracts li,#contracts button']
        ]) {
            await select(page,name);
            await expect(page.locator('#show-'+name)).toHaveAttribute('aria-current','page');
            await fit(page,'#'+name+'-page',selector);
            await page.locator('#'+name+'-page').evaluate(el => {el.scrollTop=500});
            expect(await page.locator('#'+name+'-page').evaluate(el=>el.scrollTop)).toBe(0);
            await page.screenshot({path:info.outputPath(name+'.png')});
        }
        await select(page,'mine');
        await expect(page.locator('#mine-context')).toContainText('Cercatore di rarità');
        expect(await page.locator('#mine-context').evaluate(el=>el.scrollHeight<=el.clientHeight+1)).toBe(true);
        const rect=await page.locator('#c').boundingBox();
        await page.mouse.move(rect.x+rect.width*.65,rect.y+rect.height*.5);
        await page.mouse.down();
        await page.mouse.move(rect.x+rect.width*.24,rect.y+rect.height*.5,{steps:10});
        await page.mouse.up();
        await expect(page.locator('#show-permanent')).toHaveAttribute('aria-current','page');
        await select(page,'mine');
        await page.locator('#mine-details').click();
        await expect(page.locator('#mine-info')).toBeVisible();
        await expect(page.locator('#specialization')).toContainText('rarità');
        await page.locator('#mine-info-close').click();
        await page.locator('#gbtn').click();
        await expect(page.locator('#glist li')).toHaveCount(3);
        await page.locator('#goals-next').click();
        await expect(page.locator('#goals-page-label')).toContainText('2 /');
        await fit(page,'#gdlg .card','#glist li,#goals-pager,.btns');
        await page.locator('#museum-open').click();
        await expect(page.locator('#museum-list li:visible')).toHaveCount(4);
        await page.locator('#museum-next').click();
        await expect(page.locator('#museum-page-label')).toContainText('2 /');
        await fit(page,'#museum','#museum-list li,#museum-pager,footer');
        expect(errors).toEqual([]);
    });
}
