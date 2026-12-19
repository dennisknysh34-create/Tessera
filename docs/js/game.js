import { AudioEngine } from "./audio.js?v=10";
import { StorageManager } from "./storage.js?v=10";
import { ArenaScene3D } from "./arenaScene.js?v=10";
import { MonolithicStage2D } from "./stage2d.js?v=10";
import {
  MAX_DICE,
  DICE_TYPES,
  DICE_META,
  MATERIAL_META,
  BRANCH_LABELS,
  SKILLS,
  CLASSES,
  RELICS,
  RELIC_BY_ID,
  BUILDINGS,
  BUILDING_BY_ID,
  ENEMIES,
  RUN_EVENTS,
  DM_LINES,
  getActMeta,
  pickNonRepeat
} from "./content.js?v=10";

const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
  if (tg.setHeaderColor) tg.setHeaderColor("#09070c");
  if (tg.setBackgroundColor) tg.setBackgroundColor("#09070c");
}

// =========================================================================
// 1. МЕТАПРОГРЕССИЯ (ЗАСТАВА «ПОСЛЕДНЯЯ ГРАНЬ») И СОХРАНЕНИЯ
// =========================================================================
function createDefaultMeta() {
  return {
    stone: 0,
    shards: 0,
    runsPlayed: 0,
    victories: 0,
    bestAct: 1,
    selectedClass: "wanderer",
    sfxMuted: false,
    musicMuted: false,
    buildings: {
      tavern: 0,
      forge: 0,
      shrine: 0,
      guild: 0,
      tower: 0
    }
  };
}

function normalizeMeta(raw) {
  const base = createDefaultMeta();
  if (!raw || typeof raw !== "object") return base;
  return {
    ...base,
    ...raw,
    buildings: { ...base.buildings, ...(raw.buildings || {}) }
  };
}

function getBaseMaxHp(meta, classObj) {
  const tv = meta.buildings.tavern || 0;
  const bonusByLvl = [0, 3, 6, 10, 14];
  return 12 + (bonusByLvl[tv] || 0) + (classObj.hpBonus || 0);
}

function getBaseFocus(meta, classObj, relics) {
  const sh = meta.buildings.shrine || 0;
  let f = 1 + (sh >= 1 ? 1 : 0) + (sh >= 3 ? 1 : 0) + (classObj.focusBonus || 0);
  if (relics.includes("focus_lens")) f += 1;
  return f;
}

function getFocusCap(meta) {
  return (meta.buildings.shrine || 0) >= 3 ? 8 : 6;
}

function getRuneScale(meta, relics) {
  let s = 1.0;
  if ((meta.buildings.shrine || 0) >= 2) s += 0.18;
  if (relics.includes("focus_lens")) s += 0.25;
  return s;
}

function getUnlockedMatTier(meta) {
  const f = meta.buildings.forge || 0;
  if (f >= 4) return 3;
  if (f >= 3) return 2;
  if (f >= 1) return 1;
  return 0;
}

function getUnlockedDiceTypes(meta) {
  const t = meta.buildings.tower || 0;
  return DICE_TYPES.filter((k) => (DICE_META[k].towerLvl || 0) <= t);
}

// =========================================================================
// 2. КОНТРОЛЛЕР МАСТЕРА ПОДЗЕМЕЛИЙ (ОЧЕРЕДЬ РЕПЛИК БЕЗ ПОТЕРЬ)
// =========================================================================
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
      const step = this.current.text.length > 90 ? 2 : 1;
      const ch = this.current.text.charCodeAt(this.charIdx);
      this.charIdx = Math.min(this.current.text.length, this.charIdx + step);
      this.textEl.textContent = this.current.text.slice(0, this.charIdx);
      if (this.charIdx % 3 === 0 && ch > 32) {
        this.audio.playDMSyllable(mood, ch);
      }
    }, 22);
  }

  saySequence(items) {
    if (!Array.isArray(items) || items.length === 0) return;
    const norm = items.map((it) =>
      typeof it === "string"
        ? { text: it, mood: "narrative", priority: true }
        : { text: it.text, mood: it.mood || "narrative", priority: true }
    );
    if (this.lockedByPriority && this.current) {
      this.queue.push(...norm);
      this.barEl.classList.add("has-more");
      this._updateBadge();
    } else {
      const first = norm.shift();
      this.queue = norm;
      this._startItem(first);
    }
  }

  say(text, mood = "narrative", priority = false) {
    if (!text) return;
    if (priority) {
      this.saySequence([{ text, mood, priority: true }]);
      return;
    }
    if (this.lockedByPriority || this.queue.length > 0) return;
    const now = performance.now();
    if (now - this.lastCasualTime < 2200) return;
    this.lastCasualTime = now;
    this._startItem({ text, mood, priority: false });
  }

  sayFromPool(pool, mood = "narrative", priority = false) {
    this.say(pickNonRepeat(pool, this.lastText), mood, priority);
  }

  onAction() {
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
      this._startItem(this.queue.shift());
    } else {
      this.lockedByPriority = false;
      this.barEl.classList.remove("has-more");
      this._updateBadge();
    }
  }
}

// =========================================================================
// 3. ЛОГИКА СЛОТОВ УЯЗВИМОСТЕЙ (SANCTUM)
// =========================================================================
function cloneEnemy(template) {
  return {
    key: template.key,
    name: template.name,
    color: template.color,
    isElite: !!template.isElite,
    isBoss: !!template.isBoss,
    trait: template.trait || "",
    slots: template.slots.map((s, idx) => ({
      idx,
      kind: s.kind,
      v: s.v || 0,
      rem: s.kind === "sum" ? s.v : 0,
      threat: s.threat || 0,
      armor: !!s.armor,
      done: false
    }))
  };
}

function formatSlotCondition(slot) {
  if (slot.kind === "exact") return `[${slot.v}]`;
  if (slot.kind === "min") return `${slot.v}+`;
  if (slot.kind === "max") return `${slot.v}−`;
  if (slot.kind === "even") return "Чёт";
  if (slot.kind === "odd") return "Нечёт";
  if (slot.kind === "sum") return `Σ ${slot.rem}`;
  return "?";
}

function canDieHitSlot(die, slot) {
  if (!die || die.used || !slot || slot.done) return false;
  if (slot.kind === "sum") return true;
  // 4D Тессеракт и Астрал — джокеры на любой одиночный слот!
  if (die.type === "d36" || die.material === "astral") return true;
  if (slot.kind === "exact") return die.value === slot.v;
  if (slot.kind === "min") return die.value >= slot.v;
  if (slot.kind === "max") return die.value <= slot.v;
  if (slot.kind === "even") return die.material === "aether" || die.value % 2 === 0;
  if (slot.kind === "odd") return die.material === "aether" || die.value % 2 === 1;
  return false;
}

function diePiercesArmor(die, relics) {
  if (!die) return false;
  if (die.type === "d36") return true;
  if (die.material === "iron" || die.material === "obsidian" || die.material === "meteor") return true;
  if (relics.includes("heavy_gloves") && die.value >= 6) return true;
  return false;
}

function getDieShieldPower(die, relics) {
  if (!die) return 0;
  let val = die.value;
  if (die.material === "obsidian") val += 3;
  if (relics.includes("iron_buckler")) val += 2;
  return val;
}

// =========================================================================
// 4. ИНИЦИАЛИЗАЦИЯ ДВИЖКОВ И DOM
// =========================================================================
const audio = new AudioEngine();
const storage = new StorageManager();

let meta = normalizeMeta(storage.loadMetaLocal());
audio.setAudioState({ sfxMuted: meta.sfxMuted, musicMuted: meta.musicMuted });

let run = storage.loadRunLocal();
let screenMode = "hub"; // "hub" | "run"
let hubTab = "build";   // "build" | "classes"
let selectedHandIdx = -1;
let watchdogTimer = null;
let toastTimer = null;
let currentEvent = null;

