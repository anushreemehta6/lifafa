/** Token amounts are integers in the smallest unit. These helpers never use floating point. */

export function toBaseUnits(value: string, decimals: number): bigint {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(value);
  if (!match) throw new Error(`Not a plain decimal amount: "${value}"`);
  const whole = match[1] ?? "0";
  const fraction = match[2] ?? "";
  if (fraction.length > decimals) throw new Error(`"${value}" has more than ${decimals} decimals`);
  return BigInt(whole + fraction.padEnd(decimals, "0"));
}

export function fromBaseUnits(units: bigint, decimals: number): string {
  const sign = units < 0n ? "-" : "";
  const digits = (units < 0n ? -units : units).toString().padStart(decimals + 1, "0");
  const whole = digits.slice(0, digits.length - decimals);
  const fraction = digits.slice(digits.length - decimals).replace(/0+$/, "");
  return sign + (fraction ? `${whole}.${fraction}` : whole);
}

/** Rounds half up to a fixed number of decimals, for display only. */
export function formatUnits(units: bigint, decimals: number, places: number): string {
  if (places >= decimals) return fromBaseUnits(units, decimals);
  const step = 10n ** BigInt(decimals - places);
  const magnitude = ((units < 0n ? -units : units) + step / 2n) / step;
  const digits = magnitude.toString().padStart(places + 1, "0");
  const whole = digits.slice(0, digits.length - places);
  const sign = units < 0n && magnitude > 0n ? "-" : "";
  return sign + (places ? `${whole}.${digits.slice(-places)}` : whole);
}
