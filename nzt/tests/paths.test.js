const test = require('node:test');
const assert = require('node:assert/strict');
const { createNztPath } = require('../lib/paths');

test('links work in standalone mode at root', () => {
  const url = createNztPath('');
  assert.equal(url('/'), '/');
  assert.equal(url('/archive'), '/archive');
  assert.equal(url('/assets/css/style.css'), '/assets/css/style.css');
});

test('links follow the parent application mount', () => {
  const url = createNztPath('/nzt');
  assert.equal(url('/'), '/nzt/');
  assert.equal(url('/archive'), '/nzt/archive');
  assert.equal(url('article/welcome-to-new-zork'), '/nzt/article/welcome-to-new-zork');
});

test('links support another deployment prefix', () => {
  const url = createNztPath('/newspaper/');
  assert.equal(url('/assets/css/style.css'), '/newspaper/assets/css/style.css');
});
