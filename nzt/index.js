const express = require('express');
const path = require('node:path');
const expressLayouts = require('express-ejs-layouts');
const { createContentStore } = require('./lib/content');
const { createPagesRouter } = require('./routes/pages');
const { createNztPath } = require('./lib/paths');

/**
 * Self-contained Express sub-application.
 * Mount at any prefix (`/nzt`, `/newspaper`, or `/` standalone).
 * `returnLink` is optional host-site navigation; no parent dependency.
 */
function createNztApp({ returnLink = null, content = createContentStore() } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));
  app.set('layout', 'layout');
  app.use(expressLayouts);

  app.use((req, res, next) => {
    res.locals.nztPath = createNztPath(req.baseUrl);
    res.locals.returnLink = returnLink;
    next();
  });

  app.use('/assets', express.static(path.join(__dirname, 'public')));
  app.use(createPagesRouter(content));
  return app;
}

module.exports = createNztApp;
