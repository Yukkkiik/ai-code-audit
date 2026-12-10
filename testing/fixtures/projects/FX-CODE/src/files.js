const fs = require('fs');

function download(req, res) {
  fs.readFile('/srv/files/' + req.query.name, (err, data) => res.send(data)); // PLANT:P10
}

module.exports = { download };