const ui = {
  arenaRoot: document.getElementById("arena-root"),
  stage2dCanvas: document.getElementById("stage2d-canvas"),
  canvasWrap: document.getElementById("canvas-wrap"),
  labelsLayer: document.getElementById("labels-layer"),

  // Верхний HUD (общий, адаптируется под Hub / Run)
  hubHudRow: document.getElementById("hub-hud-row"),
  hubStoneVal: document.getElementById("hub-stone-val"),
  hubShardsVal: document.getElementById("hub-shards-val"),
  hubTitleBadge: document.getElementById("hub-title-badge"),

  runHudRow: document.getElementById("run-hud-row"),
  runHpVal: document.getElementById("run-hp-val"),
  runShieldPill: document.getElementById("run-shield-pill"),
  runShieldVal: document.getElementById("run-shield-val"),
  runFocusVal: document.getElementById("run-focus-val"),
  runGoldVal: document.getElementById("run-gold-val"),
  runActBadge: document.getElementById("run-act-badge"),
  runRelicsStrip: document.getElementById("run-relics-strip"),

  musicBtn: document.getElementById("music-btn"),
  muteBtn: document.getElementById("mute-btn"),
  helpBtn: document.getElementById("help-btn"),

  // Враг и слоты на монолитной арене
  enemyOverlay: document.getElementById("enemy-overlay"),
  enemyName: document.getElementById("enemy-name"),
  enemyTrait: document.getElementById("enemy-trait"),
  slotsLeft: document.getElementById("slots-left"),
  slotsRight: document.getElementById("slots-right"),
  swipeHint: document.getElementById("swipe-hint"),
  toastBox: document.getElementById("toast-box"),

  // Полоса Мастера
  dmBar: document.getElementById("dm-bar"),
  dmAvatar: document.getElementById("dm-avatar"),
  dmText: document.getElementById("dm-text"),
  dmNextBadge: document.getElementById("dm-next-badge"),

  // Нижняя панель ХАБА (Застава)
  hubPanel: document.getElementById("hub-panel"),
  hubTabBuild: document.getElementById("hub-tab-build"),
  hubTabClasses: document.getElementById("hub-tab-classes"),
  hubList: document.getElementById("hub-list"),
  hubContinueBtn: document.getElementById("hub-continue-btn"),
  hubStartBtn: document.getElementById("hub-start-btn"),

  // Нижняя панель БОЯ (Тактика Sanctum)
  battlePanel: document.getElementById("battle-panel"),
  rollPhaseBox: document.getElementById("roll-phase-box"),
  rollBtn: document.getElementById("roll-btn"),
  pouchPreview: document.getElementById("pouch-preview"),
  retreatHubBtn: document.getElementById("retreat-hub-btn"),

  solvePhaseBox: document.getElementById("solve-phase-box"),
  handRow: document.getElementById("hand-row"),
  skillsRow: document.getElementById("skills-row"),
  shieldBtn: document.getElementById("shield-btn"),
  endTurnBtn: document.getElementById("end-turn-btn"),

  // Модалки (Награда / Развилка / Костёр / Событие / Итог / Справка)
  choiceModal: document.getElementById("choice-modal"),
  choiceTag: document.getElementById("choice-tag"),
  choiceTitle: document.getElementById("choice-title"),
  choiceSub: document.getElementById("choice-sub"),
  choiceList: document.getElementById("choice-list"),
  choiceFooter: document.getElementById("choice-footer"),

  helpModal: document.getElementById("help-modal"),
  helpClose: document.getElementById("help-close")
};

const stage2d = new MonolithicStage2D(ui.stage2dCanvas);
const dm = new DungeonMasterUI({
  barEl: ui.dmBar,
  textEl: ui.dmText,
  moodEl: ui.dmAvatar,
  nextBadgeEl: ui.dmNextBadge,
  audio
});

const arena = new ArenaScene3D({
  container: ui.canvasWrap,
  labelsLayer: ui.labelsLayer,
  audio,
  canRoll: () => screenMode === "run" && run && run.phase === "NEED_ROLL" && !ui.choiceModal.classList.contains("open"),
  onSwipeThrow: (nx, ny, spd) => triggerBattleRoll(nx, ny, spd),
  onRollComplete: (outcomes) => handleBattleRollComplete(outcomes),
  onSingleRerollComplete: (outcome) => handleSingleRerollComplete(outcome)
});

function showToast(msg, ms = 2200) {
  clearTimeout(toastTimer);
  ui.toastBox.textContent = msg;
  ui.toastBox.classList.add("show");
  toastTimer = setTimeout(() => ui.toastBox.classList.remove("show"), ms);
}

// =========================================================================
// 5. ЭКРАН ЗАСТАВЫ (HUB) — СТРОЙКА И КЛАССЫ
// =========================================================================
function enterHub(reason = "boot") {
  screenMode = "hub";
  ui.choiceModal.classList.remove("open");
  arena.setVisible(false);
  stage2d.setHubMode(meta.buildings);
  audio.setMusicTheme("hub");

  ui.arenaRoot.classList.add("hub-mode");
  ui.hubHudRow.style.display = "flex";
  ui.runHudRow.style.display = "none";
  ui.enemyOverlay.style.display = "none";
  ui.swipeHint.style.display = "none";
  ui.hubPanel.style.display = "flex";
  ui.battlePanel.style.display = "none";

  requestAnimationFrame(() => stage2d.resize());
  renderHub();

  if (reason === "boot") {
    if (meta.runsPlayed === 0) {
      dm.saySequence(DM_LINES.hubWelcomeFirst);
    } else {
      dm.say("Застава ждёт. Подстрой что-нибудь из добытого Камня или сразу ныряй в новый спуск!", "narrative", true);
    }
  } else if (reason === "death") {
    dm.sayFromPool(DM_LINES.hubReturnDeath, "mock", true);
  } else if (reason === "victory") {
    dm.sayFromPool(DM_LINES.hubReturnVictory, "hype", true);
  }
}

function renderTopAudioButtons() {
  ui.musicBtn.textContent = audio.musicMuted ? "🎵✕" : "🎵";
  ui.muteBtn.textContent = audio.sfxMuted ? "🔇" : "🔊";
}

function renderHub() {
  renderTopAudioButtons();
  ui.hubStoneVal.textContent = String(meta.stone || 0);
  ui.hubShardsVal.textContent = String(meta.shards || 0);
  ui.hubTabBuild.classList.toggle("active", hubTab === "build");
  ui.hubTabClasses.classList.toggle("active", hubTab === "classes");

  const hasSavedRun = !!(run && run.hp > 0 && run.phase !== "OVER");
  ui.hubContinueBtn.style.display = hasSavedRun ? "inline-flex" : "none";
  if (hasSavedRun) {
    ui.hubContinueBtn.textContent = `▶ Продолжить (Акт ${run.act})`;
  }

  const clsObj = CLASSES.find((c) => c.id === meta.selectedClass) || CLASSES[0];
  ui.hubStartBtn.textContent = `⚔ В СПУСК (${clsObj.name})`;

  if (hubTab === "build") {
    ui.hubList.innerHTML = BUILDINGS.map((b) => {
      const lvl = meta.buildings[b.id] || 0;
      const maxed = lvl >= b.maxLvl;
      const cost = maxed ? null : b.costs[lvl];
      const canBuy = !maxed && (meta.stone || 0) >= cost.stone && (meta.shards || 0) >= cost.shards;
      const descText = maxed ? "Максимальный уровень — Застава сияет!" : b.tierDescs[lvl];

      let costStr = "МАКС";
      if (!maxed) {
        const parts = [];
        if (cost.stone > 0) parts.push(`${cost.stone}🪨`);
        if (cost.shards > 0) parts.push(`${cost.shards}✦`);
        costStr = parts.join(" ");
      }

      return `
        <div class="hub-card">
          <div class="hc-icon" style="border-color:${b.accent}66">${b.icon}</div>
          <div class="hc-info">
            <div class="hc-title" style="color:${b.accent}">${b.name} <span>ур. ${lvl}/${b.maxLvl}</span></div>
            <div class="hc-desc">${descText}</div>
          </div>
          <button class="build-btn" data-build="${b.id}" ${canBuy ? "" : "disabled"}>${costStr}</button>
        </div>
      `;
    }).join("");
  } else {
    const guildLvl = meta.buildings.guild || 0;
    ui.hubList.innerHTML = CLASSES.map((c) => {
      const unlocked = guildLvl >= c.guildLvl;
      const selected = meta.selectedClass === c.id;
      return `
        <button class="hub-card class-card${selected ? " selected" : ""}" data-cls="${c.id}" ${unlocked ? "" : "disabled"}>
          <div class="hc-icon" style="border-color:${c.accent}77;color:${c.accent}">🎲</div>
          <div class="hc-info">
            <div class="hc-title" style="color:${c.accent}">${c.name} ${selected ? "<span>✓ Выбран</span>" : ""}</div>
            <div class="hc-desc">${unlocked ? c.desc : `Откроется на ур. ${c.guildLvl} Гильдии Авантюристов.`}</div>
          </div>
        </button>
      `;
    }).join("");
  }
}

ui.hubList.addEventListener("click", (e) => {
  const buildBtn = e.target.closest("button[data-build]");
  if (buildBtn && !buildBtn.disabled) {
    audio.unlock();
    const b = BUILDING_BY_ID[buildBtn.dataset.build];
    if (!b) return;
    const lvl = meta.buildings[b.id] || 0;
    if (lvl >= b.maxLvl) return;
    const cost = b.costs[lvl];
    if ((meta.stone || 0) < cost.stone || (meta.shards || 0) < cost.shards) return;

    meta.stone -= cost.stone;
    meta.shards -= cost.shards;
    meta.buildings[b.id] = lvl + 1;
    storage.saveMeta(meta);

    audio.playBuild();
    stage2d.setHubMode(meta.buildings);
    stage2d.triggerBuildSparkle();
    if (b.dmBuild && b.dmBuild[lvl]) {
      dm.say(b.dmBuild[lvl], "hype", true);
    }
    renderHub();
    return;
  }

  const clsBtn = e.target.closest("button[data-cls]");
  if (clsBtn && !clsBtn.disabled) {
    audio.unlock();
    audio.haptic("light");
    meta.selectedClass = clsBtn.dataset.cls;
    storage.saveMeta(meta);
    renderHub();
  }
});

