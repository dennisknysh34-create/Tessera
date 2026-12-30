import { AudioEngine } from "./audio.js?v=13";
import { StorageManager } from "./storage.js?v=13";
import { ArenaScene3D } from "./arenaScene.js?v=13";
import { MonolithicStage2D } from "./stage2d.js?v=27";
import {
  MAX_DICE,
  MAX_SPECIAL_SKILLS,
  ROOMS_PER_ACT,
  DICE_TYPES,
  DICE_META,
  MATERIAL_META,
  BRANCH_LABELS,
  BASE_SKILLS,
  SPECIAL_SKILLS,
  ALL_SKILLS,
  CLASSES,
  CLASS_BY_ID,
  RELICS,
  RELIC_BY_ID,
  BUILDINGS,
  BUILDING_BY_ID,
  ALTAR_PAIRS,
  SEALS,
  ACHIEVEMENTS,
  ACH_BY_ID,
  ENEMIES,
  FINAL_BOSS_PHASE2,
  RUN_EVENTS,
  DM_LINES,
  getActMeta,
  pickNonRepeat
} from "./content.js?v=27";

const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
  if (tg.setHeaderColor) tg.setHeaderColor("#09070c");
  if (tg.setBackgroundColor) tg.setBackgroundColor("#09070c");
}

const APP_VERSION = "v6.17";
const KEY_RUN_LOGS = "tessera_v6_run_logs";
const DEFAULT_BOTHOST_API = "https://bot-1797456198-6343-1aztec1.bothost.tech/api/run-log";

function getRunLogEndpoint() {
  try {
    const params = new URLSearchParams(window.location.search);
    const customApi = params.get("api");
    if (customApi) return customApi.replace(/\/$/, "") + "/api/run-log";
    const host = window.location.hostname || "";
    if (host.endsWith("bothost.tech")) return `${window.location.origin}/api/run-log`;
    if (host.endsWith("github.io")) return DEFAULT_BOTHOST_API;
    if (window.location.protocol === "https:") return `${window.location.origin}/api/run-log`;
  } catch (_) {}
  return DEFAULT_BOTHOST_API;
}

function getTelegramUserMeta() {
  const u = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
  if (!u) return {};
  return {
    id: u.id || null,
    username: u.username || null,
    first_name: u.first_name || null
  };
}

function saveLocalRunLog(record) {
  try {
    const raw = window.localStorage.getItem(KEY_RUN_LOGS);
    const arr = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(arr) ? arr : [];
    list.push(record);
    while (list.length > 20) list.shift();
    window.localStorage.setItem(KEY_RUN_LOGS, JSON.stringify(list));
  } catch (_) {}
}

function readLocalRunLogs() {
  try {
    const raw = window.localStorage.getItem(KEY_RUN_LOGS);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (_) {
    return [];
  }
}

function sendRunLogToServer(record) {
  const url = getRunLogEndpoint();
  if (!url) return;
  try {
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record),
      keepalive: true
    }).catch(() => {});
  } catch (_) {}
}

function ensureRunStats(r) {
  if (!r) return null;
  if (!r.stats || typeof r.stats !== "object") {
    r.stats = { totalTurns: 0, totalDmgTaken: 0, attacksBlocked: 0, shieldsUsed: 0, goldEarned: r.gold || 0, goldSpent: 0, campVisits: 0, merchantBuys: 0, byAct: {} };
  }
  if (!r.stats.byAct || typeof r.stats.byAct !== "object") r.stats.byAct = {};
  return r.stats;
}

function getActStatBucket(r, actNum) {
  const st = ensureRunStats(r);
  if (!st) return null;
  const k = String(actNum || 1);
  if (!st.byAct[k]) {
    st.byAct[k] = { fights: 0, turns: 0, dmgTaken: 0, attacksBlocked: 0, shieldsUsed: 0 };
  }
  return st.byAct[k];
}

// =========================================================================
// 1. МЕТАПРОГРЕССИЯ (ЗАСТАВА + АЛТАРЬ ГРАНЕЙ + ПЕЧАТИ + 30 АЧИВОК)
// =========================================================================
function createDefaultMeta() {
  return {
    stone: 0,
    shards: 0,
    runsPlayed: 0,
    victories: 0,
    bestAct: 1,
    selectedClass: "wanderer",
    activeSeals: [],
    wonClasses: [],
    achievements: [],
    sfxMuted: false,
    musicMuted: false,
    resetAt: 0,
    buildings: {
      tavern: 0,
      forge: 0,
      shrine: 0,
      guild: 0,
      tower: 0
    },
    altar: {
      sustain: null,
      trick: null,
      circle: null,
      greed: null,
      steel: null,
      fates: null
    }
  };
}

function normalizeMeta(raw) {
  const base = createDefaultMeta();
  if (!raw || typeof raw !== "object") return base;
  return {
    ...base,
    ...raw,
    buildings: { ...base.buildings, ...(raw.buildings || {}) },
    altar: { ...base.altar, ...(raw.altar || {}) },
    activeSeals: Array.isArray(raw.activeSeals) ? raw.activeSeals.filter((id) => SEALS.some((s) => s.id === id)) : [],
    wonClasses: Array.isArray(raw.wonClasses) ? [...new Set(raw.wonClasses)] : [],
    achievements: Array.isArray(raw.achievements) ? [...new Set(raw.achievements)] : []
  };
}

function isClassUnlocked(cls, m = meta) {
  if (cls.needVictory) return (m.victories || 0) >= 1;
  return (m.buildings.guild || 0) >= (cls.guildLvl || 0);
}

function areSealsUnlocked(m = meta) {
  return (m.victories || 0) >= 1 || (m.buildings.guild || 0) >= 4;
}

function getActiveSealBonusPct(sealsList) {
  return (sealsList || []).reduce((acc, sid) => {
    const s = SEALS.find((x) => x.id === sid);
    return acc + (s ? s.bonusPct : 0);
  }, 0);
}

function getBaseMaxHp(m, cls) {
  return 12 + (m.buildings.tavern || 0) * 2 + (cls.hpBonus || 0);
}

function getBaseFocus(m, cls) {
  return 1 + ((m.buildings.shrine || 0) >= 2 ? 1 : 0) + (cls.focusBonus || 0);
}

function getFocusCap(m, seals = []) {
  let cap = (m.buildings.shrine || 0) >= 3 ? 7 : 6;
  if (m.altar.trick === "a") cap += 1;
  if (seals.includes("seal_cold")) cap -= 1;
  return Math.max(4, cap);
}

function getRuneScale(m, relics = []) {
  let s = 1.0;
  if ((m.buildings.shrine || 0) >= 1) s += 0.15;
  if (m.altar.circle === "a") s += 0.15;
  if (relics.includes("focus_lens")) s += 0.20;
  return s;
}

function getUnlockedMatTier(m) {
  const f = m.buildings.forge || 0;
  if (f >= 4) return 3;
  if (f >= 3) return 2;
  if (f >= 1) return 1;
  return 0;
}

function getUnlockedDiceTypes(m) {
  const t = m.buildings.tower || 0;
  return DICE_TYPES.filter((k) => (DICE_META[k].towerLvl || 0) <= t);
}

