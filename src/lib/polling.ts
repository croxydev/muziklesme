export function pollDelay(
  status: "waiting" | "matched",
  hidden: boolean,
  quiet: number,
  failures: number,
) {
  if (failures) return Math.min(15000, 3000 * 2 ** Math.min(failures, 3));
  if (hidden) return 15000;
  return 2000;
}