// =========================================================================
// 6. СОЗДАНИЕ И ЗАПУСК НОВОГО ЗАБЕГА (ROGUELIKE RUN)
// =========================================================================
function startNewRun() {
  audio.unlock();
  const cls = CLASSES.find((c) => c.id === meta.selectedClass) || CLASSES[0];
  const maxHp = getBaseMaxHp(meta, cls);
  const tvLvl = meta.buildings.tavern || 0;
  const startGold = tvLvl >= 4 ? 70 : tvLvl >= 2 ? 20 : 0;

  let nextDieId = 1;
  const startDice = cls.dice.map((d) => ({ id: nextDieId++, type: d.type, material: d.material }));
  if ((meta.buildings.forge || 0) >= 2 && startDice.length < MAX_DICE) {
    startDice.push({ id: nextDieId++, type: "d6", material: "wood" });
  }

  const startRelics = [];
  if ((meta.buildings.guild || 0) >= 3) {
    const pick = RELICS[Math.floor(Math.random() * RELICS.length)];
    startRelics.push(pick.id);
  }

  run = {
    classId: cls.id,
    act: 1,
    room: 1, // 1..4 обычные/развилки, 5 = Босс Акта
    hp: maxHp,
    maxHp,
    shield: 0,
    focus: 0,
    carryFocus: 0,
    gold: startGold,
    earnedStone: 0,
    earnedShards: 0,
    kills: 0,
    revivesLeft: tvLvl >= 3 ? 1 : 0,
    rerollsLeft: (meta.buildings.guild || 0) >= 1 ? 1 : 0,
    bonusNextFocus: 0,
    freeSkillUsedInFight: false,
    freeFlipUsedThisTurn: false,
    turnNum: 1,
    nextDieId,
    dice: startDice,
    skills: [...cls.skills],
    relics: startRelics,
    phase: "NEED_ROLL", // "NEED_ROLL" | "ROLLING" | "SOLVE" | "REWARD" | "FORK" | "EVENT" | "CAMP" | "OVER"
    hand: [],
    enemy: null,
    seenActs: [1]
  };

  meta.runsPlayed = (meta.runsPlayed || 0) + 1;
  storage.saveMeta(meta);
  enterBattleRoom("mob", true);
}

function resumeSavedRun() {
  if (!run || run.hp <= 0 || run.phase === "OVER") {
    startNewRun();
    return;
  }
  audio.unlock();
  enterRunScreen();
  const act = getActMeta(run.act);
  arena.setAct(act);
  arena.setRuneRadiusScale(getRuneScale(meta, run.relics));
  if (run.enemy) {
    stage2d.setBattleMode(run.act, run.enemy);
    audio.setMusicTheme(run.enemy.isBoss ? "boss" : "dungeon");
  }
  arena.setDicePool(run.dice);
  if (run.phase === "ROLLING") run.phase = "NEED_ROLL";
  if (run.phase === "SOLVE" && Array.isArray(run.hand) && run.hand.length > 0) {
    run.hand.forEach((h) => {
      if (!h.isPhantom && h.used) arena.markDieUsed(h.dieId, true);
    });
    selectFirstUnusedDie();
    arena.showBadges(run.hand);
  } else if (run.phase === "REWARD") {
    openRewardModal(run.enemy && (run.enemy.isBoss || run.enemy.isElite));
  } else if (run.phase === "FORK") {
    openRoomForkModal();
  } else if (run.phase === "CAMP") {
    openCampModal();
  } else if (run.phase === "EVENT") {
    openEventModal();
  }
  renderBattleUI();
}

function enterRunScreen() {
  screenMode = "run";
  ui.arenaRoot.classList.remove("hub-mode");
  ui.hubHudRow.style.display = "none";
  ui.runHudRow.style.display = "flex";
  ui.enemyOverlay.style.display = "block";
  ui.hubPanel.style.display = "none";
  ui.battlePanel.style.display = "flex";
  arena.setVisible(true);

  requestAnimationFrame(() => {
    stage2d.resize();
    arena.handleResize();
  });
}

function pickEnemyForRoom(actId, kind) {
  const pool = ENEMIES[actId] || ENEMIES[1];
  if (kind === "boss") return cloneEnemy(pool.boss);
  if (kind === "elite") {
    const e = pool.elites[Math.floor(Math.random() * pool.elites.length)];
    return cloneEnemy(e);
  }
  const m = pool.mobs[Math.floor(Math.random() * pool.mobs.length)];
  return cloneEnemy(m);
}

function enterBattleRoom(roomKind = "mob", isActStart = false) {
  enterRunScreen();
  ui.choiceModal.classList.remove("open");

  const act = getActMeta(run.act);
  run.enemy = pickEnemyForRoom(run.act, roomKind);
  run.phase = "NEED_ROLL";
  run.turnNum = 1;
  run.shield = 0;
  run.hand = [];
  run.freeSkillUsedInFight = false;
  run.freeFlipUsedThisTurn = false;
  selectedHandIdx = -1;

  stage2d.setBattleMode(run.act, run.enemy);
  arena.setAct(act);
  arena.setRuneRadiusScale(getRuneScale(meta, run.relics));
  arena.setDicePool(run.dice);
  audio.setMusicTheme(run.enemy.isBoss ? "boss" : "dungeon");

  if (isActStart && act.intro) {
    dm.saySequence(act.intro);
  } else if (run.enemy.isBoss && DM_LINES.bossEnter[run.act]) {
    dm.saySequence(DM_LINES.bossEnter[run.act]);
  } else if (run.enemy.isElite) {
    dm.say(`Ого, элитный противник — ${run.enemy.name}! Не пропусти красные слоты, награда того стоит.`, "boss", true);
  }

  storage.saveRun(run);
  renderBattleUI();
}

// =========================================================================
// 7. БОЙ: БРОСОК, МАНИПУЛЯЦИИ НАВЫКАМИ, ЗАКРЫТИЕ СЛОТОВ, ХОД ВРАГА
// =========================================================================
function selectFirstUnusedDie() {
  if (!run || !Array.isArray(run.hand)) {
    selectedHandIdx = -1;
    return;
  }
  const idx = run.hand.findIndex((d) => !d.used);
  selectedHandIdx = idx;
}

function getEffectiveSkillCost(skillId) {
  const sk = SKILLS[skillId];
  if (!sk) return 99;
  if (skillId === "flip" && run.relics.includes("free_flip") && !run.freeFlipUsedThisTurn) return 0;
  if (sk.cost === 1 && (meta.buildings.shrine || 0) >= 4 && !run.freeSkillUsedInFight) return 0;
  return sk.cost;
}

function triggerBattleRoll(dirX, dirZ, power) {
  if (!run || run.phase !== "NEED_ROLL") return;
  clearTimeout(watchdogTimer);
  dm.onAction();
  ui.swipeHint.style.display = "none";

  run.phase = "ROLLING";
  run.hand = [];
  selectedHandIdx = -1;
  renderBattleUI();

  arena.throwAll(dirX, dirZ, power);
  watchdogTimer = setTimeout(() => {
    if (run && run.phase === "ROLLING") {
      run.phase = "NEED_ROLL";
      renderBattleUI();
    }
  }, 4200);
}

function handleBattleRollComplete(outcomes) {
  clearTimeout(watchdogTimer);
  if (!run || run.phase !== "ROLLING") return;

  const cls = CLASSES.find((c) => c.id === run.classId) || CLASSES[0];
  let focusGain = getBaseFocus(meta, cls, run.relics) + (run.carryFocus || 0) + (run.bonusNextFocus || 0);
  run.carryFocus = 0;
  run.bonusNextFocus = 0;

  let ones = 0;
  const valCounts = new Map();

  run.hand = outcomes.map((o, i) => {
    if (o.inRune) focusGain += o.material === "quartz" ? 2 : 1;
    if (o.value === 1) {
      ones++;
      if (run.relics.includes("lucky_one")) focusGain += 2;
    }
    valCounts.set(o.value, (valCounts.get(o.value) || 0) + 1);
    return {
      uid: `d_${run.turnNum}_${i}`,
      dieId: o.dieId,
      type: o.type,
      material: o.material,
      value: o.value,
      maxVal: o.maxVal,
      inRune: o.inRune,
      used: false,
      isPhantom: false
    };
  });

  const hasPair = [...valCounts.values()].some((c) => c >= 2);
  if (hasPair && run.relics.includes("twin_dice")) {
    focusGain += 2;
    showToast("Зеркало Пар: +2 Фокуса!");
  }

  run.focus = Math.min(getFocusCap(meta), focusGain);
  run.freeFlipUsedThisTurn = false;
  run.phase = "SOLVE";
  selectFirstUnusedDie();

  arena.showBadges(run.hand);
  if (ones >= 2 && run.focus === 0) {
    dm.sayFromPool(DM_LINES.rolledOnesNoFocus, "mock", false);
  } else if (hasPair && Math.random() < 0.35) {
    dm.sayFromPool(DM_LINES.rolledPair, "narrative", false);
  }

  storage.saveRun(run);
  renderBattleUI();
}

function handleSingleRerollComplete(outcome) {
  clearTimeout(watchdogTimer);
  if (!run || run.phase !== "ROLLING") return;
  const target = run.hand.find((h) => !h.isPhantom && h.dieId === outcome.dieId);
  if (target) {
    target.value = outcome.value;
    target.inRune = outcome.inRune;
    target.used = false;
    if (outcome.value === 1 && run.relics.includes("lucky_one")) {
      run.focus = Math.min(getFocusCap(meta), run.focus + 2);
    }
  }
  run.phase = "SOLVE";
  arena.showBadges(run.hand);
  storage.saveRun(run);
  renderBattleUI();
}