// =========================================================================
// 2. МАСТЕР ПОДЗЕМЕЛИЙ (ОЧЕРЕДЬ РЕПЛИК БЕЗ ПОТЕРЬ)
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
      if (this.queue.length > 4) this.queue = this.queue.slice(-4);
      this.barEl.classList.add("has-more");
      this._updateBadge();
    } else {
      const first = norm.shift();
      this.queue = norm.slice(-4);
      this._startItem(first);
    }
  }

  clear() {
    clearInterval(this.typeTimer);
    this.typeTimer = null;
    this.queue = [];
    this.current = null;
    this.lockedByPriority = false;
    this.barEl.classList.remove("has-more");
    this._updateBadge();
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
// 3. ЛОГИКА БОЯ: ПОСТОЯННЫЕ СЛОТЫ, ЕЖЕХОДНЫЕ АТАКИ, 2-СЛОЙНАЯ БРОНЯ И ЩИТ
// =========================================================================
function buildSlotsArray(templates, actId, extraArmor, isEliteOrBoss) {
  const ea = extraArmor && (isEliteOrBoss || actId >= 4) ? 1 : 0;
  const sumAdd = extraArmor ? actId * 2 : 0;
  return templates.map((s, idx) => {
    const baseArmor = s.armor || 0;
    const addA = ea && (idx === 0 || idx === 1) && s.kind !== "sum" ? 1 : 0;
    const vSum = s.kind === "sum" ? s.v + sumAdd : (s.v || 0);
    return {
      idx,
      kind: s.kind,
      v: vSum,
      lo: s.lo || 0,
      hi: s.hi || 0,
      rem: s.kind === "sum" ? vSum : 0,
      armor: Math.min(2, baseArmor + addA),
      done: false
    };
  });
}

function buildAttackSlots(templates, turnNum, seals) {
  const dmgMul = seals.includes("seal_dmg") ? 1.35 : 1.0;
  const furyStart = seals.includes("seal_cold") ? 1 : 2;
  const furyStep = seals.includes("seal_cold") ? 2 : 1;
  const fury = Math.max(0, turnNum - furyStart) * furyStep;
  return templates.map((a, idx) => ({
    idx,
    kind: a.kind,
    v: a.v || 0,
    lo: a.lo || 0,
    hi: a.hi || 0,
    dmg: Math.max(1, Math.round((a.dmg + fury) * dmgMul)),
    armor: a.armor || 0,
    done: false
  }));
}

function cloneEnemy(template, actId, seals) {
  const extraArmor = seals.includes("seal_armor");
  const isEB = !!(template.isElite || template.isBoss);
  const atkTemplates = template.attacks.map((a) => ({ ...a }));
  if (seals.includes("seal_master")) {
    if (template.isBoss && actId >= 3) {
      atkTemplates.push({ kind: "even", v: 0, dmg: 4 + Math.floor(actId / 2), armor: 1 });
    } else if (template.isElite && actId >= 4) {
      atkTemplates.push({ kind: "odd", v: 0, dmg: 4, armor: 0 });
    }
  }
  return {
    key: template.key,
    name: template.name,
    color: template.color,
    isElite: !!template.isElite,
    isBoss: !!template.isBoss,
    hasPhase2: !!template.hasPhase2,
    inPhase2: false,
    phase2Forbidden: 0,
    trait: template.trait || "",
    slots: buildSlotsArray(template.slots, actId, extraArmor, isEB),
    attackTemplates: atkTemplates,
    attacks: buildAttackSlots(atkTemplates, 1, seals)
  };
}

function formatSlotCondition(slot) {
  if (slot.kind === "exact") return `[${slot.v}]`;
  if (slot.kind === "min") return `${slot.v}+`;
  if (slot.kind === "max") return `${slot.v}−`;
  if (slot.kind === "range") return `${slot.lo}–${slot.hi}`;
  if (slot.kind === "even") return "Чёт";
  if (slot.kind === "odd") return "Нечёт";
  if (slot.kind === "sum") return `Σ ${slot.rem}`;
  return "?";
}

function formatArmorIcons(armor) {
  if (!armor || armor <= 0) return "";
  return armor >= 2 ? "🛡🛡" : "🛡";
}

function isDieForbidden(die, enemy) {
  return !!(enemy && enemy.inPhase2 && enemy.phase2Forbidden > 0 && die.value === enemy.phase2Forbidden);
}

function canDieHitSlot(die, slot, enemy) {
  if (!die || die.used || !slot || slot.done) return false;
  if (isDieForbidden(die, enemy)) return false;
  if (slot.kind === "sum") return true;
  if (die.material === "astral") return true;
  if (die.type === "d36" && die.value >= 19) return true;
  if (slot.kind === "exact") return die.value === slot.v;
  if (slot.kind === "min") return die.value >= slot.v;
  if (slot.kind === "max") return die.value <= slot.v;
  if (slot.kind === "range") return die.value >= slot.lo && die.value <= slot.hi;
  if (slot.kind === "even") return die.material === "aether" || die.value % 2 === 0;
  if (slot.kind === "odd") return die.material === "aether" || die.value % 2 === 1;
  return false;
}

function getDieArmorPierce(die, relics, altar) {
  if (!die) return 0;
  if (die.type === "d36" || die.material === "meteor" || die.tempered) return 2;
  if (die.material === "iron" || die.material === "obsidian" || die.splitPierce) return 1;
  if (die.value >= 6 && (relics.includes("heavy_gloves") || altar.steel === "a")) return 1;
  return 0;
}

function getDieShieldPower(die, cls, relics, altar) {
  if (!die) return 0;
  let val = Math.ceil(die.value / 2);
  if (die.material === "obsidian") val += 1;
  if (cls && cls.shieldBonus) val += cls.shieldBonus;
  if (relics.includes("iron_buckler")) val += 2;
  if (altar.steel === "b") val += 1;
  return val;
}

// =========================================================================
// 4. ИНИЦИАЛИЗАЦИЯ ДВИЖКОВ И DOM
// =========================================================================
const audio = new AudioEngine();
const storage = new StorageManager();

let meta = normalizeMeta(storage.loadMetaLocal());
audio.setAudioState({ sfxMuted: meta.sfxMuted, musicMuted: meta.musicMuted });

function normalizeRun(raw) {
  if (!raw || typeof raw !== "object") return null;
  return {
    actEventsCount: 0,
    actCampsCount: 0,
    lastRoomKind: "mob",
    seenEventIds: [],
    runUid: `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    startedAt: Date.now(),
    startBuildings: { ...meta.buildings },
    startAltar: { ...meta.altar },
    campShopBought: [],
    campShopRelic: null,
    pendingEventResult: null,
    stats: { totalTurns: 0, totalDmgTaken: 0, attacksBlocked: 0, shieldsUsed: 0, goldEarned: 0, goldSpent: 0, campVisits: 0, merchantBuys: 0, byAct: {} },
    ...raw,
    seenEventIds: Array.isArray(raw.seenEventIds) ? [...raw.seenEventIds] : [],
    campShopBought: Array.isArray(raw.campShopBought) ? [...raw.campShopBought] : []
  };
}

let run = normalizeRun(storage.loadRunLocal());
let screenMode = "hub"; // "hub" | "run"
let hubTab = "build";   // "build" | "altar" | "classes" | "seals"
let tavernView = "interior"; // "interior" | "exterior"
let selectedHandIdx = -1;
let watchdogTimer = null;
let toastTimer = null;
let achToastTimer = null;
let currentEvent = null;

const ui = {
  arenaRoot: document.getElementById("arena-root"),
  stage2dCanvas: document.getElementById("stage2d-canvas"),
  canvasWrap: document.getElementById("canvas-wrap"),
  labelsLayer: document.getElementById("labels-layer"),

  hubHudRow: document.getElementById("hub-hud-row"),
  hubStoneVal: document.getElementById("hub-stone-val"),
  hubShardsVal: document.getElementById("hub-shards-val"),

  runHudRow: document.getElementById("run-hud-row"),
  runHpVal: document.getElementById("run-hp-val"),
  runShieldPill: document.getElementById("run-shield-pill"),
  runShieldVal: document.getElementById("run-shield-val"),
  runFocusVal: document.getElementById("run-focus-val"),
  runGoldVal: document.getElementById("run-gold-val"),
  runActBadge: document.getElementById("run-act-badge"),
  runRelicsBtn: document.getElementById("run-relics-btn"),
  runRelicsCount: document.getElementById("run-relics-count"),
  relicsModal: document.getElementById("relics-modal"),
  relicsModalTitle: document.getElementById("relics-modal-title"),
  relicsModalList: document.getElementById("relics-modal-list"),
  relicsClose: document.getElementById("relics-close"),
  copyLogsBtn: document.getElementById("copy-logs-btn"),
  helpResetBtn: document.getElementById("help-reset-btn"),
  titleScreen: document.getElementById("title-screen"),
  titleProfileMeta: document.getElementById("title-profile-meta"),
  titlePlayBtn: document.getElementById("title-play-btn"),
  titleContinueBtn: document.getElementById("title-continue-btn"),
  titleCodexBtn: document.getElementById("title-codex-btn"),
  titleHelpBtn: document.getElementById("title-help-btn"),
  titleResetBtn: document.getElementById("title-reset-btn"),
  titleMusicBtn: document.getElementById("title-music-btn"),
  titleMuteBtn: document.getElementById("title-mute-btn"),
  resetModal: document.getElementById("reset-modal"),
  resetCancelBtn: document.getElementById("reset-cancel-btn"),
  resetConfirmBtn: document.getElementById("reset-confirm-btn"),

  achBtn: document.getElementById("ach-btn"),
  musicBtn: document.getElementById("music-btn"),
  muteBtn: document.getElementById("mute-btn"),
  helpBtn: document.getElementById("help-btn"),

  enemyOverlay: document.getElementById("enemy-overlay"),
  enemyName: document.getElementById("enemy-name"),
  enemyTrait: document.getElementById("enemy-trait"),
  slotsLeft: document.getElementById("slots-left"),
  slotsRight: document.getElementById("slots-right"),
  enemyAttacks: document.getElementById("enemy-attacks"),
  swipeHint: document.getElementById("swipe-hint"),
  toastBox: document.getElementById("toast-box"),
  achBanner: document.getElementById("ach-banner"),

  dmBar: document.getElementById("dm-bar"),
  dmAvatar: document.getElementById("dm-avatar"),
  dmText: document.getElementById("dm-text"),
  dmNextBadge: document.getElementById("dm-next-badge"),

  hubPanel: document.getElementById("hub-panel"),
  hubTabBuild: document.getElementById("hub-tab-build"),
  hubTabAltar: document.getElementById("hub-tab-altar"),
  hubTabClasses: document.getElementById("hub-tab-classes"),
  hubTabSeals: document.getElementById("hub-tab-seals"),
  hubList: document.getElementById("hub-list"),
  hubContinueBtn: document.getElementById("hub-continue-btn"),
  hubStartBtn: document.getElementById("hub-start-btn"),

  tavernTopBar: document.getElementById("tavern-top-bar"),
  tavernBackBtn: document.getElementById("tavern-back-btn"),
  tavernViewIntBtn: document.getElementById("tavern-view-int"),
  tavernViewExtBtn: document.getElementById("tavern-view-ext"),
  tavernLvlBadge: document.getElementById("tavern-lvl-badge"),
  tavernPanel: document.getElementById("tavern-panel"),
  tavernTitle: document.getElementById("tavern-title"),
  tavernDesc: document.getElementById("tavern-desc"),
  tavernUpgradeBtn: document.getElementById("tavern-upgrade-btn"),
  tavernHeroStrip: document.getElementById("tavern-hero-strip"),

  forgeTopBar: document.getElementById("forge-top-bar"),
  forgeBackBtn: document.getElementById("forge-back-btn"),
  forgeLvlBadge: document.getElementById("forge-lvl-badge"),
  forgePanel: document.getElementById("forge-panel"),
  forgeTitle: document.getElementById("forge-title"),
  forgeDesc: document.getElementById("forge-desc"),
  forgeUpgradeBtn: document.getElementById("forge-upgrade-btn"),
  forgeMatStrip: document.getElementById("forge-mat-strip"),

  guildTopBar: document.getElementById("guild-top-bar"),
  guildBackBtn: document.getElementById("guild-back-btn"),
  guildLvlBadge: document.getElementById("guild-lvl-badge"),
  guildPanel: document.getElementById("guild-panel"),
  guildTitle: document.getElementById("guild-title"),
  guildDesc: document.getElementById("guild-desc"),
  guildUpgradeBtn: document.getElementById("guild-upgrade-btn"),
  guildPerkStrip: document.getElementById("guild-perk-strip"),

  towerTopBar: document.getElementById("tower-top-bar"),
  towerBackBtn: document.getElementById("tower-back-btn"),
  towerLvlBadge: document.getElementById("tower-lvl-badge"),
  towerPanel: document.getElementById("tower-panel"),
  towerTitle: document.getElementById("tower-title"),
  towerDesc: document.getElementById("tower-desc"),
  towerUpgradeBtn: document.getElementById("tower-upgrade-btn"),
  towerPerkStrip: document.getElementById("tower-perk-strip"),

  shrineTopBar: document.getElementById("shrine-top-bar"),
  shrineBackBtn: document.getElementById("shrine-back-btn"),
  shrineLvlBadge: document.getElementById("shrine-lvl-badge"),
  shrinePanel: document.getElementById("shrine-panel"),
  shrineTitle: document.getElementById("shrine-title"),
  shrineDesc: document.getElementById("shrine-desc"),
  shrineUpgradeBtn: document.getElementById("shrine-upgrade-btn"),
  shrinePerkStrip: document.getElementById("shrine-perk-strip"),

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

  choiceModal: document.getElementById("choice-modal"),
  choiceTag: document.getElementById("choice-tag"),
  choiceTitle: document.getElementById("choice-title"),
  choiceSub: document.getElementById("choice-sub"),
  choiceList: document.getElementById("choice-list"),
  choiceFooter: document.getElementById("choice-footer"),

  codexModal: document.getElementById("codex-modal"),
  codexProgress: document.getElementById("codex-progress"),
  codexList: document.getElementById("codex-list"),
  codexClose: document.getElementById("codex-close"),

  dragSvg: document.getElementById("drag-svg"),
  dragLine: document.getElementById("drag-line"),
  dragGhost: document.getElementById("drag-ghost"),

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
  canPickDie: () => screenMode === "run" && run && run.phase === "SOLVE" && !ui.choiceModal.classList.contains("open"),
  onDiePointerDown: (dieId, ev) => handleArenaDiePointerDown(dieId, ev),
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
// 5. СИСТЕМА 30 ДОСТИЖЕНИЙ (ЧИСТЫЕ ТРОФЕИ БЕЗ НАГРАД В ЭКОНОМИКУ)
// =========================================================================
function unlockAchievement(id) {
  if (!ACH_BY_ID[id]) return;
  if (meta.achievements.includes(id)) return;
  meta.achievements.push(id);
  storage.saveMeta(meta);

  const a = ACH_BY_ID[id];
  audio.playAchievement();
  clearTimeout(achToastTimer);
  ui.achBanner.innerHTML = `<span class="ach-ic">${a.icon}</span><div class="ach-txt"><b>Достижение: ${a.name}</b><span>${a.desc}</span></div>`;
  ui.achBanner.classList.add("show");
  achToastTimer = setTimeout(() => ui.achBanner.classList.remove("show"), 3200);
}

function checkBuildAndRunAchievements() {
  if (run) {
    if (run.dice.length >= MAX_DICE) unlockAchievement("full_pouch");
    if (run.relics.length >= 6) unlockAchievement("collector");
    if (run.gold >= 150) unlockAchievement("scrooge");
    const branches = new Set(run.dice.map((d) => MATERIAL_META[d.material]?.branch).filter(Boolean));
    if (branches.has("heavy") && branches.has("gem") && branches.has("arcane")) {
      unlockAchievement("alchemist");
    }
    if (run.dice.some((d) => (MATERIAL_META[d.material]?.tier || 0) >= 3)) {
      unlockAchievement("master_forge");
    }
  }
  const lvls = Object.values(meta.buildings);
  if (lvls.some((l) => l >= 1)) unlockAchievement("first_stone");
  if (lvls.some((l) => l >= 4)) unlockAchievement("master_build");
  if (lvls.every((l) => l >= 4)) unlockAchievement("citadel");
  if (CLASSES.every((c) => isClassUnlocked(c, meta))) unlockAchievement("full_squad");
}

function openCodexModal() {
  audio.unlock();
  audio.haptic("light");
  const count = meta.achievements.length;
  ui.codexProgress.textContent = `Открыто трофеев: ${count} / ${ACHIEVEMENTS.length} • Побед: ${meta.victories || 0} • Классов: ${(meta.wonClasses || []).length}/5`;

  ui.codexList.innerHTML = ACHIEVEMENTS.map((a) => {
    const done = meta.achievements.includes(a.id);
    const hideDesc = a.secret && !done;
    return `
      <div class="codex-row${done ? " done" : ""}">
        <div class="cx-ic">${done ? a.icon : (a.secret ? "?" : a.icon)}</div>
        <div class="cx-info">
          <div class="cx-name">${done ? a.name : (a.secret ? "Скрытое достижение" : a.name)} <span>${a.cat}</span></div>
          <div class="cx-desc">${hideDesc ? "Особое испытание в финальном акте..." : a.desc}</div>
        </div>
        <div class="cx-mark">${done ? "✓" : ""}</div>
      </div>
    `;
  }).join("");

  ui.codexModal.classList.add("open");
}

// =========================================================================
// 6. ЭКРАН ЗАСТАВЫ (HUB): БАЗА / АЛТАРЬ / КЛАССЫ / ПЕЧАТИ
// =========================================================================
function getHubUpgradeFlags() {
  const flags = {};
  for (let i = 0; i < BUILDINGS.length; i++) {
    const b = BUILDINGS[i];
    const lvl = meta.buildings[b.id] || 0;
    if (lvl >= b.maxLvl) {
      flags[b.id] = false;
    } else {
      const cost = b.costs[lvl];
      flags[b.id] = (meta.stone || 0) >= cost.stone && (meta.shards || 0) >= cost.shards;
    }
  }
  return flags;
}

const HUB_MAX_SUMMARIES = {
  tavern: "Все бонусы активны: +8 Макс. ХП, 80 золота, +2 щита, исцеление у костра.",
  forge:  "Все бонусы активны: ковка до Тира III, железная кость со старта, -20% цены.",
  guild:  "Все бонусы активны: все классы, Печати, +1 реролл, +1 реликвия, +20% 🪨 и ✦.",
  tower:  "Все бонусы активны: кости d4–d20, 4D Тессеракт и всегда 3 пути на развилках.",
  shrine: "Все бонусы активны: +15% круг, 2 базовых Фокуса, лимит 7, 1-й навык боссу бесплатно и +1 Фокус в 1-й ход."
};

function renderTitleScreen() {
  renderTopAudioButtons();
  const hasSavedRun = !!(run && run.hp > 0 && run.phase !== "OVER");
  const totalBldgLvl = Object.values(meta.buildings || {}).reduce((acc, v) => acc + (v || 0), 0);
  const isFresh = (meta.runsPlayed || 0) === 0 && totalBldgLvl === 0 && (meta.stone || 0) === 0 && (meta.shards || 0) === 0;

  if (isFresh) {
    ui.titleProfileMeta.textContent = "Новый профиль • Застава ждёт";
  } else {
    ui.titleProfileMeta.textContent = `Побед: ${meta.victories || 0} • Рекорд: Акт ${meta.bestAct || 1} • 🏆 ${(meta.achievements || []).length}/${ACHIEVEMENTS.length}`;
  }

  if (hasSavedRun) {
    ui.titleContinueBtn.style.display = "block";
    ui.titleContinueBtn.textContent = `⚔ Продолжить забег (Акт ${run.act} • ${run.room}/${ROOMS_PER_ACT})`;
    ui.titlePlayBtn.textContent = "🏰 В ЗАСТАВУ";
  } else {
    ui.titleContinueBtn.style.display = "none";
    ui.titlePlayBtn.textContent = "▶ ИГРАТЬ";
  }
}

function enterTitleScreen() {
  screenMode = "title";
  dm.clear();
  ui.choiceModal.classList.remove("open");
  ui.codexModal.classList.remove("open");
  ui.relicsModal.classList.remove("open");
  ui.helpModal.classList.remove("open");
  ui.resetModal.classList.remove("open");
  arena.setVisible(false);
  stage2d.setHubMode(meta.buildings, getHubUpgradeFlags());

  ui.arenaRoot.classList.remove("hub-mode");
  ui.arenaRoot.classList.add("tavern-mode");
  ui.tavernTopBar.style.display = "none";
  ui.tavernPanel.style.display = "none";
  ui.forgeTopBar.style.display = "none";
  ui.forgePanel.style.display = "none";
  ui.guildTopBar.style.display = "none";
  ui.guildPanel.style.display = "none";
  ui.towerTopBar.style.display = "none";
  ui.towerPanel.style.display = "none";
  ui.shrineTopBar.style.display = "none";
  ui.shrinePanel.style.display = "none";
  ui.hubHudRow.style.display = "none";
  ui.runHudRow.style.display = "none";
  ui.enemyOverlay.style.display = "none";
  ui.runRelicsBtn.style.display = "none";
  ui.swipeHint.style.display = "none";
  ui.hubPanel.style.display = "none";
  ui.battlePanel.style.display = "none";

  ui.titleScreen.classList.add("open");
  requestAnimationFrame(() => stage2d.resize());
  renderTitleScreen();
}

function openResetModal() {
  audio.unlock();
  audio.haptic("medium");
  ui.helpModal.classList.remove("open");
  ui.resetModal.classList.add("open");
}

function performFullReset() {
  audio.unlock();
  audio.haptic("heavy");
  const keepSfxMuted = !!meta.sfxMuted;
  const keepMusicMuted = !!meta.musicMuted;

  meta = {
    ...createDefaultMeta(),
    sfxMuted: keepSfxMuted,
    musicMuted: keepMusicMuted,
    resetAt: Date.now()
  };
  run = null;
  currentEvent = null;
  selectedHandIdx = -1;
  hubTab = "build";

  storage.clearRun();
  storage.saveMeta(meta);

  enterTitleScreen();
  showToast("Весь прогресс сброшен. Можно начинать с нуля!", 3200);
}

function enterHub(reason = "boot") {
  screenMode = "hub";
  ui.titleScreen.classList.remove("open");
  dm.clear();
  ui.choiceModal.classList.remove("open");
  arena.setVisible(false);
  stage2d.setHubMode(meta.buildings, getHubUpgradeFlags());
  audio.setMusicTheme("hub");

  ui.arenaRoot.classList.remove("tavern-mode");
  ui.arenaRoot.classList.add("hub-mode");
  ui.tavernTopBar.style.display = "none";
  ui.tavernPanel.style.display = "none";
  ui.forgeTopBar.style.display = "none";
  ui.forgePanel.style.display = "none";
  ui.guildTopBar.style.display = "none";
  ui.guildPanel.style.display = "none";
  ui.towerTopBar.style.display = "none";
  ui.towerPanel.style.display = "none";
  ui.shrineTopBar.style.display = "none";
  ui.shrinePanel.style.display = "none";
  ui.hubHudRow.style.display = "flex";
  ui.runHudRow.style.display = "none";
  ui.enemyOverlay.style.display = "none";
  ui.runRelicsBtn.style.display = "none";
  ui.swipeHint.style.display = "none";
  ui.hubPanel.style.display = "flex";
  ui.battlePanel.style.display = "none";

  requestAnimationFrame(() => stage2d.resize());
  renderHub();

  if (reason === "boot") {
    if (meta.runsPlayed === 0) dm.saySequence(DM_LINES.hubWelcomeFirst);
    else dm.say("Застава ждёт. Отстрой здание, настрой Алтарь Граней или сразу ныряй в новый спуск!", "narrative", true);
  } else if (reason === "death") {
    dm.sayFromPool(DM_LINES.hubReturnDeath, "mock", true);
  } else if (reason === "victory") {
    dm.sayFromPool(DM_LINES.hubReturnVictory, "hype", true);
  }
}

function renderTopAudioButtons() {
  const mTxt = audio.musicMuted ? "🎵✕" : "🎵";
  const sTxt = audio.sfxMuted ? "🔇" : "🔊";
  ui.musicBtn.textContent = mTxt;
  ui.muteBtn.textContent = sTxt;
  if (ui.titleMusicBtn) ui.titleMusicBtn.textContent = mTxt;
  if (ui.titleMuteBtn) ui.titleMuteBtn.textContent = sTxt;
}

function renderHub() {
  renderTopAudioButtons();
  ui.hubStoneVal.textContent = String(meta.stone || 0);
  ui.hubShardsVal.textContent = String(meta.shards || 0);

  ui.hubTabBuild.classList.toggle("active", hubTab === "build");
  ui.hubTabAltar.classList.toggle("active", hubTab === "altar");
  ui.hubTabClasses.classList.toggle("active", hubTab === "classes");
  ui.hubTabSeals.classList.toggle("active", hubTab === "seals");

  const hasSavedRun = !!(run && run.hp > 0 && run.phase !== "OVER");
  ui.hubContinueBtn.style.display = hasSavedRun ? "inline-flex" : "none";
  if (hasSavedRun) {
    ui.hubContinueBtn.textContent = `▶ Продолжить (Акт ${run.act})`;
  }

  const clsObj = CLASS_BY_ID[meta.selectedClass] || CLASSES[0];
  const sealsUnlocked = areSealsUnlocked(meta);
  const sealCount = sealsUnlocked ? meta.activeSeals.length : 0;
  ui.hubStartBtn.textContent = sealCount > 0
    ? `⚔ В СПУСК (${clsObj.name} • 🔥${sealCount})`
    : `⚔ В СПУСК (${clsObj.name})`;

  if (hubTab === "build") {
    ui.hubList.innerHTML = BUILDINGS.map((b) => {
      const lvl = meta.buildings[b.id] || 0;
      const maxed = lvl >= b.maxLvl;
      const cost = maxed ? null : b.costs[lvl];
      const hasStone = maxed || (meta.stone || 0) >= cost.stone;
      const hasShards = maxed || (meta.shards || 0) >= cost.shards;
      const canBuy = !maxed && hasStone && hasShards;

      const descHtml = maxed
        ? (HUB_MAX_SUMMARIES[b.id] || "Максимальный уровень — строение завершено!")
        : `<b class="hc-next">Ур. ${lvl + 1}:</b> ${b.tierDescs[lvl]}`;

      let costHtml = "✓ МАКС";
      if (!maxed) {
        const parts = [];
        if (cost.stone > 0) parts.push(`<span class="${hasStone ? "cost-ok" : "cost-lack"}">${cost.stone}🪨</span>`);
        if (cost.shards > 0) parts.push(`<span class="${hasShards ? "cost-ok" : "cost-lack"}">${cost.shards}✦</span>`);
        costHtml = (canBuy ? "▲ " : "") + parts.join(" ");
      }

      const cardCls = canBuy ? "hub-card can-buy" : maxed ? "hub-card is-maxed" : "hub-card";
      const btnCls = maxed ? "build-btn maxed-btn" : canBuy ? "build-btn ready-btn" : "build-btn";

      return `
        <div class="${cardCls}">
          <div class="hc-icon" style="border-color:${b.accent}${canBuy ? "cc" : "55"}">${b.icon}</div>
          <div class="hc-info">
            <div class="hc-title" style="color:${b.accent}">${b.name} <span>ур. ${lvl}/${b.maxLvl}</span></div>
            <div class="hc-desc">${descHtml}</div>
          </div>
          <div class="hc-actions">
            <button class="enter-bldg-btn" data-enter-bldg="${b.id}">Войти</button>
            <button class="${btnCls}" data-build="${b.id}" ${canBuy ? "" : "disabled"}>${costHtml}</button>
          </div>
        </div>
      `;
    }).join("");
  } else if (hubTab === "altar") {
    ui.hubList.innerHTML = ALTAR_PAIRS.map((pair) => {
      const state = meta.altar[pair.id]; // null | "a" | "b"
      if (!state) {
        const canUnlock = (meta.shards || 0) >= pair.unlockCost;
        return `
          <div class="hub-card">
            <div class="hc-icon" style="border-color:#c084fc66;color:#c084fc">✦</div>
            <div class="hc-info">
              <div class="hc-title" style="color:#d8b4fe">${pair.name} <span>закрыто</span></div>
              <div class="hc-desc">A: ${pair.a.name} &nbsp;/&nbsp; B: ${pair.b.name}</div>
            </div>
            <button class="build-btn shard-btn" data-altar-unlock="${pair.id}" ${canUnlock ? "" : "disabled"}>${pair.unlockCost}✦</button>
          </div>
        `;
      }
      return `
        <div class="altar-card">
          <div class="ac-head">${pair.name} <span>выбери аспект (бесплатно)</span></div>
          <div class="ac-pair">
            <button class="altar-opt${state === "a" ? " active" : ""}" data-altar-pick="${pair.id}" data-side="a">
              <div class="ao-t">A • ${pair.a.name}</div>
              <div class="ao-d">${pair.a.desc}</div>
            </button>
            <button class="altar-opt${state === "b" ? " active" : ""}" data-altar-pick="${pair.id}" data-side="b">
              <div class="ao-t">B • ${pair.b.name}</div>
              <div class="ao-d">${pair.b.desc}</div>
            </button>
          </div>
        </div>
      `;
    }).join("");
  } else if (hubTab === "classes") {
    ui.hubList.innerHTML = CLASSES.map((c) => {
      const unlocked = isClassUnlocked(c, meta);
      const selected = meta.selectedClass === c.id;
      const wonMark = meta.wonClasses.includes(c.id) ? " 🏆" : "";
      const lockMsg = c.needVictory
        ? "Откроется после 1-й полной победы (все 6 Актов)!"
        : `Откроется на ур. ${c.guildLvl} Ротонды Испытаний.`;
      return `
        <button class="hub-card class-card${selected ? " selected" : ""}" data-cls="${c.id}" ${unlocked ? "" : "disabled"}>
          <div class="hc-icon" style="border-color:${c.accent}77;color:${c.accent}">🎲</div>
          <div class="hc-info">
            <div class="hc-title" style="color:${c.accent}">${c.name}${wonMark} ${selected ? "<span>✓ Выбран</span>" : ""}</div>
            <div class="hc-desc">${unlocked ? c.desc : lockMsg}</div>
          </div>
        </button>
      `;
    }).join("");
  } else if (hubTab === "seals") {
    if (!sealsUnlocked) {
      ui.hubList.innerHTML = `
        <div class="seal-lock-box">
          <div class="sl-title">🔥 Печати Испытаний закрыты</div>
          <div class="sl-desc">Пройди кампанию из 6 Актов в первый раз (или построй Гильдию до ур. 4), чтобы открыть модификаторы сложности и повышенную добычу ресурсов.</div>
        </div>
      `;
    } else {
      const totalBonus = getActiveSealBonusPct(meta.activeSeals);
      const headerHtml = `<div class="seal-summary">Активно Печатей: <b>${meta.activeSeals.length}/4</b> • Бонус добычи: <b style="color:#6ee7b7">+${totalBonus}% 🪨✦</b></div>`;
      const cards = SEALS.map((s) => {
        const on = meta.activeSeals.includes(s.id);
        return `
          <button class="hub-card class-card${on ? " seal-on" : ""}" data-seal="${s.id}">
            <div class="hc-icon" style="border-color:${on ? "#ef4444" : "#64748b55"}">${s.icon}</div>
            <div class="hc-info">
              <div class="hc-title" style="color:${on ? "#fca5a5" : "#e6dac3"}">${s.name} <span>+${s.bonusPct}% добычи</span></div>
              <div class="hc-desc">${s.desc}</div>
            </div>
            <div class="seal-check">${on ? "ВКЛ" : "ВЫКЛ"}</div>
          </button>
        `;
      }).join("");
      ui.hubList.innerHTML = headerHtml + cards;
    }
  }
}

ui.hubList.addEventListener("click", (e) => {
  // 0. Вход внутрь здания (Таверна)
  const enterBtn = e.target.closest("button[data-enter-bldg]");
  if (enterBtn) {
    if (enterBtn.dataset.enterBldg === "tavern") enterTavern("interior");
    else if (enterBtn.dataset.enterBldg === "forge") enterForge();
    else if (enterBtn.dataset.enterBldg === "guild") enterGuild();
    else if (enterBtn.dataset.enterBldg === "tower") enterTower();
    else if (enterBtn.dataset.enterBldg === "shrine") enterShrine();
    return;
  }

  // 1. Постройка здания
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
    stage2d.setHubMode(meta.buildings, getHubUpgradeFlags());
    stage2d.triggerBuildSparkle();
    checkBuildAndRunAchievements();
    if (b.dmBuild && b.dmBuild[lvl]) dm.say(b.dmBuild[lvl], "hype", true);
    renderHub();
    return;
  }

  // 2. Разблокировка пары Алтаря Граней
  const unlockAlt = e.target.closest("button[data-altar-unlock]");
  if (unlockAlt && !unlockAlt.disabled) {
    audio.unlock();
    const pair = ALTAR_PAIRS.find((p) => p.id === unlockAlt.dataset.altarUnlock);
    if (!pair || meta.altar[pair.id] || (meta.shards || 0) < pair.unlockCost) return;
    meta.shards -= pair.unlockCost;
    meta.altar[pair.id] = "a";
    storage.saveMeta(meta);
    audio.playBuild();
    stage2d.triggerBuildSparkle();
    dm.say(`Алтарь Граней: аспект «${pair.name}» пробуждён! Переключай A и B под свой класс.`, "awe", true);
    renderHub();
    return;
  }

  // 3. Переключение аспекта A / B
  const pickAlt = e.target.closest("button[data-altar-pick]");
  if (pickAlt) {
    audio.unlock();
    audio.haptic("light");
    const pid = pickAlt.dataset.altarPick;
    const side = pickAlt.dataset.side;
    if (meta.altar[pid] && (side === "a" || side === "b")) {
      meta.altar[pid] = side;
      storage.saveMeta(meta);
      renderHub();
    }
    return;
  }

  // 4. Выбор класса
  const clsBtn = e.target.closest("button[data-cls]");
  if (clsBtn && !clsBtn.disabled) {
    audio.unlock();
    audio.haptic("light");
    meta.selectedClass = clsBtn.dataset.cls;
    storage.saveMeta(meta);
    renderHub();
    return;
  }

  // 5. Переключение Печатей Испытаний
  const sealBtn = e.target.closest("button[data-seal]");
  if (sealBtn) {
    audio.unlock();
    audio.haptic("medium");
    const sid = sealBtn.dataset.seal;
    if (meta.activeSeals.includes(sid)) {
      meta.activeSeals = meta.activeSeals.filter((x) => x !== sid);
    } else {
      meta.activeSeals.push(sid);
    }
    storage.saveMeta(meta);
    renderHub();
  }
});


// =========================================================================
// 6B. ТАВЕРНА «ПОСЛЕДНЯЯ ГРАНЬ» — ВХОД ВНУТРЬ / ФАСАД / ПРОКАЧКА / ГЕРОИ
// =========================================================================
const TAVERN_TIER_NAMES = [
  "Заброшенные руины",
  "Починенная крыша",
  "Фахверковый зал",
  "Золотая вывеска",
  "Зал Героев"
];

function getTavernHeroState() {
  const unlockedClasses = {};
  CLASSES.forEach((c) => {
    unlockedClasses[c.id] = isClassUnlocked(c, meta);
  });
  return {
    unlockedClasses,
    selectedClass: meta.selectedClass || "wanderer"
  };
}

function enterTavern(view = "interior") {
  audio.unlock();
  audio.haptic("light");
  screenMode = "tavern";
  tavernView = view === "exterior" ? "exterior" : "interior";

  ui.choiceModal.classList.remove("open");
  arena.setVisible(false);
  ui.arenaRoot.classList.remove("hub-mode");
  ui.arenaRoot.classList.add("tavern-mode");
  ui.hubHudRow.style.display = "flex";
  ui.runHudRow.style.display = "none";
  ui.enemyOverlay.style.display = "none";
  ui.runRelicsBtn.style.display = "none";
  ui.swipeHint.style.display = "none";
  ui.hubPanel.style.display = "none";
  ui.battlePanel.style.display = "none";
  ui.forgeTopBar.style.display = "none";
  ui.forgePanel.style.display = "none";
  ui.guildTopBar.style.display = "none";
  ui.guildPanel.style.display = "none";
  ui.towerTopBar.style.display = "none";
  ui.towerPanel.style.display = "none";
  ui.shrineTopBar.style.display = "none";
  ui.shrinePanel.style.display = "none";
  ui.tavernTopBar.style.display = "flex";
  ui.tavernPanel.style.display = "flex";

  stage2d.setTavernMode(tavernView, meta.buildings.tavern || 0, getTavernHeroState());
  requestAnimationFrame(() => stage2d.resize());
  renderTavern();
}

function renderTavern() {
  renderTopAudioButtons();
  ui.hubStoneVal.textContent = String(meta.stone || 0);
  ui.hubShardsVal.textContent = String(meta.shards || 0);

  const b = BUILDING_BY_ID.tavern;
  const lvl = meta.buildings.tavern || 0;
  const maxed = lvl >= b.maxLvl;
  const cost = maxed ? null : b.costs[lvl];
  const canBuy = !maxed && (meta.stone || 0) >= cost.stone && (meta.shards || 0) >= cost.shards;

  ui.tavernViewIntBtn.classList.toggle("active", tavernView === "interior");
  ui.tavernViewExtBtn.classList.toggle("active", tavernView === "exterior");
  ui.tavernLvlBadge.textContent = `Ур. ${lvl}/${b.maxLvl}`;

  ui.tavernTitle.textContent = `${TAVERN_TIER_NAMES[lvl] || b.name}`;
  ui.tavernDesc.textContent = maxed
    ? "Зал Героев завершён: +8 Макс. ХП, +80 стартового золота и +2 Щита на 1-м ходу!"
    : b.tierDescs[lvl];

  if (maxed) {
    ui.tavernUpgradeBtn.textContent = "МАКС";
    ui.tavernUpgradeBtn.disabled = true;
  } else {
    const parts = [];
    if (cost.stone > 0) parts.push(`${cost.stone}🪨`);
    if (cost.shards > 0) parts.push(`${cost.shards}✦`);
    ui.tavernUpgradeBtn.textContent = `▲ ${parts.join(" ")}`;
    ui.tavernUpgradeBtn.disabled = !canBuy;
  }

  // Быстрый выбор открытых героев прямо в Таверне
  ui.tavernHeroStrip.innerHTML = CLASSES.map((c) => {
    const unlocked = isClassUnlocked(c, meta);
    const active = meta.selectedClass === c.id;
    return `
      <button class="tv-hero-btn${active ? " active" : ""}" data-tv-cls="${c.id}" ${unlocked ? "" : "disabled"}>
        <span class="dot" style="background:${c.accent}"></span>${c.name}${unlocked ? "" : " 🔒"}
      </button>
    `;
  }).join("");

  stage2d.setTavernMode(tavernView, lvl, getTavernHeroState());
}

ui.tavernBackBtn.addEventListener("click", () => {
  audio.unlock();
  audio.haptic("light");
  enterHub("tavern_back");
});

ui.tavernViewIntBtn.addEventListener("click", () => {
  if (tavernView === "interior") return;
  audio.unlock();
  audio.haptic("light");
  tavernView = "interior";
  renderTavern();
});

ui.tavernViewExtBtn.addEventListener("click", () => {
  if (tavernView === "exterior") return;
  audio.unlock();
  audio.haptic("light");
  tavernView = "exterior";
  renderTavern();
});

ui.tavernUpgradeBtn.addEventListener("click", () => {
  audio.unlock();
  const b = BUILDING_BY_ID.tavern;
  const lvl = meta.buildings.tavern || 0;
  if (lvl >= b.maxLvl) return;
  const cost = b.costs[lvl];
  if ((meta.stone || 0) < cost.stone || (meta.shards || 0) < cost.shards) return;

  meta.stone -= cost.stone;
  meta.shards -= cost.shards;
  meta.buildings.tavern = lvl + 1;
  storage.saveMeta(meta);

  audio.playBuild();
  stage2d.triggerBuildSparkle();
  checkBuildAndRunAchievements();
  if (b.dmBuild && b.dmBuild[lvl]) dm.say(b.dmBuild[lvl], "hype", true);
  renderTavern();
});

ui.tavernHeroStrip.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-tv-cls]");
  if (!btn || btn.disabled) return;
  audio.unlock();
  audio.haptic("light");
  meta.selectedClass = btn.dataset.tvCls;
  storage.saveMeta(meta);
  const cls = CLASS_BY_ID[meta.selectedClass];
  if (cls) showToast(`Выбран герой: ${cls.name}`);
  renderTavern();
});

// Тап прямо по любому зданию или его плашке на карте Заставы открывает его!
ui.stage2dCanvas.addEventListener("click", (e) => {
  if (screenMode !== "hub") return;
  const rect = ui.stage2dCanvas.getBoundingClientRect();
  const lx = e.clientX - rect.left;
  const ly = e.clientY - rect.top;
  const bId = stage2d.hitTestHubBuilding(lx, ly);
  if (bId === "tavern") enterTavern("interior");
  else if (bId === "forge") enterForge();
  else if (bId === "guild") enterGuild();
  else if (bId === "tower") enterTower();
  else if (bId === "shrine") enterShrine();
});


// =========================================================================
// 6C. КУЗНИЦА МАСТЕРА — ЕДИНЫЙ ОТКРЫТЫЙ ДВОР v4.0 / ПРОКАЧКА / ТИРЫ КОВКИ
// =========================================================================
const FORGE_TIER_NAMES = [
  "Заброшенное пепелище",
  "Разжённый горн",
  "Личная наковальня",
  "Древние тигли",
  "Горн Богов"
];

function enterForge() {
  audio.unlock();
  audio.haptic("light");
  screenMode = "forge";

  ui.choiceModal.classList.remove("open");
  arena.setVisible(false);
  ui.arenaRoot.classList.remove("hub-mode");
  ui.arenaRoot.classList.add("tavern-mode");
  ui.hubHudRow.style.display = "flex";
  ui.runHudRow.style.display = "none";
  ui.enemyOverlay.style.display = "none";
  ui.runRelicsBtn.style.display = "none";
  ui.swipeHint.style.display = "none";
  ui.hubPanel.style.display = "none";
  ui.battlePanel.style.display = "none";
  ui.tavernTopBar.style.display = "none";
  ui.tavernPanel.style.display = "none";
  ui.guildTopBar.style.display = "none";
  ui.guildPanel.style.display = "none";
  ui.towerTopBar.style.display = "none";
  ui.towerPanel.style.display = "none";
  ui.shrineTopBar.style.display = "none";
  ui.shrinePanel.style.display = "none";
  ui.forgeTopBar.style.display = "flex";
  ui.forgePanel.style.display = "flex";

  stage2d.setForgeMode(meta.buildings.forge || 0);
  requestAnimationFrame(() => stage2d.resize());
  renderForge();
}

function renderForge() {
  renderTopAudioButtons();
  ui.hubStoneVal.textContent = String(meta.stone || 0);
  ui.hubShardsVal.textContent = String(meta.shards || 0);

  const b = BUILDING_BY_ID.forge;
  const lvl = meta.buildings.forge || 0;
  const maxed = lvl >= b.maxLvl;
  const cost = maxed ? null : b.costs[lvl];
  const canBuy = !maxed && (meta.stone || 0) >= cost.stone && (meta.shards || 0) >= cost.shards;

  ui.forgeLvlBadge.textContent = `Ур. ${lvl}/${b.maxLvl}`;
  ui.forgeTitle.textContent = FORGE_TIER_NAMES[lvl] || b.name;
  ui.forgeDesc.textContent = maxed
    ? "Горн Богов полыхает: открыты все 3 тира материалов, 1 стартовая кость железная и скидка 20% в Кузне!"
    : b.tierDescs[lvl];

  if (maxed) {
    ui.forgeUpgradeBtn.textContent = "МАКС";
    ui.forgeUpgradeBtn.disabled = true;
  } else {
    const parts = [];
    if (cost.stone > 0) parts.push(`${cost.stone}🪨`);
    if (cost.shards > 0) parts.push(`${cost.shards}✦`);
    ui.forgeUpgradeBtn.textContent = `▲ ${parts.join(" ")}`;
    ui.forgeUpgradeBtn.disabled = !canBuy;
  }

  const tiers = [
    { req: 1, col: "#fbbf24", label: "Тир 1: Железо • Янтарь • Кварц" },
    { req: 2, col: "#94a3b8", label: "Старт: 1 Железная кость" },
    { req: 3, col: "#f43f5e", label: "Тир 2: Обсидиан • Рубин • Эфир" },
    { req: 4, col: "#38bdf8", label: "Тир 3: Метеорит • Гелиотроп • Астрал (−20%)" }
  ];
  ui.forgeMatStrip.innerHTML = tiers.map((tr) => {
    const on = lvl >= tr.req;
    return `<div class="fg-mat-pill${on ? " on" : ""}"><span class="dot" style="background:${on ? tr.col : "#64748b"}"></span>${tr.label}${on ? "" : ` (Ур. ${tr.req})`}</div>`;
  }).join("");

  stage2d.setForgeMode(lvl);
}

