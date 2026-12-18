import { AudioEngine } from "./audio.js?v=7";
import { StorageManager } from "./storage.js?v=7";
import { TrayEngine } from "./trayEngine.js?v=7";
import { BattleStage2D } from "./stage2d.js?v=7";
import {
  MAX_DICE,
  DICE_TYPES,
  DICE_META,
  MATERIAL_ORDER,
  MATERIAL_META,
  SLOT_COSTS,
  TALENT_PATHS,
  ALL_TALENTS,
  CHRONICLE_UPGRADES,
  DM_LINES,
  getChapterForFloor,
  getMonsterForFloor,
  getTalentCost,
  getChronicleCost,
  pickRandom
} from "./content.js?v=7";

const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
  if (tg.setHeaderColor) tg.setHeaderColor("#0c0a12");
  if (tg.setBackgroundColor) tg.setBackgroundColor("#0c0a12");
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
    monsterHp: firstMon.hp,
    monsterMaxHp: firstMon.hp,
    bossRollsLeft: 0,
    bossPendingFloor: 0,
    manaCharges: 0,
    autoEnabled: true,
    muted: false,
    nextDieId: 2,
    seenChapters: [1],
    seenMaterials: ["wood"],
    seenHypers: [],
    dice: [{ id: 1, type: "d4", material: "wood" }],
    talents: {
      auto_roll: 0,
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
    merged.bossRollsLeft = mon.bossRolls;
  }
  return merged;
}

// --- РАСЧЁТ ЦЕН ---
function getEvolveCost(die) {
  const idx = DICE_TYPES.indexOf(die.type);
  if (idx < 0 || idx >= DICE_TYPES.length - 1) return Infinity;
  const nextKey = DICE_TYPES[idx + 1];
  const nextMeta = DICE_META[nextKey];
  if (nextMeta.needChronicle && (save.chronicles || 0) < nextMeta.needChronicle) {
    return { locked: true, needChronicle: nextMeta.needChronicle };
  }
  const matScale = 1 + MATERIAL_ORDER.indexOf(die.material) * 0.45;
  return Math.round(nextMeta.costBase * matScale);
}

function getReforgeCost(die) {
  const idx = MATERIAL_ORDER.indexOf(die.material);
  if (idx < 0 || idx >= MATERIAL_ORDER.length - 1) return Infinity;
  const nextKey = MATERIAL_ORDER[idx + 1];
  const nextMeta = MATERIAL_META[nextKey];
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
  return 1.5 + (save.talents.mage_circle || 0) * 0.35;
}

function getGoldReward(floor) {
  const mon = getMonsterForFloor(floor);
  const greedMul = 1 + (save.talents.rogue_greed || 0) * 0.35;
  const chrGoldMul = 1 + (save.chronicleUpg.chr_gold || 0) * 0.85;
  return Math.max(1, Math.round(mon.gold * greedMul * chrGoldMul));
}

