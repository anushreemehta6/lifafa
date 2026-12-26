import { describe, expect, it } from "vitest";
import { formatUnits, fromBaseUnits, toBaseUnits } from "@/lib/swap/units";

describe("token units", () => {
  it("keeps every digit of an 18-decimal amount", () => {
    expect(toBaseUnits("25.000000000000000001", 18)).toBe(25_000_000_000_000_000_001n);
    expect(fromBaseUnits(25_000_000_000_000_000_001n, 18)).toBe("25.000000000000000001");
  });
  it("handles ZEC's 8 decimals", () => {
    expect(toBaseUnits("0.00300001", 8)).toBe(300_001n);
    expect(fromBaseUnits(300_001n, 8)).toBe("0.00300001");
    expect(fromBaseUnits(0n, 8)).toBe("0");
  });
  it("refuses amounts it cannot represent exactly", () => {
    for (const bad of ["1.123456789", "-1", "1e3", "", ".5", "1,000"]) {
      expect(() => toBaseUnits(bad, 8)).toThrow();
    }
  });
  it("rounds for display", () => {
    expect(formatUnits(1_995_000n, 6, 2)).toBe("2.00");
    expect(formatUnits(5_000n, 6, 2)).toBe("0.01");
    expect(formatUnits(-1_000n, 6, 2)).toBe("0.00");
    expect(formatUnits(12_400_000n, 6, 0)).toBe("12");
  });
});