function useSkill(skillId) {
  if (!run || run.phase !== "SOLVE" || selectedHandIdx < 0) return;
  const die = run.hand[selectedHandIdx];
  if (!die || die.used) return;
  const sk = SKILLS[skillId];
  if (!sk) return;

  const cost = getEffectiveSkillCost(skillId);
  if (run.focus < cost) {
    showToast("Не хватает Фокуса! Бросай кости в Круг Силы.");
    return;
  }

  // Проверка применимости навыка перед списанием Фокуса
  if (skillId === "nudge_up" && die.value >= die.maxVal) {
    showToast("Уже максимальная грань!");
    return;
  }
  if (skillId === "nudge_down" && die.value <= 1) {
    showToast("Ниже 1 опустить нельзя!");
    return;
  }
  if (skillId === "boost2" && die.value >= die.maxVal) {
    showToast("Уже максимальная грань!");
    return;
  }
  if (skillId === "split" && die.value < 2) {
    showToast("Единицу расколоть нельзя!");
    return;
  }

  // Списываем стоимость и флаги бесплатных применений
  if (skillId === "flip" && run.relics.includes("free_flip") && !run.freeFlipUsedThisTurn) {
    run.freeFlipUsedThisTurn = true;
  } else if (sk.cost === 1 && (meta.buildings.shrine || 0) >= 4 && !run.freeSkillUsedInFight) {
    run.freeSkillUsedInFight = true;
  } else {
    run.focus -= cost;
  }

  audio.playSkillCast();

  if (skillId === "nudge_up") {
    die.value = Math.min(die.maxVal, die.value + 1);
  } else if (skillId === "nudge_down") {
    die.value = Math.max(1, die.value - 1);
  } else if (skillId === "boost2") {
    die.value = Math.min(die.maxVal, die.value + 2);
  } else if (skillId === "flip") {
    const wasOne = die.value === 1;
    die.value = Math.max(1, Math.min(die.maxVal, die.maxVal + 1 - die.value));
    if (wasOne && die.value >= 6) {
      dm.sayFromPool(DM_LINES.flipOneToSix, "hype", false);
    }
  } else if (skillId === "split") {
    const v = die.value;
    const a = Math.ceil(v / 2);
    const b = Math.floor(v / 2);
    die.value = a;
    run.hand.splice(selectedHandIdx + 1, 0, {
      uid: `ph_${Date.now()}_${Math.random()}`,
      dieId: -1,
      type: die.type,
      material: die.material,
      value: b,
      maxVal: die.maxVal,
      inRune: false,
      used: false,
      isPhantom: true
    });
    if (v >= 6) dm.sayFromPool(DM_LINES.splitSix, "hype", false);
  } else if (skillId === "clone") {
    run.hand.splice(selectedHandIdx + 1, 0, {
      uid: `cl_${Date.now()}_${Math.random()}`,
      dieId: -1,
      type: die.type,
      material: die.material,
      value: die.value,
      maxVal: die.maxVal,
      inRune: false,
      used: false,
      isPhantom: true
    });
    showToast(`Отражение: копия [${die.value}] готова!`);
  } else if (skillId === "reroll") {
    if (!die.isPhantom && arena.rerollSingleDie(die.dieId)) {
      run.phase = "ROLLING";
      renderBattleUI();
      clearTimeout(watchdogTimer);
      watchdogTimer = setTimeout(() => {
        if (run && run.phase === "ROLLING") {
          run.phase = "SOLVE";
          renderBattleUI();
        }
      }, 3600);
      return;
    } else {
      // Переброс временной фантомной кости
      die.value = Math.floor(Math.random() * die.maxVal) + 1;
    }
  }

  arena.showBadges(run.hand);
  storage.saveRun(run);
  renderBattleUI();
}

function applyDieToSlot(slotIdx) {
  if (!run || run.phase !== "SOLVE" || selectedHandIdx < 0) return;
  const die = run.hand[selectedHandIdx];
  const slot = run.enemy && run.enemy.slots[slotIdx];
  if (!die || die.used || !slot || slot.done) return;

  if (!canDieHitSlot(die, slot)) {
    audio.haptic("light");
    showToast(`Грань ${die.value} не подходит под слот ${formatSlotCondition(slot)}. Попробуй навыки!`);
    return;
  }

  // Расходуем кость
  die.used = true;
  if (!die.isPhantom) arena.markDieUsed(die.dieId, true);

  const pierce = diePiercesArmor(die, run.relics);
  let closedSlot = false;

  if (slot.kind === "sum") {
    let power = die.value + (die.material === "obsidian" ? 3 : 0);
    if (slot.armor && !pierce) {
      slot.armor = false;
      stage2d.triggerSlotHit({ text: "🛡 БРОНЯ СБИТА", color: "#93c5fd", heavy: false });
      audio.playSlotBreak(false);
    } else {
      slot.armor = false;
      slot.rem = Math.max(0, slot.rem - power);
      if (slot.rem <= 0) {
        slot.done = true;
        closedSlot = true;
      }
      stage2d.triggerSlotHit({
        text: closedSlot ? "СЛОТ РАЗБИТ!" : `−${power}`,
        color: closedSlot ? "#ffe37d" : "#ffffff",
        heavy: closedSlot
      });
      audio.playSlotBreak(closedSlot);
    }
  } else {
    if (slot.armor && !pierce) {
      slot.armor = false;
      stage2d.triggerSlotHit({ text: "🛡 БРОНЯ СБИТА", color: "#93c5fd", heavy: false });
      audio.playSlotBreak(false);
    } else {
      slot.armor = false;
      slot.done = true;
      closedSlot = true;
      stage2d.triggerSlotHit({
        text: slot.threat > 0 ? "УГРОЗА СНЯТА!" : "ПРОБИТО!",
        color: slot.threat > 0 ? "#fde047" : "#6ee7b7",
        heavy: slot.threat > 0 || pierce
      });
      audio.playSlotBreak(slot.threat > 0);
    }
  }

  // --- ЭФФЕКТЫ МАТЕРИАЛОВ И РЕЛИКВИЙ ПРИ УДАРЕ ---
  if (die.material === "meteor") {
    let stripped = 0;
    run.enemy.slots.forEach((s) => {
      if (!s.done && s.armor) { s.armor = false; stripped++; }
    });
    if (stripped > 0) showToast("Метеорит: вся броня врага расколота!");
  }

  if (die.material === "amber" && closedSlot) {
    run.gold += 4;
    showToast("Янтарь: +4 🪙");
  }

  if (die.material === "bloodstone" && closedSlot && slot.threat > 0) {
    run.hp = Math.min(run.maxHp, run.hp + 2);
    showToast("Гелиотроп: +2 ❤️");
  }

  if (die.material === "ruby" && closedSlot) {
    // Рикошет: сбивает 1 броню или снимает 3 с открытой Суммы
    const sumS = run.enemy.slots.find((s) => !s.done && s.kind === "sum");
    const armS = run.enemy.slots.find((s) => !s.done && s.armor);
    if (armS) {
      armS.armor = false;
      showToast("Рубин (Рикошет): броня соседа сбита!");
    } else if (sumS) {
      sumS.rem = Math.max(0, sumS.rem - 3);
      if (sumS.rem <= 0) sumS.done = true;
      showToast("Рубин (Рикошет): −3 к Сумме!");
    }
  }

  if (closedSlot && slot.threat > 0 && run.relics.includes("echo_spark")) {
    run.focus = Math.min(getFocusCap(meta), run.focus + 1);
  }

  if (die.value >= 6 && run.relics.includes("six_fury")) {
    const sumS = run.enemy.slots.find((s) => !s.done && s.kind === "sum");
    if (sumS) {
      sumS.rem = Math.max(0, sumS.rem - 2);
      if (sumS.rem <= 0) sumS.done = true;
    }
  }

  selectFirstUnusedDie();
  arena.showBadges(run.hand);

  // Проверка полной победы над монстром!
  if (run.enemy.slots.every((s) => s.done)) {
    handleEnemyDefeated();
    return;
  }

  storage.saveRun(run);
  renderBattleUI();
}

function sendSelectedDieToShield() {
  if (!run || run.phase !== "SOLVE" || selectedHandIdx < 0) return;
  const die = run.hand[selectedHandIdx];
  if (!die || die.used) return;

  const power = getDieShieldPower(die, run.relics);
  die.used = true;
  if (!die.isPhantom) arena.markDieUsed(die.dieId, true);

  run.shield = (run.shield || 0) + power;
  audio.playShield();
  showToast(`🛡 Щит усилен на +${power}!`);
  selectFirstUnusedDie();
  arena.showBadges(run.hand);
  storage.saveRun(run);
  renderBattleUI();
}

function getIncomingThreat() {
  if (!run || !run.enemy) return 0;
  return run.enemy.slots.reduce((acc, s) => acc + (!s.done ? s.threat || 0 : 0), 0);
}