// --- ПОДСЧЁТ УРОНА И СИНЕРГИЙ 3 ВЕТОК ---
function evaluateRoll(payload) {
  const results = payload.dice;
  const diceHits = payload.diceHits || 0;
  const mon = getMonsterForFloor(save.floor);

  const runeMult = getRuneMult();
  const critLvl = save.talents.rogue_crit || 0;
  const critMult = 2.0 + critLvl * 0.6;
  const nearCritUnlocked = critLvl >= 3;
  const crushLvl = save.talents.titan_crush || 0;
  const clashLvl = save.talents.titan_clash || 0;
  const comboAmp = 1 + (save.talents.rogue_combo || 0) * 0.45;
  const chrPowerMul = Math.pow(2, save.chronicleUpg.chr_power || 0);
  const chrVeilLvl = save.chronicleUpg.chr_veil || 0;

  let rawDmg = 0;
  let critCount = 0;
  let fumbleCount = 0;
  let runeCount = 0;
  let heavyCount = 0;
  let hasObsidian = false;

  const valueFreq = new Map();
  const uniqueVals = new Set();

  results.forEach((r) => {
    const dm = DICE_META[r.type] || DICE_META.d4;
    const mm = MATERIAL_META[r.material] || MATERIAL_META.wood;

    if (nearCritUnlocked && r.maxVal >= 6 && r.value === r.maxVal - 1) {
      r.isCrit = true;
    }

    let d = r.value * dm.mult * mm.dmgMul;

    if (r.material === "bronze" || r.material === "obsidian") {
      heavyCount++;
      if (r.material === "obsidian") hasObsidian = true;
      if (crushLvl > 0) d *= 1 + crushLvl * 0.35;
    }

    if (r.inRune) {
      d *= runeMult;
      runeCount++;
    }

    if (r.isCrit) {
      critCount++;
      d *= r.material === "ruby" ? critMult * 1.4 : critMult;
    }
    if (r.isFumble) fumbleCount++;

    rawDmg += d;
    valueFreq.set(r.value, (valueFreq.get(r.value) || 0) + 1);
    uniqueVals.add(r.value);
  });

  // Комбинации
  let comboMult = 1.0;
  let comboLabel = "";
  const counts = [...valueFreq.values()].sort((a, b) => b - a);
  const top = counts[0] || 0;
  const sec = counts[1] || 0;
  if (top >= 4) {
    comboMult += 2.2 * comboAmp;
    comboLabel = "КАРЕ!";
  } else if (top === 3 && sec >= 2) {
    comboMult += 1.6 * comboAmp;
    comboLabel = "ФУЛЛ-ХАУС!";
  } else if (top === 3) {
    comboMult += 0.95 * comboAmp;
    comboLabel = "ТРОЙКА!";
  } else if (top === 2 && sec === 2) {
    comboMult += 0.75 * comboAmp;
    comboLabel = "2 ПАРЫ";
  } else if (top === 2) {
    comboMult += 0.35 * comboAmp;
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
  if (bestSeq >= 4) {
    comboMult += 1.5 * comboAmp;
    comboLabel = `СТРИТ ${bestSeq}!`;
  } else if (bestSeq === 3 && !comboLabel) {
    comboMult += 0.65 * comboAmp;
    comboLabel = "ЛЕСЕНКА";
  }

  // Путь Титана: физические столкновения костей
  let clashMul = 1.0;
  if (clashLvl > 0 && diceHits > 0) {
    clashMul = 1 + Math.min(8, diceHits) * (clashLvl * 0.18);
  }

  // Хроника: аура Взлома Ширмы
  const veilMul = chrVeilLvl > 0 && runeCount > 0 ? 1 + runeCount * chrVeilLvl * 0.2 : 1.0;

  // Мягкая броня боссов (поощряет синергии, но никогда не делает бой невозможным)
  let bossMitigation = 1.0;
  const armorBypass = crushLvl > 0 || hasObsidian;
  if (mon.isBoss) {
    if (save.floor === 10 && critCount === 0 && !armorBypass) bossMitigation = 0.80;
    else if (save.floor === 15 && !armorBypass) bossMitigation = 0.75;
    else if (save.floor === 20 && critCount === 0 && !comboLabel) bossMitigation = 0.80;
    else if (save.floor === 25 && runeCount === 0) bossMitigation = 0.80;
  }

  const totalDamage = Math.max(
    1,
    Math.round(rawDmg * comboMult * clashMul * veilMul * chrPowerMul * bossMitigation)
  );

  // Золотой фонтан Плута при крите прямо во время боя
  let critGold = 0;
  if (critCount > 0 && (save.talents.rogue_greed || 0) > 0) {
    critGold = Math.max(1, Math.round(getGoldReward(save.floor) * 0.18 * critCount));
  }

  // Разряд Молнии Архимага (полностью игнорирует броню босса!)
  let lightningDmg = 0;
  const boltLvl = save.talents.mage_bolt || 0;
  if (boltLvl > 0 && runeCount > 0) {
    save.manaCharges = (save.manaCharges || 0) + runeCount;
    if (save.manaCharges >= 5) {
      save.manaCharges -= 5;
      const boltMul = 2.5 + (boltLvl - 1) * 0.9;
      lightningDmg = Math.max(2, Math.round((totalDamage / bossMitigation) * boltMul));
    }
  }

  // Эхо Хроники (шанс на призрачный повторный удар)
  const echoLvl = save.chronicleUpg.chr_echo || 0;
  const triggerEcho = echoLvl > 0 && Math.random() < Math.min(0.9, echoLvl * 0.18);

  return {
    damage: totalDamage,
    lightningDmg,
    critGold,
    triggerEcho,
    hasCrit: critCount > 0,
    hasFumble: fumbleCount > 0 && critCount === 0,
    isCrush: clashLvl > 0 && diceHits >= 2 && heavyCount > 0,
    runeCount,
    comboLabel,
    topTag: critCount > 0 ? "КРИТ!" : comboLabel || (clashMul > 1.3 ? "УДАРНАЯ ВОЛНА" : runeCount > 0 ? "КРУГ СИЛЫ" : "")
  };
}

// --- КОНТРОЛЛЕР МАСТЕРА ПОДЗЕМЕЛИЙ (DM) ---
class DungeonMasterUI {
  constructor({ barEl, textEl, moodEl, audio }) {
    this.barEl = barEl;
    this.textEl = textEl;
    this.moodEl = moodEl;
    this.audio = audio;

    this.fullText = "";
    this.charIdx = 0;
    this.mood = "narrative";
    this.typeTimer = null;
    this.lastCasualTime = 0;
    this.lastPriorityUntil = 0;
  }

  say(text, mood = "narrative", priority = false) {
    const now = performance.now();
    if (!priority) {
      if (now < this.lastPriorityUntil) return;
      if (now - this.lastCasualTime < 3400) return;
      this.lastCasualTime = now;
    } else {
      this.lastPriorityUntil = now + 4200;
    }

    clearInterval(this.typeTimer);
    this.fullText = text;
    this.charIdx = 0;
    this.mood = mood;
    this.textEl.textContent = "";

    this.barEl.className = `dm-bar mood-${mood}`;
    this.moodEl.className = `dm-avatar mood-${mood}`;

    this.typeTimer = setInterval(() => {
      if (this.charIdx >= this.fullText.length) {
        clearInterval(this.typeTimer);
        this.typeTimer = null;
        return;
      }
      const step = this.fullText.length > 90 ? 2 : 1;
      const sliceEnd = Math.min(this.fullText.length, this.charIdx + step);
      const ch = this.fullText.charCodeAt(this.charIdx);
      this.charIdx = sliceEnd;
      this.textEl.textContent = this.fullText.slice(0, this.charIdx);

      if (this.charIdx % 3 === 0 && ch > 32) {
        this.audio.playDMSyllable(this.mood, ch);
      }
    }, 24);
  }

  finishNow() {
    if (this.typeTimer) {
      clearInterval(this.typeTimer);
      this.typeTimer = null;
      this.textEl.textContent = this.fullText;
      this.charIdx = this.fullText.length;
    }
  }
}

// --- ИНИЦИАЛИЗАЦИЯ СОСТОЯНИЯ И DOM ---
const audio = new AudioEngine();
const storage = new StorageManager();

let save = normalizeSave(storage.loadLocal());
audio.setMuted(save.muted);

let isRolling = false;
let pendingPoolSync = false;
let autoTimer = null;
let watchdogTimer = null;
let activeDrawer = null; // null | "forge" | "talents" | "chronicle"
let lastVisualChapterKey = "";

const ui = {
  goldVal: document.getElementById("gold-val"),
  shardsPill: document.getElementById("shards-pill"),
  shardsVal: document.getElementById("shards-val"),
  helpBtn: document.getElementById("help-btn"),
  muteBtn: document.getElementById("mute-btn"),

  // 2D-сцена и её оверлей
  stage2dCanvas: document.getElementById("stage2d-canvas"),
  chapterLabel: document.getElementById("chapter-label"),
  floorLabel: document.getElementById("floor-label"),
  floorPrevBtn: document.getElementById("floor-prev-btn"),
  floorNextBtn: document.getElementById("floor-next-btn"),
  bossChallengeBtn: document.getElementById("boss-challenge-btn"),
  manaPill: document.getElementById("mana-pill"),
  bossTimerPill: document.getElementById("boss-timer-pill"),
  monsterName: document.getElementById("monster-name"),
  monsterProgressTag: document.getElementById("monster-progress-tag"),
  monsterHpFill: document.getElementById("monster-hp-fill"),
  monsterHpText: document.getElementById("monster-hp-text"),
  monsterReward: document.getElementById("monster-reward"),

  // Полоса Мастера
  dmBar: document.getElementById("dm-bar"),
  dmAvatar: document.getElementById("dm-avatar"),
  dmText: document.getElementById("dm-text"),

  // Подсказка на 3D-столе
  swipeHint: document.getElementById("swipe-hint"),

  // Нижняя панель
  rollBtn: document.getElementById("roll-btn"),
  autoBtn: document.getElementById("auto-btn"),
  tabForge: document.getElementById("tab-forge"),
  tabTalents: document.getElementById("tab-talents"),
  tabChronicle: document.getElementById("tab-chronicle"),
  dotForge: document.getElementById("dot-forge"),
  dotTalents: document.getElementById("dot-talents"),
  dotChronicle: document.getElementById("dot-chronicle"),

  // Выдвижная панель
  drawer: document.getElementById("drawer"),
  drawerTitle: document.getElementById("drawer-title"),
  drawerBody: document.getElementById("drawer-body"),
  drawerClose: document.getElementById("drawer-close"),

  // Модалка справки
  helpModal: document.getElementById("help-modal"),
  helpClose: document.getElementById("help-close")
};

const stage2d = new BattleStage2D(ui.stage2dCanvas);
const dm = new DungeonMasterUI({
  barEl: ui.dmBar,
  textEl: ui.dmText,
  moodEl: ui.dmAvatar,
  audio
});

function canAffordForge() {
  if (save.dice.length < MAX_DICE && save.gold >= getNextSlotCost()) return true;
  for (const d of save.dice) {
    const ec = getEvolveCost(d);
    if (typeof ec === "number" && save.gold >= ec) return true;
    if (save.gold >= getReforgeCost(d)) return true;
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
  const rMult = getRuneMult();
  const rLabel = `×${rMult.toFixed(2).replace(/\.?0+$/, "")}`;
  const key = `${ch.id}_${rLabel}`;

  if (key !== lastVisualChapterKey) {
    lastVisualChapterKey = key;
    tray.setChapter(ch, rLabel);
    audio.setChapterAmbient(ch.id);
  }
  tray.setRuneRadiusScale((save.talents.mage_circle || 0) >= 3 ? 1.22 : 1.0);
  stage2d.setScene(ch.id, mon);
}

function syncDicePoolSafely() {
  if (isRolling) {
    // Ключевой фикс: не ломаем текущий бросок! Применим обновлённые кости сразу после приземления
    pendingPoolSync = true;
  } else {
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

  // Шапка сцены
  ui.chapterLabel.textContent = `${ch.num} • ${ch.name}`;
  ui.chapterLabel.style.color = ch.accent;
  ui.floorLabel.textContent = `Эт. ${save.floor}`;
  ui.floorPrevBtn.disabled = save.floor <= 1;
  ui.floorNextBtn.disabled = save.floor >= save.maxFloor;

  // Кнопка возврата к Боссу после отступления
  const showBossBtn = save.bossPendingFloor > 0 && save.floor !== save.bossPendingFloor && save.bossPendingFloor <= save.maxFloor;
  ui.bossChallengeBtn.style.display = showBossBtn ? "inline-flex" : "none";

  // Индикатор Сферы Маны (Путь Архимага)
  const hasBolt = (save.talents.mage_bolt || 0) > 0;
  ui.manaPill.style.display = hasBolt ? "inline-flex" : "none";
  if (hasBolt) ui.manaPill.textContent = `⚡ ${save.manaCharges || 0}/5`;

  // Таймер Босса
  if (mon.isBoss) {
    ui.bossTimerPill.style.display = "inline-flex";
    ui.bossTimerPill.textContent = `⏳ ${save.bossRollsLeft}/${mon.bossRolls} • ${mon.bossTrait}`;
    ui.bossTimerPill.classList.toggle("danger", save.bossRollsLeft <= 2);
  } else {
    ui.bossTimerPill.style.display = "none";
  }

  // Монстр и ХП
  ui.monsterName.textContent = mon.name;
  ui.monsterProgressTag.textContent = mon.isBoss ? "БОСС" : `${save.killsOnFloor}/3`;
  ui.monsterProgressTag.className = "m-tag" + (mon.isBoss ? " boss" : "");

  const pct = Math.max(0, Math.min(100, (save.monsterHp / Math.max(1, save.monsterMaxHp)) * 100));
  ui.monsterHpFill.style.width = `${pct}%`;
  ui.monsterHpFill.classList.toggle("boss", mon.isBoss);
  ui.monsterHpText.textContent = `${formatNum(save.monsterHp)} / ${formatNum(save.monsterMaxHp)}`;
  ui.monsterReward.textContent = `+${formatNum(getGoldReward(save.floor))} 🪙`;

  // Постепенное открытие вкладок
  ui.tabTalents.style.display = save.maxFloor >= 2 || save.totalGoldEarned >= 16 ? "flex" : "none";
  ui.tabChronicle.style.display = save.maxFloor >= 15 || save.chronicles > 0 ? "flex" : "none";

  ui.dotForge.style.display = canAffordForge() ? "block" : "none";
  ui.dotTalents.style.display = canAffordTalents() ? "block" : "none";
  ui.dotChronicle.style.display = canAffordChronicle() ? "block" : "none";

  const hasAuto = (save.talents.auto_roll || 0) > 0;
  ui.autoBtn.style.display = hasAuto ? "flex" : "none";
  ui.autoBtn.classList.toggle("on", hasAuto && save.autoEnabled);
  ui.autoBtn.textContent = save.autoEnabled ? "АВТО: ВКЛ" : "АВТО: ВЫКЛ";

  ui.rollBtn.disabled = isRolling;
  ui.rollBtn.textContent = isRolling ? "БРОСОК..." : "БРОСИТЬ";

  if (activeDrawer) renderDrawerContent();
}

// --- ВЫДВИЖНАЯ ПАНЕЛЬ (КУЗНИЦА / ТАЛАНТЫ / ХРОНИКА) ---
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
    ui.drawerTitle.textContent = `КУЗНИЦА КОСТЕЙ (${save.dice.length}/${MAX_DICE})`;
    let html = "";

    if (save.dice.length < MAX_DICE) {
      const slotCost = getNextSlotCost();
      const canBuy = save.gold >= slotCost;
      html += `
        <div class="upg-row highlight">
          <div class="upg-info">
            <div class="upg-title">+ Новая кость (d4 • Дуб)</div>
            <div class="upg-desc">Больше костей на столе — чаще столкновения, комбо и попадания в круг!</div>
          </div>
          <button class="buy-btn" data-act="buy_slot" ${canBuy ? "" : "disabled"}>${formatNum(slotCost)} 🪙</button>
        </div>
      `;
    }

    save.dice.forEach((d, idx) => {
      const dm = DICE_META[d.type];
      const mm = MATERIAL_META[d.material];

      const fIdx = DICE_TYPES.indexOf(d.type);
      const nextFaceKey = fIdx < DICE_TYPES.length - 1 ? DICE_TYPES[fIdx + 1] : null;
      const evCost = getEvolveCost(d);

      const mIdx = MATERIAL_ORDER.indexOf(d.material);
      const nextMatKey = mIdx < MATERIAL_ORDER.length - 1 ? MATERIAL_ORDER[mIdx + 1] : null;
      const rfCost = getReforgeCost(d);

      let evBtnHtml = `<button class="mini-buy" disabled>МАКС</button>`;
      if (nextFaceKey) {
        if (evCost && evCost.locked) {
          evBtnHtml = `<button class="mini-buy" disabled>Хроника ${evCost.needChronicle}+</button>`;
        } else {
          evBtnHtml = `<button class="mini-buy" data-act="evolve" data-id="${d.id}" ${save.gold >= evCost ? "" : "disabled"}>
            → ${DICE_META[nextFaceKey].label} <span>${formatNum(evCost)} 🪙</span>
          </button>`;
        }
      }

      let rfBtnHtml = `<button class="mini-buy" disabled>МАКС</button>`;
      if (nextMatKey) {
        rfBtnHtml = `<button class="mini-buy" data-act="reforge" data-id="${d.id}" ${save.gold >= rfCost ? "" : "disabled"}>
          → ${MATERIAL_META[nextMatKey].name} <span>${formatNum(rfCost)} 🪙</span>
        </button>`;
      }

      html += `
        <div class="die-card">
          <div class="die-card-head">
            <span class="die-dot" style="background:${mm.swatch}"></span>
            <b>#${idx + 1} ${dm.label} • ${mm.name}</b>
            <span class="die-sub">${mm.bonusShort}</span>
          </div>
          <div class="die-card-btns">
            ${evBtnHtml}
            ${rfBtnHtml}
          </div>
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
        ? "Первая Хроника откроет в Кузнице <b>4D Тессеракт</b>!"
        : save.chronicles === 1
          ? "Вторая Хроника откроет <b>5D Сингулярность</b>!"
          : "Все измерения открыты — усиливай Память Кампаний и покоряй Бесконечность.";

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
        dm.say(DM_LINES.hyperForge[nextType], "awe", true);
      }
    } else {
      audio.playUpgrade();
    }
    syncDicePoolSafely();
    storage.save(save);
    renderHUD();
  } else if (act === "reforge") {
    const die = save.dice.find((d) => String(d.id) === btn.dataset.id);
    if (!die) return;
    const cost = getReforgeCost(die);
    if (save.gold < cost) return;
    save.gold -= cost;
    const nextMat = MATERIAL_ORDER[MATERIAL_ORDER.indexOf(die.material) + 1];
    die.material = nextMat;
    audio.playUpgrade();

    if (!save.seenMaterials.includes(nextMat) && DM_LINES.materialForge[nextMat]) {
      save.seenMaterials.push(nextMat);
      dm.say(DM_LINES.materialForge[nextMat], nextMat === "aether" ? "awe" : "hype", true);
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
    scheduleAutoRoll();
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
    clearTimeout(autoTimer);
    clearTimeout(watchdogTimer);
    isRolling = false;
    pendingPoolSync = false;

    audio.playAscend();
    const keepShards = save.shards + gain;
    const keepUpg = { ...save.chronicleUpg };
    const keepChronicles = (save.chronicles || 0) + 1;
    const keepMuted = save.muted;
    const startGold = (keepUpg.chr_gold || 0) * 28;

    save = createInitialSave();
    save.shards = keepShards;
    save.chronicleUpg = keepUpg;
    save.chronicles = keepChronicles;
    save.muted = keepMuted;
    save.gold = startGold;

    lastVisualChapterKey = "";
    syncVisuals();
    tray.setDicePool(save.dice);
    tray.celebrateBurst();
    storage.save(save);
    renderHUD();
    closeDrawer();
    dm.say(pickRandom(DM_LINES.chronicleStart), "awe", true);
  }
});

// --- ПЕРЕХОД ПО ЭТАЖАМ ---
function goToFloor(targetFloor, announceBoss = true) {
  save.floor = Math.max(1, Math.min(save.maxFloor, targetFloor));
  save.killsOnFloor = 0;
  const mon = getMonsterForFloor(save.floor);
  save.monsterHp = mon.hp;
  save.monsterMaxHp = mon.hp;
  save.bossRollsLeft = mon.isBoss ? mon.bossRolls : 0;

  if (mon.isBoss && save.bossPendingFloor === save.floor) {
    save.bossPendingFloor = 0;
  }

  const ch = getChapterForFloor(save.floor);
  if (!save.seenChapters.includes(ch.id)) {
    save.seenChapters.push(ch.id);
    dm.say(ch.introDM, ch.id >= 5 ? "awe" : "narrative", true);
  } else if (mon.isBoss && announceBoss && DM_LINES.bossEnter[save.floor]) {
    dm.say(DM_LINES.bossEnter[save.floor], "boss", true);
  }

  syncVisuals();
  storage.save(save);
  renderHUD();
}

// --- БОЕВОЙ ЦИКЛ, WATCHDOG И АВТОБРОСОК ---
function triggerRoll(dirX, dirZ, power, isAuto = false) {
  if (isRolling) return;
  clearTimeout(autoTimer);
  clearTimeout(watchdogTimer);

  if (!isAuto && ui.swipeHint) ui.swipeHint.style.opacity = "0";
  isRolling = true;
  renderHUD();
  tray.throwDice(dirX, dirZ, power, isAuto);

  // Страховка на случай сворачивания Telegram WebView во время броска
  watchdogTimer = setTimeout(() => {
    if (isRolling) {
      isRolling = false;
      if (pendingPoolSync) {
        pendingPoolSync = false;
        tray.setDicePool(save.dice);
      }
      renderHUD();
      scheduleAutoRoll();
    }
  }, 5400);
}

function scheduleAutoRoll() {
  clearTimeout(autoTimer);
  const lvl = save.talents.auto_roll || 0;
  if (lvl <= 0 || !save.autoEnabled || isRolling) return;
  const delayMs = Math.max(720, Math.round((2.5 - (lvl - 1) * 0.34) * 1000));
  autoTimer = setTimeout(() => {
    if (!isRolling && save.autoEnabled && (save.talents.auto_roll || 0) > 0) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      triggerRoll(Math.cos(a), Math.sin(a), 0.96, true);
    }
  }, delayMs);
}

function handleMonsterDeath(mon) {
  const goldGain = getGoldReward(save.floor);
  save.gold += goldGain;
  save.totalGoldEarned += goldGain;
  audio.playKill(mon.isBoss);
  stage2d.triggerKill(`+${formatNum(goldGain)} 🪙`);

  if (mon.isBoss) {
    tray.celebrateBurst();
    const defeatedFloor = save.floor;
    if (DM_LINES.bossWin[defeatedFloor]) {
      dm.say(DM_LINES.bossWin[defeatedFloor], defeatedFloor >= 25 ? "awe" : "hype", true);
    }
    save.floor += 1;
    save.killsOnFloor = 0;
    if (save.floor > save.maxFloor) save.maxFloor = save.floor;

    const nextCh = getChapterForFloor(save.floor);
    const nextMon = getMonsterForFloor(save.floor);
    save.monsterHp = nextMon.hp;
    save.monsterMaxHp = nextMon.hp;
    save.bossRollsLeft = 0;
    save.bossPendingFloor = 0;

    if (!save.seenChapters.includes(nextCh.id)) {
      save.seenChapters.push(nextCh.id);
      setTimeout(() => {
        dm.say(nextCh.introDM, nextCh.id >= 5 ? "awe" : "narrative", true);
      }, 2800);
    }
    setTimeout(() => {
      syncVisuals();
      renderHUD();
    }, 340);
  } else {
    save.killsOnFloor += 1;
    if (save.killsOnFloor >= 3 && save.floor === save.maxFloor) {
      save.floor += 1;
      save.killsOnFloor = 0;
      save.maxFloor = save.floor;
      const nextMon = getMonsterForFloor(save.floor);
      save.monsterHp = nextMon.hp;
      save.monsterMaxHp = nextMon.hp;
      save.bossRollsLeft = nextMon.isBoss ? nextMon.bossRolls : 0;
      if (nextMon.isBoss && DM_LINES.bossEnter[save.floor]) {
        dm.say(DM_LINES.bossEnter[save.floor], "boss", true);
      }
    } else {
      // На уже пройденном этаже (фарм) просто спавним следующего монстра этого же этажа
      if (save.killsOnFloor >= 3) save.killsOnFloor = 0;
      save.monsterHp = mon.hp;
      save.monsterMaxHp = mon.hp;
    }
    setTimeout(() => {
      syncVisuals();
      renderHUD();
    }, 300);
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

  // Основной удар
  let totalDealt = res.damage;
  audio.playHit(res.hasCrit, res.isCrush);
  stage2d.triggerHit({
    damageText: `-${formatNum(res.damage)}`,
    isCrit: res.hasCrit,
    isCrush: res.isCrush,
    tag: res.topTag
  });

  // Золотой фонтан Плута при крите
  if (res.critGold > 0) {
    save.gold += res.critGold;
    save.totalGoldEarned += res.critGold;
    stage2d.triggerGoldBurst(`+${formatNum(res.critGold)} 🪙`, 7);
  }

  // Разряд Молнии Архимага
  if (res.lightningDmg > 0) {
    totalDealt += res.lightningDmg;
    setTimeout(() => {
      audio.playLightning();
      stage2d.triggerLightning(`-${formatNum(res.lightningDmg)}`);
      tray.addShake(0.16);
    }, 180);
  }

  // Призрачное Эхо Хроники
  if (res.triggerEcho) {
    totalDealt += res.damage;
    setTimeout(() => {
      audio.playHit(false, false);
      stage2d.triggerHit({
        damageText: `-${formatNum(res.damage)}`,
        isEcho: true,
        tag: "ЭХО ХРОНИКИ"
      });
    }, 280);
  }

  // Реплики Мастера на яркие события
  if (res.lightningDmg > 0) dm.say(pickRandom(DM_LINES.lightning), "awe", false);
  else if (res.isCrush) dm.say(pickRandom(DM_LINES.titanCrush), "hype", false);
  else if (res.hasCrit) dm.say(pickRandom(DM_LINES.crit), "hype", false);
  else if (res.comboLabel) dm.say(pickRandom(DM_LINES.combo), "narrative", false);
  else if (res.hasFumble) dm.say(pickRandom(DM_LINES.fumble), "mock", false);

  save.monsterHp = Math.max(0, save.monsterHp - totalDealt);

  if (save.monsterHp <= 0) {
    handleMonsterDeath(mon);
  } else if (mon.isBoss) {
    save.bossRollsLeft = Math.max(0, (save.bossRollsLeft || 1) - 1);
    if (save.bossRollsLeft <= 0) {
      // Атака босса и безопасное отступление на предыдущий этаж с сохранением всего золота!
      const bossFloor = save.floor;
      audio.playBossAttack();
      stage2d.triggerBossAttack();
      tray.addShake(0.22);
      dm.say(pickRandom(DM_LINES.bossRetreat), "boss", true);

      save.bossPendingFloor = bossFloor;
      save.floor = Math.max(1, bossFloor - 1);
      save.killsOnFloor = 0;
      const safeMon = getMonsterForFloor(save.floor);
      save.monsterHp = safeMon.hp;
      save.monsterMaxHp = safeMon.hp;
      save.bossRollsLeft = 0;

      setTimeout(() => {
        syncVisuals();
        renderHUD();
      }, 420);
    }
  }

  // Если игрок обновил кости в Кузнице прямо во время этого броска — обновляем 3D-стол сейчас!
  if (pendingPoolSync) {
    pendingPoolSync = false;
    tray.setDicePool(save.dice);
  }

  storage.save(save);
  renderHUD();
  scheduleAutoRoll();
}

// --- ЗАПУСК 3D-ДВИЖКА ---
const tray = new TrayEngine({
  container: document.getElementById("canvas-wrap"),
  labelsLayer: document.getElementById("labels-layer"),
  audio,
  canInteract: () => !isRolling,
  onSwipeThrow: (nx, ny, spd) => triggerRoll(nx, ny, spd, false),
  onRollComplete: (payload) => handleRollComplete(payload)
});

// --- СОБЫТИЯ UI ---
ui.rollBtn.addEventListener("click", () => {
  audio.unlock();
  const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
  triggerRoll(Math.cos(a), Math.sin(a), 1.0, false);
});

ui.autoBtn.addEventListener("click", () => {
  audio.unlock();
  audio.haptic("light");
  save.autoEnabled = !save.autoEnabled;
  storage.save(save);
  renderHUD();
  if (save.autoEnabled) scheduleAutoRoll();
  else clearTimeout(autoTimer);
});

ui.floorPrevBtn.addEventListener("click", () => {
  if (save.floor <= 1) return;
  audio.unlock();
  audio.haptic("light");
  goToFloor(save.floor - 1, false);
});

ui.floorNextBtn.addEventListener("click", () => {
  if (save.floor >= save.maxFloor) return;
  audio.unlock();
  audio.haptic("light");
  goToFloor(save.floor + 1, true);
});

ui.bossChallengeBtn.addEventListener("click", () => {
  if (!save.bossPendingFloor) return;
  audio.unlock();
  audio.haptic("medium");
  goToFloor(save.bossPendingFloor, true);
});

ui.dmBar.addEventListener("click", () => {
  audio.unlock();
  dm.finishNow();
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

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !isRolling) {
    scheduleAutoRoll();
  }
});

// --- СТАРТОВЫЙ ВХОД И ОФЛАЙН-ДОБЫЧА ---
syncVisuals();
tray.setDicePool(save.dice);
renderHUD();

const startCh = getChapterForFloor(save.floor);
const startMon = getMonsterForFloor(save.floor);
if (save.floor === 1 && save.totalGoldEarned === 0) {
  dm.say(startCh.introDM, "narrative", true);
} else if (startMon.isBoss && DM_LINES.bossEnter[save.floor]) {
  dm.say(DM_LINES.bossEnter[save.floor], "boss", true);
} else {
  dm.say(`${startCh.num}: ${startCh.name}. Стол готов, кости ждут броска.`, "narrative", true);
}

// Офлайн-добыча, если открыта Рука Голема
if (save.savedAt && (save.talents.auto_roll || 0) > 0) {
  const awaySec = Math.min(3600 * 6, Math.floor((Date.now() - save.savedAt) / 1000));
  if (awaySec >= 60) {
    const safeFloor = save.floor % 5 === 0 ? Math.max(1, save.floor - 1) : save.floor;
    const offlineGold = Math.round((awaySec / 10) * getGoldReward(safeFloor) * 0.4);
    if (offlineGold > 0) {
      save.gold += offlineGold;
      save.totalGoldEarned += offlineGold;
      storage.save(save);
      renderHUD();
      dm.say(`Пока тебя не было, Рука Голема честно трудилась: +${formatNum(offlineGold)} золота!`, "hype", true);
    }
  }
}

scheduleAutoRoll();

storage.loadCloud().then((cloud) => {
  if (cloud && (cloud.totalGoldEarned || 0) > (save.totalGoldEarned || 0)) {
    save = normalizeSave(cloud);
    lastVisualChapterKey = "";
    syncVisuals();
    tray.setDicePool(save.dice);
    renderHUD();
    scheduleAutoRoll();
  }
});
