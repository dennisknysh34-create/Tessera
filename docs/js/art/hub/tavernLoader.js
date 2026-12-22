// Ленивый загрузчик векторных сцен Таверны (Фасад v3.0 / Интерьер + Герои v2.0).
// Подгружается только при входе в Таверну и полностью освобождает кэш при выходе!

const VER = "20";

const SCENES = {
  exterior: () => import(`./tavernExterior.js?v=${VER}`),
  interior: () => import(`./tavernInterior.js?v=${VER}`)
};

const modCache = new Map();
let activeView = null;
let activeScene = null;
let loadingView = null;

export function getActiveTavernScene(view) {
  return activeView === view ? activeScene : null;
}

export function clearTavernScene() {
  if (activeScene && activeScene.dispose) activeScene.dispose();
  activeScene = null;
  activeView = null;
  loadingView = null;
}

export function ensureTavernScene(view, onReady) {
  if (!SCENES[view]) return;
  if (activeView === view && activeScene) {
    if (onReady) onReady(view);
    return;
  }

  if (modCache.has(view)) {
    if (activeScene && activeScene.dispose) activeScene.dispose();
    activeView = view;
    const mod = modCache.get(view);
    activeScene = view === "exterior" ? mod.createTavernExterior() : mod.createTavernInterior();
    if (onReady) onReady(view);
    return;
  }

  loadingView = view;
  SCENES[view]()
    .then((mod) => {
      modCache.set(view, mod);
      if (loadingView !== view) return;
      if (activeScene && activeScene.dispose) activeScene.dispose();
      activeView = view;
      activeScene = view === "exterior" ? mod.createTavernExterior() : mod.createTavernInterior();
      if (onReady) onReady(view);
    })
    .catch((err) => {
      console.warn("Tavern scene load failed:", view, err);
    });
}
