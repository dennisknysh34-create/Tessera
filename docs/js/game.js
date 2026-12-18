import { AudioEngine } from "./audio.js?v=8";
import { StorageManager } from "./storage.js?v=8";
import { TrayEngine } from "./trayEngine.js?v=8";
import { BattleStage2D } from "./stage2d.js?v=8";
import {
  MAX_DICE,
  DICE_TYPES,
  DICE_META,
  MATERIAL_META,
  BRANCH_LABELS,
  SLOT_COSTS,
  TALENT_PATHS,
  ALL_TALENTS,
  CHRONICLE_UPGRADES,
  DND_EVENTS,
  DM_LINES,
  getChapterForFloor,
  getMonsterForFloor,
  getTalentCost,
  getChronicleCost,
  pickNonRepeat
} from "./content.js?v=8";

const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
  if (tg.setHeaderColor) tg.setHeaderColor("#0a080e");
  if (tg.setBackgroundColor) tg.setBackgroundColor("#0a080e");
}

function formatNum(n) {
  const num = Math.round(n);
  if (num < 10000) return num.toLocaleString("ru-RU");
  if (num < 1e6) return (num / 1e3).toFixed(num < 1e5 ? 1 : 0).replace(/\.0$/, "") + "K";
  if (num < 1e9) return (num / 1e6).toFixed(2).replace(/\.?0+$/, "") + "M";
  if (num < 1e12) return (num / 1e9).toFixed(2).replace(/\.?0+$/, "") + "B";
  if (num < 1e15) return (num / 1e12).toFixed(2).replace(/\.?0+$/, "") + "T";
  return num.toExponential(2);
}

function createInitialSave() {
  const firstMon = getMonsterForFloor(1);
  return {
    floor: 1,
    maxFloor: 1,
    gold: 0,
    totalGoldEarned: 0,
    shards: 0,
    chronicles: 0,
    killsOnFloor: 0,
    killsSinceEvent: 0,
    lastEventId: "",
    monsterHp: firstMon.hp,
    monsterMaxHp: firstMon.hp,
    bossRollsLeft: 0,
    bossPendingFloor: 0,
    boss30Phase2: false,
    bloodstoneUsedThisBoss: false,
    manaCharges: 0,
    buffFuryRolls: 0,
    buffCritRolls: 0,
    bossPrepBonus: 0,
    muted: false,
    nextDieId: 2,
    seenChapters: [1],
    seenMaterials: ["wood"],
    seenHypers: [],
    dice: [{ id: 1, type: "d4", material: "wood" }],
    talents: {
      titan_clash: 0,
      titan_crush: 0,
      rogue_crit: 0,
      rogue_greed: 0,
      rogue_combo: 0,
      mage_circle: 0,
      mage_bolt: 0
    },
    chronicleUpg: {
      chr_power: 0,
      chr_gold: 0,
      chr_echo: 0,
      chr_veil: 0
    }
  };
}

function normalizeSave(raw) {
  const base = createInitialSave();
  if (!raw || !Array.isArray(raw.dice) || raw.dice.length === 0) return base;
  const merged = {
    ...base,
    ...raw,
    talents: { ...base.talents, ...(raw.talents || {}) },
    chronicleUpg: { ...base.chronicleUpg, ...(raw.chronicleUpg || {}) },
    seenChapters: Array.isArray(raw.seenChapters) ? [...new Set(raw.seenChapters)] : [1],
    seenMaterials: Array.isArray(raw.seenMaterials) ? [...new Set(raw.seenMaterials)] : ["wood"],
    seenHypers: Array.isArray(raw.seenHypers) ? [...new Set(raw.seenHypers)] : [],
    dice: raw.dice.filter((d) => d && DICE_META[d.type] && MATERIAL_META[d.material])
  };
  if (merged.dice.length === 0) merged.dice = base.dice;
  const mon = getMonsterForFloor(merged.floor);
  merged.monsterMaxHp = mon.hp;
  if (typeof merged.monsterHp !== "number" || merged.monsterHp <= 0 || merged.monsterHp > mon.hp) {
    merged.monsterHp = mon.hp;
  }
  if (mon.isBoss && (!merged.bossRollsLeft || merged.bossRollsLeft <= 0)) {
    merged.bossRollsLeft = mon.bossRolls + (merged.bossPrepBonus || 0);
  }
  return merged;
}

// --- ЦЕНЫ ПРОКАЧКИ ---
function getEvolveCost(die) {
  const idx = DICE_TYPES.indexOf(die.type);
  if (idx < 0 || idx >= DICE_TYPES.length - 1) return Infinity;
  const nextKey = DICE_TYPES[idx + 1];
  const nextMeta = DICE_META[nextKey];
  if (nextMeta.needChronicle && (save.chronicles || 0) < nextMeta.needChronicle) {
    return { locked: true, needChronicle: nextMeta.needChronicle };
  }
  const matTier = MATERIAL_META[die.material] ? MATERIAL_META[die.material].tier : 0;
  const matScale = 1 + matTier * 0.45;
  return Math.round(nextMeta.costBase * matScale);
}

function getReforgeCost(die, targetMatKey) {
  const nextMeta = MATERIAL_META[targetMatKey];
  if (!nextMeta) return Infinity;
  if (nextMeta.needChronicle && (save.chronicles || 0) < nextMeta.needChronicle) {
    return { locked: true, needChronicle: nextMeta.needChronicle };
  }
  const faceScale = 1 + DICE_TYPES.indexOf(die.type) * 0.35;
  return Math.round(nextMeta.costBase * faceScale);
}

function getNextSlotCost() {
  if (save.dice.length >= MAX_DICE) return Infinity;
  return SLOT_COSTS[save.dice.length] || 999999;
}

function getPendingShards() {
  if (save.maxFloor < 15) return 0;
  return Math.max(2, Math.floor(Math.pow(save.maxFloor - 12, 1.38)));
}

function getRuneMult() {
  return 1.5 + (save.talents.mage_circle || 0) * 0.16;
}

function getGoldReward(floor) {
  const mon = getMonsterForFloor(floor);
  const greedMul = 1 + (save.talents.rogue_greed || 0) * 0.30;
  const chrGoldMul = 1 + (save.chronicleUpg.chr_gold || 0) * 0.65;
  return Math.max(1, Math.round(mon.gold * greedMul * chrGoldMul));
}

