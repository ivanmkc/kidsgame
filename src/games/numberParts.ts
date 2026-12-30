import { randInt, Rng } from "../rng";

/** Show a fresh partition when possible. Three can only reverse 1 + 2. */
export function nextPart(rng: Rng, total: number, previous: number): number {
  const other = total - previous;
  const alternatives = Array.from({ length: total - 1 }, (_, i) => i + 1)
    .filter(n => n !== previous && n !== other);
  return alternatives.length ? alternatives[randInt(rng, alternatives.length)] : other;
}
