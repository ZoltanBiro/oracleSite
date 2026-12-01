const path = require('node:path');
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const helmet = require('helmet');

const mainRoutes = require('./routes/main');
const labsRoutes = require('./routes/labs');
const createNztApp = require('./nzt');
const { requestLogger } = require('./middleware/logging');
const { notFound, handleError } = require('./middleware/errors');

function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Keep NZT outside the parent middleware pipeline: no changes to its internals.
  app.use('/nzt', createNztApp({
    returnLink: { href: '/labs', label: '← Labs', footerLabel: 'Back to Labs' },
  }));

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));
  app.use(expressLayouts);
  app.set('layout', 'layouts/main-layout');

  // Parent pages load Google Fonts; exclude NZT from the parent's policy.
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
      },
    },
  }));
  app.use(requestLogger);

  app.use('/assets/main', express.static(path.join(__dirname, 'public/main')));
  app.use('/assets/labs', express.static(path.join(__dirname, 'public/labs')));

  app.get('/healthz', (req, res) => {
    res.set('Cache-Control', 'no-store').json({ status: 'ok' });
  });

  app.use('/', mainRoutes);
  app.use('/labs', labsRoutes);
  app.use(notFound);
  app.use(handleError);
  return app;
}

module.exports = createApp;
