import type { Object3D, PerspectiveCamera, Scene } from "three";
import type { Content, Lang } from "../content.ts";

/** A place the camera can go, as bake.py wrote it: look at `center` from along `dir`, far enough to fit w by h metres. */
export interface Shot {
  center: number[];
  dir: number[];
  w: number;
  h: number;
}

/** Something a visitor can pick. `half` names the half of the house it rides on, if any. */
export interface ItemAnchor extends Shot {
  half: "half_left" | "half_right" | null;
}

export interface Anchors {
  theta: number;
  bg: number[];
  items: Record<string, ItemAnchor>;
  shots: Record<"aisle" | "aisle_tall" | "wide" | "box" | "house", Shot>;
  dust: { center: number[]; size: number[] };
}

export interface Ctx {
  scene: Scene;
  camera: PerspectiveCamera;
  /** The loaded model. Find parts with root.getObjectByName(). */
  root: Object3D;
  content: Content;
  lang: Lang;
  anchors: Anchors;
  /** 0 at the aisle, 1 once the visitor has walked up. */
  level(): number;
}

export interface SceneInput {
  type: "hover" | "leave" | "pick";
  item: string;
}

/** Every object in the scene is one of these. */
export interface SceneModule {
  mount(ctx: Ctx): void;
  /** t and dt are seconds. */
  frame(t: number, dt: number): void;
  input(event: SceneInput): void;
  stop(): void;
}
