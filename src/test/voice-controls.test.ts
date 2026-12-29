import { describe, expect, it } from "vitest";

import { control } from "@/lib/ceo/voice";

describe("orders that control AYRA's voice", () => {
  it("takes STOP as an order to stop", () => {
    expect(control("STOP")).toBe("stop");
    expect(control("Ayra, stop!")).toBe("stop");
  });
  it("takes WAIT and PAUSE as an order to hold", () => {
    expect(control("wait")).toBe("pause");
    expect(control("Pause please.")).toBe("pause");
  });
  it("takes CONTINUE as an order to carry on", () => {
    expect(control("Continue")).toBe("continue");
  });
  it("leaves an ordinary message for her to answer", () => {
    expect(control("stop the ad campaign")).toBeNull();
    expect(control("brief me")).toBeNull();
  });
});