// --- ОТКАЛИБРОВАННАЯ ФОРМУЛА УРОНА + ЭФФЕКТЫ ВСЕХ 10 МАТЕРИАЛОВ ---
function evaluateRoll(payload) {
  const results = payload.dice;
  const diceHits = payload.diceHits || 0;
  const mon = getMonsterForFloor(save.floor);
  const n = results.length;

  const runeBonus = 0.5 + (save.talents.mage_circle || 0) * 0.16;
  const critLvl = save.talents.rogue_crit || 0;
  const critBonus = 1.0 + critLvl * 0.25;
  const nearCrit = critLvl >= 3 || (save.buffCritRolls || 0) > 0;
  const extraNearCrit = (save.buffCritRolls || 0) > 0;
  const clashLvl = save.talents.titan_clash || 0;
  const crushLvl = save.talents.titan_crush || 0;
  const comboLvl = save.talents.rogue_combo || 0;
  const boltLvl = save.talents.mage_bolt || 0;

  const chrPower = Math.pow(1.48, save.chronicleUpg.chr_power || 0);
  const chrVeil = save.chronicleUpg.chr_veil || 0;

  // Временные баффы от D&D-событий
  let eventDmgMul = 1.0;
  if ((save.buffFuryRolls || 0) > 0) {
    eventDmgMul *= 1.75;
    save.buffFuryRolls -= 1;
  }
  if ((save.buffCritRolls || 0) > 0) {
    eventDmgMul *= 1.40;
    save.buffCritRolls -= 1;
  }

  // Находим максимальное значение среди всех костей для Фазового сдвига Эфира
  let maxOtherVal = 1;
  for (let i = 0; i < n; i++) {
    if (results[i].value > maxOtherVal) maxOtherVal = results[i].value;
  }

  let rollSum = 0;
  let runeCount = 0;
  let critCount = 0;
  let fumbleCount = 0;
  let heavyCount = 0;
  let hasPierce = crushLvl > 0;
  let hasAstral = false;
  let aetherShifted = false;
  let explodeTotalDmg = 0;
  let bonusGold = 0;
  let manaGain = 0;
  let bloodstoneStoleRoll = false;

  const valueFreq = new Map();
  const uniqueVals = new Set();

  results.forEach((r) => {
    const dm = DICE_META[r.type] || DICE_META.d4;
    const mm = MATERIAL_META[r.material] || MATERIAL_META.wood;
    let v = r.value;

    // Эффект Эфира: Фазовый сдвиг — при слабом броске копирует лучшего соседа!
    if (r.material === "aether" && v < r.maxVal * 0.5 && n > 1 && maxOtherVal > v) {
      v = Math.min(r.maxVal, maxOtherVal);
      r.value = v;
      r.isFumble = v === 1;
      r.isCrit = v === r.maxVal;
      r.fxTag = "⇄";
      aetherShifted = true;
    }

    if (nearCrit && r.maxVal >= 6 && v === r.maxVal - 1) r.isCrit = true;
    if (extraNearCrit && r.maxVal >= 8 && v === r.maxVal - 2) r.isCrit = true;

    if (r.inRune) {
      runeCount++;
      manaGain += r.material === "quartz" ? 2 : 1;
    }
    if (r.isCrit) critCount++;
    if (r.isFumble) fumbleCount++;

    // Локальная аддитивная корзина этой кости
    let localMul = 1.0;
    if (r.inRune) localMul += runeBonus;
    if (r.isCrit) {
      const gemBoost = r.material === "ruby" || r.material === "bloodstone" ? 1.45 : 1.0;
      localMul += critBonus * gemBoost;
    }

    if (r.material === "iron") {
      heavyCount++;
      localMul += 0.22 * Math.min(3, diceHits);
    } else if (r.material === "obsidian") {
      heavyCount++;
      hasPierce = true;
      localMul += 0.28;
    } else if (r.material === "meteor") {
      heavyCount++;
      hasPierce = true;
      localMul += 0.30 * Math.min(3, Math.max(0, n - 1));
    } else if (r.material === "amber") {
      const amberCoins = Math.max(1, Math.round(getGoldReward(save.floor) * (r.isCrit ? 0.36 : 0.12)));
      bonusGold += amberCoins;
      if (r.isCrit) r.fxTag = "🪙";
    } else if (r.material === "astral") {
      hasAstral = true;
    }

    if ((r.material === "iron" || r.material === "obsidian" || r.material === "meteor") && crushLvl > 0) {
      localMul += crushLvl * 0.14;
    }

    const dieDmg = v * dm.mult * mm.dmgMul * localMul;
    rollSum += dieDmg;

    // Взрывной крит Рубина / Гелиотропа: дополнительный фантомный удар!
    if ((r.material === "ruby" || r.material === "bloodstone") && r.isCrit) {
      const phantomVal = Math.floor(Math.random() * r.maxVal) + 1;
      explodeTotalDmg += phantomVal * dm.mult * mm.dmgMul * 1.15;
      r.fxTag = "💥";
      if (r.material === "bloodstone" && mon.isBoss && !save.bloodstoneUsedThisBoss) {
        save.bloodstoneUsedThisBoss = true;
        bloodstoneStoleRoll = true;
      }
    }

    valueFreq.set(v, (valueFreq.get(v) || 0) + 1);
    uniqueVals.add(v);
  });

  // Золотой фонтан от таланта Плута при крите
  if (critCount > 0 && (save.talents.rogue_greed || 0) > 0) {
    bonusGold += Math.max(1, Math.round(getGoldReward(save.floor) * 0.16 * critCount));
  }

  // Корзина комбо (аддитивная)
  const counts = [...valueFreq.values()].sort((a, b) => b - a);
  const top = counts[0] || 0;
  const sec = counts[1] || 0;
  let comboAdd = 0;
  let comboLabel = "";
  if (top >= 4) {
    comboAdd = 1.35;
    comboLabel = "КАРЕ!";
  } else if (top === 3 && sec >= 2) {
    comboAdd = 1.0;
    comboLabel = "ФУЛЛ-ХАУС!";
  } else if (top === 3) {
    comboAdd = 0.65;
    comboLabel = "ТРОЙКА!";
  } else if (top === 2 && sec === 2) {
    comboAdd = 0.45;
    comboLabel = "2 ПАРЫ";
  } else if (top === 2) {
    comboAdd = 0.25;
    comboLabel = "ПАРА";
  }

  const sortedU = [...uniqueVals].sort((a, b) => a - b);
  let bestSeq = 1;
  let curSeq = 1;
  for (let i = 1; i < sortedU.length; i++) {
    if (sortedU[i] === sortedU[i - 1] + 1) {
      curSeq++;
      if (curSeq > bestSeq) bestSeq = curSeq;
    } else {
      curSeq = 1;
    }
  }
  if (bestSeq >= 4 && 1.05 > comboAdd) {
    comboAdd = 1.05;
    comboLabel = `СТРИТ ${bestSeq}!`;
  } else if (bestSeq === 3 && 0.50 > comboAdd) {
    comboAdd = 0.50;
    comboLabel = "ЛЕСЕНКА";
  }

  comboAdd *= 1 + comboLvl * 0.20;
  if (hasAstral && comboAdd > 0) {
    comboAdd *= 1.65;
  }

  // Глобальная аддитивная корзина (комбо + столкновения + трещина ширмы)
  const clashAdd = Math.min(5, diceHits) * clashLvl * 0.07;
  const veilAdd = runeCount * chrVeil * 0.16;
  const globalMul = 1.0 + comboAdd + clashAdd + veilAdd;

  // Защита боссов (стимулирует подбор веток, не блокирует прохождение)
  let bossMit = 1.0;
  if (mon.isBoss) {
    if (save.floor === 10 && !hasPierce && critCount === 0) bossMit = 0.78;
    else if (save.floor === 15 && !hasPierce) bossMit = 0.72;
    else if (save.floor === 20 && critCount === 0 && comboAdd === 0) bossMit = 0.75;
    else if (save.floor === 25 && runeCount === 0 && !hasAstral) bossMit = 0.75;
  }

  const totalDamage = Math.max(1, Math.round(rollSum * globalMul * chrPower * eventDmgMul * bossMit));
  const finalExplodeDmg = explodeTotalDmg > 0 ? Math.max(1, Math.round(explodeTotalDmg * chrPower * eventDmgMul)) : 0;

  // Молния Архимага
  let lightningDmg = 0;
  if (boltLvl > 0 && manaGain > 0) {
    save.manaCharges = (save.manaCharges || 0) + manaGain;
    if (save.manaCharges >= 5) {
      save.manaCharges -= 5;
      const boltMul = 1.1 + boltLvl * 0.28;
      lightningDmg = Math.max(2, Math.round((totalDamage / bossMit) * boltMul));
    }
  }

  // Эхо Хроники
  const echoLvl = save.chronicleUpg.chr_echo || 0;
  const triggerEcho = echoLvl > 0 && Math.random() < Math.min(0.75, echoLvl * 0.15);
  const echoDmg = triggerEcho ? Math.max(1, Math.round(totalDamage * 0.75)) : 0;

  const isAllOnes = n >= 2 && fumbleCount === n;
  const isCritAndFumble = critCount > 0 && fumbleCount > 0;
  const isCrush = (clashLvl > 0 || heavyCount > 0) && diceHits >= 2 && heavyCount > 0;

  let topTag = "";
  if (isCritAndFumble) topTag = "КРИТ + ПРОВАЛ!";
  else if (critCount > 0) topTag = "КРИТ!";
  else if (comboLabel) topTag = comboLabel;
  else if (isCrush) topTag = "ТАРАН";
  else if (runeCount > 0) topTag = "КРУГ СИЛЫ";

  return {
    damage: totalDamage,
    explodeDmg: finalExplodeDmg,
    lightningDmg,
    echoDmg,
    bonusGold,
    bloodstoneStoleRoll,
    hasCrit: critCount > 0,
    hasFumble: fumbleCount > 0 && critCount === 0,
    isCritAndFumble,
    isAllOnes,
    isCrush,
    aetherShifted,
    runeCount,
    comboLabel,
    topTag
  };
}

