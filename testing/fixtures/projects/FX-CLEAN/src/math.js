export function add(a, b) {
  return a + b;
}

export function sum(list) {
  return list.reduce((total, n) => add(total, n), 0);
}
