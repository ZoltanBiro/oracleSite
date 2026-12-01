const express = require('express');
const router = express.Router();

// The parent owns the Labs landing page. Each application mounts independently
// in app.js and keeps its own data, templates, and dependencies.
router.get('/', (req, res) => {
  res.render('labs/index', {
    layout: 'layouts/labs-layout',
    page: 'labs',
    pageTitle: 'Labs',
    apps: [],
  });
});

module.exports = router;
