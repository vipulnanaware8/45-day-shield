import { flatSegmentPath } from "./segment-paths.mjs";

describe("flatSegmentPath", () => {
  it("flattens a nested segment payload to the name the router requests", () => {
    expect(flatSegmentPath("dashboard/__next.dashboard/__PAGE__.txt")).toBe(
      "dashboard/__next.dashboard.__PAGE__.txt",
    );
    expect(flatSegmentPath("plan\\__next.plan\\__PAGE__.txt")).toBe(
      "plan/__next.plan.__PAGE__.txt",
    );
  });

  it("ignores everything else", () => {
    expect(flatSegmentPath("dashboard/__next._tree.txt")).toBeNull();
    expect(flatSegmentPath("_next/static/chunks/app.js")).toBeNull();
    expect(flatSegmentPath("index.html")).toBeNull();
  });
});
