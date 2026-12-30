// Dust in the light: a few slow motes around the toys.
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Points, PointsMaterial } from "three";
import type { Ctx, SceneInput, SceneModule } from "../types.ts";

const COUNT = 140;

export function dust(): SceneModule {
  let points: Points | undefined;
  let base: Float32Array;
  return {
    mount(c: Ctx) {
      const { center, size } = c.anchors.dust;
      base = new Float32Array(COUNT * 3);
      for (let i = 0; i < COUNT; i++) for (let k = 0; k < 3; k++) base[i * 3 + k] = center[k] + (Math.random() - 0.5) * size[k];
      const geo = new BufferGeometry();
      geo.setAttribute("position", new BufferAttribute(base.slice(), 3));
      const dot = document.createElement("canvas");
      dot.width = dot.height = 32;
      const g = dot.getContext("2d")!;
      const soft = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      soft.addColorStop(0, "#fff");
      soft.addColorStop(1, "#0000");
      g.fillStyle = soft;
      g.fillRect(0, 0, 32, 32);
      points = new Points(geo, new PointsMaterial({ color: 0xffe9d2, size: 0.007, map: new CanvasTexture(dot), transparent: true, opacity: 0.4, depthWrite: false, blending: AdditiveBlending }));
      c.scene.add(points);
    },
    frame(t) {
      if (!points) return;
      const pos = points.geometry.getAttribute("position") as BufferAttribute;
      for (let i = 0; i < COUNT; i++) {
        pos.setXYZ(i, base[i * 3] + Math.sin(t * 0.13 + i) * 0.05, base[i * 3 + 1] + Math.sin(t * 0.09 + i * 1.7) * 0.04, base[i * 3 + 2] + Math.cos(t * 0.11 + i * 0.6) * 0.05);
      }
      pos.needsUpdate = true;
    },
    input(_e: SceneInput) {},
    stop() {
      points?.geometry.dispose();
    },
  };
}
