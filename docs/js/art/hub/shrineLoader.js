// Ленивый загрузчик открытой сцены «Святилище Фокуса • Капище Обелиска v1.0».
// Подгружается только при входе в Святилище и полностью освобождает кэш при выходе!

const VER = "24";

let modCache = null;
let activeScene = null;
let loading = false;

export function getActiveShrineScene() {
  return activeScene;
}

export function clearShrineScene() {
  loading = false;
  if (activeScene && activeScene.dispose) activeScene.dispose();
  activeScene = null;
}

export function ensureShrineScene(onReady) {
  if (activeScene) {
    if (onReady) onReady();
    return;
  }

  if (modCache) {
    activeScene = modCache.createShrineFocus();
    if (onReady) onReady();
    return;
  }

  loading = true;
  import(`./shrineFocus.js?v=${VER}`)
    .then((mod) => {
      modCache = mod;
      if (!loading) return;
      loading = false;
      activeScene = mod.createShrineFocus();
      if (onReady) onReady();
    })
    .catch((err) => {
      loading = false;
      console.warn("Shrine scene load failed:", err);
    });
}
