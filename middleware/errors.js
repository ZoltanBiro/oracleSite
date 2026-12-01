const LAYOUT = 'layouts/main-layout';

function notFound(req, res) {
  if (res.headersSent) return;
  res.status(404).render('main/404', {
    layout: LAYOUT,
    pageTitle: 'Page Not Found',
    pageDescription: 'The requested page could not be found.',
  });
}

function handleError(err, req, res, next) {
  // Express requires delegation if the response has already started.
  if (res.headersSent) return next(err);
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 500 ? err.status : 500;
  req.log?.error({ err, status }, 'Parent request failed');
  res.status(status).render('main/error', {
    layout: LAYOUT,
    pageTitle: status === 500 ? 'Server Error' : 'Request Error',
    pageDescription: 'We could not complete that request.',
    status,
  });
}

module.exports = { notFound, handleError };
