import { describe, expect, it } from "vitest";
import { formatDistance, routeProgress } from "./utils";

describe("operational formatters", () => {
  it("formats short and long distances", () => { expect(formatDistance(.42)).toBe("420 m"); expect(formatDistance(7.36)).toBe("7.4 km"); });
  it("calculates remaining route safely", () => { expect(routeProgress(.25, 8)).toBe(6); expect(routeProgress(2, 8)).toBe(0); expect(routeProgress(-1, 8)).toBe(8); });
});
