import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
    '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const dist = new URL('../dist/', import.meta.url);
const server = createServer(async (request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (!/^\/GRAVER\/[\w./-]*$/.test(path) || path.includes('..')) {
        response.writeHead(404).end();
        return;
    }
    const asset = path.slice('/GRAVER/'.length) || 'index.html';
    try {
        const bytes = await readFile(new URL(asset, dist));
        response.writeHead(200, { 'Content-Type': mime[extname(asset)] ?? 'application/octet-stream' });
        response.end(bytes);
    } catch {
        response.writeHead(404).end();
    }
});

const driverPort = 9515;
const driverURL = 'http://127.0.0.1:' + driverPort;
async function command(path, body, method = body === undefined ? 'GET' : 'POST') {
    const response = await fetch(driverURL + path, {
        method, signal: AbortSignal.timeout(15000),
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok || data.value?.error) throw new Error(data.value?.message ?? 'WebDriver ' + response.status);
    return data.value;
}

async function until(description, condition, timeout = 12000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
        if (await condition()) return;
        await delay(120);
    }
    throw new Error('Verifica Chrome scaduta: ' + description);
}

server.listen(0, '127.0.0.1');
await once(server, 'listening');
const address = 'http://127.0.0.1:' + server.address().port + '/GRAVER/';
const driver = spawn('chromedriver', ['--port=' + driverPort], { stdio: 'inherit' });
let spawnError;
driver.on('error', error => { spawnError = error; });
let sessionPath;
try {
    await until('avvio ChromeDriver', async () => {
        if (spawnError) throw spawnError;
        try { return (await command('/status')).ready; } catch { return false; }
    });
    const session = await command('/session', {
        capabilities: { alwaysMatch: { browserName: 'chrome', 'goog:chromeOptions': {
            args: ['--headless', '--window-size=412,900', '--no-first-run'],
        } } },
    });
    sessionPath = '/session/' + session.sessionId;
    const run = script => command(sessionPath + '/execute/sync', { script, args: [] });
    const navigate = url => command(sessionPath + '/url', { url });
    const cdp = (cmd, params) => command(sessionPath + '/goog/cdp/execute', { cmd, params });
    await navigate(address);
    await until('avvio miniera e caricamento icona', () => run(
        "return Boolean(document.querySelector('[data-upgrade=power]') && document.querySelector('.game-title img').naturalWidth)"
    ));
    await until('primo acquisto disponibile', () => run(
        "return !document.querySelector('[data-upgrade=power]').disabled"
    ), 25000);
    await run("document.querySelector('[data-upgrade=power]').click()");
    assert.equal(await run("return JSON.parse(localStorage.getItem('graver-audio-test-save-v1')).levels.power"), 1);
    await run("document.querySelector('#gbtn').click(); document.querySelector('#museum-open').click()");
    assert.equal(await run("return document.querySelector('#museum').open"), true);
    assert.ok(await run("return document.querySelectorAll('#museum-list .discovered').length > 0"));
    await run("document.querySelector('#museum-close').click()");
    await until('installazione service worker', () => command(sessionPath + '/execute/async', {
        script: "navigator.serviceWorker.getRegistration().then(r => arguments[0](Boolean(r?.active)), () => arguments[0](false))",
        args: [],
    }));
    await navigate(address + '?controlled=1');
    await until('controllo del service worker', () => run(
        'return Boolean(navigator.serviceWorker.controller && document.querySelector("[data-upgrade=power]"))'
    ));
    await cdp('Network.enable', {});
    await cdp('Network.emulateNetworkConditions', {
        offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0,
    });
    await navigate(address + '?offline=1');
    await until('riapertura reale senza rete', () => run(
        'return Boolean(location.search === "?offline=1" && document.querySelector("[data-upgrade=power]"))'
    ));
    assert.equal(await run("return JSON.parse(localStorage.getItem('graver-audio-test-save-v1')).levels.power"), 1);
    console.log('Chrome: avvio, icona, acquisto persistente, museo e riapertura offline verificati.');
} finally {
    if (sessionPath) await command(sessionPath, undefined, 'DELETE').catch(() => {});
    driver.kill();
    server.close();
}
