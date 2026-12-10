const crypto = require('crypto');

function sessionToken() {
  return Math.random().toString(36).slice(2); // PLANT:P08
}

function hashPassword(pw) {
  return crypto.createHash('md5').update(pw).digest('hex'); // PLANT:P09
}

function checkToken(given, expected) {
  return given === expected; // PLANT:P20
}

module.exports = { sessionToken, hashPassword, checkToken };
