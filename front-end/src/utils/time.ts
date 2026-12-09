export function formatClock(seconds: number, decimals = 0): string {
  const factor = 10 ** decimals;
  const total = Math.max(0, Math.floor(seconds * factor + 1e-6) / factor);
  const minutes = Math.floor(total / 60);
  const rest = total - minutes * 60;

  const text =
    decimals > 0
      ? rest.toFixed(decimals).padStart(decimals + 3, '0')
      : String(Math.floor(rest)).padStart(2, '0');

  return `${minutes}:${text}`;
}
