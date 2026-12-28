// Vercel Serverless Entrypoint untuk Backend Express CogniJob.
// Bundle dihasilkan oleh `npm run build:be` -> `be-cognijob/dist/index.cjs`.
const server = require("../be-cognijob/dist/index.cjs");

module.exports = server.default || server;