// --- ОЧЕРЕДЬ РЕПЛИК МАСТЕРА (НИ ОДНА СЮЖЕТНАЯ ФРАЗА НЕ ПРОПАДЁТ!) ---
class DungeonMasterUI {
  constructor({ barEl, textEl, moodEl, nextBadgeEl, audio }) {
    this.barEl = barEl;
    this.textEl = textEl;
    this.moodEl = moodEl;
    this.nextBadgeEl = nextBadgeEl;
    this.audio = audio;

    this.queue = [];
    this.current = null;
    this.charIdx = 0;
    this.typeTimer = null;
    this.lastCasualTime = 0;
    this.lastText = "";
    this.lockedByPriority = false;
  }

  _updateBadge() {
    if (!this.nextBadgeEl) return;
    if (this.queue.length > 0) {
      this.nextBadgeEl.style.display = "inline-flex";
      this.nextBadgeEl.textContent = this.queue.length > 1 ? `далее (${this.queue.length}) ▶` : "далее ▶";
    } else {
      this.nextBadgeEl.style.display = "none";
    }
  }

  _startItem(item) {
    clearInterval(this.typeTimer);
    this.current = item;
    this.charIdx = 0;
    this.lockedByPriority = !!item.priority;
    this.lastText = item.text;
    this.textEl.textContent = "";

    const mood = item.mood || "narrative";
    this.barEl.className = `dm-bar mood-${mood}` + (this.queue.length > 0 ? " has-more" : "");
    this.moodEl.className = `dm-avatar mood-${mood}`;
    this._updateBadge();

    this.typeTimer = setInterval(() => {
      if (!this.current || this.charIdx >= this.current.text.length) {
        clearInterval(this.typeTimer);
        this.typeTimer = null;
        return;
      }
      const step = this.current.text.length > 95 ? 2 : 1;
      const ch = this.current.text.charCodeAt(this.charIdx);
      this.charIdx = Math.min(this.current.text.length, this.charIdx + step);
      this.textEl.textContent = this.current.text.slice(0, this.charIdx);

      if (this.charIdx % 3 === 0 && ch > 32) {
        this.audio.playDMSyllable(mood, ch);
      }
    }, 22);
  }

  // Показать сюжетную последовательность (каждая реплика ждёт тапа, ничего не обрывается!)
  saySequence(items) {
    if (!Array.isArray(items) || items.length === 0) return;
    const normalized = items.map((it) =>
      typeof it === "string"
        ? { text: it, mood: "narrative", priority: true }
        : { text: it.text, mood: it.mood || "narrative", priority: true }
    );

    if (this.lockedByPriority && this.current) {
      this.queue.push(...normalized);
      this.barEl.classList.add("has-more");
      this._updateBadge();
    } else {
      const first = normalized.shift();
      this.queue = normalized;
      this._startItem(first);
    }
  }

  say(text, mood = "narrative", priority = false) {
    if (!text) return;
    if (priority) {
      this.saySequence([{ text, mood, priority: true }]);
      return;
    }
    // Обычные реплики в бою никогда не затирают непрочитанные сюжетные!
    if (this.lockedByPriority || this.queue.length > 0) return;
    const now = performance.now();
    if (now - this.lastCasualTime < 2200) return;
    this.lastCasualTime = now;
    this._startItem({ text, mood, priority: false });
  }

  sayFromPool(pool, mood = "narrative", priority = false) {
    const line = pickNonRepeat(pool, this.lastText);
    this.say(line, mood, priority);
  }

  // Сброс блокировки приоритета, когда игрок делает новый бросок (если очередь уже пуста!)
  onPlayerAction() {
    if (this.queue.length === 0 && !this.typeTimer) {
      this.lockedByPriority = false;
    }
  }

  handleTap() {
    if (this.typeTimer && this.current) {
      clearInterval(this.typeTimer);
      this.typeTimer = null;
      this.charIdx = this.current.text.length;
      this.textEl.textContent = this.current.text;
      return;
    }
    if (this.queue.length > 0) {
      const next = this.queue.shift();
      this._startItem(next);
    } else {
      this.lockedByPriority = false;
      this.barEl.classList.remove("has-more");
      this._updateBadge();
    }
  }
}

// --- СОСТОЯНИЕ И DOM ---
const audio = new AudioEngine();
const storage = new StorageManager();

let save = normalizeSave(storage.loadLocal());
audio.setMuted(save.muted);

let isRolling = false;
let pendingPoolSync = false;
let watchdogTimer = null;
let activeDrawer = null; // null | "forge" | "talents" | "chronicle"
let activeEvent = null;
let lastVisualKey = "";

const ui = {
  goldVal: document.getElementById("gold-val"),
  shardsPill: document.getElementById("shards-pill"),
  shardsVal: document.getElementById("shards-val"),
  helpBtn: document.getElementById("help-btn"),
  muteBtn: document.getElementById("mute-btn"),

  stage2dCanvas: document.getElementById("stage2d-canvas"),
  chapterLabel: document.getElementById("chapter-label"),
  floorLabel: document.getElementById("floor-label"),
  floorPrevBtn: document.getElementById("floor-prev-btn"),
  floorNextBtn: document.getElementById("floor-next-btn"),
  bossChallengeBtn: document.getElementById("boss-challenge-btn"),
  manaPill: document.getElementById("mana-pill"),
  buffPill: document.getElementById("buff-pill"),
  bossTimerPill: document.getElementById("boss-timer-pill"),
  monsterName: document.getElementById("monster-name"),
  monsterProgressTag: document.getElementById("monster-progress-tag"),
  monsterHpFill: document.getElementById("monster-hp-fill"),
  monsterHpText: document.getElementById("monster-hp-text"),
  monsterReward: document.getElementById("monster-reward"),

  dmBar: document.getElementById("dm-bar"),
  dmAvatar: document.getElementById("dm-avatar"),
  dmText: document.getElementById("dm-text"),
  dmNextBadge: document.getElementById("dm-next-badge"),

  swipeHint: document.getElementById("swipe-hint"),
  rollBtn: document.getElementById("roll-btn"),
  tabForge: document.getElementById("tab-forge"),
  tabTalents: document.getElementById("tab-talents"),
  tabChronicle: document.getElementById("tab-chronicle"),
  dotForge: document.getElementById("dot-forge"),
  dotTalents: document.getElementById("dot-talents"),
  dotChronicle: document.getElementById("dot-chronicle"),

  drawer: document.getElementById("drawer"),
  drawerTitle: document.getElementById("drawer-title"),
  drawerBody: document.getElementById("drawer-body"),
  drawerClose: document.getElementById("drawer-close"),

  eventModal: document.getElementById("event-modal"),
  eventTitle: document.getElementById("event-title"),
  eventDesc: document.getElementById("event-desc"),
  eventChoices: document.getElementById("event-choices"),

  helpModal: document.getElementById("help-modal"),
  helpClose: document.getElementById("help-close")
};

const stage2d = new BattleStage2D(ui.stage2dCanvas);
const dm = new DungeonMasterUI({
  barEl: ui.dmBar,
  textEl: ui.dmText,
  moodEl: ui.dmAvatar,
  nextBadgeEl: ui.dmNextBadge,
  audio
});

