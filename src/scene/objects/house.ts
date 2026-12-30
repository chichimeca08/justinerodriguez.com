// The house: two halves on a hinge. From the aisle it stands half shut; it swings
// open as the visitor walks up. The chimney smoke drifts.
import { CanvasTexture, Mesh, MeshBasicMaterial, type Object3D, PlaneGeometry } from "three";
import type { Ctx, SceneInput, SceneModule } from "../types.ts";

const SHUT = 1.05; // radians each half is folded in when fully shut
const AJAR = 0.72; // how open it stands at the aisle, 0 to 1: open enough to see in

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
      // A soft shadow under each half that swings with it. The shelf's own baked light has none.
      const dab = document.createElement("canvas");
      dab.width = dab.height = 128;
      const g = dab.getContext("2d")!;
      const grad = g.createRadialGradient(64, 64, 8, 64, 64, 64);
      grad.addColorStop(0, "rgba(0,0,0,.8)");
      grad.addColorStop(0.6, "rgba(0,0,0,.55)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
      const soft = new MeshBasicMaterial({ map: new CanvasTexture(dab), transparent: true, depthWrite: false });
      for (const [half, side] of [[left, -1], [right, 1]] as const) {
        if (!half) continue;
        const shadow = new Mesh(new PlaneGeometry(0.62, 0.52), soft);
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.set(side * 0.19, -0.0116, 0.12);
        shadow.renderOrder = -1;
        half.add(shadow);
      }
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
