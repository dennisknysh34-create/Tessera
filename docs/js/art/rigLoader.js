// Реестр переработанных высокодетализированных векторных ригов (ВСЕ 29/29 ВРАГОВ!).
// Каждый монстр хранится в отдельном файле и подгружается лениво (import()),
// а в памяти держится только ОДИН текущий противник!

const VER_ACT1 = "27";
const VER_ACT2 = "15";
const VER_ACT3 = "16";
const VER_ACT4 = "17";
const VER_ACT5 = "18";
const VER_ACT6 = "19";

const MODULAR_MONSTERS = {
  // Акт I — Осаждённые Погреба
  rat:              () => import(`./monsters/rat.js?v=${VER_ACT1}`),
  slime:            () => import(`./monsters/slime.js?v=${VER_ACT1}`),
  goblin:           () => import(`./monsters/goblin.js?v=${VER_ACT1}`),
  mimic:            () => import(`./monsters/mimic.js?v=${VER_ACT1}`),
  boss_rat:         () => import(`./monsters/boss_rat.js?v=${VER_ACT1}`),
  // Акт II — Забытые Катакомбы
  skeleton:         () => import(`./monsters/skeleton.js?v=${VER_ACT2}`),
  spider:           () => import(`./monsters/spider.js?v=${VER_ACT2}`),
  ghoul:            () => import(`./monsters/ghoul.js?v=${VER_ACT2}`),
  necro:            () => import(`./monsters/necro.js?v=${VER_ACT2}`),
  boss_knight:      () => import(`./monsters/boss_knight.js?v=${VER_ACT2}`),
  // Акт III — Гнилые Топи
  bog_dead:         () => import(`./monsters/bog_dead.js?v=${VER_ACT3}`),
  leech:            () => import(`./monsters/leech.js?v=${VER_ACT3}`),
  swamp_troll:      () => import(`./monsters/swamp_troll.js?v=${VER_ACT3}`),
  bog_witch:        () => import(`./monsters/bog_witch.js?v=${VER_ACT3}`),
  boss_swamp:       () => import(`./monsters/boss_swamp.js?v=${VER_ACT3}`),
  // Акт IV — Пылающая Кузня Глубин
  orc:              () => import(`./monsters/orc.js?v=${VER_ACT4}`),
  armor:            () => import(`./monsters/armor.js?v=${VER_ACT4}`),
  golem:            () => import(`./monsters/golem.js?v=${VER_ACT4}`),
  wyvern:           () => import(`./monsters/wyvern.js?v=${VER_ACT4}`),
  boss_dragon:      () => import(`./monsters/boss_dragon.js?v=${VER_ACT4}`),
  // Акт V — Замёрзший Собор
  frost_templar:    () => import(`./monsters/frost_templar.js?v=${VER_ACT5}`),
  crystal_harpy:    () => import(`./monsters/crystal_harpy.js?v=${VER_ACT5}`),
  mirror_acolyte:   () => import(`./monsters/mirror_acolyte.js?v=${VER_ACT5}`),
  frost_inquisitor: () => import(`./monsters/frost_inquisitor.js?v=${VER_ACT5}`),
  boss_archbishop:  () => import(`./monsters/boss_archbishop.js?v=${VER_ACT5}`),
  // Акт VI — За Ширмой Мастера
  eye:              () => import(`./monsters/eye.js?v=${VER_ACT6}`),
  wraith:           () => import(`./monsters/wraith.js?v=${VER_ACT6}`),
  boss_mage:        () => import(`./monsters/boss_mage.js?v=${VER_ACT6}`),
  boss_architect:   () => import(`./monsters/boss_architect.js?v=${VER_ACT6}`)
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
    try {
      const nextRig = moduleCache.get(key).createRig();
      if (activeRig && activeRig.dispose) activeRig.dispose();
      activeKey = key;
      activeRig = nextRig;
      if (onReady) onReady(key);
    } catch (err) {
      console.warn("Modular rig create failed for", key, err);
      clearActiveRig();
    }
    return;
  }

  loadingKey = key;
  MODULAR_MONSTERS[key]()
    .then((mod) => {
      moduleCache.set(key, mod);
      if (loadingKey !== key) return;
      const nextRig = mod.createRig();
      if (activeRig && activeRig.dispose) activeRig.dispose();
      activeKey = key;
      activeRig = nextRig;
      if (onReady) onReady(key);
    })
    .catch((err) => {
      console.warn("Modular rig load failed for", key, err);
      if (loadingKey === key) clearActiveRig();
    });
}
