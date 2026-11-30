// Standalone entry point: `cd nzt && npm start`.
// Hosting within the personal-site only imports index.js; no second server.
const createNztApp = require('./index');
const port = Number(process.env.PORT || 3001);
const host = process.env.HOST || '127.0.0.1';

createNztApp().listen(port, host, () => {
  console.log(`New Zork Times listening at http://${host}:${port}`);
});
