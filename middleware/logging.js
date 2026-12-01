const pino = require('pino');
const pinoHttp = require('pino-http');

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

// Log status and latency, not headers, cookies, body, or query strings.
const requestLogger = pinoHttp({
  logger,
  autoLogging: {
    ignore: (req) => req.url === '/healthz',
  },
  serializers: {
    req: (req) => ({ method: req.method, path: req.url?.split('?')[0] }),
    res: (res) => ({ statusCode: res.statusCode }),
    err: pino.stdSerializers.err,
  },
});

module.exports = { logger, requestLogger };
