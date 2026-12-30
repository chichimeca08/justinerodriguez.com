// The house: two halves on a hinge. From the aisle it stands half shut; it swings
// open as the visitor walks up. The chimney smoke drifts.
import type { Object3D } from "three";
import type { Ctx, SceneInput, SceneModule } from "../types.ts";

const SHUT = 1.05; // radians each half is folded in when fully shut
const AJAR = 0.4; // how open it stands at the aisle, 0 to 1

export function house(): SceneModule {
  let ctx: Ctx;
  let left: Object3D | undefined;
  let right: Object3D | undefined;
  let puffs: Object3D | undefined;
  let open = AJAR;
  return {
    mount(c) {
      ctx = c;
      left = c.root.getObjectByName("half_left");
      right = c.root.getObjectByName("half_right");
      puffs = c.root.getObjectByName("puffs");
      if (left && puffs) left.add(puffs); // the smoke rides on the left half
    },
    frame(t, dt) {
      const want = ctx.level() >= 1 ? 1 : AJAR;
      open += (want - open) * Math.min(1, dt * 2.2);
      const fold = SHUT * (1 - open);
      if (left) left.rotation.y = fold;
      if (right) right.rotation.y = -fold;
      if (puffs) {
        puffs.position.y = Math.sin(t * 0.9) * 0.004;
        puffs.position.x = Math.sin(t * 0.5) * 0.003;
      }
    },
    input(_e: SceneInput) {},
    stop() {},
  };
}