function endPlayerTurn() {
  if (!run || run.phase !== "SOLVE") return;

  // Перенос Фокуса от реликвии Хладнокровие
  if (run.relics.includes("calm_mind") && run.focus > 0) {
    run.carryFocus = Math.min(3, run.focus);
  } else {
    run.carryFocus = 0;
  }

  const rawThreat = getIncomingThreat();
  const blocked = Math.min(rawThreat, run.shield || 0);
  const netDmg = Math.max(0, rawThreat - blocked);

  if (rawThreat > 0) {
    if (netDmg > 0) {
      run.hp = Math.max(0, run.hp - netDmg);
      audio.playEnemyHit();
      stage2d.triggerEnemyAttack(`−${netDmg} ❤️`);
      arena.addShake(0.18);
      dm.sayFromPool(DM_LINES.tookDamage, "mock", false);

      // Реликвия Шипастая Броня
      if (run.relics.includes("thorns")) {
        const sumS = run.enemy.slots.find((s) => !s.done && s.kind === "sum");
        if (sumS) {
          sumS.rem = Math.max(0, sumS.rem - 4);
          if (sumS.rem <= 0) sumS.done = true;
        }
      }
    } else {
      audio.playShield();
      stage2d.triggerSlotHit({ text: `🛡 БЛОК (${blocked})`, color: "#7dd3fc", heavy: false });
      dm.sayFromPool(DM_LINES.shieldSave, "hype", false);
    }
  }

  // Проверка смерти игрока (с учётом воскрешения от Таверны ур. 3!)
  if (run.hp <= 0) {
    if (run.revivesLeft > 0) {
      run.revivesLeft -= 1;
      run.hp = 5;
      audio.playBuild();
      dm.say("Таверна ур. 3 спасает шкуру! Трактирщик подкинул флягу — встаёшь с 5 ХП!", "hype", true);
    } else {
      finishRun(false);
      return;
    }
  }

  // Если Шипастая Броня добила монстра:
  if (run.enemy.slots.every((s) => s.done)) {
    handleEnemyDefeated();
    return;
  }

  // Уникальные механики боссов в конце хода!
  if (run.enemy.isBoss) {
    if (run.act === 1 && run.turnNum % 2 === 0) {
      const brokenThreat = run.enemy.slots.find((s) => s.done && s.threat > 0);
      if (brokenThreat) {
        brokenThreat.done = false;
        dm.sayFromPool(DM_LINES.bossRegen, "boss", false);
      }
    } else if (run.act === 2) {
      const unarmored = run.enemy.slots.find((s) => !s.done && !s.armor);
      if (unarmored) {
        unarmored.armor = true;
        showToast("Костяной Рыцарь поднял Броню на слот!");
      }
    } else if (run.act === 3) {
      run.carryFocus = Math.max(0, run.carryFocus - 1);
      if (run.turnNum % 2 === 0) {
        const bt = run.enemy.slots.find((s) => s.done && s.threat > 0);
        if (bt) {
          bt.done = false;
          dm.sayFromPool(DM_LINES.bossRegen, "boss", false);
        }
      }
    } else if (run.act === 4 && run.turnNum % 2 === 0) {
      const anyDone = run.enemy.slots.find((s) => s.done);
      if (anyDone) {
        anyDone.done = false;
        if (anyDone.kind === "sum") anyDone.rem = Math.ceil(anyDone.v * 0.5);
      }
      arena.setGravity(run.turnNum % 4 === 0 ? -19 : -38);
      dm.say("Право Вето Мастера! Один слот вернулся, а гравитация поехала!", "boss", false);
    }
  }

  run.turnNum += 1;
  run.shield = 0;
  run.focus = 0;
  run.hand = [];
  selectedHandIdx = -1;
  run.phase = "NEED_ROLL";
  arena.resetAllUsed();
  arena.clearBadges();
  storage.saveRun(run);
  renderBattleUI();
}

function handleEnemyDefeated() {
  const mon = run.enemy;
  run.kills += 1;

  // Награды: Золото (на забег) + Камень Руин 🪨 + Осколки Грани ✦ (в Заставу!)
  const guildStoneMul = (meta.buildings.guild || 0) >= 2 ? 1.25 : 1.0;
  const goldMul = run.relics.includes("gold_tooth") ? 1.4 : 1.0;

  const goldGain = Math.round((mon.isBoss ? 32 : mon.isElite ? 22 : 12) * (1 + (run.act - 1) * 0.35) * goldMul);
  let stoneGain = Math.round((mon.isBoss ? 7 : mon.isElite ? 5 : 3) * (1 + (run.act - 1) * 0.28) * guildStoneMul);
  if (run.relics.includes("stone_bag")) stoneGain += 2;

  let shardGain = mon.isBoss ? 4 + run.act * 2 : mon.isElite ? 2 + run.act : (run.act >= 2 ? 1 : 0);
  if ((mon.isBoss || mon.isElite) && run.relics.includes("shard_eye")) shardGain += 2;

  run.gold += goldGain;
  run.earnedStone += stoneGain;
  run.earnedShards += shardGain;

  if (run.relics.includes("vamp_fang")) {
    run.hp = Math.min(run.maxHp, run.hp + 2);
  }

  audio.playKill(mon.isBoss);
  const rewardPopup = shardGain > 0 ? `+${goldGain}🪙 +${stoneGain}🪨 +${shardGain}✦` : `+${goldGain}🪙 +${stoneGain}🪨`;
  stage2d.triggerKill(rewardPopup);
  if (mon.isBoss) arena.celebrateBurst();

  // Живые реплики Мастера
  if (mon.isBoss) {
    if (DM_LINES.bossWin[run.act]) dm.saySequence(DM_LINES.bossWin[run.act]);
  } else if (run.hp <= 3) {
    dm.sayFromPool(DM_LINES.closeCall, "hype", false);
  } else if (run.turnNum === 1) {
    dm.sayFromPool(DM_LINES.oneTurnKill, "mock", false);
  }

  // Финальный Босс Акта IV побеждён!
  if (mon.isBoss && run.act >= 4) {
    setTimeout(() => finishRun(true), 950);
    return;
  }

  run.phase = "REWARD";
  storage.saveRun(run);
  renderBattleUI();

  setTimeout(() => {
    openRewardModal(mon.isBoss || mon.isElite);
  }, 750);
}

// =========================================================================
// 8. НАГРАДЫ ПОСЛЕ БОЯ, РАЗВИЛКИ КОМНАТ, КОСТЁР И СОБЫТИЯ
// =========================================================================
function buildRewardOptions(isBigFight) {
  const opts = [];

  // 1. Реликвия
  const availRelics = RELICS.filter((r) => !run.relics.includes(r.id));
  if (availRelics.length > 0) {
    const r = availRelics[Math.floor(Math.random() * availRelics.length)];
    opts.push({
      tag: isBigFight ? "РЕДКАЯ РЕЛИКВИЯ" : "РЕЛИКВИЯ",
      title: r.name,
      desc: r.desc,
      accent: r.color,
      apply: () => {
        run.relics.push(r.id);
        arena.setRuneRadiusScale(getRuneScale(meta, run.relics));
      }
    });
  }

  // 2. Кость (новая или смена многогранника по уровню Башни)
  const unlockedTypes = getUnlockedDiceTypes(meta);
  if (run.dice.length < MAX_DICE && (run.dice.length < 4 || Math.random() < 0.5)) {
    const pickType = unlockedTypes[Math.floor(Math.random() * unlockedTypes.length)] || "d6";
    opts.push({
      tag: "НОВАЯ КОСТЬ",
      title: `+1 кость ${DICE_META[pickType].label} (Дуб)`,
      desc: DICE_META[pickType].desc,
      accent: "#6ee7b7",
      apply: () => {
        run.dice.push({ id: run.nextDieId++, type: pickType, material: "wood" });
      }
    });
  } else {
    // Превратить одну из d6 в старший открытый многогранник (или добавить d6 если Башня 0)
    const upgradeable = run.dice.find((d) => d.type === "d6" && unlockedTypes.length > 1);
    const higher = unlockedTypes.filter((t) => t !== "d6");
    if (upgradeable && higher.length > 0) {
      const targetT = higher[Math.floor(Math.random() * higher.length)];
      opts.push({
        tag: "ОГРАНКА КОСТИ",
        title: `Кость d6 → ${DICE_META[targetT].label}`,
        desc: DICE_META[targetT].desc,
        accent: "#c084fc",
        apply: () => {
          upgradeable.type = targetT;
        }
      });
    } else if (run.dice.length < MAX_DICE) {
      opts.push({
        tag: "НОВАЯ КОСТЬ",
        title: "+1 кость d6 (Дуб)",
        desc: "Больше костей — легче закрывать слоты врага за один ход.",
        accent: "#6ee7b7",
        apply: () => {
          run.dice.push({ id: run.nextDieId++, type: "d6", material: "wood" });
        }
      });
    }
  }

  // 3. Перековка материала (с учётом уровня Кузницы Заставы) ИЛИ новый продвинутый навык
  const maxMatTier = getUnlockedMatTier(meta);
  const reforgeCand = run.dice.find((d) => {
    const nexts = (MATERIAL_META[d.material] && MATERIAL_META[d.material].next) || [];
    return nexts.some((nk) => (MATERIAL_META[nk].tier || 0) <= maxMatTier);
  });

  const advSkills = ["boost2", "split", "clone"].filter((sid) => !run.skills.includes(sid));
  if (reforgeCand && (advSkills.length === 0 || Math.random() < 0.6)) {
    const validNext = MATERIAL_META[reforgeCand.material].next.filter((nk) => MATERIAL_META[nk].tier <= maxMatTier);
    const targetMat = validNext[Math.floor(Math.random() * validNext.length)];
    const tm = MATERIAL_META[targetMat];
    opts.push({
      tag: "ПЕРЕКОВКА",
      title: `${DICE_META[reforgeCand.type].label} → ${tm.name}`,
      desc: tm.desc,
      accent: tm.swatch === "#1c1c29" ? "#ffd86e" : tm.swatch,
      apply: () => {
        reforgeCand.material = targetMat;
      }
    });
  } else if (advSkills.length > 0) {
    const sid = advSkills[Math.floor(Math.random() * advSkills.length)];
    const sk = SKILLS[sid];
    opts.push({
      tag: "НОВЫЙ НАВЫК",
      title: `${sk.name} (${sk.cost}✦)`,
      desc: `${sk.desc} (Заменит базовый «Сдвиг −1» или «Докрутку»).`,
      accent: sk.color,
      apply: () => {
        const repIdx = run.skills.indexOf("nudge_down");
        if (repIdx >= 0) run.skills[repIdx] = sid;
        else run.skills[0] = sid;
      }
    });
  }

  // Гарантированный 3-й вариант (Привал + Камень Руин)
  while (opts.length < 3) {
    opts.push({
      tag: "ТРОФЕЙ",
      title: "Перевязка + Камень",
      desc: "Восстановить +4 ХП и забрать +4 Камня Руин 🪨 в Заставу.",
      accent: "#fbbf24",
      apply: () => {
        run.hp = Math.min(run.maxHp, run.hp + 4);
        run.earnedStone += 4;
      }
    });
  }
  return opts.slice(0, 3);
}

