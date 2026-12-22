// Ленивый загрузчик открытой сцены «Кузница Мастера • Двор v4.0».
// Подгружается только при входе в Кузницу и полностью освобождает кэш при выходе!

const VER = "21";

let modCache = null;
let activeScene = null;
let loading = false;

export function getActiveForgeScene() {
  return activeScene;
}

export function clearForgeScene() {
  loading = false;
  if (activeScene && activeScene.dispose) activeScene.dispose();
  activeScene = null;
}

export function ensureForgeScene(onReady) {
  if (activeScene) {
    if (onReady) onReady();
    return;
  }

  if (modCache) {
    activeScene = modCache.createForgeCourtyard();
    if (onReady) onReady();
    return;
  }

  loading = true;
  import(`./forgeCourtyard.js?v=${VER}`)
    .then((mod) => {
      modCache = mod;
      if (!loading) return;
      loading = false;
      activeScene = mod.createForgeCourtyard();
      if (onReady) onReady();
    })
    .catch((err) => {
      loading = false;
      console.warn("Forge scene load failed:", err);
    });
}