ui.forgeBackBtn.addEventListener("click", () => {
  audio.unlock();
  audio.haptic("light");
  enterHub("forge_back");
});

ui.forgeUpgradeBtn.addEventListener("click", () => {
  audio.unlock();
  const b = BUILDING_BY_ID.forge;
  const lvl = meta.buildings.forge || 0;
  if (lvl >= b.maxLvl) return;
  const cost = b.costs[lvl];
  if ((meta.stone || 0) < cost.stone || (meta.shards || 0) < cost.shards) return;

  meta.stone -= cost.stone;
  meta.shards -= cost.shards;
  meta.buildings.forge = lvl + 1;
  storage.saveMeta(meta);

  audio.playBuild();
  stage2d.triggerBuildSparkle();
  checkBuildAndRunAchievements();
  if (b.dmBuild && b.dmBuild[lvl]) dm.say(b.dmBuild[lvl], "hype", true);
  renderForge();
});


// =========================================================================
// 6D. ГИЛЬДИЯ АВАНТЮРИСТОВ — РОТОНДА ИСПЫТАНИЙ v3.0 / ПРОКАЧКА / ПЕРКИ
// =========================================================================
const GUILD_TIER_NAMES = [
  "Руины ристалища",
  "Первый стяг",
  "Каменная аркада",
  "Зал Трофеев",
  "Ротонда Испытаний"
];

function enterGuild() {
  audio.unlock();
  audio.haptic("light");
  screenMode = "guild";

  ui.choiceModal.classList.remove("open");
  arena.setVisible(false);
  ui.arenaRoot.classList.remove("hub-mode");
  ui.arenaRoot.classList.add("tavern-mode");
  ui.hubHudRow.style.display = "flex";
  ui.runHudRow.style.display = "none";
  ui.enemyOverlay.style.display = "none";
  ui.runRelicsBtn.style.display = "none";
  ui.swipeHint.style.display = "none";
  ui.hubPanel.style.display = "none";
  ui.battlePanel.style.display = "none";
  ui.tavernTopBar.style.display = "none";
  ui.tavernPanel.style.display = "none";
  ui.forgeTopBar.style.display = "none";
  ui.forgePanel.style.display = "none";
  ui.towerTopBar.style.display = "none";
  ui.towerPanel.style.display = "none";
  ui.shrineTopBar.style.display = "none";
  ui.shrinePanel.style.display = "none";
  ui.guildTopBar.style.display = "flex";
  ui.guildPanel.style.display = "flex";

  stage2d.setGuildMode(meta.buildings.guild || 0);
  requestAnimationFrame(() => stage2d.resize());
  renderGuild();
}

function renderGuild() {
  renderTopAudioButtons();
  ui.hubStoneVal.textContent = String(meta.stone || 0);
  ui.hubShardsVal.textContent = String(meta.shards || 0);

  const b = BUILDING_BY_ID.guild;
  const lvl = meta.buildings.guild || 0;
  const maxed = lvl >= b.maxLvl;
  const cost = maxed ? null : b.costs[lvl];
  const canBuy = !maxed && (meta.stone || 0) >= cost.stone && (meta.shards || 0) >= cost.shards;

  ui.guildLvlBadge.textContent = `Ур. ${lvl}/${b.maxLvl}`;
  ui.guildTitle.textContent = GUILD_TIER_NAMES[lvl] || b.name;
  ui.guildDesc.textContent = maxed
    ? "Ротонда завершена: открыты Кузнец, Шулер, Страж и Печати Испытаний, +1 реролл, +1 реликвия, +20% 🪨 и +20% ✦!"
    : b.tierDescs[lvl];

  if (maxed) {
    ui.guildUpgradeBtn.textContent = "МАКС";
    ui.guildUpgradeBtn.disabled = true;
  } else {
    const parts = [];
    if (cost.stone > 0) parts.push(`${cost.stone}🪨`);
    if (cost.shards > 0) parts.push(`${cost.shards}✦`);
    ui.guildUpgradeBtn.textContent = `▲ ${parts.join(" ")}`;
    ui.guildUpgradeBtn.disabled = !canBuy;
  }

  const perks = [
    { req: 1, col: "#fb923c", label: "Кузнец • +1 реролл наград" },
    { req: 2, col: "#facc15", label: "Шулер • +20% 🪨 камня" },
    { req: 3, col: "#60a5fa", label: "Страж • 1 стартовая реликвия" },
    { req: 4, col: "#e879f9", label: "Печати Испытаний • +20% ✦ осколков" }
  ];
  ui.guildPerkStrip.innerHTML = perks.map((pk) => {
    const on = lvl >= pk.req;
    return `<div class="gl-perk-pill${on ? " on" : ""}"><span class="dot" style="background:${on ? pk.col : "#64748b"}"></span>${pk.label}${on ? "" : ` (Ур. ${pk.req})`}</div>`;
  }).join("");

  stage2d.setGuildMode(lvl);
}

ui.guildBackBtn.addEventListener("click", () => {
  audio.unlock();
  audio.haptic("light");
  enterHub("guild_back");
});

ui.guildUpgradeBtn.addEventListener("click", () => {
  audio.unlock();
  const b = BUILDING_BY_ID.guild;
  const lvl = meta.buildings.guild || 0;
  if (lvl >= b.maxLvl) return;
  const cost = b.costs[lvl];
  if ((meta.stone || 0) < cost.stone || (meta.shards || 0) < cost.shards) return;

  meta.stone -= cost.stone;
  meta.shards -= cost.shards;
  meta.buildings.guild = lvl + 1;
  storage.saveMeta(meta);

  audio.playBuild();
  stage2d.triggerBuildSparkle();
  checkBuildAndRunAchievements();
  if (b.dmBuild && b.dmBuild[lvl]) dm.say(b.dmBuild[lvl], "hype", true);
  renderGuild();
});


// =========================================================================
// 6E. СТОРОЖЕВАЯ БАШНЯ — ДОЗОР РУБЕЖЕЙ v3.1 / ПРОКАЧКА / КОСТИ И РАЗВЕДКА
// =========================================================================
const TOWER_TIER_NAMES = [
  "Заброшенный фундамент",
  "Деревянная вышка",
  "Каменная башня",
  "Укреплённый дозор",
  "Цитадель Дозора"
];

function enterTower() {
  audio.unlock();
  audio.haptic("light");
  screenMode = "tower";

  ui.choiceModal.classList.remove("open");
  arena.setVisible(false);
  ui.arenaRoot.classList.remove("hub-mode");
  ui.arenaRoot.classList.add("tavern-mode");
  ui.hubHudRow.style.display = "flex";
  ui.runHudRow.style.display = "none";
  ui.enemyOverlay.style.display = "none";
  ui.runRelicsBtn.style.display = "none";
  ui.swipeHint.style.display = "none";
  ui.hubPanel.style.display = "none";
  ui.battlePanel.style.display = "none";
  ui.tavernTopBar.style.display = "none";
  ui.tavernPanel.style.display = "none";
  ui.forgeTopBar.style.display = "none";
  ui.forgePanel.style.display = "none";
  ui.guildTopBar.style.display = "none";
  ui.guildPanel.style.display = "none";
  ui.towerTopBar.style.display = "flex";
  ui.towerPanel.style.display = "flex";

  stage2d.setTowerMode(meta.buildings.tower || 0);
  requestAnimationFrame(() => stage2d.resize());
  renderTower();
}