function openRewardModal(isBigFight = false) {
  run.phase = "REWARD";
  const opts = buildRewardOptions(isBigFight);

  ui.choiceTag.textContent = isBigFight ? "ТРОФЕЙНАЯ КОМНАТА" : "ПОБЕДА В БОЮ";
  ui.choiceTitle.textContent = "Выбери награду";
  ui.choiceSub.textContent = `В мешке: +${run.earnedStone}🪨  +${run.earnedShards}✦ (заберёшь в Заставу)`;

  ui.choiceList.innerHTML = "";
  opts.forEach((o) => {
    const btn = document.createElement("button");
    btn.className = "modal-card";
    btn.style.borderColor = `${o.accent}66`;
    btn.innerHTML = `
      <div class="mc-tag" style="color:${o.accent}">${o.tag}</div>
      <div class="mc-title">${o.title}</div>
      <div class="mc-desc">${o.desc}</div>
    `;
    btn.addEventListener("click", () => {
      audio.unlock();
      audio.playBuild();
      o.apply();
      proceedAfterReward();
    });
    ui.choiceList.appendChild(btn);
  });

  ui.choiceFooter.innerHTML = "";
  if (run.rerollsLeft > 0) {
    const rb = document.createElement("button");
    rb.className = "sec-btn";
    rb.textContent = `🎲 Обновить награды (${run.rerollsLeft})`;
    rb.addEventListener("click", () => {
      audio.unlock();
      audio.haptic("medium");
      run.rerollsLeft -= 1;
      openRewardModal(isBigFight);
    });
    ui.choiceFooter.appendChild(rb);
  }

  ui.choiceModal.classList.add("open");
}

function proceedAfterReward() {
  // Если только что победили Босса Акта (комната 5) -> переходим в следующий Акт!
  if (run.room >= 5) {
    run.act += 1;
    run.room = 1;
    run.revivesLeft = (meta.buildings.tavern || 0) >= 3 ? 1 : 0;
    if (run.act > (meta.bestAct || 1)) {
      meta.bestAct = run.act;
      storage.saveMeta(meta);
    }
    enterBattleRoom("mob", true);
    return;
  }

  run.room += 1;
  if (run.room >= 5) {
    // Комната 5 — всегда Босс Акта!
    enterBattleRoom("boss", false);
    return;
  }

  run.phase = "FORK";
  storage.saveRun(run);
  openRoomForkModal();
}

function openRoomForkModal() {
  ui.choiceTag.textContent = `АКТ ${run.act} • КОМНАТА ${run.room} ИЗ 5`;
  ui.choiceTitle.textContent = "Куда идём дальше?";
  ui.choiceSub.textContent = run.room === 4 ? "За этой комнатой ждёт Босс Акта!" : "Выбери следующую дверь";

  const roomPool = [
    { kind: "mob",   tag: "БОЙ",     title: "⚔ Обычная стычка",     desc: "Золото, Камень Руин и выбор награды.", accent: "#e2b258" },
    { kind: "elite", tag: "РИСК",    title: "💀 Элитный враг",      desc: "Сложный бой, но падают Осколки Грани ✦ и редкий лут!", accent: "#f87171" },
    { kind: "camp",  tag: "ПРИВАЛ",  title: "🔥 Костёр и Кузня",    desc: "Подлечить ХП или перековать кость за золото.", accent: "#6ee7b7" },
    { kind: "event", tag: "ЗАГАДКА", title: "❓ Встреча Мастера",   desc: "Короткое D&D-событие с выбором.", accent: "#c084fc" }
  ];

  // На комнате 4 перед боссом всегда предлагаем Костёр как один из вариантов!
  const count = (meta.buildings.tower || 0) >= 2 ? 3 : 2;
  const picks = [];
  if (run.room === 4) {
    picks.push(roomPool[2]); // Костёр
    picks.push(Math.random() < 0.55 ? roomPool[1] : roomPool[0]);
    if (count === 3) picks.push(roomPool[3]);
  } else {
    const shuffled = [...roomPool].sort(() => Math.random() - 0.5);
    picks.push(...shuffled.slice(0, count));
  }

  ui.choiceList.innerHTML = "";
  picks.forEach((p) => {
    const btn = document.createElement("button");
    btn.className = "modal-card";
    btn.style.borderColor = `${p.accent}66`;
    btn.innerHTML = `
      <div class="mc-tag" style="color:${p.accent}">${p.tag}</div>
      <div class="mc-title">${p.title}</div>
      <div class="mc-desc">${p.desc}</div>
    `;
    btn.addEventListener("click", () => {
      audio.unlock();
      audio.haptic("light");
      if (p.kind === "mob" || p.kind === "elite") {
        enterBattleRoom(p.kind, false);
      } else if (p.kind === "camp") {
        run.phase = "CAMP";
        storage.saveRun(run);
        openCampModal();
      } else {
        run.phase = "EVENT";
        storage.saveRun(run);
        openEventModal();
      }
    });
    ui.choiceList.appendChild(btn);
  });

  ui.choiceFooter.innerHTML = "";
  ui.choiceModal.classList.add("open");
}

