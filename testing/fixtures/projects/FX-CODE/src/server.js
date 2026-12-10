const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors({ origin: '*', credentials: true })); // PLANT:P16

app.get('/login', (req, res) => {
  res.cookie('sid', 'abc123', { httpOnly: false, secure: false }); // PLANT:P13
  res.send('ok');
});

app.post('/admin/delete-user', (req, res) => { // PLANT:P19
  deleteUser(req.body.id);
  res.send('deleted');
});

module.exports = app;
