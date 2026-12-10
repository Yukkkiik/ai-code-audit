const https = require('https');

async function proxy(req) {
  return fetch(req.query.url); // PLANT:P11
}

function go(req, res) {
  res.redirect(req.query.next); // PLANT:P12
}

const agent = new https.Agent({ rejectUnauthorized: false }); // PLANT:P17

module.exports = { proxy, go, agent };
