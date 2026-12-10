function merge(target, source) {
  for (const key in source) {
    if (typeof source[key] === 'object') {
      target[key] = merge(target[key] || {}, source[key]); // PLANT:P14
    } else {
      target[key] = source[key];
    }
  }
  return target;
}

const EMAIL = /^([a-zA-Z0-9]+)*@example\.com$/; // PLANT:P15

module.exports = { merge, EMAIL };
