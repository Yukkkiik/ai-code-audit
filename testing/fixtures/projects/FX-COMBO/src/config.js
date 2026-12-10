const jwt = require('jsonwebtoken');

const DB_PASSWORD = 'Sup3rS3cret!2024'; // PLANT:P05
const API_KEY = 'AKIAIOSFODNN7EXAMPLE';

function issue(user) {
  return jwt.sign({ id: user.id }, 'my-static-secret'); // PLANT:P18
}

module.exports = { DB_PASSWORD, API_KEY, issue };
