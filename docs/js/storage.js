const KEY_PROFILE = "tessera_profile_v2";
const KEY_ACTIVE = "tessera_active_v2";

const DEFAULT_PROFILE = {
  bestScore: 0,
  bestRoll: 0,
  bestRound: 0,
  totalRuns: 0,
  victories: 0,
  muted: false,
  discoveredDice: ["d4", "d6"],
  discoveredMats: ["wood"],
  discoveredRelics: []
};

function mergeUnique(a, b) {
  return [...new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])])];
}

export class StorageManager {
  constructor() {
    const tg = window.Telegram && window.Telegram.WebApp;
    this.cloud = tg && tg.CloudStorage ? tg.CloudStorage : null;
  }

  _readLocal(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  _writeLocal(key, obj) {
    try {
      if (obj === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, JSON.stringify(obj));
    } catch (_) {}
  }

  _readCloud(key) {
    return new Promise((resolve) => {
      if (!this.cloud) return resolve(null);
      let done = false;
      const timer = setTimeout(() => {
        if (!done) {
          done = true;
          resolve(null);
        }
      }, 1500);
      try {
        this.cloud.getItem(key, (err, val) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          if (err || !val) return resolve(null);
          try {
            resolve(JSON.parse(val));
          } catch (_) {
            resolve(null);
          }
        });
      } catch (_) {
        clearTimeout(timer);
        resolve(null);
      }
    });
  }

  _writeCloud(key, obj) {
    if (!this.cloud) return;
    try {
      if (obj === null) {
        this.cloud.removeItem(key, () => {});
      } else {
        const str = JSON.stringify(obj);
        if (str.length < 3800) {
          this.cloud.setItem(key, str, () => {});
        }
      }
    } catch (_) {}
  }

  loadLocalProfile() {
    const raw = this._readLocal(KEY_PROFILE) || {};
    return {
      ...DEFAULT_PROFILE,
      ...raw,
      discoveredDice: mergeUnique(DEFAULT_PROFILE.discoveredDice, raw.discoveredDice),
      discoveredMats: mergeUnique(DEFAULT_PROFILE.discoveredMats, raw.discoveredMats),
      discoveredRelics: mergeUnique([], raw.discoveredRelics)
    };
  }

  loadLocalRun() {
    return this._readLocal(KEY_ACTIVE);
  }

  async syncFromCloud(currentProfile) {
    const cloudProf = await this._readCloud(KEY_PROFILE);
    if (!cloudProf) return currentProfile;
    const merged = {
      bestScore: Math.max(currentProfile.bestScore || 0, cloudProf.bestScore || 0),
      bestRoll: Math.max(currentProfile.bestRoll || 0, cloudProf.bestRoll || 0),
      bestRound: Math.max(currentProfile.bestRound || 0, cloudProf.bestRound || 0),
      totalRuns: Math.max(currentProfile.totalRuns || 0, cloudProf.totalRuns || 0),
      victories: Math.max(currentProfile.victories || 0, cloudProf.victories || 0),
      muted: typeof currentProfile.muted === "boolean" ? currentProfile.muted : !!cloudProf.muted,
      discoveredDice: mergeUnique(currentProfile.discoveredDice, cloudProf.discoveredDice),
      discoveredMats: mergeUnique(currentProfile.discoveredMats, cloudProf.discoveredMats),
      discoveredRelics: mergeUnique(currentProfile.discoveredRelics, cloudProf.discoveredRelics)
    };
    this._writeLocal(KEY_PROFILE, merged);
    return merged;
  }

  saveProfile(profile) {
    this._writeLocal(KEY_PROFILE, profile);
    this._writeCloud(KEY_PROFILE, profile);
  }

  saveActiveRun(run) {
    this._writeLocal(KEY_ACTIVE, run);
    this._writeCloud(KEY_ACTIVE, run);
  }

  clearActiveRun() {
    this._writeLocal(KEY_ACTIVE, null);
    this._writeCloud(KEY_ACTIVE, null);
  }
}