function canAffordForge() {
  if (save.dice.length < MAX_DICE && save.gold >= getNextSlotCost()) return true;
  for (const d of save.dice) {
    const ec = getEvolveCost(d);
    if (typeof ec === "number" && save.gold >= ec) return true;
    const nextMats = (MATERIAL_META[d.material] && MATERIAL_META[d.material].next) || [];
    for (const nm of nextMats) {
      const rc = getReforgeCost(d, nm);
      if (typeof rc === "number" && save.gold >= rc) return true;
    }
  }
  return false;
}

function canAffordTalents() {
  for (const t of ALL_TALENTS) {
    const lvl = save.talents[t.id] || 0;
    if (lvl < t.maxLvl && save.gold >= getTalentCost(t, lvl)) return true;
  }
  return false;
}

function canAffordChronicle() {
  if (getPendingShards() > 0) return true;
  for (const u of CHRONICLE_UPGRADES) {
    const lvl = save.chronicleUpg[u.id] || 0;
    if (lvl < u.maxLvl && save.shards >= getChronicleCost(u, lvl)) return true;
  }
  return false;
}

function syncVisuals() {
  const ch = getChapterForFloor(save.floor);
  const mon = getMonsterForFloor(save.floor);
  const rLabel = `×${getRuneMult().toFixed(2).replace(/\.?0+$/, "")}`;
  const key = `${ch.id}_${rLabel}`;

  if (key !== lastVisualKey) {
    lastVisualKey = key;
    tray.setChapter(ch, rLabel);
    audio.setChapterAmbient(ch.id);
  }
  if (save.floor === 30 && save.boss30Phase2) {
    tray.setGravity(-18);
  }
  tray.setRuneRadiusScale((save.talents.mage_circle || 0) >= 3 ? 1.22 : 1.0);
  stage2d.setScene(ch.id, mon);
}

function syncDicePoolSafely() {
  if (isRolling) pendingPoolSync = true;
  else {
    pendingPoolSync = false;
    tray.setDicePool(save.dice);
  }
}

function renderHUD() {
  const ch = getChapterForFloor(save.floor);
  const mon = getMonsterForFloor(save.floor);

  ui.goldVal.textContent = formatNum(save.gold);
  ui.muteBtn.textContent = audio.muted ? "🔇" : "🔊";

  const showShards = save.shards > 0 || save.chronicles > 0 || save.maxFloor >= 15;
  ui.shardsPill.style.display = showShards ? "flex" : "none";
  ui.shardsVal.textContent = formatNum(save.shards);

  ui.chapterLabel.textContent = `${ch.num} • ${ch.name}`;
  ui.chapterLabel.style.color = ch.accent;
  ui.floorLabel.textContent = `Эт. ${save.floor}`;
  ui.floorPrevBtn.disabled = save.floor <= 1;
  ui.floorNextBtn.disabled = save.floor >= save.maxFloor;

  const showBossBtn =
    save.bossPendingFloor > 0 && save.floor !== save.bossPendingFloor && save.bossPendingFloor <= save.maxFloor;
  ui.bossChallengeBtn.style.display = showBossBtn ? "inline-flex" : "none";

  const hasBolt = (save.talents.mage_bolt || 0) > 0;
  ui.manaPill.style.display = hasBolt ? "inline-flex" : "none";
  if (hasBolt) ui.manaPill.textContent = `⚡ ${save.manaCharges || 0}/5`;

  // Активные баффы от D&D-событий
  const buffParts = [];
  if ((save.buffFuryRolls || 0) > 0) buffParts.push(`🔥 +75% (${save.buffFuryRolls})`);
  if ((save.buffCritRolls || 0) > 0) buffParts.push(`🧪 Крит (${save.buffCritRolls})`);
  if ((save.bossPrepBonus || 0) > 0) buffParts.push(`📜 +${save.bossPrepBonus} ход босс`);
  if (buffParts.length > 0) {
    ui.buffPill.style.display = "inline-flex";
    ui.buffPill.textContent = buffParts[0];
  } else {
    ui.buffPill.style.display = "none";
  }

  if (mon.isBoss) {
    ui.bossTimerPill.style.display = "inline-flex";
    ui.bossTimerPill.textContent = `⏳ ${save.bossRollsLeft} • ${mon.bossTrait}`;
    ui.bossTimerPill.classList.toggle("danger", save.bossRollsLeft <= 2);
  } else {
    ui.bossTimerPill.style.display = "none";
  }

  ui.monsterName.textContent = mon.name;
  ui.monsterProgressTag.textContent = mon.isBoss ? "БОСС" : `${save.killsOnFloor}/3`;
  ui.monsterProgressTag.className = "m-tag" + (mon.isBoss ? " boss" : "");

  const pct = Math.max(0, Math.min(100, (save.monsterHp / Math.max(1, save.monsterMaxHp)) * 100));
  ui.monsterHpFill.style.width = `${pct}%`;
  ui.monsterHpFill.classList.toggle("boss", mon.isBoss);
  ui.monsterHpText.textContent = `${formatNum(save.monsterHp)} / ${formatNum(save.monsterMaxHp)}`;
  ui.monsterReward.textContent = `+${formatNum(getGoldReward(save.floor))} 🪙`;

  ui.tabTalents.style.display = save.maxFloor >= 2 || save.totalGoldEarned >= 18 ? "flex" : "none";
  ui.tabChronicle.style.display = save.maxFloor >= 15 || save.chronicles > 0 ? "flex" : "none";

  ui.dotForge.style.display = canAffordForge() ? "block" : "none";
  ui.dotTalents.style.display = canAffordTalents() ? "block" : "none";
  ui.dotChronicle.style.display = canAffordChronicle() ? "block" : "none";

  ui.rollBtn.disabled = isRolling || !!activeEvent;
  ui.rollBtn.textContent = isRolling ? "БРОСОК..." : "БРОСИТЬ КОСТИ";

  if (activeDrawer) renderDrawerContent();
}

// --- ВЫДВИЖНАЯ ПАНЕЛЬ (КУЗНИЦА С ВЕТКАМИ МАТЕРИАЛОВ / ТАЛАНТЫ / ХРОНИКА) ---
function openDrawer(tab) {
  audio.unlock();
  audio.haptic("light");
  if (activeDrawer === tab) {
    closeDrawer();
    return;
  }
  activeDrawer = tab;
  ui.tabForge.classList.toggle("active", tab === "forge");
  ui.tabTalents.classList.toggle("active", tab === "talents");
  ui.tabChronicle.classList.toggle("active", tab === "chronicle");
  renderDrawerContent();
  ui.drawer.classList.add("open");
}

function closeDrawer() {
  activeDrawer = null;
  ui.tabForge.classList.remove("active");
  ui.tabTalents.classList.remove("active");
  ui.tabChronicle.classList.remove("active");
  ui.drawer.classList.remove("open");
}

