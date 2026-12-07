// Code 39: 9 elements per character, 1 = wide (3 modules), 0 = narrow (1 module).
const CODE39: Record<string, string> = {
  '0': '000110100',
  '1': '100100001',
  '2': '001100001',
  '3': '101100000',
  '4': '000110001',
  '5': '100110000',
  '6': '001110000',
  '7': '000100101',
  '8': '100100100',
  '9': '001100100',
  A: '100001001',
  B: '001001001',
  C: '101001000',
  D: '000011001',
  E: '100011000',
  F: '001011000',
  G: '000001101',
  H: '100001100',
  I: '001001100',
  J: '000011100',
  K: '100000011',
  L: '001000011',
  M: '101000010',
  N: '000010011',
  O: '100010010',
  P: '001010010',
  Q: '000000111',
  R: '100000110',
  S: '001000110',
  T: '000010110',
  U: '110000001',
  V: '011000001',
  W: '111000000',
  X: '010010001',
  Y: '110010000',
  Z: '011010000',
  '-': '010000101',
  '.': '110000100',
  ' ': '011000100',
  '*': '010010100',
};

const QUIET = 10;

export default function Barcode({ value }: { value: string }) {
  const text = value.toUpperCase();
  const chars = `*${text}*`.split('');
  if (chars.some((char) => !CODE39[char])) return null;

  const bars: Array<{ x: number; width: number }> = [];
  let x = QUIET;
  for (const char of chars) {
    const pattern = CODE39[char] ?? '';
    for (let index = 0; index < pattern.length; index += 1) {
      const width = pattern[index] === '1' ? 3 : 1;
      if (index % 2 === 0) bars.push({ x, width });
      x += width;
    }
    x += 1;
  }
  const width = x - 1 + QUIET;

  return (
    <svg
      className="barcode-svg"
      viewBox={`0 0 ${width} 44`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Barcode member ${text}`}
    >
      {bars.map((bar) => (
        <rect
          key={bar.x}
          x={bar.x}
          y="0"
          width={bar.width}
          height="44"
          fill="var(--text-primary)"
        />
      ))}
    </svg>
  );
}
