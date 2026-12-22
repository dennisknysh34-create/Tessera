// Ленивый загрузчик открытой сцены «Гильдия Авантюристов • Ротонда Испытаний v3.0».
// Подгружается только при входе в Гильдию и полностью освобождает кэш при выходе!

const VER = "22";

let modCache = null;
let activeScene = null;
let loading = false;

export function getActiveGuildScene() {
  return activeScene;
}

export function clearGuildScene() {
  loading = false;
  if (activeScene && activeScene.dispose) activeScene.dispose();
  activeScene = null;
}

export function ensureGuildScene(onReady) {
  if (activeScene) {
    if (onReady) onReady();
    return;
  }

  if (modCache) {
    activeScene = modCache.createGuildRotunda();
    if (onReady) onReady();
    return;
  }

  loading = true;
  import(`./guildRotunda.js?v=${VER}`)
    .then((mod) => {
      modCache = mod;
      if (!loading) return;
      loading = false;
      activeScene = mod.createGuildRotunda();
      if (onReady) onReady();
    })
    .catch((err) => {
      loading = false;
      console.warn("Guild scene load failed:", err);
    });
}
