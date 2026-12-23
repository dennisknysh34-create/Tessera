// Ленивый загрузчик открытой сцены «Сторожевая Башня • Дозор Рубежей v3.1».
// Подгружается только при входе в Башню и полностью освобождает кэш при выходе!

const VER = "23";

let modCache = null;
let activeScene = null;
let loading = false;

export function getActiveTowerScene() {
  return activeScene;
}

export function clearTowerScene() {
  loading = false;
  if (activeScene && activeScene.dispose) activeScene.dispose();
  activeScene = null;
}

export function ensureTowerScene(onReady) {
  if (activeScene) {
    if (onReady) onReady();
    return;
  }

  if (modCache) {
    activeScene = modCache.createWatchtowerGarrison();
    if (onReady) onReady();
    return;
  }

  loading = true;
  import(`./watchtowerGarrison.js?v=${VER}`)
    .then((mod) => {
      modCache = mod;
      if (!loading) return;
      loading = false;
      activeScene = mod.createWatchtowerGarrison();
      if (onReady) onReady();
    })
    .catch((err) => {
      loading = false;
      console.warn("Watchtower scene load failed:", err);
    });
}