function renderDrawerContent() {
  if (activeDrawer === "forge") {
    ui.drawerTitle.textContent = `КУЗНИЦА (${save.dice.length}/${MAX_DICE})`;
    let html = "";

    if (save.dice.length < MAX_DICE) {
      const slotCost = getNextSlotCost();
      const canBuy = save.gold >= slotCost;
      html += `
        <div class="upg-row highlight">
          <div class="upg-info">
            <div class="upg-title">+ Новая кость (d4 • Дуб)</div>
            <div class="upg-desc">Добавь в мешочек и выкуй в любую из 3 веток материалов.</div>
          </div>
          <button class="buy-btn" data-act="buy_slot" ${canBuy ? "" : "disabled"}>${formatNum(slotCost)} 🪙</button>
        </div>
      `;
    }

    save.dice.forEach((d, idx) => {
      const dm = DICE_META[d.type];
      const mm = MATERIAL_META[d.material];

      // Кнопка Огранки (грани)
      const fIdx = DICE_TYPES.indexOf(d.type);
      const nextFaceKey = fIdx < DICE_TYPES.length - 1 ? DICE_TYPES[fIdx + 1] : null;
      const evCost = getEvolveCost(d);

      let evBtnHtml = `<button class="mini-buy" disabled>Грани: МАКС</button>`;
      if (nextFaceKey) {
        if (evCost && evCost.locked) {
          evBtnHtml = `<button class="mini-buy" disabled>${DICE_META[nextFaceKey].label} (Хроника ${evCost.needChronicle}+)</button>`;
        } else {
          evBtnHtml = `<button class="mini-buy" data-act="evolve" data-id="${d.id}" ${save.gold >= evCost ? "" : "disabled"}>
            Грани → ${DICE_META[nextFaceKey].label} <span>${formatNum(evCost)} 🪙</span>
          </button>`;
        }
      }

      // Кнопки перековки материала (1 кнопка или развилка на 3 ветки для Дуба!)
      const nextMats = mm.next || [];
      let matBlockHtml = "";
      if (nextMats.length > 1) {
        const branchBtns = nextMats
          .map((mk) => {
            const tm = MATERIAL_META[mk];
            const br = BRANCH_LABELS[tm.branch] || { color: "#f3cd66" };
            const cost = getReforgeCost(d, mk);
            const canBuy = typeof cost === "number" && save.gold >= cost;
            return `
              <button class="branch-btn" data-act="reforge" data-id="${d.id}" data-mat="${mk}" ${canBuy ? "" : "disabled"} style="border-color:${br.color}66">
                <div class="br-top"><span class="die-dot" style="background:${tm.swatch}"></span>${tm.name}</div>
                <div class="br-fx" style="color:${br.color}">${tm.effectName}</div>
                <div class="br-cost">${formatNum(cost)} 🪙</div>
              </button>
            `;
          })
          .join("");
        matBlockHtml = `
          <div class="branch-label">Выбери ветку перековки:</div>
          <div class="branch-grid">${branchBtns}</div>
        `;
      } else if (nextMats.length === 1) {
        const mk = nextMats[0];
        const tm = MATERIAL_META[mk];
        const cost = getReforgeCost(d, mk);
        let btnHtml;
        if (cost && cost.locked) {
          btnHtml = `<button class="mini-buy" disabled>→ ${tm.name} (Хроника ${cost.needChronicle}+)</button>`;
        } else {
          btnHtml = `<button class="mini-buy" data-act="reforge" data-id="${d.id}" data-mat="${mk}" ${save.gold >= cost ? "" : "disabled"}>
            → ${tm.name} <span>${formatNum(cost)} 🪙</span>
          </button>`;
        }
        matBlockHtml = `<div class="die-card-btns">${evBtnHtml}${btnHtml}</div>`;
      } else {
        matBlockHtml = `<div class="die-card-btns">${evBtnHtml}<button class="mini-buy" disabled>Материал: МАКС</button></div>`;
      }

      html += `
        <div class="die-card">
          <div class="die-card-head">
            <span class="die-dot" style="background:${mm.swatch}"></span>
            <b>#${idx + 1} ${dm.label} • ${mm.name}</b>
            <span class="die-fx-pill">${mm.effectName}</span>
          </div>
          <div class="die-card-desc">${mm.bonusShort}</div>
          ${nextMats.length > 1 ? `<div class="die-card-single">${evBtnHtml}</div>` : ""}
          ${matBlockHtml}
        </div>
      `;
    });

    ui.drawerBody.innerHTML = html;
  } else if (activeDrawer === "talents") {
    ui.drawerTitle.textContent = "ТАЛАНТЫ ПРИКЛЮЧЕНЦА";
    ui.drawerBody.innerHTML = TALENT_PATHS.map((path) => {
      const nodesHtml = path.nodes
        .map((n) => {
          const lvl = save.talents[n.id] || 0;
          const maxed = lvl >= n.maxLvl;
          const cost = getTalentCost(n, lvl);
          const canBuy = !maxed && save.gold >= cost;
          return `
            <div class="upg-row">
              <div class="upg-info">
                <div class="upg-title" style="color:${path.accent}">${n.name} <span class="lvl-tag">ур. ${lvl}/${n.maxLvl}</span></div>
                <div class="upg-desc">${n.desc(lvl)}</div>
              </div>
              <button class="buy-btn" data-act="talent" data-id="${n.id}" ${canBuy ? "" : "disabled"}>
                ${maxed ? "МАКС" : formatNum(cost) + " 🪙"}
              </button>
            </div>
          `;
        })
        .join("");
      return `<div class="path-head" style="color:${path.accent}">${path.name}</div>${nodesHtml}`;
    }).join("");
  } else if (activeDrawer === "chronicle") {
    ui.drawerTitle.textContent = `НОВАЯ ХРОНИКА (Цикл ${save.chronicles})`;
    const pending = getPendingShards();
    const nextUnlock =
      save.chronicles === 0
        ? "Первая Хроника откроет <b>материалы 3-го тира</b> (Метеорит, Гелиотроп, Астрал) и <b>4D Тессеракт</b>!"
        : save.chronicles === 1
          ? "Вторая Хроника откроет <b>5D Сингулярность</b>!"
          : "Все запретные грани и материалы открыты — усиливай Память Кампаний.";

    let html = `
      <div class="ascend-box">
        <div class="ascend-info">
          Начать поход заново с 1 этажа за <b>+${formatNum(pending)} ✦ Хроно-осколков</b>.<br/>
          ${nextUnlock}
        </div>
        <button class="ascend-btn" data-act="do_chronicle" ${pending > 0 ? "" : "disabled"}>
          ${pending > 0 ? `НАЧАТЬ ХРОНИКУ (+${formatNum(pending)} ✦)` : "Одолей босса 15 этажа"}
        </button>
      </div>
    `;

    html += CHRONICLE_UPGRADES.map((u) => {
      const lvl = save.chronicleUpg[u.id] || 0;
      const maxed = lvl >= u.maxLvl;
      const cost = getChronicleCost(u, lvl);
      const canBuy = !maxed && save.shards >= cost;
      return `
        <div class="upg-row">
          <div class="upg-info">
            <div class="upg-title" style="color:#d8b4fe">${u.name} <span class="lvl-tag">${lvl}/${u.maxLvl}</span></div>
            <div class="upg-desc">${u.desc(lvl)}</div>
          </div>
          <button class="buy-btn shard-btn" data-act="chr_upg" data-id="${u.id}" ${canBuy ? "" : "disabled"}>
            ${maxed ? "МАКС" : formatNum(cost) + " ✦"}
          </button>
        </div>
      `;
    }).join("");

    ui.drawerBody.innerHTML = html;
  }
}

