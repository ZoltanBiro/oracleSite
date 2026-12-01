require('dotenv').config();

const createApp = require('./app');
const { logger } = require('./middleware/logging');

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}
const app = createApp();
const server = app.listen(port, host, () => {
  logger.info({ host, port }, 'Parent website listening');
});

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, 'Shutting down HTTP server');
  server.close((err) => {
    if (err) logger.error({ err }, 'Shutdown failed');
    process.exitCode = err ? 1 : 0;
  });
  // Avoid hanging forever on stale connections; no unref'd open sockets assumed.
  server.closeIdleConnections?.();
  const forceExit = setTimeout(() => {
    logger.error('Graceful shutdown timed out');
    process.exit(1);
  }, 10000);
  forceExit.unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
