/**
 * Renders a QR-like decorative code as an SVG (deterministic from a seed).
 * A real QR library isn't needed for the mock — this reads like an ID card QR.
 */
export function QRCode({ value, size = 160 }) {
  const cells = 21;
  const cellSize = size / cells;
  const grid = [];
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  for (let i = 0; i < cells * cells; i++) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    grid.push(((hash >> (i % 8)) & 1) === 1);
  }
  const isFinder = (r, c) => {
    const inTL = r < 7 && c < 7;
    const inTR = r < 7 && c >= cells - 7;
    const inBL = r >= cells - 7 && c < 7;
    return inTL || inTR || inBL;
  };
  const fill = "#2563eb"; // brand blue
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="rounded-md bg-white">
      {Array.from({ length: cells }).map((_, r) =>
        Array.from({ length: cells }).map((_, c) => {
          if (isFinder(r, c)) return null;
          const on = grid[r * cells + c];
          if (!on) return null;
          return (
            <rect
              key={`${r}-${c}`}
              x={c * cellSize}
              y={r * cellSize}
              width={cellSize}
              height={cellSize}
              fill={fill}
            />
          );
        }),
      )}
      {[
        [0, 0],
        [0, cells - 7],
        [cells - 7, 0],
      ].map(([r, c], i) => (
        <g key={i}>
          <rect
            x={c * cellSize}
            y={r * cellSize}
            width={cellSize * 7}
            height={cellSize * 7}
            fill={fill}
          />
          <rect
            x={(c + 1) * cellSize}
            y={(r + 1) * cellSize}
            width={cellSize * 5}
            height={cellSize * 5}
            fill="#fff"
          />
          <rect
            x={(c + 2) * cellSize}
            y={(r + 2) * cellSize}
            width={cellSize * 3}
            height={cellSize * 3}
            fill={fill}
          />
        </g>
      ))}
    </svg>
  );
}