function openCampModal() {
  const healAmt = 5 + ((meta.buildings.tavern || 0) >= 1 ? 2 : 0);
  const maxTier = getUnlockedMatTier(meta);
  const discount = (meta.buildings.forge || 0) >= 4 ? 0.8 : 1.0;

  ui.choiceTag.textContent = "ПРИВАЛ В ПОДЗЕМЕЛЬЕ";
  ui.choiceTitle.textContent = "Костёр и Полевая Кузня";
  ui.choiceSub.textContent = `ХП: ${run.hp}/${run.maxHp} • Золото: ${run.gold} 🪙`;

  ui.choiceList.innerHTML = "";

  // 1. Отдых у костра
  const healBtn = document.createElement("button");
  healBtn.className = "modal-card";
  healBtn.style.borderColor = "#6ee7b777";
  healBtn.innerHTML = `
    <div class="mc-tag" style="color:#6ee7b7">ОТДЫХ</div>
    <div class="mc-title">🔥 Перевести дух (+${healAmt} ❤️)</div>
    <div class="mc-desc">Восстанавливает здоровье и даёт +1 Фокус на начало следующего боя.</div>
  `;
  healBtn.addEventListener("click", () => {
    audio.unlock();
    audio.playBuild();
    run.hp = Math.min(run.maxHp, run.hp + healAmt);
    run.bonusNextFocus = (run.bonusNextFocus || 0) + 1;
    dm.say("Немного передохнули у огня — пора двигаться дальше.", "narrative", false);
    proceedAfterReward();
  });
  ui.choiceList.appendChild(healBtn);

  // 2. Полевая перековка кости (разветвление в 3 ветки для Дуба!)
  const woodDie = run.dice.find((d) => d.material === "wood");
  const nextUpDie = run.dice.find((d) => {
    const nx = (MATERIAL_META[d.material] && MATERIAL_META[d.material].next) || [];
    return nx.length === 1 && MATERIAL_META[nx[0]].tier <= maxTier;
  });

  if (maxTier >= 1 && woodDie) {
    const cost = Math.round(25 * discount);
    const box = document.createElement("div");
    box.className = "camp-branch-box";
    box.innerHTML = `<div class="mc-tag" style="color:#fb923c">ПЕРЕКОВАТЬ ${DICE_META[woodDie.type].label} (ДУБ) ЗА ${cost} 🪙</div>`;
    const grid = document.createElement("div");
    grid.className = "branch-grid";
    ["iron", "amber", "quartz"].forEach((mk) => {
      const tm = MATERIAL_META[mk];
      const br = BRANCH_LABELS[tm.branch];
      const b = document.createElement("button");
      b.className = "branch-btn";
      b.disabled = run.gold < cost;
      b.style.borderColor = `${br.color}77`;
      b.innerHTML = `
        <div class="br-top"><span class="dot" style="background:${tm.swatch}"></span>${tm.name}</div>
        <div class="br-fx" style="color:${br.color}">${tm.tag}</div>
      `;
      b.addEventListener("click", () => {
        if (run.gold < cost) return;
        audio.unlock();
        audio.playBuild();
        run.gold -= cost;
        woodDie.material = mk;
        dm.say(`Перековал в ${tm.name}! ${tm.desc}`, "hype", true);
        proceedAfterReward();
      });
      grid.appendChild(b);
    });
    box.appendChild(grid);
    ui.choiceList.appendChild(box);
  } else if (nextUpDie) {
    const nextKey = MATERIAL_META[nextUpDie.material].next[0];
    const tm = MATERIAL_META[nextKey];
    const cost = Math.round((tm.tier === 3 ? 65 : 40) * discount);
    const b = document.createElement("button");
    b.className = "modal-card";
    b.disabled = run.gold < cost;
    b.style.borderColor = "#facc1577";
    b.innerHTML = `
      <div class="mc-tag" style="color:#facc15">КОВКА ТИРА ${tm.tier} (${cost} 🪙)</div>
      <div class="mc-title">⚒ ${MATERIAL_META[nextUpDie.material].name} → ${tm.name}</div>
      <div class="mc-desc">${tm.desc}</div>
    `;
    b.addEventListener("click", () => {
      if (run.gold < cost) return;
      audio.unlock();
      audio.playBuild();
      run.gold -= cost;
      nextUpDie.material = nextKey;
      dm.say(`Серьёзная вещь — ${tm.name}! ${tm.desc}`, "awe", true);
      proceedAfterReward();
    });
    ui.choiceList.appendChild(b);
  }

  // 3. Собрать Камень Руин у костра
  const mineBtn = document.createElement("button");
  mineBtn.className = "modal-card";
  mineBtn.style.borderColor = "#94a3b866";
  mineBtn.innerHTML = `
    <div class="mc-tag" style="color:#cbd5e1">ДОБЫЧА ДЛЯ ЗАСТАВЫ</div>
    <div class="mc-title">🪨 Разобрать старую кладку (+6 Камня)</div>
    <div class="mc-desc">Надёжный вклад в стройку Заставы.</div>
  `;
  mineBtn.addEventListener("click", () => {
    audio.unlock();
    audio.playSlotBreak(false);
    run.earnedStone += 6;
    proceedAfterReward();
  });
  ui.choiceList.appendChild(mineBtn);

  ui.choiceFooter.innerHTML = "";
  ui.choiceModal.classList.add("open");
}

function openEventModal() {
  currentEvent = RUN_EVENTS[Math.floor(Math.random() * RUN_EVENTS.length)];
  ui.choiceTag.textContent = "ВСТРЕЧА В ПОДЗЕМЕЛЬЕ";
  ui.choiceTitle.textContent = currentEvent.title;
  ui.choiceSub.textContent = currentEvent.dm;

  ui.choiceList.innerHTML = "";
  currentEvent.choices.forEach((c) => {
    const btn = document.createElement("button");
    btn.className = "modal-card";
    btn.innerHTML = `
      <div class="mc-title">${c.label}</div>
      <div class="mc-desc">${c.desc}</div>
    `;
    btn.addEventListener("click", () => {
      audio.unlock();
      resolveEventChoice(c.kind);
    });
    ui.choiceList.appendChild(btn);
  });

  ui.choiceFooter.innerHTML = "";
  ui.choiceModal.classList.add("open");
}

function resolveEventChoice(kind) {
  if (kind === "gamble") {
    if (run.gold >= 20 && Math.random() < 0.65) {
      run.gold += 35;
      run.earnedStone += 3;
      audio.playKill(false);
      dm.say("Выиграл у гоблинов! +35 золота и +3 Камня — редкое везение.", "hype", true);
    } else {
      const lost = Math.min(20, run.gold);
      run.gold -= lost;
      audio.playEnemyHit();
      dm.say(lost > 0 ? "Гоблины оказались шустрее: минус 20 золота." : "Золота на ставку не нашлось, гоблины лишь фыркнули.", "mock", true);
    }
  } else if (kind === "safe_stone") {
    run.earnedStone += 4;
    audio.playBuild();
    dm.say("Тихо и без риска: +4 Камня Руин в мешок.", "narrative", false);
  } else if (kind === "heal_focus") {
    run.hp = Math.min(run.maxHp, run.hp + 6);
    run.bonusNextFocus = (run.bonusNextFocus || 0) + 2;
    audio.playBuild();
    dm.say("Тепло алтаря затянуло раны (+6 ХП) и дало +2 Фокуса!", "hype", true);
  } else if (kind === "blood_meta") {
    run.hp = Math.max(1, run.hp - 2);
    run.earnedStone += 5;
    run.earnedShards += 3;
    audio.playSlotBreak(true);
    dm.say("Отколол хороший кусок для Заставы (+5🪨 +3✦), но алтарь цапнул на 2 ХП.", "narrative", true);
  } else if (kind === "free_reforge") {
    const maxTier = Math.max(1, getUnlockedMatTier(meta));
    const cand = run.dice.find((d) => {
      const nx = (MATERIAL_META[d.material] && MATERIAL_META[d.material].next) || [];
      return nx.some((nk) => MATERIAL_META[nk].tier <= maxTier);
    });
    if (cand) {
      const valid = MATERIAL_META[cand.material].next.filter((nk) => MATERIAL_META[nk].tier <= maxTier);
      const mk = valid[Math.floor(Math.random() * valid.length)];
      cand.material = mk;
      audio.playBuild();
      dm.say(`Бесплатная перековка! Одна твоя кость стала ${MATERIAL_META[mk].name}.`, "hype", true);
    } else {
      run.earnedStone += 5;
      audio.playBuild();
      dm.say("Ковать уже нечего — забрал +5 Камня Руин.", "narrative", true);
    }
  } else if (kind === "stone_gold") {
    run.earnedStone += 5;
    run.gold += 20;
    audio.playBuild();
    dm.say("+5 Камня и +20 золота — добротный улов.", "narrative", false);
  } else if (kind === "free_relic") {
    const avail = RELICS.filter((r) => !run.relics.includes(r.id));
    if (avail.length > 0) {
      const r = avail[Math.floor(Math.random() * avail.length)];
      run.relics.push(r.id);
      arena.setRuneRadiusScale(getRuneScale(meta, run.relics));
      audio.playBuild();
      dm.say(`Стащил из моих заметок реликвию «${r.name}»!`, "awe", true);
    } else {
      run.earnedShards += 3;
      audio.playBuild();
    }
  } else if (kind === "free_shards") {
    run.earnedShards += 4;
    audio.playBuild();
    dm.say("Четыре Осколка Грани перекочевали в твой карман!", "hype", true);
  }

  currentEvent = null;
  proceedAfterReward();
}

function finishRun(isVictory) {
  run.phase = "OVER";
  // Зачисляем добытые Камень и Осколки в Заставу!
  const bonusStone = isVictory ? 12 : 0;
  const bonusShards = isVictory ? 8 : 0;
  const totalStone = (run.earnedStone || 0) + bonusStone;
  const totalShards = (run.earnedShards || 0) + bonusShards;

  meta.stone = (meta.stone || 0) + totalStone;
  meta.shards = (meta.shards || 0) + totalShards;
  if (isVictory) meta.victories = (meta.victories || 0) + 1;
  if (run.act > (meta.bestAct || 1)) meta.bestAct = run.act;
  storage.saveMeta(meta);
  storage.clearRun();
  run = null;

  if (isVictory) audio.playKill(true);
  else audio.playDefeat();

  ui.choiceTag.textContent = isVictory ? "КАМПАНИЯ ПРОЙДЕНА" : "ЗАБЕГ ОКОНЧЕН";
  ui.choiceTitle.textContent = isVictory ? "🏆 Победа над Мастером!" : "💀 Ты пал в подземелье";
  ui.choiceSub.textContent = isVictory
    ? "Все трофеи и бонус чемпиона доставлены в Заставу!"
    : "Всё добытое за спуск ты уносишь обратно в Заставу — время отстраиваться!";

  ui.choiceList.innerHTML = `
    <div class="summary-grid">
      <div class="sum-box"><div class="sum-lbl">Камень Руин</div><div class="sum-val">+${totalStone} 🪨</div></div>
      <div class="sum-box"><div class="sum-lbl">Осколки Грани</div><div class="sum-val" style="color:#e9d5ff">+${totalShards} ✦</div></div>
    </div>
  `;

  ui.choiceFooter.innerHTML = "";
  const backBtn = document.createElement("button");
  backBtn.className = "roll-btn";
  backBtn.textContent = "ВЕРНУТЬСЯ В ЗАСТАВУ";
  backBtn.addEventListener("click", () => {
    audio.unlock();
    enterHub(isVictory ? "victory" : "death");
  });
  ui.choiceFooter.appendChild(backBtn);
  ui.choiceModal.classList.add("open");
}

