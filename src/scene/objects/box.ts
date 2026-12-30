// The doll box: it rocks on its base when touched.
import { Group, type Object3D } from "three";
import type { Ctx, SceneInput, SceneModule } from "../types.ts";

export function box(): SceneModule {
  let pivot: Group | undefined;
  let kick = 0; // seconds since it was last touched
  return {
    mount(c: Ctx) {
      const at = c.anchors.items.about.center;
      pivot = new Group();
      pivot.position.set(at[0], 0, at[2]);
      c.scene.add(pivot);
      for (const name of ["box", "glass"]) {
        const part: Object3D | undefined = c.root.getObjectByName(name);
        if (part) pivot.attach(part);
      }
      kick = 9;
    },
    frame(_t, dt) {
      kick += dt;
      if (pivot) pivot.rotation.z = Math.sin(kick * 9) * 0.05 * Math.exp(-kick * 2.2);
    },
    input(e: SceneInput) {
      if (e.item === "about" && e.type !== "leave" && kick > 0.6) kick = 0;
    },
    stop() {},
  };
}
