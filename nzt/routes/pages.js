const express = require('express');

function createPagesRouter(content) {
  const router = express.Router();
  const LAYOUT = 'layout';

  function renderNotFound(res, message = 'That page did not make this edition.') {
    return res.status(404).render('not-found', {
      layout: LAYOUT,
      pageTitle: 'Not Found',
      pageDescription: message,
      message,
    });
  }

  router.get('/', (req, res) => {
    const issue = content.hydrateIssue(content.issues[0]);
    if (!issue) {
      return res.status(503).render('not-found', {
        layout: LAYOUT,
        pageTitle: 'No Edition Available',
        pageDescription: 'The New Zork Times does not have a published edition yet.',
        message: 'No edition has been published yet.',
      });
    }
    res.render('index', {
      layout: LAYOUT,
      pageTitle: 'Latest Edition',
      pageDescription: issue.description || 'The latest edition of the New Zork Times.',
      issue,
    });
  });

  router.get('/archive', (req, res) => {
    res.render('archive', {
      layout: LAYOUT,
      pageTitle: 'Archive',
      pageDescription: 'Past editions of the New Zork Times.',
      issues: content.issues,
    });
  });

  router.get('/issue/:slug', (req, res) => {
    const issue = content.hydrateIssue(content.getIssue(req.params.slug));
    if (!issue) return renderNotFound(res, 'That edition could not be found in the archive.');
    res.render('issue', {
      layout: LAYOUT,
      pageTitle: issue.label || issue.displayDate || 'New Zork Times',
      pageDescription: issue.description || `New Zork Times edition for ${issue.displayDate}.`,
      issue,
    });
  });

  router.get('/article/:slug', (req, res) => {
    const article = content.getArticle(req.params.slug);
    if (!article) return renderNotFound(res, 'That story could not be found.');
    res.render('article', {
      layout: LAYOUT,
      pageTitle: article.headline,
      pageDescription: article.dek || article.excerpt || article.headline,
      article,
    });
  });

  router.use((req, res) => renderNotFound(res));
  return router;
}

module.exports = { createPagesRouter };
