export function generateUniquePhone(): string {
  const randomDigits = Array.from({ length: 8 }, () => Math.floor(Math.random() * 10)).join('');
  return `119${randomDigits}`;
}

export function generateValidCpf(): string {
  const rnd = (n: number) => Math.floor(Math.random() * n);
  const n = Array.from({ length: 9 }, () => rnd(9));

  let d1 = n.reduce((acc, val, idx) => acc + val * (10 - idx), 0);
  d1 = 11 - (d1 % 11);
  if (d1 >= 10) d1 = 0;

  let d2 = n.reduce((acc, val, idx) => acc + val * (11 - idx), 0) + d1 * 2;
  d2 = 11 - (d2 % 11);
  if (d2 >= 10) d2 = 0;

  return [...n, d1, d2].join('');
}

export function generateValidCnpj(): string {
  const rnd = (n: number) => Math.floor(Math.random() * n);
  const n = [...Array.from({ length: 8 }, () => rnd(9)), 0, 0, 0, 1];

  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  let d1 = n.reduce((acc, val, idx) => acc + val * w1[idx], 0);
  d1 = 11 - (d1 % 11);
  if (d1 >= 10) d1 = 0;

  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  let d2 = [...n, d1].reduce((acc, val, idx) => acc + val * w2[idx], 0);
  d2 = 11 - (d2 % 11);
  if (d2 >= 10) d2 = 0;

  return [...n, d1, d2].join('');
}