// =========================================================================
// 9. РЕНДЕР БОЕВОГО ИНТЕРФЕЙСА
// =========================================================================
function renderBattleUI() {
  if (!run || screenMode !== "run") return;
  renderTopAudioButtons();

  ui.runHpVal.textContent = `${run.hp}/${run.maxHp}`;
  ui.runShieldPill.style.display = (run.shield || 0) > 0 ? "flex" : "none";
  ui.runShieldVal.textContent = String(run.shield || 0);
  ui.runFocusVal.textContent = `${run.focus}/${getFocusCap(meta)}`;
  ui.runGoldVal.textContent = String(run.gold || 0);
  ui.runActBadge.textContent = `Акт ${run.act} • ${run.room}/5`;

  // Реликвии забега
  if (run.relics.length > 0) {
    ui.runRelicsStrip.style.display = "flex";
    ui.runRelicsStrip.innerHTML = run.relics
      .map((rid) => {
        const r = RELIC_BY_ID[rid];
        return r ? `<button class="relic-dot" data-rid="${rid}" style="border-color:${r.color};color:${r.color}">◈</button>` : "";
      })
      .join("");
  } else {
    ui.runRelicsStrip.style.display = "none";
  }

  // Враг и его слоты уязвимостей
  const mon = run.enemy;
  if (mon) {
    ui.enemyName.textContent = mon.isBoss ? `♛ ${mon.name}` : mon.isElite ? `★ ${mon.name}` : mon.name;
    ui.enemyTrait.style.display = mon.trait ? "block" : "none";
    ui.enemyTrait.textContent = mon.trait || "";

    const selDie = run.phase === "SOLVE" && selectedHandIdx >= 0 ? run.hand[selectedHandIdx] : null;
    const renderSlotTile = (s) => {
      const valid = !s.done && selDie && canDieHitSlot(selDie, s);
      let cls = "slot-tile";
      if (s.done) cls += " done";
      else {
        if (s.threat > 0) cls += " threat";
        if (s.armor) cls += " armored";
        if (valid) cls += " valid";
      }
      const condText = s.done ? "✓" : formatSlotCondition(s);
      const badges = !s.done
        ? `${s.armor ? `<span class="s-arm">🛡</span>` : ""}${s.threat > 0 ? `<span class="s-thr">⚔${s.threat}</span>` : ""}`
        : "";
      return `
        <button class="${cls}" data-slot="${s.idx}" ${s.done ? "disabled" : ""}>
          <div class="s-cond">${condText}</div>
          ${badges ? `<div class="s-meta">${badges}</div>` : ""}
        </button>
      `;
    };
    const leftHtml = [];
    const rightHtml = [];
    mon.slots.forEach((s, i) => {
      if (i % 2 === 0) leftHtml.push(renderSlotTile(s));
      else rightHtml.push(renderSlotTile(s));
    });
    ui.slotsLeft.innerHTML = leftHtml.join("");
    ui.slotsRight.innerHTML = rightHtml.join("");
  }

  // Нижняя тактическая панель: Фаза броска ИЛИ Фаза решения пазла
  const inSolve = run.phase === "SOLVE";
  ui.rollPhaseBox.style.display = inSolve ? "none" : "flex";
  ui.solvePhaseBox.style.display = inSolve ? "flex" : "none";
  ui.swipeHint.style.display = run.phase === "NEED_ROLL" ? "block" : "none";

  if (!inSolve) {
    ui.rollBtn.disabled = run.phase !== "NEED_ROLL";
    ui.rollBtn.textContent = run.phase === "ROLLING" ? "КОСТИ В ПОЛЁТЕ..." : "🎲 БРОСИТЬ КОСТИ";
    ui.pouchPreview.innerHTML = run.dice
      .map((d) => {
        const m = MATERIAL_META[d.material] || MATERIAL_META.wood;
        return `<span class="p-chip"><span class="dot" style="background:${m.swatch}"></span>${DICE_META[d.type].label}</span>`;
      })
      .join("");
  } else {
    // Выпавшие грани в руке
    ui.handRow.innerHTML = run.hand
      .map((h, idx) => {
        const mm = MATERIAL_META[h.material] || MATERIAL_META.wood;
        let cls = "hand-die";
        if (h.used) cls += " used";
        if (idx === selectedHandIdx && !h.used) cls += " selected";
        if (h.inRune) cls += " in-rune";
        return `
          <button class="${cls}" data-hidx="${idx}" ${h.used ? "disabled" : ""}>
            <span class="hd-val">${h.value}</span>
            <span class="hd-sub"><span class="dot" style="background:${mm.swatch}"></span>${DICE_META[h.type].label}</span>
          </button>
        `;
      })
      .join("");

    // Навыки манипуляции
    const selDie = selectedHandIdx >= 0 ? run.hand[selectedHandIdx] : null;
    ui.skillsRow.innerHTML = run.skills
      .map((sid) => {
        const sk = SKILLS[sid];
        if (!sk) return "";
        const cost = getEffectiveSkillCost(sid);
        const canCast = !!selDie && !selDie.used && run.focus >= cost;
        return `
          <button class="skill-btn" data-skill="${sid}" ${canCast ? "" : "disabled"} style="border-color:${sk.color}66">
            <span class="sk-lbl" style="color:${sk.color}">${sk.label}</span>
            <span class="sk-cost">${cost === 0 ? "0✦" : `${cost}✦`}</span>
          </button>
        `;
      })
      .join("");

    // Кнопки Щита и Конца хода (с точным предпросмотром входящего урона!)
    if (selDie && !selDie.used) {
      ui.shieldBtn.disabled = false;
      ui.shieldBtn.textContent = `🛡 В Щит (+${getDieShieldPower(selDie, run.relics)})`;
    } else {
      ui.shieldBtn.disabled = true;
      ui.shieldBtn.textContent = "🛡 В Щит";
    }

    const incoming = Math.max(0, getIncomingThreat() - (run.shield || 0));
    ui.endTurnBtn.classList.toggle("danger", incoming > 0);
    ui.endTurnBtn.textContent = incoming > 0 ? `Конец хода (−${incoming} ❤️)` : "Конец хода (0 урона)";
  }
}

// =========================================================================
// 10. ПРИВЯЗКА СОБЫТИЙ
// =========================================================================
ui.hubTabBuild.addEventListener("click", () => {
  audio.unlock();
  hubTab = "build";
  renderHub();
});
ui.hubTabClasses.addEventListener("click", () => {
  audio.unlock();
  hubTab = "classes";
  renderHub();
});
ui.hubStartBtn.addEventListener("click", startNewRun);
ui.hubContinueBtn.addEventListener("click", resumeSavedRun);

ui.rollBtn.addEventListener("click", () => {
  audio.unlock();
  const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
  triggerBattleRoll(Math.cos(a), Math.sin(a), 1.0);
});

ui.retreatHubBtn.addEventListener("click", () => {
  audio.unlock();
  if (run) storage.saveRun(run);
  enterHub("retreat");
});

ui.enemyOverlay.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-slot]");
  if (!btn || btn.disabled) return;
  audio.unlock();
  applyDieToSlot(Number(btn.dataset.slot));
});

ui.handRow.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-hidx]");
  if (!btn || btn.disabled) return;
  audio.unlock();
  audio.haptic("light");
  selectedHandIdx = Number(btn.dataset.hidx);
  renderBattleUI();
});

ui.skillsRow.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-skill]");
  if (!btn || btn.disabled) return;
  audio.unlock();
  useSkill(btn.dataset.skill);
});

ui.shieldBtn.addEventListener("click", () => {
  audio.unlock();
  sendSelectedDieToShield();
});

ui.endTurnBtn.addEventListener("click", () => {
  audio.unlock();
  endPlayerTurn();
});

ui.runRelicsStrip.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-rid]");
  if (!btn) return;
  const r = RELIC_BY_ID[btn.dataset.rid];
  if (r) {
    audio.haptic("light");
    showToast(`${r.name}: ${r.desc}`, 3000);
  }
});

ui.dmBar.addEventListener("click", () => {
  audio.unlock();
  audio.haptic("light");
  dm.handleTap();
});

ui.musicBtn.addEventListener("click", () => {
  audio.unlock();
  meta.musicMuted = audio.toggleMusic();
  storage.saveMeta(meta);
  renderTopAudioButtons();
});

ui.muteBtn.addEventListener("click", () => {
  audio.unlock();
  const muted = !audio.sfxMuted;
  audio.setAudioState({ sfxMuted: muted });
  meta.sfxMuted = muted;
  storage.saveMeta(meta);
  renderTopAudioButtons();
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

// --- СТАРТ ПРИЛОЖЕНИЯ В ЗАСТАВЕ ---
enterHub("boot");

storage.loadMetaCloud().then((cloud) => {
  if (cloud && (cloud.runsPlayed || 0) > (meta.runsPlayed || 0)) {
    meta = normalizeMeta(cloud);
    storage.saveMeta(meta);
    if (screenMode === "hub") {
      stage2d.setHubMode(meta.buildings);
      renderHub();
    }
  }
});
