import { describe, expect, it } from "vitest";

import { isMemberLimitValid } from "./project-rules";

describe("project member limit", () => {
  it("includes the owner in the maximum", () => {
    expect(isMemberLimitValid(4, [1, 2])).toBe(true);
    expect(isMemberLimitValid(3, [1, 2])).toBe(false);
  });
});