ui.drawerBody.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-act]");
  if (!btn || btn.disabled) return;
  audio.unlock();
  const act = btn.dataset.act;

  if (act === "buy_slot") {
    const cost = getNextSlotCost();
    if (save.gold < cost || save.dice.length >= MAX_DICE) return;
    save.gold -= cost;
    save.dice.push({ id: save.nextDieId++, type: "d4", material: "wood" });
    audio.playUpgrade();
    syncDicePoolSafely();
    storage.save(save);
    renderHUD();
  } else if (act === "evolve") {
    const die = save.dice.find((d) => String(d.id) === btn.dataset.id);
    if (!die) return;
    const cost = getEvolveCost(die);
    if (typeof cost !== "number" || save.gold < cost) return;
    save.gold -= cost;
    const nextType = DICE_TYPES[DICE_TYPES.indexOf(die.type) + 1];
    die.type = nextType;

    if (nextType === "d36" || nextType === "d64") {
      audio.playAscend();
      if (!save.seenHypers.includes(nextType)) {
        save.seenHypers.push(nextType);
        dm.saySequence(DM_LINES.hyperForge[nextType]);
      }
    } else {
      audio.playUpgrade();
    }
    syncDicePoolSafely();
    storage.save(save);
    renderHUD();
  } else if (act === "reforge") {
    const die = save.dice.find((d) => String(d.id) === btn.dataset.id);
    const targetMat = btn.dataset.mat;
    if (!die || !targetMat || !MATERIAL_META[targetMat]) return;
    const cost = getReforgeCost(die, targetMat);
    if (typeof cost !== "number" || save.gold < cost) return;
    save.gold -= cost;
    die.material = targetMat;

    if (MATERIAL_META[targetMat].tier === 3) audio.playAscend();
    else audio.playUpgrade();

    if (!save.seenMaterials.includes(targetMat) && DM_LINES.materialForge[targetMat]) {
      save.seenMaterials.push(targetMat);
      dm.say(DM_LINES.materialForge[targetMat], MATERIAL_META[targetMat].tier >= 2 ? "awe" : "hype", true);
    }

    syncDicePoolSafely();
    storage.save(save);
    renderHUD();
  } else if (act === "talent") {
    const node = ALL_TALENTS.find((n) => n.id === btn.dataset.id);
    if (!node) return;
    const lvl = save.talents[node.id] || 0;
    const cost = getTalentCost(node, lvl);
    if (lvl >= node.maxLvl || save.gold < cost) return;
    save.gold -= cost;
    save.talents[node.id] = lvl + 1;
    audio.playUpgrade();
    syncVisuals();
    storage.save(save);
    renderHUD();
  } else if (act === "chr_upg") {
    const upg = CHRONICLE_UPGRADES.find((u) => u.id === btn.dataset.id);
    if (!upg) return;
    const lvl = save.chronicleUpg[upg.id] || 0;
    const cost = getChronicleCost(upg, lvl);
    if (lvl >= upg.maxLvl || save.shards < cost) return;
    save.shards -= cost;
    save.chronicleUpg[upg.id] = lvl + 1;
    audio.playAscend();
    storage.save(save);
    renderHUD();
  } else if (act === "do_chronicle") {
    const gain = getPendingShards();
    if (gain <= 0) return;
    clearTimeout(watchdogTimer);
    isRolling = false;
    pendingPoolSync = false;

    audio.playAscend();
    const keepShards = save.shards + gain;
    const keepUpg = { ...save.chronicleUpg };
    const keepChronicles = (save.chronicles || 0) + 1;
    const keepMuted = save.muted;
    const startGold = (keepUpg.chr_gold || 0) * 32;

    save = createInitialSave();
    save.shards = keepShards;
    save.chronicleUpg = keepUpg;
    save.chronicles = keepChronicles;
    save.muted = keepMuted;
    save.gold = startGold;

    lastVisualKey = "";
    syncVisuals();
    tray.setDicePool(save.dice);
    tray.celebrateBurst();
    storage.save(save);
    renderHUD();
    closeDrawer();
    dm.sayFromPool(DM_LINES.chronicleStart, "awe", true);
  }
});

// --- ИНТЕРАКТИВНЫЕ D&D-СОБЫТИЯ ОТ МАСТЕРА ---
function maybeTriggerEvent() {
  if (activeEvent || activeDrawer) return false;
  if (save.floor < 2 || save.floor % 5 === 0) return false;
  if ((save.killsSinceEvent || 0) < 4) return false;

  save.killsSinceEvent = 0;
  const pool = DND_EVENTS.filter((ev) => ev.id !== save.lastEventId);
  const picked = pool[Math.floor(Math.random() * pool.length)] || DND_EVENTS[0];
  save.lastEventId = picked.id;
  activeEvent = picked;

  audio.playEvent();
  ui.eventTitle.textContent = picked.title;
  ui.eventDesc.textContent = picked.dmIntro;
  ui.eventChoices.innerHTML = picked.choices
    .map(
      (c, idx) => `
        <button class="event-choice-btn" data-idx="${idx}">
          <div class="ec-label">${c.label}</div>
          <div class="ec-desc">${c.desc}</div>
        </button>
      `
    )
    .join("");
  ui.eventModal.classList.add("open");
  renderHUD();
  return true;
}

ui.eventChoices.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-idx]");
  if (!btn || !activeEvent) return;
  audio.unlock();
  const choice = activeEvent.choices[Number(btn.dataset.idx)];
  if (!choice) return;

  const baseG = getGoldReward(save.floor);
  let dmText = "";
  let dmMood = "narrative";

  if (choice.kind === "gamble_gold") {
    const stake = Math.floor(save.gold * 0.2);
    if (Math.random() < 0.65) {
      const win = Math.max(Math.round(baseG * 1.1), stake * 2);
      save.gold += win;
      save.totalGoldEarned += win;
      stage2d.triggerGoldBurst(`+${formatNum(win)} 🪙`, 14);
      audio.playKill(false);
      dmText = `Невероятно, но гоблин не соврал! Ты в плюсе на +${formatNum(win)} золота.`;
      dmMood = "hype";
    } else {
      save.gold = Math.max(0, save.gold - stake);
      audio.playBossAttack();
      dmText = stake > 0
        ? `В мешке оказалась дохлая репа. Гоблин испарился вместе с твоими ${formatNum(stake)} монетами. Классика!`
        : "Гоблин заглянул в твой пустой кошелёк, вздохнул и сбежал из жалости.";
      dmMood = "mock";
    }
  } else if (choice.kind === "safe_gold") {
    const g = Math.max(2, Math.round(baseG * 0.25));
    save.gold += g; save.totalGoldEarned += g;
    stage2d.triggerGoldBurst(`+${formatNum(g)} 🪙`, 6);
    audio.playUpgrade();
    dmText = `Осторожный выбор: +${formatNum(g)} золота без лишних приключений.`;
  } else if (choice.kind === "medium_gold") {
    const g = Math.max(4, Math.round(baseG * 0.65));
    save.gold += g; save.totalGoldEarned += g;
    stage2d.triggerGoldBurst(`+${formatNum(g)} 🪙`, 10);
    audio.playUpgrade();
    dmText = `Надёжный карманный доход: +${formatNum(g)} золота.`;
  } else if (choice.kind === "big_gold") {
    const g = Math.max(6, Math.round(baseG * 0.95));
    save.gold += g; save.totalGoldEarned += g;
    stage2d.triggerGoldBurst(`+${formatNum(g)} 🪙`, 12);
    audio.playKill(false);
    dmText = `Ну и жадность... ладно, +${formatNum(g)} золота твои.`;
    dmMood = "mock";
  } else if (choice.kind === "buff_fury") {
    save.buffFuryRolls = (save.buffFuryRolls || 0) + 3;
    audio.playAscend();
    tray.pulseRune(1.5);
    dmText = "Алтарь вспыхнул! Следующие 3 броска бьют на +75% сильнее.";
    dmMood = "hype";
  } else if (choice.kind === "buff_crit") {
    save.buffCritRolls = (save.buffCritRolls || 0) + 4;
    audio.playAscend();
    tray.pulseRune(1.4);
    dmText = "Кости пропитались алхимией! 4 броска с диким шансом крита и +40% урона.";
    dmMood = "hype";
  } else if (choice.kind === "free_evolve") {
    const maxAllowedIdx = save.chronicles >= 2 ? 7 : save.chronicles >= 1 ? 6 : 5;
    const candidates = save.dice
      .filter((d) => DICE_TYPES.indexOf(d.type) < maxAllowedIdx)
      .sort((a, b) => DICE_TYPES.indexOf(a.type) - DICE_TYPES.indexOf(b.type));
    if (candidates.length > 0) {
      const target = candidates[0];
      const oldL = DICE_META[target.type].label;
      target.type = DICE_TYPES[DICE_TYPES.indexOf(target.type) + 1];
      const newL = DICE_META[target.type].label;
      syncDicePoolSafely();
      audio.playAscend();
      dmText = `Бесплатная огранка! Кость ${oldL} стала ${newL}. Можешь поблагодарить безымянного кузнеца.`;
      dmMood = "hype";
    } else {
      const g = Math.max(8, Math.round(baseG * 1.2));
      save.gold += g; save.totalGoldEarned += g;
      stage2d.triggerGoldBurst(`+${formatNum(g)} 🪙`, 14);
      audio.playKill(false);
      dmText = `Твои кости и так на пределе — забирай +${formatNum(g)} золота компенсации!`;
      dmMood = "awe";
    }
  } else if (choice.kind === "chest_gamble") {
    if (Math.random() < 0.70) {
      const g = Math.max(8, Math.round(baseG * 1.5));
      save.gold += g; save.totalGoldEarned += g;
      stage2d.triggerGoldBurst(`+${formatNum(g)} 🪙`, 16);
      audio.playKill(false);
      dmText = `Замок поддался! Внутри +${formatNum(g)} золота и ни одного мимика.`;
      dmMood = "hype";
    } else {
      const loss = Math.floor(save.gold * 0.15);
      save.gold = Math.max(0, save.gold - loss);
      audio.playBossAttack();
      dmText = `Щёлк! Игла-ловушка и минус ${formatNum(loss)} золота. Я же говорил «почти обещал»!`;
      dmMood = "mock";
    }
  } else if (choice.kind === "chest_safe") {
    const g = Math.max(3, Math.round(baseG * 0.4));
    save.gold += g; save.totalGoldEarned += g;
    if ((save.talents.mage_bolt || 0) > 0) save.manaCharges = 5;
    stage2d.triggerGoldBurst(`+${formatNum(g)} 🪙`, 8);
    audio.playUpgrade();
    dmText = `Аккуратная работа: +${formatNum(g)} золота` + ((save.talents.mage_bolt || 0) > 0 ? " и полная Сфера Маны!" : ".");
  } else if (choice.kind === "boss_prep") {
    save.bossPrepBonus = Math.min(4, (save.bossPrepBonus || 0) + 2);
    audio.playUpgrade();
    dmText = "Заметки изучены! В следующем бою с боссом у тебя будет +2 лишних броска.";
    dmMood = "hype";
  }

  activeEvent = null;
  ui.eventModal.classList.remove("open");
  if (dmText) dm.say(dmText, dmMood, true);
  storage.save(save);
  renderHUD();
});

