const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const createNztApp = require('../index');

async function withServer(app, run) {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try { await run(base); } finally { await new Promise((resolve) => server.close(resolve)); }
}

const cases = [
  ['/', 200, 'New Zork Times'],
  ['/archive', 200, 'Inaugural Edition'],
  ['/issue/2026-08-28', 200, 'New Zork Times Begins Publication'],
  ['/article/welcome-to-new-zork', 200, 'New Zork Times Begins Publication'],
  ['/article/missing', 404, 'That story could not be found.'],
  ['/issue/missing', 404, 'That edition could not be found'],
  ['/not-a-route', 404, 'Page not found'],
  ['/assets/css/style.css', 200, '.nzt-site'],
  ['/assets/images/nzt-cover.webp', 200, null],
  ['/assets/images/nzt-preview.webp', 200, null],
];

for (const prefix of ['', '/nzt', '/another-paper']) {
  test(`NZT HTTP routes and asset links at mount path "${prefix || '/'}"`, async () => {
    const host = express();
    host.use(prefix || '/', createNztApp());
    await withServer(host, async (base) => {
      for (const [route, status, expected] of cases) {
        const response = await fetch(`${base}${prefix}${route}`);
        assert.equal(response.status, status, `${prefix}${route}`);
        const body = await response.text();
        if (expected) assert.ok(body.includes(expected), `${prefix}${route} missing ${expected}`);
        if (route === '/') {
          assert.ok(body.includes(`href="${prefix}/assets/css/style.css"`));
          assert.ok(body.includes(`href="${prefix}/article/welcome-to-new-zork"`));
          assert.ok(body.includes(`href="${prefix}/archive"`));
          assert.ok(!body.includes('href="/labs"'), 'standalone app must not depend on Labs');
        }
      }
    });
  });
}

test('host can opt into a link back to Labs', async () => {
  const parent = express();
  parent.use('/nzt', createNztApp({ returnLink: { href: '/labs', label: '← Labs' } }));
  await withServer(parent, async (base) => {
    const body = await (await fetch(`${base}/nzt/`)).text();
    assert.ok(body.includes('href="/labs"'));
  });
});
