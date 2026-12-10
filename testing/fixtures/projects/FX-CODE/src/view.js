function render(el, req) {
  el.innerHTML = req.query.comment; // PLANT:P06
}

function banner() {
  document.write('<h1>' + location.hash.slice(1) + '</h1>'); // PLANT:P07
}

module.exports = { render, banner };
