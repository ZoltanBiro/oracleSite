// Offline checks; HTTP functionality is verified with `npm run smoke` after install.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');

test('parent does not retain old NZT application copies', () => {
  for (const rel of ['routes/nzt.js', 'data/nzt', 'views/nzt', 'views/layouts/nzt-layout.ejs']) {
    assert.equal(fs.existsSync(path.join(root, rel)), false, rel);
  }
});

test('NZT module is available under its independent directory', () => {
  for (const rel of ['nzt/index.js', 'nzt/data', 'nzt/views', 'nzt/public']) {
    assert.equal(fs.existsSync(path.join(root, rel)), true, rel);
  }
});

test('PM2 uses server entry point', () => {
  assert.match(fs.readFileSync(path.join(root, 'ecosystem.config.js'), 'utf8'), /script:\s*'\.\/server\.js'/);
});

test('parent dependency manifest targets modern Express and Node', () => {
  const pkg = require('../package.json');
  assert.match(pkg.dependencies.express, /5\./);
  assert.match(pkg.engines.node, /26/);
  assert.equal(pkg.scripts.start, 'node server.js');
});
