import { describe, expect, it } from "vitest";
import { reportSchema } from "./validations";

describe("report validation", () => {
  it("accepts a complete operational report", () => { expect(reportSchema.safeParse({vehicleId:"veh-1",category:"Ban dan roda",severity:"Sedang",location:"Petojo, Jakarta",title:"Tekanan ban turun",description:"Tekanan ban belakang kanan turun menjadi 27 PSI.",canMove:true}).success).toBe(true); });
  it("rejects an incomplete report", () => { expect(reportSchema.safeParse({vehicleId:"",category:"",severity:"Sedang",location:"",title:"Ban",description:"pendek",canMove:true}).success).toBe(false); });
});
