import { describe, expect, it } from "vitest";
import { workshops } from "@/data/mock-data";
import { filterWorkshops, sortWorkshops } from "./workshop-utils";

describe("workshop discovery", () => {
  it("filters capabilities and current availability", () => { const items=filterWorkshops(workshops,{query:"tire",openOnly:true}); expect(items.length).toBeGreaterThan(0); expect(items.every(item=>item.open)).toBe(true); });
  it("sorts by distance", () => { const items=sortWorkshops(workshops,"distance"); expect(items[0].distance).toBeLessThanOrEqual(items[1].distance); });
});