function renderTower() {
  renderTopAudioButtons();
  ui.hubStoneVal.textContent = String(meta.stone || 0);
  ui.hubShardsVal.textContent = String(meta.shards || 0);

  const b = BUILDING_BY_ID.tower;
  const lvl = meta.buildings.tower || 0;
  const maxed = lvl >= b.maxLvl;
  const cost = maxed ? null : b.costs[lvl];
  const canBuy = !maxed && (meta.stone || 0) >= cost.stone && (meta.shards || 0) >= cost.shards;

  ui.towerLvlBadge.textContent = `Ур. ${lvl}/${b.maxLvl}`;
  ui.towerTitle.textContent = TOWER_TIER_NAMES[lvl] || b.name;
  ui.towerDesc.textContent = maxed
    ? "Цитадель Дозора завершена: открыты кости d4–d20 и запретный 4D Тессеракт, а развилки всегда предлагают 3 пути!"
    : b.tierDescs[lvl];

  if (maxed) {
    ui.towerUpgradeBtn.textContent = "МАКС";
    ui.towerUpgradeBtn.disabled = true;
  } else {
    const parts = [];
    if (cost.stone > 0) parts.push(`${cost.stone}🪨`);
    if (cost.shards > 0) parts.push(`${cost.shards}✦`);
    ui.towerUpgradeBtn.textContent = `▲ ${parts.join(" ")}`;
    ui.towerUpgradeBtn.disabled = !canBuy;
  }

  const perks = [
    { req: 1, col: "#60a5fa", label: "Кости d4 и d8" },
    { req: 2, col: "#facc15", label: "d10, d12 и 3 пути на развилках" },
    { req: 3, col: "#c084fc", label: "Могучий d20" },
    { req: 4, col: "#e879f9", label: "Запретный 4D Тессеракт" }
  ];
  ui.towerPerkStrip.innerHTML = perks.map((pk) => {
    const on = lvl >= pk.req;
    return `<div class="tw-perk-pill${on ? " on" : ""}"><span class="dot" style="background:${on ? pk.col : "#64748b"}"></span>${pk.label}${on ? "" : ` (Ур. ${pk.req})`}</div>`;
  }).join("");

  stage2d.setTowerMode(lvl);
}

ui.towerBackBtn.addEventListener("click", () => {
  audio.unlock();
  audio.haptic("light");
  enterHub("tower_back");
});

ui.towerUpgradeBtn.addEventListener("click", () => {
  audio.unlock();
  const b = BUILDING_BY_ID.tower;
  const lvl = meta.buildings.tower || 0;
  if (lvl >= b.maxLvl) return;
  const cost = b.costs[lvl];
  if ((meta.stone || 0) < cost.stone || (meta.shards || 0) < cost.shards) return;

  meta.stone -= cost.stone;
  meta.shards -= cost.shards;
  meta.buildings.tower = lvl + 1;
  storage.saveMeta(meta);

  audio.playBuild();
  stage2d.triggerBuildSparkle();
  checkBuildAndRunAchievements();
  if (b.dmBuild && b.dmBuild[lvl]) dm.say(b.dmBuild[lvl], "hype", true);
  renderTower();
});


// =========================================================================
// 6F. СВЯТИЛИЩЕ ФОКУСА — КАПИЩЕ ОБЕЛИСКА v1.0 / ПРОКАЧКА / ПЕРКИ
// =========================================================================
const SHRINE_TIER_NAMES = [
  "Расколотый фундамент",
  "Пробуждённый обелиск",
  "Каменный алтарь",
  "Рунные кольца",
  "Око Концентрации"
];

function enterShrine() {
  audio.unlock();
  audio.haptic("light");
  screenMode = "shrine";

  ui.choiceModal.classList.remove("open");
  arena.setVisible(false);
  ui.arenaRoot.classList.remove("hub-mode");
  ui.arenaRoot.classList.add("tavern-mode");
  ui.hubHudRow.style.display = "flex";
  ui.runHudRow.style.display = "none";
  ui.enemyOverlay.style.display = "none";
  ui.runRelicsBtn.style.display = "none";
  ui.swipeHint.style.display = "none";
  ui.hubPanel.style.display = "none";
  ui.battlePanel.style.display = "none";
  ui.tavernTopBar.style.display = "none";
  ui.tavernPanel.style.display = "none";
  ui.forgeTopBar.style.display = "none";
  ui.forgePanel.style.display = "none";
  ui.guildTopBar.style.display = "none";
  ui.guildPanel.style.display = "none";
  ui.towerTopBar.style.display = "none";
  ui.towerPanel.style.display = "none";
  ui.shrineTopBar.style.display = "flex";
  ui.shrinePanel.style.display = "flex";

  stage2d.setShrineMode(meta.buildings.shrine || 0);
  requestAnimationFrame(() => stage2d.resize());
  renderShrine();
}

function renderShrine() {
  renderTopAudioButtons();
  ui.hubStoneVal.textContent = String(meta.stone || 0);
  ui.hubShardsVal.textContent = String(meta.shards || 0);

  const b = BUILDING_BY_ID.shrine;
  const lvl = meta.buildings.shrine || 0;
  const maxed = lvl >= b.maxLvl;
  const cost = maxed ? null : b.costs[lvl];
  const canBuy = !maxed && (meta.stone || 0) >= cost.stone && (meta.shards || 0) >= cost.shards;

  ui.shrineLvlBadge.textContent = `Ур. ${lvl}/${b.maxLvl}`;
  ui.shrineTitle.textContent = SHRINE_TIER_NAMES[lvl] || b.name;
  ui.shrineDesc.textContent = maxed
    ? "Око Концентрации пробуждено: +15% Круг Силы, 2 базовых Фокуса, лимит 7, 1-й навык боссу бесплатно и +1 Фокус на 1-й ход каждого боя!"
    : b.tierDescs[lvl];

  if (maxed) {
    ui.shrineUpgradeBtn.textContent = "МАКС";
    ui.shrineUpgradeBtn.disabled = true;
  } else {
    const parts = [];
    if (cost.stone > 0) parts.push(`${cost.stone}🪨`);
    if (cost.shards > 0) parts.push(`${cost.shards}✦`);
    ui.shrineUpgradeBtn.textContent = `▲ ${parts.join(" ")}`;
    ui.shrineUpgradeBtn.disabled = !canBuy;
  }

  const perks = [
    { req: 1, col: "#38bdf8", label: "+15% радиус Круга Силы" },
    { req: 2, col: "#60a5fa", label: "2 базовых Фокуса каждый ход" },
    { req: 3, col: "#a78bfa", label: "Макс. Фокус 7 • 1-й навык боссу 0✦" },
    { req: 4, col: "#e0f2fe", label: "+1 Фокус на 1-й ход каждого боя" }
  ];
  ui.shrinePerkStrip.innerHTML = perks.map((pk) => {
    const on = lvl >= pk.req;
    return `<div class="sh-perk-pill${on ? " on" : ""}"><span class="dot" style="background:${on ? pk.col : "#64748b"}"></span>${pk.label}${on ? "" : ` (Ур. ${pk.req})`}</div>`;
  }).join("");

  stage2d.setShrineMode(lvl);
}

ui.shrineBackBtn.addEventListener("click", () => {
  audio.unlock();
  audio.haptic("light");
  enterHub("shrine_back");
});

ui.shrineUpgradeBtn.addEventListener("click", () => {
  audio.unlock();
  const b = BUILDING_BY_ID.shrine;
  const lvl = meta.buildings.shrine || 0;
  if (lvl >= b.maxLvl) return;
  const cost = b.costs[lvl];
  if ((meta.stone || 0) < cost.stone || (meta.shards || 0) < cost.shards) return;

  meta.stone -= cost.stone;
  meta.shards -= cost.shards;
  meta.buildings.shrine = lvl + 1;
  storage.saveMeta(meta);

  audio.playBuild();
  stage2d.triggerBuildSparkle();
  checkBuildAndRunAchievements();
  if (b.dmBuild && b.dmBuild[lvl]) dm.say(b.dmBuild[lvl], "hype", true);
  renderShrine();
});

