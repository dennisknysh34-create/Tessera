// Реестр переработанных высокодетализированных векторных ригов.
// Каждый монстр хранится в отдельном файле и подгружается лениво (import()),
// а в памяти держится только ОДИН текущий противник!

const VER = "14";

const MODULAR_MONSTERS = {
  rat:      () => import(`./monsters/rat.js?v=${VER}`),
  slime:    () => import(`./monsters/slime.js?v=${VER}`),
  goblin:   () => import(`./monsters/goblin.js?v=${VER}`),
  mimic:    () => import(`./monsters/mimic.js?v=${VER}`),
  boss_rat: () => import(`./monsters/boss_rat.js?v=${VER}`)
};

const moduleCache = new Map();
let activeKey = null;
let activeRig = null;
let loadingKey = null;

export function hasModularRig(key) {
  return !!MODULAR_MONSTERS[key];
}

export function getActiveRig(key) {
  return activeKey === key ? activeRig : null;
}

export function clearActiveRig() {
  if (activeRig && activeRig.dispose) activeRig.dispose();
  activeRig = null;
  activeKey = null;
  loadingKey = null;
}

export function ensureMonsterRig(key, onReady) {
  if (!MODULAR_MONSTERS[key]) {
    clearActiveRig();
    return;
  }
  if (activeKey === key && activeRig) return;

  if (moduleCache.has(key)) {
    if (activeRig && activeRig.dispose) activeRig.dispose();
    activeKey = key;
    activeRig = moduleCache.get(key).createRig();
    if (onReady) onReady(key);
    return;
  }

  loadingKey = key;
  MODULAR_MONSTERS[key]()
    .then((mod) => {
      moduleCache.set(key, mod);
      if (loadingKey !== key) return;
      if (activeRig && activeRig.dispose) activeRig.dispose();
      activeKey = key;
      activeRig = mod.createRig();
      if (onReady) onReady(key);
    })
    .catch((err) => {
      console.warn("Modular rig load failed for", key, err);
    });
}
