/** Decorative QR-like grid derived from the secret (not a scannable code — the prototype has no TOTP backend). */
export function QrPlaceholder({ value, size = 168, label }: { value: string; size?: number; label: string }) {
  const n = 25;
  let h = 2166136261;
  const bits: boolean[] = [];
  for (let i = 0; i < n * n; i++) {
    h = Math.imul(h ^ value.charCodeAt(i % Math.max(1, value.length)) ^ i, 16777619) >>> 0;
    bits.push((h & 7) < 3);
  }
  const finder = (x: number, y: number) => {
    const inBox = (ox: number, oy: number) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7;
    for (const [ox, oy] of [[0, 0], [n - 7, 0], [0, n - 7]] as const) {
      if (inBox(ox, oy)) { const dx = x - ox, dy = y - oy; return dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4); }
    }
    return null;
  };
  const cells: React.ReactNode[] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const f = finder(x, y);
    if (f ?? bits[y * n + x]) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} />);
  }
  return (
    <svg role="img" aria-label={label} viewBox={`-2 -2 ${n + 4} ${n + 4}`} width={size} height={size} className="rounded-lg bg-white" shapeRendering="crispEdges">
      <g fill="#0F172A">{cells}</g>
    </svg>
  );
}