// =========================================================================
// 7. СОЗДАНИЕ И ЗАПУСК ЗАБЕГА
// =========================================================================
function startNewRun() {
  audio.unlock();
  const cls = CLASS_BY_ID[meta.selectedClass] || CLASSES[0];
  const activeSeals = areSealsUnlocked(meta) ? [...meta.activeSeals] : [];
  const maxHp = getBaseMaxHp(meta, cls);
  const tvLvl = meta.buildings.tavern || 0;
  const startGold = tvLvl >= 4 ? 80 : tvLvl >= 2 ? 25 : 0;

  let nextDieId = 1;
  const startDice = cls.dice.map((d) => ({ id: nextDieId++, type: d.type, material: d.material }));

  // Кузница ур. 2: одна стартовая дубовая кость сразу становится железной (без лишней 4-й кости!)
  if ((meta.buildings.forge || 0) >= 2) {
    const woodDie = startDice.find((d) => d.material === "wood");
    if (woodDie) woodDie.material = "iron";
  }

  const startRelics = [];
  if ((meta.buildings.guild || 0) >= 3) {
    const pick = RELICS[Math.floor(Math.random() * RELICS.length)];
    startRelics.push(pick.id);
  }

  const baseRerolls = ((meta.buildings.guild || 0) >= 1 ? 1 : 0) + (meta.altar.greed === "a" ? 1 : 0);

  run = {
    classId: cls.id,
    seals: activeSeals,
    act: 1,
    room: 1, // 1..5 обычные/развилки, 6 = Босс Акта
    actEventsCount: 0,
    actCampsCount: 0,
    lastRoomKind: "mob",
    seenEventIds: [],
    hp: maxHp,
    maxHp,
    shield: 0,
    shieldUsedThisTurn: false,
    focus: 0,
    carryFocus: 0,
    gold: startGold,
    earnedStone: 0,
    earnedShards: 0,
    kills: 0,
    rerollsLeft: baseRerolls,
    bonusNextFocus: 0,
    freeBossSkillUsed: false,
    freeRerollUsedInFight: false,
    freeFlipUsedThisTurn: false,
    echoUsedThisTurn: false,
    bloodstoneUsedInFight: false,
    fightDamageTaken: 0,
    phase2DamageTaken: 0,
    hadYinYangInFight: false,
    tookNonD6: false,
    healedAtCamp: false,
    riskEventsTaken: 0,
    campPicksLeft: 1,
    campUsedActions: [],
    runUid: `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    startedAt: Date.now(),
    startBuildings: { ...meta.buildings },
    startAltar: { ...meta.altar },
    campShopBought: [],
    campShopRelic: null,
    pendingEventResult: null,
    stats: {
      totalTurns: 0,
      totalDmgTaken: 0,
      attacksBlocked: 0,
      shieldsUsed: 0,
      goldEarned: startGold,
      goldSpent: 0,
      campVisits: 0,
      merchantBuys: 0,
      byAct: {}
    },
    turnNum: 1,
    nextDieId,
    nextSplitGroup: 1,
    splitHitsThisTurn: {},
    dice: startDice,
    specials: [...cls.specials],
    relics: startRelics,
    phase: "NEED_ROLL", // "NEED_ROLL" | "ROLLING" | "SOLVE" | "REWARD" | "FORK" | "EVENT" | "CAMP" | "OVER"
    hand: [],
    enemy: null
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
    stage2d.setBattleMode(run.act, run.enemy, !!run.enemy.inPhase2);
    if (run.enemy.inPhase2) arena.setGravity(-20);
    audio.setMusicTheme(run.enemy.isBoss ? "boss" : "dungeon");
  }
  arena.setDicePool(run.dice);
  if (run.phase === "ROLLING") run.phase = "NEED_ROLL";
  if (run.phase === "SOLVE" && Array.isArray(run.hand) && run.hand.length > 0) {
    run.hand.forEach((h) => {
      if (!h.isPhantom && h.used) arena.markDieUsed(h.dieId, true);
    });
    selectFirstUnusedDie();
    arena.showBadges(run.hand, getSelectedPhysicalDieId());
  } else if (run.phase === "REWARD") {
    openRewardModal(run.enemy && run.enemy.isBoss, run.enemy && run.enemy.isElite);
  } else if (run.phase === "FORK") {
    openRoomForkModal();
  } else if (run.phase === "CAMP") {
    openCampModal();
  } else if (run.phase === "EVENT") {
    openEventModal();
  } else if (run.phase === "EVENT_RESULT" && run.pendingEventResult) {
    showEventResultModal(run.pendingEventResult);
  }
  renderBattleUI();
}

function enterRunScreen() {
  screenMode = "run";
  ui.titleScreen.classList.remove("open");
  ui.arenaRoot.classList.remove("hub-mode", "tavern-mode");
  ui.tavernTopBar.style.display = "none";
  ui.tavernPanel.style.display = "none";
  ui.forgeTopBar.style.display = "none";
  ui.forgePanel.style.display = "none";
  ui.guildTopBar.style.display = "none";
  ui.guildPanel.style.display = "none";
  ui.towerTopBar.style.display = "none";
  ui.towerPanel.style.display = "none";
  ui.shrineTopBar.style.display = "none";
  ui.shrinePanel.style.display = "none";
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
  if (kind === "boss") return cloneEnemy(pool.boss, actId, run.seals);
  if (kind === "elite") {
    const e = pool.elites[Math.floor(Math.random() * pool.elites.length)];
    return cloneEnemy(e, actId, run.seals);
  }
  const m = pool.mobs[Math.floor(Math.random() * pool.mobs.length)];
  return cloneEnemy(m, actId, run.seals);
}

function enterBattleRoom(roomKind = "mob", isActStart = false) {
  dm.clear();
  enterRunScreen();
  ui.choiceModal.classList.remove("open");

  const act = getActMeta(run.act);
  run.enemy = pickEnemyForRoom(run.act, roomKind);
  run.phase = "NEED_ROLL";
  run.turnNum = 1;
  run.focus = 0;
  run.hand = [];
  const actBucket = getActStatBucket(run, run.act);
  if (actBucket) actBucket.fights += 1;
  run.freeBossSkillUsed = false;
  run.freeRerollUsedInFight = false;
  run.freeFlipUsedThisTurn = false;
  run.echoUsedThisTurn = false;
  run.bloodstoneUsedInFight = false;
  run.shieldUsedThisTurn = false;
  run.fightDamageTaken = 0;
  run.phase2DamageTaken = 0;
  run.hadYinYangInFight = false;
  run.splitHitsThisTurn = {};
  selectedHandIdx = -1;

  // Стартовый Щит на 1-й ход (Таверна ур. 3 + Алтарь sustain A)
  run.shield = ((meta.buildings.tavern || 0) >= 3 ? 2 : 0) + (meta.altar.sustain === "a" ? 2 : 0);

  // Реликвия Точильный Камень: в начале боя снимает 1 Броню со случайного слота
  if (run.relics.includes("whetstone")) {
    const armored = [...run.enemy.slots, ...run.enemy.attacks].filter((s) => s.armor > 0);
    if (armored.length > 0) {
      const pick = armored[Math.floor(Math.random() * armored.length)];
      pick.armor = Math.max(0, pick.armor - 1);
      showToast("Точильный Камень сбил 1 слой Брони!");
    }
  }

  stage2d.setBattleMode(run.act, run.enemy, false);
  arena.setAct(act);
  arena.setRuneRadiusScale(getRuneScale(meta, run.relics));
  arena.setDicePool(run.dice);
  audio.setMusicTheme(run.enemy.isBoss ? "boss" : "dungeon");

  if (isActStart && act.intro) {
    dm.saySequence(act.intro);
  } else if (run.enemy.isBoss && DM_LINES.bossEnter[run.act]) {
    dm.saySequence(DM_LINES.bossEnter[run.act]);
  } else if (run.enemy.isElite) {
    dm.say(`Элитный враг — ${run.enemy.name}! Смотри на полосу атак и не скупись на Щит.`, "boss", true);
  }

  checkBuildAndRunAchievements();
  storage.saveRun(run);
  renderBattleUI();
}

// =========================================================================
// 8. БОЕВАЯ ФАЗА: БРОСОК, БАЗОВЫЕ + СПЕЦНАВЫКИ, СЛОТЫ И АТАКИ, ХОД ВРАГА
// =========================================================================
function getSelectedPhysicalDieId() {
  if (!run || !Array.isArray(run.hand) || selectedHandIdx < 0) return null;
  const d = run.hand[selectedHandIdx];
  return d && !d.used && !d.isPhantom ? d.dieId : null;
}

function syncArenaSelection() {
  if (run && run.phase === "SOLVE") {
    arena.setSelectedDie(getSelectedPhysicalDieId());
  } else {
    arena.setSelectedDie(null);
  }
}

function selectFirstUnusedDie() {
  if (!run || !Array.isArray(run.hand)) {
    selectedHandIdx = -1;
    arena.setSelectedDie(null);
    return;
  }
  selectedHandIdx = run.hand.findIndex((d) => !d.used);
  syncArenaSelection();
}

function selectHandDie(idx, withHaptic = true) {
  if (!run || run.phase !== "SOLVE" || !Array.isArray(run.hand)) return;
  const d = run.hand[idx];
  if (!d || d.used) return;
  selectedHandIdx = idx;
  if (withHaptic) audio.haptic("light");
  syncArenaSelection();
  renderBattleUI();
}

function getEffectiveSkillCost(skillId) {
  const sk = ALL_SKILLS[skillId];
  if (!sk) return 99;
  const cls = CLASS_BY_ID[run.classId] || CLASSES[0];
  if (skillId === "flip" && (cls.freeFlipPassive || run.relics.includes("free_flip")) && !run.freeFlipUsedThisTurn) {
    return 0;
  }
  if (skillId === "reroll" && meta.altar.trick === "b" && !run.freeRerollUsedInFight) {
    return 0;
  }
  if (sk.cost === 1 && (meta.buildings.shrine || 0) >= 3 && run.enemy && run.enemy.isBoss && !run.freeBossSkillUsed) {
    return 0;
  }
  return sk.cost;
}

function triggerBattleRoll(dirX, dirZ, power) {
  if (!run || run.phase !== "NEED_ROLL") return;
  clearTimeout(watchdogTimer);
  dm.onAction();
  ui.swipeHint.style.display = "none";

  endDieDragUI();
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
  const rollSt = ensureRunStats(run);
  if (rollSt) rollSt.totalTurns += 1;
  const rollBucket = getActStatBucket(run, run.act);
  if (rollBucket) rollBucket.turns += 1;

  const cls = CLASS_BY_ID[run.classId] || CLASSES[0];
  let focusGain = getBaseFocus(meta, cls) + (run.carryFocus || 0) + (run.bonusNextFocus || 0);
  if (run.turnNum === 1) {
    if ((meta.buildings.shrine || 0) >= 4) focusGain += 1;
    if (run.relics.includes("focus_lens")) focusGain += 1;
  }
  run.carryFocus = 0;
  run.bonusNextFocus = 0;

  let ones = 0;
  let hasMax = false;
  let allInRune = outcomes.length >= 3;
  let runeFocusHits = 0;
  let quartzTriggered = false;
  let luckyOneDone = false;
  let altarOneDone = false;
  const valCounts = new Map();

  run.hand = outcomes.map((o, i) => {
    if (o.inRune) {
      runeFocusHits += 1;
      if (o.material === "quartz" && !quartzTriggered) {
        focusGain += 1;
        quartzTriggered = true;
      }
    } else {
      allInRune = false;
    }

    if (o.value === 1) {
      ones++;
      if (run.relics.includes("lucky_one") && !luckyOneDone) {
        focusGain += 2;
        luckyOneDone = true;
      }
      if (meta.altar.circle === "b" && !altarOneDone) {
        focusGain += 1;
        altarOneDone = true;
      }
    }
    if (o.value === o.maxVal) hasMax = true;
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
      isPhantom: false,
      tempered: false,
      splitPierce: false,
      flippedFromOne: false,
      splitGroup: 0
    };
  });

  // Лимит Фокуса от Круга Силы: до +2✦ за бросок (бонус Кварца идёт сверх лимита)
  focusGain += Math.min(2, runeFocusHits);

  // Ачивки на бросок
  if (ones >= 3) unlockAchievement("cursed_table");
  if (allInRune) unlockAchievement("perfect_storm");
  if (ones >= 1 && hasMax) run.hadYinYangInFight = true;

  const hasPair = [...valCounts.values()].some((c) => c >= 2);
  if (hasPair && run.relics.includes("twin_dice")) {
    focusGain += 1;
    showToast("Зеркало Пар: +1 Фокус!");
  }

  // Фаза II Финального Босса: выжигает 1 Фокус каждый ход!
  if (run.enemy && run.enemy.inPhase2) {
    focusGain = Math.max(0, focusGain - 1);
  }

  run.focus = Math.min(getFocusCap(meta, run.seals), focusGain);
  run.freeFlipUsedThisTurn = false;
  run.echoUsedThisTurn = false;
  run.shieldUsedThisTurn = false;
  run.splitHitsThisTurn = {};
  run.phase = "SOLVE";
  selectFirstUnusedDie();

  arena.showBadges(run.hand, getSelectedPhysicalDieId());
  if (ones >= 2 && run.focus === 0) {
    dm.sayFromPool(DM_LINES.rolledOnesNoFocus, "mock", false);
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
    target.flippedFromOne = false;
  }
  run.phase = "SOLVE";
  arena.showBadges(run.hand, getSelectedPhysicalDieId());
  storage.saveRun(run);
  renderBattleUI();
}

function useSkill(skillId) {
  if (!run || run.phase !== "SOLVE" || selectedHandIdx < 0) return;
  const die = run.hand[selectedHandIdx];
  if (!die || die.used) return;
  const sk = ALL_SKILLS[skillId];
  if (!sk) return;

  const cost = getEffectiveSkillCost(skillId);
  if (run.focus < cost) {
    showToast("Не хватает Фокуса! Бросай кости в Круг Силы.");
    return;
  }

  // Проверки применимости до списания Фокуса
  if ((skillId === "nudge_up" || skillId === "boost2") && die.value >= die.maxVal) {
    showToast("Уже максимальная грань!");
    return;
  }
  if (skillId === "surge" && die.value >= die.maxVal + 1) {
    showToast("Выше +1 сверх максимума поднять нельзя!");
    return;
  }
  if (skillId === "nudge_down" && die.value <= 1) {
    showToast("Ниже 1 опустить нельзя!");
    return;
  }
  if (skillId === "split" && die.value < 4) {
    showToast("Для Раскола нужна грань 4 или выше!");
    return;
  }
  if (skillId === "temper" && die.tempered) {
    showToast("Кость уже закалена на этот ход!");
    return;
  }

  // Списываем стоимость или бесплатный флаг
  const cls = CLASS_BY_ID[run.classId] || CLASSES[0];
  if (skillId === "flip" && (cls.freeFlipPassive || run.relics.includes("free_flip")) && !run.freeFlipUsedThisTurn) {
    run.freeFlipUsedThisTurn = true;
  } else if (skillId === "reroll" && meta.altar.trick === "b" && !run.freeRerollUsedInFight) {
    run.freeRerollUsedInFight = true;
  } else if (sk.cost === 1 && (meta.buildings.shrine || 0) >= 3 && run.enemy && run.enemy.isBoss && !run.freeBossSkillUsed) {
    run.freeBossSkillUsed = true;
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
  } else if (skillId === "surge") {
    die.value = Math.min(die.maxVal + 1, die.value + 3);
    showToast(`Форсаж: грань стала ${die.value}!`);
  } else if (skillId === "temper") {
    die.tempered = true;
    showToast("Закалка: кость пробивает до 2 слоёв Брони!");
  } else if (skillId === "ace") {
    die.value = die.maxVal;
    die.tempered = true;
    showToast(`Карманный Туз: [${die.maxVal}] + Пробитие II!`);
  } else if (skillId === "flip") {
    const wasOne = die.value === 1;
    die.value = Math.max(1, Math.min(die.maxVal, die.maxVal + 1 - die.value));
    if (wasOne && die.value === die.maxVal) {
      die.flippedFromOne = true;
      dm.sayFromPool(DM_LINES.flipOneToSix, "hype", false);
    }
  } else if (skillId === "split") {
    const v = die.value;
    const gid = run.nextSplitGroup++;
    const a = Math.min(die.maxVal, Math.ceil(v / 2) + 1);
    const b = Math.min(die.maxVal, Math.floor(v / 2) + 1);
    die.value = a;
    die.splitPierce = true;
    die.splitGroup = gid;
    run.hand.splice(selectedHandIdx + 1, 0, {
      uid: `ph_${Date.now()}_${Math.random()}`,
      dieId: -1,
      type: die.type,
      material: die.material,
      value: b,
      maxVal: die.maxVal,
      inRune: false,
      used: false,
      isPhantom: true,
      tempered: false,
      splitPierce: true,
      flippedFromOne: false,
      splitGroup: gid
    });
    if (v >= 6) dm.sayFromPool(DM_LINES.splitSix, "hype", false);
    showToast(`Раскол: [${a}] и [${b}] с Пробитием I!`);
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
      isPhantom: true,
      tempered: die.tempered,
      splitPierce: die.splitPierce,
      flippedFromOne: false,
      splitGroup: 0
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
      die.value = Math.floor(Math.random() * die.maxVal) + 1;
    }
  }

  arena.showBadges(run.hand, getSelectedPhysicalDieId());
  storage.saveRun(run);
  renderBattleUI();
}

function applyDieToTarget(targetType, targetIdx) {
  if (!run || run.phase !== "SOLVE" || selectedHandIdx < 0) return;
  const die = run.hand[selectedHandIdx];
  const isAtk = targetType === "attack";
  const slot = run.enemy && (isAtk ? run.enemy.attacks[targetIdx] : run.enemy.slots[targetIdx]);
  if (!die || die.used || !slot || slot.done) return;

  if (isDieForbidden(die, run.enemy)) {
    audio.haptic("light");
    showToast(`Мастер запретил цифру [${run.enemy.phase2Forbidden}] на этот ход! Измени грань навыком.`);
    return;
  }

  if (!canDieHitSlot(die, slot, run.enemy)) {
    audio.haptic("light");
    showToast(`Грань ${die.value} не подходит под ${formatSlotCondition(slot)}. Подкрути навыком!`);
    return;
  }

  if (die.type === "d36") unlockAchievement("beyond_geo");

  die.used = true;
  if (!die.isPhantom) arena.markDieUsed(die.dieId, true);

  const prevArmor = slot.armor || 0;
  const pierce = getDieArmorPierce(die, run.relics, meta.altar);
  let closedSlot = false;

  if (slot.kind === "sum") {
    const power = die.value + (die.material === "obsidian" ? 2 : 0);
    if (prevArmor > pierce) {
      slot.armor = Math.max(0, prevArmor - Math.max(1, pierce));
      stage2d.triggerSlotHit({ text: "🛡 БРОНЯ ТРЕСНУЛА", color: "#93c5fd", heavy: false });
      audio.playArmorCrack();
    } else {
      slot.armor = 0;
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
    if (prevArmor > pierce) {
      slot.armor = Math.max(0, prevArmor - Math.max(1, pierce));
      stage2d.triggerSlotHit({ text: "🛡 −1 БРОНЯ", color: "#93c5fd", heavy: false });
      audio.playArmorCrack();
    } else {
      slot.armor = 0;
      slot.done = true;
      closedSlot = true;
      if (prevArmor >= 2) unlockAchievement("anvil_crush");
      stage2d.triggerSlotHit({
        text: isAtk ? "АТАКА СБИТА!" : "ПРОБИТО!",
        color: isAtk ? "#fde047" : "#6ee7b7",
        heavy: isAtk || prevArmor >= 2
      });
      audio.playSlotBreak(isAtk);
    }
  }

  // Ачивки при закрытии слота
  if (closedSlot && isAtk && die.flippedFromOne) {
    unlockAchievement("rags_riches");
  }
  if (closedSlot && die.splitGroup > 0) {
    run.splitHitsThisTurn[die.splitGroup] = (run.splitHitsThisTurn[die.splitGroup] || 0) + 1;
    if (run.splitHitsThisTurn[die.splitGroup] >= 2) unlockAchievement("clean_split");
  }

  // --- ЭФФЕКТЫ МАТЕРИАЛОВ И РЕЛИКВИЙ ---
  if (die.material === "meteor") {
    let stripped = 0;
    [...run.enemy.slots, ...run.enemy.attacks].forEach((s) => {
      if (!s.done && s.armor > 0) { s.armor -= 1; stripped++; }
    });
    if (stripped > 0) showToast("Метеорит снял Броню со всех слотов!");
  }

  if (closedSlot && isAtk) {
    const atkSt = ensureRunStats(run);
    if (atkSt) atkSt.attacksBlocked += 1;
    const atkB = getActStatBucket(run, run.act);
    if (atkB) atkB.attacksBlocked += 1;
  }

  if (die.material === "amber" && closedSlot) {
    run.gold += 5;
    const gSt = ensureRunStats(run);
    if (gSt) gSt.goldEarned += 5;
    showToast("Янтарь: +5 🪙");
    checkBuildAndRunAchievements();
  }

  if (die.material === "bloodstone" && closedSlot && isAtk && !run.bloodstoneUsedInFight) {
    run.bloodstoneUsedInFight = true;
    run.hp = Math.min(run.maxHp, run.hp + 2);
    showToast("Гелиотроп: +2 ❤️");
  }

  if (die.material === "ruby" && closedSlot) {
    const armS = run.enemy.slots.find((s) => !s.done && s.armor > 0);
    const sumS = run.enemy.slots.find((s) => !s.done && s.kind === "sum");
    if (armS) {
      armS.armor -= 1;
      showToast("Рубин (Рикошет): −1 Броня соседа!");
    } else if (sumS) {
      sumS.rem = Math.max(0, sumS.rem - 3);
      if (sumS.rem <= 0) sumS.done = true;
      showToast("Рубин (Рикошет): −3 к «Сумме»!");
    }
  }

  if (closedSlot && isAtk && run.relics.includes("echo_spark") && !run.echoUsedThisTurn) {
    run.echoUsedThisTurn = true;
    run.focus = Math.min(getFocusCap(meta, run.seals), run.focus + 1);
  }

  if (die.value >= 6 && run.relics.includes("six_fury")) {
    const sumS = run.enemy.slots.find((s) => !s.done && s.kind === "sum");
    if (sumS) {
      sumS.rem = Math.max(0, sumS.rem - 2);
      if (sumS.rem <= 0) sumS.done = true;
    }
  }

  selectFirstUnusedDie();
  arena.showBadges(run.hand, getSelectedPhysicalDieId());

  // Проверка закрытия всех постоянных слотов врага!
  if (run.enemy.slots.every((s) => s.done)) {
    const allDiceUsed = run.hand.every((h) => h.used);
    if (allDiceUsed && run.focus === 0) unlockAchievement("precision");

    // ПЕРЕХОД В ФАЗУ II ФИНАЛЬНОГО БОССА (ЭФФЕКТ АИДА!)
    if (run.enemy.hasPhase2 && !run.enemy.inPhase2) {
      triggerFinalBossPhase2();
      return;
    }

    handleEnemyDefeated();
    return;
  }

  storage.saveRun(run);
  renderBattleUI();
}

function triggerFinalBossPhase2() {
  const extraArmor = run.seals.includes("seal_armor");
  const atkTemplates = FINAL_BOSS_PHASE2.attacks.map((a) => ({ ...a }));
  if (run.seals.includes("seal_master")) {
    atkTemplates.push({ kind: "odd", v: 0, dmg: 5, armor: 1 });
  }

  run.enemy.inPhase2 = true;
  run.enemy.name = FINAL_BOSS_PHASE2.name;
  run.enemy.trait = FINAL_BOSS_PHASE2.trait;
  run.enemy.slots = buildSlotsArray(FINAL_BOSS_PHASE2.slots, 6, extraArmor, true);
  run.enemy.attackTemplates = atkTemplates;
  run.enemy.attacks = buildAttackSlots(atkTemplates, 1, run.seals);
  run.enemy.phase2Forbidden = Math.floor(Math.random() * 6) + 1;

  run.turnNum = 1;
  run.phase2DamageTaken = 0;
  run.shield = 0;
  run.shieldUsedThisTurn = false;
  run.focus = 0;
  run.hand = [];
  selectedHandIdx = -1;
  run.phase = "NEED_ROLL";

  audio.playPhaseShift();
  stage2d.triggerPhaseShift();
  arena.setGravity(-20);
  arena.celebrateBurst();
  arena.resetAllUsed();
  arena.clearBadges();
  dm.saySequence(DM_LINES.finalBossPhase2);

  storage.saveRun(run);
  renderBattleUI();
}

function sendSelectedDieToShield() {
  if (!run || run.phase !== "SOLVE" || selectedHandIdx < 0) return;
  if (run.shieldUsedThisTurn) {
    showToast("В Щит можно вложить максимум 1 кость за ход!");
    return;
  }
  const die = run.hand[selectedHandIdx];
  if (!die || die.used) return;
  if (isDieForbidden(die, run.enemy)) {
    showToast(`Цифра [${run.enemy.phase2Forbidden}] запрещена Мастером на этот ход!`);
    return;
  }

  const cls = CLASS_BY_ID[run.classId] || CLASSES[0];
  const power = getDieShieldPower(die, cls, run.relics, meta.altar);
  die.used = true;
  run.shieldUsedThisTurn = true;
  if (!die.isPhantom) arena.markDieUsed(die.dieId, true);

  run.shield = (run.shield || 0) + power;
  const shSt = ensureRunStats(run);
  if (shSt) shSt.shieldsUsed += 1;
  const shB = getActStatBucket(run, run.act);
  if (shB) shB.shieldsUsed += 1;
  audio.playShield();
  showToast(`🛡 Щит усилен на +${power}! (лимит 1 кость/ход)`);
  selectFirstUnusedDie();
  arena.showBadges(run.hand, getSelectedPhysicalDieId());
  storage.saveRun(run);
  renderBattleUI();
}

function getIncomingThreat() {
  if (!run || !run.enemy) return 0;
  return run.enemy.attacks.reduce((acc, a) => acc + (!a.done ? a.dmg : 0), 0);
}

function getProjectedNetDamage() {
  const raw = getIncomingThreat();
  const blocked = Math.min(raw, run.shield || 0);
  let net = Math.max(0, raw - blocked);
  // Печать Ярости (I): на Элитах/Боссах открытая атака пробивает минимум 2 урона сквозь Щит!
  if (raw > 0 && net === 0 && run.seals.includes("seal_dmg") && run.enemy && (run.enemy.isBoss || run.enemy.isElite)) {
    net = Math.min(raw, 2);
  }
  // Печать Мастера (IV): неиспользованные «1» в руке на Элитах/Боссах ранят игрока!
  if (run.seals.includes("seal_master") && run.enemy && (run.enemy.isBoss || run.enemy.isElite)) {
    const cursedOnes = (run.hand || []).filter((h) => !h.used && h.value === 1).length;
    net += cursedOnes;
  }
  return { raw, blocked, net };
}

function endPlayerTurn() {
  if (!run || run.phase !== "SOLVE") return;

  if (run.relics.includes("calm_mind") && run.focus > 0) {
    run.carryFocus = Math.min(2, run.focus);
  } else {
    run.carryFocus = 0;
  }

  const { raw, blocked, net } = getProjectedNetDamage();
  if (blocked >= 5) unlockAchievement("iron_wall");

  if (raw > 0 || net > 0) {
    if (net > 0) {
      run.hp = Math.max(0, run.hp - net);
      run.fightDamageTaken += net;
      const dmSt = ensureRunStats(run);
      if (dmSt) dmSt.totalDmgTaken += net;
      const dmB = getActStatBucket(run, run.act);
      if (dmB) dmB.dmgTaken += net;
      if (run.enemy && run.enemy.inPhase2) run.phase2DamageTaken += net;
      audio.playEnemyHit();
      stage2d.triggerEnemyAttack(`−${net} ❤️`);
      arena.addShake(0.18);
      dm.sayFromPool(DM_LINES.tookDamage, "mock", false);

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

  if (run.hp <= 0) {
    finishRun(false);
    return;
  }

  // Если Шипастая Броня добила монстра
  if (run.enemy.slots.every((s) => s.done)) {
    if (run.enemy.hasPhase2 && !run.enemy.inPhase2) {
      triggerFinalBossPhase2();
      return;
    }
    handleEnemyDefeated();
    return;
  }

  // Уникальные пассивки Боссов в конце хода!
  if (run.enemy.isBoss) {
    if (run.act === 2) {
      const targetS = run.enemy.slots.find((s) => !s.done && s.armor < 2);
      if (targetS) {
        targetS.armor += 1;
        showToast("Костяной Рыцарь поднял +1 Броню!");
      }
    } else if (run.act === 3) {
      const sumS = run.enemy.slots.find((s) => !s.done && s.kind === "sum");
      if (sumS) {
        sumS.rem = Math.min(sumS.v, sumS.rem + 3);
        showToast("Владыка Болот восстановил +3 к «Сумме»!");
      }
    } else if (run.act === 4) {
      run.carryFocus = Math.max(0, run.carryFocus - 1);
    } else if (run.act === 5 && run.turnNum % 2 === 0) {
      const targetS = run.enemy.slots.find((s) => !s.done && s.armor < 2);
      if (targetS) {
        targetS.armor += 1;
        showToast("Ледяная печать: +1 Броня на слот!");
      }
    } else if (run.act === 6 && run.enemy.inPhase2) {
      run.enemy.phase2Forbidden = Math.floor(Math.random() * 6) + 1;
      arena.setGravity(run.turnNum % 2 === 0 ? -36 : -18);
      showToast(`Право Вето: цифра [${run.enemy.phase2Forbidden}] запрещена на следующий ход!`);
    }
  }

  // Следующий ход: обновляем ЕЖЕХОДНЫЕ слоты атак (с учётом Ярости после 2-го хода!)
  run.turnNum += 1;
  run.enemy.attacks = buildAttackSlots(run.enemy.attackTemplates, run.turnNum, run.seals);
  run.shield = 0;
  run.shieldUsedThisTurn = false;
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

  // Боевые ачивки
  if (run.turnNum === 1 && !mon.inPhase2) unlockAchievement("blitz");
  if (mon.isBoss && run.fightDamageTaken === 0) unlockAchievement("untouchable");
  if (run.hp === 1) unlockAchievement("on_a_thread");
  if (run.hadYinYangInFight) unlockAchievement("yin_yang");
  if (mon.inPhase2 && run.phase2DamageTaken === 0) unlockAchievement("break_screen");

  // Расчёт наград (с учётом Гильдии, Алтаря, Реликвий и Печатей)
  const sealMul = 1.0 + getActiveSealBonusPct(run.seals) / 100.0;
  const eliteAltarMul = (mon.isBoss || mon.isElite) && meta.altar.fates === "a" ? 1.25 : 1.0;
  const stoneMul = ((meta.buildings.guild || 0) >= 2 ? 1.20 : 1.0) * sealMul * eliteAltarMul;
  const shardMul = ((meta.buildings.guild || 0) >= 4 ? 1.20 : 1.0) * sealMul * eliteAltarMul;
  const goldMul = (run.relics.includes("gold_tooth") ? 1.4 : 1.0) * (meta.altar.greed === "b" ? 1.3 : 1.0);

  const rawGold = (mon.isBoss ? 32 : mon.isElite ? 22 : 12) * (1 + (run.act - 1) * 0.25);
  const goldGain = Math.round(rawGold * goldMul);

  let rawStone = mon.isBoss ? 6 + run.act : mon.isElite ? 4 + Math.floor(run.act / 2) : 2 + Math.floor(run.act / 3);
  if (run.relics.includes("stone_bag")) rawStone += 2;
  const stoneGain = Math.max(1, Math.round(rawStone * stoneMul));

  let rawShards = mon.isBoss ? 3 + run.act : mon.isElite ? 2 + Math.floor(run.act / 2) : (run.act >= 3 ? 1 : 0);
  if ((mon.isBoss || mon.isElite) && run.relics.includes("shard_eye")) rawShards += 2;
  const shardGain = Math.round(rawShards * shardMul);

  run.gold += goldGain;
  const defSt = ensureRunStats(run);
  if (defSt) defSt.goldEarned += goldGain;
  run.earnedStone += stoneGain;
  run.earnedShards += shardGain;

  // Лечение после боя (Клык, Второе Дыхание, Алтарь sustain B)
  let postHeal = 0;
  if (run.relics.includes("vamp_fang")) postHeal += 2;
  if (meta.altar.sustain === "b") postHeal += 1;
  if (run.relics.includes("second_wind") && run.hp <= 4) postHeal += 3;
  if (postHeal > 0) run.hp = Math.min(run.maxHp, run.hp + postHeal);

  checkBuildAndRunAchievements();

  audio.playKill(mon.isBoss);
  const rewardPopup = shardGain > 0 ? `+${goldGain}🪙 +${stoneGain}🪨 +${shardGain}✦` : `+${goldGain}🪙 +${stoneGain}🪨`;
  stage2d.triggerKill(rewardPopup);
  if (mon.isBoss) arena.celebrateBurst();

  if (mon.isBoss) {
    if (DM_LINES.bossWin[run.act]) dm.saySequence(DM_LINES.bossWin[run.act]);
  } else if (run.hp <= 3) {
    dm.sayFromPool(DM_LINES.closeCall, "hype", false);
  } else if (run.turnNum === 1) {
    dm.sayFromPool(DM_LINES.oneTurnKill, "mock", false);
  }

  // Победа над Финальным Боссом Акта VI (обе фазы)!
  if (mon.isBoss && run.act >= 6) {
    setTimeout(() => finishRun(true), 1000);
    return;
  }

  run.phase = "REWARD";
  storage.saveRun(run);
  renderBattleUI();

  setTimeout(() => {
    openRewardModal(mon.isBoss, mon.isElite);
  }, 750);
}

// =========================================================================
// 9. НАГРАДЫ (БЕЗ СПАМА ДОП-КОСТЕЙ!), РАЗВИЛКИ, КОСТЁР И СОБЫТИЯ
// =========================================================================
function buildRewardOptions(isBoss, isElite) {
  const opts = [];

  // ГАРАНТИРОВАННАЯ +1 КОСТЬ ТОЛЬКО НА БОССАХ АКТА II И АКТА IV (3 -> 4 -> 5 макс!)
  if (isBoss && (run.act === 2 || run.act === 4) && run.dice.length < MAX_DICE) {
    const unlocked = getUnlockedDiceTypes(meta);
    let newType = "d6";
    if (run.act === 2 && unlocked.includes("d8")) newType = "d8";
    if (run.act === 4 && unlocked.includes("d10")) newType = "d10";
    const newMat = getUnlockedMatTier(meta) >= 1 ? "iron" : "wood";
    opts.push({
      tag: "ТРОФЕЙ БОССА • НОВАЯ КОСТЬ",
      title: `+1 кость ${DICE_META[newType].label} (${MATERIAL_META[newMat].name})`,
      desc: "Расширяет твой боевой мешочек! Новые кости выпадают только с ключевых Боссов.",
      accent: "#6ee7b7",
      apply: () => {
        if (newType !== "d6") run.tookNonD6 = true;
        run.dice.push({ id: run.nextDieId++, type: newType, material: newMat });
      }
    });
  }

  // 1. Реликвия (100% на Элитах и Боссах, 18% на обычных мобах — золото и Привал ценятся!)
  const availRelics = RELICS.filter((r) => !run.relics.includes(r.id));
  if (availRelics.length > 0 && (isBoss || isElite || Math.random() < 0.18)) {
    const r = availRelics[Math.floor(Math.random() * availRelics.length)];
    opts.push({
      tag: isBoss || isElite ? "РЕДКАЯ РЕЛИКВИЯ" : "РЕЛИКВИЯ",
      title: r.name,
      desc: r.desc,
      accent: r.color,
      apply: () => {
        run.relics.push(r.id);
        arena.setRuneRadiusScale(getRuneScale(meta, run.relics));
      }
    });
  }

  // 2. Огранка граней (приоритет старшим костям: d20 → 4D Тессеракт больше не блокируется d6!)
  const unlockedTypes = getUnlockedDiceTypes(meta);
  const has4D = run.dice.some((d) => d.type === "d36");
  const faceOrder = ["d6", "d8", "d10", "d12", "d20", "d36"];
  const upgradeCands = run.dice
    .map((d) => {
      const ci = faceOrder.indexOf(d.type);
      if (ci < 0 || ci >= faceOrder.length - 1) return null;
      const nxt = faceOrder[ci + 1];
      if (!unlockedTypes.includes(nxt)) return null;
      if (nxt === "d36" && (has4D || run.act < 4 || !(isBoss || isElite))) return null;
      return { die: d, ci, nxt };
    })
    .filter(Boolean)
    .sort((a, b) => b.ci - a.ci);

  const bestUp = upgradeCands.length > 0 ? upgradeCands[0] : null;
  if (bestUp && (isBoss || isElite || bestUp.nxt === "d36" || Math.random() < 0.50)) {
    const { die: upgradeable, nxt } = bestUp;
    opts.push({
      tag: nxt === "d36" ? "ЗАПРЕТНАЯ ОГРАНКА" : "ОГРАНКА КОСТИ",
      title: `${DICE_META[upgradeable.type].label} → ${DICE_META[nxt].label}`,
      desc: DICE_META[nxt].desc,
      accent: nxt === "d36" ? "#e879f9" : "#c084fc",
      apply: () => {
        if (nxt !== "d6") run.tookNonD6 = true;
        upgradeable.type = nxt;
      }
    });
  } else if (unlockedTypes.includes("d4") && !run.dice.some((d) => d.type === "d4") && Math.random() < 0.30) {
    const target = run.dice.find((d) => d.type === "d6");
    if (target) {
      opts.push({
        tag: "ОГРАНКА КОСТИ",
        title: "d6 → d4 (Снайпер)",
        desc: DICE_META.d4.desc,
        accent: "#67e8f9",
        apply: () => {
          run.tookNonD6 = true;
          target.type = "d4";
        }
      });
    }
  }

  // 3. Спецнавык (в 3 отдельных слота, НЕ затирая +1/-1! Перековка материалов — у Торговца на Привале и в Событиях)
  const availSpecs = Object.keys(SPECIAL_SKILLS).filter((sid) => !run.specials.includes(sid));
  if (opts.length < 3 && availSpecs.length > 0) {
    const sid = availSpecs[Math.floor(Math.random() * availSpecs.length)];
    const sk = SPECIAL_SKILLS[sid];
    const willReplace = run.specials.length >= MAX_SPECIAL_SKILLS;
    const repName = willReplace ? SPECIAL_SKILLS[run.specials[MAX_SPECIAL_SKILLS - 1]].name : "";
    opts.push({
      tag: "СПЕЦНАВЫК",
      title: `${sk.name} (${sk.cost}✦)`,
      desc: sk.desc + (willReplace ? ` (Заменит «${repName}»; +1/−1 не трогаются)` : " (Добавится в свободный спец-слот!)"),
      accent: sk.color,
      apply: () => {
        if (run.specials.length < MAX_SPECIAL_SKILLS) run.specials.push(sid);
        else run.specials[MAX_SPECIAL_SKILLS - 1] = sid;
      }
    });
  }

  // Запасной полезный вариант (Перевязка + Камень Руин)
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

function openRewardModal(isBoss = false, isElite = false) {
  run.phase = "REWARD";
  const opts = buildRewardOptions(isBoss, isElite);

  ui.choiceTag.textContent = isBoss ? "СУНДУК БОССА" : isElite ? "ТРОФЕЙ ЭЛИТЫ" : "ПОБЕДА В БОЮ";
  ui.choiceTitle.textContent = "Выбери награду";
  ui.choiceSub.textContent = `В мешке для Заставы: +${run.earnedStone}🪨  +${run.earnedShards}✦`;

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
      checkBuildAndRunAchievements();
      proceedAfterRoom();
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
      openRewardModal(isBoss, isElite);
    });
    ui.choiceFooter.appendChild(rb);
  }

  ui.choiceModal.classList.add("open");
}

function proceedAfterRoom() {
  if (run.room >= ROOMS_PER_ACT) {
    run.act += 1;
    run.room = 1;
    run.actEventsCount = 0;
    run.actCampsCount = 0;
    run.lastRoomKind = "mob";
    if (run.act > (meta.bestAct || 1)) {
      meta.bestAct = run.act;
      storage.saveMeta(meta);
    }
    enterBattleRoom("mob", true);
    return;
  }

  run.room += 1;
  if (run.room >= ROOMS_PER_ACT) {
    run.lastRoomKind = "boss";
    enterBattleRoom("boss", false);
    return;
  }

  run.phase = "FORK";
  storage.saveRun(run);
  openRoomForkModal();
}

function openRoomForkModal() {
  ui.choiceTag.textContent = `АКТ ${run.act} • КОМНАТА ${run.room} ИЗ ${ROOMS_PER_ACT}`;
  ui.choiceTitle.textContent = "Куда идём дальше?";
  ui.choiceSub.textContent = run.room === ROOMS_PER_ACT - 1 ? "За следующей дверью ждёт Босс Акта!" : "Выбери следующую дверь";

  const R_MOB   = { kind: "mob",   tag: "БОЙ",     title: "⚔ Обычная стычка",   desc: "Золото, Камень Руин и выбор награды.", accent: "#e2b258" };
  const R_ELITE = { kind: "elite", tag: "РИСК",    title: "💀 Элитный враг",    desc: "Сложный бой, но падают Осколки ✦ и редкие награды!", accent: "#f87171" };
  const R_CAMP  = { kind: "camp",  tag: "ПРИВАЛ",  title: "🔥 Костёр и Торговец", desc: "Отдых у огня + Странствующий Торговец за золото.", accent: "#6ee7b7" };
  const R_EVENT = { kind: "event", tag: "ЗАГАДКА", title: "❓ Встреча Мастера", desc: "Короткое D&D-событие с выбором.", accent: "#c084fc" };

  const count = (meta.buildings.tower || 0) >= 2 ? 3 : 2;
  const isPreBoss = run.room === ROOMS_PER_ACT - 1;
  const lastNonCombat = run.lastRoomKind === "event" || run.lastRoomKind === "camp";
  const canEvent = (run.actEventsCount || 0) < 1 && !lastNonCombat;
  const canCamp = (run.actCampsCount || 0) < 1 && (!lastNonCombat || isPreBoss);

  const picks = [];
  if (isPreBoss) {
    // Перед Боссом: Костёр доступен, если ещё не использован в акте + обязательно боевая дверь
    if (canCamp) picks.push(R_CAMP);
    picks.push(Math.random() < 0.65 ? R_ELITE : R_MOB);
    if (picks.length < count) {
      picks.push(picks.some((p) => p.kind === "elite") ? R_MOB : R_ELITE);
    }
    if (picks.length < count && canEvent) {
      picks.push(R_EVENT);
    }
  } else if (lastNonCombat) {
    // Строгий запрет на две небоевые комнаты подряд: после События или Костра — только бой!
    picks.push(R_MOB, R_ELITE);
  } else {
    // Комнаты 2–4 после боя: минимум 1 боевая дверь всегда + до 1 события и 1 костра на акт
    const firstCombat = Math.random() < 0.72 ? R_MOB : R_ELITE;
    const secondCombat = firstCombat.kind === "mob" ? R_ELITE : R_MOB;
    picks.push(firstCombat);

    const extras = [secondCombat];
    if (canEvent) extras.push(R_EVENT);
    if (canCamp && run.room >= 3) extras.push(R_CAMP);
    extras.sort(() => Math.random() - 0.5);

    while (picks.length < count && extras.length > 0) {
      picks.push(extras.shift());
    }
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
      run.lastRoomKind = p.kind;
      if (p.kind === "mob" || p.kind === "elite") {
        enterBattleRoom(p.kind, false);
      } else if (p.kind === "camp") {
        run.actCampsCount = (run.actCampsCount || 0) + 1;
        const cSt = ensureRunStats(run);
        if (cSt) cSt.campVisits += 1;
        run.phase = "CAMP";
        run.campPicksLeft = meta.altar.fates === "b" ? 2 : 1;
        run.campUsedActions = [];
        run.campShopBought = [];
        const unownedRelics = RELICS.filter((r) => !run.relics.includes(r.id));
        run.campShopRelic = unownedRelics.length > 0
          ? unownedRelics[Math.floor(Math.random() * unownedRelics.length)].id
          : null;
        storage.saveRun(run);
        openCampModal();
      } else {
        run.actEventsCount = (run.actEventsCount || 0) + 1;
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

function finishCampAction(actionKey) {
  if (!Array.isArray(run.campUsedActions)) run.campUsedActions = [];
  run.campUsedActions.push(actionKey);
  run.campPicksLeft = Math.max(0, (run.campPicksLeft || 1) - 1);
  checkBuildAndRunAchievements();
  storage.saveRun(run);
  openCampModal();
}

function finishCampPurchase(shopKey, spentGold = 0) {
  if (!Array.isArray(run.campShopBought)) run.campShopBought = [];
  run.campShopBought.push(shopKey);
  const st = ensureRunStats(run);
  if (st) {
    st.merchantBuys += 1;
    st.goldSpent += spentGold;
  }
  checkBuildAndRunAchievements();
  storage.saveRun(run);
  openCampModal();
}

function openCampModal() {
  const coldMul = run.seals.includes("seal_cold") ? 0.50 : 1.0;
  const healAmt = Math.max(2, Math.round((5 + ((meta.buildings.tavern || 0) >= 1 ? 1 : 0)) * coldMul));
  const maxTier = getUnlockedMatTier(meta);
  const discount = (meta.buildings.forge || 0) >= 4 ? 0.8 : 1.0;
  const used = run.campUsedActions || [];
  const bought = run.campShopBought || [];
  const picksLeft = run.campPicksLeft || 0;

  ui.choiceTag.textContent = picksLeft > 1 ? "ПРИВАЛ • 2 ДЕЙСТВИЯ КОСТРА" : "ПРИВАЛ В ПОДЗЕМЕЛЬЕ";
  ui.choiceTitle.textContent = "Костёр и Торговец";
  ui.choiceSub.textContent = `ХП: ${run.hp}/${run.maxHp} • Золото: ${run.gold} 🪙`;

  ui.choiceList.innerHTML = "";

  // --- СЕКЦИЯ 1: КОСТЁР (бесплатное действие отдыха или добычи) ---
  const campHdr = document.createElement("div");
  campHdr.className = "camp-sec-title";
  campHdr.textContent = picksLeft > 0
    ? `🔥 КОСТЁР (${picksLeft === 2 ? "выбери 2 действия" : "выбери 1 действие"})`
    : "🔥 КОСТЁР (отдых завершён)";
  ui.choiceList.appendChild(campHdr);

  if (picksLeft > 0) {
    if (!used.includes("heal")) {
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
        run.healedAtCamp = true;
        run.bonusNextFocus = (run.bonusNextFocus || 0) + 1;
        dm.say("Перевели дух у огня — можно заглянуть к торговцу или двигаться дальше.", "narrative", false);
        finishCampAction("heal");
      });
      ui.choiceList.appendChild(healBtn);
    }

    if (!used.includes("mine")) {
      const mineBtn = document.createElement("button");
      mineBtn.className = "modal-card";
      mineBtn.style.borderColor = "#94a3b866";
      mineBtn.innerHTML = `
        <div class="mc-tag" style="color:#cbd5e1">ДОБЫЧА ДЛЯ ЗАСТАВЫ</div>
        <div class="mc-title">🪨 Разобрать кладку (+6 Камня)</div>
        <div class="mc-desc">Надёжный вклад в отстройку Заставы.</div>
      `;
      mineBtn.addEventListener("click", () => {
        audio.unlock();
        audio.playSlotBreak(false);
        run.earnedStone += 6;
        finishCampAction("mine");
      });
      ui.choiceList.appendChild(mineBtn);
    }
  }

  // --- СЕКЦИЯ 2: СТРАНСТВУЮЩИЙ ТОРГОВЕЦ (за золото 🪙, НЕ тратит действие Костра!) ---
  const shopHdr = document.createElement("div");
  shopHdr.className = "camp-sec-title merchant";
  shopHdr.textContent = discount < 1
    ? "🧳 СТРАНСТВУЮЩИЙ ТОРГОВЕЦ (скидка −20% от Кузни)"
    : "🧳 СТРАНСТВУЮЩИЙ ТОРГОВЕЦ (не тратит отдых)";
  ui.choiceList.appendChild(shopHdr);

  let shopItemsShown = 0;

  // 2A. Полевая перековка материала (1 раз за привал)
  if (!bought.includes("reforge") && maxTier >= 1) {
    const nextUpDie = run.dice.find((d) => {
      const nx = (MATERIAL_META[d.material] && MATERIAL_META[d.material].next) || [];
      return nx.length === 1 && MATERIAL_META[nx[0]].tier <= maxTier;
    });
    const woodDie = run.dice.find((d) => d.material === "wood");

    if (nextUpDie) {
      const nextKey = MATERIAL_META[nextUpDie.material].next[0];
      const tm = MATERIAL_META[nextKey];
      const cost = Math.round((tm.tier === 3 ? 90 : 55) * discount);
      const b = document.createElement("button");
      b.className = "modal-card";
      b.disabled = run.gold < cost;
      b.style.borderColor = "#facc1577";
      b.innerHTML = `
        <div class="mc-tag" style="color:#facc15">КОВКА ТИРА ${tm.tier} • ${cost} 🪙</div>
        <div class="mc-title">⚒ ${DICE_META[nextUpDie.type].label} ${MATERIAL_META[nextUpDie.material].name} → ${tm.name}</div>
        <div class="mc-desc">${tm.desc}</div>
      `;
      b.addEventListener("click", () => {
        if (run.gold < cost) return;
        audio.unlock();
        audio.playBuild();
        run.gold -= cost;
        nextUpDie.material = nextKey;
        dm.say(`Серьёзная вещь — ${tm.name}! ${tm.desc}`, "awe", true);
        finishCampPurchase("reforge", cost);
      });
      ui.choiceList.appendChild(b);
      shopItemsShown++;
    }

    if (woodDie) {
      const cost = Math.round(30 * discount);
      const box = document.createElement("div");
      box.className = "camp-branch-box";
      box.innerHTML = `<div class="mc-tag" style="color:#fb923c">ПЕРЕКОВАТЬ ${DICE_META[woodDie.type].label} (ДУБ) • ${cost} 🪙</div>`;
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
          finishCampPurchase("reforge", cost);
        });
        grid.appendChild(b);
      });
      box.appendChild(grid);
      ui.choiceList.appendChild(box);
      shopItemsShown++;
    }
  }

  // 2B. Огранка кости за золото (1 раз за привал, до d20 по уровню Башни)
  if (!bought.includes("facet")) {
    const unlocked = getUnlockedDiceTypes(meta);
    const order = ["d6", "d8", "d10", "d12", "d20"];
    const cand = run.dice.find((d) => {
      const ci = order.indexOf(d.type);
      return ci >= 0 && ci < order.length - 1 && unlocked.includes(order[ci + 1]);
    });
    if (cand) {
      const nxt = order[order.indexOf(cand.type) + 1];
      const cost = Math.round(40 * discount);
      const fb = document.createElement("button");
      fb.className = "modal-card";
      fb.disabled = run.gold < cost;
      fb.style.borderColor = "#c084fc77";
      fb.innerHTML = `
        <div class="mc-tag" style="color:#c084fc">ОГРАНКА МАСТЕРА • ${cost} 🪙</div>
        <div class="mc-title">🎲 ${DICE_META[cand.type].label} → ${DICE_META[nxt].label}</div>
        <div class="mc-desc">${DICE_META[nxt].desc}</div>
      `;
      fb.addEventListener("click", () => {
        if (run.gold < cost) return;
        audio.unlock();
        audio.playBuild();
        run.gold -= cost;
        cand.type = nxt;
        run.tookNonD6 = true;
        dm.say(`Торговец отточил грани: кость стала ${DICE_META[nxt].label}!`, "hype", true);
        finishCampPurchase("facet", cost);
      });
      ui.choiceList.appendChild(fb);
      shopItemsShown++;
    }
  }

  // 2C. Редкая Реликвия Странствующего Торговца (115🪙, -20% от Кузницы Ур. 4, 1 раз за привал)
  if (!bought.includes("relic")) {
    let merchRel = run.campShopRelic ? RELIC_BY_ID[run.campShopRelic] : null;
    if (merchRel && run.relics.includes(merchRel.id)) merchRel = null;
    if (!merchRel) {
      const avail = RELICS.filter((r) => !run.relics.includes(r.id));
      if (avail.length > 0) {
        merchRel = avail[Math.floor(Math.random() * avail.length)];
        run.campShopRelic = merchRel.id;
      }
    }
    if (merchRel) {
      const cost = Math.round(115 * discount);
      const rb = document.createElement("button");
      rb.className = "modal-card";
      rb.disabled = run.gold < cost;
      rb.style.borderColor = `${merchRel.color}88`;
      rb.innerHTML = `
        <div class="mc-tag" style="color:${merchRel.color}">ТОВАР ТОРГОВЦА • ${cost} 🪙</div>
        <div class="mc-title">◈ ${merchRel.name}</div>
        <div class="mc-desc">${merchRel.desc}</div>
      `;
      rb.addEventListener("click", () => {
        if (run.gold < cost) return;
        audio.unlock();
        audio.playBuild();
        run.gold -= cost;
        run.relics.push(merchRel.id);
        arena.setRuneRadiusScale(getRuneScale(meta, run.relics));
        dm.say(`Удачная сделка! Реликвия «${merchRel.name}» теперь твоя.`, "awe", true);
        finishCampPurchase("relic", cost);
      });
      ui.choiceList.appendChild(rb);
      shopItemsShown++;
    }
  }

  if (shopItemsShown === 0) {
    const emptyNote = document.createElement("div");
    emptyNote.className = "mc-desc";
    emptyNote.style.textAlign = "center";
    emptyNote.textContent = "Лавка торговца пуста — всё нужное уже куплено.";
    ui.choiceList.appendChild(emptyNote);
  }

  ui.choiceFooter.innerHTML = "";
  const leaveBtn = document.createElement("button");
  leaveBtn.className = picksLeft <= 0 ? "roll-btn" : "sec-btn";
  if (picksLeft <= 0) leaveBtn.style.padding = "10px";
  leaveBtn.textContent = picksLeft <= 0 ? "Идти дальше ▶" : "Покинуть привал ▶";
  leaveBtn.addEventListener("click", () => {
    audio.unlock();
    audio.haptic("light");
    proceedAfterRoom();
  });
  ui.choiceFooter.appendChild(leaveBtn);

  ui.choiceModal.classList.add("open");
}

const EVENT_GOLD_REQ = {
  gamble: 20,
  sculpt_up: 30,
  buy_shards: 30,
  ferry_trade: 35
};

function renderEventStatsBar() {
  return `
    <div class="event-stats-bar">
      <div class="ev-stat-pill" style="border-color:rgba(239,68,68,0.5);color:#fecaca;">❤️ ${run.hp}/${run.maxHp}</div>
      <div class="ev-stat-pill">🪙 ${run.gold}</div>
      <div class="ev-stat-pill" style="border-color:rgba(148,163,184,0.35);color:#e2e8f0;">🪨 +${run.earnedStone || 0}</div>
      <div class="ev-stat-pill" style="border-color:rgba(192,132,252,0.45);color:#e9d5ff;">✦ +${run.earnedShards || 0}</div>
    </div>
  `;
}

function showEventResultModal(res) {
  ui.choiceTag.textContent = "ИТОГ ВСТРЕЧИ";
  ui.choiceTitle.textContent = res.title || "Событие завершено";
  ui.choiceSub.innerHTML = renderEventStatsBar();

  ui.choiceList.innerHTML = `
    <div class="ev-result-box" style="border-color:${res.accent || "#d4a64a"}88;">
      <div style="font-weight:700;color:${res.accent || "#ffe8a3"};margin-bottom:4px;">${res.headline || ""}</div>
      <div>${res.desc || ""}</div>
    </div>
  `;

  ui.choiceFooter.innerHTML = "";
  const nextBtn = document.createElement("button");
  nextBtn.className = "roll-btn";
  nextBtn.style.padding = "10px";
  nextBtn.textContent = "ИДТИ ДАЛЬШЕ ▶";
  nextBtn.addEventListener("click", () => {
    audio.unlock();
    audio.haptic("light");
    run.pendingEventResult = null;
    proceedAfterRoom();
  });
  ui.choiceFooter.appendChild(nextBtn);
  ui.choiceModal.classList.add("open");
}

function openEventModal() {
  if (!Array.isArray(run.seenEventIds)) run.seenEventIds = [];
  let evPool = RUN_EVENTS.filter((ev) => !run.seenEventIds.includes(ev.id));
  if (evPool.length === 0) {
    run.seenEventIds = [];
    evPool = RUN_EVENTS;
  }
  currentEvent = evPool[Math.floor(Math.random() * evPool.length)];
  run.seenEventIds.push(currentEvent.id);

  ui.choiceTag.textContent = "ВСТРЕЧА В ПОДЗЕМЕЛЬЕ";
  ui.choiceTitle.textContent = currentEvent.title;
  ui.choiceSub.innerHTML = `<div>${currentEvent.dm}</div>${renderEventStatsBar()}`;

  ui.choiceList.innerHTML = "";
  currentEvent.choices.forEach((c) => {
    const reqGold = EVENT_GOLD_REQ[c.kind] || 0;
    const lackGold = reqGold > 0 && (run.gold || 0) < reqGold;
    const btn = document.createElement("button");
    btn.className = "modal-card";
    if (lackGold) btn.disabled = true;

    let extraHint = "";
    if (lackGold) {
      extraHint = `<div style="color:#fca5a5;font-size:10px;margin-top:3px;">Не хватает золота (нужно ${reqGold}🪙, у тебя ${run.gold}🪙)</div>`;
    } else if (c.kind === "fountain_hp" && (run.gold || 0) < 25) {
      extraHint = `<div style="color:#fde68a;font-size:10px;margin-top:3px;">У тебя ${run.gold}🪙 из 25🪙 — хватит только на глоток (+2 ❤️)</div>`;
    }

    btn.innerHTML = `
      <div class="mc-title">${c.label}</div>
      <div class="mc-desc">${c.desc}</div>
      ${extraHint}
    `;
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      audio.unlock();
      if (c.risk) {
        run.riskEventsTaken = (run.riskEventsTaken || 0) + 1;
        if (run.riskEventsTaken >= 3) unlockAchievement("gambler");
      }
      resolveEventChoice(c.kind);
    });
    ui.choiceList.appendChild(btn);
  });

  ui.choiceFooter.innerHTML = "";
  ui.choiceModal.classList.add("open");
}

function resolveEventChoice(kind) {
  const st = ensureRunStats(run);
  let res = { title: currentEvent ? currentEvent.title : "Итог", headline: "", desc: "", accent: "#f3cd66" };

  if (kind === "gamble") {
    if (run.gold >= 20 && Math.random() < 0.65) {
      run.gold += 35;
      if (st) st.goldEarned += 35;
      run.earnedStone += 4;
      audio.playKill(false);
      res = { title: "Удача за столом!", headline: "+35 🪙 • +4 🪨", desc: "Выиграл у гоблинов — редкое везение.", accent: "#6ee7b7" };
    } else {
      const lost = Math.min(20, run.gold);
      run.gold -= lost;
      if (st) st.goldSpent += lost;
      audio.playEnemyHit();
      res = {
        title: "Гоблины оказались шустрее",
        headline: lost > 0 ? `−${lost} 🪙` : "Без потерь",
        desc: lost > 0 ? "Краплёные кости подвели — ставка ушла гоблинам." : "Золота на ставку не нашлось, гоблины лишь фыркнули.",
        accent: "#f87171"
      };
    }
  } else if (kind === "safe_stone") {
    run.earnedStone += 4;
    audio.playBuild();
    res = { title: "Тихая добыча", headline: "+4 🪨 в Заставу", desc: "Без риска забрал добротный камень из угла зала.", accent: "#cbd5e1" };
  } else if (kind === "heal_focus") {
    run.hp = Math.min(run.maxHp, run.hp + 5);
    run.bonusNextFocus = (run.bonusNextFocus || 0) + 2;
    audio.playBuild();
    res = { title: "Тепло алтаря", headline: "+5 ❤️ • +2 ✦ на следующий бой", desc: "Раны затянулись, а мысли прояснились.", accent: "#6ee7b7" };
  } else if (kind === "blood_meta") {
    run.hp = Math.max(1, run.hp - 3);
    run.earnedStone += 6;
    run.earnedShards += 4;
    audio.playSlotBreak(true);
    res = { title: "Добыча кровью", headline: "−3 ❤️ • +6 🪨 • +4 ✦", desc: "Осколки и камень в мешке, но пришлось заплатить здоровьем.", accent: "#fb923c" };
  } else if (kind === "free_reforge") {
    const maxTier = Math.max(1, getUnlockedMatTier(meta));
    const cand = run.dice.find((d) => {
      const nx = (MATERIAL_META[d.material] && MATERIAL_META[d.material].next) || [];
      return nx.some((nk) => MATERIAL_META[nk].tier <= maxTier);
    });
    if (cand) {
      const valid = MATERIAL_META[cand.material].next.filter((nk) => MATERIAL_META[nk].tier <= maxTier);
      const mk = valid[Math.floor(Math.random() * valid.length)];
      const oldName = MATERIAL_META[cand.material].name;
      cand.material = mk;
      audio.playBuild();
      res = {
        title: "Бесплатная перековка!",
        headline: `${DICE_META[cand.type].label}: ${oldName} → ${MATERIAL_META[mk].name}`,
        desc: MATERIAL_META[mk].desc,
        accent: "#fb923c"
      };
    } else {
      run.earnedStone += 5;
      audio.playBuild();
      res = { title: "Ковать уже нечего", headline: "+5 🪨 в Заставу", desc: "Все доступные материалы уже выкованы — забрал камень с наковальни.", accent: "#cbd5e1" };
    }
  } else if (kind === "stone_gold") {
    run.earnedStone += 6;
    run.gold += 25;
    if (st) st.goldEarned += 25;
    audio.playBuild();
    res = { title: "Добротный улов", headline: "+6 🪨 • +25 🪙", desc: "Пригодится и в Заставе, и у Торговца.", accent: "#f3cd66" };
  } else if (kind === "free_relic") {
    const avail = RELICS.filter((r) => !run.relics.includes(r.id));
    if (avail.length > 0) {
      const r = avail[Math.floor(Math.random() * avail.length)];
      run.relics.push(r.id);
      arena.setRuneRadiusScale(getRuneScale(meta, run.relics));
      audio.playBuild();
      res = { title: "Тайная реликвия!", headline: `◈ ${r.name}`, desc: r.desc, accent: r.color };
    } else {
      run.earnedShards += 4;
      audio.playBuild();
      res = { title: "Все реликвии собраны", headline: "+4 ✦ в Заставу", desc: "Вместо реликвии забрал горсть Осколков Грани.", accent: "#e879f9" };
    }
  } else if (kind === "free_shards") {
    run.earnedShards += 5;
    audio.playBuild();
    res = { title: "Закладка Мастера", headline: "+5 ✦ в Заставу", desc: "Пять Осколков Грани перекочевали в твой карман.", accent: "#e879f9" };
  } else if (kind === "fountain_hp") {
    if (run.gold >= 25) {
      run.gold -= 25;
      if (st) st.goldSpent += 25;
      run.maxHp += 2;
      run.hp = Math.min(run.maxHp, run.hp + 4);
      audio.playBuild();
      res = { title: "Багровая вода сработала!", headline: "−25 🪙 • +2 Макс. ❤️ • +4 ❤️", desc: "Кровь закипела, запас жизней навсегда вырос в этом забеге.", accent: "#fb7185" };
    } else {
      run.hp = Math.min(run.maxHp, run.hp + 2);
      audio.playSlotBreak(false);
      res = { title: "Всего один глоток", headline: "+2 ❤️", desc: "На полную чашу не хватило 25 золота — удалось лишь смочить горло.", accent: "#fde68a" };
    }
  } else if (kind === "fountain_focus") {
    run.bonusNextFocus = (run.bonusNextFocus || 0) + 3;
    audio.playBuild();
    res = { title: "Заряженный клинок", headline: "+3 ✦ на 1-й ход следующего боя", desc: "На следующем враге можно сразу развернуться навыками.", accent: "#38bdf8" };
  } else if (kind === "vault_risk") {
    run.hp = Math.max(1, run.hp - 3);
    run.gold += 60;
    if (st) st.goldEarned += 60;
    let relTxt = "";
    const avail = RELICS.filter((r) => !run.relics.includes(r.id));
    if (avail.length > 0) {
      const r = avail[Math.floor(Math.random() * avail.length)];
      run.relics.push(r.id);
      arena.setRuneRadiusScale(getRuneScale(meta, run.relics));
      relTxt = ` и реликвия «${r.name}» (${r.desc})`;
    }
    audio.playEnemyHit();
    res = { title: "Схрон вскрыт!", headline: "−3 ❤️ • +60 🪙" + (relTxt ? " • +1 ◈" : ""), desc: "Ловушка цапнула, зато в руках золото" + relTxt + ".", accent: "#f59e0b" };
  } else if (kind === "sculpt_up") {
    const unlocked = getUnlockedDiceTypes(meta);
    const order = ["d6", "d8", "d10", "d12", "d20"];
    const cand = run.dice.find((d) => {
      const ci = order.indexOf(d.type);
      return ci >= 0 && ci < order.length - 1 && unlocked.includes(order[ci + 1]);
    });
    if (run.gold >= 30 && cand) {
      run.gold -= 30;
      if (st) st.goldSpent += 30;
      const oldLbl = DICE_META[cand.type].label;
      const nxt = order[order.indexOf(cand.type) + 1];
      cand.type = nxt;
      run.tookNonD6 = true;
      audio.playBuild();
      res = { title: "Работа резчика", headline: `−30 🪙 • ${oldLbl} → ${DICE_META[nxt].label}`, desc: DICE_META[nxt].desc, accent: "#c084fc" };
    } else {
      audio.playSlotBreak(false);
      res = { title: "Резчик развёл руками", headline: "Без изменений", desc: "Либо не хватило 30 золота, либо Башня ещё не открыла старшие грани для твоих костей.", accent: "#94a3b8" };
    }
  } else if (kind === "buy_shards") {
    if (run.gold >= 30) {
      run.gold -= 30;
      if (st) st.goldSpent += 30;
      run.earnedShards += 6;
      audio.playBuild();
      res = { title: "Честный обмен", headline: "−30 🪙 • +6 ✦ в Заставу", desc: "Хорошее вложение в отстройку Заставы и Алтарь.", accent: "#e879f9" };
    } else {
      audio.playSlotBreak(false);
      res = { title: "Не хватило золота", headline: "Нужно 30 🪙", desc: "Сделка не состоялась.", accent: "#94a3b8" };
    }
  } else if (kind === "learn_skill") {
    const avail = Object.keys(SPECIAL_SKILLS).filter((sid) => !run.specials.includes(sid));
    if (avail.length > 0) {
      const sid = avail[Math.floor(Math.random() * avail.length)];
      const replaced = run.specials.length >= MAX_SPECIAL_SKILLS ? SPECIAL_SKILLS[run.specials[MAX_SPECIAL_SKILLS - 1]].name : null;
      if (run.specials.length < MAX_SPECIAL_SKILLS) run.specials.push(sid);
      else run.specials[MAX_SPECIAL_SKILLS - 1] = sid;
      audio.playBuild();
      res = {
        title: "Свиток изучен!",
        headline: `${SPECIAL_SKILLS[sid].label} — ${SPECIAL_SKILLS[sid].name} (${SPECIAL_SKILLS[sid].cost}✦)`,
        desc: SPECIAL_SKILLS[sid].desc + (replaced ? ` (Заменил «${replaced}»)` : ""),
        accent: SPECIAL_SKILLS[sid].color
      };
    } else {
      run.earnedShards += 3;
      audio.playBuild();
      res = { title: "Все приёмы известны", headline: "+3 ✦ в Заставу", desc: "На полях дневника нашлась горсть Осколков.", accent: "#e879f9" };
    }
  } else if (kind === "heal_only") {
    run.hp = Math.min(run.maxHp, run.hp + 6);
    audio.playBuild();
    res = { title: "Перевязка ран", headline: "+6 ❤️", desc: "Отдохнул у тлеющего костра и восстановил силы.", accent: "#6ee7b7" };
  } else if (kind === "ferry_trade") {
    if (run.gold >= 35) {
      run.gold -= 35;
      if (st) st.goldSpent += 35;
      run.earnedStone += 10;
      run.earnedShards += 5;
      audio.playBuild();
      res = { title: "Груз со дна лодки", headline: "−35 🪙 • +10 🪨 • +5 ✦", desc: "Перевозчик молча кивнул и протянул мешок с ресурсами для Заставы.", accent: "#6ee7b7" };
    } else {
      audio.playSlotBreak(false);
      res = { title: "Не хватило золота", headline: "Нужно 35 🪙", desc: "Перевозчик оттолкнул лодку от берега.", accent: "#94a3b8" };
    }
  } else if (kind === "heal_small") {
    run.hp = Math.min(run.maxHp, run.hp + 3);
    audio.playBuild();
    res = { title: "Путь пешком", headline: "+3 ❤️", desc: "Сэкономил золото и немного перевёл дух по дороге.", accent: "#cbd5e1" };
  } else if (kind === "mirror_blessing") {
    run.bonusNextFocus = (run.bonusNextFocus || 0) + 2;
    run.gold += 20;
    if (st) st.goldEarned += 20;
    audio.playBuild();
    res = { title: "Благословение отражения", headline: "+2 ✦ на следующий бой • +20 🪙", desc: "Отражение подмигнуло — в кармане зазвенели монеты.", accent: "#38bdf8" };
  }

  checkBuildAndRunAchievements();
  currentEvent = null;
  run.phase = "EVENT_RESULT";
  run.pendingEventResult = res;
  storage.saveRun(run);
  renderBattleUI();
  showEventResultModal(res);
}

function finishRun(isVictory) {
  run.phase = "OVER";
  const sealMul = 1.0 + getActiveSealBonusPct(run.seals) / 100.0;
  const bonusStone = isVictory ? Math.round(12 * sealMul) : 0;
  const bonusShards = isVictory ? Math.round(10 * sealMul) : 0;
  const totalStone = (run.earnedStone || 0) + bonusStone;
  const totalShards = (run.earnedShards || 0) + bonusShards;

  // Сбор и отправка телеметрии завершённого забега (PostgreSQL + локальный бэкап)
  const runSt = ensureRunStats(run);
  const runLogRecord = {
    runUid: run.runUid || `run_${Date.now()}`,
    appVersion: APP_VERSION,
    tgUser: getTelegramUserMeta(),
    outcome: isVictory ? "victory" : "death",
    classId: run.classId,
    seals: Array.isArray(run.seals) ? [...run.seals] : [],
    act: run.act || 1,
    room: run.room || 1,
    killedBy: isVictory ? null : (run.enemy ? (run.enemy.inPhase2 ? `${run.enemy.name} (Фаза II)` : run.enemy.name) : null),
    kills: run.kills || 0,
    goldEnd: run.gold || 0,
    stoneEarned: totalStone,
    shardsEarned: totalShards,
    durationSec: run.startedAt ? Math.max(0, Math.round((Date.now() - run.startedAt) / 1000)) : 0,
    buildingsStart: run.startBuildings || { ...meta.buildings },
    altarStart: run.startAltar || { ...meta.altar },
    finalDice: (run.dice || []).map((d) => ({ type: d.type, material: d.material })),
    finalRelics: [...(run.relics || [])],
    finalSpecials: [...(run.specials || [])],
    stats: runSt || {}
  };
  saveLocalRunLog(runLogRecord);
  sendRunLogToServer(runLogRecord);

  meta.stone = (meta.stone || 0) + totalStone;
  meta.shards = (meta.shards || 0) + totalShards;

  if (isVictory) {
    meta.victories = (meta.victories || 0) + 1;
    if (!meta.wonClasses.includes(run.classId)) meta.wonClasses.push(run.classId);
    unlockAchievement("first_win");
    if (meta.wonClasses.length >= 5) unlockAchievement("five_paths");
    if (!run.tookNonD6) unlockAchievement("d6_purist");
    if (!run.healedAtCamp) unlockAchievement("spartan");
    if (run.seals.length >= 1) unlockAchievement("seal_one");
    if (run.seals.length >= 2) unlockAchievement("seal_two");
    if (run.seals.length >= 4) unlockAchievement("dm_nightmare");
  }
  if (run.act > (meta.bestAct || 1)) meta.bestAct = run.act;
  checkBuildAndRunAchievements();
  storage.saveMeta(meta);
  storage.clearRun();
  run = null;

  if (isVictory) audio.playKill(true);
  else audio.playDefeat();

  ui.choiceTag.textContent = isVictory ? "КАМПАНИЯ ИЗ 6 АКТОВ ПРОЙДЕНА" : "ЗАБЕГ ОКОНЧЕН";
  ui.choiceTitle.textContent = isVictory ? "🏆 Победа над Мастером!" : "💀 Ты пал в подземелье";
  ui.choiceSub.textContent = isVictory
    ? "Обе фазы повержены! Все трофеи доставлены в Заставу."
    : "Всё добытое за спуск ты уносишь в Заставу — время отстраиваться!";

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
// 10. РЕНДЕР БОЕВОГО ИНТЕРФЕЙСА
// =========================================================================
function renderBattleUI() {
  if (!run || screenMode !== "run") return;
  renderTopAudioButtons();

  const cls = CLASS_BY_ID[run.classId] || CLASSES[0];
  ui.runHpVal.textContent = `${run.hp}/${run.maxHp}`;
  ui.runShieldPill.style.display = (run.shield || 0) > 0 ? "flex" : "none";
  ui.runShieldVal.textContent = String(run.shield || 0);
  ui.runFocusVal.textContent = `${run.focus}/${getFocusCap(meta, run.seals)}`;
  ui.runGoldVal.textContent = String(run.gold || 0);
  ui.runActBadge.textContent = `Акт ${run.act} • ${run.room}/${ROOMS_PER_ACT}`;

  if (run.relics.length > 0) {
    ui.runRelicsBtn.style.display = "inline-flex";
    ui.runRelicsCount.textContent = String(run.relics.length);
  } else {
    ui.runRelicsBtn.style.display = "none";
  }

  const mon = run.enemy;
  if (mon) {
    ui.enemyName.textContent = mon.isBoss ? `♛ ${mon.name}` : mon.isElite ? `★ ${mon.name}` : mon.name;
    const furyStart = run.seals.includes("seal_cold") ? 1 : 2;
    const furyNow = Math.max(0, run.turnNum - furyStart) * (run.seals.includes("seal_cold") ? 2 : 1);
    const notes = [];
    if (mon.inPhase2 && mon.phase2Forbidden > 0) notes.push(`⛔ Запрещена [${mon.phase2Forbidden}]`);
    if (furyNow > 0) notes.push(`🔥 Ярость +${furyNow}`);
    else if (mon.trait) notes.push(mon.trait);
    ui.enemyTrait.style.display = notes.length > 0 ? "inline-block" : "none";
    ui.enemyTrait.textContent = notes.join(" • ");

    const selDie = run.phase === "SOLVE" && selectedHandIdx >= 0 ? run.hand[selectedHandIdx] : null;

    // 1. Постоянные слоты жизни — по бокам от монстра (слева и справа)
    const renderPermSlot = (s) => {
      const valid = !s.done && selDie && canDieHitSlot(selDie, s, mon);
      let clsName = "slot-tile";
      if (s.done) clsName += " done";
      else {
        if (s.armor > 0) clsName += " armored";
        if (valid) clsName += " valid";
      }
      const condText = s.done ? "✓" : formatSlotCondition(s);
      const armTxt = !s.done && s.armor > 0 ? `<div class="s-arm">${formatArmorIcons(s.armor)}</div>` : "";
      return `
        <button class="${clsName}" data-target="slot" data-idx="${s.idx}" ${s.done ? "disabled" : ""}>
          <div class="s-cond">${condText}</div>
          ${armTxt}
        </button>
      `;
    };

    const leftHtml = [];
    const rightHtml = [];
    mon.slots.forEach((s, i) => {
      if (i % 2 === 0) leftHtml.push(renderPermSlot(s));
      else rightHtml.push(renderPermSlot(s));
    });
    ui.slotsLeft.innerHTML = leftHtml.join("");
    ui.slotsRight.innerHTML = rightHtml.join("");

    // 2. Ежеходные красные слоты атак — чистая горизонтальная полоса у ног врага!
    ui.enemyAttacks.innerHTML = mon.attacks
      .map((a) => {
        const valid = !a.done && selDie && canDieHitSlot(selDie, a, mon);
        let clsName = "atk-tile";
        if (a.done) clsName += " done";
        else {
          if (a.armor > 0) clsName += " armored";
          if (valid) clsName += " valid";
        }
        const armTxt = !a.done && a.armor > 0 ? `<span class="s-arm">${formatArmorIcons(a.armor)}</span>` : "";
        return `
          <button class="${clsName}" data-target="attack" data-idx="${a.idx}" ${a.done ? "disabled" : ""}>
            <span class="atk-dmg">${a.done ? "✓ Сбита" : `⚔${a.dmg}`}</span>
            ${a.done ? "" : `<span class="atk-cond">${formatSlotCondition(a)}</span>${armTxt}`}
          </button>
        `;
      })
      .join("");
  }

  // Нижняя панель боя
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
    // Полка выпавших граней
    ui.handRow.innerHTML = run.hand
      .map((h, idx) => {
        const mm = MATERIAL_META[h.material] || MATERIAL_META.wood;
        const forbidden = isDieForbidden(h, mon);
        let clsName = "hand-die";
        if (h.used) clsName += " used";
        if (idx === selectedHandIdx && !h.used) clsName += " selected";
        if (h.inRune) clsName += " in-rune";
        if (forbidden && !h.used) clsName += " forbidden";
        const badge = h.tempered ? "🛡" : "";
        return `
          <button class="${clsName}" data-hidx="${idx}" ${h.used ? "disabled" : ""}>
            <span class="hd-val">${h.value}${badge}</span>
            <span class="hd-sub"><span class="dot" style="background:${mm.swatch}"></span>${DICE_META[h.type].label}</span>
          </button>
        `;
      })
      .join("");

    // Панель навыков: ВСЕГДА +1, -1 + 2–3 спецнавыка в одну удобную строку!
    const selDie = selectedHandIdx >= 0 ? run.hand[selectedHandIdx] : null;
    const allBtnIds = ["nudge_up", "nudge_down", ...run.specials.slice(0, MAX_SPECIAL_SKILLS)];
    ui.skillsRow.style.gridTemplateColumns = `repeat(${allBtnIds.length}, 1fr)`;
    ui.skillsRow.innerHTML = allBtnIds
      .map((sid) => {
        const sk = ALL_SKILLS[sid];
        if (!sk) return "";
        const cost = getEffectiveSkillCost(sid);
        const canCast = !!selDie && !selDie.used && run.focus >= cost;
        const isBase = !!BASE_SKILLS[sid];
        return `
          <button class="skill-btn${isBase ? " base-sk" : ""}" data-skill="${sid}" ${canCast ? "" : "disabled"} style="border-color:${sk.color}66">
            <span class="sk-lbl" style="color:${sk.color}">${sk.label}</span>
            <span class="sk-cost">${cost === 0 ? "0✦" : `${cost}✦`}</span>
          </button>
        `;
      })
      .join("");

    // Кнопка Щита (СТРОГО 1 кость за ход!)
    if (run.shieldUsedThisTurn) {
      ui.shieldBtn.disabled = true;
      ui.shieldBtn.textContent = "🛡 Щит (1/1)";
    } else if (selDie && !selDie.used && !isDieForbidden(selDie, mon)) {
      ui.shieldBtn.disabled = false;
      ui.shieldBtn.textContent = `🛡 В Щит (+${getDieShieldPower(selDie, cls, run.relics, meta.altar)})`;
    } else {
      ui.shieldBtn.disabled = true;
      ui.shieldBtn.textContent = "🛡 В Щит";
    }

    const { net } = getProjectedNetDamage();
    ui.endTurnBtn.classList.toggle("danger", net > 0);
    ui.endTurnBtn.textContent = net > 0 ? `Конец хода (−${net} ❤️)` : "Конец хода (0 урона)";
  }
}

// =========================================================================
// 11. ОБРАБОТЧИКИ СОБЫТИЙ
// =========================================================================
ui.hubTabBuild.addEventListener("click", () => { audio.unlock(); hubTab = "build"; renderHub(); });
ui.hubTabAltar.addEventListener("click", () => { audio.unlock(); hubTab = "altar"; renderHub(); });
ui.hubTabClasses.addEventListener("click", () => { audio.unlock(); hubTab = "classes"; renderHub(); });
ui.hubTabSeals.addEventListener("click", () => { audio.unlock(); hubTab = "seals"; renderHub(); });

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
  const btn = e.target.closest("button[data-target]");
  if (!btn || btn.disabled) return;
  audio.unlock();
  applyDieToTarget(btn.dataset.target, Number(btn.dataset.idx));
});

// =========================================================================
// 11B. КЛИК И ПЕРЕТАСКИВАНИЕ КУБИКОВ (ПРЯМО С 3D-АРЕНЫ И ИЗ НИЖНЕЙ РУКИ!)
// =========================================================================
let dieDrag = null;

function clearDragHover() {
  if (dieDrag && dieDrag.hoverEl) {
    dieDrag.hoverEl.classList.remove("drag-hover");
    dieDrag.hoverEl = null;
  }
}

function endDieDragUI() {
  clearDragHover();
  if (ui.dragSvg) ui.dragSvg.style.display = "none";
  if (ui.dragGhost) ui.dragGhost.classList.remove("show", "valid-drop", "invalid-drop");
  dieDrag = null;
}

function findDropTargetAt(x, y) {
  // Проверяем и точку под пальцем, и точку визуального «призрака» чуть выше пальца
  const probes = [[x, y], [x, y - 28]];
  for (const [px, py] of probes) {
    const el = document.elementFromPoint(px, py);
    if (!el) continue;
    const slotBtn = el.closest("button[data-target]");
    if (slotBtn && !slotBtn.disabled) {
      return { kind: slotBtn.dataset.target, idx: Number(slotBtn.dataset.idx), el: slotBtn };
    }
    const shieldEl = el.closest("#shield-btn");
    if (shieldEl && !shieldEl.disabled) {
      return { kind: "shield", idx: 0, el: shieldEl };
    }
  }
  return null;
}

function beginDiePointerGesture(handIdx, startEvent) {
  if (!run || run.phase !== "SOLVE") return;
  const die = run.hand[handIdx];
  if (!die || die.used) return;

  audio.unlock();
  selectHandDie(handIdx, true);

  dieDrag = {
    pointerId: startEvent.pointerId,
    handIdx,
    startX: startEvent.clientX,
    startY: startEvent.clientY,
    active: false,
    hoverEl: null,
    target: null
  };
}

function handleArenaDiePointerDown(dieId, ev) {
  if (!run || run.phase !== "SOLVE" || !Array.isArray(run.hand)) return;
  const idx = run.hand.findIndex((h) => !h.used && !h.isPhantom && h.dieId === dieId);
  if (idx >= 0) {
    beginDiePointerGesture(idx, ev);
  }
}

window.addEventListener("pointermove", (e) => {
  if (!dieDrag || e.pointerId !== dieDrag.pointerId) return;
  if (!run || run.phase !== "SOLVE") {
    endDieDragUI();
    return;
  }
  const die = run.hand[dieDrag.handIdx];
  if (!die || die.used) {
    endDieDragUI();
    return;
  }

  const dist = Math.hypot(e.clientX - dieDrag.startX, e.clientY - dieDrag.startY);
  if (!dieDrag.active && dist >= 14) {
    dieDrag.active = true;
    const mm = MATERIAL_META[die.material] || MATERIAL_META.wood;
    ui.dragGhost.innerHTML = `<span class="dg-val">${die.value}</span><span class="dg-sub"><span class="dot" style="background:${mm.swatch}"></span>${DICE_META[die.type].label}</span>`;
    ui.dragGhost.classList.add("show");
    ui.dragSvg.style.display = "block";
    ui.dragLine.setAttribute("x1", String(dieDrag.startX));
    ui.dragLine.setAttribute("y1", String(dieDrag.startY));
  }

  if (!dieDrag.active) return;

  const gx = e.clientX;
  const gy = e.clientY - 32;
  ui.dragGhost.style.left = `${gx}px`;
  ui.dragGhost.style.top = `${gy}px`;
  ui.dragLine.setAttribute("x2", String(gx));
  ui.dragLine.setAttribute("y2", String(gy));

  const target = findDropTargetAt(e.clientX, e.clientY);
  dieDrag.target = target;

  clearDragHover();
  ui.dragGhost.classList.remove("valid-drop", "invalid-drop");

  if (target) {
    let isValid = false;
    if (target.kind === "shield") {
      isValid = !run.shieldUsedThisTurn && !isDieForbidden(die, run.enemy);
    } else if (run.enemy) {
      const slot = target.kind === "attack" ? run.enemy.attacks[target.idx] : run.enemy.slots[target.idx];
      isValid = canDieHitSlot(die, slot, run.enemy);
    }
    target.el.classList.add("drag-hover");
    dieDrag.hoverEl = target.el;
    ui.dragGhost.classList.add(isValid ? "valid-drop" : "invalid-drop");
  }
});

function finishDiePointerGesture(e) {
  if (!dieDrag || e.pointerId !== dieDrag.pointerId) return;
  const snap = dieDrag;
  endDieDragUI();

  if (snap.active && snap.target && run && run.phase === "SOLVE") {
    selectedHandIdx = snap.handIdx;
    if (snap.target.kind === "shield") {
      sendSelectedDieToShield();
    } else {
      applyDieToTarget(snap.target.kind, snap.target.idx);
    }
  }
}

window.addEventListener("pointerup", finishDiePointerGesture);
window.addEventListener("pointercancel", (e) => {
  if (dieDrag && e.pointerId === dieDrag.pointerId) endDieDragUI();
});

ui.handRow.addEventListener("pointerdown", (e) => {
  if (e.isPrimary === false) return;
  const btn = e.target.closest("button[data-hidx]");
  if (!btn || btn.disabled) return;
  beginDiePointerGesture(Number(btn.dataset.hidx), e);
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

function openRelicsModal() {
  if (!run || !Array.isArray(run.relics) || run.relics.length === 0) return;
  ui.relicsModalTitle.textContent = `◈ Реликвии (${run.relics.length})`;
  ui.relicsModalList.innerHTML = run.relics
    .map((rid) => {
      const r = RELIC_BY_ID[rid];
      if (!r) return "";
      return `
        <div class="relic-row" style="border-color:${r.color}44;">
          <div class="relic-gem" style="border-color:${r.color};color:${r.color};">◈</div>
          <div class="relic-info">
            <div class="relic-name" style="color:${r.color};">${r.name}</div>
            <div class="relic-desc">${r.desc}</div>
          </div>
        </div>
      `;
    })
    .join("");
  ui.relicsModal.classList.add("open");
}

ui.runRelicsBtn.addEventListener("click", () => {
  audio.unlock();
  audio.haptic("light");
  openRelicsModal();
});
ui.relicsClose.addEventListener("click", () => ui.relicsModal.classList.remove("open"));
ui.relicsModal.addEventListener("click", (e) => {
  if (e.target === ui.relicsModal) ui.relicsModal.classList.remove("open");
});

ui.copyLogsBtn.addEventListener("click", () => {
  audio.unlock();
  const logs = readLocalRunLogs();
  if (logs.length === 0) {
    showToast("Пока нет завершённых забегов в локальном журнале.");
    return;
  }
  const text = JSON.stringify(logs, null, 2);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text)
      .then(() => showToast(`Скопировано логов: ${logs.length}!`))
      .catch(() => showToast("Не удалось скопировать в буфер обмена."));
  } else {
    showToast(`В журнале ${logs.length} записей (буфер недоступен).`);
  }
});

ui.dmBar.addEventListener("click", () => {
  audio.unlock();
  audio.haptic("light");
  dm.handleTap();
});

ui.achBtn.addEventListener("click", openCodexModal);
ui.codexClose.addEventListener("click", () => ui.codexModal.classList.remove("open"));
ui.codexModal.addEventListener("click", (e) => {
  if (e.target === ui.codexModal) ui.codexModal.classList.remove("open");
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

// --- ОБРАБОТЧИКИ СТАРТОВОГО ЛОББИ И СБРОСА ПРОГРЕССА ---
ui.titlePlayBtn.addEventListener("click", () => {
  audio.unlock();
  audio.haptic("light");
  enterHub("boot");
});
ui.titleContinueBtn.addEventListener("click", () => {
  audio.unlock();
  audio.haptic("light");
  resumeSavedRun();
});
ui.titleCodexBtn.addEventListener("click", openCodexModal);
ui.titleHelpBtn.addEventListener("click", () => {
  audio.unlock();
  audio.haptic("light");
  ui.helpModal.classList.add("open");
});
ui.titleResetBtn.addEventListener("click", openResetModal);
ui.helpResetBtn.addEventListener("click", openResetModal);
ui.titleMusicBtn.addEventListener("click", () => ui.musicBtn.click());
ui.titleMuteBtn.addEventListener("click", () => ui.muteBtn.click());

ui.resetCancelBtn.addEventListener("click", () => {
  audio.haptic("light");
  ui.resetModal.classList.remove("open");
});
ui.resetModal.addEventListener("click", (e) => {
  if (e.target === ui.resetModal) ui.resetModal.classList.remove("open");
});
ui.resetConfirmBtn.addEventListener("click", performFullReset);

// --- СТАРТ В ЛОББИ-МЕНЮ ---
enterTitleScreen();

storage.loadMetaCloud().then((cloud) => {
  if (!cloud || typeof cloud !== "object") return;
  const cloudResetAt = cloud.resetAt || 0;
  const localResetAt = meta.resetAt || 0;
  const cloudSavedAt = cloud.savedAt || 0;
  const localSavedAt = meta.savedAt || 0;

  let shouldAdopt = false;
  if (cloudResetAt > localSavedAt && cloudResetAt > localResetAt) {
    // На другом устройстве был выполнен более свежий сброс
    shouldAdopt = true;
    run = null;
  } else if (cloudSavedAt >= localResetAt && (cloud.runsPlayed || 0) > (meta.runsPlayed || 0)) {
    shouldAdopt = true;
  }

  if (shouldAdopt) {
    meta = normalizeMeta(cloud);
    storage.saveMeta(meta);
    if (screenMode === "title") {
      stage2d.setHubMode(meta.buildings, getHubUpgradeFlags());
      renderTitleScreen();
    } else if (screenMode === "hub") {
      stage2d.setHubMode(meta.buildings, getHubUpgradeFlags());
      renderHub();
    }
  }
});
