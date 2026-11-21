export function firstOf<T>(items: readonly T[]): T {
  const [first] = items;
  if (first === undefined) {
    throw new Error('Daftar tidak boleh kosong.');
  }
  return first;
}
