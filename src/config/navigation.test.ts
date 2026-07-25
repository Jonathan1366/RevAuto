import { describe, expect, it } from "vitest";
import { navigationForRole } from "./navigation";

describe("role based navigation", () => {
  it("keeps fleet management owner-only", () => { expect(navigationForRole("owner").some(item=>item.href==="/fleet")).toBe(true); expect(navigationForRole("driver").some(item=>item.href==="/fleet")).toBe(false); });
  it("allows a driver to open navigation and reports", () => { const paths=navigationForRole("driver").map(item=>item.href); expect(paths).toContain("/navigation"); expect(paths).toContain("/reports"); });
});
