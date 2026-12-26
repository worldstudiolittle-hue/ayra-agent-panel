import { describe, expect, it } from "vitest";

import { AVATAR_SHARE, clampSize } from "@/lib/ceo/store";

describe("dragging a section divider", () => {
  it("keeps AYRA's picture between its smallest and largest share of the panel", () => {
    expect(clampSize(5, AVATAR_SHARE.min, AVATAR_SHARE.max)).toBe(AVATAR_SHARE.min);
    expect(clampSize(95, AVATAR_SHARE.min, AVATAR_SHARE.max)).toBe(AVATAR_SHARE.max);
    expect(clampSize(47.4, AVATAR_SHARE.min, AVATAR_SHARE.max)).toBe(47);
  });
});