// --- ПЕРЕХОД ПО ЭТАЖАМ ---
function goToFloor(targetFloor, announceBoss = true) {
  save.floor = Math.max(1, Math.min(save.maxFloor, targetFloor));
  save.killsOnFloor = 0;
  save.boss30Phase2 = false;
  save.bloodstoneUsedThisBoss = false;

  const mon = getMonsterForFloor(save.floor);
  save.monsterHp = mon.hp;
  save.monsterMaxHp = mon.hp;

  if (mon.isBoss) {
    save.bossRollsLeft = mon.bossRolls + (save.bossPrepBonus || 0);
    save.bossPrepBonus = 0;
    if (save.bossPendingFloor === save.floor) save.bossPendingFloor = 0;
  } else {
    save.bossRollsLeft = 0;
  }

  const ch = getChapterForFloor(save.floor);
  if (!save.seenChapters.includes(ch.id)) {
    save.seenChapters.push(ch.id);
    dm.saySequence(ch.introSeq);
  } else if (mon.isBoss && announceBoss && DM_LINES.bossEnter[save.floor]) {
    dm.saySequence(DM_LINES.bossEnter[save.floor]);
  }

  lastVisualKey = "";
  syncVisuals();
  storage.save(save);
  renderHUD();
}

// --- БОЕВОЙ ЦИКЛ (ТОЛЬКО ОСОЗНАННЫЕ БРОСКИ, БЕЗ АВТО-СПАМА) ---
function triggerRoll(dirX, dirZ, power) {
  if (isRolling || activeEvent) return;
  clearTimeout(watchdogTimer);
  dm.onPlayerAction();

  if (ui.swipeHint) ui.swipeHint.style.opacity = "0";
  isRolling = true;
  renderHUD();
  tray.throwDice(dirX, dirZ, power);

  watchdogTimer = setTimeout(() => {
    if (isRolling) {
      isRolling = false;
      if (pendingPoolSync) {
        pendingPoolSync = false;
        tray.setDicePool(save.dice);
      }
      renderHUD();
    }
  }, 4600);
}

function handleMonsterDeath(mon, wasClutchBossWin) {
  const goldGain = getGoldReward(save.floor);
  save.gold += goldGain;
  save.totalGoldEarned += goldGain;
  audio.playKill(mon.isBoss);
  stage2d.triggerKill(`+${formatNum(goldGain)} 🪙`);

  if (mon.isBoss) {
    tray.celebrateBurst();
    const defeatedFloor = save.floor;

    // Формируем последовательную очередь реплик Мастера (босс-финал -> интро новой главы), ничего не обрывается!
    const seq = [];
    if (wasClutchBossWin) {
      seq.push({ mood: "hype", text: pickNonRepeat(DM_LINES.bossClutchWin, dm.lastText) });
    }
    if (DM_LINES.bossWin[defeatedFloor]) {
      seq.push(...DM_LINES.bossWin[defeatedFloor]);
    }

    save.floor += 1;
    save.killsOnFloor = 0;
    save.boss30Phase2 = false;
    save.bloodstoneUsedThisBoss = false;
    if (save.floor > save.maxFloor) save.maxFloor = save.floor;

    const nextCh = getChapterForFloor(save.floor);
    const nextMon = getMonsterForFloor(save.floor);
    save.monsterHp = nextMon.hp;
    save.monsterMaxHp = nextMon.hp;
    save.bossRollsLeft = 0;
    save.bossPendingFloor = 0;

    if (!save.seenChapters.includes(nextCh.id)) {
      save.seenChapters.push(nextCh.id);
      seq.push(...nextCh.introSeq);
    }
    if (seq.length > 0) dm.saySequence(seq);

    setTimeout(() => {
      lastVisualKey = "";
      syncVisuals();
      renderHUD();
    }, 360);
  } else {
    save.killsOnFloor += 1;
    save.killsSinceEvent = (save.killsSinceEvent || 0) + 1;

    if (save.killsOnFloor >= 3 && save.floor === save.maxFloor) {
      save.floor += 1;
      save.killsOnFloor = 0;
      save.maxFloor = save.floor;
      save.boss30Phase2 = false;
      save.bloodstoneUsedThisBoss = false;

      const nextMon = getMonsterForFloor(save.floor);
      save.monsterHp = nextMon.hp;
      save.monsterMaxHp = nextMon.hp;
      if (nextMon.isBoss) {
        save.bossRollsLeft = nextMon.bossRolls + (save.bossPrepBonus || 0);
        save.bossPrepBonus = 0;
        if (DM_LINES.bossEnter[save.floor]) {
          dm.saySequence(DM_LINES.bossEnter[save.floor]);
        }
      } else {
        save.bossRollsLeft = 0;
      }
    } else {
      if (save.killsOnFloor >= 3) save.killsOnFloor = 0;
      save.monsterHp = mon.hp;
      save.monsterMaxHp = mon.hp;
    }

    setTimeout(() => {
      syncVisuals();
      renderHUD();
      maybeTriggerEvent();
    }, 320);
  }
}

