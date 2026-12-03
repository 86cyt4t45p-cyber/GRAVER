import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const scope = 'https://example.test/GRAVER/';

test('La PWA include tutte le risorse e riapre offline dalla root', async () => {
    const script = await readFile(new URL('sw.js', root), 'utf8');
    const page = await readFile(new URL('index.html', root), 'utf8');
    const manifest = JSON.parse(await readFile(new URL('manifest.webmanifest', root), 'utf8'));
    const handlers = new Map();
    const cache = new Map();
    const fakeCache = {
        async addAll(requests) {
            for (const request of requests) {
                assert.ok(request.url.startsWith(scope));
                const name = request.url.slice(scope.length);
                cache.set(request.url, await readFile(new URL(name, root)));
            }
        },
        async match(key) { return cache.get(key); },
    };
    vm.runInNewContext(script, {
        URL, Request,
        self: {
            registration: { scope },
            location: new URL(scope),
            addEventListener(type, handler) { handlers.set(type, handler); },
        },
        caches: { async open() { return fakeCache; } },
        async fetch() { throw new Error('Offline'); },
    });

    let pending;
    handlers.get('install')({ waitUntil(task) { pending = task; } });
    await pending;
    const pageAssets = [...page.matchAll(/(?:src|href)="(\.\/(?:assets\/[^"]+|manifest\.webmanifest))"/g)]
        .map(match => match[1]);
    for (const name of [...pageAssets, ...manifest.icons.map(icon => icon.src)]) {
        assert.ok(cache.has(new URL(name, scope).href), 'Asset assente dalla cache: ' + name);
    }
    handlers.get('fetch')({
        request: { url: scope + '?source=home', mode: 'navigate', method: 'GET' },
        respondWith(task) { pending = task; },
    });
    assert.equal((await pending).toString(), page);

    handlers.get('fetch')({
        request: { url: 'https://example.test/other/', mode: 'navigate', method: 'GET' },
        respondWith() { assert.fail('Navigazione estranea intercettata'); },
    });
});
