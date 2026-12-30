// Her work on the little screens: the street display, the toy phone and the factory's screen.
// The pictures load only after the scene is up.
import { Mesh, MeshBasicMaterial, SRGBColorSpace, TextureLoader } from "three";
import type { Ctx, SceneInput, SceneModule } from "../types.ts";

export function screens(): SceneModule {
  let cancelled = false;
  return {
    mount(c: Ctx) {
      const loader = new TextureLoader();
      const halves = { "half_left": c.root.getObjectByName("half_left"), "half_right": c.root.getObjectByName("half_right") };
      for (const p of c.content.projects) {
        const mesh = c.root.getObjectByName(`screen_${p.id}`);
        if (!(mesh instanceof Mesh)) continue;
        const half = c.anchors.items[p.id]?.half;
        if (half) halves[half]?.add(mesh); // it rides on its half of the house
        mesh.material = new MeshBasicMaterial({ color: 0x15151b });
        mesh.geometry.computeBoundingBox();
        const b = mesh.geometry.boundingBox!;
        const shape = Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / (b.max.y - b.min.y);
        setTimeout(() => {
          if (cancelled) return;
          loader.load(p.image.src, (tex) => {
            tex.flipY = false; // glTF texture coordinates start at the top
            tex.colorSpace = SRGBColorSpace;
            // fill the screen without stretching: crop the picture to the screen's shape
            const pic = p.image.width / p.image.height;
            if (pic > shape) {
              tex.repeat.x = shape / pic;
              tex.offset.x = (1 - tex.repeat.x) / 2;
            } else {
              tex.repeat.y = pic / shape;
              tex.offset.y = (1 - tex.repeat.y) / 2;
            }
            mesh.material = new MeshBasicMaterial({ map: tex });
          });
        }, 400);
      }
    },
    frame() {},
    input(_e: SceneInput) {},
    stop() {
      cancelled = true;
    },
  };
}