function handleRollComplete(payload) {
  clearTimeout(watchdogTimer);
  isRolling = false;

  const mon = getMonsterForFloor(save.floor);
  const res = evaluateRoll(payload);

  tray.showBadges(payload.dice);
  if (res.hasCrit || res.runeCount > 0) {
    tray.pulseRune(res.hasCrit ? 1.45 : 0.95);
  }

  let totalDealt = res.damage;
  audio.playHit(res.hasCrit, res.isCrush);
  stage2d.triggerHit({
    damageText: `-${formatNum(res.damage)}`,
    isCrit: res.hasCrit,
    isCrush: res.isCrush,
    tag: res.topTag
  });

  // Золото от Янтаря / Ловких пальцев
  if (res.bonusGold > 0) {
    save.gold += res.bonusGold;
    save.totalGoldEarned += res.bonusGold;
    stage2d.triggerGoldBurst(`+${formatNum(res.bonusGold)} 🪙`, 7);
  }

  // Взрывной Крит Рубина / Гелиотропа
  if (res.explodeDmg > 0) {
    totalDealt += res.explodeDmg;
    setTimeout(() => {
      audio.playExplodeCrit();
      stage2d.triggerHit({
        damageText: `💥 -${formatNum(res.explodeDmg)}`,
        isExplode: true,
        tag: res.bloodstoneStoleRoll ? "ЖАТВА +1 ХОД!" : "ВЗРЫВ КРИТА"
      });
      tray.addShake(0.14);
    }, 150);
  }

  // Украденный ход Гелиотропа на боссе
  if (res.bloodstoneStoleRoll && mon.isBoss) {
    save.bossRollsLeft += 1;
  }

  // Молния Архимага
  if (res.lightningDmg > 0) {
    totalDealt += res.lightningDmg;
    setTimeout(() => {
      audio.playLightning();
      stage2d.triggerLightning(`-${formatNum(res.lightningDmg)}`);
      tray.addShake(0.16);
    }, 240);
  }

  // Эхо Хроники
  if (res.echoDmg > 0) {
    totalDealt += res.echoDmg;
    setTimeout(() => {
      audio.playHit(false, false);
      stage2d.triggerHit({
        damageText: `-${formatNum(res.echoDmg)}`,
        isEcho: true,
        tag: "ЭХО ХРОНИКИ"
      });
    }, 340);
  }

  const prevHp = save.monsterHp;
  save.monsterHp = Math.max(0, save.monsterHp - totalDealt);

  // Реакции Мастера (сначала редкие и комбинированные ситуации!)
  const isOverkill = save.monsterHp <= 0 && !mon.isBoss && totalDealt >= save.monsterMaxHp * 4.5 && save.floor >= 4;
  if (res.isAllOnes) dm.sayFromPool(DM_LINES.allOnes, "mock", false);
  else if (res.isCritAndFumble) dm.sayFromPool(DM_LINES.critAndFumble, "mock", false);
  else if (res.explodeDmg > 0) dm.sayFromPool(DM_LINES.explodeCrit, "hype", false);
  else if (res.aetherShifted) dm.sayFromPool(DM_LINES.aetherShift, "awe", false);
  else if (res.lightningDmg > 0) dm.sayFromPool(DM_LINES.lightning, "awe", false);
  else if (isOverkill) dm.sayFromPool(DM_LINES.overkill, "mock", false);
  else if (res.isCrush) dm.sayFromPool(DM_LINES.titanCrush, "hype", false);
  else if (res.hasCrit) dm.sayFromPool(DM_LINES.crit, "hype", false);
  else if (res.comboLabel) dm.sayFromPool(DM_LINES.combo, "narrative", false);
  else if (res.hasFumble) dm.sayFromPool(DM_LINES.fumble, "mock", false);

  if (save.monsterHp <= 0) {
    const wasClutch = mon.isBoss && save.bossRollsLeft === 1;
    handleMonsterDeath(mon, wasClutch);
  } else if (mon.isBoss) {
    // Финальный босс Глава VI: фаза 2 на 50% ХП!
    if (save.floor === 30 && !save.boss30Phase2 && prevHp > save.monsterMaxHp * 0.5 && save.monsterHp <= save.monsterMaxHp * 0.5) {
      save.boss30Phase2 = true;
      tray.setGravity(-18);
      tray.celebrateBurst();
      dm.saySequence(DM_LINES.bossMidFight[30]);
    }

    save.bossRollsLeft = Math.max(0, (save.bossRollsLeft || 1) - 1);
    if (save.bossRollsLeft <= 0) {
      const bossFloor = save.floor;
      audio.playBossAttack();
      stage2d.triggerBossAttack();
      tray.addShake(0.22);
      dm.sayFromPool(DM_LINES.bossRetreat, "boss", true);

      save.bossPendingFloor = bossFloor;
      save.floor = Math.max(1, bossFloor - 1);
      save.killsOnFloor = 0;
      save.boss30Phase2 = false;
      save.bloodstoneUsedThisBoss = false;
      const safeMon = getMonsterForFloor(save.floor);
      save.monsterHp = safeMon.hp;
      save.monsterMaxHp = safeMon.hp;
      save.bossRollsLeft = 0;

      setTimeout(() => {
        lastVisualKey = "";
        syncVisuals();
        renderHUD();
      }, 420);
    }
  }

  if (pendingPoolSync) {
    pendingPoolSync = false;
    tray.setDicePool(save.dice);
  }

  storage.save(save);
  renderHUD();
}

// --- ЗАПУСК 3D-ДВИЖКА ---
const tray = new TrayEngine({
  container: document.getElementById("canvas-wrap"),
  labelsLayer: document.getElementById("labels-layer"),
  audio,
  canInteract: () => !isRolling && !activeEvent,
  onSwipeThrow: (nx, ny, spd) => triggerRoll(nx, ny, spd),
  onRollComplete: (payload) => handleRollComplete(payload)
});

// --- КНОПКИ UI ---
ui.rollBtn.addEventListener("click", () => {
  audio.unlock();
  const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
  triggerRoll(Math.cos(a), Math.sin(a), 1.0);
});

ui.floorPrevBtn.addEventListener("click", () => {
  if (save.floor <= 1 || isRolling) return;
  audio.unlock();
  audio.haptic("light");
  goToFloor(save.floor - 1, false);
});

ui.floorNextBtn.addEventListener("click", () => {
  if (save.floor >= save.maxFloor || isRolling) return;
  audio.unlock();
  audio.haptic("light");
  goToFloor(save.floor + 1, true);
});

ui.bossChallengeBtn.addEventListener("click", () => {
  if (!save.bossPendingFloor || isRolling) return;
  audio.unlock();
  audio.haptic("medium");
  goToFloor(save.bossPendingFloor, true);
});

ui.dmBar.addEventListener("click", () => {
  audio.unlock();
  audio.haptic("light");
  dm.handleTap();
});

ui.tabForge.addEventListener("click", () => openDrawer("forge"));
ui.tabTalents.addEventListener("click", () => openDrawer("talents"));
ui.tabChronicle.addEventListener("click", () => openDrawer("chronicle"));
ui.drawerClose.addEventListener("click", closeDrawer);

ui.muteBtn.addEventListener("click", () => {
  audio.unlock();
  save.muted = audio.toggleMute();
  storage.save(save);
  renderHUD();
});

ui.helpBtn.addEventListener("click", () => {
  audio.unlock();
  audio.haptic("light");
  ui.helpModal.classList.add("open");
});
ui.helpClose.addEventListener("click", () => ui.helpModal.classList.remove("open"));
ui.helpModal.addEventListener("click", (e) => {
  if (e.target === ui.helpModal) ui.helpModal.classList.remove("open");
});

// --- СТАРТ ---
syncVisuals();
tray.setDicePool(save.dice);
renderHUD();

const startCh = getChapterForFloor(save.floor);
const startMon = getMonsterForFloor(save.floor);
if (save.floor === 1 && save.totalGoldEarned === 0) {
  dm.saySequence(startCh.introSeq);
} else if (startMon.isBoss && DM_LINES.bossEnter[save.floor]) {
  dm.saySequence(DM_LINES.bossEnter[save.floor]);
} else {
  dm.say(`${startCh.num}: ${startCh.name}. Стол накрыт, кости ждут броска.`, "narrative", true);
}

storage.loadCloud().then((cloud) => {
  if (cloud && (cloud.totalGoldEarned || 0) > (save.totalGoldEarned || 0)) {
    save = normalizeSave(cloud);
    lastVisualKey = "";
    syncVisuals();
    tray.setDicePool(save.dice);
    renderHUD();
  }
});
