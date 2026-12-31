// Decides who gets the 3D scene. The inline script in the page head has already
// put `scene` on <html> for visitors who have not asked for less motion or for the
// text version; here the scene is loaded, and if it cannot start the page shows.
const root = document.documentElement;

async function boot() {
  if (root.classList.contains("scene")) {
    try {
      const { start } = await import("./scene/main.ts");
      if (start()) {
        root.classList.add("scene", "lens-on");
        return;
      }
    } catch (e) {
      console.warn("The 3D scene could not start; showing the page.", e);
    }
    root.classList.remove("scene");
  }
  await import("./site.ts");
}
void boot();

export {};
