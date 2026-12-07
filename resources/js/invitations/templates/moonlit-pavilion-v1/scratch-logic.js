export function markCoverage(grid, from, to, width, height) {
  const steps = Math.max(1, Math.ceil(Math.hypot((to.x - from.x) * width, (to.y - from.y) * height) / 12));
  for (let i = 0; i <= steps; i++) {
    const x = from.x + (to.x - from.x) * i / steps, y = from.y + (to.y - from.y) * i / steps;
    for (let row = 0; row < 14; row++) for (let col = 0; col < 30; col++) {
      const dx = ((col + 0.5) / 30 - x) * width, dy = ((row + 0.5) / 14 - y) * height;
      if (dx * dx + dy * dy <= 23 * 23) grid.add(row * 30 + col);
    }
  }
}
export function countdownParts(date, now) {
  const remaining = Date.parse(date ?? "") - now;
  const total = Number.isFinite(remaining) ? Math.max(0, Math.floor(remaining / 1e3)) : 0;
  return { expired: Number.isFinite(remaining) && remaining <= 0, parts: [Math.floor(total / 86400), Math.floor(total / 3600) % 24, Math.floor(total / 60) % 60, total % 60] };
}
