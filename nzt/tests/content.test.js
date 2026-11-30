const test = require('node:test');
const assert = require('node:assert/strict');
const { createContentStore } = require('../lib/content');

const store = createContentStore();

test('inaugural issue and article collection load', () => {
  assert.equal(store.issues.length, 1);
  assert.equal(store.articles.length, 5);
  assert.equal(store.issues[0].slug, '2026-08-28');
});

test('issue references resolve to real articles', () => {
  const issue = store.hydrateIssue(store.getIssue('2026-08-28'));
  assert.ok(issue.lead);
  assert.equal(issue.lead.slug, 'welcome-to-new-zork');
  assert.equal(issue.secondary.length, 2);
  assert.equal(issue.sections.flatMap((section) => section.stories).length, 2);
});

test('lookup returns undefined for nonexistent slugs', () => {
  assert.equal(store.getArticle('missing'), undefined);
  assert.equal(store.getIssue('missing'), undefined);
  assert.equal(store.hydrateIssue(undefined), null);
});
