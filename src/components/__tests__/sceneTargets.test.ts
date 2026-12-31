import { describe, expect, it } from "vitest";
import { sceneTargets } from "../sceneTargets";

describe("Scene hit areas", () => {
  it("shares padding between the farm duck and rabbit while keeping their centers", () => {
    const [rabbit, duck] = sceneTargets([
      {box:{x:1096,y:511,w:114,h:152}},
      {box:{x:1105,y:388,w:99,h:88}},
    ], 0.225, 288, 162);
    expect(duck.bottom).toBeLessThanOrEqual(rabbit.top);
    for (const r of [rabbit,duck]) {
      expect(r.top).toBeLessThan(r.cy);
      expect(r.bottom).toBeGreaterThan(r.cy);
      expect(r.bottom-r.top).toBeGreaterThanOrEqual(44);
      expect(r.right-r.left).toBeGreaterThanOrEqual(44);
      expect(r.right).toBeLessThanOrEqual(288);
      expect(r.bottom).toBeLessThanOrEqual(162);
    }
  });
});

